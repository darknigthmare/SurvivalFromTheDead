import { instruments } from './models-medic-kit.mjs'
import { Group, Vector3 } from 'three'

// Mirrored sleeve and glove geometries meet at a common point of pressure.
// Parent the pair to the view rig, then cancel its motion during compression.
export function compression(gun, hand, sleeve, gauze, z) {
  const rig = new Group(),
    limb = new Group(),
    press = new Group()
  const wound = hand.clone(false),
    helper = hand.clone(false)
  const contact = new Vector3(-0.046, -0.061, z)
  const arms = []
  const bare = sleeve.geometry.clone()
  bare.setDrawRange(0, sleeve.userData.bareIndexCount)
  for (const [side, h] of [
    [limb, wound],
    [press, helper],
  ]) {
    const arm = sleeve.clone(false)
    arms.push(arm)
    for (const obj of [arm, h]) {
      obj.rotation.set(0, 0, 0)
      obj.position.copy(contact).negate()
      obj.visible = true
      side.add(obj)
    }
    rig.add(side)
  }
  wound.morphTargetInfluences[0] = 0.56
  helper.morphTargetInfluences[0] = 0.33
  rig.name = 'compression'
  gun.add(rig)
  const offset = new Vector3()
  const pose = instruments(rig, limb, wound, helper, press, sleeve.material, gauze.material)
  return (act, weight) => {
    rig.visible = !!act && weight > 0
    hand.visible = sleeve.visible = !rig.visible
    if (!rig.visible) return
    rig.quaternion.copy(gun.quaternion).invert()
    rig.position.copy(
      offset
        .set(0, -0.115 - (1 - weight) * 0.53, -0.54)
        .sub(gun.position)
        .applyQuaternion(rig.quaternion),
    )
    rig.scale.x = act.side === 1 ? -1 : 1
    arms[0].geometry = act.side === 1 ? bare : sleeve.geometry
    arms[1].geometry = act.side === 1 ? sleeve.geometry : bare
    if (act.giving) rig.position.z -= 0.105 * weight
    press.scale.x = -1
    pose(act)
  }
}
