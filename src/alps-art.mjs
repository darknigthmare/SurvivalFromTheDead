import { mapStock } from './map-stock.mjs'
import { alpsItems } from './map-sites.mjs'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { batch } from './world-batch.mjs'
import { paint, randomSource } from './world-art.mjs'
import { rescue } from './world-aircraft.mjs'
import { grade, bridges, chalets, fires, shelters, cable, heli, barriers } from './alps-layout.mjs'
import { createSnowfield } from './alps-land.mjs'

const source = new URL('./art/alps.glb', import.meta.url).href
let cache, loading
export async function prepareAlps() {
  loading ??= new GLTFLoader().loadAsync(source)
  try {
    cache = (await loading).scene
  } catch (e) {
    loading = null
    throw e
  }
}

const iron = 0x46525c,
  black = 0x1b282e,
  timber = 0x6a4832,
  snow = 0xdce9f2,
  warning = 0xd55024,
  white = 0xf7f0e2,
  light = 0xffdb94

function wood(random) {
  return paint(512, 512, (c, w, h) => {
    c.fillStyle = '#cac3bb'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 18; i++) {
      const y = (i * h) / 18
      c.fillStyle = 'rgba(73,38,12,' + random() * 0.19 + ')'
      c.fillRect(0, y, w, h / 18)
      c.fillStyle = '#30201666'
      c.fillRect(0, y, w, 1.8)
      c.fillStyle = '#f9f4e077'
      c.fillRect(0, y + 2, w, 1)
    }
    for (let i = 0; i < 7200; i++) {
      c.fillStyle = random() > 0.65 ? '#603f2520' : '#ffedde15'
      c.fillRect(random() * w, random() * h, random() * 87, random() * 1.7)
    }
  })
}

function plaque(parent, x, y, z, yaw, w, title, letter, tint = '#b6472a') {
  const map = paint(768, 158, (c, W, H) => {
    c.fillStyle = '#13222b'
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#e3ded2'
    c.fillRect(0, 0, 156, 158)
    c.fillStyle = tint
    c.fillRect(6, 6, 144, 146)
    c.strokeStyle = '#e3ded2'
    c.lineWidth = 6
    c.strokeRect(3, 3, W - 6, H - 6)
    c.fillStyle = '#ffffff'
    c.textAlign = 'center'
    c.font = '900 110px sans-serif'
    c.fillText(letter, 78, 118)
    c.textAlign = 'left'
    c.font = 'bold 62px sans-serif'
    c.fillText(title, 186, 101, 550)
    c.fillStyle = '#d5dcdb'
    for (const x of [16, W - 16])
      for (const y of [16, H - 16]) {
        c.beginPath()
        c.arc(x, y, 5, 0, Math.PI * 2)
        c.fill()
      }
  })
  map.anisotropy = 4
  const mesh = new T.Mesh(new T.PlaneGeometry(w, w * 0.206), new T.MeshBasicMaterial({ map }))
  mesh.position.set(x, y, z)
  mesh.rotation.y = yaw
  parent.add(mesh)
}

