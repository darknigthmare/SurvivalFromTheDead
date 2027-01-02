import { floorUnder } from './earth-lofts.mjs'
import { Vector3, Quaternion } from 'three'
import { foot, ramp, liftWrist, limitAnkle } from './models-motion.mjs'
import { cargoFloor } from './air-contact.mjs'
import { location, rise, run, side, treadCount } from './heights-layout.mjs'
import { grade } from './alps-layout.mjs'

// Blend a shorter, longer-loaded stride in at the two landings.
export function stairLoad(world, p) {
  if (world?.phase !== 'heights') return 0
  const site = location(p)
  if (!site || Math.abs(p.x - site.x) > 2.35) return 0
  return 1 - ramp(Math.abs(p.z - site.z), run / 2 - run / treadCount / 2, run / 2 + run / treadCount)
}

// Unlike navigation, which takes the average slope, this uses the top of
// the particular tread under a boot. At a landing, floor is the nearest
// reference level so upward and downward patrols see the same staircase.
export function contactFloor(g, x, z, reference, swing = 0) {
  if (!g) return reference
  if (g.phase === 'plane') return cargoFloor(g, z)
  if (g.phase === 'earth' && (g.baseSpace?.ground || reference > 0.9)) return floorUnder(g, x, z, reference)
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
const anchor = (s) => ({
  s,
  down: false,
  x: 0,
  z: 0,
  dx: 0,
  dz: 0,
  yaw: 0,
  roll: 0,
  ground: 0,
  weight: 0,
  pivot: 0,
  liftOff: 0,
  offsetX: 0,
  offsetZ: 0,
})
export const newContacts = () => [anchor(-1), anchor(1)]
const shortAngle = (r) => Math.atan2(Math.sin(r), Math.cos(r))

// Capture touchdown in world space. Do not integrate the server's speed
// estimate: a push, decompression or crowded aisle can move the root in
// another direction. At toe-off carry the residual through early swing.
export function contactTarget(actor, state, world, x, z, roll, angle, swing, pace, reset, elapsed = 0) {
  const a = actor.rotation.y
  const c = Math.cos(a),
    s = Math.sin(a)
  // Keep the soles on opposite sides, even during a strafe reversal.
  x = state.s * Math.max(0.073, x * state.s)
  const u = x * actor.scale.x,
    v = z * actor.scale.z
  const wx = actor.position.x + c * u + s * v,
    wz = actor.position.z - s * u + c * v
  // Capture the last millimetres of heel strike on this frame. During
  // a pivot, waiting one more tick can move a touching shoe several cm.
  const settle = Math.min(0.135, 0.049 / Math.sqrt(Math.max(0.01, pace)))
  const down = swing <= settle || swing >= 1 - settle || pace < 0.015
  const rx = state.x - actor.position.x,
    rz = state.z - actor.position.z
  const gap = (state.s * (rx * c - rz * s)) / actor.scale.x
  const parked = Math.hypot(rx, rz) / actor.scale.z
  const turn = shortAngle(state.yaw - a)
  state.liftOff = 0
  if (reset || (down && !state.down && !state.pivot) || Math.abs(turn) > 1.24 || parked > 0.74) {
    state.x = wx
    state.z = wz
    state.yaw = a
    state.pivot = 0
    state.offsetX = state.offsetZ = 0
  } else if (down && !state.pivot && elapsed) {
    // The inside boot opens the turn, the outside boot catches up.
    // A shove can also unload a foot before the nominal end of stance.
    const threshold = turn * state.s > 0 ? 0.34 : 0.62
    if (
      Math.abs(turn) > threshold ||
      gap < 0.072 ||
      parked > 0.55 ||
      (pace < 0.015 && Math.hypot(wx - state.x, wz - state.z) > (state.s < 0 ? 0.155 : 0.19))
    ) {
      state.pivot = Number.EPSILON
      state.startYaw = a
    }
  }
  state.down = down
  if (down || state.pivot) {
    state.offsetX = state.x - wx
    state.offsetZ = state.z - wz
  }
  let lock = down ? 1 : 1 - ramp(swing, 0, 0.64)
  if (state.pivot) {
    const progress = Math.max(state.pivot + elapsed / 0.174, Math.abs(shortAngle(a - state.startYaw)) / 0.34)
    // At 93% the sole is already within 3 mm of the deck. Latch this
    // world position before a shove can drag it back on the next frame.
    const t = progress >= 0.93 ? 1 : progress
    state.liftOff = 0.058 * Math.sin(t * Math.PI) ** 2
    lock = 1 - ramp(t, 0.07, 0.93)
    state.pivot = t < 1 ? t : 0
    if (t === 1) {
      state.x = wx
      state.z = wz
      state.yaw = a
      state.offsetX = state.offsetZ = 0
    }
  }
  let px = wx + state.offsetX * lock
  let pz = wz + state.offsetZ * lock
  if (!down && !state.pivot && swing < settle + 0.115 && !reset) {
    // Unload the toe in world space before following a changing stride.
    const leave = ramp(swing, settle, settle + 0.115)
    px = state.x + (px - state.x) * leave
    pz = state.z + (pz - state.z) * leave
  }
  state.weight = lock
  state.localX = ((px - actor.position.x) * c - (pz - actor.position.z) * s) / actor.scale.x
  state.localZ = ((px - actor.position.x) * s + (pz - actor.position.z) * c) / actor.scale.z
  if (state.localX * state.s < 0.071) {
    const adjust = (0.071 * state.s - state.localX) * actor.scale.x
    px += c * adjust
    pz -= s * adjust
    state.localX = 0.071 * state.s
  }
  state.ground = contactFloor(world, px, pz, actor.position.y, down ? 0 : swing)
  state.angle = angle + shortAngle(state.yaw - a) * lock
  state.roll = down ? 0 : roll * ramp(swing, 0, 0.19)
  state.slope = state.crossSlope = 0
  if (world?.phase === 'alps' || (world?.phase === 'plane' && !world.flight)) {
    const near = contactFloor(world, px, pz - 0.09, actor.position.y)
    const far = contactFloor(world, px, pz + 0.09, actor.position.y)
    state.slope = (far - near) / 0.18
  } else if (world?.phase === 'earth' && world.baseSpace?.ground) {
    // Estimate both axes on a continuous street surface. Exclude a riser
    // or a bridge edge from the normal when one sample straddles the drop.
    const height = world.baseSpace.ground
    state.slope = gradeAt(height(px, pz - 0.09), state.ground, height(px, pz + 0.09))
    state.crossSlope = gradeAt(height(px - 0.09, pz), state.ground, height(px + 0.09, pz))
  }
}

function gradeAt(a, b, c) {
  return Math.abs(a + c - 2 * b) < 0.006 && Math.abs(c - a) < 0.09 ? (c - a) / 0.18 : 0
}

const maxLength = Math.hypot(0.404, 0.041) + Math.hypot(0.348, 0.047) - 0.0002
const sole = new Vector3()
// Lower the pelvis only as much as the shorter support chain requires.
// Solving both targets first prevents the first knee drifting when the
// opposite foot drops to a lower stair.
export function solveContacts(actor, b, contacts, stairs = 0) {
  const hip = b.hips
  if (stairs) {
    // On flights of stairs, navigation interpolates at mid-riser. The
    // hip and trunk have to follow the load on the actual upper surface.
    hip.position.y += stairs * 0.1
    hip.position.z += stairs * 0.14
    b.chest.rotation.x -= stairs * 0.156
  }
  let ceiling = hip.position.y
  for (const p of contacts) {
    socket.copy(b['leg' + p.s].position).applyQuaternion(hip.quaternion)
    p.dx = p.localX - hip.position.x - socket.x
    p.dz = p.localZ - hip.position.z - socket.z
    p.dy = socket.y - p.lift - p.liftOff - (p.ground - actor.position.y) / actor.scale.y
    const vertical = Math.sqrt(Math.max(0, maxLength ** 2 - p.dx ** 2 - p.dz ** 2))
    ceiling = Math.min(ceiling, vertical - p.dy)
  }
  hip.position.y = Math.max(hip.position.y - 0.225, ceiling)
  for (const p of contacts) {
    const s = p.s
    const slope = p.slope || p.crossSlope
    if (slope) {
      const sn = Math.sin(actor.rotation.y),
        c = Math.cos(actor.rotation.y)
      normal
        .set(
          ((sn * p.slope - c * p.crossSlope) * actor.scale.x) / actor.scale.y,
          1,
          (-(c * p.slope + sn * p.crossSlope) * actor.scale.z) / actor.scale.y,
        )
        .normalize()
      rotation.setFromUnitVectors(up, normal)
    } else normal.copy(up)
    const ankle = b['ankle' + s]
    let heel = 0
    for (let pass = 0; pass < 4; pass++) {
      foot(b, s, p.dx, hip.position.y + p.dy - heel, p.dz, p.roll, p.angle, 0.052 * s)
      if (slope) {
        q1.copy(hip.quaternion)
          .multiply(b['leg' + s].quaternion)
          .multiply(b['knee' + s].quaternion)
        q2.copy(q1).invert().multiply(rotation).multiply(q1)
        ankle.quaternion.premultiply(q2)
      }
      // When the tibia reaches its stop, take weight on the toe or heel.
      // Fit the sole envelope from models-body before resolving the knee.
      const constrained = limitAnkle(ankle)
      if (pass === 3 || (!constrained && !p.roll)) break
      if (!slope)
        q1.copy(hip.quaternion)
          .multiply(b['leg' + s].quaternion)
          .multiply(b['knee' + s].quaternion)
      sole.copy(normal).applyQuaternion(q1.multiply(ankle.quaternion).invert())
      const bottom = 0.114 * sole.y + Math.max(0.212 * sole.z, -0.077 * sole.z) + 0.061 * Math.abs(sole.x)
      const clearance = bottom / normal.y - p.lift - p.liftOff
      if (clearance - heel < 0.0004) break
      heel += (clearance - heel) * 1.12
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
