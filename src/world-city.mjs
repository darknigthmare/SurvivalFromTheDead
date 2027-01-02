import { workshopShells } from './outer-workshops.mjs'
import { pallet, outerBuilding, switchBox, serviceRoad } from './outer-port-art.mjs'
import * as T from 'three'
import { batch } from './world-batch.mjs'
import { detail } from './smoothing.mjs'
import { buildDistricts } from './city-districts.mjs'
import { roadSurface } from './world-art.mjs'
import { building, hangar } from './city-blocks.mjs'
import { car } from './city-vehicles.mjs'
import { freighter } from './city-freighter.mjs'
import { decal, face, detailTextures } from './city-detail.mjs'
import { obstacles, exits, bounds, shore } from './world-layout.mjs'

const ink = 0x172129,
  concrete = 0xada593,
  metal = 0x566367,
  gold = 0xe6a13d
const halfPi = Math.PI / 2

function palm({ pipe, beam, quad }, { x, z, h }, random) {
  // Stipe légèrement cintré, renflé au pied et sous la couronne.
  const rings = detail.fine ? 14 : 5
  const sway = 0.22 * Math.sin(x * 1.7 + z)
  const trunk = (t) => [x + sway * Math.sin(Math.PI * t) * 0.5, h * t, z + sway * 0.3 * Math.sin(Math.PI * t)]
  for (let j = 0; j < rings; j++) {
    const t = (j + 0.5) / rings
    const width = 0.43 + 0.17 * (1 - t) ** 5 + 0.1 * t ** 9
    beam(...trunk(j / rings), ...trunk((j + 1) / rings), width, j % 2 ? 0x8e7255 : 0x84694e, width, 'rough', true)
  }
  for (let j = 0; j < 10; j++)
    pipe(x, h - 0.15 * j, z, 0.72 - 0.02 * j, 0.1, j % 2 ? 0x4a402c : 0x3e382a)
  const steps = detail.fine ? 9 : 5
  for (let j = 0; j < 21; j++) {
    const angle = j * 2.4,
      dx = Math.sin(angle),
      dz = Math.cos(angle)
    const length = 2.2 + random() * 1.7,
      rise = random() * 2.2 + 0.22,
      drop = random() * 2.6 + 1
    // La nervure reste haute, les folioles retombent de chaque côté.
    const point = (t, s) => [
      x + dx * t * length + dz * s,
      h + rise * t * 2 - drop * t * t * 1.7 - Math.abs(s) * 0.55 * (0.35 + t),
      z + dz * t * length - dx * s,
    ]
    const tint = [0xc1b8a2, 0xfffff5, 0xaab99b, 0xcca27b][j % 4]
    for (let i = 0; i < steps; i++) {
      const a = i / steps,
        v = (i + 1) / steps,
        r = 0.68
      for (const s of [-1, 0])
        quad(
          [point(a, s * r), point(a, (s + 1) * r), point(v, (s + 1) * r), point(v, s * r)],
          tint,
          'cutouts',
          0.121,
          0.242 / steps,
          0.004 + 0.121 * (s + 1),
          0.754 + (i * 0.242) / steps,
        )
    }
  }
}

