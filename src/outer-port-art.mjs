import { decal } from './city-detail.mjs'
const steel = 0x535f5d,
  tar = 0x363836,
  oxide = 0x975434
// EPAL 1. Three runners, nine blocks, three transverse boards, five slats.
export function pallet(b, { x, z, h }) {
  for (let i = 0; i < Math.round(h / 0.144); i++) {
    const y = i * 0.144
    const pine = [0xa5825f, 0x927453, 0xbf9668, 0x967964][i % 4]
    for (const s of [-1, 0, 1]) {
      b.box(x, y + 0.011, z + s * 0.346, 1.2, 0.022, s ? 0.108 : 0.145, pine, 0, 0, 0, 'rough')
      for (const k of [-1, 0, 1])
        b.box(x + k * 0.525, y + 0.061, z + s * 0.34, 0.145, 0.078, s ? 0.1 : 0.145, pine)
      b.box(x + s * 0.525, y + 0.111, z, 0.145, 0.022, 0.8, pine)
    }
    for (const s of [-2, -1, 0, 1, 2])
      b.box(x, y + 0.133, z + s * 0.164, 1.2, 0.022, Math.abs(s) === 1 ? 0.1 : 0.144, pine)
  }
}
export function switchBox(b, { x, z, style }) {
  b.box(x, 0.735, z, 1.04, 1.47, 0.48, steel, 0, 0, 0, 'steel')
  b.box(x, 1.526, z, 1.14, 0.064, 0.54, 0x5c6366)
  b.box(x, 0.92, z + 0.251, 0.967, 0.92, 0.034, 0xaaa799, 0, 0, 0, 'rough')
  decal(b, 'danger', x - 0.19, 1.074, z + 0.279, 0.314, 0.273, 0)
  decal(b, 'grille', x, 0.663, z + 0.276, 0.71, 0.21, 0)
  for (const s of [-1, 1]) {
    b.pipe(x + s * 0.4, 2.1, z, 0.05, 4.2, steel)
    b.pipe(x + s * 0.4, 4.22, z, 0.112, 0.17, 0xf5b062, 'lit')
  }
  for (let i = 0; i <= style; i++)
    b.box(x + 0.26 - i * 0.092, 1.23, z + 0.285, 0.046, 0.046, 0.021, 0xffdb82, 0, 0, 0, 'lit')
  b.box(x + 0.22, 1, z + 0.327, 0.089, 0.235, 0.088, tar)
  b.box(x + 0.22, 1.086, z + 0.377, 0.19, 0.054, 0.107, oxide)
}
export function outerBuilding(b, { kind, x, z, w, d, h, style }) {
  const home = kind === 'residence'
  const tint = (home ? [0xb3aea4, 0xc0ad97, 0xac957c, 0xa59278] : [0x848582, 0x677676, 0x736f68, 0x837765])[
    style
  ]
  b.box(x, h * 0.5, z, w, h, d, tint, 0, 0, 0, home ? 'facade' : 'rough')
  b.box(x, h + 0.112, z, w + 0.45, 0.24, d + 0.45, tar)
  b.box(x + 3, h + 0.69, z - 3, 3.8, 1.1, 2.8, steel, 0, 0, 0, 'steel')
  for (let i = 0; i < 4; i++) {
    const yaw = (i * Math.PI) / 2,
      dx = Math.sin(yaw),
      dz = Math.cos(yaw),
      width = i % 2 ? d : w
    const pos = (u, y, v = 0.01) => [
      x + dx * ((i % 2 ? w : d) * 0.5 + v) + dz * u,
      y,
      z + dz * ((i % 2 ? w : d) * 0.5 + v) - dx * u,
    ]
    b.box(...pos(0, 0.27), width, 0.54, 0.106, steel, yaw)
    const count = Math.floor(width / (home ? 3.68 : 4.7))
    for (let n = 0; n < count; n++) {
      const u = ((n + 0.5) / count - 0.5) * width
      if (home) {
        const floors = Math.floor(h / 3)
        for (let f = 0; f < floors; f++) {
          const y = 1.69 + f * 3.03
          decal(
            b,
            f === 0 && n === 0 ? 'shutter' : 'window',
            ...pos(u, y),
            1.42,
            1.92,
            yaw,
            (f + n + i) % 5 ? 0xc2bdb2 : 0x938a7e,
          )
          b.box(...pos(u, y - 0.976, 0.095), 1.62, 0.091, 0.229, 0xaaa292, yaw)
          if (f === 1 && (n + style) % 2 === 0) decal(b, 'iron', ...pos(u, y - 0.43, 0.22), 1.68, 0.94, yaw)
        }
      } else {
        const door = (n + i) % 3 !== 0
        decal(
          b,
          door ? 'shutter' : 'grille',
          ...pos(u, door ? 2.16 : 1.75),
          door ? 3.88 : 1.67,
          door ? 4.304 : 1.55,
          yaw,
          0x9e9991,
        )
        decal(b, 'window', ...pos(u, h - 1.42), 3.7, 1.2, yaw, 0x909791)
        b.box(...pos(u, 4.427, 0.16), 4.12, 0.166, 0.64, steel, yaw)
        b.box(...pos(u - 2.18, 2.05, 0.069), 0.152, 4.1, 0.147, oxide, yaw)
        if (!door) decal(b, 'poster', ...pos(u - 0.36, 0.72), 0.61, 0.85, yaw)
      }
    }
    b.pipe(...pos(width * 0.5 - 0.243, h * 0.5, 0.135), 0.137, h, steel)
    if (i === 2) decal(b, 'stains', ...pos(0.49, 1.07, 0.02), 5, 2.1, yaw)
  }
}

export function serviceRoad(b) {
  const ink = 0x323834
  for (const sign of [-1, 1])
    for (const axis of [0, 1]) {
      const at = (u, h, v = 0) => (axis ? [u, h, 155 + sign * (4.67 + v)] : [sign * (155 + 4.67 + v), h, u])
      for (let u = axis ? -181 : -69; u < 185; u += 27) {
        if (axis && sign < 0 && u < -140) continue
        const here = at(u, 0)
        if (!axis && [-37, 12, 52, 109, 142, 182].some((t) => Math.abs(u - t - 4) < 2)) continue
        b.pipe(...at(u, 3.88), 0.119, 7.76, ink)
        b.pipe(...at(u, 0.56), 0.242, 1.12, steel)
        b.beam(...at(u, 6.6), ...at(u, 7.6, -2.4), 0.072, steel)
        b.box(...at(u, 7.61, -2.4), axis ? 0.49 : 0.91, 0.14, axis ? 0.91 : 0.49, ink)
        b.box(...at(u, 7.53, -2.4), axis ? 0.4 : 0.86, 0.024, axis ? 0.86 : 0.4, 0xffdb9c, 0, 0, 0, 'lit')
        for (let i = 0; i < 3; i++) {
          const p = at(u + i * 0.39, 0.24, 0.21)
          decal(b, 'weeds', ...p, 0.77, 0.48, i * 0.61)
        }
        if (u < 156) b.beam(...at(u, 6.7), ...at(u + 27, 6.7), 0.018, ink)
        decal(b, 'tape', here[0], 1.22, here[2] + 0.086, 0.16, 0.29, 0)
      }
    }
}
