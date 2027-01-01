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

// Repère de la tenue au repos. Deux coordonnées en millimètres, ou
// azimut en milliradians sur le casque. La zone interdit la projection
// sur le côté opposé du gilet. Une nouvelle liste sert aussi de delta.
export const maxScars = 6
export function dent(a, source, point, zone) {
  const scale = a.kind === 'brute' ? 1.17 : 1
  const dx = source.x - a.x,
    dz = source.z - a.z
  const dist = Math.hypot(dx, dz) || 1
  const sin = Math.sin(a.yaw),
    cos = Math.cos(a.yaw)
  const front = -(dx * sin + dz * cos) / dist
  const side = (dx * cos - dz * sin) / dist
  const lateral = ((point.z - a.z) * dx - (point.x - a.x) * dz) / dist
  const height = 1.79 + (point.y - a.y - a.height) / scale
  const clip = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
  const helmet = zone === 'helmet'
  const u = helmet
    ? Math.atan2(side, front) + Math.asin(clip(lateral / (0.15 * scale), -0.91, 0.91))
    : clip(lateral / ((a.kind === 'brute' ? 1.37 : 1.13) * (front || -1)), -0.135, 0.135)
  const v = helmet
    ? clip(height, front > 0.44 ? 1.716 : 1.675, 1.776)
    : clip(a.crawl > 0.55 ? height - 0.31 : height, 1.067, 1.383)
  const mark = [helmet ? 2 : zone === 'chest' ? -1 : 1, Math.round(u * 1000), Math.round(v * 1000)]
  const old = a.scars ?? []
  if (old.some((m) => m[0] === mark[0] && m[1] === mark[1] && m[2] === mark[2])) return
  a.scars = [...old.slice(1 - maxScars), mark]
}
