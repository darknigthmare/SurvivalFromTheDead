import { dispatchAction, lineStep, settle13 } from './dispatch.mjs'
import { bulletin, blocked13, finish13, site13 } from './dispatch-layout.mjs'
import { canExtract } from './mission.mjs'
import { distance, clear } from './sim-space.mjs'
import { spawnPack } from './sim-actors.mjs'
import { readyForTransit } from './team-carry.mjs'

import { placeCrate } from './sim-supplies.mjs'
import { stranded, convoy, floatplane, tools, routes, hasRoutes } from './evac-layout.mjs'
export { stranded, convoy, floatplane, tools, routes }
export const initialRoutes = () => ({ kit: false, technician: null, repair: 0, repaired: false })
export const hold = 8,
  repairTime = 5
export const specialExit = (g) =>
  g.extraction?.exit.kind === 'column'
    ? finish13(site13(g))
    : routes.find((e) => e.kind === g.extraction?.exit.kind)
export function service(t) {
  const elapsed = (Math.round(t * 60000) / 60000) % 60
  const open = elapsed >= 12 && elapsed < 32
  const left = open ? 32 - elapsed : 0
  const wait = open ? 0 : (elapsed < 12 ? 12 : 72) - elapsed
  return { elapsed, wait, left, open, canBoard: left >= hold }
}
const message = (g, text, type = 'message') => g.events.push({ type, text })
const crew = (g) => g.squad?.filter((p) => !p.left) ?? [g.player]
const near = (g, p, e, r) =>
  p &&
  !p.left &&
  !p.disconnected &&
  p.vehicleId == null &&
  !p.parkour?.busy &&
  p.y < 0.56 &&
  distance(p, e) <= r &&
  clear(p, e, p.y + 1.25, 1.14, 0, g)
const around = (g, e, r) => distance(g.player, e) < r
const occupied = (g, e) =>
  g.actors.some((a) => a.hp && !a.sleep && distance(a, e) < 3.25 && clear(a, e, a.y + 1.18, 1.15, 0, g))

function lock(g) {
  if (canExtract(g)) return
  if (g.mode === 'rescue') return 'Secourez le contact SOS'
  if (g.mode === 'endless') return 'Tenez jusqu’à la vague 4'
  if (g.mode === 'signal') return 'Terminez la transmission'
  if (g.siege?.remaining > 0) return 'Terminez le siège'
  if (g.mode === 'horde') return 'Infectés à éliminer · ' + Math.max(0, g.quota - g.player.infectedKills)
  return 'Évacuation fermée'
}

export function portAction(g, input) {
  const state = g.transport,
    p = g.player
  if (
    !state ||
    g.phase !== 'ground' ||
    !hasRoutes(g.operation === 'bunker' ? 'bunker' : g.mode) ||
    g.vehicle ||
    g.extraction ||
    g.mission.transmitting ||
    !p.hp
  )
    return false
  if (dispatchAction(g, input)) return true
  const press = (text, action) => {
    g.prompt = { action: 'use', text }
    if (input.use) {
      if (action) action()
      else message(g, text)
    }
    return true
  }
  if (!state.salvaged && near(g, p, stranded, 3.2)) {
    if (state.searcher != null) return press('Porte blindée · ' + Math.ceil(5 - state.search) + ' s')
    if (p.carryPose) return press('Déposez le blessé pour forcer le fourgon')
    return press('Forcer le fourgon · 5 s · Alarme', () => {
      state.searcher = p.slot ?? 0
      state.search = 0
      g.noise = { ...stranded, until: g.time + 7 }
      spawnPack(g, 4, stranded, 15)
      message(g, 'Alarme · Tenez près du fourgon', 'build')
    })
  }
  if (!state.kit && near(g, p, tools, 2.7)) {
    if (p.carryPose) return press('Déposez le blessé pour prendre le kit')
    return press('Prendre le kit moteur · Hydravion', () => {
      state.kit = true
      message(g, 'Kit moteur récupéré · Rejoignez A au quai nord-est', 'loot')
    })
  }
  const exit = routes.find((e) => near(g, p, e, 4.18))
  if (!exit) return false
  if (exit === floatplane && !state.repaired) {
    if (!state.kit) return press('Kit moteur requis · K à ' + Math.ceil(distance(p, tools)) + ' m')
    if (state.technician != null)
      return press('Réparation en cours · ' + Math.round(state.repair * 100) + ' %')
    if (p.carryPose) return press('Déposez le blessé pour réparer')
    return press('Réparer le moteur · Restez sur place 5 s', () => {
      state.technician = p.slot ?? 0
      state.repair = 0
      g.noise = { ...floatplane, until: g.time + 6 }
      message(g, 'Moteur ouvert · Protégez le mécanicien', 'build')
    })
  }
  const reason = lock(g)
  if (reason) return press(reason)
  if (exit === convoy) {
    if (blocked13(site13(g))) return press(bulletin(g) ?? 'SEC-13 · Radio en attente')
    const arrival = service(g.phaseTime)
    if (!arrival.open) return press('Convoi dans ' + Math.ceil(arrival.wait) + ' s · Autre sortie H')
    if (!arrival.canBoard) return press('Départ imminent · Attendez le suivant ou rejoignez H')
  }
  if (crew(g).length > exit.capacity) return press('Capacité dépassée · Rejoignez H')
  return press('Embarquer · ' + exit.name + ' · Défendez la zone 8 s', () => {
    g.extraction = { exit, progress: 0, contested: false }
    g.noise = { x: exit.x, z: exit.z, until: g.time + 12 }
    message(g, exit.name + ' · Gardez le cercle libre', 'call')
    if (!g.siege) spawnPack(g, 2, exit, 16)
  })
}

