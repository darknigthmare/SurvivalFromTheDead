import { gesture } from './models-reach.mjs'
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
export function ramp(x, lo = 0, hi = 1) {
  const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}
export const pulse = (x, start, peak, finish) => ramp(x, start, peak) * (1 - ramp(x, peak, finish))

const thighLength = Math.hypot(0.404, 0.041),
  shinLength = Math.hypot(0.348, 0.047)
export const thighRest = Math.atan2(0.041, 0.404),
  shinRest = Math.atan2(-0.047, 0.348),
  kneeRest = thighRest - shinRest,
  maxBend = 2.48
const clamp = (x, bound) => Math.min(bound, Math.max(-bound, x))
const steer = new Quaternion()

// The rig's tibia already leans backwards in its bind pose. Limit the
// joint relative to that axis, not the camera or the horizontal plane.
// Inversion and axial rotation share one envelope, tighter at end flexion.
export function limitAnkle(ankle) {
  const { x, y, z } = ankle.rotation // local XYZ, flexion first
  const pitch = Math.max(-0.78, Math.min(0.56, x - shinRest))
  const limit = 1 - 0.26 * ramp(Math.abs(pitch), 0.33, 0.76)
  const ratio = (y / 0.34) ** 2 + (z / 0.269) ** 2
  if (pitch === x - shinRest && ratio <= limit * limit) return false
  const k = ratio <= limit * limit ? 1 : limit / Math.sqrt(ratio)
  ankle.rotation.set(pitch + shinRest, y * k, z * k, 'XYZ')
  return true
}

