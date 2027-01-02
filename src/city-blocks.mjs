import { safetyDeck } from './terrace-art.mjs'
import { terraces } from './terraces.mjs'
import { bunker } from './world-layout.mjs'
import { decal, face } from './city-detail.mjs'
import { carved, genoise, relief } from './city-facade.mjs'

const ink = 0x20262a,
  stone = 0xbdb9aa,
  zinc = 0x777e7a
const halfPi = Math.PI / 2

// Repère tangent à chaque mur. u est mesuré depuis le milieu de la façade
// et n vers l'extérieur, ce qui aligne baies, corniches, balcons et trottoir.
function front(b, { x, z, w, d }, side) {
  const yaw = side * halfPi,
    dx = Math.sin(yaw),
    dz = Math.cos(yaw)
  const width = side % 2 ? d : w
  const depth = side % 2 ? w : d
  const at = (u, y, n) => [x + dx * (depth / 2 + n) + dz * u, y, z + dz * (depth / 2 + n) - dx * u]
  const box = (u, y, n, w, h, d, c, rx = 0, rz = 0, key = '') =>
    b.box(...at(u, y, n), w, h, d, c, yaw, rx, rz, key)
  const mark = (key, u, y, n, w, h, tint) => decal(b, key, ...at(u, y, n), w, h, yaw, tint)
  return { at, box, mark, width, yaw }
}

function pavement(b, front, random) {
  const { at, box, width } = front
  const count = Math.ceil(width / 1.6)
  const depth = 1.45
  for (let i = 0; i < count; i++) {
    const u = (i / count - 0.5) * width,
      w = width / count
    const slab = i % 2 ? 0xa9a59f : 0xb8b7ae
    face(
      b,
      [at(u, 0.071, depth), at(u + w, 0.071, depth), at(u + w, 0.071, 0), at(u, 0.071, 0)],
      'stone',
      slab,
    )
    box(u + w * 0.5, 0.047, depth + 0.065, w - 0.014, 0.094, 0.164, random() < 0.24 ? 0x857f73 : stone)
  }
  {
    const u = width * 0.5
    face(
      b,
      [
        at(u - 0.004, 0.071, depth + 0.151),
        at(u + depth + 0.08, 0.071, depth + 0.151),
        at(u + depth + 0.08, 0.071, 0),
        at(u - 0.004, 0.071, 0),
      ],
      'stone',
      0xb7b4ab,
    )
    box(u + 0.77, 0.041, depth + 0.068, 1.58, 0.079, 0.153, stone)
  }
}

function roof(b, { x, z, w, d, h }, random) {
  const rise = Math.min(1.34, d * 0.104)
  const rows = Math.ceil((d + 0.6) / 8),
    cols = Math.ceil((w + 0.6) / 4)
  for (const s of [-1, 1]) {
    const p = (u, v) => [
      x + s * (u / cols - 0.5) * (w + 0.55),
      h + 0.19 + rise * (v / rows),
      z + s * (d / 2 + 0.28) * (1 - v / rows),
    ]
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        face(b, [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], 'roof', 0xf3dbba)
      }
    const e = x + (s * w) / 2
    b.quad(
      [
        [e, h, z + (s * d) / 2],
        [e, h, z - (s * d) / 2],
        [e, h + 0.19, z - (s * d) / 2],
        [e, h + rise + 0.19, z],
      ],
      stone,
      'rough',
    )
    b.quad(
      [
        [e, h, z + (s * d) / 2],
        [e, h + rise + 0.19, z],
        [e, h + 0.19, z + (s * d) / 2],
        [e, h + 0.19, z + (s * d) / 2],
      ],
      stone,
      'rough',
    )
    // Petit faîtage et lots de conduits en terre cuite.
    const u = x + w * (random() * 0.68 - 0.34),
      v = z + s * d * 0.32
    b.box(u, h + 1.23, v, 0.82, 1.48, 0.93, 0xd1b391, 0, 0, 0, 'rough')
    b.box(u, h + 1.99, v, 1.04, 0.13, 1.09, 0xb97856)
    for (const k of [-1, 1]) {
      b.pipe(u + k * 0.22, h + 2.21, v, 0.23, 0.47, 0x885444)
      b.pipe(u + k * 0.22, h + 2.47, v, 0.32, 0.11, 0x633f32)
    }
  }
  b.box(x, h + rise + 0.195, z, w + 0.65, 0.139, 0.174, 0xb87552)
  b.pipe(x, h + 2, z, 0.046, 4, zinc)
  b.beam(x - 1.6, h + 3.68, z, x + 1.4, h + 3.68, z, 0.044, zinc)
  for (let j = 0; j < 6; j++) b.box(x - 1.4 + j * 0.48, h + 3.67, z, 0.03, 0.044, 1.41 - 0.155 * j, ink)
}

