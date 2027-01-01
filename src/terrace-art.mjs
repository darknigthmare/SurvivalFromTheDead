import { edge } from './glide.mjs'
import { face } from './city-detail.mjs'
const ochre = 0xff9f37,
  steel = 0x55595a,
  paper = 0xf6e6c6

// Le marquage correspond à l'empreinte porteuse et aux deux brèches
// réellement praticables. Ne pas mettre de décor à hauteur des chevilles.
export function safetyDeck(b, { box: { x, z, w, d, h }, lines, id }) {
  const wx = w / 2 + edge,
    dz = d / 2 + edge
  b.box(x, h - 0.095, z, w + edge * 2, 0.19, d + edge * 2, steel)
  face(
    b,
    [
      [x - wx, h + 0.002, z + dz],
      [x + wx, h + 0.002, z + dz],
      [x + wx, h + 0.002, z - dz],
      [x - wx, h + 0.002, z - dz],
    ],
    'stone',
    0x999891,
  )
  for (let i = 1; i < wx; i++) b.box(x - wx + i * 2, h + 0.004, z, 0.014, 0.003, dz * 2, steel)
  for (let i = 1; i < dz; i++) b.box(x, h + 0.004, z - dz + i * 2, wx * 2, 0.003, 0.017, steel)
  for (let i = 0; i < 28; i++) {
    const a = (2 * Math.PI * i) / 28
    b.box(x + Math.sin(a) * 2.85, h + 0.01, z + Math.cos(a) * 2.85, 0.592, 0.009, 0.24, ochre, a)
  }
  for (const sign of [-1, 1]) {
    b.box(x, h + 0.014, z, 0.44, 0.008, 3.64, paper, (sign * Math.PI) / 4)
    for (let i = -1; i <= 1; i++) {
      const px = x + sign * (wx - 0.76)
      b.box(px, h + 0.012, z + dz - 0.75 + i * 0.146, 0.97, 0.023, 0.088, steel)
    }
  }
  for (const [dx, ds] of [
    [0, 1],
    [1, 0],
    [-1, 0],
    [0, -1],
  ]) {
    const bay = lines.some((l) => l.dx === dx && l.dz === ds)
    const span = dx ? dz : wx
    const center = dx ? wx : dz
    const yaw = Math.atan2(dx, ds)
    function at(u, y, v) {
      return [x + dx * (center + v) + ds * u, h + y, z + ds * (center + v) - dx * u]
    }
    const bar = (u, y, v, width, height, depth, tint, key = '') =>
      b.box(...at(u, y, v), width, height, depth, tint, yaw, 0, 0, key)
    const a = bay ? 1.31 : 0
    for (const s of [-1, 1]) {
      const c = (s * (span + a)) / 2
      bar(c, 0.066, -0.07, span - a, 0.126, 0.064, steel)
      bar(c, 0.011, -0.33, span - a, 0.009, 0.12, paper)
      for (const y of [0.51, 0.93]) bar(c, y, 0, span - a, 0.041, 0.042, steel)
      const n = Math.ceil((span - a) / 3)
      for (let j = 0; j < n; j++) {
        const u = s * (a + ((span - a) * j) / n)
        b.pipe(...at(u, 0.464, 0), 0.063, 0.931, steel)
      }
      if (!bay) continue
      bar(s * a, 0.76, 0, 0.164, 0.54, 0.156, ochre)
      bar(s * a, 1.05, 0, 0.129, 0.074, 0.127, 0xffc270, 'lit')
      for (const v of [-1.17, -2.04]) {
        b.beam(...at(0, 0.017, v), ...at(s * 0.75, 0.017, v - 0.53), 0.16, ochre, 0.16)
      }
      // Mouflage bâbord/tribord. Le milieu de la sortie reste libre.
      b.beam(...at(s * 1.33, 0.41, -0.04), ...at(s * 1.17, 1.32, 0.35), 0.086, steel)
      b.beam(...at(s * 1.17, 1.32, 0.35), ...at(s * 0.34, 1.23, 0.43), 0.071, steel)
      bar(s * 0.34, 1.23, 0.43, 0.134, 0.18, 0.135, ochre)
      b.pipe(...at(s * 0.34, (1.23 - h) / 2 + 0.11, 0.43), 0.044, h + 1.01, 0x916837)
      bar(s * 0.34, 0.36 - h, 0.43, 0.086, 0.28, 0.086, steel)
    }
    if (bay) {
      bar(0, 0.021, -0.21, 2.57, 0.031, 0.42, 0x282e2e)
      for (let i = -4; i <= 4; i++) bar(i * 0.27, 0.04, -0.21, 0.132, 0.009, 0.4, ochre)
    }
  }
  // Marque de lot à la peinture, reconnaissable depuis la voile.
  for (let i = 0; i < id; i++)
    b.box(x + (i - (id - 1) / 2) * 0.34, h + 0.015, z + 4.12, 0.18, 0.008, 0.81, paper)
}
