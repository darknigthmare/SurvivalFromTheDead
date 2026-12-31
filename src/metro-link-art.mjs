import * as T from 'three'
import { batch } from './world-batch.mjs'
import { rearOffset } from './metro-layout.mjs'

// Les motrices du fichier source sont réversibles. Remplacer les deux
// cabines face à face par le soufflet, sans modifier la géométrie source.
export function joinEnd(geometry, side) {
  const pos = geometry.attributes.position
  const indices = geometry.index.array
  const kept = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    const section = (j) => pos.getX(j) * side > 7.79 && pos.getY(j) > -0.291 && pos.getY(j) < 2.557
    if (!section(a) || !section(b) || !section(c)) kept.push(a, b, c)
  }
  geometry.setIndex(kept)
}
const ink = 0x20272b,
  steel = 0x668086,
  yellow = 0xfeb448
export function bellows(consist, signs, plate) {
  const b = batch(consist, { wayfinding: signs })
  const { box, beam } = b
  const x = rearOffset * 0.5
  for (const s of [-1, 1]) {
    box(x, 1.139, s * 0.947, 4.14, 2.273, 0.165, ink)
    beam(x - 2.139, 1.123, s * 0.795, x + 2.139, 1.123, s * 0.795, 0.068, yellow, 0.068, '', true)
    box(x, 2.125, s * 0.598, 3.664, 0.046, 0.069, 0xffddb5, 0, 0, 0, 'lit')
    for (let i = -9; i <= 9; i++) {
      box(x + i * 0.213, 1.157, s * 0.875, 0.106, 2.274, 0.079, steel)
      box(x + i * 0.213, 1.391, s * 1.295, 0.105, 2.708, 0.692, 0x293030)
    }
    const end = s > 0 ? -7.975 : rearOffset + 7.975
    box(end, 2.147, 0, 0.261, 0.336, 2.903, ink)
    plate(b, end + 0.149 * s, 2.062, 0, 1.543, (s * Math.PI) / 2, s > 0 ? 21 : 22, 0.224)
    for (const t of [-1, 1]) {
      box(end, 1.036, 1.123 * t, 0.222, 2.095, 0.612, 0x54676b)
      box(end + 0.122 * s, 1.032, 1.097 * t, 0.046, 1.937, 0.432, 0x8e9b91)
      box(end + 0.139 * s, 1.316, 1.128 * t, 0.06, 0.163, 0.173, ink)
      box(end + 0.175 * s, 1.316, 1.128 * t, 0.028, 0.09, 0.102, 0xffac2a, 0, 0, 0, 'lit')
    }
    box(end, 0.021, 0, 0.195, 0.037, 1.683, yellow)
  }
  box(x, 2.287, 0, 4.481, 0.22, 2.821, ink)
  box(x, 2.551, 0, 4.123, 0.463, 2.531, ink)
  box(x, -0.098, 0, 4.628, 0.221, 1.884, steel)
  for (let i = -10; i <= 10; i++) box(x + i * 0.182, 0.017, 0, 0.027, 0.014, 1.697, ink)
  b.flush()
  const leaves = []
  for (const s of [-1, 1]) {
    const door = new T.Group()
    const { box, flush } = batch(door, {})
    box(-7.913, 1.045, s * 0.426, 0.094, 2.048, 0.852, ink)
    box(-7.843, 1.02, s * 0.459, 0.062, 1.983, 0.781, 0x779096)
    box(-7.81, 1.382, s * 0.449, 0.092, 0.777, 0.577, 0x192d35)
    box(-7.752, 1.386, s * 0.449, 0.041, 0.687, 0.503, 0x314d52)
    box(-7.764, 0.861, s * 0.459, 0.081, 0.099, 0.793, yellow)
    box(-7.781, 0.313, s * 0.452, 0.093, 0.376, 0.663, steel)
    box(-7.739, 1.126, s * 0.112, 0.063, 0.272, 0.05, yellow)
    flush()
    consist.add(door)
    leaves.push({ s, door })
  }
  return (open) => {
    for (const { s, door } of leaves) door.position.z = s * 0.896 * open
  }
}
