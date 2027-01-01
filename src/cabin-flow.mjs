import { doorway } from './flight-layout.mjs'
import { distance } from './sim-space.mjs'

// A route has two perpendicular legs. Returning from a blocked exit adds
// a third one. Measure obstacles along the legs, never through a seat.
function between(v, from, to, margin) {
  return v >= Math.min(from, to) - margin && v <= Math.max(from, to) + margin
}
function onRoute(a, door, body) {
  const corner = Math.abs(a.z - door.z) < 0.067
  return (
    (!corner && Math.abs(body.x) < 0.73 && between(body.z, a.z, door.z, 0.24)) ||
    (Math.abs(body.z - door.z) < 0.72 && between(body.x, corner ? a.x : 0, door.x, 0.23))
  )
}
function cost(g, a, i) {
  const f = g.flight,
    door = doorway(f, i)
  let score = Math.abs(door.z - a.z) + Math.abs(door.x - a.x)
  if (i && f.blaze > 0.39) score += 21
  if (g.actors.some((b) => b.hp > 0 && onRoute(a, door, b))) score += 27
  for (const b of f.passengers) {
    if (b !== a && b.rescued && b.goal === i && distance(b, door) < 4) score += 1.65
  }
  for (const b of g.squad ?? [g.player]) {
    if (b.hp > 0 && !b.left && distance(b, door) < 1.5) score += 2.15
  }
  return score
}

function notice(g, text) {
  if (g.phaseTime < (g.flight.nextNotice ?? 0)) return false
  g.events.push({ type: 'message', text })
  g.flight.nextNotice = g.phaseTime + 1.7
  return true
}

function route(g, a) {
  const f = g.flight
  if (!f.opened) a.goal = 1
  else if (a.goal == null || g.phaseTime >= (a.review ?? 0)) {
    const delta = cost(g, a, 1) - cost(g, a, 0)
    // Keep an assigned exit until the alternative is materially better.
    const goal = a.goal == null || Math.abs(delta) > 2.5 ? Number(delta <= 0) : a.goal
    if (a.goal != null && a.goal !== goal) {
      f.diverted = (f.diverted ?? 0) + 1
      notice(g, 'Repli vers la porte ' + doorway(f, goal).name)
    }
    a.goal = goal
    a.review = g.phaseTime + 0.27
  }
  return doorway(f, a.goal)
}

// Once committed to a door a traveller clears the junction first. Priority
// applies only at a merge, never by overtaking someone in the same lane.
function yields(a, b, door) {
  if (a === b || !b.rescued || b.seated || b.goal !== a.goal) return false
  const gap = Math.abs(a.z - door.z),
    other = Math.abs(b.z - door.z)
  const side = Math.sign(door.x)
  if (other < 0.067 && gap < 0.067) return (b.x - a.x) * side > 0 || (b.x === a.x && b.id < a.id)
  if (gap < 0.067) return false
  if (other < 0.067) return Math.abs(b.x) < 0.67
  if ((a.z - door.z) * (b.z - door.z) > 0) return other < gap || (other === gap && b.id < a.id)
  return (
    (Number(!!b.urgent) - Number(!!a.urgent) ||
      Number(!!b.litter) - Number(!!a.litter) ||
      a.hp - b.hp ||
      gap - other ||
      a.id - b.id) > 0
  )
}

export function steerPassenger(g, a, dt) {
  const f = g.flight,
    door = route(g, a)
  const crossing = Math.abs(door.z - a.z) < 0.067
  const returning = !crossing && Math.abs(a.x) > 0.34
  const direction = Math.sign(door.z - a.z)
  let target = crossing ? door : returning ? { x: 0, z: a.z } : { x: 0, z: door.z }
  let pace = 3.06
  a.flow = 'move'
  const threat = g.actors.find(
    (b) =>
      b.hp > 0 &&
      distance(a, b) < 1.21 &&
      (onRoute(a, door, b) || (returning && Math.abs(b.z - a.z) < 0.7 && between(b.x, a.x, 0, 0))),
  )
  const fire = a.goal && f.blaze > 0.39 && Math.abs(a.z - door.z) < 1.55 && !returning
  if (threat || fire) {
    const gap = threat ? distance(a, threat) : Math.abs(a.z - door.z)
    a.flow = 'hold'
    if (a.wait == null) a.wait = 0
    a.wait += dt
    if (!a.warned && a.wait >= 0.46)
      a.warned = notice(
        g,
        fire ? 'Évacuation suspendue · Éteignez le feu' : 'Évacuation suspendue · Dégagez l’allée',
      )
    if (gap > (fire ? 1.49 : 1.16) || returning) return (a.speed = 0)
    a.flow = 'back'
    pace = 1.67
    if (crossing && Math.abs(a.x) > 0.04) target = { x: 0, z: a.z }
    else {
      const z = a.z + (crossing ? 1 : -direction)
      if (z > 10.36 || z < -9.93) return (a.speed = 0)
      target = { x: 0, z }
    }
  } else {
    a.wait = 0
    a.warned = false
    if (!crossing && !returning) {
      const teammate = (g.squad ?? [g.player]).find(
        (b) => b.hp > 0 && !b.left && Math.abs(b.x) < 0.58 && Math.abs(b.z - a.z) < 1.04,
      )
      const opposing = f.passengers.some(
        (b) => b !== a && b.rescued && !b.seated && b.goal !== a.goal && distance(a, b) < 1.75,
      )
      if (teammate || opposing) {
        const side = opposing ? direction : teammate.x > 0 ? -1 : 1
        target = { x: 0.31 * side, z: a.z + direction * Math.min(0.35, Math.abs(door.z - a.z)) }
        pace *= 0.94
      }
    }
  }
  const d = distance(a, target)
  const step = Math.min(d, pace * dt) / Math.max(0.001, d)
  const next = { x: a.x + (target.x - a.x) * step, z: a.z + (target.z - a.z) * step }
  for (const b of f.passengers) {
    if (a === b || !b.rescued || b.seated) continue
    const gap = distance(next, b)
    const merge = !crossing && Math.abs(a.z - door.z) < 0.83 && Math.abs(b.z - door.z) < 0.98
    if (
      (gap < 0.64 && gap < distance(a, b) && (a.flow === 'back' || yields(a, b, door))) ||
      (merge && yields(a, b, door))
    ) {
      a.flow = 'queue'
      return (a.speed = 0)
    }
  }
  a.speed = pace
  const yaw =
    a.flow === 'back'
      ? Math.atan2(target.x - a.x, target.z - a.z)
      : Math.atan2(a.x - target.x, a.z - target.z)
  const turn = Math.atan2(Math.sin(yaw - a.yaw), Math.cos(yaw - a.yaw))
  a.yaw += Math.sign(turn) * Math.min(Math.abs(turn), dt * 13.2)
  a.x = next.x
  a.z = next.z
}
