import { batch } from './world-batch.mjs'

const metal = 0x5b6264,
  rim = 0x373f43,
  dark = 0x151b20,
  yellow = 0xf5a122,
  red = 0xff2911
const halfPi = Math.PI / 2

export function cabin(group, textures) {
  const b = batch(group, textures)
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
    box(s * 1.6, 0.01, 0, 0.048, 0.01, 16, yellow)
    for (let i = 0; i < 32; i++) {
      const z = 8 - i * 0.5
      box(x, 0.012, z, 0.21, 0.019, 0.36, metal)
      box(x, 0.023, z, 0.17, 0.01, 0.054, dark)
      if (i % 2 === 0) box(s * 2.52, 0.012, z, 0.12, 0.02, 0.5, 0xff3610, 0, 0, 0, 'lit')
    }
    for (let i = 0; i < 8; i++) {
      const z = 6.9 - i * 1.55
      box(s * 0.32, 0.017, z, 0.76, 0.01, 0.12, i < 5 ? 0xd4c89e : yellow, -s * 0.55)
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
  for (let i = 0; i < 24; i++) box(0, 0.01, 8 - i * 0.66, 7, 0.011, 0.021, dark)
  // Coque et nervures de structure.
  box(0, 4.52, 0.08, 4.42, 0.3, 16.45, metal)
  box(0, 2.2, 8.44, 7.2, 4.5, 0.25, rim)
  for (let i = 0; i < 2; i++) {
    box(i * 1.66 - 0.83, 1.66, 8.28, 1.62, 3.32, 0.2, metal)
    box(i * 1.66 - 0.83, 2, 8.15, 1.2, 0.85, 0.1, dark)
  }
  label(0, 3.61, 8.21, 4.7, Math.PI, 3)
  for (const s of [-1, 1]) {
    box(3.55 * s, 1.42, 0.1, 0.2, 2.87, 16.6, rim)
    box(2.83 * s, 3.54, 0.1, 2.04, 0.24, 16.6, metal, 0, 0, -s * 0.86)
    for (let j = 0; j < 13; j++) {
      const z = -8 + j * 1.34
      box(s * 3.35, 1.35, z, 0.29, 2.77, 0.16, metal)
      beam(s * 3.35, 2.65, z, s * 2.01, 4.2, z, 0.2, rim, 0.14)
      box(s * 2.95, 2.94, z, 0.25, 0.19, 0.28, dark)
      if (s > 0) box(0, 4.18, z, 4.12, 0.21, 0.16, rim)
      if (j % 2 === 1) {
        box(s * 3.39, 2.09, z - 0.67, 0.18, 0.81, 0.76, dark)
        box(s * 3.27, 2.09, z - 0.67, 0.09, 0.63, 0.54, 0xffb98a, 0, 0, 0, 'lit')
        box(s * 2.98, 2.75, z - 0.67, 0.31, 0.26, 0.7, dark)
        box(s * 2.91, 2.71, z - 0.67, 0.29, 0.13, 0.61, red, 0, 0, 0, 'lit')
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
      // Sièges, sangles et accoudoirs.
      box(s * 3.15, 1.11, z, 0.13, 1.24, 1.03, 0x712921, 0, 0, -s * 0.12)
      box(s * 3.04, 0.53, z, 0.72, 0.15, 1.03, 0x873a2b)
      box(s * 3.08, 0.24, z, 0.54, 0.42, 0.83, dark)
      for (const k of [-1, 1]) {
        box(s * 3.03, 1.12, z + k * 0.27, 0.06, 1.14, 0.085, dark, 0, 0, -s * 0.12)
        box(s * 2.97, 0.94, z + k * 0.27, 0.056, 0.16, 0.12, metal)
        box(s * 3.04, 0.73, z + k * 0.51, 0.69, 0.08, 0.08, metal)
      }
    }
    // Caisses arrimées derrière le filet de retenue.
    for (const z of [-5.62, 6.99]) {
      box(s * 3.08, 1.04, z, 0.83, 2.08, 2.22, 0x918263, 0, 0, 0, 'rough')
      for (let j = 0; j < 8; j++) {
        const y = j * 0.27 + 0.15
        box(s * 2.65, y, z, 0.04, 0.045, 2.28, dark)
        box(s * 2.65, 1.04, z + j * 0.3 - 1.05, 0.05, 2.12, 0.046, dark)
      }
      for (const k of [-1, 1]) box(s * 2.63, 1.04, z + k * 0.76, 0.05, 2.13, 0.09, yellow)
      label(s * 2.585, 1.35, z, 1.35, -s * halfPi, 6)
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
    for (let j = 0; j < 5; j++) {
      box(s * 0.8, 3.96, -6.4 + j * 3.2, 0.2, 0.05, 1.81, j % 2 ? 0xffefe0 : red, 0, 0, 0, 'lit')
    }
  }
  box(0, 3.84, -7.96, 5.55, 0.75, 0.38, dark)
  label(0, 3.83, -7.74, 4.8, 0, 7)
  b.flush()
}
