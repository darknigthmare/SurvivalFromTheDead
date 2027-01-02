import * as T from 'three'
import { batch } from './world-batch.mjs'
import { streetPlan } from './earth-light-plan.mjs'
import { dress, regions } from './street-fleet.mjs'
import { streetContext } from './street-context.mjs'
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
  const rooms = (map.shops ?? []).filter((s) => !column || s.column === undefined || map.stream.at(s.column) === column)
  const here = column ? streetContext(column.roads, rooms, { rural: column.right < -2600 }) : map.context
  // Le mobilier rejoint le stock commun de la rue, rendu en un seul lot.
  ;(map.dressing ??= new Map()).set(column?.left ?? 0, dress(map, plan, regions[key], here, key, rooms))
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
  for (const room of rooms) {
    const lift = room.y ?? 0
    for (const s of sides) {
      const p = room.local(s * 1.45, room.depth / 2)
      sources.push({ ...p, y: lift + 3.03, color: 0xffe6af, radius: 4.71, power: 0.86, kind: 'interior' })
    }
    if (room.rear) {
      const r = room.rear
      for (const l of r.lights) {
        const p = room.local(l.u, l.d)
        sources.push({ ...p, y: lift + 2.989, color: l.color, radius: 4.39, power: 0.86, kind: 'rear' })
      }
      const gate = room.local(r.u + (r.turn ? 0.58 : 0), r.d + (r.turn ? 0 : 0.58))
      sources.push({ ...gate, y: lift + 2.807, color: 0xe6ca8b, radius: 4.1, power: 0.84, kind: 'exit' })
    }
    const p = room.local(0, -0.619)
    lit.box(p.x, lift + 2.426, p.z, 1.97, 0.048, 0.174, 0xffe4ad, -Math.atan2(room.tz, room.tx))
    sources.push({ ...p, y: lift + 2.387, color: 0xffe4ad, radius: 3.8, power: 0.79, kind: 'entrance' })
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
      flock(g)
    },
  }
}
