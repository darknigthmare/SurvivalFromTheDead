// The shot is sampled on the plane through the centre of the actor.
// Project the rigid inserts onto that plane; oblique armour is narrower.
// The bottom of the vest stays at the waist even on a seated casualty.
export function protectedZone(a, source, point) {
  if (!a.plates || !point || a.rest === 'floor') return null
  const dx = source.x - a.x,
    dz = source.z - a.z
  const length = Math.hypot(dx, dz) || 1
  const front = -(dx * Math.sin(a.yaw) + dz * Math.cos(a.yaw)) / length
  const across = Math.abs((point.x - a.x) * dz - (point.z - a.z) * dx) / length
  const scale = a.kind === 'brute' ? 1.17 : 1
  const y = (point.y - a.y - a.height) / scale
  if (a.crawl > 0.55) {
    // When prone the front plate is down. The steel pot and dorsal insert
    // are still exposed from above.
    return y > -0.095 && across < 0.14 * scale
      ? 'helmet'
      : front < 0.35 && y > -0.28 && across < 0.19 * scale
        ? 'back'
        : null
  }
  if (y > -0.116 || (front < 0.44 && y > -0.229)) return 'helmet'
  if (y > -0.354 || y < -0.788 || Math.abs(front) < 0.39) return null
  const width = (y > -0.61 ? 0.21 : 0.172) * scale
  if (across > width * Math.abs(front) + 0.018) return null
  return front > 0 ? 'chest' : 'back'
}
