import * as T from 'three'
import { paint } from './world-art.mjs'
import {
  clock,
  west,
  east,
  slip,
  switchboard,
  bypass,
  line,
  hatches,
  trees,
  vehicles,
  piers,
  barricades,
  stalls,
  streetFurniture,
  stacks,
} from './paris-layout.mjs'
const bronze = 0xb99c65,
  iron = 0x304240,
  green = 0x16544f,
  ink = 0x1b262d,
  copper = 0x638d76,
  ivory = 0xe6dcc1,
  slab = 0xd4cbbc
const night = 0x1f3848,
  orange = 0xe27424,
  scarlet = 0x9b3525,
  amber = 0xffcf81,
  light = 0xadffe8

export function sign(parent, x, y, z, yaw, w, title, code, panel = '#18463e', sub = '') {
  const map = paint(768, 186, (c, W, H) => {
    c.fillStyle = panel
    c.fillRect(0, 0, W, H)
    c.fillStyle = '#efe7ce'
    c.fillRect(10, 10, 166, 166)
    c.strokeStyle = '#e7e1d1'
    c.lineWidth = 7
    c.strokeRect(4, 4, W - 8, H - 8)
    c.strokeStyle = '#756f56'
    c.lineWidth = 3
    c.strokeRect(9, 9, W - 18, H - 18)
    c.fillStyle = panel
    c.font = '900 110px sans-serif'
    c.textAlign = 'center'
    c.fillText(code, 93, 131, 150)
    c.fillStyle = '#f8efd9'
    c.font = '700 63px sans-serif'
    c.fillText(title, 465, sub ? 86 : 118, 531)
    if (sub) {
      c.font = '700 39px monospace'
      c.fillStyle = '#ecd6a5'
      c.fillText(sub, 465, 145, 535)
    }
    for (const X of [20, W - 20])
      for (const Y of [20, H - 20]) {
        c.fillStyle = '#62584b'
        c.beginPath()
        c.arc(X, Y, 5, 0, Math.PI * 2)
        c.fill()
      }
  })
  map.anisotropy = 4
  const mesh = new T.Mesh(new T.PlaneGeometry(w, w * 0.242), new T.MeshBasicMaterial({ map }))
  mesh.position.set(x, y, z)
  mesh.rotation.y = yaw
  parent.add(mesh)
}