export function building(b, obstacle, random) {
  const { x, z, w, d, h, style } = obstacle
  const terrace = terraces.find((t) => t.box === obstacle)
  const plaster = [0xf1d1b3, 0xeccba3, 0xf6ebdf, 0xe5b098][style]
  const awning = [0x944f41, 0x345551, 0x47535d, 0x95764e][style]
  b.box(x, h / 2, z, w, h, d, plaster, 0, 0, 0, 'rough')
  const eave = carved() ? 1.1 : 0.52
  if (!terrace) b.box(x, h + 0.03, z, w + eave, 0.16, d + eave, 0xc0ad94)
  b.box(x, h - 0.16, z, w + 0.28, 0.23, d + 0.28, 0x88755e)
  b.box(x, 0.26, z, w + 0.1, 0.49, d + 0.1, 0x736d63)
  for (let side = 0; side < 4; side++) {
    const wall = front(b, obstacle, side)
    const { at, box, mark, width, yaw } = wall
    const columns = Math.round(width / 3)
    const bay = width / columns
    const shop = side === 0 || side === 1
    pavement(b, wall, random)
    const deep = carved() && (h - 3) % 3 === 0
    if (deep) {
      relief(b, at, { width, height: h, base: 3, columns, tint: plaster })
      // Chaînes d'angle : elles ferment le relief entre deux façades.
      for (const s of [-1, 1])
        for (let y = 3.24; y < h - 0.7; y += 0.46)
          box(s * (width / 2 - (Math.round(y / 0.46) % 2 ? 0.13 : 0.2)), y + 0.2, 0.085, Math.round(y / 0.46) % 2 ? 0.66 : 0.52, 0.4, 0.2, 0xcbbd9f, 0, 0, 'rough')
      if (!terrace) genoise(b, at, width, h)
    } else b.wall(...at(0, (h + 3) / 2, 0.019), width, h - 3, yaw, plaster, 'facade', columns / 2, (h - 3) / 6)
    b.wall(...at(0, 1.56, 0.022), width, 3.06, yaw, plaster, 'rough', width / 3, 1)
    box(0, 3.04, 0.07, width + 0.31, 0.23, 0.29, 0xcdbea5)
    box(0, 2.88, 0.074, width + 0.28, 0.08, 0.23, 0x8e7c6a)
    for (let i = 0; i < columns; i++) {
      const along = (i + 0.5 - columns / 2) * bay
      const window = shop ? random() > 0.32 : random() > 0.71
      box(along, 1.34, 0.067, bay * 0.815, 2.59, 0.099, window ? 0x353838 : 0x736554)
      mark(
        window ? 'window' : 'shutter',
        along,
        1.31,
        0.127,
        bay * 0.75,
        2.38,
        random() > 0.45 ? 0xdbcdb3 : 0xb6b8af,
      )
      if (window) {
        box(along, 1.26, 0.15, 0.058, 2.35, 0.043, zinc)
        box(along, 1.9, 0.15, bay * 0.77, 0.073, 0.043, zinc)
        if (random() > 0.57) {
          for (const s of [-1, 1])
            box(
              along,
              s * 0.224 + 1.29,
              0.19 + s * 0.027,
              bay * 0.801,
              0.21,
              0.046,
              0x9f7756,
              0,
              s * 0.241,
              'rough',
            )
        }
      }
      if (random() < 0.18) mark('poster', along - 0.52, 1.47, 0.238, 0.49, 0.68, 0xe2ddd1)
      if (!window && random() < 0.31) mark('spray', along, 1.03, 0.162, 1.9, 1.16)
      for (let y = 3; y < h; y += 3) {
        const shade = random()
        // Des moulures en relief doublent le pourtour des ouvertures photographiées.
        box(along, y + 0.415, 0.103, bay * 0.531, 0.085, 0.206, stone)
        if (shade < 0.17)
          mark('rag', along, y + 1.835, deep ? 0.165 : 0.042, bay * 0.274, 1.29, shade < 0.095 ? 0xa29580 : 0x687470)
        if (shade > 0.87) {
          const u = along + bay * 0.39
          box(u, y + 0.82, 0.197, 0.62, 0.49, 0.35, 0xc8bfab, 0, 0, 'rough')
          mark('vents', u, y + 0.82, 0.39, 0.45, 0.45)
          box(u, y + 0.512, 0.194, 0.69, 0.067, 0.41, ink)
        }
      }
    }
    // Le sas possède sa propre enseigne et son auvent.
    const customs = side === 0 && x === bunker.x && Math.abs(z + d / 2 - bunker.z) < 2
    if (shop && !customs) {
      const size = width * (style === 2 ? 0.75 : 0.54)
      box(0, 2.8, 0.69, size, 0.107, 1.38, awning, 0.303, 0, 'rough')
      box(0, 2.51, 1.33, size, 0.24, 0.046, awning)
      box(0, 2.79, 1.32, Math.min(5.42, size), 0.57, 0.087, ink)
      b.label(...at(0, 2.79, 1.377), Math.min(4.39, size), yaw, style === 3 ? 5 : style)
      for (const s of [-1, 1])
        b.beam(...at(s * size * 0.49, 2.21, 0.087), ...at(s * size * 0.49, 2.52, 1.31), 0.045, ink)
    }
    for (let y = 3.37; y < h - 1 && (!terrace || side < 2); y += 6) {
      const count = Math.min(3, columns - 1),
        len = bay * count - 0.24
      const u = (columns - count) * 0.5 * bay * (random() > 0.5 ? 1 : -1)
      box(u, y, 0.44, len, 0.147, 0.96, stone)
      box(u, y + 0.94, 0.89, len, 0.057, 0.04, ink)
      for (let i = 0; i < count; i++) {
        const along = u + ((i + 0.5) / count - 0.5) * len
        mark('iron', along, y + 0.51, 0.89, len / count, 0.89)
        if (random() > 0.72)
          mark('rag', along, y + 0.46, 0.93, 0.87, 1.04, random() > 0.5 ? 0x93aeb3 : 0xe1d6b3)
      }
      for (const s of [-1, 1]) {
        const off = u + (s * len) / 2
        decal(b, 'iron', ...at(off, y + 0.5, 0.45), 0.875, 0.89, yaw + s * halfPi)
        b.beam(...at(off, y - 0.53, 0.05), ...at(off, y - 0.11, 0.8), 0.079, zinc)
      }
      if (random() > 0.37) mark('ivy', u + len * 0.28, y - 0.61, 0.95, 2.04, 1.36)
    }
    b.pipe(...at(width / 2 - 0.18, h / 2, 0.095), 0.138, h, zinc)
    if (random() > 0.32) mark('ivy', width / 2 - 1.3, h - 1.84, 0.186, 2.47, 3.83)
  }
  if (terrace) safetyDeck(b, terrace)
  else roof(b, obstacle, random)
}

