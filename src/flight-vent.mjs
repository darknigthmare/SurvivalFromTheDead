import { cabinInertia } from './cabin-dynamics.mjs'
import { distance } from './sim-space.mjs'

export const ventFace = { x: 0, z: 10.722, y: 1.49 }

// The circulation fan loses a relay under a gust or following a hard impact.
// Isolation lasts until the next pressure surge. This buys another evacuation
// window but a person already converted cannot be reversed.
export function circulate(g, dt) {
  const f = g.flight
  const t = g.phaseTime
  const v = (f.vent ??= { travel: 0, isolated: 0, saved: 0 })
  const window = t <= 15 + 1e-8 && f.elapsed < 15 ? 15 : 30
  if (f.infected.length === f.sections.length || f.elapsed >= 30) {
    v.active = false
    return
  }
  if (v.isolated >= window) return
  if (!v.active) {
    const shock = g.hearing?.drops?.some((a) => a >= 0) || g.noise?.until > g.time
    const load = cabinInertia(g).load
    if (t < window - 10 && !shock && load < 1.14) return
    v.active = true
    v.due = window
    v.start = t
    v.travel = 0
    v.owner = null
    g.events.push({
      type: 'radio',
      text: 'NEX-13 · Recirculation contaminée. Isolez la ventilation sur la cloison arrière avant la prochaine poussée.',
    })
  }
  // One patient per exposed compartment, in the same order used by turnPatient.
  // Evacuation removes them from the queue. An already exposed person keeps
  // their progress and symptoms as they head for safety.
  const exposed = []
  for (const a of f.passengers) {
    if (a.rescued || a.seated !== 1 || exposed.includes(a.section)) continue
    const index = f.sections.indexOf(a.section)
    if (
      f.infected.includes(a.section) ||
      !f.infected.some((s) => Math.abs(f.sections.indexOf(s) - index) === 1)
    )
      continue
    exposed.push(a.section)
    const remain = Math.max(dt, v.due - t + dt)
    a.fever = Math.min(1, (a.fever || 0) + ((1 - (a.fever || 0)) * dt) / remain)
    if (!a.coughed && a.fever >= 0.58) {
      a.coughed = true
      g.events.push({
        type: 'radio',
        text: 'Toux · ' + a.section + ' · Libérez le malade ou coupez la ventilation arrière',
      })
    }
  }
}

export function isolate(g, input, dt) {
  const p = g.player,
    f = g.flight,
    v = f.vent
  if (!v?.active) return false
  const id = p.slot ?? 0
  const near = distance(p, ventFace) < 1.36 && -Math.cos(p.yaw) > 0.63 && p.hp && !p.left && !p.down
  if (
    v.owner != null &&
    !(g.squad ?? [p]).some(
      (a) =>
        (a.slot ?? 0) === v.owner &&
        a.hp &&
        !a.left &&
        !a.down &&
        !a.disconnected &&
        distance(a, ventFace) < 1.36 &&
        -Math.cos(a.yaw) > 0.63,
    )
  ) {
    v.owner = null
    v.travel = 0
  }
  if (!near) return false
  f.task = null
  if (v.owner == null && input.use) v.owner = id
  if (v.owner === id) v.travel = Math.min(1, v.travel + dt / 1.125)
  g.prompt = {
    action: 'use',
    text:
      'Isoler l’air · ' +
      Math.ceil(v.due - g.phaseTime) +
      ' s' +
      (v.travel ? ' · ' + Math.floor(100 * v.travel) + ' %' : ''),
  }
  if (v.travel >= 1) {
    v.isolated = v.due
    v.active = false
    v.saved++
    f.consumed = true
    g.prompt = null
    g.events.push({ type: 'airDoor', ...ventFace, text: 'Circuit fermé · Diffusion interrompue' })
  }
  return true
}

export function ventClock(g) {
  const v = g.flight?.vent
  return v?.active ? 'Air · Cloison arrière · ' + Math.max(0, Math.ceil(v.due - g.phaseTime)) + ' s' : ''
}
