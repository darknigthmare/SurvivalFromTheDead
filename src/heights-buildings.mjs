import { part } from './heights-weakpoints.mjs'
import { sites, objects, slabs, rise, side } from './heights-layout.mjs'
import { decal, face } from './city-detail.mjs'
import { paint } from './world-art.mjs'

const pi = Math.PI,
  ink = 0x1d282c,
  steel = 0x637777,
  linen = 0xd4cbb7,
  brass = 0xebad50,
  cast = 0x444441,
  wood = 0x83563a
const labels = [
  ['HAUTES-TERRES', '#1e4865', 'A7'],
  ['PORT DE MASSILIA', '#244d65', 'A7'],
  ['BELLEVUE', '#244b4f', '01'],
  ['MAS DES OLIVIERS', '#743821', '02'],
  ['FORT MÉRIDIEN', '#414537', '03'],
  ['MAISON FORESTIÈRE', '#2b492d', '04'],
  ['CAVE', '#683727', '↓'],
  ['REZ-DE-CHAUSSÉE', '#345a69', '0'],
  ['ÉTAGE  1', '#305564', '1'],
  ['ÉTAGE  2', '#305564', '2'],
  ['TOIT', '#225b48', '↑'],
  ['RADIO  •  SECOURS', '#8e5421', '◉'],
  ['ZONE MILITAIRE', '#74301c', '!'],
  ['APPLICATION DU COUVRE-FEU', '#323333', '!'],
  ['APPARTEMENT  A', '#224e55', 'A'],
  ['APPARTEMENT  B', '#224e55', 'B'],
  ['←   BELLEVUE', '#1c5669', '12'],
  ['LE MAS   →', '#1f5a67', '13'],
  ['←   LES PINS', '#1c5669', '14'],
  ['FORT   →', '#1f5a67', '15'],
  ['SORTIE', '#235d42', '↗'],
  ['POSTE DE GARDE', '#394943', '01'],
  ['DÉPÔT', '#625432', 'S'],
  ['ACCÈS INTERDIT', '#8f3221', '!'],
]
export function atlas() {
  return paint(640, 2304, (c) => {
    for (const [i, [text, color, key]] of labels.entries()) {
      c.save()
      c.translate(0, i * 96)
      c.fillStyle = color
      c.fillRect(0, 0, 640, 96)
      const shade = c.createLinearGradient(0, 0, 0, 96)
      shade.addColorStop(0, '#00000085')
      shade.addColorStop(0.19, '#ffffff27')
      shade.addColorStop(0.94, '#00000018')
      shade.addColorStop(1, '#00000065')
      c.fillStyle = shade
      c.fillRect(0, 0, 640, 96)
      c.lineWidth = 2
      c.strokeStyle = '#e2d9c2a8'
      c.strokeRect(7, 6, 626, 84)
      c.fillStyle = i < 2 ? '#b53922' : '#f1e4c9'
      c.fillRect(16, 13, 91, 70)
      c.textAlign = 'center'
      c.font = '900 48px sans-serif'
      c.fillStyle = i < 2 ? '#f4ede3' : color
      c.fillText(key, 61.5, 65, 82)
      c.font = 'bold 54px sans-serif'
      c.fillStyle = '#feefd2'
      c.fillText(text, 367, 67, 490)
      c.restore()
    }
  })
}
export function sign(b, x, y, z, w, angle, i, h = w / 6.5) {
  const u = Math.sin(angle),
    v = Math.cos(angle)
  b.box(x, y, z, w + 0.067, h + 0.072, 0.103, ink, angle)
  b.wall(
    x + u * 0.054,
    y,
    z + v * 0.054,
    w,
    h,
    angle,
    0xeaf0ee,
    'wayfinding',
    0.994,
    0.0407,
    0.003,
    (23 - i) / 24 + 0.00045,
  )
}
function furniture(b, o, random) {
  const { x, y, z, w, d, h, kind } = o
  const { box, beam, pipe } = b
  const s = Math.sign(x - o.site.x),
    tone = o.site.tint
  const put = (u, l, v, W, H, D, c, key = '') => box(x + u, y + l, z + v, W, H, D, c, 0, 0, 0, key)
  switch (kind) {
    case 'bed':
    case 'bunk':
      for (const t of [-1, 1])
        for (const a of [-1, 1]) put(t * (w / 2 - 0.063), h * 0.5, a * (d / 2 - 0.06), 0.074, h, 0.076, steel)
      for (const l of kind === 'bed' ? [0.36] : [0.34, 1.395]) {
        put(0, l, 0, w, 0.214, d, wood)
        put(0, l + 0.139, 0, w - 0.048, 0.167, d - 0.039, linen)
        put(0, l + 0.245, d * 0.157, w - 0.011, 0.083, d * 0.602, tone)
        put(0, l + 0.287, 0.092, w, 0.057, 0.207, 0x897456)
        put(0, l + 0.279, -d * 0.312, w * 0.78, 0.161, d * 0.233, 0xeee7d9)
      }
      put(0, 0.419, -d * 0.488, w, 0.787, 0.124, 0x63442d)
      break
    case 'sofa':
      put(0, 0.212, 0, w, 0.327, d, 0x643e29)
      for (const t of [-1, 1]) {
        put(t * w * 0.446, 0.486, 0, w * 0.102, 0.549, d, 0x905738)
        put(t * w * 0.201, 0.41, 0.091, w * 0.384, 0.209, d - 0.187, 0xa57450)
        box(x + t * w * 0.199, y + 0.678, z - 0.334, w * 0.376, 0.565, 0.295, 0x8e573d, 0, -0.116)
      }
      box(x + 0.58, y + 0.63, z + 0.068, 0.446, 0.173, 0.539, linen, 0.391, 0, 0.336)
      break
    case 'table':
    case 'desk':
      for (const t of [-1, 1])
        for (const a of [-1, 1]) put(t * w * 0.426, 0.357, a * d * 0.403, 0.091, 0.715, 0.091, cast)
      put(0, 0.696, 0, w, 0.106, d, kind === 'desk' ? steel : wood)
      for (let i = 0; i < 5; i++)
        box(
          x + (random() - 0.5) * w * 0.73,
          y + 0.754 + i * 0.005,
          z + (random() - 0.5) * d * 0.543,
          0.23,
          0.012,
          0.311,
          i % 2 ? linen : 0xe6dba7,
          random() * 0.74,
        )
      if (kind === 'desk') {
        put(-1, 0.35, 0, 0.721, 0.698, 0.993, 0x455042)
        put(0, 0.845, 0, 0.116, 0.198, 0.087, ink)
        put(0, 1.093, 0, 0.83, 0.494, 0.071, ink)
        put(0, 1.098, 0.041, 0.77, 0.427, 0.019, 0x1e4942, 'lit')
        put(0, 0.765, 0.258, 0.551, 0.042, 0.183, ink)
      } else {
        pipe(x + 0.72, y + 0.913, z, 0.105, 0.319, 0x3c5637)
        pipe(x + 0.72, y + 1.12, z, 0.051, 0.151, 0x375837)
      }
      break
    case 'kitchen':
    case 'sink':
    case 'drawers':
      put(0, h / 2, 0, w, h, d, kind === 'kitchen' ? 0xa78a60 : wood)
      put(0, h + 0.026, 0, w + 0.043, 0.067, d + 0.06, linen)
      for (const t of [-1, 1]) {
        const f = kind === 'drawers' ? 1 : -1
        put(
          t * w * 0.255,
          h * 0.538,
          f * d * 0.502,
          w * 0.45,
          h * 0.824,
          0.054,
          kind === 'drawers' ? 0x936748 : tone,
        )
        put(t * 0.143, h * 0.737, f * (d * 0.5 + 0.062), 0.136, 0.069, 0.086, steel)
        if (kind === 'kitchen') pipe(x + t * 0.356, y + h + 0.082, z, 0.523, 0.065, ink)
      }
      if (kind === 'sink') {
        put(0, h + 0.075, 0, 1.338, 0.029, 0.729, steel)
        put(0, h + 0.087, 0, 1.207, 0.024, 0.611, ink)
        pipe(x, y + h + 0.236, z + 0.346, 0.067, 0.381, steel)
        put(0, h + 0.428, 0.14, 0.071, 0.074, 0.447, steel)
      }
      break
    case 'rack':
      for (const t of [-1, 1])
        for (const a of [-1, 1]) put(t * (w / 2 - 0.04), h / 2, a * (d / 2 - 0.04), 0.079, h, 0.078, steel)
      for (let l = 0.25; l < h; l += 0.668) {
        put(0, l, 0, w, 0.082, d, cast)
        for (let j = 0; j < 4; j++) {
          if (random() < 0.23) continue
          const c = (j - 1.5) * 0.216,
            across = w > d,
            tall = 0.24 + 0.17 * random()
          const X = x + (across ? c * w : 0),
            Z = z + (across ? 0 : c * d),
            W = across ? w * 0.19 : 0.62,
            D = across ? 0.58 : d * 0.18,
            Y = y + l + 0.042
          if (random() < 0.63) {
            // Cartons : arêtes franches, adhésif sur le dessus et étiquette.
            b.crisp(X, Y + tall / 2, Z, W, tall, D, [0xa98a60, 0x9e7f57, 0xb39768][j % 3])
            b.crisp(X, Y + tall + 0.001, Z, across ? W : 0.05, 0.002, across ? 0.05 : D, 0xc9b88f)
            b.crisp(X, Y + tall * 0.6, Z, across ? W * 0.4 : W + 0.003, 0.07, across ? D + 0.003 : D * 0.4, 0xe3ddcb)
          } else {
            // Caisses de transport : couvercle débordant et deux sangles.
            put(X - x, Y - y + tall * 0.42, Z - z, W, tall * 0.84, D, 0x51604c)
            put(X - x, Y - y + tall * 0.92, Z - z, W + 0.016, tall * 0.16, D + 0.016, 0x46533f)
            for (const t of [-0.28, 0.28])
              b.crisp(X + (across ? t * W : 0), Y + tall / 2, Z + (across ? 0 : t * D), across ? 0.03 : W + 0.022, tall + 0.004, across ? D + 0.022 : 0.03, 0x2b302c)
          }
        }
      }
      break
    case 'case':
      put(0, h / 2, 0, w, h, d, 0x515e44)
      for (const t of [-1, 1]) put(t * w * 0.364, h / 2, 0, 0.136, h + 0.054, d + 0.07, steel)
      put(0, h * 0.88, 0, w + 0.023, 0.098, d + 0.051, ink)
      break
    case 'drum':
      pipe(x, y + h / 2, z, w, h, 0x8f4a27)
      for (const t of [0.06, 0.43, 0.92]) pipe(x, y + h * t, z, w + 0.026, 0.082, steel)
      break
    case 'vent':
    case 'plant':
      put(0, h / 2, 0, w, h, d, kind === 'vent' ? trimColor : 0x696963, 'steel')
      for (const t of [-1, 1])
        for (let i = 0; i < 7; i++) put(t * w * 0.504, 0.282 + 0.086 * i, 0, 0.076, 0.044, d * 0.72, ink)
      put(0, h, 0, w + 0.062, 0.088, d + 0.058, steel)
      break
    case 'antenna':
      put(0, h * 0.473, 0, w, h * 0.943, d, steel)
      pipe(x, y + 3.095, z, 0.108, 5.25, steel)
      for (let i = 0; i < 7; i++) put(0, 4.117 + i * 0.199, 0, 2.362 - i * 0.21, 0.046, 0.054, ink)
      pipe(x, y + 5.733, z, 0.13, 0.1, 0xff6532, 'lit')
  }
}
const trimColor = 0xaaa79c
function shell(b, o, random) {
  const { x, z, y, w, d, h, kind, site, floor } = o
  const { box, wall, pipe } = b
  const outer = ['outer', 'sill', 'lintel', 'rim'].includes(kind)
  const plaster = outer ? site.coat : floor < 0 ? 0x8a8680 : 0xc9bdab
  if (kind === 'step') {
    box(x, y + h * 0.5, z, w, h, d, 0x988875, 0, 0, 0, 'rough')
    box(x, y + h + 0.003, z + Math.sign(x - site.x) * d * 0.409, w, 0.02, 0.044, brass)
    return
  }
  if (kind === 'floor') {
    box(x, y + h * 0.5, z, w, h, d, 0x6f685c)
    const tile = floor === site.top || floor < 0 ? 'rough' : 'tile'
    b.quad(
      [
        [x - w / 2, y + h + 0.002, z + d / 2],
        [x + w / 2, y + h + 0.002, z + d / 2],
        [x + w / 2, y + h + 0.002, z - d / 2],
        [x - w / 2, y + h + 0.002, z - d / 2],
      ],
      floor === site.top ? 0xb7af9f : floor < 0 ? 0xb7af98 : 0xe2c69f,
      tile,
      w / 3.03,
      d / 3.03,
    )
    return
  }
  if (!outer && !['spine', 'divider', 'inner', 'overdoor'].includes(kind)) return furniture(b, o, random)
  box(x, y + h * 0.5, z, w, h, d, plaster, 0, 0, 0, 'rough')
  if (kind === 'overdoor' || kind === 'lintel') return
  box(x, y + 0.103, z, w + 0.036, 0.204, d + 0.037, cast)
  if (kind === 'spine' || kind === 'inner' || kind === 'divider') {
    if (h > 1.3) box(x, y + 1.102, z, w + 0.034, 0.156, d + 0.038, site.tint)
    if (kind === 'spine' && w > d && floor < site.top) {
      const f = -side(floor)
      sign(b, x, y + 1.746, z + f * 0.165, 3.456, f > 0 ? 0 : pi, floor + 7)
    }
  }
  if (kind !== 'sill') return
  const axis = d > w,
    angle = axis ? (Math.sign(x - site.x) * pi) / 2 : z > site.z ? 0 : pi
  const forward = Math.sin(angle),
    normal = Math.cos(angle)
  const frame = (u, l, n, a, height, depth, color) =>
    box(x + normal * u + forward * n, y + l, z - forward * u + normal * n, a, height, depth, color, angle)
  frame(0, 0.98, 0, 2.825, 0.108, 0.62, 0xddd2bb)
  frame(0, 2.53, 0, 2.686, 0.13, 0.426, 0x847b71)
  for (const t of [-1, 1]) {
    frame(t * 1.225, 1.716, 0, 0.069, 1.46, 0.3, ink)
    if (site.id === 'estate' || site.id === 'farm') {
      frame(t * 1.586, 1.725, 0.201, 0.616, 1.568, 0.083, site.tint)
      for (let i = 0; i < 6; i++) frame(t * 1.586, 1.168 + i * 0.218, 0.254, 0.525, 0.031, 0.028, 0x1e3936)
    }
  }
  if (random() < 0.29)
    decal(b, 'ivy', x + forward * 0.302, y + 2.411, z + normal * 0.302, 2.103, 1.166, angle)
  if (random() < 0.33)
    decal(b, 'rag', x - forward * 0.244, y + 1.991, z - normal * 0.244, 0.831, 1.258, angle + pi, linen)
}
export function parquet(random) {
  return paint(512, 512, (c) => {
    c.fillStyle = '#4b392f'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 16; i++)
      for (let j = -1; j < 3; j++) {
        const x = 256 * j + (i % 3) * 85,
          y = i * 32
        const n = Math.floor(random() * 54 + 143)
        c.fillStyle = 'rgb(' + n + ',' + (n - 7) + ',' + (n - 13) + ')'
        c.fillRect(x, y, 254, 31)
        for (let k = 0; k < 32; k++) {
          c.fillStyle = random() < 0.5 ? '#64463232' : '#ffffff21'
          c.fillRect(x + random() * 153, y + random() * 30, random() * 88, 0.75)
        }
      }
  })
}
export function buildings(b, random, moving = {}) {
  for (const o of objects) if (o.site) shell(moving[part(o)] ?? b, o, random)
  for (const o of slabs) shell(moving[part(o)] ?? b, o, random)
  const { box, pipe, beam } = b
  for (const [i, s] of sites.entries()) {
    const { x, z, top, tint } = s
    const high = rise * top
    for (const d of [-1, 1]) {
      const a = d > 0 ? 0 : pi
      for (const side of [-1, 1]) {
        pipe(x + side * 11.667, high * 0.5, z + d * 10.133, 0.118, high, steel)
        box(x + side * 3.611, 1.398, z + d * 10.061, 0.193, 2.796, 0.251, tint)
        box(x + side * 3.336, 2.197, z + d * 10.21, 0.106, 0.64, 0.116, 0xffdd9b, 0, 0, 0, 'lit')
      }
      box(x, 2.833, z + d * 10.68, 7.828, 0.18, 1.72, tint)
      sign(b, x, 3.262, z + d * 11.492, 4.991, a, i + 2, 0.765)
      for (let k = 0; k <= top; k++) {
        box(x, k * rise + 0.078, z + d * 10.067, 24.348, 0.14, 0.272, k === 0 ? cast : tint)
        box(x + d * 12.071, k * rise + 0.078, z, 0.258, 0.139, 20.391, k === 0 ? cast : tint)
      }
      for (const t of [-1, 1])
        if (i === 0 && d > 0) {
          for (let k = 1; k < top; k++) {
            const u = x + t * 8,
              l = k * rise
            box(u, l, z + 10.484, 4.36, 0.157, 1.269, 0xaea697)
            for (let j = -8; j <= 8; j++) box(u + j * 0.254, l + 0.512, z + 11.043, 0.038, 1, 0.038, ink)
            box(u, l + 1.01, z + 11.043, 4.203, 0.053, 0.065, ink)
            for (const q of [-1, 1]) box(u + q * 2.038, l + 1.01, z + 10.52, 0.053, 0.055, 1.019, ink)
          }
        }
    }
    for (let floor = -1; floor < top; floor++) {
      const y = floor * rise,
        f = side(floor)
      for (const d of [-1, 1]) {
        const v = z + d * 6
        box(x, y + 2.947, v, 2.267, 0.154, 0.416, ink)
        box(x, y + 2.86, v, 2.064, 0.05, 0.255, floor < 0 ? 0xffba70 : 0xffe6b6, 0, 0, 0, 'lit')
        for (const t of [-1, 1]) {
          const u = x + t * 4.28
          for (const q of [-1, 1]) box(u, y + 1.244, v + q * 1.19, 0.28, 2.488, 0.092, wood)
          box(u, y + 2.542, v, 0.322, 0.127, 2.485, wood)
          const id = floor < 0 ? 22 : i === 2 ? 21 : t > 0 ? 15 : 14
          sign(b, u - t * 0.176, y + 2.819, v, 1.94, (-t * pi) / 2, id, 0.319)
        }
      }
      for (const t of [-1, 1]) {
        const u = x + f * 1.18 + t * 0.986
        const rail = (i === 0 && !floor && moving.stairs) || b
        rail.beam(u, y + 0.846, z + f * 3.5, u, y + rise + 0.846, z - f * 3.5, 0.063, brass, 0.063, '', true)
        for (let j = 0; j < 6; j++)
          rail.pipe(
            u,
            y + 0.4 + (rise * (0.5 + j)) / 6,
            z + f * (0.5 - (j + 0.5) / 6) * 7,
            0.039,
            0.873,
            cast,
          )
        // The next landing is signed on the door header, above headroom.
        if (t === -1 && floor === -1) continue
        const next = floor + t
        sign(
          b,
          x + t * f * 1.18,
          y + 2.721,
          z + f * 3.643,
          1.996,
          f > 0 ? 0 : pi,
          next === top ? 10 : 7 + next,
          0.395,
        )
      }
      for (let j = 0; j < 25; j++) {
        const u = (random() - 0.5) * 21,
          v = (random() - 0.5) * 18
        if (Math.abs(u) < 2.57 && Math.abs(v) < 4) continue
        box(x + u, y + 0.011, z + v, 0.214, 0.011, 0.291, j % 3 ? 0xab9d80 : 0xcebcaf, random() * pi)
      }
      for (const t of [-1, 1]) {
        decal(b, 'poster', x + t * 2.455, y + 1.84, z + 1.31, 1.01, 1.463, (t * pi) / 2)
        if (floor < 0)
          for (let j = 0; j < 3; j++)
            beam(
              x + t * (3.46 + j * 0.194),
              y + 2.77,
              z - 9.74,
              x + t * (3.46 + j * 0.194),
              y + 2.77,
              z + 9.74,
              0.116,
              j === 2 ? 0xa64625 : steel,
              0.116,
              '',
              true,
            )
      }
    }
  }
}
