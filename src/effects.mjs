import { Blood } from './blood.mjs'
import * as T from 'three'

// Effects use their own randomness. Neither frame rate nor quality influences a raid.
export class Effects {
  constructor(scene) {
    this.blood = new Blood(scene)
    this.sparks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), 128)
    this.sparks.frustumCulled = false
    this.sparks.count = 0
    this.beacon = new T.Group()
    const shell = new T.Mesh(
      new T.CylinderGeometry(0.13, 0.12, 0.33, 10),
      new T.MeshLambertMaterial({ color: 0x425050 }),
    )
    shell.position.y = 0.17
    const light = new T.Mesh(
      new T.CylinderGeometry(0.1, 0.11, 0.08, 10),
      new T.MeshBasicMaterial({ color: 0xff9358 }),
    )
    light.position.y = 0.37
    this.pulse = new T.Mesh(
      new T.RingGeometry(0.94, 1, 32),
      new T.MeshBasicMaterial({ color: 0xff9a56, transparent: true, side: T.DoubleSide, depthWrite: false }),
    )
    this.pulse.rotation.x = -Math.PI / 2
    this.pulse.position.y = 0.055
    this.beacon.add(shell, light, this.pulse)
    this.beacon.visible = false
    this.transform = new T.Object3D()
    scene.add(this.sparks, this.beacon)
    this.reset()
  }
  reset() {
    this.blood.reset()
    this.particles = []
    this.beep = 0
    this.beacon.visible = false
    this.sparks.count = 0
  }
  strike(e, t, flashes) {
    // Surface chips, independent from hits on actors or a paper target.
    const path = e.path
    for (let i = 3; i + 3 < path.length; i += 4) {
      const kind = path[i + 3]
      if (kind !== 1 && kind !== 2) continue
      const x = path[i], y = path[i + 1], z = path[i + 2]
      const v = new T.Vector3(path[0] - x, path[1] - y, path[2] - z).normalize()
      const steel = kind === 2 && flashes !== false
      for (let j = 0; j < (path.length > 7 ? 2 : 6); j++) {
        const speed = 0.6 + Math.random() * (steel ? 3 : 1.4)
        this.particles.push({
          x: x + v.x * 0.025, y: y + v.y * 0.025, z: z + v.z * 0.025,
          start: t, radius: 0.008 + Math.random() * 0.022,
          color: new T.Color(steel ? 0xffb452 : j % 2 ? 0xbfb8a3 : 0x746e64),
          dx: v.x * speed + Math.random() - 0.5,
          dy: v.y * speed + 1.1 + Math.random() * 1.4,
          dz: v.z * speed + Math.random() - 0.5,
        })
      }
    }
    if (this.particles.length > 128) this.particles.splice(0, this.particles.length - 128)
  }
  hit(e, t, g, gore = true) {
    if (g && gore) this.blood.burst(g, e)
    if (e.type === 'sever' || (!e.plated && e.kind !== 'rival')) return
    if (e.x == null) return
    for (let i = 0; i < 9; i++) {
      const radius = e.plated ? 0.004 + Math.random() * 0.015 : 0.016 + Math.random() * 0.038
      const color = new T.Color(!gore || e.plated || i % 4 === 0 ? 0xffbe6e : 0x90231a)
      this.particles.push({
        x: e.x,
        y: e.y,
        z: e.z,
        start: t,
        radius,
        color,
        dx: (e.dx || 0) * 2 + Math.random() * 5 - 2.5,
        dy: Math.random() * 3,
        dz: (e.dz || 0) * 2 + Math.random() * 5 - 2.5,
      })
    }
    if (this.particles.length > 128) this.particles.splice(0, this.particles.length - 128)
  }
  update(g, sound, gore = true) {
    this.blood.update(g, gore)
    const t = g.time,
      d = g.decoy
    this.beacon.visible = !!d
    if (d) {
      const frac = Math.min(1, (t - d.start) / 0.6)
      this.beacon.position.set(
        d.originX + (d.x - d.originX) * frac,
        (d.y || 0) + (1 - frac) * (1.36 + frac * 8),
        d.originZ + (d.z - d.originZ) * frac,
      )
      this.pulse.visible = frac === 1
      // Une balise lancée garde son propre modèle, dessiné avec les engins.
      for (const part of this.beacon.children) if (part !== this.pulse) part.visible = !d.beacon
      const cycle = (t - d.start) % 0.6
      this.pulse.material.opacity = 1 - cycle / 0.6
      this.pulse.scale.setScalar(0.2 + cycle * 4)
      if (frac === 1 && t >= this.beep) {
        if (!d.flare) sound.fx('decoy', d, g)
        this.beep = t + 0.6
      }
    }
    while (this.particles.length && t - this.particles[0].start > 0.45) this.particles.shift()
    const obj = this.transform
    let i = 0
    for (const a of this.particles) {
      const dt = t - a.start
      obj.position.set(a.x + a.dx * dt, a.y + a.dy * dt - 7 * dt * dt, a.z + a.dz * dt)
      obj.rotation.set(dt * 8, dt * 11, dt * 5)
      obj.scale.setScalar(a.radius * (1 - dt / 0.45))
      obj.updateMatrix()
      this.sparks.setMatrixAt(i, obj.matrix)
      this.sparks.setColorAt(i++, a.color)
    }
    this.sparks.count = i
    if (i) {
      this.sparks.instanceMatrix.needsUpdate = true
      this.sparks.instanceColor.needsUpdate = true
    }
  }
}
