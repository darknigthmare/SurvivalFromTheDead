import * as T from 'three'
import { batch } from './world-batch.mjs'
import { groundArt } from './world-art.mjs'
import { obstacles, exits } from './world-layout.mjs'

const ink = 0x172129,
  concrete = 0xada593,
  metal = 0x566367,
  gold = 0xe6a13d
const halfPi = Math.PI / 2

function building(b, { x, z, w, d, h, style }, random) {
  const { box, wall, label, pipe } = b
  const plaster = [0xe8c2a3, 0xecc88b, 0xefdfca, 0xd18d74][style]
  const awning = [0xad3224, 0x366260, 0x25445c, 0xa27b37][style]
  box(x, h / 2, z, w, h, d, plaster)
  box(x, 0.34, z, w + 0.14, 0.68, d + 0.14, concrete)
  box(x, h + 0.16, z, w + 0.74, 0.33, d + 0.74, 0x9d543a)
  box(x, h + 0.35, z, w - 0.5, 0.2, d - 0.5, 0xa26047, 0, 0, 0, 'rough')
  for (let f = 0; f < 4; f++) {
    const yaw = halfPi * f,
      dx = Math.sin(yaw),
      dz = Math.cos(yaw)
    const width = f % 2 ? d : w
    const px = x + (dx * (f % 2 ? w : d)) / 2,
      pz = z + (dz * (f % 2 ? w : d)) / 2
    const repeats = Math.round(width / 3)
    wall(
      px + dx * 0.02,
      (h + 3) / 2,
      pz + dz * 0.02,
      width,
      h - 3,
      yaw,
      plaster,
      'facade',
      repeats / 2,
      (h - 3) / 6,
    )
    box(px + dx * 0.08, 3.2, pz + dz * 0.08, width + 0.25, 0.22, 0.35, 0xded1b7, yaw)
    // Arcades, vitrines et devantures abandonnées.
    for (let i = 0; i < repeats; i++) {
      const along = ((i + 0.5) / repeats - 0.5) * width
      const xx = px + along * dz,
        zz = pz - along * dx
      const open = random() > 0.36
      box(xx + dx * 0.03, 1.3, zz + dz * 0.03, 2.48, 2.6, 0.12, 0x685746, yaw)
      wall(
        xx + dx * 0.1,
        1.22,
        zz + dz * 0.1,
        2.22,
        2.42,
        yaw,
        open ? 0x22343a : 0x887e6b,
        open ? 'rough' : 'steel',
      )
      if (open) {
        box(xx + dx * 0.12, 1.2, zz + dz * 0.12, 0.07, 2.4, 0.05, metal, yaw)
        box(xx + dx * 0.12, 1.9, zz + dz * 0.12, 2.2, 0.06, 0.05, metal, yaw)
        if (random() > 0.65) {
          box(xx + dx * 0.15, 1.05, zz + dz * 0.15, 2.42, 0.25, 0.06, 0x886141, yaw, 0, 0.24)
          box(xx + dx * 0.16, 1.42, zz + dz * 0.16, 2.42, 0.22, 0.06, 0x8e6947, yaw, 0, -0.2)
        }
      }
    }
    if (f === 0 || f === 1) {
      box(px + dx * 0.44, 2.8, pz + dz * 0.44, width * 0.58, 0.16, 1.08, awning, yaw, 0.24)
      box(px + dx * 0.94, 2.56, pz + dz * 0.94, width * 0.58, 0.25, 0.08, awning, yaw)
      label(px + dx * 0.85, 3.55, pz + dz * 0.85, 5.6, yaw, style === 3 ? 5 : style)
    }
    for (let y = 5; y < h; y += 6) {
      const offset = (random() > 0.5 ? -1 : 1) * width * 0.21
      const bx = px + dz * offset,
        bz = pz - dx * offset
      const len = width * 0.43
      box(bx + dx * 0.35, y - 1.6, bz + dz * 0.35, len, 0.16, 0.9, concrete, yaw)
      for (let j = 0; j < 2; j++)
        box(bx + dx * 0.76, y - 1.3 + j * 0.52, bz + dz * 0.76, len, 0.07, 0.07, ink, yaw)
      for (let j = -3; j <= 3; j++)
        box(
          bx + dx * 0.76 + (dz * j * len) / 6,
          y - 1.16,
          bz + dz * 0.76 - (dx * j * len) / 6,
          0.05,
          0.95,
          0.05,
          ink,
        )
    }
    pipe(
      px + dz * (width / 2 - 0.28) + dx * 0.06,
      h / 2,
      pz - dx * (width / 2 - 0.28) + dz * 0.06,
      0.15,
      h,
      metal,
    )
  }
  for (let j = 0; j < 3; j++) {
    const xx = x + w * (random() - 0.5) * 0.8,
      zz = z + d * (random() - 0.5) * 0.8
    box(xx, h + 1, zz, 1.3, 1.65, 1.3, 0xba9e81)
    box(xx, h + 1.85, zz, 1.58, 0.22, 1.58, 0xb85d45)
  }
  pipe(x, h + 2, z, 0.06, 4, metal)
  for (let j = 0; j < 3; j++) box(x, h + 3 + j * 0.4, z, 1.6 - j * 0.26, 0.04, 0.05, ink)
}

