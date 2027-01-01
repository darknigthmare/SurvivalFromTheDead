// Synthetic street-level units fitted to actual OSM edges. No inference
// about private addresses, existing businesses or buildings' real plans.
const types = ['medical', 'ammo', 'supply']
export function fitShops(city, mask, cell, r, road) {
  const shops = []
  const inspect = (x, z) => (Math.max(Math.abs(x), Math.abs(z)) < r - 1 ? mask[cell(x, z)] : 0)
  const blocks = city.houses.map(([levels, pts], i) => ({ i, pts: pts.slice(0, -1), levels }))
  blocks.sort((a, b) => Math.hypot(...a.pts[0]) - Math.hypot(...b.pts[0]))
  for (const { i, pts, levels } of blocks) {
    if (shops.length >= 12) break
    if (levels === 1) continue
    if (
      pts.reduce(
        (sum, [x, z], k) => sum + x * pts[(k + 1) % pts.length][1] - z * pts[(k + 1) % pts.length][0],
        0,
      ) > 0
    )
      pts.reverse()
    outer: for (let j = 0; j < pts.length; j++) {
      const [x0, z0] = pts[j],
        [x1, z1] = pts[(j + 1) % pts.length]
      const len = Math.hypot(x1 - x0, z1 - z0)
      if (len < 9 || len > 37) continue
      const x = (x0 + x1) / 2,
        z = (z0 + z1) / 2,
        tx = (x1 - x0) / len,
        tz = (z1 - z0) / len
      if (Math.max(Math.abs(x), Math.abs(z)) > r - 16 || shops.some((a) => Math.hypot(a.x - x, a.z - z) < 44))
        continue
      const local = (u, d) => ({ x: x + u * tx + d * tz, z: z + u * tz - d * tx })
      const entrance = local(0, -2.5)
      if (!road(entrance.x, entrance.z)) continue
      const ordinal = shops.length
      const width = 7 + 0.25 * (i % 4),
        depth = 6 + 0.5 * (i % 5),
        side = i % 2 ? 1 : -1
      // Reject courtyards, narrow kerbs and shallow wings.
      for (let d = -4; d <= depth + 0.6; d += 0.5)
        for (let u = -4; u <= 4; u += 0.5) {
          const p = local(u, d)
          if ((d >= 0.5 && !inspect(p.x, p.z)) || (d <= -0.5 && Math.abs(u) < 2 && inspect(p.x, p.z)))
            continue outer
        }
      const fixtures = [
        [side * (width / 2 - 0.4), depth / 2, 0.67, depth - 1.6, 2.1],
        [-side * 1.98, 2.65, 1.08, 2.6, 0.96],
        [-side * 2.35, depth - 1, 2.1, 0.8, 1.45],
      ]
      const room = {
        i,
        j,
        x,
        z,
        tx,
        tz,
        local,
        width,
        depth,
        side,
        fixtures,
        kind: types[ordinal % 3],
        cache: local(0, depth - 1.34),
      }
      shops.push(room)
      // Keep the original roof height for vertical collision above the shop.
      for (let X = Math.floor(x) - 12; X <= Math.ceil(x) + 12; X += 0.5)
        for (let Z = Math.floor(z) - 12; Z <= Math.ceil(z) + 12; Z += 0.5) {
          const u = (X - x) * tx + (Z - z) * tz,
            d = (X - x) * tz - (Z - z) * tx
          if (
            d < -0.45 ||
            d > depth - 0.12 ||
            Math.abs(u) > width / 2 - 0.12 ||
            (d < 0.4 && Math.abs(u) > 1.35)
          )
            continue
          const k = cell(X, Z)
          if (!mask[k]) continue
          const fix = fixtures.find(
            ([a, b, w, h]) => Math.abs(u - a) < w / 2 + 0.13 && Math.abs(d - b) < h / 2 + 0.13,
          )
          room.ceilings ??= new Map()
          room.ceilings.set(k, mask[k])
          mask[k] = fix ? Math.ceil(fix[4]) : 0
        }
      break
    }
  }
  return shops
}
export function shopAt(g, p = g.player) {
  return g.baseSpace?.shops?.find((a) => {
    const u = (p.x - a.x) * a.tx + (p.z - a.z) * a.tz,
      d = (p.x - a.x) * a.tz - (p.z - a.z) * a.tx
    return d > 0 && d < a.depth && Math.abs(u) < a.width / 2
  })
}
