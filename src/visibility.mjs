import { clear } from './sim-space.mjs'

// Les ombres ont leur propre vue. Laisser une marge à courte distance et ne
// retirer une silhouette éloignée que si tête et épaules sont toutes masquées.
export function hidden(g, eye, body, economy, crate = false) {
  if (
    g.phase !== 'earth' &&
    g.phase !== 'tokyo' &&
    g.phase !== 'paris' &&
    g.phase !== 'alps' &&
    g.phase !== 'ground' &&
    g.phase !== 'bunker' &&
    g.phase !== 'metro' &&
    g.phase !== 'heights'
  )
    return false
  const x = body.x - eye.x,
    z = body.z - eye.z
  const d = Math.hypot(x, z)
  if (d < (economy ? 16 : 31)) return false
  if (crate && d > (economy ? 48 : 108)) return true
  if (!crate && body.kind === 'player') return false
  const head = (body.y || 0) + (crate ? 1.12 : (body.height || 1.85) + 0.32)
  if (clear(eye, body, eye.y, head, 0, g)) return false
  const pad = (crate ? 0.7 : (body.radius || 0.38) + 0.18) / d
  return [-1, 1].every(
    (side) =>
      !clear(eye, { x: body.x + side * z * pad, z: body.z - side * x * pad }, eye.y, head - 0.33, 0, g),
  )
}

export function qualityLevel(distance, economy, previous = 0) {
  if (distance > (economy ? 34 : 61) - (previous === 2 ? 4 : 0)) return 2
  return distance > (economy ? 13 : 24) - (previous ? 2 : 0) ? 1 : 0
}
