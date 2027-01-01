import { wardWater } from './tokyo-layout.mjs'
import { shore, districts } from './world-layout.mjs'
import { cargo } from './cargo-layout.mjs'

const gravity = 9.81
export function ceiling(g, x, z) {
  if (g.phase === 'plane') return g.flight ? 2.758 : z > cargo.lip ? cargo.ceiling : Infinity
  if (
    g.phase === 'ground' &&
    districts.some(
      (d) =>
        Math.abs(x - d.x) < (d.turn ? d.depth : d.width) * 0.5 &&
        Math.abs(z - d.z) < (d.turn ? d.width : d.depth) * 0.5,
    )
  )
    return 4.04
  return Infinity
}
export const wet = (g, x, z) => (g.phase === 'ground' && z < shore) || wardWater(g.tokyo?.ward?.route, x, z)
export function present(g, panel) {
  if (!panel) return true
  const p = panel.id == null ? panel : g.destructibles?.find((x) => x.id === panel.id)
  return p && p.hp > 0 && !p.open && p.x === panel.x && p.z === panel.z
}

// Intersect the horizontal ray with the slab intervals once. Solve the
// quadratic at the top face, avoiding tunnelling even at 15 fps.
export function bloodContact(a, boxes, roof = Infinity) {
  const { x, y, z, dx, dy, dz } = a
  let flight = a.flight,
    hit
  const invX = dx ? 1 / dx : 0,
    invZ = dz ? 1 / dz : 0
  const rise = dy * dy - 2 * gravity * (roof - y)
  if (dy > 0 && rise > 0 && y < roof) {
    const t = (dy - Math.sqrt(rise)) / gravity
    if (t < flight) {
      flight = t
      hit = { nx: 0, ny: -1, nz: 0 }
    }
  }
  for (const b of boxes) {
    if (b.height <= 0.001) continue
    if ((!dx && (x < b.left || x > b.right)) || (!dz && (z < b.back || z > b.front))) continue
    const tx = dx ? ((dx > 0 ? b.left : b.right) - x) * invX : -Infinity
    const tz = dz ? ((dz > 0 ? b.back : b.front) - z) * invZ : -Infinity
    const entry = Math.max(tx, tz, 0)
    if (entry >= flight) continue
    const exit = Math.min(
      dx ? ((dx > 0 ? b.right : b.left) - x) * invX : Infinity,
      dz ? ((dz > 0 ? b.front : b.back) - z) * invZ : Infinity,
    )
    if (exit <= entry) continue
    if (y + entry * (dy - gravity * 0.5 * entry) <= b.height) {
      if (entry < 0.00001) continue
      flight = entry
      hit = { nx: tx > tz ? -Math.sign(dx) : 0, ny: 0, nz: tx > tz ? 0 : -Math.sign(dz), panel: b.panel }
    } else {
      const descent = (dy + Math.sqrt(Math.max(0, dy * dy + 2 * gravity * (y - b.height)))) / gravity
      if (descent < exit && descent < flight && descent >= entry) {
        flight = descent
        hit = { nx: 0, ny: 1, nz: 0, panel: b.panel }
      }
    }
  }
  if (hit) {
    a.flight = flight
    a.contact = hit
  }
  return hit
}