function portals(parent, b, below) {
  const { box, beam, pipe } = b
  for (const h of hatches) {
    const { x, z, code } = h,
      Z = z - 2.46
    box(x, 1.66, Z, 4.2, 3.32, 2.46, 0x4b544d, 0, 0, 0, 'rough')
    box(x, 1.58, Z + 1.246, 3.52, 2.75, 0.071, ink, 0, 0, 0, 'steel')
    for (const side of [-1, 1]) {
      const X = x + 1.88 * side
      box(X, 1.43, Z + 1.28, 0.31, 2.86, 0.31, green)
      pipe(X, 1.76, Z + 1.47, 0.172, 3.52, copper)
      pipe(X, 3.75, Z + 1.47, 0.37, 0.54, amber, 'lit')
      for (let k = 0; k < 8; k++) {
        box(x + side * (0.21 + k * 0.19), 1.25, Z + 1.3, 0.085, 2.55, 0.073, iron)
      }
      box(x + side * 0.84, 1.42, Z + 1.36, 1.6, 0.096, 0.084, bronze)
      box(x + side * 1.082, 1.04, Z + 1.31, 0.69, 0.15, 0.077, light, 0, 0, 0, 'lit')
    }
    for (let j = 0; j < 15; j++) {
      const point = (i) => [x - 2.13 + (i * 4.26) / 15, 3.3 + 0.89 * Math.sin((i * Math.PI) / 15), Z + 1.12]
      beam(...point(j), ...point(j + 1), 0.18, copper, 0.38)
    }
    box(x, 3.02, Z + 1.35, 4.25, 0.84, 0.42, ink)
    box(x, 3.31, Z + 1.62, 2.07, 0.062, 0.1, amber, 0, 0, 0, 'lit')
    sign(
      parent,
      x,
      3.01,
      Z + 1.568,
      0,
      3.44,
      below ? h.name.toUpperCase() : 'SOUTERRAIN',
      code,
      '#0e4544',
      below ? 'SORTIE   /   RUE' : 'ACCÈS   /   SERVICE',
    )
    sign(parent, x, 2.42, Z - 1.255, Math.PI, 3.16, h.name.toUpperCase(), code)
  }
}
function radios(parent, b, below) {
  const { box, beam, pipe } = b
  const states = []
  const state = (x, y, z, site) => {
    const lamp = new T.Mesh(new T.BoxGeometry(0.83, 0.062, 0.04), new T.MeshBasicMaterial({ color: amber }))
    lamp.position.set(x, y, z)
    states.push({ site, lamp })
    parent.add(lamp)
  }
  const sw = below ? bypass : switchboard
  const X = sw.x,
    Z = sw.z + (below ? 2.1 : -2.17)
  box(X, 1.05, Z, 1.6, 2.1, 0.78, iron, 0, 0, 0, 'steel')
  box(X, 1.15, Z + 0.405, 1.47, 1.71, 0.074, copper)
  box(X, 1.065, Z + 0.451, 1.07, 0.73, 0.079, ink)
  for (let i = 0; i < 5; i++) {
    box(X + i * 0.17 - 0.34, 1.09, Z + 0.51, 0.118, 0.41, 0.122, i === 2 ? orange : ivory)
    box(X + i * 0.17 - 0.34, 1.09, Z + 0.581, 0.124, 0.15, 0.03, ink)
  }
  for (let i = 0; i < 8; i++) box(X, 0.17 + 0.061 * i, Z + 0.47, 0.77, 0.033, 0.055, ink)
  sign(parent, X, 1.78, Z + 0.46, 0, 1.43, 'COURANT', 'D', '#77432b')
  state(X, 1.48, Z + 0.499, 'powered')
  if (below) sign(parent, X, 1.49, Z - 0.402, Math.PI, 1.5, 'COURANT', 'D', '#77432b')
  if (below) {
    const R = line.z - 2.2
    box(line.x, 1.05, R, 2.4, 2.1, 0.74, iron, 0, 0, 0, 'steel')
    box(line.x, 1.11, R + 0.41, 2.16, 1.74, 0.139, green)
    for (let index = 0; index < 13; index++) {
      box(line.x - 0.91 + index * 0.15, 0.83, R + 0.49, 0.122, 0.73, 0.11, ink)
      for (let row = 0; row < 5; row++)
        box(
          line.x - 0.91 + index * 0.15,
          0.56 + row * 0.12,
          R + 0.557,
          0.076,
          0.061,
          0.061,
          index % 4 === row ? amber : copper,
          0,
          0,
          0,
          'lit',
        )
    }
    state(line.x, 1.29, R + 0.53, 'secure')
    sign(parent, line.x, 1.68, R + 0.52, 0, 2.18, 'LIGNE DIRECTE', 'L', '#173c42', 'LAST HORIZON')
    sign(parent, 45, 2.71, -49.88, 0, 4.41, 'LIGNE DIRECTE', '←', '#173c42', 'ACCÈS L')
    sign(parent, 25, 2.71, -49.88, 0, 4.41, 'LIGNE DIRECTE', '→', '#173c42', 'ACCÈS L')
    sign(parent, -37, 2.29, -27.09, Math.PI, 4.33, 'BOULEVARD', 'U1')
    sign(parent, 11.91, 2.36, -23, -Math.PI / 2, 4.33, 'LES QUAIS', 'U3')
  }
  if (!below)
    for (const station of [west, east]) {
      const { x, z, code, stamp, key } = station
      const rear = z - 2.3
      box(x, 1.13, rear, 2.6, 2.26, 0.9, iron, 0, 0, 0, 'steel')
      box(x, 2.25, rear, 2.74, 0.19, 0.98, orange)
      box(x, 1.17, rear + 0.463, 2.18, 1.62, 0.056, ink)
      for (let i = 0; i < 7; i++) {
        const X = x - 0.79 + i * 0.261
        box(X, 1.25, rear + 0.51, 0.21, 0.69, 0.081, 0x3e4c4a)
        for (let j = 0; j < 7; j++) {
          box(
            X,
            1.51 - 0.084 * j,
            rear + 0.58,
            0.137,
            0.025,
            0.059,
            i === 2 || j % 3 === 0 ? amber : iron,
            0,
            0,
            0,
            i === 2 ? 'lit' : '',
          )
        }
        box(X, 0.724, rear + 0.59, 0.13, 0.14, 0.12, i === 4 ? scarlet : ivory)
      }
      pipe(x + 0.83, 3.65, rear, 0.117, 3.28, iron)
      pipe(x + 0.83, 5.08, rear, 0.21, 0.26, amber, 'lit')
      for (let i = 0; i < 3; i++) box(x + 0.83, 3.46 + i * 0.45, rear, 1.44 - i * 0.28, 0.061, 0.088, iron)
      beam(x + 0.83, 3.7, rear, x - 0.72, 2.29, rear, 0.04, ink)
      const title = station === west ? 'BOULEVARD' : 'VERRIÈRE'
      sign(parent, x, 1.89, rear + 0.539, 0, 2.25, title, code, '#742b25', stamp)
      sign(parent, x, 1.81, rear - 0.482, Math.PI, 2.4, title, code, '#742b25', stamp)
      state(x, 1.63, rear + 0.59, key)
    }
  return (q) => {
    for (const { lamp, site } of states)
      lamp.material.color.set(q[site] ? light : site === 'east' && !q.powered ? scarlet : orange)
  }
}

