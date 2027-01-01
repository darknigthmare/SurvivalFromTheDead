import { Vector3 } from 'three'
import { ramp, pulse } from './models-motion.mjs'
import { supplyMesh } from './loot-art.mjs'
import { handProjection } from './reach-anchor.mjs'
export function compartment(data, keys) {
  const list = ['medkit', 'food', 'water', 'ammo', 'parts', 'armor', 'cash'].filter((k) => keys.includes(k))
  const i = list.indexOf(data)
  const x = list.length === 1 ? 0 : list.length === 2 ? i * 2 - 1 : (i % 3) - 1
  const z = list.length < 4 ? 0 : i < 3 ? -1 : 1
  return i === 6 ? new Vector3(0, 0.238, -0.172) : new Vector3(x * 0.239, 0.169, z * 0.092)
}
// The latch slides outward before the wrist dips inside the case. Pick the
// very compartment that carried the item, in the crate's rotated basis.
export function takePoint(c, data) {
  const v = compartment(data.key, data.loaded)
  const a = c.yaw ?? 0
  return new Vector3(
    c.x + v.x * Math.cos(a) + v.z * Math.sin(a),
    c.y + v.y + 0.042,
    c.z - v.x * Math.sin(a) + v.z * Math.cos(a),
  )
}
export function armPose(hand, act, camera, lens, g) {
  if (!hand.grabbing || hand.medical || !act || act.phase !== g.phase || g.tokyo?.work || g.flight?.crank)
    return
  const elapsed = g.time - act.start
  if (elapsed < 0 || elapsed >= act.duration) return
  const t = elapsed / act.duration
  if (act.shutter) {
    const f = ramp(elapsed, 0.03, 0.56)
    const z = act.shutter.wide
    hand.handhold = new Vector3(
      z ? act.x : act.x + Math.sign(g.player.x - act.x) * 0.11,
      0.78 + 1.23 * (act.shutter.opening ? f : 1 - f),
      z ? act.z + Math.sign(g.player.z - act.z) * 0.11 : act.z,
    )
    hand.gripPoint = handProjection(hand.handhold, camera, lens)
    hand.twist = 0.42 * Math.sin(t * Math.PI)
    return
  }
  const data = act.parcel
  if (!data) return
  const give = !!data.out,
    peer = !!data.peer
  const first = give ? 0.115 : peer ? 0.37 : 0.496,
    last = give ? 0.685 : 0.883
  const contact = peer
    ? new Vector3(data.peer.x, data.peer.y + 1.18, data.peer.z)
    : act.crate
      ? takePoint(act.crate, data)
      : null
  const pack = new Vector3(-0.171, -0.346, -0.283)
  const hold = new Vector3(-0.103, -0.057, -0.363)
  const projected = handProjection(contact, camera, lens) ?? new Vector3(-0.086, -0.296, -0.423)
  if (give) {
    hand.gripPoint = pack.lerp(hold, ramp(t, 0.08, 0.381)).lerp(projected, ramp(t, 0.428, last))
  } else {
    const release = peer ? 1 : ramp(t, 0.295, first)
    const grip = hand.gripPoint ?? new Vector3(-0.15, -0.141, -0.461)
    hand.gripPoint = grip
      .lerp(projected, release)
      .lerp(hold, ramp(t, first, first + 0.168))
      .lerp(pack, ramp(t, 0.748, 0.901))
  }
  if (contact) hand.handhold = contact
  const entered = ramp(t, 0, 0.191),
    left = 1 - ramp(t, 0.882, 1)
  hand.grabbing = entered * left
  hand.twist = -0.81 * pulse(t, first, 0.691, last)
  hand.parcel = { key: data.key, t, first, last, out: give }
}
function width(k) {
  return k === 'water' ? 0.82 : k === 'cash' ? 0.52 : k === 'parts' ? 0.28 : 0.12
}
export function gripLoad(hand, gripZ) {
  let obj
  return (parcel, grip, feed) => {
    const key = parcel?.key
    const active = key && parcel.t >= parcel.first && parcel.t < parcel.last
    if (obj) obj.visible = false
    if (active) {
      if (!obj || obj.name !== key) {
        obj?.removeFromParent()
        obj = supplyMesh(key)
        obj.userData.shared = true
        hand.add(obj)
      }
      obj.visible = true
      const { t, first, last, out } = parcel
      const rise = ramp(t, first, first + 0.151),
        stow = 1 - ramp(t, last - 0.115, last)
      const close = rise * stow
      obj.scale.setScalar(
        (key === 'water' ? 0.82 : 0.74) * (out ? rise : stow) * (out ? 0.7 + stow * 0.3 : 0.71 + rise * 0.29),
      )
      obj.position.set(0.007, -0.066, gripZ)
      obj.rotation.set(0.45 + 0.199 * close, 0.44 * close, 0.07)
      hand.morphTargetInfluences[0] = (1 - width(key)) * 0.46
      hand.morphTargetInfluences[1] = width(key) * 0.93
    }
    hand.morphTargetInfluences[2] = active
      ? 0.49 + width(key) * 0.49
      : Math.max(grip * 0.71, feed.grasp * 0.91, (feed.reach ?? 0) * 0.62)
  }
}

// Preserve the last visible layer of the tray until the fingers close,
// then display only what remains. This is purely visual, no inventory copy.
export function displaySlots(g, act, body, current) {
  if (!act?.parcel?.loaded || act.crate?.id !== body.id || act.phase !== g.phase) return current
  const { out, key, loaded } = act.parcel
  const before = g.time - act.start < act.duration * (out ? 0.685 : 0.496)
  if (!before) return current
  const keys = loaded.filter((k) => !out || k !== key)
  return {
    items: Object.fromEntries(keys.filter((k) => k !== 'cash').map((k) => [k, 1])),
    cash: keys.includes('cash') ? 1 : 0,
  }
}
