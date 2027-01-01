import { distance, clear } from './sim-space.mjs'

// Two visible, obstacle-free perches. Crossing birds give a clue that a
// nearby street has been disturbed, including before turning the corner.
export function flockSites(g) {
  const q = g.earth,
    m = g.baseSpace
  const flocks = []
  const floor = (p) => m.ground?.(p.x, p.z) ?? 0
  for (const anchor of [g.player, ...q.posts, ...(m.parking?.cars ?? []).slice(0, 32)]) {
    if (flocks.length === 10) break
    for (let i = 0; i < 16; i++) {
      const theta = (anchor.yaw ?? 0) + i * 2.39
      const x = anchor.x - 11 * Math.sin(theta),
        z = anchor.z - 11 * Math.cos(theta)
      const a = m.street(x, z)
      if (distance(a, anchor) < 5 || flocks.some((f) => distance(a, f.a) < 30)) continue
      const u = Math.cos(theta),
        v = -Math.sin(theta)
      let b = m.street(a.x + u * 13, a.z + v * 13)
      if (distance(a, b) < 6 || distance(a, b) > 18 || !clear(a, b, 0, 0, 1.35, g)) continue
      a.y = floor(a)
      b.y = floor(b)
      if (Math.abs(a.y - b.y) > 2 || !clear(a, b, a.y + 2.6, b.y + 2.6, 1, g)) continue
      if (m.shops?.some((s) => distance(a, s) < 6 || distance(b, s) < 6)) continue
      flocks.push({ a, b, start: -100, reverse: true })
      break
    }
  }
  return flocks
}

export function startle(g, flocks) {
  for (const f of flocks) {
    const from = f.reverse ? f.a : f.b
    if (g.time - f.start < 7 || distance(g.player, from) > 48) continue
    const noise = g.noise?.until > g.time && distance(g.noise, from) < 26
    if (
      !noise &&
      distance(g.player, from) > (g.player.speed > 4.6 ? 8 : 4) &&
      !g.actors.some((a) => a.hp && !a.sleep && distance(a, from) < 3.8)
    )
      continue
    f.start = g.time
    f.reverse = !f.reverse
    g.events.push({ type: 'wings', x: from.x, y: from.y + 0.36, z: from.z })
  }
}
export function birdPose(f, i, time, out) {
  const from = f.reverse ? f.b : f.a,
    to = f.reverse ? f.a : f.b
  const age = time - f.start - 0.071 * i
  const u = Math.min(1, Math.max(0, age / 2.5))
  const k = u * u * (3 - 2 * u)
  const lift = 4 * u * (1 - u)
  const x = from.x + (to.x - from.x) * k,
    z = from.z + (to.z - from.z) * k
  out.x = x + 0.57 * Math.sin(i * 8.46)
  out.z = z + 0.57 * Math.cos(i * 8.46)
  out.y = from.y + (to.y - from.y) * k + (0.18 + i * 0.003) + lift * (2.5 + i * 0.38)
  const facing = Math.atan2(from.x - to.x, from.z - to.z)
  out.yaw = facing + (1 - lift) * (0.27 * Math.sin(time * 0.7 + i) + i * 1.35)
  out.bend = lift > 0.01 ? 0.84 * Math.sin(age * 39 + i * 0.24) : -0.83
  out.pitch = 0.6 * (1 - 2 * u) * lift + (0.5 + 0.5 * Math.sin(i * 2.4 + time * 5)) ** 8 * -0.56 * (1 - lift)
  return out
}