function hangar({ box, wall, label, pipe }, { x, z, w, d, h, style }) {
  const color = [0x6a8993, 0x798075, 0x92867e][style % 3]
  box(x, h / 2, z, w, h, d, color)
  box(x, 1, z, w + 0.18, 2, d + 0.18, concrete)
  for (let f = 0; f < 4; f++) {
    const yaw = f * halfPi,
      dx = Math.sin(yaw),
      dz = Math.cos(yaw)
    const width = f % 2 ? d : w
    const px = x + (dx * (f % 2 ? w : d)) / 2,
      pz = z + (dz * (f % 2 ? w : d)) / 2
    wall(px + dx * 0.015, h / 2 + 1, pz + dz * 0.015, width, h - 2, yaw, color, 'steel', width / 6, 1)
    wall(px + dx * 0.025, h - 1.4, pz + dz * 0.025, width, 1.4, yaw, ink)
    for (let i = 0; i <= 6; i++) {
      const t = (i / 6 - 0.5) * width
      box(px + dz * t + dx * 0.14, h / 2, pz - dx * t + dz * 0.14, 0.25, h, 0.25, metal)
      if (i < 6)
        box(
          px + dz * (t + width / 12) + dx * 0.08,
          h - 1.4,
          pz - dx * (t + width / 12) + dz * 0.08,
          0.06,
          1.45,
          0.06,
          concrete,
        )
    }
    if (f === 0 || f === 3) {
      box(px + dx * 0.21, 2.3, pz + dz * 0.21, 7.3, 4.6, 0.23, ink, yaw)
      wall(px + dx * 0.34, 2.15, pz + dz * 0.34, 6.65, 4.3, yaw, 0x888983, 'steel', 2)
      wall(px + dx * 0.35, 0.43, pz + dz * 0.35, 6.65, 0.45, yaw, 0xffffff, 'caution', 7)
      label(px + dx * 0.36, 4.94, pz + dz * 0.36, 5.8, yaw, style === 1 ? 4 : 1)
      box(px + dx * 0.72, 5.52, pz + dz * 0.72, 7.8, 0.14, 1.6, 0x5b483c, yaw)
    }
  }
  box(x, h + 0.15, z, w + 0.65, 0.32, d + 0.65, metal)
  for (const s of [-1, 1]) {
    const xx = x + s * w * 0.25
    box(xx, h + 0.84, z, w * 0.54, 0.2, d + 0.65, 0x758087, 0, 0, -s * 0.13, 'steel')
    pipe(xx, h + 1.4, z, 0.84, 2, concrete)
    pipe(xx, h + 2.42, z, 1.1, 0.19, metal)
  }
}

function cargo({ box, wall, label }, { x, z, w, d, h, style }) {
  const colors = [0xb7492b, 0x396274, 0xb48c48, 0x42655b]
  for (let y = 0; y < h; y += 2.6) {
    const tint = colors[(style + (y > 0 ? 1 : 0)) % 4]
    box(x, y + 1.3, z, w, 2.58, d, tint)
    for (let i = 0; i < 4; i++) {
      const yaw = i * halfPi,
        dx = Math.sin(yaw),
        dz = Math.cos(yaw)
      const width = i % 2 ? d : w
      const px = x + dx * ((i % 2 ? w : d) / 2 + 0.02),
        pz = z + dz * ((i % 2 ? w : d) / 2 + 0.02)
      wall(px, y + 1.3, pz, width, 2.5, yaw, tint, 'steel', width / 5.2)
      for (const s of [-1, 1]) {
        box(px, y + 1.3 + s * 1.21, pz, width + 0.08, 0.14, 0.12, tint, yaw)
        const offset = width > 3 ? width / 2 - 0.07 : 0.62
        box(
          px + dz * offset + dx * 0.055,
          y + 1.3,
          pz - dx * offset + dz * 0.055,
          0.12,
          2.5,
          0.1,
          width > 3 ? tint : concrete,
          yaw,
        )
      }
      if (width > 3) label(px + dx * 0.025, y + 1.3, pz + dz * 0.025, 3.7, yaw, style === 3 ? 6 : 0)
      else {
        box(px + dx * 0.05, y + 1.3, pz + dz * 0.05, 0.06, 2.5, 0.08, ink, yaw)
        wall(px + dx * 0.09, y + 0.6, pz + dz * 0.09, 1.08, 0.18, yaw, 0xffffff, 'caution', 3)
      }
    }
  }
}

