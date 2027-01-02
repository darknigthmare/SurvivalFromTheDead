import { stockShelf } from './shelf-goods.mjs'
import { sign } from './paris-street.mjs'
import { exits } from './earth-program.mjs'
const displays = {
  medical: [0x1b6362, 'FIRST AID'],
  ammo: [0x89523a, 'HARDWARE'],
  supply: [0x515f39, 'GROCERY'],
}
export function openShop(root, b, room, w, h, yaw, tint, economy) {
  const { x, z, local, width, depth, side, fixtures, kind } = room
  const [accent, label] = displays[kind]
  const box = (u, y, d, W, H, D, color, key = '') => {
    const p = local(u, d)
    b.box(p.x, y, p.z, W, H, D, color, yaw, 0, 0, key)
  }
  const floor = (u, start, w, run, tint) => {
    // Meter-scale ceramic tiling continues across the inner threshold.
    const corners = [
      [u - w / 2, start],
      [u + w / 2, start],
      [u + w / 2, start + run],
      [u - w / 2, start + run],
    ].map(([a, d]) => {
      const p = local(a, d)
      return [p.x, 0.07, p.z]
    })
    b.quad(corners, tint, 'tile', w / 4, run / 4, (u - w / 2) / 4, start / 4)
  }
  const plaster = 0xb6aea1,
    steel = 0x323833
  b.wall(
    x,
    (h + 3.45) / 2,
    z,
    w,
    h - 3.45,
    yaw,
    tint,
    'facade',
    Math.max(1, w / 7),
    Math.max(1, (h - 3.45) / 6),
  )
  for (const s of [-1, 1]) {
    box((s * (w + 2.7)) / 4, 1.73, 0, (w - 2.7) / 2, 3.46, 0.22, plaster, 'rough')
    box(s * 1.36, 1.27, -0.12, 0.14, 2.54, 0.18, steel, 'steel')
    box((s * width) / 2, 1.61, depth / 2, 0.17, 3.25, depth, plaster, 'rough')
    box(s * (width / 2 - 0.12), 0.65, depth / 2, 0.08, 1.22, depth, accent)
    box(s * 1.45, 3.07, depth / 2, 0.19, 0.075, 2.3, 0xffe6af, 'lit')
    box(s * 1.36, 0.1, -0.38, 0.22, 0.21, 0.21, 0xc1bba6)
  }
  box(0, 2.98, 0, 3.1, 0.96, 0.26, steel)
  box(0, 3, -0.25, 5.75, 0.78, 0.26, accent)
  const pos = local(0, -0.398)
  sign(
    root,
    pos.x,
    3,
    pos.z,
    yaw,
    4.87,
    label,
    '+',
    kind === 'medical' ? '#104343' : kind === 'ammo' ? '#553021' : '#324128',
  )
  if (room.rear) rearShop(root, room, box, floor, accent, yaw, economy)
  else box(0, 1.6, depth, width, 3.2, 0.18, plaster, 'rough')
  // Adjacent display cases and pilasters break up the blank wall between
  // the shop and party walls. No item protrudes into the entrance.
  const bays = Math.max(1, Math.floor((w / 2 - 1.6) / 2.52))
  const span = (w / 2 - 1.58) / bays
  for (const s of [-1, 1])
    for (let n = 0; n < bays; n++) {
      const u = s * (1.58 + span * (n + 0.5))
      box(u, 1.52, -0.131, span - 0.26, 2.24, 0.08, steel, 'steel')
      box(u, 1.49, -0.181, span - 0.42, 1.89, 0.025, 0x263336)
      box(u, 0.414, -0.18, span - 0.18, 0.166, 0.243, accent)
      box(u, 2.69, -0.177, span - 0.11, 0.166, 0.227, accent)
      const closed = (n + room.i + (s < 0 ? 1 : 0)) % 3 === 0
      if (closed) {
        box(u, 1.49, -0.21, span - 0.41, 1.92, 0.028, 0x615e52, 'steel')
        for (let j = 0; j < 10; j++) box(u, 0.64 + j * 0.187, -0.23, span - 0.44, 0.03, 0.032, 0x383832)
      } else {
        box(u, 1.47, -0.222, 0.048, 1.95, 0.072, 0x635f4d)
        for (const row of [0, 1, 2]) {
          const y = 0.625 + 0.416 * row
          box(u, y, -0.217, span - 0.436, 0.054, 0.084, 0x776b59)
          if (!economy)
            for (let k = -2; k <= 2; k++) {
              const index = (room.i + k + row * 3) % 5
              if (index === 1) continue
              const h = 0.12 + 0.042 * index
              box(
                u + k * (span - 0.67) * 0.167,
                y + 0.024 + h / 2,
                -0.212,
                0.137,
                h,
                0.041,
                [0xb99569, 0xbfa585, 0x65777b, 0x7d6250, 0x6a483d][index],
              )
            }
        }
      }
    }
  box(0, 3.33, depth / 2, width, 0.27, depth, 0x737371, 'rough')
  floor(0, 0, width, depth, 0xc3bcae)
  box(0, 0.034, 0, 2.69, 0.068, 0.107, 0x69716a, 'steel')
  if (!room.rear) box(0, 1.65, depth - 0.14, 1.76, 0.87, 0.065, accent)
  for (const [u, d, W, D, H] of fixtures) box(u, H * 0.5, d, W, H, D, steel, 'steel')
  box(-side * 1.98, 1, 2.65, 1.17, 0.085, 2.73, 0xab9883, 'rough')
  box(-side * 1.97, 1.2, 2.08, 0.54, 0.35, 0.32, 0x454947)
  box(-side * 1.97, 1.24, 1.91, 0.4, 0.18, 0.018, 0x779c8b, 'lit')
  let seed = 8117 + room.i * 977
  const rand = () => (seed = (Math.imul(seed, 48271) >>> 0) % 2147483647) / 2147483647
  for (let row = 0; row < 4; row++) {
    const y = 0.32 + row * 0.46
    box(side * (width / 2 - 0.75), y, depth / 2, 0.2, 0.043, depth - 1.52, 0xa9a59b)
    const shelf = side * (width / 2 - 0.77)
    const put = {
      box: (u, y, v, W, H, D, color) => box(shelf + side * v, y, depth / 2 + u, D, H, W, color),
      crisp(u, y, v, W, H, D, color) {
        const p = local(shelf + side * v, depth / 2 + u)
        b.crisp(p.x, y, p.z, D, H, W, color, yaw)
      },
      pipe(u, y, v, W, H, color) {
        const p = local(shelf + side * v, depth / 2 + u)
        b.pipe(p.x, y, p.z, W, H, color)
      },
    }
    stockShelf(put, { run: depth - 1.6, room: 0.4, y: y + 0.022, kind, rand, fill: economy ? 0.4 : 0.76 })
  }
}