function roof(b, x, y, z, w, d, random, tint) {
  const { box, beam, quad } = b
  const pitch = 0.48,
    top = y + pitch * w * 0.5
  for (const sign of [-1, 1]) {
    // Pignon fermé, chevrons et rive d’égout.
    const Z = z + sign * d * 0.5
    quad(
      [
        [x - sign * w * 0.5, y - 0.1, Z],
        [x + sign * w * 0.5, y - 0.1, Z],
        [x + 0.01 * sign, top, Z],
        [x - 0.01 * sign, top, Z],
      ],
      tint,
      'wood',
    )
    beam(x, y - 0.11, Z, x, top, Z, 0.25, timber)
    box(x, y - 0.04, Z, w + 0.22, 0.28, 0.3, 0x44332b)
    const span = w * 0.5 + 1.04,
      angle = Math.atan(pitch)
    const cx = x + 0.5 * sign * span,
      cy = top - span * pitch * 0.5,
      len = span / Math.cos(angle)
    box(cx, cy, z, len, 0.34, d + 1.84, 0x423e3d, 0, 0, -sign * angle, 'rough')
    box(cx, cy + 0.28, z, len + 0.07, 0.29, d + 1.99, snow, 0, 0, -sign * angle, 'rough')
    box(x + sign * span, y - 0.43, z, 0.22, 0.21, d + 1.98, iron)
    for (let i = -1; i <= 1; i += 0.5) {
      const X = x + sign * span
      box(X, y - 0.53, z + i * d * 0.5, 0.34, 0.19, 0.16, black)
    }
    for (let e = 0; e < 7; e++) {
      const t = e / 7,
        h = 0.13 + 0.63 * random()
      box(x + sign * span, y - 0.51 - h * 0.5, z + (t - 0.45) * d, 0.045, h, 0.062, 0xafccdf)
    }
    for (const side of [-1, 1]) {
      const zz = z + side * (d * 0.5 + 0.67)
      beam(x, top - 0.24, zz, x + sign * span, y - 0.73, zz, 0.21, timber, 0.26)
      beam(x + sign * 0.46 * w, y, zz, x + sign * 0.46 * w, y - 1.11, Z - (Z - z) * 0.12, 0.16, timber)
    }
  }
  box(x, top + 0.32, z, 0.44, 0.27, d + 1.93, snow)
  const K = x + w * 0.296
  box(K, top - 0.19, z - d * 0.22, 1.18, 3.8, 1.04, 0xa89984, 0, 0, 0, 'rough')
  box(K, top + 1.72, z - d * 0.22, 1.31, 0.16, 1.19, black)
  for (const i of [-1, 1]) b.pipe(K + i * 0.29, top + 2.06, z - d * 0.22, 0.28, 0.62, iron)
  box(K, top + 2.35, z - d * 0.22, 1.37, 0.12, 1.16, snow)
}

function windowFrame(b, X, y, z, s, shutter, lit) {
  const { box } = b
  box(X, y, z, 1.89, 1.86, 0.13, 0x3f3028)
  box(X, y, z + s * 0.082, 1.52, 1.47, 0.051, lit ? 0xe9ae68 : 0x476276, 0, 0, 0, lit ? 'lit' : '')
  box(X, y, z + s * 0.124, 0.107, 1.55, 0.08, timber)
  box(X, y + 0.18, z + s * 0.13, 1.56, 0.092, 0.068, timber)
  for (const a of [-1, 1]) {
    box(X + a * 1.221, y, z, 0.49, 1.76, 0.18, shutter, 0, 0, 0, 'wood')
    box(X + a * 1.221, y - 0.57, z + s * 0.092, 0.41, 0.097, 0.019, black)
  }
  box(X, y - 0.86, z + s * 0.12, 2.1, 0.19, 0.48, white)
  box(X, y + 1, z + s * 0.14, 2.26, 0.14, 0.53, snow)
}