function car({ box, beam, quad }, { x, z, w, d, style }) {
  const yaw = w > d ? halfPi : 0,
    dx = Math.sin(yaw),
    dz = Math.cos(yaw)
  const point = (u, y, v) => [x + dz * u + dx * v, y, z + dz * v - dx * u]
  const panel = (u, y, v, a, b, c, color, key = '') => box(...point(u, y, v), a, b, c, color, yaw, 0, 0, key)
  const tint = [0xa05739, 0xd4d0b4, 0x41586b][style]
  panel(0, 0.55, 0, 1.96, 0.68, 4.48, tint, 'rough')
  panel(0, 0.37, 0, 2, 0.19, 4.52, ink)
  panel(0, 0.86, 0, 2, 0.1, 4.49, tint)
  panel(0, 1.16, 0.13, 1.78, 0.6, 2.5, ink)
  panel(0, 1.48, 0.13, 1.84, 0.12, 2.54, tint)
  for (const end of [-1, 1]) {
    const edge = 0.13 + end * 1.22,
      base = edge + end * 0.47
    quad(
      [
        point(-0.9 * end, 0.9, base),
        point(0.9 * end, 0.9, base),
        point(0.88 * end, 1.43, edge),
        point(-0.88 * end, 1.43, edge),
      ],
      0x233440,
    )
    panel(0, 0.6, 2.25 * end, 0.88, 0.26, 0.04, ink)
    panel(0, 0.52, 2.28 * end, 0.54, 0.11, 0.025, 0xe2dfd5)
    for (const s of [-1, 1]) {
      beam(...point(0.9 * s, 0.88, base), ...point(0.89 * s, 1.46, edge), 0.083, tint)
      panel(s * 0.9, 1.16, 0.18, 0.065, 0.6, 0.1, tint)
      panel(s * 0.68, 0.73, 2.24 * end, 0.4, 0.18, 0.06, end === 1 ? 0x801c18 : 0xaca78c)
      panel(s * 0.99, 0.69, 0.32 + end * 0.56, 0.05, 0.05, 0.21, ink)
      beam(
        ...point(s * 0.79, 0.35, end * 1.46),
        ...point(s * 1.03, 0.35, end * 1.46),
        0.75,
        0x121619,
        0.75,
        '',
        true,
      )
      beam(
        ...point(s * 1.03, 0.35, end * 1.46),
        ...point(s * 1.05, 0.35, end * 1.46),
        0.42,
        metal,
        0.42,
        '',
        true,
      )
    }
  }
}

function palm({ pipe, quad }, { x, z, h }, random) {
  pipe(x, h / 2, z, 0.55, h, 0x80644b)
  for (let j = 0; j < 10; j++) pipe(x, h - 0.16 * j, z, 0.7, 0.08, 0x3e382a)
  for (let j = 0; j < 21; j++) {
    const angle = j * 2.4,
      dx = Math.sin(angle),
      dz = Math.cos(angle)
    const length = 2.2 + random() * 1.7,
      rise = random() * 2.2 + 0.22,
      drop = random() * 2.6 + 1
    const point = (t, s) => [
      x + dx * t * length + dz * s,
      h + rise * t * 2 - drop * t * t * 1.7,
      z + dz * t * length - dx * s,
    ]
    const tint = [0x414824, 0x637039, 0x354429, 0x4c6030][j % 4]
    for (let k = 0; k < 6; k++) {
      const a = k / 6,
        b = a + 1 / 6,
        r = 0.06 + Math.sin(a * Math.PI) * 0.34
      const corners = [point(a, -r), point(b, -r * 0.55), point(b + 0.045, r * 0.5), point(a, r)]
      quad(corners, tint)
      quad(corners.reverse(), tint)
    }
  }
}

