import { decal } from './city-detail.mjs'

const coal = 0x202929
const iron = 0x505c5d
const primer = 0x973e27
const white = 0xe3dbc5
const mustard = 0xcf974c
const inkDeck = 0x313736

// Longueur, demi-largeur au maître-bau, retrait et demi-largeur à la
// flottaison, élévation de la lisse. L'étrave se resserre vers la proue.
const frames = [
  [-28, 5.65, 1.55, 4.7, 4.86],
  [-26, 6.85, 0.86, 5.7, 4.81],
  [-21, 7.64, 0.18, 7.02, 4.66],
  [-14, 7.86, 0, 7.45, 4.45],
  [10, 7.86, 0, 7.45, 4.45],
  [17, 7.59, -0.2, 6.82, 4.75],
  [21, 6.87, -0.56, 5.3, 5.05],
  [25, 5.36, -1.02, 3.54, 5.58],
  [28, 3.42, -1.63, 1.76, 6.23],
  [30, 1.48, -1.94, 0.76, 6.65],
  [31, 0.03, -2.13, 0.025, 6.88],
]

export function freighter(b, x, z, angle, style) {
  const dx = Math.cos(angle),
    dz = Math.sin(angle)
  const p = (u, v, w) => [x + dx * u + dz * w, v, z - dz * u + dx * w]
  const block = (u, v, w, a, c, d, t, key = '') => b.box(...p(u, v, w), a, c, d, t, angle, 0, 0, key)
  const stack = (u, v, w, d, h, t, key = '') => b.pipe(...p(u, v, w), d, h, t, key)
  const line = (from, to, width, tint = iron) => b.beam(...p(...from), ...p(...to), width, tint)
  const hull = [0x334857, 0x71423a, 0x3f5851][style]
  const markings = [0xd9c38b, 0xcdab70, 0xb7d2c8][style]

  // Carène, antifouling, virure de défense, coque et pont. L'eau est à -2 m.
  const tiers = [
    [0, primer],
    [0.255, primer],
    [0.286, markings],
    [0.32, hull],
    [0.92, coal],
    [0.955, hull],
    [1, iron],
  ]
  function skin(frame, s, t) {
    const [u, width, recess, lower, h] = frame
    return p(u + recess * (1 - t), -3.61 + t * (h + 3.61), s * (lower + (width - lower) * t))
  }
  for (let i = 1; i < frames.length; i++) {
    const aft = frames[i - 1],
      bow = frames[i]
    for (const s of [-1, 1]) {
      const [a, e] = s === 1 ? [aft, bow] : [bow, aft]
      for (let j = 1; j < tiers.length; j++) {
        const [low, paint] = tiers[j - 1],
          [top] = tiers[j]
        b.quad(
          [skin(a, s, low), skin(e, s, low), skin(e, s, top), skin(a, s, top)],
          paint,
          'rough',
          Math.max(1, (bow[0] - aft[0]) / 5),
          top - low,
        )
      }
      // Garde-corps à l'aplomb du pavois.
      const rail = (f, offset) => [f[0], f[4] + offset, s * f[1]]
      line(rail(aft, 0.78), rail(bow, 0.78), 0.061, white)
      line(rail(aft, 0.37), rail(bow, 0.37), 0.038, iron)
      const n = Math.max(1, Math.ceil((bow[0] - aft[0]) / 2.3))
      for (let k = 0; k < n; k++) {
        const f = aft.map((v, j) => v + ((bow[j] - v) * k) / n)
        line(rail(f, 0), rail(f, 0.81), 0.054, white)
      }
    }
    b.quad([skin(aft, 1, 1), skin(bow, 1, 1), skin(bow, -1, 1), skin(aft, -1, 1)], 0x807d70, 'rough', 2, 3)
  }
  for (const s of [-1, 1]) {
    const f = s === -1 ? frames[0] : frames.at(-1)
    for (let i = 1; i < tiers.length; i++) {
      const [a, tint] = tiers[i - 1],
        [v] = tiers[i]
      b.quad([skin(f, s, a), skin(f, -s, a), skin(f, -s, v), skin(f, s, v)], tint, 'rough')
    }
    for (let i = 0; i < 6; i++) block(-11.5 + i * 4, 0.84, s * 7.724, 0.57, 0.45, 0.12, coal)
    for (let i = 0; i < 9; i++)
      block(
        8.42,
        -0.96 + i * 0.194,
        s * (7.58 + i * 0.009),
        i % 3 === 0 ? 0.37 : 0.17,
        0.065,
        0.037,
        markings,
      )
    b.label(...p(-1.6, 2.4, s * 7.81), 8.4, angle + (s < 0 ? Math.PI : 0), style === 2 ? 4 : 0)
    // Écubier et ancre.
    const anchor = (u, v) => [u, v, s * (6.82 - (u - 20) * 0.4)]
    line(anchor(21.54, 3.59), anchor(22.8, 2.16), 0.22, coal)
    line(anchor(22.31, 1.84), anchor(23.37, 2.59), 0.19, coal)
    line(anchor(23.37, 2.59), anchor(23.06, 2.68), 0.2, coal)
    block(21.58, 3.64, s * 6.35, 0.93, 0.49, 0.33, coal)
  }

  // Passerelle en encorbellement, coursives et rangées de hublots.
  block(-18.9, 8.48, 0, 8.26, 7.83, 11.86, white, 'rough')
  for (let i = 0; i < 3; i++) {
    const y = 5.1 + i * 2.52
    block(-18.9, y, 0, 8.9, 0.2, 13.43, white)
    for (const s of [-1, 1]) {
      block(-18.9, y + 0.86, s * 6.56, 8.75, 0.063, 0.078, white)
      block(-18.9, y + 0.46, s * 6.56, 8.75, 0.047, 0.058, iron)
      for (let j = 0; j < 5; j++) {
        block(-22.44 + j * 1.77, y + 0.48, s * 6.56, 0.058, 0.9, 0.061, iron)
        block(-22.18 + j * 1.58, y + 1.48, s * 5.96, 0.81, 0.88, 0.084, j === 4 && i === 1 ? 0xffcb76 : coal)
      }
    }
    block(-14.76, y + 1.4, 0, 0.165, 0.79, 9.94, coal)
  }
  block(-18.38, 12.13, 0, 8.59, 0.48, 15.95, white)
  block(-18.38, 13.15, 0, 7.63, 1.86, 14.18, coal)
  block(-18.38, 14.21, 0, 8.49, 0.34, 15.07, white)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 7; j++)
      line([-21.89 + j * 1.15, 12.41, s * 6.99], [-21.89 + j * 1.15, 14.05, s * 7.48], 0.108, white)
    for (let j = 0; j < 11; j++)
      line(
        [-18.38 + 3.82 * s, 12.34, -6.79 + j * 1.36],
        [-18.38 + 4.08 * s, 14.1, -6.79 + j * 1.36],
        0.125,
        white,
      )
    stack(-17, 14.89, s * 6.2, 0.51, 1.23, iron)
    stack(-17, 15.65, s * 6.2, 0.4, 0.36, s === 1 ? 0xff4326 : 0x34e6ba, 'lit')
    // Canots orange dans leurs bossoirs.
    block(-24.63, 6.4, s * 5.71, 4.03, 0.86, 1.17, 0xe05b2d)
    block(-24.61, 6.94, s * 5.71, 2.66, 0.47, 1.09, 0xb64417)
    for (const u of [-25.94, -23.53]) {
      line([u, 5.07, s * 4.99], [u, 8.63, s * 5.21], 0.12, white)
      line([u, 8.63, s * 5.21], [u, 8.15, s * 6.33], 0.14, white)
      line([u, 8.15, s * 6.33], [u, 6.33, s * 6.29], 0.047, coal)
    }
  }

  // Cheminée, mât de veille et antennes radar.
  stack(-23.76, 11.83, 0, 3.46, 12.9, primer, 'rough')
  stack(-23.76, 16.18, 0, 3.58, 0.65, white)
  stack(-23.76, 18.22, 0, 3.56, 1.43, coal)
  for (const s of [-1, 1]) stack(-23.76, 19.04, s * 0.85, 0.97, 1.43, coal)
  stack(-17.4, 18.61, 0, 0.25, 8.53, white)
  stack(-17.4, 22.94, 0, 0.3, 0.28, 0xff3c1b, 'lit')
  for (const y of [16.5, 19.1, 21.54]) block(-17.4, y, 0, 0.18, 0.16, 22.76 - y, white)
  for (const s of [-1, 1]) {
    line([-17.4, 21.54, 0], [-17.41, 14.35, s * 4.1], 0.047, coal)
    line([-17.4, 18.33, 0], [-17.4, 14.32, s * 1.26], 0.15, white)
    stack(-20, 15.4, s * 3, 0.18, 2.1, white)
    block(-20, 16.47, s * 3, 2.2, 0.37, 0.31, white)
  }

  // Pont de charge. Quatre travées, hauteurs et teintes alternées.
  const colors = [0xb15b3c, 0x4c7284, 0x767b64, 0x914233, 0x54686e, 0xb98853, 0xa6a7a1]
  block(1.71, 4.86, 0, 32.36, 0.51, 13.49, inkDeck)
  for (let i = 0; i < 5; i++) {
    const u = -10.89 + 6.32 * i
    for (let j = 0; j < 5; j++) {
      const n = 1 + (((i * 3 + j * j + style * 2) % 7) % 3)
      const w = (j - 2) * 2.51
      for (let k = 0; k < n; k++) {
        const tint = colors[(style + i * 5 + k * 3 + j) % colors.length]
        const y = 6.36 + k * 2.56
        block(u, y, w, 6.03, 2.52, 2.42, tint, 'steel')
        if (j !== 0 && j !== 4) continue
        const s = j === 0 ? -1 : 1
        const front = w + s * 1.23
        block(u, y + 1.18, front, 6.04, 0.126, 0.09, tint)
        block(u + 2.92, y, front, 0.139, 2.46, 0.092, tint)
        decal(
          b,
          'seal',
          ...p(u - 2.37, y + 0.52, front + s * 0.027),
          0.54,
          0.87,
          angle + (s < 0 ? Math.PI : 0),
        )
      }
    }
  }

  // Grue de pont et filins. Le treuil, la flèche et le crochet ont chacun leur point d'appui.
  stack(19.2, 10.64, 0, 0.92, 11.62, mustard, 'rough')
  stack(19.2, 16.4, 0, 1.28, 0.51, iron)
  block(19.2, 12.31, 0, 2.16, 1.11, 2.14, mustard)
  block(19.25, 13.29, 0, 1.96, 0.89, 2.13, coal)
  block(19.25, 13.82, 0, 2.21, 0.17, 2.31, mustard)
  line([19, 12, 0], [6.02, 16.93, 0], 0.49, mustard)
  line([19.2, 16.6, 0], [6.02, 16.93, 0], 0.082, coal)
  line([6.02, 16.93, 0], [6.02, 13.83, 0], 0.067, coal)
  block(6.02, 13.73, 0, 0.37, 0.52, 0.33, coal)
  stack(27.5, 9.59, 0, 0.155, 6.88, white)
  for (const sign of [-1, 1]) line([27.5, 12.83, 0], [24.8, 5.71, sign * 4.12], 0.052, iron)
  line([-17.4, 22.77, 0], [3, 18.74, 0], 0.049, coal)
  line([3, 18.74, 0], [19.2, 16.51, 0], 0.049, coal)
}