export function cover(b, { x, z, w, d, h, kind }) {
  const { box, wall } = b
  if (kind === 'crate') {
    box(x, h / 2, z, w, h, d, 0x9b7856, 0, 0, 0, 'rough')
    for (let i = 0; i < 4; i++) {
      const yaw = i * halfPi,
        dx = Math.sin(yaw),
        dz = Math.cos(yaw)
      decal(b, 'crate', x + dx * (w * 0.5 + 0.007), h / 2, z + dz * (d * 0.5 + 0.007), w, h, yaw)
      box(
        x + dx * (w * 0.5 + 0.02),
        h / 2,
        z + dz * (d * 0.5 + 0.02),
        w * 1.14,
        0.12,
        0.064,
        0x93724c,
        yaw,
        0,
        0.681,
        'rough',
      )
    }
    for (const s of [-1, 1]) {
      box(x + s * w * 0.32, h / 2, z, 0.095, h + 0.025, d + 0.035, 0x393832)
      box(x, h / 2, z + s * d * 0.32, w + 0.04, h + 0.025, 0.095, 0x393832)
      box(x, h / 2 + s * (h / 2 - 0.1), z, w + 0.08, 0.19, d + 0.08, 0x906b41)
    }
  } else {
    const yaw = w < d ? halfPi : 0
    box(x, 0.133, z, 3.5, 0.266, 0.75, 0xd4cfc5, yaw, 0, 0, 'rough')
    const p = (u, y, v) => [
      x + Math.cos(yaw) * u + Math.sin(yaw) * v,
      y,
      z + Math.cos(yaw) * v - Math.sin(yaw) * u,
    ]
    for (const s of [-1, 1]) {
      b.quad(
        [
          p(-1.75 * s, 0.25, 0.375 * s),
          p(1.75 * s, 0.25, 0.375 * s),
          p(1.75 * s, 0.53, 0.22 * s),
          p(-1.75 * s, 0.53, 0.22 * s),
        ],
        0xc0b5ac,
        'rough',
        1,
        0.15,
      )
      box(...p(s * 1.49, 1.04, 0), 0.23, 0.09, 0.078, metal, yaw)
      box(...p(s * 1.49, 1.064, 0), 0.128, 0.054, 0.084, ink, yaw)
      for (const k of [-1, 1]) box(...p(s * 1.28, 0.116, k * 0.381), 0.22, 0.117, 0.023, ink, yaw)
    }
    box(x, 0.64, z, 3.5, 0.72, 0.44, concrete, yaw, 0, 0, 'rough')
    for (const s of [-1, 1])
      wall(
        x + s * 0.23 * Math.sin(yaw),
        0.76,
        z + s * 0.23 * Math.cos(yaw),
        3.42,
        0.32,
        yaw + (s < 0 ? Math.PI : 0),
        0xa89875,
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
    [bounds + 12, -15, 25, 2.13],
    [bounds + 12, 53, 33, -2.36],
  ]) {
    crane(b, x, z, h, angle)
  }
  freighter(b, -46, -119, 0.08, 0)
  freighter(b, -114, -128, 1.18, 1)
  freighter(b, bounds + 42, -21, -1.47, 2)
  northQuay(b)
  // Les trois autres rives. Le bassin au nord reste ouvert jusqu'à la mer.
  const edge = bounds + 1
  const middle = (bounds + shore) / 2
  const depth = bounds - shore + 2
  box(-edge - 64, -2, middle, 128, 4, depth, concrete)
  box(0, -2, edge + 64, 2 * edge + 256, 4, 128, concrete)
  box(edge + 8.5, -2, middle, 17, 4, depth, concrete)
  for (let n = 0; n < 204; n++) {
    const r = edge + 11 + random() * 84,
      u = random() * (edge * 2) - edge
    const x = n % 2 ? -r : -u,
      z = n % 2 ? shore + random() * depth : r
    const h = (r - edge + 21) * 0.22 + random() ** 3 * 25 + 8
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
    for (const [a, b] of sign < 0
      ? [[-81, bounds + 1]]
      : [
          [-81, 70],
          [85, bounds + 1],
        ]) {
      box(sign * (bounds + 1), 0.36, (a + b) / 2, 1.5, 0.9, b - a, concrete)
      box(sign * (bounds + 1), 1.72, (a + b) / 2, 0.12, 0.1, b - a, metal)
      for (let i = a === -81 ? shore : a; i <= b; i += 5) box((bounds + 1) * sign, 1, i, 0.18, 1.6, 0.14, ink)
    }
  }
  for (let j = 0; j < 2; j++) {
    box(-edge - 1, 2 + j * 3, middle, 2, 3, depth, 0x7f7c74, 0, 0, 0, 'rough')
    box(0, 2 + j * 3, edge + 1, 2 * edge + 4, 3, 2, 0x7f7c74, 0, 0, 0, 'rough')
  }
  box(0, 0.34, bounds + 1, 2 * edge, 0.9, 1.5, concrete)
  // Lampadaires du boulevard et ligne aérienne.
  for (let i = -67; i <= 72; i += 24) {
    for (const s of [-1, 1]) {
      const x = s * 7.7
      pipe(x, 3.45, i, 0.14, 6.9, ink)
      pipe(x, 0.4, i, 0.36, 0.8, metal)
      beam(x, 6.2, i, x - s * 1.5, 7.3, i, 0.12, metal)
      box(x - s * 1.7, 7.3, i, 1.1, 0.24, 0.46, metal)
      // Street utility instances render the individual powered lenses.
      if (i < 52) {
        beam(x, 6.61, i, x, 6.03, i + 12, 0.035, ink)
        beam(x, 6.03, i + 12, x, 6.61, i + 24, 0.035, ink)
      }
    }
  }
}

