import { cabinBags } from './cabin-baggage.mjs'
import { rampAngle } from './air-contact.mjs'
import { cargoCockpit } from './cockpit-art.mjs'
import * as T from 'three'
import { batch } from './world-batch.mjs'
import { detail } from './smoothing.mjs'
import { randomSource } from './world-art.mjs'
import { fittings, finishMetal, lofts, paint, weathering } from './cabin-finish.mjs'
import { cargo, portholes, supply } from './cargo-layout.mjs'

const sides = [-1, 1]
const steel = 0x9a9f9e,
  metal = 0x636e70,
  rim = 0x39464b,
  dark = 0x171f24,
  ivory = 0xefe6c8
const yellow = 0xf5a122,
  red = 0xc43e28,
  canvas = 0xb34b34
const pi = Math.PI,
  tau = 2 * pi
const half = cargo.width / 2
const cells = 12
const unit = cargo.floor / cells
const zAt = (i) => cargo.hinge + unit * i
const yaw = (s) => (-s * pi) / 2

// Four co-registered deck strips avoid a blurred, lengthwise-stretched texture.
function floorMap(base, random) {
  const map = paint(768, 3072, (c, w, h) => {
    for (let i = 0; i < 4; i++) c.drawImage(base.image, 0, (i * h) / 4, w, h / 4)
    c.save()
    c.scale(w / cargo.width, h / (cargo.floor + cargo.ramp))
    c.translate(half, -cargo.lip)
    for (const s of sides) {
      const shade = c.createLinearGradient(s * 0.38, 0, s * half, 0)
      shade.addColorStop(0, '#00000000')
      shade.addColorStop(0.52, '#17202b42')
      shade.addColorStop(1, '#0b1014f1')
      c.fillStyle = shade
      c.fillRect(0, cargo.lip, s * half, 16)
      c.fillStyle = '#ffcb5680'
      c.fillRect(0.53 * s, cargo.lip, 0.012, 16)
      for (let j = 0; j < 20; j++) {
        c.fillStyle = '#0b13196e'
        c.fillRect(0, zAt(0) + j * 0.625, s * half, 0.009)
        c.fillStyle = '#9caaaf82'
        c.fillRect(0, zAt(0) + j * 0.625 + 0.009, s * half, 0.006)
      }
      for (let j = 0; j < 8; j++) {
        c.save()
        c.translate(s * 0.145, 6.65 - j * 1.72)
        c.rotate(s * 0.47)
        c.fillStyle = '#f9e9c2a8'
        c.fillRect(-0.17, -0.017, 0.34, 0.034)
        c.restore()
      }
      for (let i = 0; i < 110; i++) {
        c.fillStyle = i % 4 ? '#0c0b1316' : '#f3d9ae18'
        c.fillRect(random() * s, random() * 14 - 7, 0.026 * random(), 0.2 + random() * 1.28)
      }
    }
    for (const z of [cargo.lip, -4]) {
      c.fillStyle = '#12191d'
      c.fillRect(-half, z, cargo.width, 0.14)
      c.fillStyle = '#f9ba4e'
      for (let i = -1.52; i < 1.46; i += 0.17) {
        c.beginPath()
        c.moveTo(i, z)
        c.lineTo(i + 0.083, z)
        c.lineTo(i + 0.178, z + 0.14)
        c.lineTo(i + 0.095, z + 0.14)
        c.fill()
      }
    }
    c.font = 'bold .093px monospace'
    c.textAlign = 'center'
    c.fillStyle = '#ddd0ac'
    c.fillText('S A U T    /    0 7', 0, -3.66)
    c.restore()
    weathering(c, random, 24)
  })
  map.anisotropy = 4
  return map
}

