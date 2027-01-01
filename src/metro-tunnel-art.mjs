import * as T from 'three'
import { batch } from './world-batch.mjs'
import { randomSource } from './world-art.mjs'
import { terminal, platform } from './metro-layout.mjs'
import { brakeTime, boxes } from './metro-tunnel.mjs'

const ink = 0x20272b,
  steel = 0x657785,
  glow = 0xffd98f,
  yellow = 0xf5ab33,
  green = 0x398479
const pi = Math.PI,
  x = terminal.x,
  z = platform.rail
export function emergencyCab(b, plate) {
  plate(b, 7.777, 1.92, 0, 1.55, -pi / 2, 23, 0.218)
  b.box(7.735, 1.298, 0, 0.104, 0.83, 0.451, ink)
  b.box(7.666, 1.297, 0, 0.061, 0.774, 0.383, 0xb33527)
  b.box(7.614, 1.328, 0, 0.043, 0.387, 0.18, 0x331613)
  b.box(7.593, 1.435, 0, 0.139, 0.133, 0.085, steel)
  b.box(7.514, 1.428, 0, 0.071, 0.114, 0.334, 0xf5bd6b)
  b.box(7.591, 1.609, 0, 0.071, 0.057, 0.243, 0xff682a, 0, 0, 0, 'lit')
  for (const s of [-1, 1]) {
    b.box(7.794, 0.113, 0.85 * s, 0.046, 0.228, 1.12, yellow)
    b.box(7.756, 1.421, 0.424 * s, 0.031, 0.687, 0.064, 0xffe6a3, 0, 0, 0, 'lit')
  }
}

function drums(b, o) {
  const n = Math.max(1, Math.floor(o.w / 0.84))
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const x = o.x + ((i + 0.5) / n - 0.5) * o.w,
        z = o.z + s * o.d * 0.23,
        w = Math.min(o.d * 0.45, o.w / n - 0.033)
      const color = i % 2 ? 0x4e7567 : 0x9b5934
      b.pipe(x, o.h / 2, z, w, o.h, color)
      for (const y of [0.04, 0.29, 0.69, 0.97]) b.pipe(x, y * o.h, z, w + 0.029, 0.044, ink)
      b.pipe(x, 0.77 * o.h, z, w + 0.005, 0.123, glow)
      b.pipe(x + 0.148, o.h + 0.01, z, 0.079, 0.023, steel)
    }
}
function unit(b, o) {
  const { x, z, w, d, h } = o
  b.box(x, h * 0.5, z, w, h, d, 0x3c4748)
  const n = Math.max(1, Math.floor(w / 0.94))
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const a = x + w * ((i + 0.5) / n - 0.5)
      b.box(a, h * 0.5, z + s * d * 0.5, w / n - 0.036, h - 0.17, 0.048, 0x6a746b)
      b.box(a, h * 0.7, z + s * (d * 0.5 + 0.042), 0.45, 0.242, 0.043, ink)
      b.box(
        a - 0.117,
        h * 0.7,
        z + s * (d * 0.5 + 0.071),
        0.131,
        0.061,
        0.033,
        i % 2 ? glow : 0x67d9c6,
        0,
        0,
        0,
        'lit',
      )
      for (let j = 0; j < 6; j++)
        b.box(a, 0.191 + j * 0.047, z + s * (d * 0.5 + 0.031), 0.577, 0.021, 0.031, ink)
      b.box(a + 0.239, 0.81, z + s * (d * 0.5 + 0.052), 0.047, 0.33, 0.041, steel)
    }
}

