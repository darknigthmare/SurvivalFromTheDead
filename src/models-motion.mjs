import { Vector3, Quaternion } from 'three'

const up = new Vector3(0, 1, 0)
const heel = new Quaternion(),
  toe = new Quaternion()
const upper = new Vector3(),
  lower = new Vector3(),
  pole = new Vector3(),
  target = new Vector3()
const rotation = new Quaternion(),
  correction = new Quaternion()
const blend = (a, b, t) => a + (b - a) * t
export function ramp(x, lo = 0, hi = 1) {
  const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}
export const pulse = (x, start, peak, finish) => ramp(x, start, peak) * (1 - ramp(x, peak, finish))

const thighLength = Math.hypot(0.404, 0.041),
  shinLength = Math.hypot(0.348, 0.047)
const thighRest = Math.atan2(0.041, 0.404),
  shinRest = Math.atan2(-0.047, 0.348)

// A two-link knee solved in its sagittal plane, then rolled to the desired
// lateral foot placement. The shin never hyperextends when crossing a step.
// Coordinates are relative to the hip socket before the pelvis turns.
export function foot(b, s, dx, dy, dz, roll, yaw, twist) {
  const leg = b['leg' + s],
    knee = b['knee' + s],
    ankle = b['ankle' + s]
  const down = Math.hypot(dx, dy)
  const cosine = (down * down + dz * dz - thighLength ** 2 - shinLength ** 2) / (2 * thighLength * shinLength)
  const bend = Math.acos(Math.min(1, Math.max(-1, cosine)))
  const hip =
    Math.atan2(-dz, down) + Math.atan2(shinLength * Math.sin(bend), thighLength + shinLength * Math.cos(bend))
  leg.rotation.set(hip - thighRest, 0, Math.atan2(dx, dy), 'ZXY')
  knee.rotation.x = -bend + thighRest - shinRest
  if (twist) {
    // Rotate the knee plane around the hip-to-ankle line, keeping both ends fixed.
    target.set(dx, -dy, dz).normalize()
    leg.quaternion.premultiply(rotation.setFromAxisAngle(target, twist))
  }
  heel.copy(b.hips.quaternion).invert()
  leg.quaternion.premultiply(heel)
  heel.copy(b.hips.quaternion).multiply(leg.quaternion).multiply(knee.quaternion).invert()
  toe.setFromAxisAngle(up, yaw)
  ankle.rotation.set(roll, 0, 0, 'XYZ')
  ankle.quaternion.premultiply(toe).premultiply(heel)
}

// A shared extraction and insertion timeline for both viewpoints. The hand
// first leaves the fore-end, stays on the magazine while it moves, then returns.
export function feedCurve(time, out) {
  out.ready = ramp(time, 0, 0.235) * (1 - ramp(time, 0.716, 1))
  out.grasp = ramp(time, 0.044, 0.229) * (1 - ramp(time, 0.69, 0.938))
  out.pull = ramp(time, 0.226, 0.389) * (1 - ramp(time, 0.526, 0.668))
  out.away = ramp(time, 0.323, 0.445) * (1 - ramp(time, 0.471, 0.591))
  out.seat = pulse(time, 0.651, 0.68, 0.728)
  out.bolt = pulse(time, 0.737, 0.794, 0.873)
  return out
}

export function supportHand(b, feed) {
  const arm = b['arm-1'],
    elbow = b['elbow-1'],
    hand = b['hand-1']
  const mag = b.magazine
  mag.position.set(
    -feed.away * 0.148,
    -0.034 - feed.pull * 0.159 - feed.away * 0.098 + feed.seat * 0.009,
    -0.117 + feed.away * 0.082,
  )
  mag.rotation.set(-0.212 * feed.away, 0, -0.17 * feed.pull)
  const grasp = feed.grasp
  if (!grasp) return
  // Elbow bias taken from the bind pose, projected off the target axis.
  // This preserves the bend direction while the palm locks to the baseplate.
  target.copy(elbow.position).add(hand.position)
  target.lerp(
    lower
      .copy(mag.position)
      .add(b.receiver.position)
      .sub(arm.position)
      .add(upper.set(-0.037, -0.128, 0)),
    grasp,
  )
  target.y -= 0.107 * grasp * (1 - grasp)
  reachWrist(arm, elbow, hand)
}

function reachWrist(arm, elbow, hand, gripping = false) {
  const a = elbow.position.length(),
    c = hand.position.length()
  const d = Math.min(a + c - 0.0001, Math.max(Math.abs(a - c) + 0.0001, target.length()))
  const along = (a * a + d * d - c * c) / (2 * d)
  target.normalize()
  if (gripping) pole.set(arm.position.x, -1, 0.46)
  else pole.copy(elbow.position)
  pole.addScaledVector(target, -pole.dot(target)).normalize()
  upper
    .copy(target)
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)))
  lower.copy(target).multiplyScalar(d).sub(upper)
  arm.quaternion.setFromUnitVectors(pole.copy(elbow.position).normalize(), upper.normalize())
  rotation.copy(arm.quaternion).invert()
  elbow.quaternion.setFromUnitVectors(
    pole.copy(hand.position).normalize(),
    lower.applyQuaternion(rotation).normalize(),
  )
  hand.quaternion.copy(elbow.quaternion).invert().multiply(rotation)
}

