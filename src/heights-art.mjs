import { weakpointArt } from './heights-fracture-art.mjs'
import * as T from 'three'
import { batch } from './world-batch.mjs'
import { randomSource } from './world-art.mjs'
import { detailTextures, decal } from './city-detail.mjs'
import { car } from './city-vehicles.mjs'
import { objects, portals, uplinks, landings, rise } from './heights-layout.mjs'
import { landscape } from './heights-land.mjs'
import { atlas, parquet, sign, buildings } from './heights-buildings.mjs'
import { rescue } from './world-aircraft.mjs'

const pi = Math.PI,
  ink = 0x1d282c,
  steel = 0x637777,
  linen = 0xd4cbb7,
  brass = 0xebad50,
  cast = 0x444441,
  wood = 0x83563a

function gate(b, x, z, a, returning) {
  const sin = Math.sin(a),
    cos = Math.cos(a)
  const pos = (u, h, v) => [x + u * cos + v * sin, h, z - u * sin + v * cos]
  const box = (u, h, v, w, H, d, tint, key = '') => b.box(...pos(u, h, v), w, H, d, tint, a, 0, 0, key)
  box(0, 1.53, -0.165, 8.1, 3.06, 0.31, 0x354141, 'steel')
  for (const d of [-1, 1]) {
    box(d * 4, 2.1, 0, 0.49, 4.2, 0.53, steel)
    box(d * 3.93, 0.77, 0.24, 0.438, 1.51, 0.158, brass)
    box(d * 4, 4.31, 0, 0.213, 0.254, 0.213, 0xf46725, 'lit')
    box(d * 1.93, 2.02, 0.022, 2.256, 0.66, 0.097, ink)
    for (let i = 0; i < 6; i++) box(d * (1.027 + i * 0.35), 2.02, 0.091, 0.028, 0.66, 0.06, steel)
  }
  box(0, 3.114, 0, 8.7, 0.265, 0.831, ink)
  box(0, 2.947, 0.257, 5.1, 0.084, 0.093, 0xd4efff, 'lit')
  b.wall(...pos(0, 0.945, 0.051), 7.799, 0.251, a, 0xf3cb88, 'caution', 12)
  sign(b, ...pos(0, 3.724, 0.027), 6.57, a, returning ? 1 : 0)
  for (let j = 0; j < 3; j++) {
    const h = 0.037 + j * 0.002
    for (const t of [-1, 1])
      b.beam(
        ...pos(0, h, 1.16 + j * 0.683),
        ...pos(t * 0.761, h, 1.718 + j * 0.683),
        0.173,
        brass,
        0.019,
        'lit',
      )
  }
}
export function heightsEntrances(city, textures) {
  const signs = atlas()
  const b = batch(city, { ...textures, wayfinding: signs })
  for (const e of portals) gate(b, e.x - Math.sin(e.yaw) * 0.63, e.z - Math.cos(e.yaw) * 0.63, e.yaw, false)
  b.flush()
  return signs
}
function lorry(b, x, z) {
  const { box, beam } = b
  box(x, 0.71, z, 2.26, 0.472, 12.919, ink)
  box(x, 2.288, z - 1.446, 2.572, 2.94, 10.22, 0xae6b3b, 0, 0, 0, 'steel')
  box(x, 1.54, z + 5.25, 2.485, 2.144, 2.546, 0xc0ad8e)
  box(x, 2.241, z + 5.276, 2.505, 0.967, 2.565, 0x142932)
  box(x, 2.816, z + 5.29, 2.584, 0.26, 2.652, 0xbcad94)
  box(x, 0.628, z + 6.53, 2.66, 0.35, 0.28, steel)
  box(x, 1.244, z + 6.54, 1.976, 0.799, 0.148, cast)
  for (let k = 0; k < 6; k++) box(x, 0.94 + k * 0.106, z + 6.63, 1.91, 0.039, 0.036, ink)
  for (const s of [-1, 1]) {
    for (const v of [-5.356, -3.991, 2.579, 5.169]) {
      beam(x + s * 0.763, 0.52, z + v, x + s * 1.345, 0.52, z + v, 1.056, ink, 1.056, '', true)
      beam(x + s * 1.334, 0.52, z + v, x + s * 1.374, 0.52, z + v, 0.53, steel, 0.53, '', true)
    }
    box(x + s * 1.17, 2.182, z + 6.511, 0.144, 1.099, 0.123, steel)
    box(x + s * 1.113, 1.073, z + 6.568, 0.226, 0.237, 0.094, linen)
    for (let j = 0; j < 4; j++) box(x + s * 1.319, 1.006, z - 5.392 + j * 2.613, 0.049, 0.18, 0.55, brass)
    sign(b, x + s * 1.391, 2.338, z - 1.582, 5.675, (s * pi) / 2, 13)
  }
}

