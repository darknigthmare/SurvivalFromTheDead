import { Quaternion, Vector3 } from 'three'
import { ramp, foot } from './models-motion.mjs'
import { cargoFloor } from './air-contact.mjs'

// Retain the passenger's pose (including a high stretcher) through the
// beginning of the convulsion, then blend every joint into the sick pose.
export function transferPose(b) {
  const links = Object.values(b).map((j) => [j, new Quaternion()])
  const hips = new Vector3()
  return {
    remember() {
      hips.copy(b.hips.position)
      for (const [j, q] of links) q.copy(j.quaternion)
    },
    blend(t, altitude) {
      const k = ramp(t, 0, 0.31)
      b.hips.position.y -= altitude
      b.hips.position.lerp(hips, k)
      for (const [j, q] of links) j.quaternion.slerp(q, k)
    },
  }
}

const save = [new Quaternion(), new Quaternion(), new Quaternion()]
const socket = new Vector3()
// Leave one shoe under weight while its counterpart clears the seat.
// The centre of mass is in simulation space. Converted passengers and
// original cases use the same timed contacts, independent of render rate.
export function standUp(actor, b, g, rest, t, origin, litter) {
  if (origin == null) return
  const side = Math.sign(origin)
  const cargo = !g?.flight
  const seat = rest === 'seat'
  const leading = seat && !cargo ? -side : side
  const startYaw = cargo ? (seat ? (side * Math.PI) / 2 : Math.PI) : 0
  const endX = side * (cargo ? 0.366 : 0.21)
  const cy = Math.cos(actor.rotation.y),
    sy = Math.sin(actor.rotation.y)
  const forward = Math.sin(startYaw),
    right = Math.cos(startYaw)
  for (const s of [-1, 1]) {
    const first = s === leading
    const a = seat ? (first ? 0.14 : 0.46) : first ? 0.34 : 0.53
    const end = seat ? (first ? 0.54 : 0.88) : first ? 0.72 : 0.93
    const progress = ramp(t, a, end)
    const height = Math.sin(progress * Math.PI)
    const ox = seat ? 0.161 : 0.119
    const dx = origin + right * s * ox - forward * (seat ? 0.391 : 0.354)
    const dz = -forward * s * ox - right * (seat ? 0.391 : 0.354)
    const tx = endX + right * s * 0.114 - forward * 0.006
    const tz = -forward * s * 0.114 - right * 0.006
    const x = dx + (tx - dx) * progress - actor.position.x
    const z = dz + (tz - dz) * progress
    const floor = cargoFloor(g, actor.position.z + z)
    const y =
      0.117 +
      height * (litter ? 0.171 : 0.098) +
      (floor - actor.position.y + (litter ? 0.724 * (1 - progress) : 0)) / actor.scale.y
    const leg = b['leg' + s],
      knee = b['knee' + s],
      ankle = b['ankle' + s]
    const w = seat ? ramp(t, 0, 0.13) : ramp(t, 0.33, 0.56)
    if (!w) continue
    save[0].copy(leg.quaternion)
    save[1].copy(knee.quaternion)
    save[2].copy(ankle.quaternion)
    socket.copy(leg.position).applyQuaternion(b.hips.quaternion).add(b.hips.position)
    foot(
      b,
      s,
      (x * cy - z * sy) / actor.scale.x - socket.x,
      socket.y - y,
      (x * sy + z * cy) / actor.scale.z - socket.z,
      -0.164 * height,
      startYaw - actor.rotation.y - s * 0.056,
      s * 0.119,
    )
    leg.quaternion.slerp(save[0], 1 - w)
    knee.quaternion.slerp(save[1], 1 - w)
    ankle.quaternion.slerp(save[2], 1 - w)
  }
}
