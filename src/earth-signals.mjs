import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Waterproof bag, reflective shoulder webbing and radio. The hand-off
// physically removes the pouch from the character carrying it.
export function equipCourier(actor, body) {
  const chest = actor.getObjectByName('chest')
  if (!chest) return
  const parts = []
  const mat = (color, emissive = 0) => {
    const m = new T.MeshStandardMaterial({ color, roughness: 0.79, emissive })
    parts.push(m)
    return m
  }
  const tape = mat(0xe6ecda, 0x353933)
  const nylon = mat({ A: 0xd77437, B: 0x26796b, C: 0x485b89 }[body.code])
  const strap = mat(0x282e2e)
  const lamp = mat(0xdfffda, 0x90ffd6)
  const box = (x, y, z, w, h, d, m, r = 0.004) => {
    const geo = new RoundedBoxGeometry(w, h, d, 1, r)
    parts.push(geo)
    const b = new T.Mesh(geo, m)
    b.position.set(x, y, z)
    chest.add(b)
    return b
  }
  box(0, 0.29, 0.155, 0.31, 0.38, 0.158, nylon, 0.045)
  box(0, 0.25, 0.24, 0.247, 0.038, 0.01, tape)
  const letter = box(0, 0.321, 0.241, 0.205, 0.117, 0.038, strap, 0.015)
  for (const s of [-1, 1]) {
    box(s * 0.125, 0.305, -0.107, 0.046, 0.33, 0.041, nylon).rotation.z = s * 0.072
    box(s * 0.125, 0.34, -0.13, 0.048, 0.045, 0.009, tape)
  }
  box(0.131, 0.25, -0.145, 0.07, 0.131, 0.039, strap)
  box(0.15, 0.378, -0.146, 0.008, 0.148, 0.01, strap)
  box(0.124, 0.275, -0.167, 0.04, 0.019, 0.005, lamp)
  box(0.102, 0.376, 0.232, 0.057, 0.024, 0.021, lamp)
  const dispose = actor.userData.dispose
  actor.userData.dispose = () => {
    for (const p of parts) p.dispose()
    dispose?.()
  }
  actor.userData.courierSignal = (a, t) => {
    letter.visible = a.satchel ?? !a.taken
    if (a.exchange != null) {
      // The bag moves round the shoulder, then reaches the midpoint between hands.
      const k = a.exchange
      letter.position.set(0.22 * Math.sin(k * Math.PI), 0.321 - 0.055 * k, 0.241 - 0.721 * k)
      letter.rotation.set(k * 0.4, k * Math.PI * 2, k * 0.22)
      for (const side of [-1, 1]) {
        const arm = actor.getObjectByName('arm' + side)
        const elbow = actor.getObjectByName('elbow' + side)
        if (arm && elbow && k > 0) {
          arm.rotation.x += (1.04 - arm.rotation.x) * k
          elbow.rotation.x += (0.56 - elbow.rotation.x) * k
          elbow.rotation.z += (-side * 0.48 - elbow.rotation.z) * k
        }
      }
    }
    lamp.emissiveIntensity = !letter.visible ? 0.12 : 1.75 + 0.76 * Math.sin(t * 3 + a.id)
  }
}