function gallery(group, maps, plate) {
  const random = randomSource(19182)
  const b = batch(group, maps),
    { box, wall, beam } = b
  box(42, -0.158, -2.324, 44.4, 0.31, 4.71, 0x989287, 0, 0, 0, 'rough')
  box(32, -0.158, 2.911, 24.21, 0.31, 5.91, 0x8e8472, 0, 0, 0, 'rough')
  box(42, 3.54, -2.324, 44.4, 0.39, 4.71, 0x6c6d6c, 0, 0, 0, 'rough')
  box(32, 3.54, 2.911, 24.3, 0.39, 5.96, 0x636260, 0, 0, 0, 'rough')
  for (const o of boxes) {
    if (o.kind === 'ledge') continue
    if (o.kind === 'unit') {
      unit(b, o)
      continue
    }
    if (o.kind === 'drums') {
      drums(b, o)
      continue
    }
    box(o.x, o.h / 2, o.z, o.w, o.h, o.d, 0x90867b, 0, 0, 0, 'rough')
    box(o.x, 1.29, o.z, o.w + 0.011, 0.213, o.d + 0.011, green)
    box(o.x, 0.127, o.z, o.w + 0.015, 0.254, o.d + 0.015, 0x353c3b)
  }
  // Dalles, drains, colliers de maintien, conduites incendie et tubes LED.
  for (let i = 0; i < 22; i++) {
    const u = 21 + 2 * i
    box(u, 0.003, -2.19, 0.022, 0.006, 4.52, 0x3d3b39)
    box(u, 0.011, -4.29, 1.96, 0.014, 0.074, yellow)
    box(u, 0.004, -0.51, 1.937, 0.009, 0.29, ink)
    for (let j = 0; j < 5; j++) box(u - 0.8 + 0.4 * j, 0.014, -0.51, 0.069, 0.021, 0.288, steel)
    if (i % 2 !== 0) continue
    box(u, 3.23, -2.32, 0.19, 0.228, 4.49, steel)
    box(u, 3.057, -1.815, 1.958, 0.113, 0.381, ink)
    box(u, 2.993, -1.815, 1.848, 0.04, 0.282, i % 3 ? 0xffe6bf : 0xbcf0ff, 0, 0, 0, 'lit')
    if (i < 11) {
      box(u, 3.23, 2.94, 0.19, 0.228, 6.11, steel)
      box(u, 3.049, 2.91, 2, 0.09, 0.263, 0xffdea7, 0, 0, 0, 'lit')
    }
  }
  for (const s of [-1, 1]) {
    const v = -3.631 + 0.196 * s
    beam(20, 3.038, v, 64, 3.038, v, 0.162, s > 0 ? 0x9e4231 : steel, 0.162, '', true)
    for (let i = 0; i < 11; i++) box(21 + i * 4, 3.096, v, 0.091, 0.314, 0.204, ink)
  }
  for (let i = 0; i < 74; i++) {
    const a = 20.82 + 42.51 * random(),
      v = -0.83 - 3.18 * random()
    box(a, 0.009, v, 0.125 + random() * 0.2, 0.011, 0.133, i % 4 ? 0x766c58 : 0xb49b77, random() * pi)
  }
  // Grille entre le train et le bord de voie, interrompue devant la porte 01.
  for (const [a, end] of [
    [20, x - 1],
    [x + 1, 64],
  ]) {
    for (let u = a; u < end; u += 2.08) b.pipe(u, 0.586, -4.531, 0.052, 1.17, yellow)
    for (const h of [0.148, 0.652, 1.144])
      beam(a, h, -4.531, end, h, -4.531, 0.058, h > 0.9 ? yellow : steel, 0.058, '', true)
    wall((a + end) * 0.5, 0.877, -4.505, end - a, 0.124, 0, 0xffdb9c, 'caution', (end - a) * 3.1)
  }
  for (const [a, v] of [
    [53, -2.72],
    [49, -2.72],
    [45, -2.72],
    [38, -1.89],
    [34, -1.89],
    [30, -1.89],
    [26, -1.89],
  ]) {
    for (const s of [-1, 1])
      beam(a - 0.37, 0.027, v, a + 0.161, 0.027, v + s * 0.415, 0.079, yellow, 0.018, 'lit')
  }
  // Deux panneaux à l’approche du local, balisage de la remontée.
  plate(b, 54, 1.91, -0.251, 3.31, pi, 24)
  plate(b, 34, 2.218, -0.251, 3.18, pi, 24)
  plate(b, 34, 2.223, 0.116, 3.14, 0, 25)
  plate(b, 21.04, 2.341, -1.836, 2.143, pi / 2, 26, 0.354)
  plate(b, 55.78, 1.814, -4.51, 1.33, 0, 27, 0.251)
  box(55.78, 1.428, -4.56, 0.087, 0.83, 0.088, steel)
  for (const s of [-1, 1]) {
    box(20.923, 1.201, -1.82 + s * 1.066, 0.054, 2.32, 0.09, 0x7dffb7, 0, 0, 0, 'lit')
    box(20.946, 1.058, -1.82 + s * 0.439, 0.075, 2.072, 0.84, 0x8b9b93)
    box(21.006, 1.481, -1.82 + s * 0.439, 0.061, 0.608, 0.54, ink)
  }
  box(21.031, 1.191, -0.868, 0.138, 0.481, 0.21, ink)
  box(21.11, 1.187, -0.868, 0.061, 0.134, 0.105, yellow, 0, 0, 0, 'lit')
  b.flush()
}

// Le joueur et la rame gardent le même repère. La voie défile en sens
// inverse. À partir du freinage, le quai de service rejoint la porte 01.
export function runArt(root, maps, plate) {
  const track = new T.Group(),
    stop = new T.Group()
  root.add(track, stop)
  const b = batch(track, maps)
  b.box(44, -1.31, z, 132, 0.263, 5.1, 0x504b3f, 0, 0, 0, 'rough')
  b.box(44, 1.4, z - 2.42, 132, 5.2, 0.26, 0x908579, 0, 0, 0, 'rough')
  b.box(44, 3.71, z, 132, 0.38, 5.12, 0x413b32, 0, 0, 0, 'rough')
  for (const s of [-1, 1]) b.box(44, -1.061, z + s * 0.764, 132, 0.168, 0.126, steel)
  for (let i = -12; i < 112; i += 0.75) {
    b.box(i, -1.165, z, 0.24, 0.14, 3.114, 0x443425)
    if (i % 6 === 0) {
      b.box(i, 1.063, z - 2.29, 0.21, 4.45, 0.172, steel)
      b.box(i, 2.367, z - 2.18, 0.74, 0.195, 0.16, 0xffeca3, 0, 0, 0, 'lit')
    }
  }
  b.flush()
  gallery(stop, maps, plate)
  return (m) => {
    const elapsed = m.clock - m.boardedAt
    const running = m.aboard && (elapsed > 0.82 || m.restarted || m.brake)
    track.visible = !!running
    stop.visible = !!m.brake
    if (running) {
      const t = m.brake ? m.clock - m.brake.at : 0
      const dt = Math.min(t, brakeTime)
      const speed = 11
      const cruise = m.brake ? m.brake.at - m.boardedAt : elapsed
      const travel = speed * (Math.max(0, cruise - 0.82) + dt * (1 - dt / (brakeTime * 2)))
      track.position.x = -(travel % 6)
      stop.position.x = (speed * (brakeTime - dt) ** 2) / (2 * brakeTime)
    }
    return running
  }
}