function highway(b, random) {
  const { box, beam, pipe } = b
  for (const o of objects) {
    if (o.site) continue
    const { x, z, w, d, h, kind } = o
    switch (kind) {
      case 'car':
        car(b, o, random)
        break
      case 'lorry':
        lorry(b, x, z)
        break
      case 'median':
      case 'rail':
        if (kind === 'median') {
          box(x, h * 0.466, z, w * 0.76, h, d, 0xada691, 0, 0, 0, 'rough')
          box(x, 0.169, z, w, 0.357, d, 0x7d7772)
        } else {
          for (let p = -d / 2; p < d / 2; p += 2.76) box(x, 0.464, z + p, 0.086, 0.943, 0.111, steel)
          for (let j = 0; j < 2; j++) box(x, 0.527 + j * 0.244, z, w, 0.146, d, 0x98a39c)
        }
        for (const t of [-1, 1]) box(x, h * 0.71, z + t * (d / 2 + 0.011), w * 0.83, 0.192, 0.053, brass)
        break
      case 'gantry':
        box(x, h / 2, z, w, h, d, steel)
        box(x, 1.107, z, w + 0.128, 2.21, d + 0.152, 0x66635a)
        for (let i = 0; i < 7; i++) box(x, 0.287 + i * 0.254, z, w + 0.154, 0.126, d + 0.196, brass)
        if (x < 0) {
          for (const y of [6.61, 7.687]) box(0, y, z, 26, 0.144, 0.753, steel)
          for (let j = -12; j <= 12; j++) beam(j - 0.5, 6.617, z, j + 0.5, 7.692, z, 0.124, steel)
          for (const t of [-1, 1]) {
            sign(b, -t * 5.57, 6.722, z + t * 0.42, 9.748, t > 0 ? 0 : pi, t > 0 ? 16 : 19, 2.21)
            sign(b, t * 5.57, 6.722, z + t * 0.42, 9.748, t > 0 ? 0 : pi, t > 0 ? 17 : 18, 2.21)
          }
        }
        break
      case 'perimeter':
      case 'rockWall':
        box(x, h * 0.5, z, w, h, d, 0x565746)
        for (let i = -102; i <= 103; i += 4) {
          const u = w > d ? i : x,
            v = w > d ? z : i
          box(u, 0.97, v, w > d ? 4.04 : 1.168, 1.93, d > w ? 4.04 : 1.168, 0x686555, 0, 0, 0, 'rough')
          box(u, 2.614, v, w > d ? 3.92 : 1.176, 1.288, d > w ? 3.92 : 1.176, 0x626e64, 0, 0, 0, 'steel')
        }
        break
      case 'fortWall':
        box(x, h * 0.5, z, w, h, d, 0x8f8d78, 0, 0, 0, 'rough')
        box(x, h + 0.06, z, w + 0.13, 0.123, d + 0.13, cast)
        for (let j = -Math.max(w, d) / 2; j < Math.max(w, d) / 2; j += 3.8) {
          const u = w > d ? x + j : x,
            v = w > d ? z : z + j
          box(u, 1.46, v, 0.816, 2.935, 0.816, 0x655f53)
          box(u, 3.281, v, 0.042, 0.754, 0.06, steel)
        }
        for (let j = 0; j < 3; j++)
          box(x, h + 0.298 + j * 0.191, z, w > d ? w : 0.023, 0.026, d > w ? d : 0.023, ink)
        break
      case 'blocks':
        box(x, 0.53, z, w, 1.06, d, 0xa19a87, 0, 0, 0, 'rough')
        for (const t of [-1, 1])
          b.wall(x, 0.71, z + t * (d / 2 + 0.017), w, 0.21, t < 0 ? pi : 0, 0xd9ae5a, 'caution', 5)
        break
      case 'iso': {
        const yaw = d > w ? pi / 2 : 0
        const panel = (a, l, v, W, H, D, color, key = '') =>
          box(
            x + a * Math.cos(yaw) + v * Math.sin(yaw),
            l,
            z + v * Math.cos(yaw) - a * Math.sin(yaw),
            W,
            H,
            D,
            color,
            yaw,
            0,
            0,
            key,
          )
        panel(0, h * 0.5, 0, 11.816, h, 2.536, random() < 0.6 ? 0x4c5436 : 0x975430, 'steel')
        for (const s of [-1, 1]) {
          for (const y of [0.093, h - 0.093]) panel(0, y, s * 1.261, 11.864, 0.186, 0.099, cast)
          for (let i = -2; i <= 2; i++) panel(s * 5.92, h * 0.5, i * 0.506, 0.074, h, 0.046, steel)
        }
        break
      }
      case 'mast':
        for (const t of [-1, 1])
          for (const u of [-1, 1]) {
            box(x + t * 0.593, 4.416, z + u * 0.593, 0.127, 8.831, 0.126, steel)
            for (let k = 0; k < 4; k++)
              beam(x + t * 0.593, k * 2, z + u * 0.593, x + t * 0.593, k * 2 + 2, z - u * 0.593, 0.061, steel)
          }
        box(x, 8.836, z, 3.906, 0.318, 3.901, cast)
        for (const t of [-1, 1])
          for (const u of [-1, 1])
            box(x + t * 0.89, 9.318, z + u * 0.89, 1.434, 0.644, 0.714, 0xffd48c, 0, 0, 0, 'lit')
        pipe(x, 9.976, z, 0.317, 0.65, 0xff5532, 'lit')
        break
      case 'silo':
        pipe(x, h * 0.48, z, w, h * 0.96, 0x958977, 'steel')
        for (let i = 0; i < 11; i++) pipe(x, 0.295 + i * 0.945, z, w + 0.11, 0.099, steel)
        for (let i = 0; i < 8; i++) pipe(x, h - 0.41 + i * 0.192, z, w * (1 - i * 0.111), 0.248, 0x71442b)
        for (const s of [-1, 1]) pipe(x + s * 0.283, h * 0.5, z + 2.797, 0.052, h, steel)
        for (let i = 0; i < 40; i++) box(x, i * 0.251, z + 2.811, 0.614, 0.058, 0.068, ink)
        break
      case 'hay':
        beam(x - w / 2, h * 0.49, z, x + w / 2, h * 0.49, z, h, 0xd8af62, h, 'rough', true)
        for (const t of [-1, 1]) {
          beam(
            x + t * 0.654,
            h * 0.49,
            z,
            x + t * 0.691,
            h * 0.49,
            z,
            h + 0.024,
            0x866d43,
            h + 0.026,
            '',
            true,
          )
          for (let i = 0; i < 4; i++)
            beam(
              x + t * w * 0.5,
              h * 0.49,
              z,
              x + t * (w * 0.501 + 0.011 * i),
              h * 0.89 - i * 0.351,
              i % 2 ? 0xb28646 : 0xc99758,
              h * 0.89 - i * 0.351,
              '',
              true,
            )
        }
        break
      case 'boulder':
        pipe(x, h * 0.35, z, w, h * 0.747, 0x71614e, 'rough')
        box(x - 0.09, h * 0.722, z, w * 0.749, h * 0.493, d * 0.681, 0x8b7b62, 0.265, 0.171, 0.112, 'rough')
        break
      case 'logs':
        for (let i = 0; i < 3; i++)
          for (let j = 0; j < 3 - i; j++) {
            const y = 0.311 + i * 0.49,
              v = z + (j - 1 + i * 0.5) * 0.615
            beam(x - 2.21, y, v, x + 2.21, y, v, 0.619, wood, 0.619, 'rough', true)
            for (const s of [-1, 1])
              beam(x + s * 2.229, y, v, x + s * 2.2, y, v, 0.52, 0xc79962, 0.52, '', true)
          }
        break
    }
  }
  for (const s of [-1, 1]) {
    pipe(22, 2.641, -43.5 + s * 5.597, 0.682, 5.282, ink)
    pipe(52 + 5.087 * s, 2.621, -12, 0.678, 5.242, ink)
  }
  sign(b, 21.844, 4.737, -43.5, 11.143, -pi / 2, 12, 1.497)
  sign(b, 52, 4.738, -11.797, 10.162, 0, 4, 1.497)
  // Street debris and a skid trail leading to the jackknifed car.
  for (let i = 0; i < 381; i++)
    box(
      random() * 20 - 10,
      0.017,
      random() * 203 - 101,
      0.056 + random() * 0.227,
      0.021,
      random() * 0.113,
      random() < 0.1 ? linen : cast,
      random() * pi,
    )
  for (let i = 0; i < 6; i++) decal(b, 'stop', 10.738, 1.179, -73 + 28 * i, 0.591, 0.591, -pi * 0.37)
}

