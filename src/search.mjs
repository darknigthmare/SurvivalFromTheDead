import { clear, distance } from './sim-space.mjs'

// A lone case remains reachable from any direction. In a pile, looking
// directly at one outranks a nearer case behind the player's shoulder.
export function focusedCase(g, p = g.player, reach = 2.6) {
  let best = Infinity,
    choice
  const sin = Math.sin(p.yaw || 0),
    cos = Math.cos(p.yaw || 0)
  for (const c of g.crates) {
    if (c.bearer != null) continue
    const d = distance(p, c)
    if (d >= reach) continue
    const forward = (sin * (p.x - c.x) + cos * (p.z - c.z)) / Math.max(0.01, d)
    const score = d + 0.89 * (1 - forward)
    if (score >= best || ((g.phase === 'ground' || g.flight || g.tokyo) && !clear(p, c, 0.8, 0.8, 0, g)))
      continue
    best = score
    choice = c
  }
  return choice
}
