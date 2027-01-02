import { validWard } from '../src/aster-record.mjs'
import { validTrails } from '../src/port-routes.mjs'
import { validCouriers } from '../src/manhattan-couriers.mjs'
import { restoreMonaco } from '../src/monaco-team.mjs'
import { unpark } from '../src/earth-parking.mjs'
import { restoreDispatch } from '../src/dispatch.mjs'
import { validCrossing } from '../src/crossing-team.mjs'
import { validateTokyo, restoreTokyo } from '../src/tokyo-team.mjs'
import { validJournal } from '../src/manhattan-journal.mjs'
import { restoreManhattan } from '../src/manhattan.mjs'
import { restoreParis } from '../src/paris.mjs'
import { restoreStructure } from '../src/bunker-team.mjs'
import { restoreAlpine } from '../src/alps-team.mjs'
import { operationName } from '../src/operations.mjs'
import { restoreCabin } from '../src/flight.mjs'
import { restoreHeights } from '../src/heights-space.mjs'
import { randomUUID } from 'node:crypto'
import {
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
  copyFileSync,
  mkdirSync,
  unlinkSync,
} from 'node:fs'
import { join } from 'node:path'
import { fieldHooks } from '../src/vehicles.mjs'
import { vehicleFor } from '../src/vehicle-seats.mjs'
import { navigator } from '../src/sim-space.mjs'
import { restoreGear, restoreThrows } from '../src/throwables.mjs'
import { restoreLoose } from '../src/loose.mjs'
import { weapons } from '../src/simulation.mjs'
import { restoreMetroSpace } from '../src/metro.mjs'
import { newBase, production } from '../src/outpost.mjs'