function hamlet(b, random) {
  const { box } = b
  for (const { x, z, w, d, h } of chalets) {
    const y = grade(z),
      lower = h * 0.44,
      color = [0x8c5432, 0xa87647, 0x5c4235, 0x7f5946][Math.floor(random() * 4)]
    const shutter = random() > 0.45 ? 0x8b3228 : 0x365a5c
    box(x, y + lower * 0.5, z, w, lower, d, 0xbcb9ac, 0, 0, 0, 'rough')
    box(x, y + (lower + h) * 0.5, z, w, h - lower, d, color, 0, 0, 0, 'wood')
    box(x, y + lower, z, w + 0.14, 0.26, d + 0.14, 0x47372d)
    for (const s of [-1, 1]) {
      const Z = z + s * d * 0.5
      box(x + s * w * 0.5, y + h * 0.47, Z, 0.31, h * 0.94, 0.34, timber)
      box(x, y + 1.17, Z + s * 0.02, 1.62, 2.34, 0.15, 0x352a21)
      box(x, y + 1.14, Z + s * 0.11, 1.42, 2.18, 0.06, 0x705238, 0, 0, 0, 'wood')
      box(x + 0.56, y + 1.16, Z + s * 0.18, 0.17, 0.061, 0.17, white)
      box(x, y + 2.36, Z + s * 0.54, 2.55, 0.23, 1.35, timber)
      box(x, y + 2.53, Z + s * 0.61, 2.64, 0.15, 1.46, snow)
      for (const a of [-1, 1])
        windowFrame(b, x + a * w * 0.29, y + 1.72, Z + s * 0.07, s, shutter, random() > 0.74)
      if (h >= 6) {
        for (const a of [-1, 0, 1])
          windowFrame(b, x + a * w * 0.29, y + 4.78, Z + s * 0.07, s, shutter, random() > 0.73)
        box(x, y + 3.46, Z + s * 0.51, w * 0.84, 0.23, 1.19, timber)
        box(x, y + 4.54, Z + s * 1.03, w * 0.84, 0.19, 0.21, timber)
        box(x, y + 4.72, Z + s * 1.03, w * 0.85, 0.15, 0.25, snow)
        for (let i = -9; i <= 9; i++) box(x + i * 0.045 * w, y + 4, Z + s * 1.03, 0.22, 1.02, 0.16, color)
      }
      box(x + s * w * 0.5, y + 1.84, z, 0.19, 1.47, d * 0.35, 0x344452)
      for (let i = -2; i <= 2; i++)
        box(x + s * (w * 0.5 + 0.09), y + 1.84, z + i * 0.084 * d, 0.11, 1.68, 0.22, timber)
      box(x + s * (w * 0.5 + 0.09), y + 1.12, z, 0.48, 0.22, d * 0.39, snow)
    }
    roof(b, x, y + h, z, w, d, random, color)
  }
}

