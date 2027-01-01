import * as T from 'three'
import { districtsAt, supply, switched, lit, pressure } from './city-services.mjs'
import { wetStreet } from './street-rain.mjs'

const frac = (x) => x - Math.floor(x)
const rand = (n) => frac(34371.213 * Math.sin(n * 134.34 + 2.03))
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
function streetKit(small) {
  const root = new T.Group(),
    obj = new T.Object3D(),
    tint = new T.Color()
  const batches = []
  const batch = (geo, mat, max) => {
    const mesh = new T.InstancedMesh(geo, mat, max)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.count = 0
    root.add(mesh)
    batches.push(mesh)
    return (x, y, z, w, h, d, color, angle = 0, rx = 0, rz = 0) => {
      if (mesh.count >= max) return
      obj.position.set(x, y, z)
      obj.scale.set(w, h, d)
      obj.rotation.set(rx, angle, rz, 'YXZ')
      obj.updateMatrix()
      mesh.setColorAt(mesh.count, tint.set(color))
      mesh.setMatrixAt(mesh.count++, obj.matrix)
    }
  }
  const metal = () => new T.MeshStandardMaterial({ roughness: 0.43, metalness: 0.37 })
  const box = batch(new T.BoxGeometry(), metal(), 1000)
  const pipe = batch(new T.CylinderGeometry(0.5, 0.5, 1, 12), metal(), 1000)
  const glow = batch(new T.BoxGeometry(), new T.MeshBasicMaterial(), 820)
  const spray = batch(
    new T.IcosahedronGeometry(0.5, 0),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.57, depthWrite: false }),
    small ? 470 : 1030,
  )
  const trail = batch(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.26, depthWrite: false }),
    470,
  )
  const stream = batch(
    new T.CylinderGeometry(0.56, 0.46, 1, 7, 1, true),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.31, side: T.DoubleSide, depthWrite: false }),
    360,
  )
  const ripple = batch(
    new T.RingGeometry(0.445, 0.5, 16).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.31, depthWrite: false }),
    150,
  )
  const stain = batch(
    new T.CircleGeometry(0.5, 15).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({
      roughness: 0.13,
      metalness: 0.23,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
    800,
  )
  // Warm radial sprites with soft edges. Local additive light builds up at the base.
  const data = new Uint8Array(32 * 32 * 4)
  for (let i = 0; i < 1024; i++) {
    const k = Math.max(0, 1 - Math.hypot((i % 32) - 15.5, (i >> 5) - 15.5) / 16)
    data.set([255, 255, 255, Math.round(k * k * 219)], 4 * i)
  }
  const map = new T.DataTexture(data, 32, 32)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  const flame = batch(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
    }),
    260,
  )
  const fire = new T.PointLight(0xff7623, 0, 9),
    lamp = new T.PointLight(0xffd797, 0, 16)
  root.add(fire, lamp)
  root.userData.dispose = () => {
    map.dispose()
    for (const mesh of batches) {
      mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
  return (root.userData.kit = {
    root,
    small,
    box,
    pipe,
    glow,
    spray,
    trail,
    ripple,
    stain,
    stream,
    flame,
    fire,
    lamp,
    begin() {
      for (const mesh of batches) mesh.count = 0
      fire.intensity = lamp.intensity = 0
    },
    end() {
      for (const mesh of batches)
        if ((mesh.visible = mesh.count > 0)) {
          mesh.instanceMatrix.needsUpdate = true
          mesh.instanceColor.needsUpdate = true
        }
    },
  })
}
function hydrant(kit, q, head, time) {
  const { x, y, z } = q,
    { pipe, box, spray, ripple, small } = kit
  const red = 0x9e2619,
    steel = 0x524d43
  pipe(x, y - 0.07, z, 0.231, 0.79, 0.231, red)
  for (const [dy, w, h, col] of [
    [-0.431, 0.34, 0.15, steel],
    [-0.31, 0.27, 0.055, red],
    [0.268, 0.305, 0.066, red],
    [0.332, 0.217, 0.07, red],
    [0.38, 0.114, 0.05, steel],
  ]) {
    pipe(x, y + dy, z, w, h, w, col)
  }
  pipe(x, y + 0.06, z, 0.154, 0.413, 0.154, red, 0, 0, Math.PI / 2)
  for (const dir of [-1, 1]) {
    pipe(x + dir * 0.193, y + 0.06, z, 0.186, 0.06, 0.186, steel, 0, 0, Math.PI / 2)
    box(x + dir * 0.226, y + 0.06, z, 0.054, 0.074, 0.074, steel)
  }
  if (!head) return
  // A coherent column breaks into thinner filaments, then droplets.
  const length = head * (3.25 + 0.13 * Math.sin(time * 9))
  for (let k = 0; k < 6; k++) {
    const a = rand(k + 5) * 6.283 + Math.sin(time * 4 + k) * 0.24
    for (let i = 0; i < 11; i++) {
      const u = (i + 0.5) / 11
      const r = k === 0 ? 0 : (0.041 * u + 0.15 * u * u) * head
      const h = length * (1 - k * 0.049)
      const w =
        (k === 0 ? 0.178 : 0.066) * (1 - u * 0.48) * (0.97 + Math.sin(i * 0.84 - time * 19 + k) * 0.09)
      kit.stream(
        x + Math.sin(a) * r,
        y + 0.369 + u * h,
        z + Math.cos(a) * r,
        w,
        h * 0.111,
        w,
        k === 0 ? 0x75afc6 : k % 2 ? 0xa2ccde : 0xd9f4f8,
        a,
        k ? 0.09 * u : 0,
      )
    }
  }
  const n = small ? 163 : 342
  for (let i = 0; i < n; i++) {
    const a = rand(i) * 6.283,
      t = frac(time * (0.52 + rand(i + 61) * 0.29) + rand(i + 117))
    const speed = 0.4 + rand(i + 41) ** 3 * 2.7
    const radius = 0.07 + speed * t * head,
      height = (head * (3.74 + rand(i + 22) * 0.69)) / Math.sqrt(speed + 0.53)
    const size = i % 5 === 0 ? 0.017 : 0.026 + rand(i - 12) * 0.044
    const yy = y + 0.38 + height * 4 * t * (1 - t) - 0.86 * t
    spray(
      x + Math.cos(a) * radius,
      yy,
      z + Math.sin(a) * radius,
      size,
      size * (1.3 + 6 * Math.abs(2 * t - 1)),
      size,
      i % 3 ? 0xb7d6de : 0xf0fbff,
      a,
      Math.atan2(speed * head, height * 4 * (1 - 2 * t) - 0.86),
    )
    if (i % 8 === 0) {
      const u = frac(time * 2.4 + rand(i + 7)),
        r = radius * u
      ripple(x + Math.cos(a) * r, y - 0.482, z + Math.sin(a) * r, 0.48 * u, 1, 0.48 * u, 0xd1e8ed)
    }
  }
}
function cabinet(kit, p, on) {
  const { box, glow } = kit,
    { x, y, z, angle: a } = p,
    s = Math.sin(a),
    c = Math.cos(a)
  const part = (u, h, d, w, b, l, color, draw = box, rot = 0) =>
    draw(x + c * u + s * d, y + h, z - s * u + c * d, w, b, l, color, a, 0, rot)
  part(0, 0, 0, 0.435, 0.626, 0.285, 0x353c3a)
  part(0, 0, 0.15, 0.391, 0.575, 0.034, 0x778481)
  part(0, 0.201, 0.18, 0.32, 0.101, 0.031, 0x21272a)
  part(0.096, 0.2, 0.199, 0.063, 0.043, 0.012, on ? 0xa9ff6c : 0xed5524, glow)
  part(-0.087, 0.2, 0.199, 0.082, 0.054, 0.012, 0xf6bd3a)
  part(0, -0.076, 0.18, 0.128, 0.267, 0.05, 0x172125)
  part(0, on ? 0.003 : -0.153, 0.214, 0.204, 0.062, 0.1, 0xc6471f)
  for (const k of [-1, 1]) part(k * 0.152, -0.116, 0, 0.018, 0.884, 0.018, 0x393c32)
}
function combustion(kit, v, t, camera) {
  const s = Math.sin(v.yaw),
    c = Math.cos(v.yaw),
    y = v.y ?? 0
  const { glassHit: q } = v
  if (q && t - q.at >= 0 && t - q.at < 0.87) {
    const u = t - q.at
    for (let i = 0; i < 28; i++) {
      const h = q.y + u * (rand(i) * 3 - 6.1 * u)
      if (h < 0.05) continue
      kit.spray(
        v.x + c * q.x + s * q.z + u * (rand(i + 31) - 0.5) * 3,
        y + h,
        v.z + c * q.z - s * q.x + u * (rand(i + 71) - 0.5) * 3,
        0.017,
        0.031,
        0.087,
        i % 3 ? 0x9cbcb7 : 0xffffff,
        i + 13 * u,
        8 * u + i,
      )
    }
  }
  const dt = t - (v.wreck?.at ?? -100)
  if (!v.burn && dt >= 4) return
  const z0 = v.length * 0.31
  const x = v.x + s * z0,
    z = v.z + c * z0
  const burst = dt >= 0 && dt < 1 ? Math.sin(dt * Math.PI) ** 0.65 : 0
  const size = v.burn
    ? Math.min(1.34, 0.53 + (t - v.burn.start) * 0.15)
    : Math.max(0, 1 - dt / 4) + 1.85 * burst
  if (!size) return
  const facing = Math.atan2(camera.position.x - x, camera.position.z - z)
  for (let i = 0; i < (kit.small ? 30 : 62); i++) {
    const u = frac(t * (1.16 + rand(i) * 0.67) + rand(i + 62)),
      a = rand(i + 41) * 6.283
    const r = (0.18 + rand(i + 6) * 0.64) * (1 - u * 0.58) * size
    const w = (0.6 + rand(i) * 0.65) * (1 - u * 0.77) * size
    kit.flame(
      x + Math.cos(a) * r + 0.42 * u * u,
      y + 0.66 + size * u * (0.64 + rand(i + 1) * 1.8),
      z + Math.sin(a) * r,
      w,
      w * 1.73,
      1,
      u > 0.56 ? 0xd43205 : u > 0.27 ? 0xfb6510 : 0xffdd66,
      facing,
    )
  }
  const power = size * (14 + Math.sin(t * 23) * 2)
  if (power > kit.fire.intensity) {
    kit.fire.position.set(x, y + 1.43, z)
    kit.fire.intensity = power
  }
}
export function urbanProps(client, g, active) {
  client.streetFeet = undefined
  if (
    !['ground', 'earth'].includes(g.phase) ||
    g.crossing ||
    g.vault ||
    (g.manhattan && g.manhattan.room !== 'street')
  )
    return
  const id = (client.utilityKey ??= {})
  let kit = client.models.get(id)?.userData.kit
  if (!kit) {
    kit = streetKit(client.economy)
    client.scene.add(kit.root)
    client.models.set(id, kit.root)
  }
  active.add(id)
  kit.begin()
  const p = g.player,
    net = supply(g),
    port = g.phase === 'ground'
  let closest = 16
  for (const zone of districtsAt(g)) {
    for (const q of zone.lamps) {
      const d = distance(q, p)
      if (d > 164) continue
      const on = lit(net, q) && client.night
      const k = q.radius < 0.34 ? 0.7 : 1
      ;(on ? kit.glow : kit.box)(
        q.x,
        q.y - 0.023,
        q.z,
        port ? 0.94 : 0.328 * k,
        0.044,
        port ? 0.36 : 0.802 * k,
        on ? (q.color ?? 0xffdfa0) : 0x474a44,
        q.angle + (port ? Math.PI / 2 : 0),
      )
      if (port && on && d < closest) {
        kit.lamp.position.set(q.x, q.y - 0.24, q.z)
        kit.lamp.intensity = 54 * (1 - d / 16)
        closest = d
      }
    }
    for (const q of zone.panels) if (distance(q, p) < 93) cabinet(kit, q, switched(net, q))
    for (const q of zone.hydrants)
      if (distance(q, p) < (kit.small ? 45 : 75)) hydrant(kit, q, pressure(net, q, g.time), g.time)
  }
  for (const v of (port ? g.vehicles : g.earth?.damage && Object.values(g.earth.damage)) ?? []) {
    if (distance(v, p) < 82 && (v.glassHit || v.burn || v.wreck)) combustion(kit, v, g.time, client.camera)
  }
  wetStreet(kit, client, g)
  kit.end()
}
