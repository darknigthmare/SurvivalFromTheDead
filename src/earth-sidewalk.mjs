import * as T from 'three'
import { batch } from './world-batch.mjs'
import { streetPlan } from './earth-light-plan.mjs'
import { gallery } from './earth-altitude.mjs'

const sides = [-1, 1]
const metal = 0x41494b
function standard(b, lit, p, key) {
  const { x, y, z, mast: h, sign, dx, dz, light, seed, width } = p
  const head = width > 2 ? 0.88 : 0.51
  const a = -Math.atan2(dz, dx)
  const { x: X, y: H, z: Z } = light
  const iron = key === 'berlin' ? 0x335143 : key === 'monaco' ? 0x444541 : metal
  b.pipe(x, y + h / 2 - 0.045, z, width > 2 ? 0.125 : 0.092, h + 0.26, iron)
  b.pipe(x, y + 0.24, z, 0.258, 0.58, iron)
  b.pipe(x, y + 0.56, z, 0.17, 0.19, 0x656765)
  b.beam(x, H - 0.8, z, X, H + 0.083, Z, 0.056, iron)
  b.beam(x, H + 0.071, z, X, H + 0.084, Z, 0.084, iron)
  b.box(X, H + 0.073, Z, 0.38, 0.16, head, 0x31383e, a)
  // The lens is a separate, breakable instance in street-utilities-art.
  if (seed % 4 === 0) {
    // Weathered evacuation placard on the inside of a roadside mast.
    b.box(x + sign * dz * 0.106, y + 1.66, z - sign * dx * 0.106, 0.356, 0.462, 0.056, 0xd3c7ac, a)
    b.box(x + sign * dz * 0.14, y + 1.77, z - sign * dx * 0.14, 0.328, 0.107, 0.016, 0x883321, a)
    for (let i = 0; i < 3; i++)
      b.box(
        x + sign * dz * 0.14,
        y + 1.665 - i * 0.054,
        z - sign * dx * 0.14,
        0.225 - i * 0.018,
        0.022,
        0.02,
        0x4a4540,
        a,
      )
  }
}

