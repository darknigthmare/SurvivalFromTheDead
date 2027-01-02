import { validStreetState } from './street-damage.mjs'
import { localLife } from './earth-locals.mjs'
import { rosters, codes } from './earth-records.mjs'
import { packRides, restoreRides } from './earth-rides.mjs'
import { useLot } from './earth-garage.mjs'
import { loftMap, useLevel, validLoft } from './earth-lofts.mjs'
import { attachCycle, validCycle } from './earth-cycle.mjs'
import { earthSpace } from './earth-space.mjs'
import { navigator } from './sim-space.mjs'
import { weapons, readMods } from './armory.mjs'
import { catalog } from './scavenger-inventory.mjs'
import { restoreLoose } from './loose.mjs'
import { restoreGear, restoreThrows } from './throwables.mjs'

// A separate single-player checkpoint. This never withdraws another kit,
// credits the stash or copies a spatial cache into browser storage.
const key = 'sftd.utrecht.v1'
const fields = [
  'phaseTime',
  'time',
  'seed',
  'weapon',
  'nextId',
  'wave',
  'horde',
  'player',
  'actors',
  'crates',
  'raid',
  'match',
  'earth',
  'flightRecord',
  'noise',
  'decoy',
  'extraction',
  'halo',
  'insert',
  'flared',
  'throws',
  'skyflare',
  'loose',
  'throwSeq',
  'clouds',
  'fires',
]
const transient = new Set(['target', 'navigate', 'waypoint', 'obstruction'])
function snapshot(g) {
  const state = {}
  for (const name of fields) if (g[name] !== undefined) state[name] = g[name]
  if (g.vehicles?.some((v) => v.ride)) state.earth = { ...state.earth, rides: packRides(g) }
  return state
}
function contents(storage) {
  const raw = (storage ?? localStorage).getItem(key)
  if (!raw || raw.length > 400000) return
  return JSON.parse(raw, (k, v) => (['__proto__', 'constructor', 'prototype'].includes(k) ? undefined : v))
}
function bag(b) {
  return (
    b &&
    Number.isFinite(b.capacity) &&
    b.capacity <= 100 &&
    b.capacity >= 0 &&
    b.items &&
    Object.entries(b.items).every(([k, n]) => Object.hasOwn(catalog, k) && Number.isSafeInteger(n) && n >= 0)
  )
}
const point = (o) =>
  o && Number.isFinite(o.x) && o.x >= -5380 && o.x <= 246 && Number.isFinite(o.z) && Math.abs(o.z) <= 246