// Les fichiers de relais restent sur le disque de l'hôte. Aucun import de
// sauvegarde via le réseau. Refaire les liens du graphe au lieu de dupliquer
// la cible, la voiture, le sac ou le coéquipier désignés par référence.
export function encode(room) {
  const { g, id } = room
  const { events, hooks, player, raid, vehicle, _space, baseSpace, ...game } = g
  return JSON.stringify({ version: 1, id, game }, (k, v) =>
    k === 'strikeTarget' && v
      ? { slot: v.slot, id: v.id }
      : v instanceof Set
        ? [...v]
        : ['target', 'waypoint', 'obstruction'].includes(k) && v && typeof v === 'object'
          ? null
          : v,
  )
}
function validBase(b) {
  return (
    b?.version === 1 &&
    validJournal(b.nyc) &&
    typeof b.last === 'string' &&
    ['gate', 'lab', 'mill', 'runs', 'stock', 'watches'].every(
      (k) =>
        Number.isSafeInteger(b[k]) &&
        b[k] >= 0 &&
        b[k] <= ({ gate: 3, lab: 3, mill: 3, stock: 99 }[k] ?? Number.MAX_SAFE_INTEGER),
    )
  )
}
export function decode(text) {
  if (text.length > 2000000) throw Error('Relais trop volumineux')
  const { version, id, game: g } = JSON.parse(text)
  if (
    version !== 1 ||
    typeof id !== 'string' ||
    g?.mode !== 'coop' ||
    g.outcome ||
    ![
      'refuge',
      'plane',
      'ground',
      'metro',
      'heights',
      'drop',
      'bunker',
      'alps',
      'paris',
      'earth',
      'tokyo',
    ].includes(g.phase) ||
    (g.phase === 'earth' && (g.operation === 'monaco' ? g.earth?.id !== 'monaco' : (g.operation !== 'nyc' || !g.manhattan))) ||
    (g.operation != null && operationName(g.operation) !== g.operation) ||
    (g.assault && g.operation && g.operation !== 'port') ||
    (g.phase === 'heights' && !g.heights?.city) ||
    !Array.isArray(g.squad) ||
    !(g.ferry ? [2, 4, 6, 8, 16, 32, 64, 100] : g.assault ? [2, 4, 6, 8] : [2, 3, 4]).includes(
      g.squad.length,
    ) ||
    (g.ferry && (!g.assault || (!g.wings && !g.duel?.ferry))) ||
    !validBase(g.post?.base) ||
    !Number.isFinite(g.time) ||
    !Array.isArray(g.actors) ||
    !Array.isArray(g.vehicles) ||
    !validateTokyo(g) ||
    !validWard(g) ||
    !validCrossing(g) ||
    !validCouriers(g) ||
    !validTrails(g) ||
    !restoreDispatch(g) ||
    !g.squad.every(
      (p, i) =>
        p.slot === i &&
        Object.hasOwn(weapons, p.gun) &&
        p.raid?.bag?.items &&
        [p.x, p.z, p.hp].every(Number.isFinite),
    )
  )
    throw Error('Relais de partie invalide')
  for (const p of g.squad) {
    p.disconnected = false
    restoreGear(p)
  }
  restoreThrows(g)
  restoreLoose(g)
  g.player = g.squad.find((p) => !p.left && p.hp > 0)
  if (!g.player) throw Error('Partie terminée')
  g.raid = g.player.raid
  g.vehicle = vehicleFor(g, g.player)
  g.weapon = g.player.gun
  g.hooks = fieldHooks()
  g.operation ??= 'port'
  restoreStructure(g)
  restoreAlpine(g)
  restoreParis(g)
  restoreManhattan(g)
  restoreMonaco(g)
  if (g.phase === 'earth' && (!g.manhattan || g.manhattan.room === 'street')) unpark(g)
  restoreTokyo(g)
  g.navigate = navigator(g)
  const metro = g.metro ?? g.subway
  if (g.flight) restoreCabin(g.flight)
  if (metro) restoreMetroSpace(metro)
  if (g.heights) restoreHeights(g.heights, g.player)
  if (g.uplands) restoreHeights(g.uplands)
  for (const map of [
    g,
    g.metro?.surface,
    g.subway,
    g.heights?.city,
    g.uplands,
    g.paris?.hidden,
    g.paris?.riverHidden,
    ...(g.wings ?? []),
  ].filter(Boolean)) {
    if (map.decoy) map.decoy.navigate = navigator(g)
    for (const a of map.actors) {
      // Une frappe engagée avant le relais doit atteindre le joueur réel,
      // jamais une copie de son sac ou de son armure sérialisée en JSON.
      if (a.strikeTarget) {
        const { slot, id } = a.strikeTarget
        a.strikeTarget = Number.isInteger(slot) ? g.squad[slot] : map.actors.find((t) => t.id === id)
        if (!a.strikeTarget) a.windup = 0
      }
      a.think = 0
      if (a.rally) a.rally.navigate = navigator(g)
    }
  }
  g.events = [{ type: 'radio', text: 'Relais établi · Partie reprise' }]
  return { id, g }
}
function atomic(path, text) {
  const file = path + '.' + randomUUID() + '.tmp'
  writeFileSync(file, text, { mode: 0o600, flag: 'wx', flush: true })
  renameSync(file, path)
}
export function hostFiles(dir, relayPath = join(dir, 'Relais.massilia')) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const basePath = join(dir, 'poste.json')
  let restored = false
  function read(path) {
    const value = JSON.parse(readFileSync(path, 'utf8'))
    if (!validBase(value)) throw Error('Poste invalide')
    return value
  }
  function base() {
    if (!existsSync(basePath) && !existsSync(basePath + '.bak')) return newBase()
    try {
      return read(basePath)
    } catch {
      restored = true
      return read(basePath + '.bak')
    }
  }
  function store(data) {
    if (existsSync(basePath) && !restored) copyFileSync(basePath, basePath + '.bak')
    atomic(basePath, JSON.stringify(data))
    restored = false
  }
  return {
    base,
    get restored() {
      return restored
    },
    checkpoint(room) {
      const crew = room.g?.squad.filter((p) => !p.left)
      if (!crew || room.g.outcome || crew.length < 2 || !crew.some((p) => p.hp > 0)) return false
      atomic(relayPath, encode(room))
      return true
    },
    resume() {
      const room = decode(readFileSync(relayPath, 'utf8'))
      const current = base()
      if (current.last === room.id) throw Error('Cette partie a déjà été réglée.')
      if (current.last && current.last !== room.g.post.base.last)
        throw Error('Le poste local a changé. Reprenez dans un dossier de jeu vierge.')
      return room
    },
    settle(room) {
      if (!room.g.outcome) return
      const old = base()
      if (old.last === room.id) return
      if (old.last && old.last !== room.g.post.base.last) throw Error('Conflit de sauvegarde du poste')
      store(production(room.g, room.id))
      if (existsSync(relayPath)) unlinkSync(relayPath)
    },
  }
}
