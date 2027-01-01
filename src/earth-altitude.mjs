import { coastalHeight } from './earth-coast.mjs'
import relief from './art/earth-relief.json' with { type: 'json' }
import atlas from './art/earth.json' with { type: 'json' }

export const datum = 90
const city = atlas.cities.monaco
const { north, west, samples, step } = relief
const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi))
const mix = (a, b, t) => a + (b - a) * t

// Longitude increases to the east. Source rows start at the north edge.
// Keep the original radar elevations. The vertical origin is translated
// to the town centre to leave the cabin above the surrounding hills.
export function elevation(lat, lon) {
  const u = clamp((lon - west) / step, 0, samples[0].length - 1)
  const v = clamp((north - lat) / step, 0, samples.length - 1)
  const i = Math.min(Math.floor(u), samples[0].length - 2)
  const j = Math.min(Math.floor(v), samples.length - 2)
  return mix(
    mix(samples[j][i], samples[j][i + 1], u - i),
    mix(samples[j + 1][i], samples[j + 1][i + 1], u - i),
    v - j,
  )
}
export function terrain(x, z) {
  return coastalHeight(x, z, elevation(city.lat + z * city.scale[1], city.lon + x * city.scale[0])) - datum
}
function line(start, end, width) {
  const [x, z] = start,
    [u, v] = end
  const length = Math.hypot(u - x, v - z)
  const dx = (u - x) / length,
    dz = (v - z) / length
  const yaw = -Math.atan2(dz, dx)
  const pt = (d, side) => [x + dx * d - dz * side, z + dz * d + dx * side]
  const wall = (side, from, to, size) => [
    pt(from, side - size),
    pt(to, side - size),
    pt(to, side + size),
    pt(from, side + size),
    pt(from, side - size),
  ]
  return { x, z, dx, dz, length, width, pt, wall, yaw }
}

// Civil-defence structures designed for the game on clear parts of two
// measured roads. These are not claims about the real bridge network.
export const gallery = line([31.58, 55.51], [48.18, 30.73], 7.66)
export const span = line([116.34, 94.02], [128.92, 74.44], 8.3)
export const rampHeight = (d) =>
  d > 0 && d < span.length ? 1.82 * Math.sin((d * Math.PI) / span.length) ** 2 : 0
export const barriers = []
for (const side of [-1, 1]) {
  barriers.push([4.3, gallery.wall((side * gallery.width) / 2, 1.8, gallery.length - 1.8, 0.31)])
  barriers.push([1.13, span.wall((side * span.width) / 2, 1, span.length - 1, 0.27)])
}

const cells = new Map()
const index = (x, z) => Math.floor(x / 8) + 512 * Math.floor(z / 8)
export const flights = []
const stairSegments = new Set()
function stairs(start, end, width) {
  const edge = line(start, end, width)
  const { x, z, length, dx, dz } = edge
  if (length < 0.5 || Math.abs(x) > city.extent + 36 || Math.abs(z) > city.extent + 36) return
  const diff = Math.abs(terrain(...start) - terrain(...end))
  edge.count = Math.max(2, Math.ceil(length / 0.42), Math.ceil(diff / 0.174))
  // Brace the uphill edge of the longest flights with a low retaining
  // wall. Both railings are obstacles. Each short panel follows the slope.
  if (length > 22 && diff > 3.5) {
    edge.brace = terrain(...edge.pt(length / 2, 1)) > terrain(...edge.pt(length / 2, -1)) ? 1 : -1
    edge.panels = Math.ceil((length - 1.6) / 1.44)
    edge.run = (length - 1.6) / edge.panels
  }
  const pad = width * 0.5 + 1
  const endX = x + length * dx,
    endZ = z + length * dz
  for (let i = Math.floor((Math.min(x, endX) - pad) / 8); i <= Math.floor((Math.max(x, endX) + pad) / 8); i++)
    for (
      let j = Math.floor((Math.min(z, endZ) - pad) / 8);
      j <= Math.floor((Math.max(z, endZ) + pad) / 8);
      j++
    ) {
      const n = i + 512 * j
      if (!cells.has(n)) cells.set(n, [])
      cells.get(n).push(edge)
    }
  stairSegments.add(start.join(',') + ',' + end.join(','))
  flights.push(edge)
}
// Keep the pre-extension flight order at overlaps and on old replays.
for (const outer of [false, true])
  for (const [w, pts] of relief.steps)
    for (let k = 1; k < pts.length; k++) {
      if (Math.max(...pts[k - 1].map(Math.abs)) > 284 === outer) stairs(pts[k - 1], pts[k], w)
    }
export const isStair = (x, z, u, v) => stairSegments.has([x, z, u, v].join(','))
// The metre-wide half-flight needs a narrower contact than a raster
// cell enlarged by the actor's square bounds. Test its rails analytically.
export function stairBlock(x, z, pad, y) {
  const near = cells.get(index(x, z))
  if (near)
    for (const e of near) {
      if (!e.brace) continue
      const lateral = (z - e.z) * e.dx - (x - e.x) * e.dz
      if (Math.abs(Math.abs(lateral) - e.width * 0.5 - 0.065) > 0.21 + pad) continue
      const d = (x - e.x) * e.dx + (z - e.z) * e.dz
      if (d < 0.8 - pad || d > e.length - 0.8 + pad) continue
      if (y === 0 || y - 128 < terrain(x, z) + (Math.sign(lateral) === e.brace ? 1.31 : 1.04)) return true
    }
  return false
}
export function ground(x, z) {
  const along = (x - span.x) * span.dx + (z - span.z) * span.dz
  const side = Math.abs((z - span.z) * span.dx - (x - span.x) * span.dz)
  if (side <= span.width * 0.5 + 1e-6 && along > 0 && along < span.length)
    return terrain(x, z) + rampHeight(along)
  const near = cells.get(index(x, z))
  if (near)
    for (const e of near) {
      const lateral = (z - e.z) * e.dx - (x - e.x) * e.dz
      if (Math.abs(lateral) > e.width * 0.5) continue
      const d = (x - e.x) * e.dx + (z - e.z) * e.dz
      if (d < 0 || d >= e.length) continue
      const pitch = e.length / e.count
      const centre = (Math.floor(d / pitch) + 0.5) * pitch
      return terrain(e.x + centre * e.dx, e.z + centre * e.dz) + 0.065
    }
  return terrain(x, z)
}

// The ceiling slopes with the gallery. The road remains open underneath.
export function hitsCeiling(x, z, y) {
  const u = x - gallery.x,
    v = z - gallery.z
  const d = u * gallery.dx + v * gallery.dz
  const side = Math.abs(v * gallery.dx - u * gallery.dz)
  if (d < 1.8 || d > gallery.length - 1.8 || side > 4.18) return false
  const h = y - terrain(...gallery.pt(d, 0))
  return h >= 3.83 && h <= 4.49
}
export function earthGravity(g, input, dt) {
  const p = g.player,
    q = g.earth
  const floor = g.baseSpace.ground(p.x, p.z)
  if (input.jump && !p.vy && p.stamina >= 10) {
    p.vy = 5.2
    p.stamina -= 10
    g.events.push({ type: 'jump' })
  }
  if (p.vy) {
    p.vy -= 14 * dt
    p.y += p.vy * dt
    if (p.y <= floor) p.vy = 0
  }
  if (!p.vy) p.y = floor
  q.altitude = Math.round((floor + datum) * 10) / 10
}