function furniture(b, p, map, key, economy) {
  const { x, z, dx, dz, sign, seed, furniture: s } = p
  const a = -Math.atan2(dz, dx)
  const X = x + dx * s * 1.56,
    Z = z + dz * s * 1.56,
    Y = map.ground?.(X, Z) ?? 0.016
  const box = (u, h, d, w, H, D, c, tilt = 0, roll = 0) =>
    b.box(X + u * dx - sign * d * dz, Y + h, Z + u * dz + sign * d * dx, w, H, D, c, a, tilt * sign, roll)
  const pipe = (u, h, d, w, H, c) =>
    b.pipe(X + u * dx - sign * d * dz, Y + h, Z + u * dz + sign * d * dx, w, H, c)
  const type = (seed >>> 8) % 8
  if (type < 2 || (key === 'berlin' && type === 3)) {
    // Slatted public benches. The backrest faces away from the carriageway.
    for (const n of sides) {
      for (const d of sides) box(0.64 * n, 0.193, d * 0.19, 0.074, 0.476, 0.074, metal)
      box(0.64 * n, 0.37, 0, 0.086, 0.084, 0.5, metal)
      box(0.64 * n, 0.587, 0.242, 0.067, 0.69, 0.067, metal, 0.136)
    }
    const timber = key === 'berlin' ? 0x6a4836 : 0x906649
    const n = economy ? 2 : 4
    for (let i = 0; i < n; i++) box(0, 0.448, ((i + 0.5) / n - 0.5) * 0.49, 1.77, 0.062, 0.46 / n, timber)
    for (const h of [0.64, 0.795]) box(0, h, 0.206 + 0.136 * (h - 0.52), 1.77, 0.138, 0.047, timber, 0.136)
  } else if (type === 2 || (key === 'nyc' && type === 3)) {
    const c = key === 'nyc' ? 0x994535 : 0x956b32
    pipe(0, 0.31, 0, 0.232, 0.72, c)
    for (const h of [0.05, 0.286, 0.59]) pipe(0, h, 0, 0.305, 0.068, metal)
    pipe(0, 0.712, 0, 0.106, 0.114, metal)
    box(0, 0.433, 0, 0.438, 0.116, 0.147, metal)
    for (const n of sides) box(0.23 * n, 0.433, 0, 0.056, 0.161, 0.161, c)
  } else if (type === 4) {
    // Abandoned hand truck with a loose container, below the sight line.
    for (const n of sides) {
      box(n * 0.21, 0.515, 0.1, 0.036, 1.11, 0.034, metal, 0.13)
      box(n * 0.21, 1.045, 0.22, 0.036, 0.034, 0.14, metal)
      box(n * 0.247, 0.092, 0.146, 0.087, 0.185, 0.17, 0x222621)
    }
    box(0, 0.085, -0.105, 0.478, 0.02, 0.47, 0x8c4a24)
    box(0, 0.296, -0.1, 0.414, 0.376, 0.39, 0x997034)
    box(0, 0.296, -0.1, 0.084, 0.38, 0.395, 0xb7ae8f)
    for (let n = 0; n < 3; n++) box(0, 0.46 + n * 0.222, 0.092 + n * 0.031, 0.45, 0.042, 0.041, metal, 0.13)
  } else if (type === 5) {
    // Orange lane markers and a fallen warning board.
    for (const n of sides) {
      box(0.704 * n, 0.032, 0, 0.299, 0.068, 0.299, 0x313130)
      pipe(0.704 * n, 0.196, 0, 0.168, 0.298, 0x913614)
      pipe(0.704 * n, 0.372, 0, 0.106, 0.118, 0xf6d8b8)
      pipe(0.704 * n, 0.479, 0, 0.067, 0.116, 0xb94f19)
    }
    box(0, 0.064, 0, 0.737, 0.055, 0.427, 0x955124)
    box(0, 0.095, 0, 0.643, 0.009, 0.311, 0xcbbb9e)
    for (let i = -1; i <= 1; i++) box(i * 0.168, 0.102, 0, 0.082, 0.01, 0.305, 0x883722)
  } else {
    const tone = key === 'utrecht' ? 0x33565c : key === 'nyc' ? 0x3c4748 : 0x395149
    pipe(0, 0.39, 0, 0.52, 0.86, tone)
    pipe(0, 0.816, 0, 0.554, 0.061, 0x242a26)
    pipe(0, 0.852, 0, 0.418, 0.016, 0x181918)
    if (!economy)
      for (let j = 0; j < 7; j++) {
        const d = (j * 2 * Math.PI) / 7
        box(0.241 * Math.cos(d), 0.36, 0.241 * Math.sin(d), 0.066, 0.716, 0.066, metal)
      }
  }
  if (!economy) {
    for (let i = 0; i < 4; i++) {
      const u = (((seed >>> (2 * i)) % 13) - 6) * 0.14,
        d = i % 2 ? 0.377 : -0.392
      const up = map.ground?.(X + u * dx - sign * d * dz, Z + u * dz + sign * d * dx) ?? 0.016
      box(
        u,
        up - Y + 0.021,
        d,
        0.122 + i * 0.029,
        0.013,
        0.141,
        i === 1 ? 0x746e57 : 0xb6ab95,
        0,
        (i - 1) * 0.067,
      )
    }
  }
}

function furnishings(group, plan, map, key, economy) {
  const cells = new Map()
  for (const p of plan) {
    if (!p.furniture) continue
    const x = Math.floor(p.x / 64) * 64 + 32,
      z = Math.floor(p.z / 64) * 64 + 32
    const id = x + z * 1024
    if (!cells.has(id)) cells.set(id, { x, z, items: [] })
    cells.get(id).items.push(p)
  }
  return (g) => {
    for (const cell of cells.values()) {
      const { x, z } = cell
      const near =
        g.phase === 'earth' &&
        Math.abs(g.player.x - x) < (economy ? 82 : 108) &&
        Math.abs(g.player.z - z) < (economy ? 82 : 108)
      if (near && !cell.mesh) {
        const root = (cell.mesh = new T.Group())
        root.position.set(x, 0, z)
        root.name = 'Terre · trottoir'
        group.add(root)
        const tools = batch(root, {})
        const b = {
          box: (u, y, v, ...args) => tools.box(u - x, y, v - z, ...args),
          pipe: (u, y, v, ...args) => tools.pipe(u - x, y, v - z, ...args),
        }
        for (const p of cell.items) furniture(b, p, map, key, economy)
        tools.flush()
        for (const mesh of root.children) mesh.castShadow = false
        delete cell.items
      }
      if (cell.mesh) cell.mesh.visible = near
    }
  }
}

