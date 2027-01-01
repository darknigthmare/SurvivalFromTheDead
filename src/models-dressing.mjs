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
  const pad = gauze.clone(false)
  pad.name = 'compresse'
  pad.visible = true
  rig.name = 'compression'
  rig.add(pad)
  gun.add(rig)
  const offset = new Vector3()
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
    const tighten = Math.sin(act.progress * 5 * Math.PI) ** 2
    const pressure = 0.014 * tighten
    limb.position.set(0.085, 0, -0.045)
    limb.rotation.set(0.06, -0.44, -0.16)
    if (act.giving) {
      // The other survivor's forearm extends from the far side of the pad.
      rig.position.z -= 0.105 * weight
      limb.rotation.y += Math.PI
      limb.position.set(-0.084, -0.014, 0.102)
    }
    press.scale.x = -1
    press.position.set(-0.008, 0.044 - pressure, 0.055)
    press.rotation.set(0.04, 0.27, -0.28 - 0.22 * tighten)
    pad.rotation.set(-0.08, 0.46, 0.14)
    pad.position.set(-0.018, -0.003 - pressure * 0.4, 0.038)
  }
}