function maintain(g, dt) {
  const state = g.transport
  if (state?.technician == null) return
  const p = g.squad ? g.squad[state.technician] : g.player
  if (g.extraction || !p?.hp || p.carryPose || !near(g, p, floatplane, 4.18)) {
    state.technician = null
    state.repair = 0
    message(g, 'Réparation interrompue · Le kit est conservé')
    return
  }
  state.repair = Math.min(1, state.repair + dt / repairTime)
  if (state.repair >= 1 - 1e-8) {
    state.repaired = true
    state.technician = null
    state.repair = 1
    message(g, 'Hydravion opérationnel · Embarquement au quai A', 'motor')
  }
}

// Each frame has one owner of the eight-second counter. The ordinary
// extraction path never advances a contested or late reservation.
export function stepRoutes(g, dt) {
  g.transport ??= initialRoutes()
  lineStep(g, dt)
  maintain(g, dt)
  const state = g.transport
  if (state.searcher != null) {
    const p = g.squad ? g.squad[state.searcher] : g.player
    if (!p?.hp || p.carryPose || g.extraction || !near(g, p, stranded, 3.2)) {
      state.searcher = null
      state.search = 0
      message(g, 'Fouille interrompue')
    } else if ((state.search += dt) >= 5 - 1e-8) {
      state.searcher = null
      state.salvaged = true
      placeCrate(g, 'medical', { x: -107, z: 65 })
      placeCrate(g, 'treasure', { x: -107, z: 67 })
      message(g, 'Fourgon ouvert · Soins et valeurs disponibles', 'loot')
    }
  }
  const e = specialExit(g)
  if (!e) return
  const cancel = (text) => {
    g.extraction = null
    message(g, text)
    return 'cancelled'
  }
  if (e === convoy && !service(g.phaseTime).open) return cancel('Convoi parti · Hydravion A ou hélicoptère H')
  const people = crew(g)
  const ready = people.filter((p) => readyForTransit(p) && near(g, p, e, 4.18))
  if (
    !ready.length ||
    !canExtract(g) ||
    people.length > e.capacity ||
    (e === floatplane && !g.transport.repaired)
  )
    return cancel('Embarquement annulé · Éloignement du point de départ')
  const trip = g.extraction
  const blocked = occupied(g, e)
  if (blocked && !trip.contested) message(g, 'Départ contesté · Éliminez les menaces dans le cercle')
  trip.contested = blocked
  if (blocked || ready.length < people.length) trip.progress = 0
  else trip.progress = Math.min(1, trip.progress + dt / hold)
  if (e === convoy && (1 - trip.progress) * hold > service(g.phaseTime).left - dt + 1e-8)
    return cancel('Trop tard pour ce départ · Prochain convoi ou hélicoptère H')
  if (trip.progress < 1 - 1e-8) return 'waiting'
  trip.progress = 1
  if (g.squad) g.rescues += people.filter((p) => p.carriedBy != null).length
  if (e.kind === 'column') settle13(g)
  return 'departed'
}

export function routeGoal(g) {
  const s = g.transport
  if (
    !s ||
    g.phase !== 'ground' ||
    !hasRoutes(g.operation === 'bunker' ? 'bunker' : g.mode) ||
    g.player.down ||
    g.mission.transmitting
  )
    return
  const arrival = service(g.phaseTime)
  const exit = specialExit(g)
  if (exit) {
    if (g.extraction.contested) return 'Dégagez le cercle · ' + exit.name
    const party = [g.player, ...(g.mates ?? [])]
    const count = party.filter((a) => readyForTransit(a) && near(g, a, exit, 4.18)).length
    if (count < party.length) return 'Tous à pied · ' + exit.name + ' · ' + count + '/' + party.length
    return (
      exit.name +
      ' · Tenez ' +
      Math.ceil((1 - g.extraction.progress) * hold) +
      ' s' +
      (exit === convoy ? '  /  Départ dans ' + Math.ceil(arrival.left) + ' s' : '')
    )
  }
  if (g.extraction) return
  const alert = bulletin(g)
  if (alert) return alert
  if (s.technician != null) return 'Moteur · ' + Math.floor(s.repair * 100) + ' % · Protégez la réparation'
  if (!canExtract(g)) return
  if (around(g, convoy, 35))
    return arrival.open
      ? arrival.canBoard
        ? 'C · Départ du convoi dans ' + Math.ceil(arrival.left) + ' s'
        : 'C · Fermeture · Prochain convoi dans ' + Math.ceil(arrival.left + 40) + ' s'
      : 'C · Prochain convoi dans ' + Math.ceil(arrival.wait) + ' s'
  if (around(g, floatplane, 29) || around(g, tools, 14)) {
    const target = s.kit ? floatplane : tools
    return (
      (s.repaired ? 'A · Hydravion prêt' : s.kit ? 'A · Réparez l’hydravion' : 'K · Kit moteur') +
      ' · ' +
      Math.ceil(distance(g.player, target)) +
      ' m'
    )
  }
}
