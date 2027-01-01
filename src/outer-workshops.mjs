import { equipment,workSigns } from './work-orders-art.mjs'
import * as T from 'three'
import { decal, face } from './city-detail.mjs'
import { circuit, stations, workshops, infirmary, treatedAt } from './outer-port.mjs'
import { paint } from './world-art.mjs'
import { batch } from './world-batch.mjs'
import { distance } from './sim-space.mjs'

const ink = 0x242f32,
  steel = 0x586467,
  brass = 0xd6ac53
// Shared batches keep the 26 sheds on the same material budget. Only
// structural bodies block movement. The clear aisle measures 3.38 metres.
export function workshopShells(b) {
  for (const { x, z, w, h, d, walls, worktops, style, id } of workshops) {
    const tint = [0xa1a097, 0x899899, 0x938a7c, 0x998871][style]
    const trim = [0x845431, 0x3e5855, 0x904637, 0x40516a][style]
    const medical = stations.some((s) => distance(infirmary(s), { x, z }) < 0.1)
    for (const a of walls) b.box(a.x, h / 2, a.z, a.w, h, a.d, tint, 0, 0, 0, 'rough')
    b.box(x, h + 0.1, z, w + 0.45, 0.22, d + 0.45, steel, 0, 0, 0, 'steel')
    b.box(x, 0.005, z, w - 0.6, 0.012, d - 0.6, 0x9b9790, 0, 0, 0, 'rough')
    for (const sign of [-1, 1]) {
      const yaw = sign === 1 ? 0 : Math.PI
      const Z = z + (sign * d) / 2
      b.box(x, (h + 2.72) / 2, Z - sign * 0.15, 3.38, h - 2.72, 0.3, tint, 0, 0, 0, 'rough')
      b.box(x, 3.16, Z, 4.14, 0.185, 0.8, ink)
      b.box(x, 3.82, Z, w + 0.12, 0.93, 0.068, trim)
      b.box(x, 3.78, Z + sign * 0.055, 2.4, 0.076, 0.065, 0xe9d5a3, 0, 0, 0, 'lit')
      decal(b, 'danger', x + 2.19, 1.52, Z + sign * 0.04, 0.56, 0.52, yaw)
      decal(b, 'stains', x - 2.55, 0.9, Z + sign * 0.02, 1.32, 1.77, yaw)
      for (const i of [-1, 1]) {
        b.box(x + 1.764 * i, 1.42, Z, 0.143, 2.84, 0.49, steel)
        for (let j = 0; j < 4; j++) b.box(x + 1.764 * i, 0.32 + j * 0.47, Z, 0.145, 0.198, 0.496, brass)
        if (w > 12) {
          decal(b, 'grille', x + i * w * 0.33, 2.43, Z + sign * 0.04, 2.2, 1.15, yaw)
          decal(b, 'poster', x + i * w * 0.26, 1.23, Z + sign * 0.05, 0.65, 0.95, yaw)
        }
      }
      if (medical) {
        b.box(x, 4.84, Z, 0.93, 0.93, 0.128, 0x24514d)
        for (const side of [0.19, 0.66])
          b.box(x, 4.84, Z, side, 0.1254 / side, 0.145, 0xe9faf1, 0, 0, 0, 'lit')
      }
      // Inside the reveal, the same fluted roller shutter is visible from both aisles.
      const innerZ = Z - 0.32 * sign
      for (const side of [-1, 1]) {
        b.box(x + side * 1.77, 1.365, innerZ, 0.16, 2.73, 0.19, ink)
        for (let j = 0; j < 3; j++) b.box(x + side * 1.77, 0.44 + j * 0.41, innerZ, 0.169, 0.175, 0.21, brass)
      }
      b.box(x, 3.54, innerZ, 1.44, 0.41, 0.145, 0x275958)
      b.box(x, 3.56, innerZ, 0.63, 0.058, 0.151, 0xc3e6bf, 0, 0, 0, 'lit')
      for (const k of [-1, 1])
        b.box(x + k * 0.222, 3.61, innerZ, 0.316, 0.054, 0.152, 0xc3e6bf, 0, 0, k * 0.46, 'lit')
      decal(b, 'tape', x + 2.172, 1.6, innerZ, 0.38, 0.43, yaw + Math.PI)
      decal(b, 'stains', x - 2.37, 1.13, innerZ, 1.38, 2.25, yaw + Math.PI)
      if (w > 12) {
        decal(b, 'spray', x + sign * 3.94, 1.38, innerZ, 2.3, 1.78, yaw + Math.PI)
        decal(b, 'grille', x - sign * 5.5, 2.91, innerZ, 2.67, 1.39, yaw + Math.PI)
        decal(b, 'poster', x - sign * 3.3, 1.56, innerZ, 0.74, 1.22, yaw + Math.PI)
        b.beam(
          x - w * 0.46,
          3.99,
          innerZ - sign * 0.07,
          x + w * 0.46,
          3.99,
          innerZ - sign * 0.07,
          0.117,
          0x964f3a,
          0.117,
          '',
          true,
        )
        b.pipe(x + sign * w * 0.417, 2.013, innerZ - sign * 0.07, 0.12, 4, 0x964f3a)
      }
      const X = x + sign * (w / 2 - 0.15)
      b.box(X, 0.55, z, 0.334, 1.1, d - 0.61, trim)
      b.box(X, 3.82, z, 0.36, 0.93, d, trim)
      for (let j = -1; j < 2; j++) {
        const az = z + j * d * 0.29
        for (const face of [-1, 1])
          decal(
            b,
            'window',
            X + sign * face * 0.17,
            h - 1.42,
            az,
            d * 0.232,
            1.62,
            (sign * face * Math.PI) / 2,
            0xa69e8e,
          )
        b.box(X, h / 2, az - d * 0.13, 0.43, h, 0.2, steel)
      }
      b.box(x + sign * 1.53, 0.014, z, 0.067, 0.006, d - 0.16, brass)
      b.pipe(x + sign * (w / 2 - 0.18), h * 0.5, Z + sign * 0.14, 0.16, h, steel)
    }
    for (let k = -1; k <= 1; k++) {
      const az = z + k * d * 0.29
      b.box(x, h - 1.21, az, w - 0.32, 0.18, 0.15, ink)
      for (const i of [-1, 1]) b.beam(x + i * w * 0.45, h - 1.21, az, x + i * w * 0.25, h, az, 0.12, ink)
      b.pipe(x, h - 1.67, az, 0.05, 0.79, ink)
      b.box(x, h - 2.1, az, 1.67, 0.17, 0.3, steel)
      b.box(x, h - 2.2, az, 1.54, 0.04, 0.22, 0xffe6af, 0, 0, 0, 'lit')
    }
    equipment(b,workshops[id])
    const [bench, rack, ...freight] = worktops
    for (const a of freight) {
      const X = a.x,
        Z = a.z
      for (const i of [-1, 0, 1]) b.box(X, 0.066, Z + i * 0.695, 2.41, 0.133, 0.178, 0x684d33)
      b.box(X, 0.158, Z, 2.4, 0.046, 1.62, 0xa48259)
      const bh = a.h - 0.19
      b.box(X, 0.184 + bh * 0.5, Z, 2.337, bh, 1.567, 0x958268, 0, 0, 0, 'rough')
      for (const s of [-1, 1]) {
        decal(b, 'crate', X, 0.184 + bh * 0.5, Z + s * 0.79, 2.34, bh, s === 1 ? 0 : Math.PI, 0xb99870)
        decal(b, 'crate', X + s * 1.173, 0.184 + bh * 0.5, Z, 1.57, bh, (s * Math.PI) / 2, 0xb99870)
        b.box(X + s * 0.69, 0.184 + bh * 0.5, Z, 0.071, bh + 0.019, 1.596, ink)
      }
      face(
        b,
        [
          [X - 1.11, a.h + 0.008, Z + 0.72],
          [X + 1.11, a.h + 0.008, Z + 0.72],
          [X + 1.11, a.h + 0.008, Z - 0.72],
          [X - 1.11, a.h + 0.008, Z - 0.72],
        ],
        'timber',
        0xb69c7a,
      )
    }
    const boardX = x - w * 0.5 + 0.382
    b.box(boardX, 1.76, bench.z, 0.123, 1.44, bench.d * 0.9, ink)
    for (let j = 0; j <= 9; j++) {
      const Z = bench.z + (j - 4.5) * 0.177
      const len = 0.21 + (j % 4) * 0.061
      b.box(boardX + 0.105, 2.11 - len * 0.5, Z, 0.06, len, 0.031, 0x989891)
      b.box(boardX + 0.105, 2.128, Z, 0.067, 0.088, 0.084, steel)
      b.box(boardX + 0.105, 2.08 - len, Z, 0.073, 0.136, 0.047, j % 3 === 0 ? 0xc4822d : 0x9d4736)
    }
    decal(b, 'poster', boardX + 0.071, 1.83, bench.z - 1.437, 0.642, 0.85, Math.PI / 2)
    b.box(boardX + 0.16, 2.56, bench.z, 0.56, 0.14, bench.d * 0.93, steel)
    b.box(boardX + 0.23, 2.48, bench.z, 0.18, 0.042, 2.38, 0xffdf99, 0, 0, 0, 'lit')
    // Hose reel and fire canister by the north entrance.
    const ax = x - 2.224,
      az = z - d / 2 + 0.496
    b.pipe(ax, 1.02, az, 0.23, 0.62, 0xa63727)
    b.pipe(ax, 1.34, az, 0.154, 0.102, 0xa63727)
    b.pipe(ax, 1.445, az, 0.063, 0.106, ink)
    b.box(ax + 0.014, 1.503, az, 0.229, 0.04, 0.05, brass)
    b.pipe(ax, 1.16, az, 0.234, 0.118, 0xddcb99)
    b.beam(ax - 0.168, 1.441, az, ax - 0.13, 0.752, az, 0.031, ink)
    b.beam(ax - 0.168, 1.441, az, ax, 1.441, az, 0.037, ink)
    decal(b, 'danger', ax, 1.943, az - 0.18, 0.43, 0.423, 0)
    for (let j = 0; j < 3; j++) {
      const u = x + (((id + j) % 3) - 1) * 1.95,
        v = z + (j - 1) * d * 0.277
      face(
        b,
        [
          [u - 0.34, 0.022, v + 0.27],
          [u + 0.44, 0.022, v + 0.19],
          [u + 0.39, 0.022, v - 0.32],
          [u - 0.42, 0.022, v - 0.24],
        ],
        j === 1 ? 'paper' : 'stains',
        0x96948f,
      )
    }
    b.box(bench.x, 0.43, bench.z, 0.91, 0.85, bench.d - 0.08, trim, 0, 0, 0, 'steel')
    b.box(bench.x, 0.91, bench.z, 1.04, 0.12, bench.d, 0x916d4a, 0, 0, 0, 'rough')
    for (let i = -1; i <= 1; i++) {
      const t = bench.z + i * bench.d * 0.31
      b.box(bench.x + 0.466, 0.56, t, 0.036, 0.4, bench.d * 0.285, steel)
      b.box(bench.x + 0.5, 0.65, t, 0.052, 0.055, 0.32, ink)
      if (i&&(!medical || i < 1)) b.pipe(bench.x - 0.19, 1.1, t, 0.139, 0.26, i === 0 ? brass : ink)
    }
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        b.box(rack.x + i * 0.46, 1.225, rack.z + j * (rack.d * 0.5 - 0.04), 0.068, 2.45, 0.08, trim)
    for (let i = 0; i < 4; i++) {
      const y = 0.1 + i * 0.754
      b.box(rack.x, y, rack.z, 1.04, 0.087, rack.d, steel)
      if (i < 3)
        for (let k = -1; k <= 1; k++) {
          const az = rack.z + k * rack.d * 0.306
          const color = [0x7d7868, 0x8c7657, 0x5d6453, 0x423e34][(id + i + k + 1) % 4]
          const height = 0.34 + ((id + i + k + 1) % 3) * 0.131
          b.box(rack.x, y + 0.045 + height / 2, az, 0.86, height, rack.d * 0.289, color, 0, 0, 0, 'rough')
          b.box(rack.x - 0.434, y + 0.185, az, 0.015, 0.136, 0.214, 0xcac0a4)
        }
    }
  }
}
// A single dynamic point light follows the nearest powered fixture. Far
// pools remain independent of graphics quality and use one draw per street.
export function poweredDistrict(group) {
  const signs=workSigns(group)
  const light = new T.PointLight(0xffda8b, 0, 15, 2)
  group.add(light)
  const glow = paint(64, 64, (c) => {
    const radial = c.createRadialGradient(32, 32, 1, 32, 32, 32)
    radial.addColorStop(0, '#ffdea6b0')
    radial.addColorStop(0.51, '#fed68362')
    radial.addColorStop(1, '#eed99c00')
    c.fillStyle = radial
    c.fillRect(0, 0, 64, 64)
  })
  const pools = new T.MeshBasicMaterial({
    map: glow,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    opacity: 0.39,
  })
  const controls = stations.map((s) => {
    const { x, z } = s
    const lamps = new T.Group()
    const frame = batch(group, {}),
      lit = batch(lamps, {})
    const targets = []
    for (const i of [-1, 0, 1]) {
      const X = x + 16 * i,
        Z = z + 20
      targets.push({ x: X, z: Z })
      frame.beam(x, 4.1, z - 1, X, 6.6, Z, 0.035, ink)
      if (i < 1) frame.beam(X, 6.6, Z, x + 16 * (i + 1), 6.6, Z, 0.02, ink)
      frame.box(X, 6.56, Z, 1.35, 0.18, 0.54, ink)
      lit.box(X, 6.46, Z, 1.28, 0.05, 0.51, 0xffe7be, 0, 0, 0, 'lit')
    }
    for (const t of [-6.4, 6.4]) {
      targets.push({ x, z: z + t })
      frame.beam(x - 8.42, 5.6, z + t, x + 8.42, 5.6, z + t, 0.035, ink)
      frame.box(x, 5.57, z + t, 1.35, 0.18, 0.54, ink)
      lit.box(x, 5.47, z + t, 1.28, 0.05, 0.51, 0xffe7be, 0, 0, 0, 'lit')
    }
    const pool = new T.InstancedMesh(new T.PlaneGeometry(14, 14).rotateX(-Math.PI / 2), pools, targets.length)
    targets.forEach((v, i) => pool.setMatrixAt(i, new T.Matrix4().makeTranslation(v.x, 0.056, v.z)))
    lamps.add(pool)
    group.add(lamps)
    const cabinet = infirmary(s)
    const X = cabinet.x - 2.78
    frame.box(X, 1.59, z, 0.19, 1.24, 1.03, 0x2d594d)
    frame.box(X + 0.108, 1.58, z, 0.08, 1.12, 0.93, 0xe3e1d7)
    for (const w of [0.17, 0.62]) frame.box(X + 0.17, 1.63, z, 0.06, w, 0.1054 / w, 0x26796a)
    const led = new T.Mesh(new T.BoxGeometry(0.8, 0.21, 0.05), new T.MeshBasicMaterial())
    const med = new T.Mesh(new T.BoxGeometry(0.065, 0.147, 0.91), new T.MeshBasicMaterial())
    group.add(led, med)
    led.position.set(x, 1.92, z - 1.08)
    med.position.set(X + 0.18, 2.27, z)
    lit.flush()
    frame.flush()
    return { s, targets, lamps, med, led }
  })
  return (g) => {
    signs(g)
    let nearest = 22
    light.intensity = 0
    const room =
      g?.phase === 'ground' &&
      g.player &&
      workshops.find((r) => Math.abs(g.player.x - r.x) < r.w / 2 && Math.abs(g.player.z - r.z) < r.d / 2)
    if (room) {
      light.color.setHex(0xffe6be)
      light.position.set(room.x, room.h - 2.4, room.z)
      light.intensity = 105
    }
    for (const { s, targets, lamps, med, led } of controls) {
      const mode = circuit(g, s.mark)
      lamps.visible = mode === 'lights'
      const care = mode === 'clinic' && g.player && !treatedAt(g, s)
      med.material.color.setHex(care ? 0x77ffd2 : 0x372c22)
      led.material.color.setHex(
        mode === 'clinic' ? 0x77ffd2 : mode === 'depot' ? 0x70caff : mode === 'lights' ? 0xffc073 : 0x372c22,
      )
      if (!g?.player || !(care || lamps.visible) || (room && !care)) continue
      for (const pt of care ? [infirmary(s)] : targets) {
        const dist = distance(pt, g.player)
        if (dist >= nearest) continue
        nearest = dist
        light.color.setHex(care ? 0xaeffe4 : 0xffcd86)
        light.position.set(pt.x, care ? 3.4 : 5, pt.z)
        light.intensity = (care ? 30 : 156) * Math.min(1, (22 - dist) / 4)
      }
    }
  }
}