function triumph(parent, b) {
  const { box, pipe, beam } = b
  for (const { x, z, w, d, h } of piers) {
    box(x, h * 0.5, z, w, h, d, ivory, 0, 0, 0, 'rough')
    for (const y of [0.42, 1.37, h - 0.5, h - 2.13]) box(x, y, z, w + 0.49, 0.36, d + 0.54, 0xb7aa96)
    for (const s of [-1, 1]) {
      pipe(x + s * w * 0.31, h * 0.45, z + d * 0.52, 0.49, h * 0.88, ivory, 'rough')
      pipe(x + s * w * 0.31, h * 0.79, z + d * 0.52, 0.61, 0.41, bronze)
    }
  }
  for (const [x, z, r, h, d] of [
    [-63, 4, 8, 12, 5],
    [-62, -49, 8.5, 9, 7],
  ]) {
    box(x, h + 0.62, z, r * 2 + 9, 1.3, d, slab, 0, 0, 0, 'rough')
    box(x, h + 1.42, z, r * 2 + 9.58, 0.33, d + 0.75, ivory)
    box(x, h + 1.79, z, r * 2 + 8.87, 0.39, d + 0.11, iron)
    for (let i = 0; i < 24; i++) {
      const point = (k) => [
        x + r * Math.cos((k * Math.PI) / 24),
        h * 0.51 + Math.sin((k * Math.PI) / 24) * (h * 0.49 - 0.4),
        z,
      ]
      const [X, Y] = point(i + 0.5)
      box(
        X,
        (Y + h) * 0.5,
        z,
        r * Math.sin(((i + 0.5) * Math.PI) / 24) * 0.146,
        h - Y + 0.24,
        d - 0.06,
        slab,
        0,
        0,
        0,
        'rough',
      )
      for (const side of [-1, 1]) {
        const face = (k) => {
          const [a, y] = point(k)
          return [a, y, z + (d * 0.5 + 0.03) * side]
        }
        beam(...face(i), ...face(i + 1), 0.53, ivory, 0.48)
      }
    }
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        box(
          x + s * (4 + i * 1.04),
          h + 0.61,
          z + d * 0.5 + 0.12,
          0.97,
          0.56,
          0.05,
          [0x1b3d64, ivory, scarlet][i],
        )
    }
    sign(
      parent,
      x,
      h + 0.64,
      z + d * 0.5 + 0.08,
      0,
      4.74,
      z > 0 ? 'BOULEVARD' : 'LES QUAIS',
      z > 0 ? 'O' : 'B',
      '#19364e',
    )
  }
}
function galleries(parent, b) {
  const { box, beam } = b
  for (const [x, z, width, depth] of [
    [61.5, -11, 9, 51],
    [83.5, -17, 9, 56],
    [70, -43, 26, 10],
  ]) {
    const top = 5.81
    const roof = new T.Mesh(
      new T.PlaneGeometry(width, depth),
      new T.MeshStandardMaterial({
        color: 0x91a99f,
        roughness: 0.31,
        metalness: 0.18,
        transparent: true,
        opacity: 0.44,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    )
    roof.position.set(x, top + 0.41, z)
    roof.rotation.x = Math.PI * 0.5
    parent.add(roof)
    for (let i = -depth * 0.5; i < depth * 0.5 + 0.1; i += 3.5) {
      const zz = z + i
      box(x, top, zz, width, 0.14, 0.12, green)
      for (const s of [-1, 1]) {
        const X = x + width * 0.5 * s
        beam(X, top - 0.87, zz, x, top + 0.6, zz, 0.17, green)
        beam(X, top - 1.81, zz, X - s * 1.6, top, zz, 0.132, iron)
      }
    }
    for (let i = -width * 0.5; i < width * 0.5 + 0.1; i += 1.46)
      box(x + i, top + 0.45, z, 0.094, 0.084, depth, iron)
    for (const s of [-1, 1]) box(x + s * width * 0.5, top - 0.72, z, 0.27, 0.68, depth, green)
    box(x, top - 0.17, z + depth * 0.5, width, 0.81, 0.21, green)
    if (width < 15) sign(parent, x, top - 0.18, z + depth * 0.5 + 0.13, 0, 3.38, 'VERRIÈRE', 'E')
  }
  for (const { x, z, w, d } of stalls) {
    const shade = x > 70 ? 0x733727 : green
    box(x, 1.08, z, w, 2.16, d, shade, 0, 0, 0, 'rough')
    box(x, 2.26, z, w + 0.44, 0.39, d + 0.15, shade)
    for (let j = 0; j < 12; j++) {
      box(x, 2.53, z + (j / 12 - 0.46) * d, w + 1, 0.15, d * 0.09, j % 2 ? shade : ivory)
      for (const s of [-1, 1])
        box(
          x + s * (w * 0.5 + 0.05),
          1.56,
          z + (j / 12 - 0.46) * d,
          0.17,
          0.86,
          d * 0.071,
          [slab, 0xba9c77, slab, 0x7a6845][j % 4],
        )
    }
    box(x, 1.09, z, w + 0.54, 0.11, d, bronze)
  }
}

export function roadblocks(b, walls = barricades, cars = vehicles) {
  const { box } = b
  for (const { x, z, w, d, h } of walls) {
    box(x, h * 0.5, z, w, h, d, 0x918a7f, 0, 0, 0, 'rough')
    box(x, h * 0.78, z, w + 0.055, 0.27, d + 0.062, ink)
    const n = Math.floor(Math.max(w, d) * 1.5)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5
      if (w > d) box(x + w * t, h * 0.78, z, 0.31, 0.282, d + 0.089, orange, 0, 0, -0.34)
      else box(x, h * 0.78, z + d * t, w + 0.076, 0.27, 0.31, orange, 0, 0.32)
    }
  }
  for (const { x, z, w, d, h, kind } of cars) {
    const bus = kind === 'bus'
    const s = w > d
    const width = Math.min(w, d),
      len = Math.max(w, d),
      angle = s ? Math.PI * 0.5 : 0
    const paint = bus ? 0x407066 : [0x65727a, 0x544d4e, 0xaba9a3, 0x843d35][Math.abs(Math.floor(z + x)) % 4]
    const part = (a, y, f, W, H, D, color, key = '') =>
      box(x + (s ? f : a), y, z + (s ? -a : f), W, H, D, color, angle, 0, 0, key)
    part(0, 0.74, 0, width, 0.75, len, paint)
    part(0, 0.42, 0, width - 0.05, 0.24, len + 0.08, ink)
    part(0, bus ? 1.84 : 1.24, 0, width * 0.91, bus ? 1.53 : 0.59, len * (bus ? 0.97 : 0.59), 0x1a3039)
    part(0, h - 0.101, 0, width * 0.89, 0.21, len * (bus ? 1 : 0.56), bus ? ivory : paint)
    for (const a of [-1, 1]) {
      for (const f of [-1, 1]) {
        part(a * width * 0.36, 0.84, f * len * 0.5, 0.34, 0.19, 0.091, f > 0 ? ivory : scarlet)
        const X = a * (width * 0.5 - 0.088),
          Z = f * len * 0.323,
          Y = bus ? 0.449 : 0.362
        const tread = (r, depth, color) => {
          const left = s ? [x + Z, Y, z - X + depth] : [x + X - depth, Y, z + Z]
          const right = s ? [x + Z, Y, z - X - depth] : [x + X + depth, Y, z + Z]
          b.beam(...left, ...right, r, color, r, '', true)
        }
        tread(bus ? 0.92 : 0.72, 0.147, ink)
        tread(bus ? 0.56 : 0.4, 0.16, 0x777878)
      }
      if (bus) {
        part(a * width * 0.46, 1.21, 0, 0.18, 0.51, len, ivory)
        for (let i = 0; i < 9; i++) part(a * width * 0.462, 1.95, len * (i / 8 - 0.5), 0.09, 2, 0.16, iron)
        part(a * width * 0.31, 2.62, len * 0.49, 0.21, 0.33, 0.13, amber, 'lit')
      } else {
        part(a * width * 0.43, 1.32, 0, 0.124, 0.52, 0.11, paint)
        part(a * width * 0.492, 1.18, 0.79, 0.235, 0.127, 0.266, paint)
      }
    }
    if (bus) part(0, 2.74, len * 0.5, 1.26, 0.16, 0.053, amber, 'lit')
  }
}
function monuments(parent, b) {
  const { box, pipe } = b
  for (const { x, z, kind } of streetFurniture)
    if (kind === 'fountain') {
      pipe(x, 0.18, z, 6.42, 0.37, slab, 'rough')
      pipe(x, 0.44, z, 5.83, 0.33, ivory)
      pipe(x, 0.599, z, 5.51, 0.1, 0x415655)
      pipe(x, 1.05, z, 1.17, 1.21, copper)
      pipe(x, 1.56, z, 2.27, 0.23, copper)
    }
  sign(parent, clock.x, 3.29, clock.z - 1.87, 0, 2.48, 'JULES', 'J', '#784329')
  sign(parent, -1.96, 2.36, 17.41, 0, 2.86, 'BOULEVARD', '←', '#203c5a', 'O   /   06 H 14')
  sign(parent, 1.96, 2.36, 17.41, 0, 2.86, 'VERRIÈRE', '→', '#203c5a', 'E   /   06 H 17')
  for (const s of [-1, 1]) {
    const x = slip.x + s * 3.59
    pipe(x, 2.28, slip.z - 2.21, 0.19, 4.56, iron)
    pipe(x, 4.41, slip.z - 2.21, 0.34, 0.39, amber, 'lit')
  }
  box(0, 3.51, slip.z - 2.21, 7.36, 1.16, 0.33, green)
  sign(parent, 0, 3.51, slip.z - 2.031, 0, 4.63, 'VEDETTE', 'B')
  for (let i = 0; i < 64; i++) {
    const yaw = (i * Math.PI) / 32,
      X = 4.53 * Math.sin(yaw),
      Z = 4.53 * Math.cos(yaw)
    if (slip.z + Z < -79.18) continue
    box(X, 0.02, slip.z + Z, 0.41, 0.022, 0.19, i % 2 ? orange : ivory, yaw)
  }
  // Bande de chantier en limite de zone. La Seine ferme le côté nord.
  for (let i = 0; i < 25; i++) {
    for (const [x, z, yaw] of [
      [-96 + 8 * i, 100, 0],
      [-100, -75 + 7 * i, Math.PI * 0.5],
      [100, -75 + 7 * i, Math.PI * 0.5],
    ]) {
      box(x, 1.27, z, 8, 2.54, 0.21, 0x526061, yaw, 0, 0, 'rough')
      box(x, 2.42, z, 8, 0.144, 0.29, orange, yaw)
      box(x - 3.78 * Math.cos(yaw), 1.32, z + 3.78 * Math.sin(yaw), 0.25, 2.64, 0.26, iron)
    }
  }
}

export function streetScene(parent, b) {
  triumph(parent, b)
  galleries(parent, b)
  roadblocks(b)
  monuments(parent, b)
  portals(parent, b, false)
  return radios(parent, b, false)
}

export function serviceScene(parent, b) {
  portals(parent, b, true)
  return radios(parent, b, true)
}
