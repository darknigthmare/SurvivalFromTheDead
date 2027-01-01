import { Vector3, Quaternion } from 'three'
import { foot, ramp, liftWrist } from './models-motion.mjs'
import { cargoFloor } from './air-contact.mjs'
import { location, rise, run, side, treadCount } from './heights-layout.mjs'
import { grade } from './alps-layout.mjs'

// Unlike navigation, which takes the average slope, this uses the top of
// the particular tread under a boot. At a landing, floor is the nearest
// reference level so upward and downward patrols see the same staircase.
export function contactFloor(g, x, z, reference, swing = 0) {
  if (!g) return reference
  if (g.phase === 'plane') return cargoFloor(g, z)
  if (g.phase === 'earth' && g.baseSpace?.ground) return g.baseSpace.ground(x, z)
  if (g.phase === 'alps') return grade(z)
  if (g.phase !== 'heights') return reference
  const site = location({ x, z })
  const level = Math.round(reference / rise)
  if (!site || Math.abs(x - site.x) > 2.35 || Math.abs(z - site.z) >= run / 2 + run / treadCount)
    return level * rise
  const s = Math.sign(x - site.x)
  const start = side(level) === s ? level : level - 1
  if (start < -1 || start >= site.top || (g.heights?.damage?.stairs && site.id === 'estate' && start === 0))
    return level * rise
  const progress = (0.5 - (s * (z - site.z)) / run) * treadCount
  const top = Math.max(0, Math.min(treadCount, Math.floor(progress) + 1))
  // While the boot is airborne, arc above the line joining the stair noses.
  // At heel strike the exact tread surface takes the weight again.
  const blend = ramp(swing, 0, 0.19) * (1 - ramp(swing, 0.81, 1))
  const clearance = Math.min(treadCount, progress + 1) - top
  return (start + (top + clearance * blend) / treadCount) * rise
}

const temp = new Vector3(),
  socket = new Vector3(),
  rotation = new Quaternion()
const up = new Vector3(0, 1, 0),
  normal = new Vector3()
const q1 = new Quaternion(),
  q2 = new Quaternion(),
  q3 = new Quaternion()
const anchor = (s) => ({ s, down: false, x: 0, z: 0, dx: 0, dz: 0, yaw: 0, roll: 0, ground: 0, weight: 0 })
export const newContacts = () => [anchor(-1), anchor(1)]

// Capture touchdown in world space. Do not integrate the server's speed
// estimate: a push, decompression or crowded aisle can move the root in
// another direction. At toe-off carry the residual through early swing.
export function contactTarget(actor, state, world, x, z, roll, angle, swing, pace, reset) {
  const a = actor.rotation.y
  const c = Math.cos(a),
    s = Math.sin(a)
  const u = x * actor.scale.x,
    v = z * actor.scale.z
  const wx = actor.position.x + c * u + s * v,
    wz = actor.position.z - s * u + c * v
  const down = swing <= 0 || pace < 0.015
  const parked = Math.hypot(state.x - actor.position.x, state.z - actor.position.z)
  if (
    reset ||
    (down && !state.down) ||
    parked > 0.49 * actor.scale.z ||
    Math.abs(state.yaw - a) > 2 * Math.PI + 0.001
  ) {
    state.x = wx
    state.z = wz
    state.yaw = a
    state.offsetX = state.offsetZ = 0
  }
  state.down = down
  if (down) {
    state.offsetX = state.x - wx
    state.offsetZ = state.z - wz
  }
  const lock = down ? 1 : 1 - ramp(swing, 0, 0.64)
  const px = wx + state.offsetX * lock
  const pz = wz + state.offsetZ * lock
  state.weight = lock
  state.localX = ((px - actor.position.x) * c - (pz - actor.position.z) * s) / actor.scale.x
  state.localZ = ((px - actor.position.x) * s + (pz - actor.position.z) * c) / actor.scale.z
  state.ground = contactFloor(world, px, pz, actor.position.y, down ? 0 : swing)
  const diff = state.yaw - a
  state.angle = angle + Math.atan2(Math.sin(diff), Math.cos(diff)) * lock
  state.roll = down ? 0 : roll * ramp(swing, 0, 0.19)
  state.slope = 0
  if (world?.phase === 'alps' || (world?.phase === 'plane' && !world.flight)) {
    const near = contactFloor(world, px, pz - 0.09, actor.position.y)
    const far = contactFloor(world, px, pz + 0.09, actor.position.y)
    state.slope = (far - near) / 0.18
  }
}

const maxLength = Math.hypot(0.404, 0.041) + Math.hypot(0.348, 0.047) - 0.0002
// Lower the pelvis only as much as the shorter support chain requires.
// Solving both targets first prevents the first knee drifting when the
// opposite foot drops to a lower stair.
export function solveContacts(actor, b, contacts) {
  const hip = b.hips
  let ceiling = hip.position.y
  for (const p of contacts) {
    socket.copy(b['leg' + p.s].position).applyQuaternion(hip.quaternion)
    p.dx = p.localX - hip.position.x - socket.x
    p.dz = p.localZ - hip.position.z - socket.z
    p.dy = socket.y - p.lift - (p.ground - actor.position.y) / actor.scale.y
    const vertical = Math.sqrt(Math.max(0, maxLength ** 2 - p.dx ** 2 - p.dz ** 2))
    ceiling = Math.min(ceiling, vertical - p.dy)
  }
  hip.position.y = Math.max(hip.position.y - 0.225, ceiling)
  for (const p of contacts) {
    const s = p.s
    foot(b, s, p.dx, hip.position.y + p.dy, p.dz, p.roll, p.angle, 0.052 * s)
    if (p.slope) {
      normal.set(Math.sin(actor.rotation.y) * p.slope, 1, -Math.cos(actor.rotation.y) * p.slope).normalize()
      rotation.setFromUnitVectors(up, normal)
      q1.copy(hip.quaternion)
        .multiply(b['leg' + s].quaternion)
        .multiply(b['knee' + s].quaternion)
      q2.copy(q1).invert().multiply(rotation).multiply(q1)
      b['ankle' + s].quaternion.premultiply(q2)
    }
  }
}

export function gripSurface(actor, b, goal, side = -1) {
  const arm = b['arm' + side],
    elbow = b['elbow' + side],
    hand = b['hand' + side]
  temp
    .set(goal.x, goal.y, goal.z)
    .sub(actor.position)
    .applyQuaternion(rotation.copy(actor.quaternion).invert())
    .divide(actor.scale)
  q1.copy(arm.quaternion)
  q2.copy(elbow.quaternion)
  q3.copy(hand.quaternion)
  liftWrist(b, side, temp.x, temp.y, temp.z)
  const fade = 1 - (goal.weight ?? 1)
  arm.quaternion.slerp(q1, fade)
  elbow.quaternion.slerp(q2, fade)
  hand.quaternion.slerp(q3, fade)
}