// A flock moves from the verge to the nearest support. The landing point is
// the mast cap. The short approach above the verge has already been tested.
function birds(group, plan, map, economy, key) {
  // Local flocks in the four solo centres are managed with the couriers.
  // This layer owns only the western corridor and network Manhattan.
  if (!map.stream && key !== 'nyc') return () => {}
  const sites = plan.filter(
    (p) =>
      (!map.stream || p.x < -300) &&
      p.seed % 4 === 1 &&
      p.width >= 6 &&
      !map.solid(p.light.x, p.light.z, 0.76),
  )
  if (!sites.length) return () => {}
  const count = economy ? 6 : 15
  const pivot = new T.Object3D()
  const plumage = new T.MeshLambertMaterial({ color: 0x555961, side: T.DoubleSide })
  const body = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), plumage, count * 3)
  const wings = new T.InstancedMesh(new T.BufferGeometry(), plumage, count * 2)
  wings.geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.067, 0, 0, 0.059, 0, 0, 0.05, 0.021, 0.154, -0.148, -0.014, 0.281, -0.116, 0, 0.106],
      3,
    ),
  )
  wings.geometry.setIndex([0, 2, 1, 0, 4, 2, 4, 3, 2])
  wings.geometry.computeVertexNormals()
  group.add(body, wings)
  body.frustumCulled = wings.frustumCulled = false
  const part = (o, i, x, y, z, w, h, d, yaw, roll = 0, side = 1) => {
    // The streamed district shifts the mesh pivot once at insertion.
    pivot.position.set(x - o.position.x, y, z)
    pivot.rotation.set(roll, yaw, 0, 'YXZ')
    pivot.scale.set(w, h, d)
    if (side < 0) pivot.rotateX(Math.PI)
    pivot.updateMatrix()
    o.setMatrixAt(i, pivot.matrix)
  }
  return (g) => {
    let n = 0
    if (g.phase === 'earth' && (map.stream || (g.operation === 'nyc' && g.net)))
      for (const site of sites) {
        const { light, seed } = site
        const dist = Math.hypot(light.x - g.player.x, light.z - g.player.z)
        if (dist > 54 || n >= count) continue
        if ((dist < 7.5 || (dist < 24 && g.player.muzzle > 0)) && !site.scatter)
          site.scatter = Math.max(0.001, g.time)
        if (dist > 25 && g.time - site.scatter > 25) site.scatter = 0
        for (let k = 0; k < 3 && n < count; k++) {
          const age = site.scatter ? Math.max(0, g.time - site.scatter - k * 0.08) : 0
          const t = Math.min(1, age / 1.94)
          const u = t * t * (3 - 2 * t)
          const angle = (seed % 31) + k * 2.08
          const along = (k - 1) * 0.32
          const x = light.x + Math.sin(angle) * 0.41 * (1 - u) + u * (site.x - light.x) * (k / 3)
          const z = light.z + Math.cos(angle) * 0.41 * (1 - u) + u * (site.z - light.z) * (k / 3)
          const y = (map.ground?.(x, z) ?? 0) + (map.ground ? 0.15 : 0.033)
          const perch = light.y + (k === 0 ? 0.243 : 0.19)
          const h = y + 0.117 + u * (perch - y - 0.117) + Math.sin(t * Math.PI) * 0.78
          const yaw = age ? Math.atan2(light.z - site.z, site.x - light.x) : angle
          const dx = Math.cos(yaw),
            dz = -Math.sin(yaw)
          const bob = 0.014 * Math.sin(g.time * 5.29 + angle)
          part(body, n * 3, x, h, z, 0.122, 0.073, 0.064, yaw)
          part(body, n * 3 + 1, x + dx * 0.088, h + 0.062 + bob, z + dz * 0.088, 0.046, 0.048, 0.046, yaw)
          part(body, n * 3 + 2, x - dx * 0.117, h - 0.006, z - dz * 0.117, 0.084, 0.018, 0.052, yaw)
          const lift = t > 0 && t < 1 ? Math.sin(38 * g.time + along) * 0.94 : 0
          const scale = lift === 0 ? 0.194 : 1
          for (const s of sides)
            part(wings, n * 2 + (s + 1) / 2, x, h + 0.031, z, 0.91, 1, scale, yaw, s * lift, s)
          n++
        }
      }
    body.count = n * 3
    wings.count = n * 2
    body.visible = wings.visible = n > 0
    if (n) {
      body.instanceMatrix.needsUpdate = true
      wings.instanceMatrix.needsUpdate = true
    }
  }
}

