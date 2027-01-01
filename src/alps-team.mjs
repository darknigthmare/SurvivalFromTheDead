import { flyAlps, alpineSpace, alpineStride, cold, nearby, escort, progress } from './alps.mjs'
import { grade, stations, register } from './alps-layout.mjs'
import { clear, distance, navigator } from './sim-space.mjs'
import { pickup } from './simulation.mjs'
import { readyForTransit } from './team-carry.mjs'
import { regroup } from './operations.mjs'

const available = (p) => p && p.hp && !p.disconnected && !p.left
const near = (g, p, q, r) => distance(p, q) <= r && clear(p, q, 0, 0, 0, g)
export function flyTeamAlps(g) {
  flyAlps(g)
  for (const p of g.squad) {
    p.z = 68
    p.thermal = { heat: 100, warning: false, lift: 0 }
  }
}
export function teamLanded(g) {
  for (const p of g.squad) {
    Object.assign(p, { y: grade(p.z), vy: 0, pitch: 0, stamina: 100 })
    delete p.floor
  }
  g.navigate = navigator(g)
}
export function altitudeStep(g, input, dt) {
  const p = g.player
  alpineStride(g, input, dt, p.thermal)
  cold(g, dt, p.thermal)
}

export function alpineUse(g, input, carrying) {
  const p = g.player
  // Une civière peut appeler les secours depuis le cercle. Le pilote
  // doit déposer le blessé avant de fouiller ou d'actionner une commande.
  if (carrying && !stations.some((e) => near(g, p, e, 4.8))) return
  nearby(g, input, pickup)
}

function nextGuide(g) {
  const a = g.alps
  if (!a.joined) return g.player
  const current = g.squad[a.guide]
  if (available(current)) return current
  const next = g.squad.filter(available).sort((p, q) => distance(p, a.noor) - distance(q, a.noor))[0]
  if (next) {
    a.guide = next.slot
    g.events.push({ type: 'radio', text: 'Noor suit J' + (next.slot + 1) + ' · Relais automatique' })
  }
  return next ?? current ?? g.player
}

function teamExit(g, dt) {
  const crew = g.squad.filter((p) => !p.left),
    ride = g.extraction,
    e = ride.exit
  const atGate = (p) => near(g, p, e, 4.8)
  const n = g.alps.noor
  if (!n.hp || !atGate(n) || !crew.some((p) => available(p) && atGate(p))) {
    g.extraction = null
    g.events.push({ type: 'message', text: 'Départ annulé · Regroupez-vous avec Noor' })
    return
  }
  if (!regroup(ride, crew, (p) => readyForTransit(p) && atGate(p))) return
  ride.progress = Math.min(1, ride.progress + dt / 8)
  if (ride.progress < 1 - 1e-8) return
  ride.progress = 1
  g.rescues += crew.filter((p) => p.carriedBy != null).length
  g.outcome = 'extracted'
}

export function teamAlpsStep(g, dt) {
  const leader = g.player
  const a = g.alps
  g.player = nextGuide(g)
  // Les horloges de Noor, de la copie et du départ n'avancent qu'une fois
  // par pas de serveur, quel que soit le nombre de connexions.
  escort(g, dt)
  if (a.recording) {
    const reader = g.squad[a.reader]
    const ready = (p) => available(p) && near(g, p, register, 2.45) && !p.carryPose
    const writer = ready(reader) ? reader : g.squad.find(ready)
    if (writer && writer !== reader) {
      a.reader = writer.slot
      g.events.push({ type: 'radio', text: 'Copie reprise par J' + (writer.slot + 1) })
    }
    if (!writer) {
      a.recording = false
      a.copy = 0
      g.events.push({ type: 'radio', text: 'Copie interrompue · Rejoignez le terminal' })
    } else {
      g.player = writer
      progress(g, dt)
    }
  } else if (g.extraction) teamExit(g, dt)
  g.player = leader
  g.rain = a.storm
}

export function alpineView(g, p) {
  if (!g.alps) return null
  const { noor, joined, powered, registry, copy, recording, guide, reader, storm } = g.alps
  return { noor, joined, powered, registry, copy, recording, guide, reader, storm, ...p.thermal }
}

export function restoreAlpine(g) {
  const a = g.alps
  if (!a) {
    if (g.phase === 'alps') throw Error('Massif manquant')
    return
  }
  if (
    g.operation !== 'alps' ||
    !['drop', 'alps'].includes(g.phase) ||
    !Array.isArray(a.arrivals) ||
    !g.squad.every((p) => Number.isFinite(p.thermal?.heat) && Number.isFinite(p.thermal?.lift)) ||
    (g.phase === 'alps' && (!a.noor || ![a.noor.hp, a.noor.x, a.noor.z].every(Number.isFinite)))
  )
    throw Error('Massif invalide')
  g.baseSpace = alpineSpace()
  a.arrivals = new Set(a.arrivals)
  a.patientRoute = navigator(g)
  if (g.extraction) {
    const exit = stations.find((s) => s.id === g.extraction.exit?.id)
    if (!exit || !a.registry) throw Error('Issue alpine invalide')
    g.extraction.exit = exit
  }
}
