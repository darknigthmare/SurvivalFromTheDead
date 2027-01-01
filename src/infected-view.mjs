import { strikes } from './infected-attack.mjs'

// Les confirmations réseau restent les références du combat. La pose
// seule parcourt le dernier segment reçu, dans une fenêtre de 80 ms au
// plus. Sa phase et ses appuis utilisent exactement le même temps.
const transitions = new WeakMap()

export function displayPose(body, now) {
  const edge = transitions.get(body)
  if (!edge) return null
  const t = Math.max(0, Math.min(1, (now - edge.start) / edge.duration))
  const pose = edge.pose
  pose.x = edge.x + (body.x - edge.x) * t
  pose.y = edge.y + (body.y - edge.y) * t
  pose.z = edge.z + (body.z - edge.z) * t
  pose.time = edge.from + (edge.to - edge.from) * t
  pose.rise = edge.rise + ((body.rise ?? 0) - edge.rise) * t
  return pose
}

export function linkPose(body, next, from, to, now) {
  if (!strikes[next.kind]) return
  const delta = to - from
  if (
    !(delta > 0 && delta < 0.19) ||
    body.kind !== next.kind ||
    body.dead ||
    next.dead ||
    next.hit ||
    next.attack ||
    next.stagger ||
    body.rest !== next.rest
  ) {
    transitions.delete(body)
    return
  }
  const last = displayPose(body, now) ?? body
  const dist = Math.hypot(next.x - last.x, next.y - last.y, next.z - last.z)
  if (!(dist < 0.62)) {
    transitions.delete(body)
    return
  }
  // Limite le décalage sur les coureurs, y compris à 10 trames/s.
  const blend = dist > 0.24 ? 1 - 0.24 / dist : 0
  const first = last === body ? from : last.time
  const edge = transitions.get(body) ?? { pose: {} }
  edge.from = first + blend * (to - first)
  edge.to = to
  edge.x = last.x + blend * (next.x - last.x)
  edge.y = last.y + blend * (next.y - last.y)
  edge.z = last.z + blend * (next.z - last.z)
  edge.rise = last.rise ?? 0
  edge.start = now
  edge.duration = Math.max(1, Math.min(80, delta * 1000))
  transitions.set(body, edge)
}
