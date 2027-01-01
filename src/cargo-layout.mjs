// Local aircraft axes. Cargo floor y=0, nose towards +z. One unit = one metre.
export const cargo = Object.freeze({
  length: 29.79,
  span: 40.41,
  nose: 14.28,
  fin: 9.71,
  floor: 12.5,
  width: 3.12,
  ceiling: 2.74,
  front: 8.2,
  hinge: -4.3,
  ramp: 3.05,
  lip: -7.35,
  seat: 0.465,
  pitch: 0.625,
  aisle: 2.18,
  propeller: 4.12,
})
export const station = Object.freeze({
  lane: 0.643,
  post: 0.38,
  gateway: 0.9,
  doorHeight: 2.144,
  front: 11.42,
})
export const portholes = [1, 4, 7, 10]
export const supply = Object.freeze({ x: -1.305, z: 2.65 })
// A low lip stops walking at the edge, never blocks the scripted exit.
// Every rack, case or jump seat stays outside the same clear central aisle.
export const hold = [
  { x: 0, z: station.front + 0.1, w: 4, d: 0.2, h: 3 },
  { x: 0, z: 8.68, w: station.post, d: 1.28, h: 2.74 },
  { x: 0, z: cargo.lip - 0.1, w: 4, d: 0.2, h: 0.045 },
  { x: 1.33, z: 4.866, w: 0.48, d: 1.071, h: 1.944 },
  { x: supply.x, z: supply.z, w: 0.43, d: 0.875, h: 0.65 },
  ...[-1, 1].flatMap((s) => [
    { x: s * 1.35, z: 8.78, w: 0.52, d: 1.16, h: 2.74 },
    { x: s * 1.457, z: 10.72, w: 0.244, d: 3.74, h: 2.74 },
    { x: s * 1.057, z: 10.579, w: 0.532, d: 0.72, h: 1.486 },
    { x: s * (cargo.width / 2 + 0.1), z: 0.4, w: 0.2, d: 16, h: 3 },
    { x: s * (cargo.aisle / 2 + 0.25), z: (cargo.front + cargo.hinge) / 2, w: 0.5, d: cargo.floor, h: 0.52 },
    { x: s * 1.35, z: 7.54, w: 0.52, d: 1.32, h: 1.98 },
    { x: s * 1.35, z: -3.67, w: 0.52, d: 1.24, h: 1.22 },
    { x: s * 1.48, z: (cargo.hinge + cargo.lip) / 2, w: 0.16, d: cargo.ramp, h: 1.38 },
  ]),
]
export function cargoPlace(i, count) {
  const crowded = count > 24
  const n = crowded ? 3 : Math.min(count, 2)
  return {
    x: ((i % n) - (n - 1) / 2) * (crowded ? 0.707 : 0.86),
    z: (crowded ? 7.46 : 6) - Math.floor(i / n) * (crowded ? 0.688 : 0.825),
  }
}