export function hangar(b, o, random) {
  const { x, z, w, d, h, style } = o
  const color = [0x89a1a1, 0x9a9d8a, 0xac9f92][style % 3]
  b.box(x, h / 2, z, w, h, d, color)
  for (let side = 0; side < 4; side++) {
    const { at, box, mark, width, yaw } = front(b, o, side)
    b.wall(...at(0, h / 2 + 1, 0.015), width, h - 2, yaw, color, 'steel', width / 4, 1)
    b.wall(...at(0, 1, 0.022), width, 2, yaw, 0xc4b49f, 'rough', width / 3, 0.75)
    for (let j = 0; j < 8; j++) {
      const u = ((j - 3.5) * width) / 8
      box(u, h - 1.5, 0.04, width / 8, 1.29, 0.074, ink)
      mark('window', u, h - 1.5, 0.1, width / 8 - 0.14, 1.119, random() < 0.23 ? 0xa9987e : 0x637687)
      box(u, h - 1.5, 0.134, 0.042, 1.29, 0.038, zinc)
    }
    for (let j = 0; j <= 4; j++) box((j / 4 - 0.5) * width, h / 2, 0.081, 0.14, h, 0.2, zinc)
    if (side === 0 || side === 3) {
      box(0, 2.25, 0.126, 6.943, 4.52, 0.225, ink)
      mark('shutter', 0, 2.17, 0.251, 6.65, 4.34, 0x989d99)
      b.wall(...at(0, 0.35, 0.266), 6.6, 0.29, yaw, 0xac9f92, 'caution', 7)
      b.label(...at(0, 4.91, 0.236), 4.45, yaw, style === 1 ? 4 : 1)
      box(0, 5.46, 0.75, 7.8, 0.132, 1.55, 0x97867b, 0.122, 0, 'steel')
      mark('danger', -2.67, 1.46, 0.281, 0.75, 0.73)
      mark('spray', 1.45, 1.52, 0.271, 3.48, 2.32)
      for (const s of [-1, 1]) {
        b.beam(...at(s * 3.47, 4.64, 0.15), ...at(s * 3.47, 5.21, 1.42), 0.095, zinc)
        b.pipe(...at(s * 3.62, 0.49, 0.283), 0.16, 0.98, 0xd29942)
        box(s * 3.47, 4.9, 0.245, 0.21, 0.17, 0.13, 0xffc383, 0, 0, 'lit')
      }
    } else
      for (let j = -1; j < 2; j++) {
        box(j * 2.15, 1.19, 0.14, 1.79, 1.17, 0.24, 0x4d5656)
        mark('grille', j * 2.15, 1.19, 0.28, 1.71, 1.1)
      }
  }
  const terrace = terraces.find((t) => t.box === o)
  if (terrace) return safetyDeck(b, terrace)
  for (const s of [-1, 1]) {
    const xx = x + s * w * 0.25
    b.box(xx, h + 0.83, z, w * 0.54, 0.2, d + 0.7, 0xa7a19a, 0, 0, -s * 0.13, 'steel')
    b.pipe(xx, h + 1.4, z, 0.84, 2, stone)
    b.pipe(xx, h + 2.42, z, 1.1, 0.19, zinc)
    for (let j = -2; j < 3; j++)
      b.box(xx, h + 0.93, z + j * d * 0.196, w * 0.537, 0.13, 0.12, 0x64615c, 0, 0, -s * 0.13)
  }
  b.box(x, h + 1.56, z, 0.27, 0.25, d + 0.81, zinc)
}