// The rider and its motorcycle share their origin, with the front along -Z.
// The palm targets are fixed to the handlebars as the shoulders absorb motion.
export function ride(b, breath, speed, pitch) {
  b.hips.position.set(0, 1.005, 0.18)
  b.hips.rotation.set(0, 0, 0)
  b.chest.rotation.set(-0.374 + breath * 0.017 - Math.min(0.092, speed * 0.004), 0, 0)
  b.head.rotation.set(0.37 + pitch * 0.28, 0, 0)
  b.receiver.scale.setScalar(0.0001)
  for (const s of [-1, 1]) {
    foot(b, s, s * 0.194, 0.586, -0.057, -0.074, -s * 0.098, s * 0.494)
    const arm = b['arm' + s]
    target
      .set(s * 0.364, 1.207, -0.25)
      .sub(b.hips.position)
      .sub(b.chest.position)
    target.applyQuaternion(rotation.copy(b.chest.quaternion).invert()).sub(arm.position)
    reachWrist(arm, b['elbow' + s], b['hand' + s], true)
  }
}

// Recover the vertical component of the skin matrices in local actor space.
// During collapse this lets a boot, helmet, shoulder, pack or hand take the
// weight, whichever actually touches the pavement first. No scene queries,
// physics world, extra meshes or per-frame vector allocations are required.
let rows = new Float64Array(4 * 24)
const yAxis = new Vector3()
export function contactHeight(mesh, skipArms = false) {
  const geometry = mesh.geometry
  const bones = mesh.skeleton.bones
  const bind = geometry.userData.joints
  if (rows.length < 4 * bones.length) rows = new Float64Array(4 * bones.length)
  for (let i = 0; i < bones.length; i++) {
    const bone = bones[i]
    const parent = bind[i].parent
    if (parent == null) yAxis.copy(up)
    else yAxis.fromArray(rows, 4 * parent)
    const y = (parent == null ? 0 : rows[4 * parent + 3]) + yAxis.dot(bone.position)
    yAxis.applyQuaternion(correction.copy(bone.quaternion).invert()).multiply(bone.scale)
    yAxis.toArray(rows, 4 * i)
    rows[4 * i + 3] = y
  }
  for (let i = 0; i < bones.length; i++) {
    const j = bind[i]
    rows[4 * i + 3] -= rows[4 * i] * j.x + rows[4 * i + 1] * j.y + rows[4 * i + 2] * j.z
  }
  const { position, skinWeight, skinIndex } = geometry.attributes
  const p = position.array,
    w = skinWeight.array,
    idx = skinIndex.array
  const firstArm = skipArms ? bind.findIndex((j) => j.name === 'arm-1') : bones.length
  let min = Infinity
  for (let i = 0, k = 0; i < p.length; i += 3, k += 4) {
    if (idx[k] >= firstArm) continue
    const j = 4 * idx[k],
      l = 4 * idx[k + 1]
    let y = p[i] * rows[j] + p[i + 1] * rows[j + 1] + p[i + 2] * rows[j + 2] + rows[j + 3]
    if (w[k + 1])
      y += w[k + 1] * (p[i] * rows[l] + p[i + 1] * rows[l + 1] + p[i + 2] * rows[l + 2] + rows[l + 3] - y)
    if (y < min) min = y
  }
  return min
}

