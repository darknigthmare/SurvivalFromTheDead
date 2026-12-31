import * as T from 'three'
import { plume } from './flight-media.mjs'
import { outlet, burner } from './flight-layout.mjs'
import { batch } from './world-batch.mjs'

const gradient = new T.Color()
const yellow = new T.Color(0xffe6a3),
  red = new T.Color(0xed3e12),
  ash = new T.Color(0x302a29)
const transform = new T.Object3D()
const unit = (t) => Math.max(0, Math.min(1, t))

export function flightEffects(parent, night, economy) {
  const emergency = new T.PointLight(0xff5334, 8, 7.3, 1.53)
  const reading = new T.PointLight(night ? 0x8db6de : 0xffe3c4, 6, 9, 1.53)
  const hot = new T.PointLight(0xff813e, 2, 8, 1.53)
  parent.add(emergency, reading, hot)
  reading.position.set(0.13, 2.38, 6.195)
  const group = new T.Group()
  parent.add(group)
  const b = batch(group, {})
  const { box, pipe, beam } = b
  // Tipped service cart and stowed fire extinguisher.
  box(0.02, 0.327, 0.15, 0.69, 0.56, 0.58, 0x4e5e65, 0, 0, 0.131)
  box(0.053, 0.605, 0.15, 0.78, 0.073, 0.64, 0xa1a8a6, 0, 0, 0.131)
  for (let j = 0; j < 4; j++) box(0.027, 0.155 + 0.11 * j, 0.454, 0.49, 0.038, 0.024, 0x949e9f, 0, 0, 0.131)
  pipe(0.541, 0.33, 0.693, 0.179, 0.541, 0xb32e21)
  pipe(0.541, 0.327, 0.693, 0.181, 0.184, 0xede6d7)
  pipe(0.541, 0.636, 0.693, 0.095, 0.07, 0x8c9393)
  beam(0.517, 0.677, 0.693, 0.697, 0.668, 0.691, 0.027, 0x31393f)
  beam(0.492, 0.642, 0.693, 0.426, 0.336, 0.682, 0.026, 0x232b30)
  b.flush()
  const steam = plume()
  const count = economy ? 11 : 21
  const flame = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      transparent: true,
      map: steam,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      opacity: 0.94,
      depthWrite: false,
    }),
    count,
  )
  const smoke = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: steam,
      transparent: true,
      opacity: 0.54,
      side: T.DoubleSide,
      depthWrite: false,
    }),
    count,
  )
  const debris = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshLambertMaterial({
      side: T.DoubleSide,
      color: 0xdfdbcc,
    }),
    economy ? 11 : 22,
  )
  for (const mesh of [flame, smoke, debris]) {
    mesh.frustumCulled = false
    parent.add(mesh)
  }
  const extinguished = new T.Color(0xcfdadb)
  let sprayed = 0
  return (g, settings) => {
    const f = g.flight,
      t = g.time
    const steady = !settings?.flashes
    const leak = outlet(f),
      fire = burner(f)
    emergency.position.set(f.side * 0.378, 2.102, 1.47)
    emergency.intensity = (f.hole ? 11 : 7) + (steady ? 0 : 4 * Math.sin(t * 4.144))
    emergency.color.set(f.opened ? 0x62baa0 : f.hole ? 0xe45128 : 0xff805b)
    hot.position.set(fire.x, 0.977, fire.z)
    hot.intensity = f.blaze * (steady ? 17 : 19 + 3 * Math.sin(t * 18) + 3 * Math.sin(t * 13))
    group.position.set(fire.x, 0, fire.z)
    group.scale.x = f.side
    debris.visible = f.hole && t < 20.5 && settings?.motion !== false
    if (debris.visible) {
      for (let i = 0; i < debris.count; i++) {
        const u = (i * 0.333781 + t * (0.491 + 0.013 * i)) % 1
        const scale = 0.1 + 0.082 * Math.cos(i)
        transform.position.set(
          leak.x * (u * 1.41 - 0.19),
          0.38 + u * 0.88 + 0.237 * Math.sin(i + t * 6),
          leak.z + (1 - u) * Math.sin(i * 21.817) * (3.89 - u * 3.21),
        )
        transform.rotation.set(u * 19 + i, i + u * 5, t * 12 + i)
        transform.scale.set(scale, scale * 1.482, 1)
        transform.updateMatrix()
        debris.setMatrixAt(i, transform.matrix)
      }
      debris.instanceMatrix.needsUpdate = true
    }
    if (!f.extinguished) sprayed = 0
    else sprayed ||= t
    const mist = f.extinguished ? unit(1.09 - (t - sprayed) * 0.74) : 0
    const volume = Math.max(f.blaze, mist)
    flame.visible = f.blaze > 0.001
    smoke.visible = volume > 0.001
    if (!smoke.visible) return
    for (let i = 0; i < count; i++) {
      const a = i * 6.817
      const u = (i * 0.244567 + t * (1.15 + 0.04 * i)) % 1
      const size = (1 - u * 0.809) * f.blaze
      transform.position.set(
        fire.x + Math.sin(a) * 0.215,
        0.63 + u * (1.22 + 0.37 * Math.sin(i * 73)),
        fire.z + 0.176 * Math.cos(a),
      )
      transform.rotation.set(0.21 * Math.cos(i + t * 5), a, 0.287 * Math.sin(i + t * 2))
      transform.scale.set(size * 0.912, (0.746 + 0.7 * u) * size * 2.36, size * 0.64)
      transform.updateMatrix()
      flame.setMatrixAt(i, transform.matrix)
      flame.setColorAt(i, gradient.copy(yellow).lerp(red, Math.sqrt(u)))
      const q = (i * 0.61961 + t * 0.546) % 1
      const w = (0.442 + q * 1.015) * volume
      const h = Math.min(2.42, 0.84 + q * 2.345)
      transform.position.set(
        fire.x * (1 - q * 0.61) + Math.sin(a) * 0.335,
        h,
        fire.z + 0.246 * Math.cos(a) + q * q * 0.918,
      )
      transform.rotation.set(0.201 * Math.sin(a), a * 0.343, t * 0.36 + i)
      transform.scale.set(w, w * 1.16, 1)
      transform.updateMatrix()
      smoke.setMatrixAt(i, transform.matrix)
      smoke.setColorAt(i, gradient.copy(ash).lerp(extinguished, mist))
    }
    for (const plume of [flame, smoke])
      plume.instanceMatrix.needsUpdate = plume.instanceColor.needsUpdate = true
  }
}