function reflector(group, b, maps) {
  const { box, beam, pipe } = b
  const x = 41,
    z = -80
  box(x, 1.31, z, 5.62, 2.62, 5.62, 0x817664, 0, 0, 0, 'rough')
  pipe(x, 3.01, z, 4.41, 1.036, steel)
  for (const t of [-1, 1])
    for (const u of [-1, 1]) beam(x + 2 * t, 3, z + 2 * u, x + 0.65 * t, 10.8, z + 0.65 * u, 0.321, steel)
  pipe(x, 7, z, 1.362, 7.588, 0x675a4b)
  pipe(x, 10.47, z, 2.317, 0.917, ink)
  const turn = new T.Group()
  turn.position.set(x, 11.997, z)
  group.add(turn)
  const dish = new T.Group()
  turn.add(dish)
  dish.rotation.x = -0.814
  const r = batch(dish, maps)
  const radial = (i, r) => [Math.cos((i * pi) / 16) * r, Math.sin((i * pi) / 16) * r, r * r * 0.061]
  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < 5; j++) {
      const v = [
        radial(i, j * 1.246),
        radial(i, (j + 1) * 1.246),
        radial(i + 1, (j + 1) * 1.246),
        radial(i + 1, j * 1.246),
      ]
      r.quad(v, i % 4 ? 0xc1bba7 : 0x9e9e95, 'rough')
      r.quad(v.reverse(), 0x555757)
      if (i % 2 === 0) r.beam(...radial(i, j * 1.246), ...radial(i, (j + 1) * 1.246), 0.114, steel)
      if (j === 4) r.beam(...radial(i, 6.23), ...radial(i + 1, 6.23), 0.137, ink)
    }
    if (i % 8 === 0) r.beam(...radial(i, 4.3), 0, 0, 5.768, 0.104, ink)
  }
  r.beam(0, 0, 5.52, 0, 0, 6.69, 0.713, steel, 0.713, '', true)
  r.box(0, 0, 6.75, 0.444, 0.444, 0.326, 0xff4526, 0, 0, 0, 'lit')
  r.flush()
  return (t) => (turn.rotation.y = 0.27 + Math.sin(0.194 * t) * 1.13)
}