function deck(b, aft = false) {
  const front = aft ? cargo.hinge : cargo.front
  const lip = aft ? cargo.lip : cargo.hinge
  const center = (lip + front) / 2
  const length = front - lip
  const span = cargo.floor + cargo.ramp
  b.box(0, -0.153, center, cargo.width, 0.298, length, rim)
  b.quad(
    [
      [-half, 0, front],
      [half, 0, front],
      [half, 0, lip],
      [-half, 0, lip],
    ],
    0xd8dbda,
    'deck',
    1,
    length / span,
    0,
    (cargo.front - front) / span,
  )
  for (const s of sides) {
    const x = 0.72 * s
    b.box(x, 0.002, center, 0.217, 0.008, length, dark)
    for (const k of sides) b.box(x + k * 0.095, 0.014, center, 0.018, 0.02, length, steel)
    for (let i = 0; i < 40; i++) {
      const z = 8 - i * 0.383
      if (z < cargo.hinge !== aft) continue
      b.box(x, 0.009, z, 0.153, 0.01, 0.319, metal)
      b.beam(x - 0.075, 0.024, z, x + 0.075, 0.024, z, 0.053, steel, 0.053, '', true)
      b.box(x, 0.015, z + 0.153, 0.15, 0.008, 0.021, dark)
      if (i % 2 === 0) {
        b.pipe(0.937 * s, 0.006, z, 0.126, 0.008, dark)
        b.pipe(0.937 * s, 0.013, z, 0.097, 0.009, metal)
        b.pipe(0.937 * s, 0.018, z, 0.077, 0.007, rim)
        b.box(0.937 * s, 0.025, z, 0.088, 0.015, 0.017, steel)
      }
    }
  }
  if (aft) return
  for (let i = 0; i < 13; i++)
    b.beam(
      -1.54 + i * 0.24,
      0.019,
      cargo.hinge,
      -1.34 + i * 0.24,
      0.019,
      cargo.hinge,
      0.059,
      i % 2 ? steel : rim,
      0.059,
      '',
      true,
    )
}

function fixtures(b, s, z) {
  const x = s * 1.326
  const side = s * 1.087
  const n = z > 0 ? 3 : 2
  for (let j = 0; j < n; j++) {
    const y = 0.296 + j * 0.575
    b.box(x, y, z, 0.462, 0.551, 1.14, j % 2 ? 0x807b60 : 0x585a46, 0, 0, 0, 'panel')
    for (const k of sides) {
      b.box(x, y + 0.246 * k, z, 0.473, 0.036, 1.152, rim)
      b.box(x, y, z + k * 0.501, 0.472, 0.569, 0.041, metal)
      b.box(side, y + 0.066, z + k * 0.316, 0.034, 0.146, 0.094, dark)
      b.box(side - s * 0.015, y + 0.054, z + k * 0.316, 0.035, 0.111, 0.066, steel)
      b.box(side - s * 0.035, y + 0.047, z + k * 0.316, 0.012, 0.053, 0.035, rim)
    }
    b.wall(side - s * 0.003, y, z, 0.288, 0.139, yaw(s), 0xf3eed8, 'placard')
  }
  for (const k of sides) {
    b.box(x, 0.292 * n, z + 0.418 * k, 0.49, 0.59 * n, 0.065, 0x353b38, 0, 0, 0, 'fabric')
    b.box(side - 0.033 * s, 0.458 * n, z + 0.418 * k, 0.046, 0.138, 0.071, steel)
    b.box(side - 0.06 * s, 0.458 * n, z + 0.418 * k, 0.019, 0.082, 0.043, dark)
  }
  for (let j = 0; j < 4; j++) b.box(side - 0.028 * s, 0.17 + 0.14 * n * j, z, 0.03, 0.021, 1.154, 0x353630)
}

