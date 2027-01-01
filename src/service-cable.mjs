import * as T from 'three'
import { localRoom } from './microclimate.mjs'

// Cosmetic rubber lead. No rigid collision for vehicles or pathfinding.
const n = 10,
  length = 0.185
export function suspend(x, y, z) {
  return Array.from({ length: n + 1 }, (_, i) => new T.Vector3(x, y - i * length, z)).map((now, i) => ({
    now,
    last: now.clone(),
    inv: i === 0 ? 0 : i === n ? 0.36 : 1,
  }))
}
const v = new T.Vector3()
export function swing(chain, wind, bodies) {
  for (const { now, last, inv } of chain) {
    if (!inv) continue
    v.subVectors(now, last).multiplyScalar(0.986)
    last.copy(now)
    now.add(v)
    now.x += (wind * inv) / 3600
    now.y -= 9.81 / 3600
  }
  for (let iteration = 0; iteration < 10; iteration++) {
    for (let i = 1; i <= n; i++) {
      const a = chain[i - 1],
        b = chain[i]
      v.subVectors(b.now, a.now)
      const gap = v.length()
      if (gap < 1e-8) continue
      v.multiplyScalar((gap - length) / (gap * (a.inv + b.inv)))
      a.now.addScaledVector(v, a.inv)
      b.now.addScaledVector(v, -b.inv)
    }
    for (const body of bodies) {
      const h = (body.y ?? 0) + (body.height ?? 1.8) - 0.63 * (body.crouch ?? 0)
      for (let i = n; i >= 1; i--) {
        const p = chain[i].now
        if (p.y > h + 0.09) continue
        const radius = (body.radius ?? 0.33) + 0.052
        const dist = Math.hypot(p.x - body.x, p.z - body.z)
        if (dist >= radius) continue
        if (dist < 1e-7) p.z += radius
        else {
          p.x = body.x + ((p.x - body.x) * radius) / dist
          p.z = body.z + ((p.z - body.z) * radius) / dist
        }
      }
    }
  }
}
export function supplyCord(city) {
  const cable = new T.InstancedMesh(
    new T.CylinderGeometry(0.016, 0.016, 1, 7),
    new T.MeshStandardMaterial({ color: 0x282728, roughness: 0.7 }),
    n,
  )
  const socket = new T.Mesh(
    new T.CylinderGeometry(0.037, 0.052, 0.149, 10),
    new T.MeshStandardMaterial({ color: 0xdb6b2b, metalness: 0.1, roughness: 0.55 }),
  )
  const pin = new T.Mesh(new T.CylinderGeometry(0.032, 0.032, 0.024, 10), cable.material)
  pin.position.y = -0.078
  socket.add(pin)
  cable.name = 'Dévidoir · cordon souple'
  cable.instanceMatrix.setUsage(T.DynamicDrawUsage)
  cable.frustumCulled = false
  city.add(cable, socket)
  const link = new T.Object3D(),
    up = new T.Vector3(0, 1, 0)
  let prev, chain, room
  return (g) => {
    const next = localRoom(g, g?.player, 5)
    cable.visible = socket.visible = !!next
    if (!next) {
      room = null
      return
    }
    if (next !== room || prev > g.time) {
      room = next
      chain = suspend(room.x + 1.18, 3.04, room.z + room.d / 2 - 0.94)
      prev = g.time
    }
    if (g.time - prev > 0.2) prev = g.time - 0.2
    const by = chain[0].now
    const bodies = [...(g.squad ?? [g.player]), ...g.actors].filter(
      (a) => a.hp && Math.abs(a.x - by.x) < 2.4 && Math.abs(a.z - by.z) < 2.4,
    )
    while (prev + 1 / 60 <= g.time) {
      prev += 1 / 60
      swing(chain, (0.48 + (g.weather?.rain ?? 0)) * Math.sin(2.07 * prev), bodies)
    }
    for (let i = 1; i <= n; i++) {
      const a = chain[i - 1].now,
        b = chain[i].now
      link.position.lerpVectors(a, b, 0.5)
      link.quaternion.setFromUnitVectors(up, v.subVectors(a, b).normalize())
      link.scale.y = a.distanceTo(b) + 0.006
      link.updateMatrix()
      cable.setMatrixAt(i - 1, link.matrix)
    }
    cable.instanceMatrix.needsUpdate = true
    socket.position.copy(chain[n].now)
    socket.quaternion.copy(link.quaternion)
  }
}