// The exit and its flanking walls share the original edge, even where an
// OSM polygon is not perfectly square to the aisle. Preserve the upper floors.
export function rearExit(root, b, room, x, z, w, h, yaw, tint, tongue = 0) {
  const { offset } = room.rear
  const dx = Math.cos(yaw),
    dz = -Math.sin(yaw)
  const slab = (u, y, v, W, H, D, color, key = '') =>
    b.box(x + dx * u - dz * v, y, z + dz * u + dx * v, W, H, D, color, yaw, 0, 0, key)
  b.wall(
    x,
    (h + 3.45) / 2,
    z,
    w,
    h - 3.45,
    yaw,
    tint,
    'facade',
    Math.max(1, w / 7),
    Math.max(1, (h - 3.45) / 6),
  )
  for (const s of [-1, 1]) {
    const width = w / 2 - 1.5 - s * offset
    const centre = offset + s * (1.5 + width / 2)
    slab(centre, 1.725, 0, width, 3.45, 0.19, tint, 'rough')
    slab(centre, 0.48, 0.121, width, 0.96, 0.095, 0x564f4b)
    slab(offset + s * 1.52, 1.27, 0, 0.136, 2.54, 0.266, 0x3c5451, 'steel')
    slab(offset + s * 1.52, 1.35, 0.143, 0.12, 0.19, 0.018, 0xddb067)
    slab(offset + s * 1.66, 1.77, 0.198, 0.111, 0.522, 0.22, 0x3b4142)
    slab(offset + s * 1.66, 1.77, 0.311, 0.082, 0.448, 0.041, 0xe5cc8e, 'lit')
  }
  slab(offset, 2.971, 0, 3.01, 0.966, 0.23, tint, 'rough')
  slab(offset, 2.98, 0.5, 3.42, 0.172, 1.29, 0x424a48, 'steel')
  slab(offset, 2.863, 0.58, 1.75, 0.084, 0.126, 0xe6ca8b, 'lit')
  const X = x + dx * offset + dz * 0.156,
    Z = z + dz * offset - dx * 0.156
  sign(root, X, 2.84, Z, yaw + Math.PI, 2.12, exits[tongue], '↑', '#185341')
}