function seat(b, fabric, s, z, i, rand) {
  const edge = (s * cargo.aisle) / 2,
    mid = 1.303 * s
  // Sag, weave and a double-thickness hem on the canvas pan.
  const color = i % 4 === 0 ? 0x8c4a31 : canvas
  fabric.surface(
    10,
    9,
    (u, t) => {
      const sag = Math.sin(Math.PI * u) * Math.sin(Math.PI * t)
      return [
        s * (1.106 + u * 0.396),
        cargo.seat - 0.039 * sag + 0.003 * Math.cos(23 * u),
        z + 0.579 * (t - 0.5),
        0.69 + 0.22 * (1 - sag),
      ]
    },
    color,
  )
  fabric.surface(1, 8, (u, t) => [s * 1.105, cargo.seat - 0.061 * u, z + 0.579 * (t - 0.5)], color)
  const tube = (p, q, d, c = metal) => b.beam(...p, ...q, d, c, d, '', true)
  tube([edge, cargo.seat - 0.032, z - 0.309], [edge, cargo.seat - 0.032, z + 0.309], 0.028, steel)
  tube([1.51 * s, 1.102, z - 0.313], [1.51 * s, 1.102, z + 0.313], 0.032, steel)
  for (const k of sides) {
    const d = z + k * 0.278
    tube([1.486 * s, 0.028, d], [1.123 * s, 0.427, d], 0.025)
    tube([1.122 * s, 0.025, d], [1.468 * s, 0.432, d], 0.032)
    tube([1.457 * s, 0.455, d], [1.513 * s, 1.11, d], 0.024, steel)
    b.box(mid, 0.228, d, 0.045, 0.047, 0.061, steel)
    b.box(mid, 0.421, d, 0.439, 0.022, 0.033, rim)
    // Five panels articulate a loose shoulder belt with metal adjustment tab.
    const bottom = 0.613 + 0.173 * rand()
    const strap = (t) => [
      s * (1.472 - 0.124 * t - 0.053 * Math.sin(pi * t)),
      1.118 - (1.118 - bottom) * t,
      z + k * (0.167 - 0.052 * t),
    ]
    for (let j = 0; j < 5; j++) b.beam(...strap(j / 5), ...strap((j + 1) / 5), 0.011, dark, 0.047)
    b.box(...strap(1), 0.026, 0.067, 0.067, steel, 0, 0, -s * 0.13)
    b.box(...strap(1), 0.031, 0.034, 0.046, dark)
    b.beam(
      s * 1.313,
      cargo.seat + 0.001,
      z + k * 0.276,
      edge,
      cargo.seat - 0.095,
      z + k * 0.184,
      0.025,
      dark,
      0.043,
    )
  }
  for (let n = -2; n <= 2; n++) {
    const d = z + n * 0.103
    b.beam(s * 1.448, 0.471, d, 1.49 * s, 1.094, d, 0.024, color, 0.062, 'fabric')
    b.box(s * 1.423, 0.791, z + n * 0.121, 0.014, 0.036, 0.091, dark)
  }
  for (let n = 0; n < 3; n++)
    b.box(s * (1.441 + n * 0.009), 0.552 + n * 0.223, z, 0.031, 0.067, 0.54, color, 0, 0, 0, 'fabric')
  if (!(i % 5)) {
    fabric.surface(
      16,
      9,
      (u, v) => {
        const a = pi * (v - 0.5)
        const curve = (x) => Math.sign(x) * Math.abs(x) ** 0.63
        return [
          mid + 0.197 * curve(Math.cos(tau * u) * Math.cos(a)),
          0.18 + 0.17 * curve(Math.sin(a)),
          z + 0.242 * curve(Math.sin(tau * u) * Math.cos(a)),
        ]
      },
      0x747254,
    )
    for (const k of sides) b.box(mid, 0.182, z + k * 0.112, 0.4, 0.34, 0.032, 0x303935)
  }
}

function windowFrame(frame, b, s, z) {
  const point = (u, r, x) => [s * x, 1.52 + r * Math.sin(tau * u), z + r * Math.cos(tau * u)]
  for (const [x, x1, r, r1, c] of [
    [1.522, 1.468, 0.292, 0.259, steel],
    [1.468, 1.455, 0.259, 0.217, dark],
    [1.455, 1.897, 0.217, 0.231, metal],
    [1.895, 1.913, 0.247, 0.211, rim],
  ])
    frame.surface(40, 2, (u, v) => point(u, r + (r1 - r) * v, x + v * (x1 - x)), c)
  for (let i = 0; i < 12; i++) {
    const [, y, q] = point(i / 12, 0.267, 0)
    b.beam(s * 1.482, y, q, s * 1.449, y, q, 0.013, steel, 0.013, '', true)
  }
}

