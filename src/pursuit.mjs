import { distantPulse } from './distant-horde.mjs'
import { activate } from './horde-aggregate.mjs'
import { distance, street, clear } from './sim-space.mjs'
import { floorMap } from './heights-space.mjs'
import { spawn } from './sim-actors.mjs'
import { portals } from './heights-layout.mjs'

// Les individus gardent leur identifiant, leurs blessures et leur secteur
// de comptage. Le transit ne fait aucun dégât. Une arrivée bloquée attend.
export function followRoad(g, e, up) {
  const gate = up ? e : e.entry
  const zone = up ? 'heights' : 'ground'
  const state = (g.pursuit ??= { arrivals: 0, queue: [] })
  const chosen = g.actors
    .filter(
      (a) =>
        a.hp &&
        !a.memory &&
        !a.sleep &&
        !a.floor &&
        !a.flight &&
        !a.vault &&
        a.kind !== 'rival' &&
        distance(gate, a) < 26 &&
        clear(a, gate, 0.9, 0.9, 0.2, g),
    )
    .sort((a, b) => distance(a, gate) - distance(b, gate))
  const index = portals.indexOf(e)
  const before = state.queue.length
  const capacity = Math.min(8 - before, g.squad ? 6 : 4)
  if (capacity <= 0) return
  for (const a of chosen.slice(0, capacity)) {
    g.actors.splice(g.actors.indexOf(a), 1)
    g.horde--
    const { target, waypoint, obstruction, rally, ...body } = a
    const eta = g.time + 4 + (distance(gate, a) + 4) / a.pace + (state.queue.length - before) * 0.6
    state.queue.push({ zone, index, eta, body })
  }
  // Le bruit des moteurs attire une petite avant-garde de la colonne
  // la plus proche. Sortir les effectifs de la réserve dès la bifurcation.
  if (up && g.front?.reserve) {
    const column = g.front.groups
      .filter((b) => b.count)
      .sort((a, b) => distance(a, gate) - distance(b, gate))[0]
    if (column) {
      const count = Math.min(capacity - state.queue.length + before, column.count, g.vehicle ? 4 : 2)
      for (let i = 0; i < count; i++) {
        const returning = column.returning.pop()
        activate(g.front, 1)
        column.count--
        const eta = g.time + 5 + distance(column, gate) / (returning?.pace ?? 3.1) + i * 1.35
        state.queue.push({
          index,
          zone,
          eta,
          sector: column.id,
          returning,
          kind: returning?.kind ?? (i === 0 ? 'runner' : 'walker'),
        })
      }
    }
  }
  if (state.queue.length > before) {
    state.queue.sort((a, b) => a.eta - b.eta)
    g.events.push({ type: 'radio', text: 'Une colonne suit vos traces sur l’A7' })
  }
}
export function pursuitView(g) {
  const s = g.pursuit
  if (!s) return null
  const q = s.queue.filter((q) => q.zone === g.phase)
  return { arrivals: s.arrivals, count: q.length, index: q[0]?.index, eta: q[0]?.eta }
}
export function roadPulse(g) {
  distantPulse(g)
  if (!g.pursuit?.queue.length || !['ground', 'heights'].includes(g.phase) || g.time < g.pursuit.retry) return
  const q = g.pursuit.queue.find((a) => a.zone === g.phase)
  if (!q || q.eta > g.time) return
  g.pursuit.retry = g.time + 0.62
  if (g.actors.length >= g.actorBudget) return
  const gate = portals[q.index]
  const up = g.phase === 'heights'
  const map = up ? { baseSpace: floorMap(0, null, true) } : g
  const start = up ? gate.entry : gate
  const players = g.squad ?? [g.player]
  for (const n of [0, 1.52, -1.52, 3.04, -3.04]) {
    const east = !up && gate.x > 0
    const pt = street(start.x + (east ? -1.5 : n), start.z + (east ? n : -1.6 * Math.sign(start.z)), map)
    if (
      distance(pt, start) > 5 ||
      !clear(pt, pt, 0, 0, 0.49, map) ||
      players.some((p) => !p.left && distance(p, pt) < 4.5) ||
      g.actors.some((a) => a.hp && distance(a, pt) < 1.17) ||
      g.vehicles?.some((v) => distance(v, pt) < v.length * 0.62)
    )
      continue
    const a = spawn(g, q.body?.kind ?? q.kind, pt, q.body?.id ?? q.returning?.id)
    if (!a) return
    if (q.body) Object.assign(a, q.body)
    else Object.assign(a, q.returning ?? {}, { sector: q.sector })
    Object.assign(a, pt, { floor: 0, y: 0, speed: 0, think: 0, trail: g.time + 30, cooldown: 1.15 })
    g.pursuit.queue.splice(g.pursuit.queue.indexOf(q), 1)
    ++g.pursuit.arrivals
    if (g.time >= (g.pursuit.alert ?? 0)) {
      g.events.push({ type: 'radio', text: 'Contact à la porte · ' + gate.name })
      g.pursuit.alert = g.time + 5
    }
    return
  }
}