export function port(group, textures, random, night, economy) {
  const span = bounds * 2 + 2
  const depth = bounds - shore + 2
  const floorGeo = new T.PlaneGeometry(span, depth)
  const floorMat = roadSurface(night, random, economy)
  const floor = new T.Mesh(floorGeo, floorMat)
  floor.position.z = (bounds + shore) / 2
  floor.receiveShadow = true
  floor.renderOrder = -1
  floor.rotation.x = -halfPi
  group.add(floor)
  const maps = detailTextures()
  const b = batch(group, { ...textures, ...maps }, true)
  const builders = {
    pallet,
    switch: switchBox,
    residence: outerBuilding,
    building,
    hangar,
    car,
    cargo,
    barrier: cover,
    crate: cover,
    palm,
  }
  for (const obstacle of obstacles) if (builders[obstacle.kind]) builders[obstacle.kind](b, obstacle, random)
  serviceRoad(b)
  workshopShells(b)
  outskirts(b, random)
  for (const { x, z, kind } of exits) {
    for (const s of [-1, 1]) {
      b.pipe(x + s * 5, 0.62, z, 0.16, 1.24, ink)
      b.pipe(x + s * 5, 1.2, z, 0.2, 0.44, kind === 'boat' ? 0x76d6ff : 0x58ffbc, 'lit')
      b.pipe(x + s * 5, 0.8, z, 0.21, 0.08, gold)
    }
    // Balises de guidage au sol.
    for (let i = 0; i < 16; i++) {
      const yaw = (i * Math.PI) / 8
      if (kind === 'boat' && Math.cos(yaw) < -0.85) continue
      b.box(
        x + 5.25 * Math.sin(yaw),
        0.035,
        z + 5.25 * Math.cos(yaw),
        0.45,
        0.07,
        0.17,
        kind === 'boat' ? 0x76d6ff : 0x48ffcd,
        yaw,
        0,
        0,
        'lit',
      )
    }
  }
  street(b, random)
  b.flush()
  for (const mesh of group.children) {
    if (mesh.material?.map === maps.cutouts) {
      mesh.material.alphaTest = 0.34
      mesh.material.side = T.DoubleSide
    }
  }
  const districts = buildDistricts(group, { ...textures, ...maps }, night, economy)
  return (time, rain, player) => {
    floorMat.userData.wetness.value = rain
    districts(time, rain, player)
  }
}

function cargo(b, { x, z, w, d, h, style }) {
  const colors = [0xb96549, 0x558399, 0xc49b62, 0x5c887e]
  for (let y = 0; y < h; y += 2.6) {
    const tint = colors[(style + (y > 0 ? 1 : 0)) % 4]
    b.box(x, y + 1.3, z, w, 2.58, d, tint, 0, 0, 0, 'steel')
    for (let i = 0; i < 4; i++) {
      const yaw = i * halfPi,
        dx = Math.sin(yaw),
        dz = Math.cos(yaw)
      const width = i % 2 ? d : w
      const p = (u, v, n) => [
        x + dx * ((i % 2 ? w : d) / 2 + n) + dz * u,
        y + v,
        z + dz * ((i % 2 ? w : d) / 2 + n) - dx * u,
      ]
      b.wall(...p(0, 1.3, 0.016), width, 2.5, yaw, tint, 'steel', width / 5.2)
      for (const s of [-1, 1]) {
        b.box(...p(0, 1.3 + s * 1.21, 0.026), width + 0.08, 0.14, 0.12, tint, yaw)
        const offset = s * (width > 3 ? width / 2 - 0.07 : 0.62)
        b.box(...p(offset, 1.3, 0.065), 0.12, 2.5, 0.1, width > 3 ? tint : concrete, yaw)
        if (width < 3) {
          b.box(...p(offset, 0.83, 0.145), 0.43, 0.064, 0.076, metal, yaw)
          for (const j of [0.26, 1.97]) b.box(...p(offset, j, 0.12), 0.18, 0.102, 0.056, ink, yaw)
        }
      }
      if (width > 3) {
        b.label(...p(0, 1.6, 0.039), 3.49, yaw, style === 3 ? 6 : 0)
        decal(b, 'seal', ...p(width * 0.5 - 0.59, 1.72, 0.05), 0.59, 1.04, yaw)
        decal(b, 'danger', ...p(0.59 - width * 0.5, 0.92, 0.05), 0.56, 0.54, yaw)
      } else {
        b.box(...p(0, 1.3, 0.056), 0.06, 2.5, 0.08, ink, yaw)
        b.wall(...p(0, 0.6, 0.098), 1.08, 0.18, yaw, 0xffffef, 'caution', 3)
      }
    }
  }
}

