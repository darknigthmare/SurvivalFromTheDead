import data from './art/earth.json' with { type: 'json' }

// The Mediterranean coast is an ordered OSM chain closed well outside the
// scene. Read-only edge bins keep the 2-D survey usable during gravity updates.
export const shoreline = data.cities.monaco.water[0][1]
const rows = new Map(),
  bins = new Map()
const cell = (x, z) => Math.floor(x / 32) + 2048 * Math.floor(z / 32)
function add(m, id, edge) {
  if (!m.has(id)) m.set(id, [])
  m.get(id).push(edge)
}
export const quayEdges = []
for (let i = 1; i < shoreline.length; i++) {
  const [x, z] = shoreline[i - 1],
    [u, v] = shoreline[i]
  if (x === u && z === v) continue
  const edge = { x, z, u, v, dx: u - x, dz: v - z, length: Math.hypot(u - x, v - z) }
  for (let j = Math.floor(Math.min(z, v) / 16); j <= Math.floor(Math.max(z, v) / 16); j++) add(rows, j, edge)
  if (i >= shoreline.length - 4) continue
  quayEdges.push(edge)
  for (let a = Math.floor((Math.min(x, u) - 50) / 32); a <= Math.floor((Math.max(x, u) + 50) / 32); a++)
    for (let b = Math.floor((Math.min(z, v) - 50) / 32); b <= Math.floor((Math.max(z, v) + 50) / 32); b++)
      add(bins, a + 2048 * b, edge)
}
export function marine(x, z) {
  let wet = false
  const edges = rows.get(Math.floor(z / 16))
  if (edges) for (const e of edges) if (e.z > z !== e.v > z && x < e.x + ((z - e.z) * e.dx) / e.dz) wet = !wet
  return wet
}
export function quayDistance(x, z) {
  const edges = bins.get(cell(x, z))
  if (!edges) return 50
  let best = 2500
  for (const e of edges) {
    const u = x - e.x,
      v = z - e.z
    const t = Math.max(0, Math.min(1, (e.dx * u + e.dz * v) / (e.length * e.length)))
    best = Math.min(best, (u - e.dx * t) ** 2 + (v - e.dz * t) ** 2)
  }
  return Math.sqrt(best)
}
// The radar pitch is larger than a pier. Reconstruct the fictional quay at
// 1.8 m EGM96 and join it smoothly to the untouched samples 50 m inland.
export function coastalHeight(x, z, radar) {
  if (marine(x, z)) return -2.35
  const t = Math.max(0, (quayDistance(x, z) - 6) / 44)
  return 1.8 + (Math.max(1.8, radar) - 1.8) * t * t * (3 - 2 * t)
}