function counter(b, x, y, z, w, d, tint) {
  b.box(x, y + 0.58, z, w - 0.1, 1, d - 0.1, tint, 0, 0, 0, 'rough')
  b.box(x, y + 0.105, z, w, 0.16, d, black)
  b.box(x, y + 1.073, z, w, 0.09, d, 0xc0b8a2)
  for (let i = 0; i < 3; i++) {
    b.box(x - w * 0.5 + 0.015, y + 0.28 + i * 0.27, z, 0.096, 0.018, d - 0.21, iron)
    b.box(x + w * 0.5 - 0.015, y + 0.28 + i * 0.27, z, 0.096, 0.018, d - 0.21, iron)
  }
}
function shelter(parent, b, random, s) {
  const { box, beam, pipe } = b
  const { x, z, id } = s,
    y = grade(z),
    h = 4.4
  const key = { clinic: 'N', fuse: 'F', register: 'R', lodge: '+' }[id]
  const color = { clinic: 0xce3926, fuse: 0xe18723, register: 0x225d7e, lodge: 0x155f5b }[id]
  const boardColor = '#' + color.toString(16)
  const tint = id === 'clinic' ? 0xf0f0df : 0xc2b39e
  box(x, y - 0.016, z, 18, 0.058, 16, 0x807566, 0, 0, 0, 'deck')
  box(x, y + h + 0.09, z, 18, 0.18, 16, 0x514b42, 0, 0, 0, 'wood')
  roof(b, x, y + h, z, 18, 16, random, 0x855634)
  if (id === 'register') {
    const dome = new T.Mesh(
      new T.SphereGeometry(3.35, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new T.MeshStandardMaterial({ color: 0xc7d7e3, roughness: 0.48, metalness: 0.27 }),
    )
    dome.position.set(x, y + 9.04, z)
    dome.castShadow = true
    parent.add(dome)
    pipe(x, y + 8.05, z, 6.52, 2, color)
    pipe(x, y + 8.95, z, 6.82, 0.33, iron)
    for (let i = 0; i < 20; i++) {
      const segment = (a) => [x, y + 9.04 + Math.sin(a) * 3.31, z - Math.cos(a) * 3.33]
      beam(...segment(i * 0.157), ...segment((i + 1) * 0.157), 1.1, black, 0.3)
    }
    beam(x, y + 10.11, z + 1.09, x, y + 12.61, z + 4.8, 1.23, iron, 1.23, 'steel', true)
  }
  for (const sign of [-1, 1]) {
    const X = x + sign * 9,
      Z = z + sign * 8
    box(X, y + 2.2, z, 0.32, 4.4, 16, tint, 0, 0, 0, 'rough')
    box(X, y + 1.03, z, 0.36, 0.19, 16, color)
    box(X, y + 0.36, z, 0.44, 0.72, 16, iron, 0, 0, 0, 'rough')
    box(x + sign * 1.84, y + 1.41, Z, 0.19, 2.82, 0.52, color)
    box(x, y + 3.59, Z, 3.62, 1.62, 0.32, 0x5e4937)
    box(x, y + 3.32, Z + sign * 0.25, 5.17, 1.09, 0.27, black)
    plaque(parent, x, y + 3.32, Z + sign * 0.393, sign === 1 ? 0 : Math.PI, 4.94, s.title, key, boardColor)
    box(x, y + 2.855, Z - sign * 0.49, 2.62, 0.078, 0.21, light, 0, 0, 0, 'lit')
    for (const edge of [-1, 1]) {
      const W = x + edge * 5.4
      box(W, y + 2.2, Z, 7.2, 4.4, 0.32, tint, 0, 0, 0, 'rough')
      box(W, y + 1.09, Z, 7.2, 0.19, 0.36, color)
      box(W, y + 0.36, Z, 7.2, 0.72, 0.44, iron)
      box(x + edge * 8.98, y + 2, Z, 0.44, 4, 0.46, timber)
      windowFrame(b, W, y + 1.96, Z + sign * 0.18, sign, color, true)
      box(W, y + 1.94, Z - sign * 0.209, 2.74, 1.69, 0.105, 0x354752)
      for (let j = 0; j < 4; j++)
        box(W - 0.92 + 0.605 * j, y + 2, Z - sign * 0.28, 0.51, 0.75, 0.03, j === 2 ? color : white)
      box(W, y + 1.94, Z - sign * 0.313, 1.07, 0.04, 0.021, timber)
    }
    const bench = x + sign * 6
    counter(b, bench, y, z - 1, 2.4, 6, color)
    for (let i = 0; i < 4; i++) {
      const zz = z + i * 1.28 - 3
      box(bench + 0.11, y + 1.29, zz, 0.81, 0.34, 0.76, timber, 0, 0, 0, 'wood')
      box(bench + 0.11, y + 1.46, zz, 0.86, 0.072, 0.77, iron)
      for (let n = 0; n < 3; n++)
        pipe(bench + 0.74, y + 1.25, zz + n * 0.24 - 0.32, 0.145, 0.26, n === 1 ? warning : white)
    }
    beam(X, y + 4.12, z, x, y + 4.12, z, 0.29, timber)
    for (let i = -1; i <= 1; i++) {
      box(x + sign * 4, y + 3.92, z + i * 5, 2.6, 0.15, 0.85, iron)
      box(x + sign * 4, y + 3.816, z + i * 5, 2.22, 0.076, 0.71, 0xffdb94, 0, 0, 0, 'lit')
    }
  }
  counter(b, x, y, z - 2.6, 3.8, 1.2, color)
  if (id === 'register' || id === 'fuse') {
    const title = id === 'register' ? 'NEX  /  VOL 07' : 'LIGNE 03'
    box(x, y + 1.17, z - 2.5, 0.87, 0.14, 0.46, black)
    box(x, y + 1.5, z - 2.61, 0.14, 0.62, 0.094, iron)
    box(x, y + 1.69, z - 2.54, 1.37, 0.86, 0.1, black)
    box(x, y + 1.69, z - 2.48, 1.27, 0.76, 0.018, 0x37536a, 0, 0, 0, 'lit')
    for (let i = 0; i < 7; i++)
      box(
        x - 0.183,
        y + 1.37 + i * 0.041,
        z - 2.462,
        0.42 + random() * 0.4,
        0.014,
        0.026,
        0x87e8fe,
        0,
        0,
        0,
        'lit',
      )
    plaque(parent, x, y + 1.823, z - 2.457, 0, 1.18, title, key, boardColor)
    for (let i = 0; i < 12; i++)
      box(x + 0.8 + i * 0.073, y + 1.35, z - 2.63, 0.068, 0.47, 0.49, i === 4 ? color : iron)
  } else {
    box(x, y + 1.32, z - 2.6, 0.93, 0.42, 0.55, color)
    for (let side of [-1, 1]) {
      box(x, y + 1.32, z - 2.6 + side * 0.28, 0.33, 0.079, 0.023, white)
      box(x, y + 1.32, z - 2.6 + side * 0.28, 0.079, 0.33, 0.026, white)
    }
  }
  for (let i = 0; i < 27; i++)
    box(
      x + random() * 5 - 2.5,
      y + 0.017,
      z + 1.61 + random() * 4,
      0.213,
      0.005,
      0.32,
      i % 3 ? 0xbdb6a1 : 0x595449,
      random() * 4,
    )
}

function transmission(b, flashes) {
  const { box, beam, pipe } = b
  const y = 8,
    z = -42
  box(0, y + 1, z, 4, 2, 4, 0x565960, 0, 0, 0, 'rough')
  for (let i = 0; i < 8; i++) {
    const Y = y + i * 1.9 + 1.5
    const r = 1.86 - i * 0.143
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        const point = (a, b, h) => [a * (r - h * 0.143), Y + h * 1.9, z + b * (r - h * 0.143)]
        beam(...point(s, t, 0), ...point(s, t, 1), 0.19, i % 2 ? white : warning)
        beam(...point(s, t, 0), ...point(-s, t, 1), 0.073, iron)
        beam(...point(s, t, 1), ...point(s, -t, 0), 0.073, iron)
      }
    box(0, Y, z, r * 2, 0.128, r * 2, iron)
  }
  pipe(0, y + 18, z, 0.13, 5, white)
  for (const s of [-1, 1]) box(s * 0.9, y + 15, z, 0.49, 2.47, 0.31, white)
  const beacon = new T.Mesh(new T.SphereGeometry(0.21, 8, 8), new T.MeshBasicMaterial({ color: 0xff4920 }))
  beacon.position.set(0, y + 20.5, z)
  flashes.add(beacon)
  return beacon
}

