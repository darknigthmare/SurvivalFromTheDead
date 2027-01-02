import { floorUnder } from './earth-lofts.mjs'
import * as T from 'three'
import { nearbySurfaces } from './sim-space.mjs'
import { bloodContact, ceiling, present, wet } from './blood-contact.mjs'
import { strikes } from './infected-attack.mjs'

// Two bounded batches for the whole horde. Only the presentation samples
// randomness. No blood particles or decals need to cross the network.
function batch(scene, geometry, capacity, flat = false) {
  const mesh = new T.InstancedMesh(
    geometry,
    new T.MeshStandardMaterial({
      roughness: flat ? 0.29 : 0.41,
      depthWrite: !flat,
      polygonOffset: flat,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    capacity,
  )
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return mesh
}
const down = new T.Vector3(0, 1, 0)
const grade = (g, x, z, y) => (g.phase === 'earth' && g.baseSpace?.shops ? floorUnder(g, x, z, y) : g.baseSpace?.ground?.(x, z) ?? y)
function markShape() {
  const shape = new T.CircleGeometry(1, 36)
  const p = shape.attributes.position
  for (let i = 1; i < p.count; i++) {
    const a = (2 * Math.PI * (i - 1)) / 36
    const r = 1 + Math.sin(7 * a) * 0.12 + Math.cos(11 * a) * 0.085 + Math.sin(a * 3) * 0.17
    p.setXY(i, r * Math.cos(a), r * Math.sin(a))
  }
  return shape.rotateX(-Math.PI / 2)
}
export class Blood {
  constructor(scene) {
    this.drops = batch(scene, new T.IcosahedronGeometry(1, 0), 256)
    this.marks = batch(scene, markShape(), 128, true)
    this.tmp = new T.Object3D()
    this.direction = new T.Vector3()
    this.reset()
  }
  reset() {
    this.spray = []
    this.stains = []
    this.drops.count = this.marks.count = 0
  }
  stain(x, y, z, t, r, spread, color, contact) {
    this.stains.push({ x, y, z, t, r, spread, color, contact, angle: Math.random() * 6.28 })
    if (this.stains.length > 128) this.stains.shift()
  }
  burst(g, e) {
    if ((!strikes[e.kind] && !(e.kind === 'rival' && e.remains)) || e.plated || ![e.x, e.y, e.z].every(Number.isFinite)) return
    if (this.phase !== g.phase) this.reset()
    this.phase = g.phase
    const { x, y, z } = e
    if (wet(g, x, z)) return
    const surfaces = nearbySurfaces(g, x, z, 6)
    const roof = ceiling(g, x, z)
    const angle = Math.atan2(x - g.player.x, z - g.player.z)
    const floor = e.floor ?? grade(g, x, z, 0)
    const heavy = e.type === 'sever' || e.headshot
    const count = e.type === 'sever' ? 30 : heavy ? 21 : 12
    if (e.fatal || e.type === 'sever')
      this.stain(x, floor, z, g.time, 0.21 + Math.random() * 0.15, 0.74, 0x510906)
    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * 1.46 + (i % 4 ? 0 : Math.PI)
      const speed = (0.45 + Math.random() * 2.13) * (heavy ? 1.24 : 0.84)
      const dx = Math.sin(a) * speed,
        dz = Math.cos(a) * speed
      const dy =
        heavy && i % 5 === 1 ? 4.95 + Math.random() * 2.75 : Math.random() * (heavy ? 3.77 : 2.41) - 0.56
      const flight = (dy + Math.sqrt(dy * dy + 19.62 * Math.max(0.001, y - floor))) / 9.81
      const r = (0.005 + 0.014 * Math.random()) * (heavy ? 1.37 : 1)
      const drop = {
        x,
        y,
        z,
        dx,
        dy,
        dz,
        r,
        floor,
        flight,
        t: g.time,
        color: i % 3 === 0 ? 0x9b160b : 0x5d0c0a,
      }
      bloodContact(drop, surfaces, roof)
      this.spray.push(drop)
    }
    if (this.spray.length > 256) this.spray.splice(0, this.spray.length - 256)
  }
  update(g, enabled) {
    if (!enabled || this.phase !== g.phase) {
      if (this.spray.length || this.stains.length) this.reset()
      return
    }
    const o = this.tmp
    let write = 0
    const rgb = new T.Color()
    for (const a of this.spray) {
      const seconds = g.time - a.t,
        dt = Math.min(a.flight, seconds)
      const x = a.x + a.dx * dt,
        z = a.z + a.dz * dt,
        y = a.y + a.dy * dt - 4.905 * dt * dt
      if (seconds >= a.flight) {
        if (wet(g, x, z)) continue
        if (a.contact) {
          if (present(g, a.contact.panel)) this.stain(x, y, z, a.t + dt, a.r * 3, 0.74, a.color, a.contact)
        } else if (a.r > 0.011) {
          const base = grade(g, x, z, a.floor)
          if (Math.abs(base - a.floor) < 0.3) this.stain(x, base, z, a.t + dt, a.r * 2.7, 0.51, a.color)
        }
        continue
      }
      o.position.set(x, y, z)
      const v = this.direction.set(a.dx, a.dy - 9.81 * dt, a.dz)
      o.scale.set(a.r, a.r * (1 + v.length() * 0.58), a.r)
      o.quaternion.setFromUnitVectors(down, v.normalize())
      o.updateMatrix()
      this.drops.setMatrixAt(write, o.matrix)
      this.drops.setColorAt(write, rgb.setHex(a.color))
      this.spray[write++] = a
    }
    this.spray.length = this.drops.count = write
    write = 0
    for (const a of this.stains) {
      const t = g.time - a.t
      if (t >= 18 || !present(g, a.contact?.panel)) continue
      const size = a.r * Math.min(1, 18 - t) * (1 - Math.exp(-t * (a.r > 0.16 ? 1.24 : 18)))
      const normal = a.contact ? this.direction.set(a.contact.nx, a.contact.ny, a.contact.nz) : down
      o.position.set(a.x, a.y, a.z).addScaledVector(normal, a.contact ? 0.006 : 0.014)
      o.quaternion.setFromUnitVectors(down, normal)
      o.rotateY(a.angle)
      o.scale.set(size, 1, size * a.spread)
      o.updateMatrix()
      this.marks.setMatrixAt(write, o.matrix)
      this.marks.setColorAt(write, rgb.setHex(a.color).multiplyScalar(1 - (0.56 * t) / 18))
      this.stains[write++] = a
    }
    this.stains.length = this.marks.count = write
    for (const mesh of [this.drops, this.marks])
      if (mesh.count) {
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
      }
  }
}
