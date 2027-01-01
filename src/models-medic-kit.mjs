import { Group, Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import { Surface, metal, nylon, shirt, camo } from './models-surface.mjs'
import { ramp } from './models-motion.mjs'

const indigo = 0x28586c,
  ivory = 0xfff9e3,
  teal = 0x30b4bb,
  seal = 0xd78143
const axis = new Vector3(-0.218, -0.132, 0.232).normalize()
const outward = new Vector3(0, 1, 0).addScaledVector(axis, -axis.y).normalize()
const lateral = new Vector3().crossVectors(outward, axis)
const cylinder = (geo, color, a, b, r, tip = r) => geo.tube(color, [0, a, 0], [0, b, 0], r, 20, tip)
function supply(parent, material, name, build, tile = metal) {
  const shape = new Surface(tile)
  build(shape)
  const part = new Mesh(shape.build(0.23), material)
  part.name = name
  parent.add(part)
  return part
}
function tapePoint(t, across = 0, thickness = 0) {
  const a = 4.5 * Math.PI * t + 0.21,
    r = 0.078 + t * 0.014 + thickness
  return [r * Math.sin(a), r * Math.cos(a), 0.104 * t + across]
}
function tape(g) {
  // Drape a continuous helical weave with raised selvedges around the sleeve.
  // Advancing the draw range follows the roll without altering vertex buffers.
  for (let i = 0; i < 136; i++) {
    for (const [a, b, r, c] of [
      [-0.028, -0.025, 0.001, 0xb1a389],
      [-0.025, 0.022, 0, ivory],
      [0.022, 0.025, 0, 0xacc7c2],
      [0.025, 0.028, 0.001, ivory],
    ]) {
      const p = tapePoint(i / 136, a, r),
        q = tapePoint(i / 136, b, r),
        h = tapePoint((i + 1) / 136, b, r),
        k = tapePoint((i + 1) / 136, a, r)
      g.face(c, p, q, h, k)
    }
  }
}
function patch(g) {
  g.rail(0xe4c590, 0, 0, 0, 0.053, 0.003, 0.084, 0.0013)
  g.rail(ivory, 0, 0.002, 0, 0.042, 0.005, 0.041, 0.002)
  for (const s of [-1, 1]) {
    for (let i = -2; i < 3; i++) g.box(0x926947, i * 0.008, 0.002, 0.031 * s, 0.0017, 0.001, 0.002)
    g.box(0xab8957, 0.024 * s, 0.001, 0, 0.001, 0.002, 0.08)
  }
  g.box(seal, 0.001, 0.005, 0, 0.021, 0.001, 0.005)
  g.box(seal, 0.001, 0.005, 0, 0.005, 0.001, 0.021)
}
function injector(g) {
  cylinder(g, 0xe9ebef, 0, 0.031, 0.001)
  cylinder(g, teal, 0.03, 0.046, 0.006, 0.009)
  cylinder(g, ivory, 0.046, 0.129, 0.012)
  cylinder(g, teal, 0.046, 0.056, 0.0126)
  cylinder(g, indigo, 0.121, 0.129, 0.0127)
  for (let i = 0; i < 12; i++)
    g.box(i % 3 ? indigo : seal, 0, 0.059 + i * 0.005, 0.0119, i % 3 ? 0.006 : 0.012, 0.0013, 0.0013)
  g.rail(ivory, 0, 0.129, 0, 0.047, 0.005, 0.022, 0.002)
  for (let i = 0; i < 3; i++) g.box(teal, -0.013, 0.071 + i * 0.009, 0, 0.002, 0.005, 0.007)
}
function blister(g) {
  g.rail(0xb9c7ce, 0, 0, 0, 0.074, 0.006, 0.104, 0.002)
  for (const x of [-0.018, 0.018])
    for (const z of [-0.033, 0, 0.033]) {
      g.oval(0x73949e, x, 0.003, z, 0.03, 0.008, 0.024, 12)
      if (x > 0 && z > 0) continue
      g.oval(ivory, x, 0.006, z, 0.021, 0.012, 0.014, 12)
      g.box(seal, x, 0.0121, z, 0.003, 0.001, 0.01)
    }
  for (const x of [-1, 1]) g.box(indigo, x * 0.034, 0.003, 0, 0.002, 0.001, 0.099)
}
function brace(g) {
  for (const x of [-1, 1]) {
    g.rail(indigo, 0.041 * x, 0, 0, 0.023, 0.018, 0.232, 0.006)
    for (const z of [-0.084, 0.084]) g.box(seal, 0.041 * x, 0.009, z, 0.02, 0.002, 0.012)
  }
  for (const z of [-0.084, 0.084]) {
    g.rail(0xa6b6b9, 0, 0.011, z, 0.105, 0.006, 0.028, 0.002)
    g.rail(0x354648, 0.021, 0.016, z, 0.022, 0.004, 0.032, 0.0015)
  }
}
export function instruments(rig, limb, wounded, helper, press, textile, enamel) {
  // Continue the sleeves behind the elbow so that the raised arms keep
  // entering from off screen, including during the roll's top orbit.
  for (const root of [limb, press]) {
    supply(
      root,
      textile,
      'manche · bras',
      (g) => {
        g.sleeve(
          0x958d73,
          [-0.262, -0.167, 0.281],
          [-0.44, -0.345, 0.489],
          [
            [0, 0.087],
            [0.041, 0.093, 0.027],
            [0.115, 0.096, 0.053],
            [0.175, 0.089, 0.057],
            [0.224, 0.09, 0.08],
            [0.41, 0.093, 0.044],
            [0.81, 0.095, 0.074],
            [1, 0.094],
          ],
          22,
        )
        g.tile = nylon
        g.sleeve(
          0x4a4b41,
          [-0.262, -0.167, 0.281],
          [-0.44, -0.345, 0.489],
          [
            [0.136, 0.096],
            [0.167, 0.098],
            [0.194, 0.094],
          ],
          22,
        )
      },
      camo,
    )
  }
  const rotate = new Quaternion()
  const base = new Group()
  base.name = 'soins · avant-bras'
  base.position.set(-0.05, -0.04, 0.055).addScaledVector(axis, 0.115)
  base.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(lateral, outward, axis))
  limb.add(base)
  const wrap = supply(base, textile, 'bande enroulée', tape, shirt)
  const pad = supply(base, textile, 'adhésif', patch, shirt)
  const peel = supply(pad, textile, 'pellicule', (g) => g.box(0xe7ede6, 0, 0, 0.022, 0.053, 0.001, 0.044))
  const roll = supply(
    base,
    textile,
    'bobine',
    (g) => {
      g.tube(ivory, [0, 0, -0.028], [0, 0, 0.028], 0.026, 24)
      g.tube(0xb9986a, [0, 0, -0.0284], [0, 0, 0.0284], 0.0145, 24)
      g.tube(0x443329, [0, 0, -0.0287], [0, 0, 0.0287], 0.0115, 24)
    },
    shirt,
  )
  const syringe = supply(rig, enamel, 'seringue NEX-13', injector)
  const thumb = supply(syringe, enamel, 'piston', (g) => {
    cylinder(g, indigo, 0.084, 0.167, 0.006)
    cylinder(g, teal, 0.167, 0.174, 0.017)
    cylinder(g, ivory, 0.174, 0.176, 0.015)
  })
  const strip = supply(limb, enamel, 'plaquette', blister)
  const pill = supply(rig, enamel, 'comprimé', (g) => {
    g.oval(ivory, 0, 0, 0, 0.022, 0.013, 0.015, 16)
    g.box(seal, 0, 0.006, 0, 0.004, 0.002, 0.011)
  })
  const bracelet = supply(rig, enamel, 'attelle', brace, nylon)
  const finger = supply(
    limb,
    textile,
    'attache index',
    (g) => {
      g.rail(0xc9d1c9, 0.061, -0.009, -0.032, 0.053, 0.01, 0.016, 0.004)
      for (const x of [0.046, 0.074])
        g.tube(ivory, [x - 0.006, -0.007, -0.032], [x + 0.006, -0.007, -0.032], 0.015, 14)
      g.box(teal, 0.046, 0.008, -0.032, 0.008, 0.002, 0.013)
    },
    shirt,
  )
  const local = new Vector3()
  function anchor(x, y, z) {
    return local
      .set(x, y, z)
      .applyQuaternion(base.quaternion)
      .add(base.position)
      .applyQuaternion(limb.quaternion)
      .add(limb.position)
  }
  return (act) => {
    const t = act.progress
    const type = act.kind || 'arm'
    const pinch = ramp(t, 0.19, 0.38) * (1 - ramp(t, 0.77, 0.91))
    const cycle = Math.sin(t * Math.PI * 5) ** 2
    const torque = ramp(t, 0.18, 0.79)
    const touch = ramp(t, 0.15, 0.41) * (1 - ramp(t, 0.65, 0.85))
    const shake = Math.sin(t * 78) * 0.002 * pinch
    wrap.visible = roll.visible = type === 'arm' || type === 'bleed'
    syringe.visible = type === 'injection'
    strip.visible = type === 'tablet'
    pill.visible = strip.visible && t < 0.815
    pad.visible = type === 'patch'
    bracelet.visible = type === 'fracture'
    finger.visible = type === 'finger' && t > 0.604
    wounded.morphTargetInfluences[0] = 0.4 + 0.25 * pinch
    wounded.morphTargetInfluences[1] = 0
    wounded.morphTargetInfluences[2] = pinch * 0.56
    wounded.morphTargetInfluences[3] = 0
    helper.morphTargetInfluences[0] = 0.34 * (1 - pinch)
    helper.morphTargetInfluences[1] = pinch * 0.59
    helper.morphTargetInfluences[2] = touch * 0.86
    if (act.giving) {
      // Keep partner and carer on opposite sides of the actual contact.
      limb.position.set(-0.172, 0.028, 0.127)
      limb.rotation.y = Math.PI - 0.49
    } else {
      limb.position.set(0.148, 0.059 + shake, -0.027)
      limb.rotation.set(-0.08, -0.28, -0.228 + shake)
    }
    if (syringe.visible || pad.visible || wrap.visible) {
      // Pronation presents the outer forearm to the treating hand.
      const pronation = wrap.visible ? -0.3 + 0.38 * Math.sin(t * 11) : syringe.visible ? -0.51 : -0.86
      limb.quaternion.multiply(rotate.setFromAxisAngle(axis, pronation))
    }
    press.rotation.set(-0.18, 0.39, -0.08 - cycle * 0.22)
    if (wrap.visible) {
      // The wrist pronates, the helper pays out the roll, then pins the end.
      const k = ramp(t, 0.141, 0.785),
        angle = k * Math.PI * 4.5 + 0.21
      wrap.geometry.setDrawRange(0, Math.round(k * 136) * 24)
      roll.visible = t < 0.805
      roll.position.fromArray(tapePoint(k, 0, 0.026))
      roll.scale.x = roll.scale.y = 1 - k * 0.42
      roll.rotation.z = -angle * 3
      const contact = tapePoint(k, 0, 0.069)
      press.position.copy(anchor(...contact))
      if (t > 0.75) press.position.lerp(anchor(0, 0.132, 0.066), ramp(t, 0.75, 0.87))
      press.position.x += 0.048
      press.position.y += 0.006
      press.rotation.x += 0.37 * Math.sin(angle)
      press.rotation.z += 0.48 * Math.sin(angle)
    } else if (syringe.visible) {
      syringe.rotation.set(0.135, 0.13, -0.54 + 0.06 * cycle)
      syringe.position
        .copy(anchor(0, 0.085, 0.061))
        .addScaledVector(local.set(0, 0.09 - 0.099 * touch, 0).applyQuaternion(syringe.quaternion), 1)
      thumb.position.y = -0.038 * ramp(t, 0.4, 0.65)
      press.position
        .set(0.057, 0.092 - 0.013 * torque, -0.016)
        .applyQuaternion(syringe.quaternion)
        .add(syringe.position)
      press.rotation.z = -0.18
    } else if (strip.visible) {
      const lift = ramp(t, 0.41, 0.83)
      limb.position.set(-0.115, -0.004 - 0.102 * lift, 0.083)
      limb.rotation.set(-0.21, -0.46, -0.38)
      strip.position.set(0.075, 0.054, -0.034)
      strip.rotation.set(0.94, 0.16, -0.21)
      pill.position
        .set(0.019, 0.019, 0.033)
        .applyQuaternion(strip.quaternion)
        .add(strip.position)
        .applyQuaternion(limb.quaternion)
        .add(limb.position)
      pill.position.lerp(local.set(0.016, 0.067, 0.494), lift)
      pill.rotation.x = 1.09
      press.position.copy(pill.position).add(local.set(0.081 + shake, -0.022, -0.026))
      if (t > 0.8) press.position.z -= 0.39 * ramp(t, 0.8, 1)
      press.rotation.z = 0.21 + lift * 0.75
      helper.morphTargetInfluences[1] = pinch * 0.4
    } else if (bracelet.visible) {
      const pull = ramp(t, 0.2, 0.4) + ramp(t, 0.57, 0.79)
      bracelet.position.set(0.008, 0.066 - 0.048 * pull, -0.03)
      bracelet.rotation.set(0.18 + pull * 0.33, -0.1, 0.14 - 0.08 * pull)
      press.position.set(0.11 + 0.045 * cycle, 0.044 - 0.022 * pull, 0.079 - 0.084 * ramp(t, 0.45, 0.56))
      limb.position.x = -0.082 - 0.032 * cycle
      limb.position.y = 0.044 - 0.022 * pull
      limb.rotation.y = -0.11
      limb.rotation.z = 0.39
    } else if (type === 'finger') {
      const hold = ramp(t, 0.16, 0.34) * (1 - ramp(t, 0.69, 0.88)),
        snap = ramp(t, 0.51, 0.575)
      const tug = ramp(t, 0.33, 0.51) * (1 - snap)
      wounded.morphTargetInfluences[0] = 0.92
      wounded.morphTargetInfluences[3] = 1 - snap
      limb.position.set(-0.063 - 0.025 * tug, 0.05 + shake, 0.139)
      limb.rotation.set(0.105, -0.18, 0.031 + 0.16 * tug)
      press.position.set(0.179 - 0.099 * hold - 0.012 * tug, 0.093 - 0.072 * hold + shake, 0.117)
      press.rotation.y = 0.28
      helper.morphTargetInfluences[1] = hold * 0.45
    } else {
      pad.position.set(0, 0.086 + 0.064 * (1 - touch) * (1 - torque), 0.049)
      pad.rotation.z = 0.027 * cycle
      peel.visible = t < 0.609
      peel.position.set(0, 0.003, 0.044)
      peel.rotation.x = Math.PI + 2.344 * ramp(t, 0.28, 0.59)
      press.position.copy(anchor(0, 0.118 + 0.096 * (1 - touch), 0.07 - 0.044 * torque))
      press.position.x += 0.097 - 0.017 * pinch
    }
  }
}
