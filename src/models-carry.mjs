import { Mesh, MeshStandardMaterial } from 'three'
import { Surface, nylon, camo, metal, surfaceMap } from './models-surface.mjs'
import { finishes } from './models-tailoring.mjs'
import { transfer } from './models-reach.mjs'
import { liftWrist } from './models-motion.mjs'

const sides = [-1, 1]
let litterGeometry, litterMaterial
function litter() {
  const g = new Surface(nylon)
  // Two folding aluminium rails, webbed cradle, grips, orange locating
  // strips and tension straps. One shared draw per transported patient.
  const frame = 0x9ba99d,
    grip = 0x474440,
    pad = 0x9a8f6c,
    orange = 0xe98131
  g.tile = camo
  g.rail(pad, 0, 0.802, 0, 0.628, 0.055, 1.873, 0.034)
  g.rail(0xcbc8aa, 0, 0.868, 0.709, 0.46, 0.103, 0.293, 0.051)
  for (const s of sides) {
    const x = s * 0.327
    g.tile = metal
    g.tube(frame, [x, 0.836, -1.23], [x, 0.836, 1.23], 0.019, 10)
    g.tube(grip, [x, 0.836, -0.067], [x, 0.836, 0.067], 0.026, 10)
    for (const t of sides) {
      const z = t * 0.89
      g.tube(frame, [0, 0.771, z], [x, 0.804, z], 0.017, 8)
      g.tube(frame, [x, 0.775, z], [x, 0.836, z], 0.016, 6)
      g.tube(frame, [x, 0.836, t * 0.91], [x, 0.836, t * 0.97], 0.024, 8)
      g.tile = nylon
      g.tube(grip, [x, 0.836, t * 0.986], [x, 0.836, t * 1.231], 0.024, 10)
      g.tube(orange, [x, 0.836, t * 1.207], [x, 0.836, t * 1.227], 0.025, 10)
      for (let j = 0; j < 3; j++) {
        const w = t * (0.162 + j * 0.287)
        g.rail(0x677055, x * 0.956, 0.825, w, 0.069, 0.069, 0.063)
        g.box(orange, x, 0.825, w, 0.046, 0.071, 0.016)
      }
      g.tile = metal
    }
    g.tile = nylon
    for (const z of [-0.429, 0.04]) {
      const high = z < 0 ? 1.064 : 1.123
      g.tube(grip, [x, 0.84, z], [s * 0.188, high, z], 0.022, 6)
      g.rail(grip, s * 0.094, high, z, 0.19, 0.018, 0.048)
      g.rail(frame, s * 0.192, high - 0.014, z, 0.036, 0.038, 0.06)
      g.rail(orange, s * 0.192, high - 0.014, z, 0.037, 0.039, 0.017)
    }
  }
  return g.build()
}

export function patientSupport(actor) {
  let cot
  return (pose, y) => {
    if (!cot && pose === 'stretcher') {
      litterGeometry ??= litter()
      litterMaterial ??= new MeshStandardMaterial({
        vertexColors: true,
        map: surfaceMap(),
        roughnessMap: finishes,
        metalnessMap: finishes,
        metalness: 1,
      })
      cot = new Mesh(litterGeometry, litterMaterial)
      cot.name = 'brancard'
      cot.castShadow = cot.receiveShadow = true
      actor.add(cot)
    }
    if (!cot) return
    cot.visible = pose === 'stretcher'
    cot.position.y = y
  }
}

// All three networked models have the same yaw and time, with the two
// carriers at ±1.15 m. Shared springs keep wrists and handles in phase.
export function transport(b, pose, time, breath, lift) {
  b.receiver?.scale.setScalar(0.0001)
  if (pose === 'front' || pose === 'rear') {
    const front = pose === 'front'
    b.chest.rotation.x = -0.113 + 0.014 * breath + 0.46 * transfer(time, 6)
    b.chest.rotation.z += 0.62 * transfer(time, 8)
    b.chest.rotation.y += 0.38 * transfer(time, 7)
    b.head.rotation.x = 0.058
    if (front) b.pack.scale.z = 0.53
    for (const s of sides) liftWrist(b, s, s * 0.327, 0.836 + lift, front ? 0.038 : -0.035)
  } else if (pose === 'stretcher') {
    b.pack?.scale.setScalar(0.0001)
    b.hips.position.set(0, 0.965 + lift, -0.006)
    b.hips.rotation.set(Math.PI / 2, 0, 0)
    b.chest.rotation.set(0.019 * breath + 0.027, 0, 0.013)
    b.head.rotation.set(0.053 + 0.26 * transfer(time, 6), -0.309 + 0.08 * transfer(time, 0), 0.053)
    for (const s of sides) {
      b['leg' + s].rotation.set(0.105, 0, s * 0.014)
      b['knee' + s].rotation.set(-0.16, 0, 0)
      b['ankle' + s].rotation.set(-0.363, s * 0.241, 0)
      liftWrist(b, s, s * 0.133, 1.146 + lift, 0.19 + s * 0.065)
    }
  } else if (pose === 'shoulder') {
    b.pack.scale.z = 0.48
    b.chest.rotation.set(-0.234 + 0.024 * breath, 0, -0.071)
    b.head.rotation.set(0.174, 0.078, 0.073)
    liftWrist(b, -1, -0.38, 1.39 + lift, 0.114)
    liftWrist(b, 1, 0.412, 1.418 + lift, 0.161)
  } else if (pose === 'shouldered') {
    b.pack?.scale.setScalar(0.0001)
    b.hips.position.set(-0.1, 1.559 + lift, 0.203)
    b.hips.quaternion.set(-0.5, -0.5, -0.5, 0.5)
    b.chest.rotation.set(-0.244 + 0.022 * breath, 0, 0.091)
    b.head.rotation.set(-0.375, 0.412, 0)
    for (const s of sides) {
      b['leg' + s].rotation.set(0.571 + s * 0.056, 0, 0.11 * s)
      b['knee' + s].rotation.set(-0.78 + 0.083 * s, 0, 0)
      b['ankle' + s].rotation.set(-0.265, 0.13 * s, 0)
      liftWrist(b, s, 0.558 + s * 0.139, 0.963 + lift, 0.228 + 0.159 * s)
    }
  }
}