function gorge(parent, b, random) {
  const { beam, box, pipe } = b
  box(0, -17.84, 0, 208, 0.42, 32, 0x43707f, 0, 0, 0, 'tile')
  for (const s of [-1, 1]) {
    const y = grade(s * 16)
    box(0, y - 16, s * 17, 208, 32, 2, 0x65707a, 0, 0, 0, 'rough')
    for (let i = 0; i < 78; i++) {
      const x = -103 + i * 2.7
      const w = 2 + random(),
        h = random() * 4
      box(x, y - 10 - h, s * (15 + random()), w, 20, 3.8, 0x6a7480, 0.14 * random(), 0.07 * s, 0.02, 'rough')
      box(x, y - h - 0.21, s * 14.77, w + 0.34, 0.38, 3.9, 0xc0d2df, 0.14 * random())
      for (let j = 0; j < 2; j++) box(x + j * 0.5, y - h - 1.6, s * 12.97, 0.16, 3 * random(), 0.19, 0xaac7d3)
    }
    for (let x = -103; x < 104; x += 4) {
      if (bridges.some((k) => Math.abs(k - x) < 6)) continue
      const z = 16.09 * s
      pipe(x, y + 0.56, z, 0.14, 1.12, warning)
      pipe(x, y + 1.12, z, 0.18, 0.23, white)
      for (const h of [0.32, 0.76]) box(x, y + h, z, 4.18, 0.063, 0.071, iron)
    }
  }
  const labels = ['SECOURS', 'RELAIS', 'OBSERVATOIRE']
  for (const [index, x] of bridges.entries()) {
    const w = x === 0 ? 9.6 : 7.6
    const angle = Math.atan(0.25)
    box(x, 4 - 0.26, 0, w, 0.49, 33.014, 0x5c6366, 0, angle, 0, 'deck')
    for (let i = 0; i < 80; i++) {
      const z = -15.8 + i * 0.4
      box(x, grade(z) - 0.021, z, w, 0.049, 0.392, i % 5 ? 0x929ca6 : 0x798590, 0, angle, 0, 'rough')
    }
    for (const side of [-1, 1]) {
      const X = x + side * w * 0.5
      box(X, 4.03, 0, 0.33, 0.2, 33.18, warning, 0, angle)
      for (const h of [0.43, 1.08, 1.14])
        beam(X, 8 + h, -16, X, h, 16, h === 1.14 ? 0.075 : 0.096, h === 1.14 ? snow : iron)
      box(x + side * (w * 0.5 - 0.52), 4.025, 0, 0.17, 0.029, 32.97, white, 0, angle)
      for (let z = -16; z <= 16; z += 2) {
        const y = grade(z)
        pipe(X, y + 0.57, z, 0.111, 1.22, z % 4 ? iron : warning)
        if (z % 4 === 0) {
          pipe(X, y + 1.24, z, 0.163, 0.211, 0xffbf4f, 'lit')
          if (z !== 16) {
            const zz = z + 4
            beam(X, y - 0.42, z, X, grade(zz) - 2.5, zz, 0.27, iron)
            beam(X, y - 2.5, z, X, grade(zz) - 0.42, zz, 0.27, iron)
            beam(X, y - 2.5, z, X, grade(zz) - 2.5, zz, 0.39, iron)
          }
        }
        if (z % 8 === 0) box(x + side * 0.12, y + 0.028, z, 0.187, 0.028, 1.38, warning, 0, angle)
      }
      for (const s of [-1, 1]) {
        const Y = grade(16 * s),
          Z = s * 16
        box(X, Y + 1.91, Z, 0.33, 3.89, 0.44, iron)
        box(X, Y + 1.25, Z, 0.45, 2.5, 0.51, warning)
        for (let i = 0; i < 4; i++) box(X, Y + 0.56 * i + 0.2, Z, 0.46, 0.19, 0.53, black)
        box(X, Y + 4.18, Z, 0.29, 0.26, 0.38, 0xffc15d, 0, 0, 0, 'lit')
      }
    }
    for (const s of [-1, 1]) {
      const z = s * 16,
        y = grade(z) + 3.62
      box(x, y, z, w + 0.33, 1.04, 0.4, iron)
      box(x, y + 0.58, z, w + 0.39, 0.17, 0.47, snow)
      const label = s === 1 ? labels[index] : ['ATELIER', 'VAL DES CERFS', 'HÉLIPORT'][index]
      const code = s === 1 ? ['N', '↑', 'R'][index] : ['F', '↑', 'H'][index]
      plaque(
        parent,
        x,
        y,
        z + s * 0.208,
        s === 1 ? 0 : Math.PI,
        4.87,
        label,
        code,
        s === 1 ? '#a8391e' : '#236579',
      )
    }
  }
  for (const s of [-1, 1])
    for (let i = -100; i <= 100; i += 8) {
      for (const [x, z, r] of [
        [i, 104 * s, 0],
        [104 * s, i, Math.PI * 0.5],
      ]) {
        const y = grade(z)
        pipe(x, y + 1, z, 0.17, 2, 0xfe6627)
        pipe(x, y + 1.36, z, 0.19, 0.21, black)
        for (const h of [0.6, 1.4]) box(x, y + h, z, 8, 0.084, 0.085, 0xc75227, r)
      }
    }
}

