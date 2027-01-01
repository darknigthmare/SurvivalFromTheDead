import { sign } from './paris-street.mjs'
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
  box(0, 1.6, depth, width, 3.2, 0.18, plaster, 'rough')
  box(0, 3.33, depth / 2, width, 0.27, depth, 0x737371, 'rough')
  box(0, 0.035, depth / 2, width, 0.07, depth, 0xa69d91, 'tile')
  box(0, 1.65, depth - 0.14, 1.76, 0.87, 0.065, accent)
  for (const [u, d, W, D, H] of fixtures) box(u, H * 0.5, d, W, H, D, steel, 'steel')
  box(-side * 1.98, 1, 2.65, 1.17, 0.085, 2.73, 0xab9883, 'rough')
  box(-side * 1.97, 1.2, 2.08, 0.54, 0.35, 0.32, 0x454947)
  box(-side * 1.97, 1.24, 1.91, 0.4, 0.18, 0.018, 0x779c8b, 'lit')
  for (let row = 0; row < 4; row++) {
    const y = 0.32 + row * 0.46
    box(side * (width / 2 - 0.75), y, depth / 2, 0.2, 0.043, depth - 1.52, 0xa9a59b)
    for (let n = 0; n < (economy ? 4 : 9); n++) {
      const k = n + row * 13 + room.i
      if (k % 5 === 1) continue
      const c =
        kind === 'medical'
          ? [0xd6d0bc, 0x659393, 0xb4bbb4]
          : kind === 'ammo'
            ? [0x87836c, 0x433f35, 0x825c40]
            : [0xcfbfa1, 0x995942, 0x88793b]
      const h = 0.14 + 0.029 * (k % 6)
      box(
        side * (width / 2 - 0.76),
        y + h / 2 + 0.02,
        1.36 + ((depth - 2.72) * n) / (economy ? 3 : 8),
        0.19,
        h,
        0.34,
        c[k % 3],
      )
    }
  }
}