function arc(s, y) {
  const t = Math.max(0, (y - 1.812) / 0.928)
  return s * (half - 0.62 * t * t)
}
function insulation(c, s) {
  const { fabric, hull, b, frame } = c
  for (let i = 0; i <= cells; i++) {
    const z = zAt(i)
    const window = portholes.includes(i)
    if (i < cells) {
      hull.surface(
        window ? 30 : 10,
        window ? 66 : 30,
        (u, v) => {
          const y = v * cargo.ceiling,
            quilt = Math.sin(6 * pi * u) * Math.sin(12 * pi * v)
          const x = arc(s, y) + s * (0.026 + 0.014 * quilt * quilt)
          return [x, y, z + u * unit, 0.55 + 0.23 * Math.sin(pi * u) + 0.13 * quilt]
        },
        0x9d998e,
        (u, v) => [u * 2, v * 3],
        window ? (u, v) => Math.hypot((u - 0.5) * unit, v * cargo.ceiling - 1.52) < 0.248 : undefined,
      )
      if (window) windowFrame(frame, b, s, z + unit * 0.5)
    }
    const bends = detail.fine ? 14 : 6
    for (let j = 0; j <= bends; j++) {
      const pitch = 0.93 / bends
      const y = j ? 1.81 + (j - 1) * pitch : 0,
        y1 = 1.81 + j * pitch
      b.beam(arc(s, y), y, z, arc(s, y1), y1, z, 0.091, metal, 0.087, 'panel')
      b.beam(arc(s, y) - s * 0.058, y, z, arc(s, y1) - s * 0.058, y1, z, 0.018, steel, 0.105)
    }
    b.box(s * 1.43, 2.01, z, 0.166, 0.133, 0.178, rim)
    // Wiring conduits carry along the cutouts in the crown of the frames.
    if (i < cells) {
      for (let j = 0; j < 4; j++) {
        const x = s * (1.365 - j * 0.053),
          y = 1.98 + 0.051 * j
        b.beam(x, y, z, x, y, z + unit, 0.048, j === 1 ? 0x814231 : dark, 0.048, '', true)
        b.beam(x, y, z + 0.089, x, y, z + 0.13, 0.056, steel, 0.056, '', true)
      }
    }
    if (i % 2 === 0 && i < cells) {
      const x = 1.171 * s
      b.box(x, 2.32, z + 0.33, 0.182, 0.093, 0.494, rim, 0, 0, -s * 0.65)
      b.box(
        x - 0.034 * s,
        2.276,
        z + 0.33,
        0.124,
        0.068,
        0.409,
        i % 4 ? 0xff5422 : 0xffe6bc,
        0,
        0,
        -s * 0.65,
        'lit',
      )
      for (let k = 0; k < 4; k++)
        b.box(x - 0.048 * s, 2.264, z + 0.193 + 0.09 * k, 0.136, 0.083, 0.012, metal, 0, 0, -s * 0.65)
    }
  }
  for (let i = 0; i < 16; i++) {
    const z = zAt(1.25) + cargo.pitch * (i + 0.5)
    if (s < 0 && Math.abs(z - supply.z) < 0.72) continue
    if (s > 0 && Math.abs(z - 4.81) < 0.72) continue
    seat(b, fabric, s, z, i, c.rand)
  }
  fixtures(b, s, -3.67)
  fixtures(b, s, 7.54)
}
function overhead(b, s, frame) {
  b.box(0.482 * s, cargo.ceiling + 0.038, 1.95, 0.968, 0.075, cargo.floor, 0x93968d, 0, 0, 0, 'panel')
  for (const x of [0.21, 0.66, 0.882]) b.box(s * x, 2.704, 1.95, 0.061, 0.071, cargo.floor, metal)
  b.beam(0.763 * s, 2.418, cargo.hinge, 0.763 * s, 2.418, cargo.front, 0.027, dark, 0.027, '', true)
  for (let i = 0; i < cells; i++) {
    const z = zAt(i) + 0.29
    b.box(0.467 * s, 2.681, zAt(i), 0.938, 0.039, 0.096, steel)
    b.box(0.765 * s, 2.536, z, 0.025, 0.278, 0.047, metal)
    b.box(0.763 * s, 2.425, z, 0.061, 0.064, 0.071, steel)
    frame.surface(
      13,
      5,
      (u, v) => {
        const r = 0.061 + 0.008 * Math.cos(tau * v)
        return [
          s * 0.763 + 0.008 * Math.sin(tau * v),
          2.35 + r * Math.sin(tau * u),
          z + 0.84 * r * Math.cos(tau * u),
        ]
      },
      steel,
    )
    if (i % 2 !== 0) continue
    b.box(0, 2.674, z, 0.284, 0.064, 0.619, rim)
    b.box(0.046 * s, 2.633, z, 0.051, 0.041, 0.526, 0xfdf6dc, 0, 0, 0, 'lit')
  }
}