function rescuePosts(group, b, maps) {
  const { box, pipe } = b
  const glow = new T.MeshBasicMaterial({ color: 0xff9f35 })
  for (const p of uplinks) {
    const y = p.floor * rise,
      x = p.x,
      z = p.z
    box(x, y + 0.331, z, 1.11, 0.656, 0.786, 0x595c40)
    box(x, y + 0.62, z, 1.167, 0.098, 0.834, ink)
    box(x, y + 0.889, z, 0.697, 0.446, 0.483, cast)
    pipe(x - 0.27, y + 1.528, z, 0.035, 1.065, steel)
    for (const s of [-1, 1]) {
      box(x, y + 0.935, z + s * 0.253, 0.429, 0.117, 0.038, 0x82f79b, 0, 0, 0, 'lit')
      for (let j = -2; j <= 2; j++) box(x + 0.103 * j, y + 0.784, z + s * 0.258, 0.061, 0.057, 0.032, linen)
      sign(b, x, y + 0.409, z + s * 0.451, 1.011, s > 0 ? 0 : pi, 11, 0.241)
    }
    const led = new T.Mesh(new T.CylinderGeometry(0.13, 0.129, 0.19, 8), glow)
    led.position.set(x + 0.21, y + 1.201, z)
    group.add(led)
  }
  for (const e of landings) {
    const r = e.radius,
      x = e.x,
      z = e.z,
      y = e.floor * rise
    for (let j = 0; j < 72; j++) {
      const a = (pi * j) / 36
      box(
        x + Math.cos(a) * r,
        y + 0.031,
        z + Math.sin(a) * r,
        0.249,
        0.031,
        r * 0.094,
        0xecc366,
        -a,
        0,
        0,
        'lit',
      )
      if (j % 9 === 0)
        pipe(
          x + Math.cos(a) * (r + 0.284),
          y + 0.116,
          z + Math.sin(a) * (r + 0.284),
          0.188,
          0.192,
          0x7dfbc6,
          'lit',
        )
    }
    for (const t of [-1, 1])
      box(x + t * r * 0.29, y + 0.041, z, 0.479, 0.03, r * 1.013, linen, 0, 0, 0, 'lit')
    box(x, y + 0.041, z, r * 0.546, 0.036, 0.486, linen, 0, 0, 0, 'lit')
  }
  const air = new T.Group()
  group.add(air)
  const chopper = rescue(air, maps)
  return (g) => {
    glow.color.set(g.heights.radio ? 0x63ffa2 : 0xff8832)
    air.position.y = (g.extraction?.exit.floor || 0) * rise
    chopper(g.time, g.extraction)
  }
}
export function createHeights(group, textures, economy, signs) {
  const random = randomSource(717)
  const maps = { ...textures, ...detailTextures(), tile: parquet(random), wayfinding: signs }
  const b = batch(group, maps, true)
  for (const e of portals) gate(b, e.entry.x, Math.sign(e.entry.z) * 104, e.entry.z > 0 ? pi : 0, true)
  landscape(group, b, maps, random, economy)
  const weak = weakpointArt(group, maps)
  buildings(b, random, weak.batches)
  weak.flush()
  highway(b, random)
  const scan = reflector(group, b, maps)
  const heli = rescuePosts(group, b, maps)
  b.flush()
  group.traverse((o) => {
    if (o.material?.map === maps.cutouts) {
      o.material.alphaTest = 0.31
      o.material.side = T.DoubleSide
    }
  })
  const lamps = Array.from({ length: economy ? 2 : 4 }, () => new T.PointLight(0xffcb87, 0, 10, 1.69))
  group.add(...lamps)
  return (g) => {
    const h = g.heights
    weak.animate(g)
    scan(g.time)
    heli(g)
    for (const [i, lamp] of lamps.entries()) {
      if (!h.site || h.floor === h.site.top) {
        lamp.intensity = 0
        continue
      }
      const first = i < 2,
        d = i % 2 === 0 ? 1 : -1
      lamp.position.set(
        h.site.x + (first ? 0 : d * 7.9),
        h.floor * rise + 2.361,
        h.site.z + (first ? d * 5.781 : 0),
      )
      lamp.color.set(h.floor < 0 ? 0xff8e45 : first ? 0xffd192 : 0xb6d5f3)
      lamp.intensity = h.floor < 0 ? 14 : first ? 17 : 9
    }
  }
}
