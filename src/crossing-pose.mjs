// Seules la caméra et la coque interpolent. Le cap, les contacts de rive
// et l’autorisation d’accoster restent ceux de la simulation de l’hôte.
const motion = new WeakMap()
export function receiveVessel(previous, next, now = performance.now()) {
  if (!previous || !next) return
  const dt = next.clock - previous.clock
  if (
    !(dt > 0 && dt <= 0.28) ||
    Math.hypot(previous.x - next.x, previous.z - next.z) > (next.towing ? 18 : 5)
  )
    return
  const from = sailPose(previous, now)
  motion.set(next, { from, now, duration: Math.min(135, dt * 1000) })
}

export function sailPose(q, now = performance.now()) {
  const transition = motion.get(q)
  if (!transition) return q
  const { from, duration } = transition
  const k = Math.max(0, 1 - (now - transition.now) / duration)
  if (!k) return q
  const angle = from.yaw - q.yaw
  const yaw = q.yaw + k * Math.atan2(Math.sin(angle), Math.cos(angle))
  const result = { ...q, yaw }
  for (const key of ['x', 'z', 'turn', 'speed', 'clock']) result[key] += k * (from[key] - q[key])
  return result
}