function caches(b) {
  const { box } = b
  for (const { x, z, w, d, h } of barriers) {
    const y = grade(z)
    box(x, y + h * 0.5, z, w, h, d, 0x707467, 0, 0, 0, 'rough')
    box(x, y + h - 0.08, z, w + 0.042, 0.19, d + 0.042, snow)
    for (const s of [-1, 1]) {
      box(x + s * w * 0.41, y + h * 0.5, z, 0.14, h + 0.02, d + 0.087, iron)
      box(x, y + h * 0.5, z + s * d * 0.41, w + 0.06, h + 0.04, 0.14, iron)
      for (const t of [-1, 1]) {
        box(x + s * w * 0.41, y + h * 0.72, z + t * (d * 0.5 + 0.057), 0.16, 0.22, 0.036, warning)
        box(x + s * (w * 0.5 + 0.049), y + h * 0.72, z + t * d * 0.41, 0.036, 0.22, 0.16, warning)
      }
    }
  }
}
function heaters(parent, b, random, economy) {
  const { pipe } = b
  const jets = new T.InstancedMesh(new T.ConeGeometry(1, 1, 6), new T.MeshBasicMaterial(), fires.length * 10)
  jets.frustumCulled = false
  const sparks = []
  for (const { x, z } of fires) {
    const y = grade(z)
    pipe(x, y + 0.47, z, 0.81, 0.94, 0x7d3822, 'steel')
    for (const height of [0.13, 0.42, 0.71, 0.911]) pipe(x, y + height, z, 0.86, 0.066, black)
    pipe(x, y + 0.96, z, 0.77, 0.09, 0xff8921, 'lit')
    for (let i = 0; i < 10; i++) {
      const a = random() * 6.28,
        r = random() * 0.275
      jets.setColorAt(sparks.length, new T.Color(i % 3 ? 0xffba39 : 0xff5d1a))
      sparks.push([x + r * Math.cos(a), y + 1, z + r * Math.sin(a), a])
    }
  }
  const glow = new T.PointLight(0xff8129, 15, 7, 1.3)
  parent.add(jets, glow)
  const t = new T.Object3D()
  return (time, p, flashes) => {
    for (const [i, [x, y, z, offset]] of sparks.entries()) {
      const h = 0.31 + 0.23 * Math.sin((flashes ? time * 6 : 0) + offset * 4)
      t.position.set(x, y + 0.37 * h, z)
      t.scale.set(0.12, h, 0.12)
      t.rotation.z = -0.22
      t.updateMatrix()
      jets.setMatrixAt(i, t.matrix)
    }
    jets.instanceMatrix.needsUpdate = true
    let dist = 22
    if (!economy)
      for (const f of fires) {
        const d = Math.hypot(p.x - f.x, p.z - f.z)
        if (d < dist) {
          dist = d
          glow.position.set(f.x, grade(f.z) + 1.4, f.z)
        }
      }
    glow.visible = dist < 22
    glow.intensity = 15 + (flashes ? Math.sin(time * 8) * 3 : 0)
  }
}
function circle(b, x, z, h, isHeli = false) {
  const { box } = b
  for (let i = 0; i < 72; i++) {
    const yaw = (i * Math.PI) / 36
    const X = Math.sin(yaw),
      Z = Math.cos(yaw)
    for (const r of [4.57, 4.81]) {
      box(x + r * X, h + 0.019, z + r * Z, 0.41, 0.018, 0.147, r > 4.6 ? warning : black, yaw)
    }
    if (i % 9 === 0) box(x + X * 4.29, h + 0.03, z + Z * 4.29, 0.17, 0.028, 0.44, 0xffbd66, yaw, 0, 0, 'lit')
  }
  if (!isHeli) return
  box(x, h, z, 11, 0.012, 11, 0x696e73, 0, 0, 0, 'deck')
  for (const s of [-1, 1]) box(x + s * 1.35, h + 0.016, z, 0.82, 0.02, 5.86, white)
  box(x, h + 0.014, z, 2.57, 0.026, 0.81, white)
}
function transport(parent, b) {
  const { x, z } = cable,
    y = 8,
    rail = z - 3.19
  const { box, beam, pipe } = b
  circle(b, x, z, y)
  circle(b, heli.x, heli.z, 0.012, true)
  box(x, y + 2.6, z - 4.9, 12, 5.2, 1.1, iron, 0, 0, 0, 'rough')
  for (const s of [-1, 1]) {
    const X = x + 6 * s
    box(X, y + 2.6, z + 1.5, 1, 5.2, 6.32, 0x888987, 0, 0, 0, 'rough')
    for (const zz of [z + 4.6, z - 1.5]) {
      box(X, y + 2.6, zz, 1.08, 5.2, 0.19, warning)
      for (let j = 0; j < 7; j++) box(X, y + 0.49 + j * 0.36, zz, 1.11, 0.161, 0.21, black)
    }
    for (let j = 0; j < 10; j++) box(X - s * 0.531, y + 1.61, z - 1 + j * 0.53, 0.056, 1.72, 0.23, iron)
  }
  box(x, y + 5.23, z, 14, 0.38, 10.5, iron)
  box(x, y + 5.52, z, 14.12, 0.24, 10.69, snow)
  box(x, y + 4.57, z + 4.6, 12.33, 1.28, 0.6, black)
  plaque(parent, x, y + 4.57, z + 4.91, 0, 5.56, 'TÉLÉCABINE', 'T')
  for (const s of [-1, 1]) box(x + s * 4, y + 4.03, z + 4.94, 1.84, 0.086, 0.092, 0xffb644, 0, 0, 0, 'lit')
  // Approche à l’air libre sur les 75 derniers mètres de la ligne.
  const rise = (d) => Math.max(0, d - 5) * 0.216
  beam(x + 4, y + 4.29, rail, x - 5, y + 4.29, rail, 0.064, black)
  beam(x - 5, y + 4.29, rail, -117, y + 4.29 + rise(x + 117), rail, 0.068, black)
  for (const d of [38, 83]) {
    const X = x - d,
      Y = y + 4.29 + rise(d)
    pipe(X, Y * 0.5, rail - 1.8, 0.33, Y, iron)
    box(X, Y + 0.25, rail - 1.25, 0.44, 0.51, 4.2, iron)
    box(X, Y - 0.41, rail, 1.28, 0.12, 0.17, black)
  }
  const cab = cache?.clone(true) ?? new T.Group()
  cab.traverse((obj) => {
    if (obj.isMesh) obj.receiveShadow = obj.castShadow = true
  })
  parent.add(cab)
  return (g) => {
    const progress = g.extraction?.exit?.id === 'cable' ? g.extraction.progress : 0
    const d = 76 * (1 - progress) ** 2
    cab.position.set(x - d, y + 0.05 + rise(d), rail)
    cab.rotation.z = 0.014 * Math.sin(g.time * 1.8)
  }
}

export function createAlps(parent, textures, economy, fog) {
  const random = randomSource(2110)
  const b = batch(parent, { ...textures, wood: wood(random) })
  const weather = createSnowfield(parent, b, fog, economy)
  gorge(parent, b, random)
  hamlet(b, random)
  for (const s of shelters) shelter(parent, b, random, s)
  caches(b)
  const lights = heaters(parent, b, random, economy)
  const beacon = transmission(b, parent)
  const gondola = transport(parent, b)
  b.flush()
  const helicopter = rescue(parent, textures)
  const fleet = mapStock(parent, alpsItems(), { economy })
  function update(g, settings) {
    weather(g)
    fleet(g)
    helicopter(g.time, g.extraction?.exit?.id === 'heli' ? g.extraction : null)
    gondola(g)
    lights(g.time, g.player, settings?.flashes)
    beacon.visible = !settings?.flashes || g.time % 2 < 0.77
  }
  update.dispose = weather.dispose
  update.footfall = weather.footfall
  return update
}