// Garniture sans volume bloquant, disposée en bordure des surfaces de jeu.
function street(b, r) {
  const { box, pipe, beam } = b
  function ground(name, x, z, w, d, a, y = 0.013) {
    const p = (u, v) => [x + Math.cos(a) * u + Math.sin(a) * v, y, z + Math.cos(a) * v - Math.sin(a) * u]
    face(b, [p(-w / 2, d / 2), p(w / 2, d / 2), p(w / 2, -d / 2), p(-w / 2, -d / 2)], name)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = -71 + 17 * i
      ground('drain', s * 7.14, z, 0.41, 0.83, 0)
      if (i % 2 !== 0) continue
      const x = s * 7.98
      pipe(x, 1.22, z, 0.062, 2.44, metal)
      decal(b, i % 4 === 0 ? 'crossing' : 'stop', x, 2.2, z + 0.06, 0.84, 0.84, -s * 0.29)
    }
    for (let j = 0; j < 90; j++) {
      const z = r() * 158 - 79
      const x = s * (7.54 + r() * 0.47)
      if (Math.abs(z + 3) < 4 || Math.abs(z - 31) < 4 || Math.abs(z - 54) < 4) continue
      decal(b, 'weeds', x, 0.138, z, 0.53 + r() * 0.36, 0.29 + r() * 0.27, r() * 3.14)
    }
  }
  for (const o of obstacles) {
    const { x, z, w, d, kind } = o
    if (kind === 'sea' || kind === 'interior') continue
    if (kind === 'cargo' || kind === 'hangar' || kind === 'building' || kind === 'palm') {
      for (let j = 0; j < 9; j++) {
        const s = j % 2 ? 1 : -1
        const u = x + (w * 0.5 + 0.27) * s,
          v = z + (r() - 0.5) * d
        const h = 0.14 + r() * 0.55
        decal(b, 'weeds', u, h * 0.46, v, 0.61 + r() * 0.36, h, r() * Math.PI, 0xc3bb99)
      }
    }
    if (kind === 'car') {
      ground('stains', x + w * 0.49, z + d * 0.29, 1.61, 1.36, r() * 5)
      for (let i = 0; i < 12; i++) {
        const u = x + 0.65 * w + r() * 1.34,
          v = z + (r() - 0.5) * 3
        box(u, 0.025, v, 0.07 + r() * 0.12, 0.028, 0.08, 0x423e37, r() * 6, 0.14)
      }
    }
  }
  for (let i = 0; i < 390; i++) {
    const x = (r() - 0.5) * (i < 160 ? 16 : 150),
      z = (r() - 0.5) * 141
    const a = r() * 6.28,
      size = 0.13 + r() ** 3 * 0.26
    if (i % 4 === 1) ground('paper', x, z, 0.24, 0.34, a)
    else if (i % 12 === 0) ground('stains', x, z, size * 6, size * 3, a)
    else {
      const color = [0x554737, 0xa69178, 0x746657, 0x4d463d][i % 4]
      const px = x + Math.sin(a) * size,
        pz = z + Math.cos(a) * size
      b.quad(
        [
          [x, 0.023, z],
          [px, 0.034, pz],
          [px + Math.cos(a) * size * 0.65, 0.017, pz - Math.sin(a) * size * 0.65],
          [x + Math.cos(a) * size * 0.33, 0.018, z - Math.sin(a) * size * 0.33],
        ],
        color,
        'rough',
      )
    }
  }
  // Clôture haute des quais et pontons.
  for (let i = shore; i < bounds; i += 5) {
    for (const s of [-1, 1]) {
      if (s > 0 && i >= 70 && i < 85) continue
      const x = s * (bounds + 0.35)
      decal(b, 'mesh', x, 1.85, i + 2.5, 4.99, 2.37, halfPi)
      pipe(x, 1.76, i, 0.083, 3.52, metal)
      beam(x, 3.08, i, x, 3.08, i + 5, 0.062, metal)
      if (i % 15 === 0) decal(b, 'poster', x - s * 0.09, 1.65, i + 1.5, 0.57, 0.78, -s * halfPi)
    }
  }
}

