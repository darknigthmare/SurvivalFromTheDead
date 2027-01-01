import { extent as r, wardLayout } from './tokyo-layout.mjs'
import { metricSpace } from './earth-stream.mjs'
const spaces = {}
export function wardSpace(route) {
  if (spaces[route]) return spaces[route]
  const map = wardLayout(route)
  // Exact rectangles in eight-metre buckets for bullets and movement.
  // Rasterise only the navigation graph, clearing squares by actor radius.
  const w = 2 * r + 1,
    stride = Math.ceil(w / 8),
    road = new Uint8Array(w * w).fill(1)
  const buckets = Array.from({ length: stride * stride }, () => [])
  const bin = (x) => Math.floor((x + r) / 8)
  for (const { x, z, w: width, d, h } of map.obstacles) {
    const b = { l: x - width / 2, r: x + width / 2, t: z - d / 2, b: z + d / 2, h }
    for (let j = Math.max(0, bin(b.t - 2)); j <= Math.min(stride - 1, bin(b.b + 2)); j++)
      for (let i = Math.max(0, bin(b.l - 2)); i <= Math.min(stride - 1, bin(b.r + 2)); i++)
        buckets[i + j * stride].push(b)
    for (let j = Math.max(-r, Math.ceil(b.t - 0.56)); j <= Math.min(r, b.b + 0.56); j++) {
      const off = w * (r + j) + r
      road.fill(0, off + Math.max(-r, Math.ceil(b.l - 0.56)), off + Math.min(r, Math.floor(b.r + 0.56)) + 1)
    }
  }
  function solid(x, z, pad = 0, y = 0) {
    if (Math.abs(x) + pad >= r || Math.abs(z) + pad >= r) return true
    const candidates = buckets[bin(x) + bin(z) * stride]
    for (const a of candidates)
      if (y < a.h && x >= a.l - pad && x <= a.r + pad && z >= a.t - pad && z <= a.b + pad) return true
    return false
  }
  return (spaces[route] = metricSpace({ r, west: -r }, road, solid))
}