function ramp(b, s) {
  const zinc = 0xb3b6b0
  b.box(s * 1.437, 0.079, -5.825, 0.135, 0.158, cargo.ramp, metal)
  for (let j = 0; j < 13; j++) {
    const z = -4.436 - j * 0.229
    b.box(s * 1.432, 0.158, z, 0.132, 0.026, 0.13, j % 2 ? dark : yellow)
  }
  b.beam(s * 1.42, 2.03, -4.28, s * 1.451, 1, -5.789, 0.124, rim, 0.124, '', true)
  b.beam(s * 1.445, 1.281, -5.374, s * 1.476, 0.127, -7.062, 0.066, zinc, 0.066, '', true)
  b.beam(s * 1.43, 1.05, -5.69, s * 1.46, 0.931, -5.894, 0.139, yellow, 0.139, '', true)
  b.box(s * 1.466, 0.217, -7.037, 0.122, 0.147, 0.162, rim)
  b.box(s * 1.211, 1.839, -4.37, 0.277, 0.505, 0.16, dark)
  b.box(s * 1.211, 1.839, -4.289, 0.254, 0.49, 0.068, metal)
  for (const k of sides) {
    const y = 1.838 + k * 0.111
    b.beam(s * 1.211, y, -4.258, s * 1.211, y, -4.211, 0.181, dark, 0.181, '', true)
    b.beam(
      s * 1.211,
      y,
      -4.211,
      s * 1.211,
      y,
      -4.18,
      0.137,
      k === 1 ? 0x752421 : 0x3eff94,
      0.137,
      k === 1 ? '' : 'lit',
      true,
    )
  }
}

function radioPanel() {
  const map = paint(512, 256, () => {})
  map.anisotropy = 4
  const mesh = new T.Mesh(new T.PlaneGeometry(0.356, 0.178), new T.MeshBasicMaterial({ map }))
  mesh.rotation.y = -pi / 2
  mesh.position.set(1.055, 1.395, 4.96)
  const c = map.image.getContext('2d')
  let last = ''
  function refresh(g, t) {
    const choice = g?.pilotFlight?.choice
    const frame = Math.floor(12 * t) % 60
    const id = frame + '-' + choice
    if (id === last) return
    last = id
    const hue = choice === 'seal' ? '#ffbf6b' : choice ? '#61e4cf' : '#f1e2c7'
    c.fillStyle = '#061316'
    c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#122e32'
    c.fillRect(0, 0, 512, 57)
    c.fillStyle = hue
    c.font = '700 36px monospace'
    c.fillText(choice === 'seal' ? '07  /  LINA' : choice ? '07  /  SAMIA' : 'NEX  /  13', 22, 42)
    c.fillText(choice ? 'RX' : 'INT', 391, 42)
    c.globalAlpha = 0.23
    for (let i = 0; i < 20; i++) c.fillRect(18 + i * 24, 72, 1, 112)
    for (let i = 0; i < 5; i++) c.fillRect(18, 76 + i * 26, 460, 1)
    c.globalAlpha = 1
    for (let i = 0; i < 80; i++) {
      const n = (i + frame) / 5
      const amplitude = choice ? Math.sin(7 * n) * Math.sin(2.2 * n) * Math.cos(0.91 * n) : 0.023
      const q = 2 + 50 * Math.abs(amplitude)
      c.fillRect(23 + i * 5.82, 128 - q, 3.8, 2 * q)
    }
    c.font = '600 27px monospace'
    c.fillText(
      choice === 'seal'
        ? 'PLI SCELLÉ    /    ST-ROCH'
        : choice
          ? 'CANAL OUVERT   /   FORT'
          : 'CARGO 07   /    RAMPE OUVERTE',
      18,
      224,
    )
    map.needsUpdate = true
  }
  return { mesh, refresh }
}

function communications(b) {
  b.box(1.321, 0.972, 4.866, 0.466, 1.944, 1.071, rim, 0, 0, 0, 'panel')
  const d = 1.079
  for (let i = 0; i < 7; i++) {
    const y = 0.158 + i * 0.179
    b.box(d, y, 4.864, 0.028, 0.157, 1.02, metal)
    b.box(d - 0.022, y, 4.756, 0.02, 0.119, 0.727, dark)
    for (let j = 0; j < 14; j++) {
      const z = 4.425 + j * 0.05
      b.box(d - 0.031, y, z, 0.009, 0.056, 0.028, j % 6 ? steel : yellow)
      b.box(d - 0.039, y + 0.014, z, 0.012, 0.038, 0.023, rim)
      b.box(d - 0.039, y - 0.04, z, 0.011, 0.008, 0.021, j % 5 ? rim : 0x79ffd8, 0, 0, 0, 'lit')
    }
    for (const z of [5.188, 5.291]) {
      b.beam(d, y, z, d - 0.064, y, z, 0.078, dark, 0.078, '', true)
      b.box(d - 0.064, y + 0.007, z, 0.012, 0.031, 0.006, ivory, i)
    }
  }
  b.box(d, 1.395, 4.96, 0.041, 0.254, 0.466, dark)
  for (let i = 0; i < 6; i++)
    b.box(d - 0.025, 1.29 + i * 0.043, 4.579, 0.052, 0.026, 0.226, i === 1 ? red : steel)
  b.wall(d - 0.001, 1.718, 4.974, 0.367, 0.183, yaw(1), ivory, 'placard')
  // An old handset hanging above a curled, rubber-coated cord.
  b.box(d - 0.013, 1.711, 4.571, 0.093, 0.204, 0.062, dark)
  for (const k of sides) b.box(d - 0.036, 1.711 + k * 0.081, 4.571, 0.105, 0.067, 0.088, rim)
  const wire = (t) => [
    1.024 - 0.093 * Math.sin(pi * t) + 0.014 * Math.cos(tau * t * 33),
    1.622 - 0.48 * Math.sin(pi * t),
    4.566 - 0.182 * t + 0.014 * Math.sin(tau * 33 * t),
  ]
  for (let i = 0; i < 160; i++) b.beam(...wire(i / 160), ...wire((i + 1) / 160), 0.008, dark)
}

