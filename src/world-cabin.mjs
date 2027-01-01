import * as T from 'three'
import { batch } from './world-batch.mjs'
import { randomSource } from './world-art.mjs'
import { fittings, finishMetal, lofts, paint, weathering } from './cabin-finish.mjs'

const steel = 0xb7b4a3,
  metal = 0x5b6264,
  rim = 0x373f43,
  dark = 0x151b20,
  yellow = 0xf5a122,
  red = 0xff2911
const halfPi = Math.PI / 2

export function cabin(group, textures) {
  const random = randomSource(97314)
  const maps = { ...textures, ...fittings() }
  // The port materials may be shared or photo-based. Keep the markings local.
  maps.deck = paint(512, 1024, (c, w, h) => c.drawImage(textures.deck.image, 0, 0, w, h))
  const interior = new T.Group()
  group.add(interior)
  const b = batch(interior, maps)
  const ribs = lofts(interior, maps.panel)
  const fabric = lofts(interior, maps.fabric, 0x151411)
  const hull = lofts(interior, maps.fabric, 0x141312)
  const frame = lofts(interior, null, 0x68615a)
  const tau = Math.PI * 2
  // Longitudinal section of the insulated pressure hull. Flanges and webs
  // follow the same arch, so ribs always meet the curved ceiling.
  function arch(t, z, r = 1) {
    const a = 3.84 * t - 0.35
    return [3.51 * r * Math.cos(a), 1.1 + 3.36 * r * Math.sin(a), z]
  }
  for (let j = 0; j <= 12; j++) {
    const z = -8 + j * 1.34
    if (j < 12)
      hull.surface(
        j % 2 ? 44 : 158,
        j % 2 ? 8 : 19,
        (u, v) => {
          const arc = Math.sin(4 * Math.PI * u * 3) * Math.sin(Math.PI * v)
          return [
            ...arch(u, z + v * 1.34, 1 - 0.013 * arc * arc),
            0.56 + 0.38 * Math.sin(v * Math.PI) + 0.07 * arc,
          ]
        },
        0x908a7d,
        9,
        j % 2 ? undefined : (u, v) => Math.hypot(arch(u, z)[1] - 1.212, (v - 0.5) * 1.34) < 0.517,
      )
    ribs.surface(44, 3, (u, v) => [...arch(u, z + v * 0.14 - 0.07, 0.936), 0.8 + v * 0.15], 0xa7a699, 12)
    for (const side of [-1, 1]) {
      ribs.surface(
        44,
        1,
        (u, v) => [...arch(u, z + side * 0.045, 0.94 + v * 0.074), 1 - 0.76 * v],
        0x899093,
        12,
      )
      frame.surface(44, 1, (u, v) => arch(u, z + side * (0.067 + 0.01 * v), 0.935 + 0.016 * v), 0x6a6b63)
    }
  }
  // Existing stains, rubber marks, tie-down sockets and shadows baked onto
  // one surface instead of adding alpha-blended decals.
  const c = maps.deck.image.getContext('2d')
  const { width: w, height: h } = c.canvas
  c.save()
  c.scale(w / 7, h / 16.6)
  c.translate(3.5, 8.1)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 24; i++) {
      const z = 8 - i * 0.66
      c.fillStyle = '#11161abf'
      c.fillRect(-3.5, z, 7, 0.009)
      c.fillStyle = '#f8eed14e'
      c.fillRect(-3.5, z + 0.01, 7, 0.014)
      for (const x of [0.74, 2.14]) {
        const grad = c.createLinearGradient(0, z - 0.39, 0, z - 0.19)
        grad.addColorStop(0, '#1a1b1b')
        grad.addColorStop(0.4, '#dbd5c8')
        grad.addColorStop(1, '#302d2d')
        c.fillStyle = grad
        c.beginPath()
        c.arc(s * x, z - 0.29, 0.088, 0, tau)
        c.fill()
        c.fillStyle = '#1b1c1e'
        c.beginPath()
        c.arc(s * x, z - 0.29, 0.054, 0, tau)
        c.fill()
        c.fillStyle = '#969381'
        c.fillRect(s * x - 0.077, z - 0.306, 0.154, 0.023)
      }
    }
    const shade = c.createLinearGradient(s * 1.7, 0, s * 3.1, 0)
    shade.addColorStop(0, '#15141c00')
    shade.addColorStop(0.64, '#1110164c')
    shade.addColorStop(1, '#0e1114da')
    c.fillStyle = shade
    c.fillRect(0, -8.1, 3.55 * s, 16.6)
    for (let i = 0; i < 8; i++) {
      c.save()
      c.translate(s * 0.32, 6.9 - i * 1.55)
      c.rotate(s * 0.55)
      c.fillStyle = i < 5 ? '#d7c8a9a0' : '#ede3c9b9'
      c.fillRect(-0.38, -0.045, 0.76, 0.09)
      c.restore()
    }
    c.fillStyle = '#ffd385a0'
    c.fillRect(s * 1.62, -8, 0.033, 16)
    for (let i = 0; i < 18; i++) {
      const x = s * (0.11 + random() * 0.97),
        z = random() * 13 - 7
      c.fillStyle = '#110e1217'
      c.fillRect(x, z, 0.035 + random() * 0.09, 0.5 + random() * 3)
    }
  }
  const bounce = c.createLinearGradient(0, -8, 0, -1)
  bounce.addColorStop(0, '#ffdea576')
  bounce.addColorStop(1, '#fff2e000')
  c.fillStyle = bounce
  c.fillRect(-3.5, -8.1, 7, 7)
  c.restore()
  weathering(c, random, 28)
  maps.deck.needsUpdate = true
  maps.deck.anisotropy = 4
  const { box, beam, pipe, quad, label, wall } = b
  // Plancher antidérapant, rampe ouverte et rails à rouleaux.
  box(0, -0.17, 0.32, 7.2, 0.3, 16.9, rim)
  quad(
    [
      [-3.5, 0, 8.5],
      [3.5, 0, 8.5],
      [3.5, 0, -8.1],
      [-3.5, 0, -8.1],
    ],
    0x858d91,
    'deck',
  )
  for (const s of [-1, 1]) {
    const x = 1.28 * s
    box(x, 0.004, 0, 0.29, 0.01, 16.1, dark)
    for (const k of [-1, 1]) box(x + 0.14 * k, 0.014, 0, 0.04, 0.026, 16.2, 0x939592)

    for (let i = 0; i < 32; i++) {
      const z = 8 - i * 0.5
      box(x, 0.012, z, 0.21, 0.019, 0.36, metal)
      beam(x - 0.095, 0.022, z, x + 0.095, 0.022, z, 0.068, 0x99978e, 0.068, '', true)
      if (i % 2 === 0) {
        box(s * 2.52, 0.012, z, 0.092, 0.02, 0.36, dark)
        box(s * 2.52, 0.024, z, 0.034, 0.006, 0.28, 0xff481f, 0, 0, 0, 'lit')
      }
    }
  }
  for (const z of [-3.8, -7.95])
    quad(
      [
        [-3, 0.021, z + 0.17],
        [3, 0.021, z + 0.17],
        [3, 0.021, z - 0.17],
        [-3, 0.021, z - 0.17],
      ],
      0xffffff,
      'caution',
      10,
    )
  box(0, 2.2, 8.44, 7.2, 4.5, 0.25, rim, 0, 0, 0, 'panel')
  for (let i = 0; i < 2; i++) {
    box(i * 1.66 - 0.83, 1.66, 8.28, 1.62, 3.32, 0.2, metal)
    box(i * 1.66 - 0.83, 2, 8.15, 1.2, 0.85, 0.1, dark)
  }
  label(0, 3.61, 8.21, 4.7, Math.PI, 3)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const z = -7.33 + j * 1.34
      const x = s * 2.94
      if (j % 2 === 0) {
        // Recessed pressure windows, gasket, retaining ring and sill.
        for (const [offset, width, depth, tint] of [
          [3.23, 0.43, 0.15, 0x353c3b],
          [3.13, 0.37, 0.056, 0x88847b],
          [3.09, 0.316, 0.044, dark],
        ]) {
          frame.surface(
            24,
            5,
            (u, v) => {
              const r = width + Math.cos(v * tau) * depth * 0.4
              return [
                s * (offset + Math.sin(v * tau) * depth * 0.4),
                1.421 - (offset - 3.09) * 0.52 + r * Math.cos(u * tau),
                z + r * Math.sin(u * tau),
              ]
            },
            tint,
          )
        }
        // Tunnel biseauté entre le joint intérieur et le revêtement extérieur.
        frame.surface(
          36,
          2,
          (u, v) => [
            s * (3.092 + v * 0.423),
            1.421 - v * 0.209 + Math.cos(u * tau) * (0.315 + v * 0.234),
            z + Math.sin(u * tau) * (0.315 + v * 0.234),
          ],
          0x475159,
        )
        box(x, 2.76, z, 0.27, 0.25, 0.72, dark)
        beam(s * 2.824, 2.646, z - 0.295, s * 2.824, 2.646, z + 0.295, 0.108, 0xff4122, 0.108, 'lit', true)
        for (const y of [2.615, 2.659]) box(s * 2.773, y, z, 0.023, 0.014, 0.59, 0xffb39c, 0, 0, 0, 'lit')
        for (const v of [-1, 0, 1]) box(s * 2.83, 2.642, z + 0.255 * v, 0.164, 0.128, 0.019, metal)
      } else {
        box(s * 3.25, 2.11, z, 0.13, 0.71, 0.86, 0x7f7e71, 0, 0, 0, 'panel')
        for (let i = 0; i < 7; i++) box(s * 3.171, 2.31 - i * 0.036, z, 0.036, 0.014, 0.59, dark)
        wall(s * 3.168, 1.93, z, 0.31, 0.155, -s * halfPi, 0xe5e4d8, 'placard')
      }
      // A paired oxygen line, clamps and rubber insulation.
      for (const k of [-1, 1]) {
        const cx = s * (2.08 + k * 0.08),
          cy = 3.28 - k * 0.045
        beam(cx, cy, z - 0.67, cx, cy, z + 0.67, 0.079, k === 1 ? 0x7d7a6a : 0x372c25, 0.079, '', true)
        beam(cx, cy, z - 0.58, cx, cy, z - 0.51, 0.123, steel, 0.123, '', true)
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (2.33 + i * 0.15)
      beam(
        x,
        3.55 - i * 0.17,
        -7.98,
        x,
        3.55 - i * 0.17,
        8.13,
        0.14,
        i === 0 ? 0x9b3227 : dark,
        0.14,
        '',
        true,
      )
    }
    for (let j = 0; j < 8; j++) {
      const z = j * 1.18 - 2.95
      if (j === 3 || (j === 6 && s > 0)) continue
      // Sewn canvas with slack between the anchor rails, webbing, steel latch.
      const tone = [0x9e4532, 0xa4482f, 0x943922][j % 3]
      const pad = (x, y, w, h, d, angle = 0) => {
        const sq = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.34)
        fabric.surface(
          16,
          10,
          (u, v) => {
            const a = tau * u,
              lat = Math.PI * (v - 0.5)
            const dz = sq(Math.sin(lat)),
              taper = sq(Math.cos(lat))
            const dx = w * sq(Math.cos(a)) * taper + 0.008 * Math.sin(v * 18)
            const dy = h * sq(Math.sin(a)) * taper
            return [s * (x + dx + angle * dy), y + dy, z + d * dz, 0.81 + 0.13 * Math.cos(v * 22) + 0.12 * dy]
          },
          tone,
        )
      }
      pad(3.13, 0.825, 0.1, 0.274, 0.48, 0.12)
      pad(2.99, 0.53, 0.305, 0.068, 0.47)
      for (const k of [-1, 1]) {
        const z0 = z + k * 0.42
        beam(s * 2.71, 0.49, z0, s * 3.22, 0.04, z0, 0.05, metal, 0.05, '', true)
        beam(s * 2.76, 0.04, z0, s * 3.23, 0.49, z0, 0.05, metal, 0.05, '', true)
        beam(s * 2.67, 0.54, z0, s * 3.19, 0.54, z0, 0.048, steel, 0.048, '', true)
        beam(s * 3.14, 1.08, z0, s * 2.95, 0.49, z0, 0.05, metal, 0.05, '', true)
        const az = z + k * 0.223
        const short = random() * 0.33
        for (let i = 0; i < 5; i++) {
          const pt = (t) => [
            s * (3.07 - 0.166 * t - Math.sin(t * Math.PI) * 0.052),
            1.09 - t * (0.49 - short),
            az + 0.075 * Math.sin(Math.PI * t) * k,
          ]
          beam(...pt(i / 5), ...pt((i + 1) / 5), 0.016, 0x2a2923, 0.075)
        }
        box(s * 2.9, 0.8 + short, az, 0.051, 0.097, 0.097, steel)
        box(s * 2.87, 0.8 + short, az, 0.011, 0.078, 0.073, dark)
        beam(s * 2.68, 0.64, az, s * 2.96, 0.68, az + 0.06, 0.036, dark, 0.084)
      }
      beam(s * 3.17, 1.09, z - 0.48, s * 3.17, 1.09, z + 0.48, 0.039, 0xb7ac9a, 0.039, '', true)
      if (j % 3 === 0) wall(s * 2.999, 0.93, z, 0.207, 0.1, -s * halfPi, 0xddcbb0, 'placard')
    }
    // Caisses arrimées derrière le filet de retenue.
    for (const z of [-5.99, 7.09]) {
      box(s * 3.08, 0.89, z, 0.83, 1.78, 1.636, 0x81795b, 0, 0, 0, 'fabric')
      for (let j = 0; j < 8; j++) {
        const y = j * 0.217 + 0.15
        box(s * 2.65, y, z, 0.04, 0.045, 1.69, dark)
        box(s * 2.65, 0.89, z + j * 0.22 - 0.77, 0.05, 1.82, 0.046, dark)
      }
      for (const k of [-1, 1]) box(s * 2.63, 0.89, z + k * 0.67, 0.05, 1.82, 0.09, yellow)
      label(s * 2.585, 1.35, z, 1.35, -s * halfPi, 6)
      wall(s * 2.598, 0.96, z + 0.11, 0.41, 0.205, -s * halfPi, 0xffe8c1, 'placard')
      for (const k of [-1, 1]) {
        box(s * 2.61, 1.49, z + k * 0.67, 0.043, 0.15, 0.135, metal)
        box(s * 2.58, 1.49, z + k * 0.67, 0.033, 0.081, 0.099, dark)
        for (let j = 0; j < 3; j++)
          box(s * 3.07, 0.32 + j * 0.57, z + k * 0.825, 0.79, 0.55, 0.037, 0x82805e, 0, 0, 0, 'panel')
      }
    }
    // Petits câbles lâches suspendus au plafond.
    for (let j = 0; j < 5; j++) {
      const z = -7 + 3 * j
      for (let i = 0; i < 8; i++) {
        const pt = (t) => [
          s * (1.72 - Math.sin(t * Math.PI) * 0.21),
          4.15 - Math.sin(t * Math.PI) * 0.49,
          z + t * 3,
        ]
        beam(...pt(i / 8), ...pt((i + 1) / 8), 0.042, dark)
      }
    }
    box(s * 2.84, 1.67, -7.96, 0.21, 3.35, 0.27, dark)
    wall(s * 2.84, 1.67, -7.81, 0.18, 3.34, 0, 0xffffff, 'caution', 1, 12)
    box(s * 2.54, 2.86, -7.9, 0.26, 0.24, 0.31, 0x79ffcc, 0, 0, 0, 'lit')
    pipe(s * 2.92, 1.42, -3.62, 0.28, 1.06, 0xa02114)
    box(s * 2.92, 2, -3.62, 0.25, 0.16, 0.3, dark)
    box(s * 0.8, 4.04, 0, 0.32, 0.13, 16, dark)
    for (let i = 0; i < 50; i++) {
      const z = 7.8 - i * 0.319
      box(s * 0.8, 3.911, z, 0.248, 0.021, 0.022, 0x645e51)
    }
    for (let j = 0; j < 5; j++) {
      box(s * 0.8, 3.96, -6.4 + j * 3.2, 0.14, 0.05, 1.81, j % 2 ? 0xffefe0 : red, 0, 0, 0, 'lit')
    }
  }
  box(0, 3.84, -7.96, 5.55, 0.75, 0.38, dark)
  label(0, 3.83, -7.74, 4.8, 0, 7)
  // Armatures de fixation du treuil et vérins hydrauliques de la rampe.
  for (const s of [-1, 1]) {
    for (const z of [-5.7, -2.3, 1.1, 4.5, 7.9]) {
      box(s * 1.52, 3.88, z, 0.29, 0.21, 0.23, dark)
      beam(s * 1.52, 3.86, z, s * 1.52, 3.61, z, 0.064, steel, 0.064, '', true)
      for (let j = 0; j < 7; j++) {
        const a = (t) => [s * 1.52, 3.56 + Math.cos(t) * 0.12, z + Math.sin(t) * 0.094]
        beam(...a((j * tau) / 7), ...a(((j + 1) * tau) / 7), 0.027, steel, 0.027, '', true)
      }
    }
    beam(s * 2.92, 2.8, -7.16, s * 2.95, 1.54, -7.49, 0.18, dark, 0.18, '', true)
    beam(s * 2.95, 1.54, -7.49, s * 2.93, 0.12, -7.87, 0.11, steel, 0.11, '', true)
    // Keep an occasional discarded kit underneath the seats.
    for (const z of [-1.23, s > 0 ? 4.3 : 2.33]) {
      fabric.surface(
        12,
        7,
        (u, v) => {
          const lat = Math.PI * (v - 0.5)
          return [
            s * (2.94 + 0.34 * Math.cos(u * tau) * Math.cos(lat)),
            0.18 + 0.235 * Math.sin(lat),
            z + 0.53 * Math.sin(u * tau) * Math.cos(lat),
          ]
        },
        0x747254,
      )
      for (const k of [-1, 1]) box(s * 2.95, 0.18, z + k * 0.16, 0.66, 0.42, 0.056, dark)
    }
  }
  b.flush()
  finishMetal(interior, maps)
  for (const surface of [ribs, hull, fabric, frame]) surface.flush()
  const wash = new T.PointLight(0xffcf9a, 19, 10, 1.6)
  wash.position.set(0, 2.42, -7.42)
  interior.add(wash)
}
