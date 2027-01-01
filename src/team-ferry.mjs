import { newPact, pactAction, pactLabel } from './team-pact.mjs'
import { exits } from './world-layout.mjs'
import { distance, clear, street, walkingSpace } from './sim-space.mjs'
import { placeCrate } from './sim-supplies.mjs'
import { spawnPack } from './sim-actors.mjs'

const quay = exits.find((e) => e.kind === 'boat')
const crossing = 16
const inRange = (g, p) =>
  !p.left &&
  p.hp &&
  !p.disconnected &&
  !p.parkour?.busy &&
  p.y < 1.8 &&
  distance(p, quay) <= 5 &&
  clear(p, quay, 1.48, 1.3, 0, g)

export function startFerry(g) {
  g.duel = {
    ferry: true,
    pact: newPact(),
    position: quay,
    capacity: Math.max(1, Math.ceil((g.squad.length * 3) / 8)),
    queue: [],
    departed: [],
    points: [0, 0],
    remaining: 240,
    status: 'Appeler la vedette',
    winner: null,
  }
  for (const x of [-32, 32]) placeCrate(g, 'medical', street(x, -7, walkingSpace(g)))
  g.events.push({
    type: 'radio',
    text: 'Ponton nord · Bornes de trêve au garde-corps · Places individuelles',
  })
}
export function boardingAction(g, p, input) {
  if (g.outcome) return false
  if (pactAction(g, p, input)) return true
  if (!inRange(g, p)) return false
  const d = g.duel
  if (g.wings) {
    g.prompt = { action: 'use', text: 'Couloir aérien occupé · Couvrez le quai' }
    return true
  }
  if (d.pact?.brokenBy === p.slot && g.time < d.pact.barredUntil) {
    g.prompt = {
      action: 'use',
      text: 'Rupture · Réservation bloquée ' + Math.ceil(d.pact.barredUntil - g.time) + ' s',
    }
    return true
  }
  const pos = d.queue.indexOf(p.slot)
  if (pos >= 0) {
    g.prompt = {
      action: 'use',
      text:
        pos < d.capacity
          ? 'Place ' + (pos + 1) + ' · Restez à quai'
          : 'En attente · ' + (pos - d.capacity + 1) + ' · Maintenez votre position',
    }
    return true
  }
  g.prompt = { action: 'use', text: !g.extraction ? 'Appeler la dernière vedette' : 'Réserver une place' }
  if (!input.use) return true
  d.queue.push(p.slot)
  if (!g.extraction) {
    g.extraction = { exit: quay, progress: 0 }
    d.remaining = crossing
    g.noise = { ...quay, until: g.time + 11 }
    spawnPack(g, 6, quay, 16)
    g.events.push({ type: 'call', text: 'Vedette en route · Défendez votre place pendant 16 s' })
  }
  return true
}

function depart(g) {
  const d = g.duel
  d.departed = d.queue.slice(0, d.capacity)
  const score = [0, 0]
  for (const slot of d.departed) ++score[g.squad[slot].side - 1]
  d.points = score
  d.winner = score[0] === score[1] ? 0 : score[0] > score[1] ? 1 : 2
  g.outcome = 'ended'
  g.events.push({ type: 'end', text: 'Vedette partie · ' + d.departed.length + ' à bord' })
}
export function finishFerry(g, seconds) {
  if (g.outcome) return
  const d = g.duel
  d.queue = d.queue.filter((slot) => inRange(g, g.squad[slot]))
  if (g.wings) {
    d.status = 'Second vol en approche'
    return
  }
  if (!g.squad.some((p) => p.hp && !p.left)) return depart(g)
  d.remaining = Math.max(0, d.remaining - seconds)
  if (g.extraction) {
    g.extraction.progress = 1 - d.remaining / crossing
    d.status = d.queue.length >= d.capacity ? 'Complet' : 'Embarquement'
    if (d.remaining <= 1e-8) return depart(g)
  } else if (d.remaining <= 1e-8) {
    // Le capitaine effectue une dernière approche, même sans signal radio.
    d.remaining = crossing
    g.extraction = { exit: quay, progress: 0 }
    g.events.push({ type: 'call', text: 'Dernier appel · Présentez-vous à l’embarcadère' })
  } else d.status = 'Embarcadère'
}
export function ferryResult(g, p) {
  return g.outcome ? (g.duel.departed.includes(p.slot) ? 'extracted' : 'dead') : null
}
export function ferryGoal(g) {
  const d = g.duel,
    p = g.player
  if (p.eliminated) return 'Éliminé · Départ de la vedette en attente'
  if (p.down)
    return (
      (g.extraction ? 'Élimination dans ' : 'Retour dans ') + Math.ceil(p.down) + ' s · Réanimation possible'
    )
  const pos = d.queue.indexOf(p.slot)
  const label =
    pos === -1
      ? d.status + ' · ' + Math.ceil(distance(p, d.position)) + ' m'
      : pos < d.capacity
        ? 'Place ' + (pos + 1) + ' · Défendez le quai'
        : 'Attente ' + (pos - d.capacity + 1)
  return (
    (pactLabel(g) || d.team) +
    ' · ' +
    label +
    ' · ' +
    Math.min(d.queue.length, d.capacity) +
    '/' +
    d.capacity +
    ' · ' +
    Math.ceil(d.remaining) +
    ' s'
  )
}