export function cargoInterior(group, maps, rand, radio) {
  const b = batch(group, maps)
  const fabric = lofts(group, maps.fabric, 0x151411)
  const hull = lofts(group, maps.fabric, 0x121414)
  const frame = lofts(group, null, 0x68615a)
  deck(b)
  const hinge = new T.Group(),
    leaf = new T.Group()
  hinge.name = 'cargo-hinge'
  hinge.position.z = cargo.hinge
  leaf.position.z = -cargo.hinge
  hinge.add(leaf)
  group.add(hinge)
  const moving = batch(leaf, maps)
  deck(moving, true)
  for (const s of sides) {
    insulation({ b, fabric, hull, frame, rand }, s)
    overhead(b, s, frame)
    ramp(moving, s)
  }
  moving.flush()
  finishMetal(leaf, maps)
  communications(b)
  const avionics = cargoCockpit(b, radio ? group : null)
  b.box(0, 2.573, -4.357, 2.06, 0.318, 0.142, rim)
  b.wall(0, 2.57, -4.277, 1.513, 0.245, 0, 0xffffff, 'exitSigns', 1, 0.5, 0, 0.5)
  b.box(0, 2.361, -4.366, 1.825, 0.043, 0.082, 0x84ffbf, 0, 0, 0, 'lit')
  b.box(-1.32, 0.117, supply.z, 0.463, 0.218, 1.069, metal, 0, 0, 0, 'panel')
  b.box(-1.32, 0.223, supply.z, 0.47, 0.03, 1.084, dark)
  // Recessed cradle has no lip on its aisle side.
  for (const k of sides) b.box(-1.337, 0.296, supply.z + k * 0.494, 0.419, 0.158, 0.062, yellow)
  b.flush()
  finishMetal(group, maps)
  for (const surface of [hull, fabric, frame]) surface.flush()
  if (radio) group.add(radio)
  return (g, t) => {
    hinge.rotation.x = rampAngle(g?.phaseTime || 0)
    avionics?.(g, t)
  }
}

export function cabin(group, textures) {
  const rand = randomSource(97314)
  const maps = { ...textures, ...fittings() }
  maps.fabric.userData.resolveSurface = !!textures.deck?.userData.resolveSurface
  maps.deck = floorMap(textures.deck, rand)
  maps.deck.userData.resolveSurface = maps.panel.userData.resolveSurface = maps.fabric.userData.resolveSurface
  maps.exitSigns = paint(1024, 256, (c, w, h) => {
    c.fillStyle = '#151d21'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#f6d697'
    c.font = 'bold 77px monospace'
    c.textAlign = 'center'
    c.fillText('↓  SAUT   /   EXIT  ↓', w / 2, 93)
    c.fillText('POSTE  /  ÉQUIPAGE', w / 2, 219)
    weathering(c, rand, 23)
  })
  const interior = new T.Group()
  group.add(interior)
  const radio = radioPanel()
  const gauges = cargoInterior(interior, maps, rand, radio.mesh)
  const luggage = cabinBags(interior, textures)
  const wash = new T.PointLight(0xffdfbf, 5, 9, 1.6)
  wash.position.set(0, 2.34, -3.561)
  interior.add(wash)
  return (g, t) => {
    luggage(g)
    radio.refresh(g, t)
    gauges(g, t)
  }
}