const backs = {
  medical: ['TRIAGE', 'SOINS', 'ZORG', 'PFLEGE'],
  supply: ['STOCKROOM', 'RÉSERVE', 'VOORRAAD', 'LAGER'],
  ammo: ['WORKSHOP', 'ATELIER', 'WERKPLAATS', 'WERKSTATT'],
}
export function rearShop(root, room, box, floor, accent, yaw, economy, tongue = 0) {
  const { rear, kind, depth, width, local } = room
  const { left, right, turn, end } = rear
  const run = end - depth
  const broad = right - left
  const centre = (left + right) / 2
  const dim = kind === 'medical' ? 0x668483 : kind === 'supply' ? 0x795b3b : 0x474647
  const paint = kind === 'medical' ? 0xc5c9b8 : kind === 'supply' ? 0x9c9b83 : 0x8e8477
  for (const s of [-1, 1]) {
    box((s * (width + 2.99)) / 4, 1.6, depth, (width - 2.99) / 2, 3.2, 0.195, paint, 'rough')
    box(s * 1.503, 1.3, depth, 0.16, 2.61, 0.26, accent)
    box(s * 1.503, 1.46, depth - 0.141, 0.063, 0.76, 0.019, 0xf5c878)
    if (s === 1 && turn) continue
    const u = s > 0 ? right : left
    box(u, 1.61, depth + run / 2, 0.2, 3.24, run, paint, 'rough')
    box(u - s * 0.112, 0.69, depth + run / 2, 0.085, 1.38, run, dim)
    box(u - s * 0.153, 1.39, depth + run / 2, 0.079, 0.077, run, 0xd4c8ae)
  }
  box(0, 2.925, depth, 3.02, 0.658, 0.218, accent)
  const entry = local(0, depth - 0.122)
  const name = backs[kind][tongue]
  sign(root, entry.x, 2.915, entry.z, yaw, 2.25, name, turn ? '↱' : '↑', '#264c46', exits[tongue])
  floor(centre, depth, broad, run, kind === 'medical' ? 0xb5c4c0 : 0xc2b7a9)
  if (turn) box(right, 0.034, rear.d, 0.107, 0.068, 2.98, 0x69716a, 'steel')
  else box(0, 0.034, end, 2.98, 0.068, 0.107, 0x69716a, 'steel')
  box(centre, 3.33, depth + run / 2, broad, 0.27, run, 0x6e6c63, 'rough')
  if (turn) {
    box(centre, 1.61, end, broad, 3.24, 0.205, paint, 'rough')
    box(centre, 0.69, end - 0.111, broad, 1.38, 0.086, dim)
    box((right + width / 2) / 2, 1.61, depth, right - width / 2, 3.24, 0.205, paint, 'rough')
  }
  for (const p of rear.lights) {
    box(p.u, 3.116, p.d, 1.638, 0.135, 0.313, 0x434646)
    box(p.u, 3.029, p.d, 1.47, 0.062, 0.243, p.color, 'lit')
  }
  for (const [u, d, w, z, h] of rear.fixtures) {
    if (kind === 'medical' && h < 1) {
      box(u, 0.639, d, w, 0.112, z, 0x485453, 'steel')
      box(u, 0.746, d, w - 0.046, 0.154, z - 0.047, 0xcacabd)
      box(u, 0.872, d + 0.779, w - 0.27, 0.12, 0.409, 0x909e91)
      box(u, 0.848, d - 0.253, w - 0.05, 0.054, 0.874, 0x5d7474)
      const wall = Math.sign(u)
      const stand = u + wall * 0.517
      box(stand, 1.43, d + 0.715, 0.039, 1.57, 0.039, 0xb7ae9b)
      box(stand - wall * 0.215, 2.2, d + 0.715, 0.463, 0.039, 0.037, 0xb7ae9b)
      box(stand - wall * 0.371, 1.97, d + 0.715, 0.179, 0.344, 0.076, 0x98babc)
      box(stand - wall * 0.371, 1.99, d + 0.671, 0.136, 0.096, 0.018, 0xe6e1d0)
      box(stand - wall * 0.371, 1.39, d + 0.715, 0.014, 0.821, 0.014, 0xd4e1d7)
      box(u, 0.407, d - z * 0.5, 0.615, 0.07, 0.07, 0x35443d)
      if (!economy)
        for (let k = 0; k < 8; k++)
          box(u + (k - 3.5) * 0.136, 0.871, d - 0.249, 0.035, 0.021, 0.855, 0x6a8180)
      for (const s of [-1, 1]) {
        box(u + s * (w / 2 - 0.042), 0.671, d, 0.045, 0.528, z - 0.12, 0x535f5d)
        for (const t of [-1, 1]) box(u + s * 0.43, 0.302, d + t * 0.788, 0.083, 0.611, 0.084, 0x2d3e40)
      }
    } else if (kind === 'medical' && z < 0.25) {
      box(u, h / 2, d, w, h, z, dim)
      for (let i = 0; i < 10; i++)
        box(u + w * (i / 10 - 0.45), h * 0.524, d, 0.074, h * 0.963, z + 0.042, 0x7e9990)
    } else if (kind === 'supply') {
      for (const s of [-1, 1])
        for (const q of [-1, 1])
          box(u + s * (w / 2 - 0.045), h / 2, d + q * (z / 2 - 0.042), 0.09, h, 0.084, 0x485351, 'steel')
      const levels = h > 1.5 ? 4 : 2
      for (let i = 0; i < levels; i++) {
        box(u, 0.23 + i * 0.58, d, w, 0.064, z, 0x946139)
        const count = economy ? 2 : 3
        for (let j = 0; j < count; j++) {
          const f = (j + i + room.i) % 4
          if (!f) continue
          const X = u + ((j + 0.5) / count - 0.5) * w * 0.847
          const y = 0.27 + i * 0.58 + f * 0.068
          const ww = (w * 0.787) / count,
            H = f * 0.136,
            D = z * 0.78
          box(X, y, d, ww, H, D, [0x84806d, 0x8c603b, 0xc4a778, 0x7e824d][f])
          if (w > 0.85) {
            box(X, y, d, ww * 0.184, H + 0.018, D + 0.016, 0xb69970)
            box(X + ww * 0.288, y, d - D / 2 - 0.014, ww * 0.26, H * 0.36, 0.012, 0xdedbc8)
          }
        }
      }
    } else {
      box(u, h / 2, d, w, h, z, 0x5a5a55, 'steel')
      box(u, h, d, w + 0.036, 0.09, z + 0.045, accent)
      if (z <= w) {
        const door = kind === 'medical' ? 0x92a19c : 0x57534a
        for (let k = 0; k < 3; k++) {
          const X = u + w * ((k + 0.5) / 3 - 0.5)
          box(X, h / 2, d - z / 2 - 0.024, w / 3 - 0.041, h - 0.154, 0.062, door)
          box(X + 0.121, h * 0.515, d - z / 2 - 0.061, 0.036, 0.281, 0.045, 0x342f28)
          for (let slit = 0; slit < 4; slit++)
            box(X, h - 0.227 - slit * 0.057, d - z / 2 - 0.062, w * 0.197, 0.018, 0.014, 0x242a26)
          box(X, h - 0.572, d - z / 2 - 0.06, w * 0.115, 0.105, 0.021, 0xded0ac)
        }
      }
      if (z > w)
        for (let i = 0; i < 5; i++) {
          box(u + w / 2, h * 0.14 + i * 0.196, d, 0.056, 0.145, z - 0.135, 0x544d42)
          box(u + w / 2 + 0.037, h * 0.14 + i * 0.196, d, 0.061, 0.041, z * 0.48, 0xbfb8a2)
        }
    }
  }
}