// A two-link knee solved in its sagittal plane, then rolled to the desired
// lateral foot placement. The shin never hyperextends when crossing a step.
// Coordinates are relative to the hip socket before the pelvis turns.
export function foot(b, s, dx, dy, dz, roll, yaw, twist) {
  const leg = b['leg' + s],
    knee = b['knee' + s],
    ankle = b['ankle' + s]
  // Turn the knee with the shoe. Solve in the resulting sagittal frame,
  // then rotate the whole chain back so the ankle still hits the anchor.
  yaw = clamp(Math.atan2(Math.sin(yaw), Math.cos(yaw)), 0.85)
  const heading = clamp(yaw + twist, 0.72)
  const c = Math.cos(heading),
    sn = Math.sin(heading)
  const lateral = dx * c - dz * sn,
    depth = dx * sn + dz * c
  const down = Math.hypot(lateral, dy)
  const cosine =
    (down * down + depth * depth - thighLength ** 2 - shinLength ** 2) / (2 * thighLength * shinLength)
  const bend = Math.min(maxBend, Math.acos(clamp(cosine, 1)))
  const hip =
    Math.atan2(-depth, down) +
    Math.atan2(shinLength * Math.sin(bend), thighLength + shinLength * Math.cos(bend))
  leg.rotation.set(hip - thighRest, 0, Math.atan2(lateral, dy), 'ZXY')
  leg.quaternion.premultiply(steer.setFromAxisAngle(up, heading))
  knee.rotation.set(kneeRest - bend, 0, 0)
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
// Each family has a different seating point. Move the keyframes, not the
// gameplay clock, so a quicker magazine still ends on the same frame.
const feedBeat = {
  assault: 0.68,
  pdw: 0.68,
  scatter: 0.68,
  pistol: 0.608,
  marksman: 0.641,
  precision: 0.592,
  support: 0.635,
  burst: 0.704,
}
export function feedCurve(progress, out, weapon, ammo) {
  const seat = feedBeat[weapon?.family] ?? 0.68
  const time = progress < seat ? progress * (0.68 / seat) : 0.68 + (progress - seat) * (0.32 / (1 - seat))
  if (weapon?.family === 'scatter') {
    // Animate up to three complete reaches even on extended tubes. The
    // authoritative magazine still changes only at the end of the action.
    const count = Math.max(1, Math.min(3, weapon.mag - (ammo ?? 4)))
    const cycle = Math.min(count, Math.max(0, ((progress - 0.179) / 0.577) * count))
    out.phase = cycle % 1
    out.push = pulse(out.phase, 0.095, 0.64, 0.975)
    out.reach = ramp(progress, 0.06, 0.192) * (1 - ramp(progress, 0.765, 0.903))
  }
  out.ready = ramp(time, 0, 0.235) * (1 - ramp(time, 0.716, 1))
  out.grasp = ramp(time, 0.044, 0.229) * (1 - ramp(time, 0.69, 0.938))
  out.pull = ramp(time, 0.226, 0.389) * (1 - ramp(time, 0.526, 0.668))
  out.away = ramp(time, 0.323, 0.445) * (1 - ramp(time, 0.471, 0.591))
  out.seat = pulse(time, 0.651, 0.68, 0.728)
  out.bolt = pulse(time, 0.737, 0.794, 0.873)
  return out
}

export function supportHand(b, feed, weapon, grabbing = 0, phase = 0, medical = false) {
  const pistol = weapon?.family === 'pistol'
  const compact = weapon?.family === 'pdw'
  const machine = weapon?.family === 'support'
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
  const scatter = weapon?.family === 'scatter'
  const grasp = scatter ? feed.reach : feed.grasp
  const vertical = weapon?.grip === 1 || weapon?.grip === 2 || weapon?.grip === 3
  if (weapon) {
    target
      .copy(b.receiver.position)
      .sub(b.arm1.position)
      .add(upper.set(0, -0.043, 0.019))
    reachWrist(b.arm1, b.elbow1, b.hand1)
  } else if (!grabbing && !grasp) return
  // Elbow bias taken from the bind pose, projected off the target axis.
  // This preserves the bend direction while the palm locks to the baseplate.
  target.copy(elbow.position).add(hand.position)
  if (weapon)
    target
      .copy(b.receiver.position)
      .sub(arm.position)
      .add(
        upper.set(
          pistol ? -0.072 : -0.044,
          pistol ? -0.046 : 0.009,
          pistol ? -0.011 : compact ? -0.161 : -0.188,
        ),
      )
  if (vertical) {
    target.y -= weapon.grip === 1 ? 0.047 : 0.026
    target.z += weapon.grip === 2 ? 0.028 : 0.011
  }
  if (scatter) {
    lower
      .copy(b.receiver.position)
      .sub(arm.position)
      .add(upper.set(-0.049, -0.116 + feed.push * 0.084, -0.065 - feed.push * 0.033))
  } else {
    lower
      .copy(mag.position)
      .add(b.receiver.position)
      .sub(arm.position)
      .add(upper.set(machine ? -0.08 : -0.037, -0.128, pistol ? 0.094 : 0))
  }
  target.lerp(lower, grasp)
  target.y -= 0.107 * grasp * (1 - grasp)
  const free = 4 * grasp * (1 - grasp)
  if (free && !scatter) {
    target.x += 0.04 * free * gesture('mag', grasp, 0)
    target.y += 0.04 * free * gesture('mag', grasp, 1)
    target.z += 0.04 * free * gesture('mag', grasp, 2)
  }
  if (grabbing) {
    lower.set(
      0.14 + 0.24 * gesture('reach', phase, 0),
      -0.2 + 0.25 * gesture('reach', phase, 1),
      medical ? -0.22 : -0.62 + 0.23 * gesture('reach', phase, 2),
    )
    target.lerp(lower, grabbing)
  }
  reachWrist(arm, elbow, hand)
  if (vertical) hand.rotateX((weapon.grip === 1 ? 1.24 : 0.62) * (1 - grasp))
  if (grasp) hand.rotateX(-0.28 * grasp)
}

function reachWrist(arm, elbow, hand, gripping = false, support = null) {
  const a = elbow.position.length(),
    c = hand.position.length()
  const d = Math.min(a + c - 0.0001, Math.max(Math.abs(a - c) + 0.0001, target.length()))
  const along = (a * a + d * d - c * c) / (2 * d)
  target.normalize()
  if (support) pole.copy(support)
  else if (gripping) pole.set(arm.position.x, -1, 0.46)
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

// Fit a hand to an anchor expressed in the actor frame. The anchor stays
// fixed even as the chest twists independently of the pelvis.
export function liftWrist(b, s, x, y, z, support = null) {
  const arm = b['arm' + s]
  target.set(x, y, z).sub(b.hips.position).applyQuaternion(rotation.copy(b.hips.quaternion).invert())
  target.sub(b.chest.position).applyQuaternion(rotation.copy(b.chest.quaternion).invert()).sub(arm.position)
  reachWrist(arm, b['elbow' + s], b['hand' + s], true, support)
}

// The rider and its motorcycle share their origin, with the front along -Z.
// The palm targets are fixed to the handlebars as the shoulders absorb motion.
export function ride(b, breath, speed, pitch, crank = null) {
  b.hips.position.set(0, 1.005, 0.18)
  b.hips.rotation.set(0, 0, 0)
  b.chest.rotation.set(-0.374 + breath * 0.017 - Math.min(0.092, speed * 0.004), 0, 0)
  b.head.rotation.set(0.37 + pitch * 0.28, 0, 0)
  b.receiver.scale.setScalar(0.0001)
  for (const s of [-1, 1]) {
    if (crank == null) foot(b, s, s * 0.194, 0.586, -0.057, -0.074, -s * 0.098, s * 0.494)
    else
      foot(
        b,
        s,
        s * 0.056,
        0.567 - s * 0.165 * Math.cos(crank),
        -0.114 - s * 0.165 * Math.sin(crank),
        -0.08,
        0,
        s * 0.35,
      )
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
    if (idx[k] >= firstArm || geometry.userData.omit?.[idx[k]]) continue
    const j = 4 * idx[k],
      l = 4 * idx[k + 1]
    let y = p[i] * rows[j] + p[i + 1] * rows[j + 1] + p[i + 2] * rows[j + 2] + rows[j + 3]
    if (w[k + 1])
      y += w[k + 1] * (p[i] * rows[l] + p[i + 1] * rows[l + 1] + p[i + 2] * rows[l + 2] + rows[l + 3] - y)
    if (y < min) min = y
  }
  return min
}

const oldArm = new Quaternion(),
  oldElbow = new Quaternion(),
  oldHand = new Quaternion()

// The grip is specified in world coordinates by the movement solver. An
// operator can look sideways during the pull without dragging the handhold.
export function mantle(b, actor, action) {
  const { kind, t, lip, top, yaw } = action
  const climb = kind === 'climb',
    drop = kind === 'drop'
  const gripStart = climb ? 0.071 : 0.062,
    gripEnd = climb ? 0.412 : 0.184
  const rope = action.line
  const reach = rope
    ? ramp(t, 0, 0.16) * (1 - ramp(t, 0.9, 1))
    : drop
      ? 0
      : ramp(t, 0, gripStart) * (1 - ramp(t, gripEnd, gripEnd + 0.174))
  const tuck = drop
    ? pulse(t, 0, 0.49, 1)
    : climb
      ? pulse(t, 0.265, 0.637, 0.992)
      : pulse(t, 0.017, 0.452, 0.952)
  const contact = drop
    ? pulse(t, 0.689, 0.919, 1)
    : climb
      ? pulse(t, 0.753, 0.879, 1)
      : pulse(t, 0.718, 0.91, 1)
  const effort = ramp(t, 0, 0.13) * (1 - ramp(t, 0.822, 1))
  const push = climb ? pulse(t, 0.304, 0.458, 0.629) : 0
  b.hips.position.set(0, 0.866 - 0.243 * tuck - 0.136 * contact, 0.154 * push)
  b.hips.rotation.set(0, 0.169 * tuck, 0.067 * tuck)
  b.chest.rotation.set(-0.087 - 0.601 * tuck - 0.22 * contact, 0.082 * reach, -0.088 * tuck)
  b.head.rotation.set(0.328 * tuck + 0.224 * reach - 0.071 * contact, 0, 0.033 * tuck)
  b.receiver.scale.setScalar(Math.max(0.0001, 1 - effort * 1.72))
  for (const s of [-1, 1]) {
    const lead = s === 1
    const ankleY = 0.117 + (lead ? 0.318 : 0.054) * tuck + 0.077 * effort
    const ankleZ = (lead ? -0.34 : 0.258) * tuck + 0.071 * effort
    foot(
      b,
      s,
      s * (0.037 + tuck * 0.11),
      b.hips.position.y - 0.001 - ankleY,
      ankleZ,
      -0.203 * effort,
      -s * 0.057,
      s * 0.127,
    )
    const arm = b['arm' + s],
      elbow = b['elbow' + s],
      hand = b['hand' + s]
    arm.rotation.z += s * (0.811 * tuck + 0.263 * contact)
    arm.rotation.x -= 0.207 * effort
    if (reach > 0) {
      oldArm.copy(arm.quaternion)
      oldElbow.copy(elbow.quaternion)
      oldHand.copy(hand.quaternion)
      // Slide the wrists up the near face before rolling the fingers over
      // the edge. A direct interpolation of the arm angles cuts the wall.
      const curl = climb ? ramp(t, 0.158, 0.217) : 1
      const depth = -0.118 + 0.153 * curl
      if (rope) {
        const { x, z, dx, dz } = rope
        target.set(
          x + dx * 0.79 - s * dz * 0.34,
          Math.min(top + 1.23, actor.position.y + 1.73 + s * 0.11 * Math.sin(t * 27)),
          z + dz * 0.79 + s * dx * 0.34,
        )
      } else
        target.set(
          lip.x + s * 0.205 * Math.cos(yaw) - depth * Math.sin(yaw),
          Math.min(top + 0.025, actor.position.y + 1.79),
          lip.z - s * 0.205 * Math.sin(yaw) - depth * Math.cos(yaw),
        )
      target.sub(actor.position).applyQuaternion(rotation.copy(actor.quaternion).invert())
      target.sub(b.hips.position).applyQuaternion(rotation.copy(b.hips.quaternion).invert())
      target
        .sub(b.chest.position)
        .applyQuaternion(rotation.copy(b.chest.quaternion).invert())
        .sub(arm.position)
      reachWrist(arm, elbow, hand, true)
      arm.quaternion.slerp(oldArm, 1 - reach)
      elbow.quaternion.slerp(oldElbow, 1 - reach)
      hand.quaternion.slerp(oldHand, 1 - reach)
    }
  }
}

export function reachObject(b, actor, point, amount) {
  const upper = b['arm-1'],
    elbow = b['elbow-1'],
    hand = b['hand-1']
  oldArm.copy(upper.quaternion)
  oldElbow.copy(elbow.quaternion)
  oldHand.copy(hand.quaternion)
  target.copy(point).sub(actor.position).applyQuaternion(rotation.copy(actor.quaternion).invert())
  if (target.z >= 0) return
  liftWrist(b, -1, target.x, target.y + 0.033, target.z + 0.055)
  upper.quaternion.slerp(oldArm, 1 - amount)
  elbow.quaternion.slerp(oldElbow, 1 - amount)
  hand.quaternion.slerp(oldHand, 1 - amount)
}