export function roadside(parent, b, map, key, economy, rows, posts, column) {
  const plan = streetPlan(map, rows, posts, column)
  const sources = plan.map((p) => ({ ...p.light, y: p.light.y - 0.07 }))
  const lights = new T.Group()
  lights.name = 'Terre · réverbères'
  parent.add(lights)
  const lit = batch(lights, {})
  for (const p of plan) standard(b, lit, p, key)
  const furnishingsAt = furnishings(parent, plan, map, key, economy)
  const flock = birds(parent, plan, map, economy, key)
  if (map.ground) {
    const len = (gallery.length - 3.6) / 22
    for (let i = 0; i < 22; i += 3) {
      const [x, z] = gallery.pt(1.8 + (i + 0.5) * len, 0)
      sources.push({
        x,
        y: map.ground(x, z) + 3.55,
        z,
        color: 0xffddaa,
        radius: 5.2,
        power: 0.57,
        kind: 'gallery',
      })
    }
  }
  for (const room of map.shops ?? []) {
    for (const s of sides) {
      const p = room.local(s * 1.45, room.depth / 2)
      sources.push({ ...p, y: 3.03, color: 0xffe6af, radius: 4.71, power: 0.86, kind: 'interior' })
    }
    if (room.rear) {
      const r = room.rear
      for (const l of r.lights) {
        const p = room.local(l.u, l.d)
        sources.push({ ...p, y: 2.989, color: l.color, radius: 4.39, power: 0.86, kind: 'rear' })
      }
      const gate = room.local(r.u + (r.turn ? 0.58 : 0), r.d + (r.turn ? 0 : 0.58))
      sources.push({ ...gate, y: 2.807, color: 0xe6ca8b, radius: 4.1, power: 0.84, kind: 'exit' })
    }
    const p = room.local(0, -0.619)
    lit.box(p.x, 2.426, p.z, 1.97, 0.048, 0.174, 0xffe4ad, -Math.atan2(room.tz, room.tx))
    sources.push({ ...p, y: 2.387, color: 0xffe4ad, radius: 3.8, power: 0.79, kind: 'entrance' })
  }
  return {
    sources,
    bay(x, y, z, yaw, w, seed) {
      if (seed % 5 || map.solid(x, z, 0.19)) return
      // Only a downlight that can illuminate a public approach is installed.
      if (map.solid(x + Math.sin(yaw) * 1.15, z + Math.cos(yaw) * 1.15, 0.42)) return
      b.box(x, y + 0.05, z, w, 0.106, 0.189, metal, yaw)
      lit.box(x, y, z, w - 0.08, 0.058, 0.17, 0xffdfa3, yaw)
      sources.push({ x, y: y - 0.035, z, color: 0xffdfa3, radius: 3.22, power: 0.59, kind: 'awning' })
    },
    finish() {
      lit.flush()
    },
    update(g) {
      lights.visible = !!(g.earth?.night ?? g.earthNight)
      furnishingsAt(g)
      flock(g)
    },
  }
}