// Deterministic staged fall driven by the replicated death clock. The pelvis
// gives way before the torso; head and shoulders trail it and settle separately.
// The last planted foot stays back on the ground as the far leg folds under.
export function collapse(b, mesh, t, side, human, momentum, curl) {
  const buckle = ramp(t, 0.018, 0.425),
    roll = ramp(t, 0.196, 0.865),
    settle = ramp(t, 0.724, 1)
  const rebound = pulse(t, 0.82, 0.896, 1)
  const impact = pulse(t, 0.06, 0.22, 0.52)
  const spread = ramp(t, 0.09, 0.92)
  const turn = 1.542 * roll - 0.121 * rebound
  const slump = pulse(t, 0.021, 0.386, 0.682)
  const depth = blend(0.864 - 0.222 * buckle, 0.146, roll) + 0.021 * rebound
  const z = (0.13 * buckle + 0.182 * roll - momentum * 0.22 * spread) * (1 - 0.35 * curl)
  b.root.position.set(0, 0, 0)
  b.root.rotation.set(0, 0, 0)
  const hips = b.hips
  hips.position.x += side * (0.056 * buckle + 0.061 * roll)
  hips.position.y = blend(
    hips.position.y,
    blend(depth, blend(0.344, 0.146, roll), curl),
    ramp(t, 0.016, 0.19),
  )
  hips.position.z += z
  hips.rotation.x = turn
  hips.rotation.y += side * 0.096 * roll
  hips.rotation.z += side * (0.131 * slump + 0.22 * roll)
  b.chest.rotation.x += 0.116 * impact - 0.273 * slump + (human ? -0.191 : 0.048) * roll
  b.chest.rotation.y += side * (0.318 * slump + 0.192 * roll)
  b.chest.rotation.z -= side * 0.073 * roll
  b.head.rotation.x += -0.121 * impact - 0.224 * slump + 0.147 * rebound + 0.092 * settle
  b.head.rotation.y += side * (0.38 * roll + 0.13 * rebound)
  b.head.rotation.z += side * 0.109 * settle
  for (const s of [-1, 1]) {
    const planted = s === side
    const lift = pulse(t, 0.248, planted ? 0.569 : 0.63, 0.881)
    const theta = turn * (planted ? 0.93 : 0.79)
    const dy = hips.position.y - 0.118 + (planted ? 0.027 : 0.012) * settle - 0.119 * lift
    const dz = -(planted ? 0.707 : 0.534) * roll - (planted ? 0.119 : 0.061) * slump
    const leg = b['leg' + s],
      knee = b['knee' + s],
      ankle = b['ankle' + s]
    const fraction = ramp(t, 0.035, planted ? 0.384 : 0.498)
    const startLeg = savedPose
    startLeg[0].copy(leg.quaternion)
    startLeg[1].copy(knee.quaternion)
    startLeg[2].copy(ankle.quaternion)
    foot(
      b,
      s,
      s * (0.033 + 0.132 * spread),
      dy,
      dz,
      theta,
      -s * (0.113 + 0.246 * roll),
      s * (0.12 + 0.242 * spread),
    )
    leg.quaternion.slerp(startLeg[0], 1 - fraction)
    knee.quaternion.slerp(startLeg[1], 1 - fraction)
    ankle.quaternion.slerp(startLeg[2], 1 - fraction)
    const arm = b['arm' + s],
      forearm = b['elbow' + s],
      hand = b['hand' + s]
    if (!human) {
      arm.rotation.z += s * (0.47 * slump + (planted ? 0.335 : 0.051) * spread)
      arm.rotation.x += 0.148 * impact + 0.327 * lift + 0.165 * roll
      forearm.rotation.x += (planted ? 0.327 : 0.127) * lift + 0.058 * roll
      hand.rotation.z += s * 0.263 * settle
    } else {
      arm.rotation.z += s * 0.1 * spread
      hand.rotation.y += s * 0.132 * roll
    }
  }
  if (human) {
    // Compression of the pack and its soft shoulder straps under load.
    b.receiver.rotation.set(-1.146 * spread, 0.245 * spread, -0.314 * roll)
    b.pack.scale.z = 1 - 0.49 * roll
    b.pack.position.z = 0.154 - 0.076 * roll
    b.pack.rotation.y = side * 0.128 * roll
  }
  b.root.position.y = (0.001 - contactHeight(mesh, t > 0.607)) * ramp(t, 0, 0.105)
  // After first contact the arm is free to slide outwards along the
  // pavement. Solve its two directions against the actual shoulder height.
  if (t > 0.607) {
    for (const s of [-1, 1]) {
      if (human && s === 1) continue
      const arm = b['arm' + s],
        elbow = b['elbow' + s],
        hand = b['hand' + s]
      rotation.copy(hips.quaternion).multiply(b.chest.quaternion)
      const shoulderY =
        b.root.position.y +
        hips.position.y +
        target.copy(b.chest.position).applyQuaternion(hips.quaternion).y +
        target.copy(arm.position).applyQuaternion(rotation).y
      const planted = side === s
      const alpha = ramp(t, 0.607, planted ? 0.911 : 0.974)
      const a = elbow.position.length(),
        c = hand.position.length()
      const dy = Math.max(-a * 0.89, Math.min(0.03, 0.086 - shoulderY))
      const reach = Math.sqrt(a * a - dy * dy)
      const yaw = planted ? 1.18 : 0.789
      target.set(s * reach * Math.sin(yaw), dy, -reach * Math.cos(yaw))
      target.applyQuaternion(rotation.invert())
      correction.setFromUnitVectors(upper.copy(elbow.position).normalize(), target.normalize())
      arm.quaternion.slerp(correction, alpha)
      const rest = 0.083 - shoulderY - dy
      const bearing = planted ? 0.78 : 0.367
      target.set(s * c * Math.sin(bearing), rest, -c * Math.cos(bearing)).applyQuaternion(rotation)
      target.applyQuaternion(correction.copy(arm.quaternion).invert())
      correction.setFromUnitVectors(upper.copy(hand.position).normalize(), target.normalize())
      elbow.quaternion.slerp(correction, alpha)
      hand.rotation.x -= 0.254 * alpha
    }
    b.root.position.y += 0.001 - contactHeight(mesh)
  }
  return z
}
const savedPose = [new Quaternion(), new Quaternion(), new Quaternion()]
