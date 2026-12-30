import * as T from 'three'
import { tunnels } from './metro-layout.mjs'

const ink = 0x202629,
  metal = 0x707371,
  orange = 0xf6a539,
  iron = 0x49453b,
  rust = 0x8e4529
const pi = Math.PI
// Ancienne voie marchandises. Le ballast et la voiture condamnée sont dans
// la fosse, derrière le nez de quai infranchissable.
function sidings(b, plate, random) {
  const { box, beam, wall } = b
  box(0, -1.126, 42.84, 56.5, 0.18, 4.92, iron, 0, 0, 0, 'rough')
  for (const z of [41.82, 43.32]) box(0, -0.887, z, 56.5, 0.16, 0.125, metal)
  for (let x = -28; x < 28; x += 0.82) box(x, -0.983, 42.6, 0.183, 0.081, 2.52, 0x44332b)
  wall(0, 2.23, 44.88, 56.5, 6.83, pi, 0x887361, 'rough', 20, 2)
  box(0, 1.56, 44.833, 56, 0.412, 0.092, rust)
  for (const s of [-1, 1]) {
    box(s * 28.188, 2.483, 42.83, 0.412, 7.63, 4.86, 0x473e39)
    plate(b, 19 * s, 2.41, 44.65, 5.4, pi, 16)
    box(19 * s, 3.012, 44.24, 2.662, 0.074, 0.148, 0xffdba0, 0, 0, 0, 'lit')
  }
  box(0, 1.374, 42.725, 20, 2.86, 2.88, 0x793f2c)
  box(0, 2.772, 42.725, 19.84, 0.249, 2.52, 0x4f5248)
  box(0, 1.47, 41.267, 19.85, 1.697, 0.057, 0x95816b)
  box(0, 0.698, 41.24, 19.84, 0.086, 0.051, 0x352f25)
  box(0, 0.112, 41.24, 19.84, 0.118, 0.053, 0x313730)
  for (let i = -5; i <= 5; i++) {
    const x = i * 1.72
    if (i === -3 || i === 0 || i === 4) {
      for (const s of [-1, 1]) {
        box(x + s * 0.398, 1.15, 41.14, 0.783, 2.226, 0.159, 0x433f37)
        box(x + s * 0.398, 1.412, 41.026, 0.615, 0.848, 0.104, ink)
        box(x + s * 0.398, 0.672, 41.041, 0.756, 0.043, 0.041, rust)
      }
      beam(x - 0.76, 1.77, 40.939, x + 0.731, 0.664, 40.922, 0.097, 0x967446)
    } else {
      box(x, 1.47, 41.123, 1.336, 1.071, 0.188, ink)
      box(x, 1.489, 41.021, 1.228, 0.932, 0.084, 0x243337)
      box(x, 1.688, 40.968, 1.26, 0.069, 0.061, 0x363a36)
      if (i % 2 !== 0) {
        beam(x - 0.432, 1.032, 40.935, x + 0.09, 1.487, 40.928, 0.011, metal)
        beam(x + 0.09, 1.487, 40.928, x - 0.097, 1.966, 40.927, 0.016, metal)
      }
    }
    for (let n = 0; n < 11; n++) {
      const len = 0.033 + random() * 0.613
      box(
        x + random() * 1.46 - 0.71,
        2.29 - len * 0.5,
        41.207,
        random() * 0.094 + 0.025,
        len,
        0.017,
        random() > 0.5 ? rust : 0x60432f,
      )
    }
  }
  for (const x of [-7, -2.5, 2.5, 7]) {
    box(x, 2.962, 42.743, 3.2, 0.27, 1.945, ink)
    for (let z = 0; z < 9; z++) box(x, 3.061, 41.962 + z * 0.184, 3.211, 0.045, 0.112, metal)
  }
  box(0, 0.031, 39.981, 56, 0.034, 0.186, orange)
  for (let i = -69; i <= 69; i++) box(0.4 * i, 0.028, 40.266, 0.253, 0.023, 0.163, 0xa08c68)
}
function vault(b) {
  const { box, beam, quad } = b
  for (let i = 0; i < 14; i++) {
    const arch = (n) => [3.32 + Math.sin((pi * n) / 14) * 2.71, 37.46 - Math.cos((pi * n) / 14) * 7.69]
    const [y0, z0] = arch(i),
      [y1, z1] = arch(i + 1)
    quad(
      [
        [-28, y0, z0],
        [28, y0, z0],
        [28, y1, z1],
        [-28, y1, z1],
      ],
      0x907c66,
      'rough',
      18,
      0.45,
      0,
      i * 0.45,
    )
    for (let x = -28; x <= 28; x += 4) beam(x, y0 - 0.13, z0, x, y1 - 0.13, z1, 0.178, iron)
  }
  for (const side of [-1, 1]) {
    const z = 37.51 + side * 7.33
    for (let i = 0; i < 4; i++)
      beam(-28, 3.58 + 0.181 * i, z, 28, 3.58 + 0.181 * i, z, 0.122, i === 0 ? rust : ink, 0.122, '', true)
    box(side * 28.07, 5.24, 37.45, 0.19, 2.822, 15.2, 0x51483e)
  }
  for (let x = -24; x <= 24; x += 6) {
    beam(x, 3.7, 30.23, x + 3.1, 3.28, 34.34, 0.039, ink)
    beam(x + 3.1, 3.28, 34.34, x + 4.4, 4.21, 39.6, 0.033, ink)
  }
}
function tunnel(b, x, lamp, plate) {
  const { box, wall, beam } = b
  box(x, 3.752, 23.104, 3.79, 0.188, 14.4, 0x373733)
  for (const s of [-1, 1]) {
    const facing = -s * pi * 0.5
    wall(x + s * 1.781, 1.836, 23.14, 14.122, 3.67, facing, 0x998d78, 'rough', 5, 1.3)
    box(x + s * 1.782, 1.169, 23.106, 0.084, 0.269, 14.153, rust)
    box(x + s * 1.758, 0.271, 23.106, 0.088, 0.538, 14.153, 0x37312d)
    box(x + s * 1.322, 0.021, 23.106, 0.062, 0.025, 14.124, 0xda8631)
    for (const y of [2.26, 2.411, 2.562, 2.713]) {
      const u = x + 1.611 * s
      beam(u, y, 16.137, u, y, 29.925, 0.091, y === 2.26 ? rust : ink, 0.091, '', true)
    }
  }
  for (let k = 0; k <= 7; k++) {
    const z = 16.253 + 1.942 * k
    box(x, 3.485, z, 3.56, 0.214, 0.15, iron)
    for (const s of [-1, 1]) {
      const u = x + 1.67 * s
      box(u, 1.721, z, 0.158, 3.451, 0.154, iron)
      beam(u, 2.59, z, x + 0.884 * s, 3.463, z, 0.13, metal)
      if (k % 2 === 0) box(u, 0.791, z, 0.178, 0.38, 0.081, 0xff6a28, 0, 0, 0, 'lit')
    }
  }
  for (const z of [18.42, 24.21, 28.66]) lamp(x, z, z !== 24.21)
  plate(b, x, 2.725, 15.891, 3.221, pi, 16, 0.48)
  plate(b, x, 2.725, 30.241, 3.201, 0, x < 0 ? 19 : 20, 0.493)
  for (const z of [17.12, 21.32, 25.44, 29.31]) {
    for (const s of [-1, 1]) {
      beam(x, 0.026, z + 0.53, x + s * 0.403, 0.026, z - 0.126, 0.062, orange, 0.018)
      beam(x, 0.026, z + 0.16, x + s * 0.403, 0.026, z - 0.496, 0.063, orange, 0.018)
    }
  }
}
function power(group, b, plate) {
  const { box, pipe } = b
  box(0, 1.041, 39.869, 2.411, 2.081, 0.707, 0xb4752e)
  box(0, 1.071, 39.482, 2.201, 1.82, 0.138, 0x363630)
  box(-0.49, 1.127, 39.384, 0.921, 1.484, 0.167, 0x191f21)
  box(-0.49, 1.389, 39.274, 0.712, 0.286, 0.081, 0x818776)
  for (let i = 0; i < 8; i++) {
    box(0.515, 0.65 + i * 0.109, 39.394, 0.712, 0.046, 0.128, ink)
    box(-0.781 + 0.083 * i, 1.389, 39.23, 0.011, 0.162, 0.024, ink)
  }
  for (let i = 0; i < 3; i++)
    box(-0.74 + i * 0.24, 0.638, 39.263, 0.113, 0.113, 0.132, [0xa33219, 0xe6972b, 0x9ca66f][i])
  for (const s of [-1, 1]) {
    pipe(s * 1.063, 1.428, 39.939, 0.091, 2.843, iron)
    box(s * 1.024, 1.26, 39.326, 0.088, 1.521, 0.084, metal)
  }
  plate(b, 0, 2.477, 39.812, 3.44, pi, 18, 0.437)
  const light = new T.Mesh(
    new T.BoxGeometry(0.892, 0.119, 0.054),
    new T.MeshBasicMaterial({ color: 0xff7c18 }),
  )
  light.position.set(0.523, 1.671, 39.371)
  group.add(light)
  return (m) => light.material.color.set(m.backup ? 0x7affbb : 0xff7c18)
}
export function branchArt(group, b, lights, plate, random) {
  const { box, pipe } = b
  function lamp(x, z, amber) {
    const c = amber ? 0xffba70 : 0xc9f0ff
    const tunnel = z < 30
    const y = tunnel ? 3.11 : 3.882
    box(x, y, z, 2.174, 0.122, 0.347, ink)
    for (const s of [-1, 1]) {
      pipe(x + s * 0.832, y + (tunnel ? 0.275 : 0.974), z, 0.039, tunnel ? 0.558 : 1.946, metal)
      box(x, y - 0.077, z + 0.086 * s, 1.993, 0.035, 0.068, c, 0, 0, 0, 'lit')
    }
    lights.push({ x, y: y - 0.391, z, c })
  }
  for (const x of tunnels) tunnel(b, x, lamp, plate)
  vault(b)
  sidings(b, plate, random)
  for (let i = -3; i <= 3; i++) {
    const x = i * 7.4
    lamp(x, 33.011, i % 3 === 0)
    lamp(x, 37.924, i % 2 === 0)
  }
  for (let i = 0; i < 213; i++) {
    const x = 55 * random() - 27.5,
      z = random() * 9.92 + 30.3
    const r = random() * 0.183 + 0.027
    box(x, 0.014, z, r, 0.012, r * (0.3 + random()), i % 4 ? 0x706456 : 0xad9b77, random() * pi)
  }
  for (const s of [-1, 1]) {
    plate(b, 9.81 * s, 2.186, 30.532, 4.235, 0, 16)
    plate(b, 27.832 * s, 2.082, 35.86, 4.235, (-s * pi) / 2, 17)
    plate(b, 11.38 * s, 2.782, 40.691, 5.132, pi, 16)
    for (const t of [-1, 1]) pipe(11.38 * s + t * 2.142, 3.978, 40.691, 0.058, 2.446, iron)
  }
  return power(group, b, plate)
}