function cover({ box, wall }, { x, z, w, d, h, kind }) {
  if (kind === 'crate') {
    box(x, h / 2, z, w, h, d, 0xa98158, 0, 0, 0, 'rough')
    for (const s of [-1, 1]) {
      box(x + s * w * 0.32, h / 2, z, 0.095, h + 0.025, d + 0.035, 0x393832)
      box(x, h / 2, z + s * d * 0.32, w + 0.04, h + 0.025, 0.095, 0x393832)
      box(x, h / 2 + s * (h / 2 - 0.1), z, w + 0.08, 0.19, d + 0.08, 0x906b41)
    }
  } else {
    const yaw = w < d ? halfPi : 0
    box(x, 0.17, z, 3.5, 0.34, 0.75, concrete, yaw)
    box(x, 0.64, z, 3.5, 0.72, 0.44, concrete, yaw, 0, 0, 'rough')
    for (const s of [-1, 1])
      wall(
        x + s * 0.23 * Math.sin(yaw),
        0.76,
        z + s * 0.23 * Math.cos(yaw),
        3.42,
        0.32,
        yaw + (s < 0 ? Math.PI : 0),
        0xffffff,
        'caution',
        6,
      )
  }
}

// Portiques et grues à flèche haubanée, sur les quais hors périmètre.
function crane({ box, beam, pipe }, x, z, h, angle) {
  const dx = Math.cos(angle),
    dz = Math.sin(angle)
  const p = (u, v, t = 0) => [x + dx * u - dz * t, v, z + dz * u + dx * t]
  const orange = 0xc16b33
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      beam(x + s * 4, 0, z + k * 4, x + s * 1.3, 9, z + k * 1.3, 0.86, orange)
      box(x + s * 1.3, h / 2 + 4, z + k * 1.3, 0.34, h - 8, 0.34, orange)
    }
    for (let i = 8; i < h - 2; i += 3) {
      beam(x + s * 1.3, i, z - 1.3, x + s * 1.3, i + 3, z + 1.3, 0.22, orange)
      beam(x - 1.3, i, z + s * 1.3, x + 1.3, i + 3, z + s * 1.3, 0.22, orange)
    }
    beam(...p(0, h, s), ...p(0, h + 7), 0.26, orange)
    beam(...p(-9, h, s), ...p(28, h, s), 0.43, orange)
    beam(...p(-9, h, s), ...p(0, h + 7), 0.12, metal)
    beam(...p(0, h + 7), ...p(26, h, s), 0.12, metal)
    beam(...p(19, h, s), ...p(19, h * 0.51, s), 0.07, ink)
  }
  beam(...p(-9, h + 1.65), ...p(28, h + 1.65), 0.34, orange)
  for (let i = -9; i < 27; i += 2) {
    beam(...p(i, h, -1), ...p(i + 2, h + 1.65), 0.18, orange)
    beam(...p(i, h, 1), ...p(i + 2, h + 1.65), 0.18, orange)
  }
  box(...p(19, h * 0.51), 2, 1.2, 3, ink)
  box(...p(-8, h), 4, 3.8, 4, 0x53504a)
  box(...p(3, h - 1.45), 3, 2.4, 2.8, 0x98472a)
  box(...p(3, h - 1.1), 3.1, 1.2, 2.9, 0x233d47)
  pipe(x, h + 7, z, 0.35, 0.42, 0xff3613, 'lit')
}