function read(storage) {
  const data = contents(storage),
    s = data?.state,
    p = s?.player,
    t = s?.earth?.trail
  if (data?.version !== 1 || typeof data?.id !== 'string' || !Number.isSafeInteger(data?.revision)) return
  const q = s?.earth
  if(!validStreetState(q))return
  if (
    q?.locals !== undefined &&
    (!Array.isArray(q.locals) ||
      q.locals.length > 3 ||
      new Set(q.locals.map((a) => a?.code)).size !== q.locals.length ||
      !q.locals.every(
        (a) =>
          point(a) &&
          point(a.start) &&
          point(a.finish) &&
          codes.includes(a.code) &&
          a.name === rosters.utrecht[codes.indexOf(a.code)] &&
          a.kind === 'passenger' &&
          Number.isFinite(a.y) &&
          Number.isFinite(a.yaw) &&
          Number.isFinite(a.pause),
      ) ||
      !q.blocks ||
      !Array.isArray(q.blocks.visited) ||
      q.blocks.visited.length > 2048 ||
      !point(q.blocks) ||
      !Number.isFinite(q.blocks.at))
  )
    return
  if (
    q?.boots !== undefined &&
    (!Array.isArray(q.boots) ||
      q.boots.length > 256 ||
      !q.boots.every((n) => Number.isSafeInteger(n) && n >= 0 && n < 256))
  )
    return
  if (
    !point(p) ||
    !Number.isFinite(p.y) ||
    !Number.isFinite(p.yaw) ||
    !Number.isFinite(p.pitch) ||
    !(p.hp > 0 && p.hp <= 100) ||
    !Number.isFinite(s.time) ||
    s.earth?.id !== 'utrecht' ||
    !t?.started ||
    !validCycle(s.earth) ||
    !Number.isInteger(t.index) ||
    t.index < 0 ||
    t.index > 5 ||
    !Number.isFinite(t.distance) ||
    !Array.isArray(s.earth.recovered) ||
    !s.earth.recovered.every((c) => ['A', 'B', 'C'].includes(c)) ||
    !Array.isArray(s.earth.posts) ||
    s.earth.posts.length !== 4 ||
    !s.earth.posts.every(point) ||
    !Object.hasOwn(weapons, s.weapon) ||
    !Array.isArray(s.actors) ||
    s.actors.length > 112 ||
    !s.actors.every((a) => point(a) && ['walker', 'sleeper', 'runner'].includes(a.kind)) ||
    !Array.isArray(s.crates) ||
    s.crates.length > 128 ||
    !s.crates.every((c) => point(c) && bag(c.bag)) ||
    !bag(s.raid?.bag) ||
    s.raid.settled !== false ||
    s.match?.phase !== 'ground' ||
    s.match.players?.length !== 1 ||
    s.match.players[0]?.state !== 'alive'
  )
    return
  return data
}
export function trailSummary(storage) {
  try {
    const t = read(storage)?.state.earth.trail
    return t && Math.round(t.distance)
  } catch {
    return
  }
}
export function saveTrail(g, storage) {
  const t = g?.earth?.trail
  if (!t?.started || g.phase !== 'earth' || g.net || g.squad || g.outcome || g.player.hp <= 0) return false
  try {
    const previous = g.checkpoint && contents(storage)
    const id = g.checkpoint?.id ?? Date.now().toString(36) + '-' + g.seed
    if (g.checkpoint && (previous?.id !== id || previous.revision !== g.checkpoint.revision))
      throw Error('replaced')
    const revision = (g.checkpoint?.revision ?? 0) + 1
    const raw = JSON.stringify({ id, revision, version: 1, state: snapshot(g) }, (k, v) =>
      transient.has(k) ? undefined : v,
    )
    if (raw.length > 400000) throw Error('size')
    ;(storage ?? localStorage).setItem(key, raw)
    g.checkpoint = { id, revision }
    t.failed = false
    return true
  } catch {
    if (!t.failed && typeof window !== 'undefined')
      g.events.push({ type: 'message', text: 'Sauvegarde de la traversée indisponible' })
    t.failed = true
    return false
  }
}
export function resumeTrails(g, storage) {
  if (g?.mode !== 'earth' || g.sector !== 'utrecht' || g.net || g.squad) return false
  try {
    const data = read(storage)
    if (!data) return false
    const { id, revision, state } = data
    const map = earthSpace('utrecht')
    const p = state.player
    useLot({ baseSpace: map, earth: { away: (state.earth.rides ?? []).map?.((r) => r?.lot) } })
    // Older checkpoints predate parked vehicles. Rejoin the nearest
    // accessible pavement only when the added shell caused the conflict.
    const rehome = (a, r) => {
      // Un étage appartient au même plan que la ville : code revérifié.
      if (a.loft !== undefined) {
        if (validLoft(map, a.loft) && !loftMap(map, a.loft).solid(a.x, a.z, Math.min(r, 0.2))) return
        delete a.loft
        Object.assign(a, map.street(a.x, a.z), { y: 0 })
        return
      }
      if (map.parking?.carAt(a.x, a.z, r)) Object.assign(a, map.street(a.x, a.z))
    }
    rehome(p, 0.32)
    for (const a of state.actors) rehome(a, a.radius ?? 0.32)
    for (const c of state.crates) rehome(c, 0.4)
    if (state.earth.bike) rehome(state.earth.bike, 0.42)
    if (!p.loft && map.solid(p.x, p.z, 0.32)) return false
    const seen = state.earth.lofts
    if (!Array.isArray(seen) || seen.length > 1024 || !seen.every((n) => Number.isSafeInteger(n) && n >= 0)) delete state.earth.lofts
    p.mods = readMods(p.mods)
    p.trigger = false
    restoreGear(p)
    restoreThrows(state)
    restoreLoose(state)
    if (!Array.isArray(state.fires) || state.fires.length > 16 || !state.fires.every((f) => point(f) && f.life > 0))
      state.fires = []
    if (!point(state.decoy) || !(state.decoy.until > state.time)) state.decoy = null
    for (const a of state.actors) a.think = 0
    Object.assign(g, snapshot(state), {
      phase: 'earth',
      intro: 0,
      baseSpace: map,
      vehicles: [],
      destructibles: [],
      transport: null,
      flight: null,
      prompt: null,
      events: [{ type: 'radio', text: 'Traversée reprise · Suivez les balises T' }],
      checkpoint: { id, revision },
    })
    restoreRides(g)
    attachCycle(g)
    g.navigate = navigator(g)
    if (g.decoy) g.decoy.navigate = navigator(g)
    if (!g.earth.locals) localLife(g, g.dispatches, true)
    for (const a of g.actors) if (a.rally) a.rally.navigate = g.navigate
    useLevel(g, g.player)
    return true
  } catch {
    return false
  }
}
export function clearTrail(g, storage) {
  if (!g?.checkpoint) return
  try {
    const data = contents(storage)
    if (data?.id === g.checkpoint.id && data.revision === g.checkpoint.revision)
      (storage ?? localStorage).removeItem(key)
  } catch {}
}