// Les bollards et les défenses restent hors des six mètres de la passerelle.
function northQuay(b) {
  const { box, beam, pipe } = b
  function bollard(x, z) {
    box(x, 0.065, z, 0.71, 0.13, 0.61, ink)
    pipe(x, 0.32, z, 0.43, 0.45, 0xaa702c, 'rough')
    pipe(x, 0.564, z, 0.54, 0.128, gold)
    pipe(x, 0.64, z, 0.32, 0.039, 0x765832)
    box(x, 0.49, z, 0.75, 0.115, 0.22, 0xc89033)
  }
  // Défenses en caoutchouc suspendues contre la paroi.
  function fender(x, z) {
    for (const s of [-1, 1]) beam(x + s * 0.38, 0.12, z + 0.08, x + s * 0.23, -0.68, z - 0.17, 0.048, metal)
    const p = (angle, r, d) => [x + Math.cos(angle) * r, -1 + Math.sin(angle) * r, z - d]
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7,
        c = ((i + 1) * Math.PI) / 7
      b.quad([p(a, 0.56, 0), p(a, 0.56, 0.31), p(c, 0.56, 0.31), p(c, 0.56, 0)], ink)
      b.quad([p(c, 0.56, 0.31), p(a, 0.56, 0.31), p(a, 0.32, 0.31), p(c, 0.32, 0.31)], 0x15191a)
      b.quad([p(a, 0.32, 0.31), p(a, 0.32, 0), p(c, 0.32, 0), p(c, 0.32, 0.31)], ink)
    }
  }
  box(0, -1.56, -80.67, 2 * bounds + 2, 3.105, 0.66, 0x6a6b60, 0, 0, 0, 'rough')
  for (const s of [-1, 1]) {
    // La vedette et l'hydravion ont chacun un accès séparé.
    for (const [a, b] of s < 0
      ? [[3, bounds + 1]]
      : [
          [3, 55],
          [61, bounds + 1],
        ]) {
      box((s * (a + b)) / 2, 0.11, -80.69, b - a, 0.22, 0.59, 0x9b9589, 0, 0, 0, 'rough')
      for (const h of [0.72, 1.22]) box((s * (a + b)) / 2, h, -80.69, b - a, 0.069, 0.073, metal)
    }
    for (let i = 0; i <= 36; i++) {
      const x = s * (3.0625 + i * 2.99)
      if (x > 55 && x < 61) continue
      pipe(x, 0.742, -80.69, 0.105, 1.11, metal)
      if (i < 36 && (x + 1.49 < 55 || x > 61)) {
        b.wall(x + s * 1.49, 0.18, -80.384, 2.978, 0.081, 0, i % 2 ? 0xa78a58 : 0x574e44, 'rough')
        b.wall(x + s * 1.49, -1.12, -81.01, 2.99, 2.38, Math.PI, 0x857a66, 'rough')
      }
    }
    const x = s * 3.13
    pipe(x, 0.82, -80.68, 0.22, 1.58, 0xb37c28)
    pipe(x, 1.48, -80.68, 0.241, 0.15, ink)
    pipe(x, 1.62, -80.68, 0.161, 0.132, 0x85e2ff, 'lit')
    for (const u of [3.95, 8.35, 48, 66, 74]) {
      bollard(s * u, -80.04)
      fender(s * u, -81.035)
    }
    // Plaque verticale du port et bandes de sécurité au bord du quai.
    b.wall(s * 4.21, 0.915, -80.59, 1.94, 0.39, 0, 0xc2b383, 'caution', 4)
    for (let k = 0; k < 8; k++) box(s * (3.28 + k * 0.82), 0.009, -79.43, 0.57, 0.018, 0.104, 0xb09255)
  }
  // Deux appontements sur pieux portent les portiques, sans dalle au milieu du bassin.
  for (const [x, length] of [
    [-22.5, 23],
    [35, 18],
  ]) {
    box(x, -0.38, -88.78, length, 0.76, 15.56, 0x9e9a89, 0, 0, 0, 'rough')
    for (const s of [-1, 1]) {
      box(x + s * 5, 0.047, -88.7, 0.16, 0.09, 15.38, metal)
      for (const z of [-82, -87, -91, -96]) {
        pipe(x + s * (length * 0.5 - 0.76), -1.6, z, 0.9, 2.61, 0x5e645e, 'rough')
      }
      bollard(x + s * (length * 0.5 - 1.71), -95.97)
      fender(x + s * (length * 0.5 - 1.71), -96.57)
    }
  }
  // Câbles du navire à l'ouest, avec leur flèche entre bord et bittes d'amarrage.
  for (const x of [-32.29, -12.71]) {
    const u = x - 10
    beam(x, 0.35, -95.97, u, 1.07, -104.24, 0.088, 0x815e3e)
    beam(u, 1.07, -104.24, u - 4, 4.52, -111.4, 0.088, 0x815e3e)
  }
}