function outskirts(b, random) {
  const { box, beam, pipe } = b
  // Au-delà du quai, silhouettes de ferries, remparts et collines urbanisées.
  for (const [x, z, h, angle] of [
    [-25, -88, 27, 0.25],
    [35, -90, 35, -0.3],
    [88, -15, 25, 2.13],
    [90, 53, 33, -2.36],
  ]) {
    crane(b, x, z, h, angle)
  }
  for (const [x, z] of [
    [0, -119],
    [-86, -103],
    [126, -21],
  ]) {
    box(x, 2, z, 55, 7, 17, 0x313d49)
    box(x - 11, 6, z, 13, 13, 16, 0xc0ad8e)
    for (let i = 0; i < 4; i++) box(x - 11, 7 + i * 1.5, z, 13.2, 0.69, 16.3, ink)
    pipe(x - 11, 15, z, 2.6, 6, 0xa5422a)
    for (let i = 0; i < 12; i++)
      box(
        x + (i % 6) * 4 + 0.4,
        7 + Math.floor(i / 6) * 3,
        z,
        3.9,
        2.8,
        10,
        [0x854431, 0x555f5d, 0x494f63, 0x897152][i % 4],
      )
  }
  for (const s of [-1, 1]) {
    const p = s === 1 ? 145 : 89
    const width = s === 1 ? 130 : 18
    box(-p * s, -2, 0, width, 4, 162, concrete)
    box(0, -2, p * s, 420, 4, width, concrete)
  }
  for (let n = 0; n < 204; n++) {
    const r = 98 + random() * 84,
      u = random() * 278 - 105
    const x = n % 2 ? -r : -u,
      z = n % 2 ? u : r
    const h = (r - 90) * 0.22 + random() ** 3 * 25 + 8
    box(
      x,
      h / 2,
      z,
      10 + random() * 10,
      h,
      10 + random() * 10,
      [0xd3c4b5, 0xe9cc9d, 0xb0becb][n % 3],
      0,
      0,
      0,
      'skyline',
    )
    if (n % 3 === 0) box(x, h + 1.25, z, 7, 2.5, 7, metal)
  }
  // Limite physique du port. Une rambarde métallique côté mer.
  for (const sign of [-1, 1]) {
    box(sign * 81, 0.34, 0, 1.5, 0.9, 162, concrete)
    box(0, 0.34, sign * 81, 162, 0.9, 1.5, concrete)
    if (sign === -1) {
      for (let j = 0; j < 2; j++) {
        box(-82, 2 + j * 3, 0, 2, 3, 166, 0x7f7c74)
        box(0, 2 + j * 3, 82, 166, 3, 2, 0x7f7c74)
      }
    }
    for (let i = -80; i <= 80; i += 5) {
      box(i, 1, 81 * sign, 0.14, 1.6, 0.18, ink)
      box(81 * sign, 1, i, 0.18, 1.6, 0.14, ink)
    }
    box(81 * sign, 1.72, 0, 0.12, 0.1, 162, metal)
    box(0, 1.72, 81 * sign, 162, 0.1, 0.12, metal)
  }
  // Lampadaires du boulevard et ligne aérienne.
  for (let i = -67; i <= 72; i += 24) {
    for (const s of [-1, 1]) {
      const x = s * 7.7
      pipe(x, 3.45, i, 0.14, 6.9, ink)
      pipe(x, 0.4, i, 0.36, 0.8, metal)
      beam(x, 6.2, i, x - s * 1.5, 7.3, i, 0.12, metal)
      box(x - s * 1.7, 7.3, i, 1.1, 0.24, 0.46, metal)
      box(x - s * 1.7, 7.15, i, 0.94, 0.06, 0.36, 0xffd797, 0, 0, 0, 'lit')
      if (i < 52) {
        beam(x, 6.61, i, x, 6.03, i + 12, 0.035, ink)
        beam(x, 6.03, i + 12, x, 6.61, i + 24, 0.035, ink)
      }
    }
  }
}

export function port(group, textures, random, night) {
  const floorGeo = new T.PlaneGeometry(162, 162)
  const detail = textures.rough.clone()
  detail.repeat.set(28, 28)
  const floorMat = new T.MeshBasicMaterial({
    map: groundArt(night, random),
    aoMap: detail,
    aoMapIntensity: 0.91,
    color: night ? 0x9cbfe1 : 0xfff1de,
  })
  const floor = new T.Mesh(floorGeo, floorMat)
  floor.renderOrder = -1
  floor.rotation.x = -halfPi
  group.add(floor)
  const b = batch(group, textures, true)
  const builders = { building, hangar, car, cargo, barrier: cover, crate: cover, palm }
  for (const obstacle of obstacles) builders[obstacle.kind](b, obstacle, random)
  outskirts(b, random)
  for (const { x, z } of exits) {
    for (const s of [-1, 1]) {
      b.pipe(x + s * 5, 0.62, z, 0.16, 1.24, ink)
      b.pipe(x + s * 5, 1.2, z, 0.2, 0.44, 0x58ffbc, 'lit')
      b.pipe(x + s * 5, 0.8, z, 0.21, 0.08, gold)
    }
    // Balises de guidage au sol.
    for (let i = 0; i < 16; i++) {
      const yaw = (i * Math.PI) / 8
      b.box(
        x + 5.25 * Math.sin(yaw),
        0.035,
        z + 5.25 * Math.cos(yaw),
        0.45,
        0.07,
        0.17,
        0x48ffcd,
        yaw,
        0,
        0,
        'lit',
      )
    }
  }
  for (let j = 0; j < 700; j++) {
    const x = (random() - 0.5) * (j < 200 ? 18 : 158),
      z = (random() - 0.5) * 158
    const size = 0.04 + random() ** 3 * 0.25
    b.box(
      x,
      0.018,
      z,
      size,
      0.02 + random() * 0.04,
      size * 0.7,
      [0x4c433c, 0x292d2e, 0x887968, 0xcac0a6][j % 4],
      random() * 6,
    )
  }
  b.flush()
}
