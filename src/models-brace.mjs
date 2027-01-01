import { recoveryCapture } from './models-capture.mjs'
import { cabinInertia } from './cabin-dynamics.mjs'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { cargoFloor } from './air-contact.mjs'
import { cargo } from './cargo-layout.mjs'
import { liftWrist, ramp } from './models-motion.mjs'

// Centre of pressure on the hypothenar eminence of the ungloved hand,
// in the bind frame of the wrist from models-body.mjs. The long axis of
// the palm points down (-Y). The fingers bend toward the sagittal plane.
const palms = [-1, 1].map((s) => ({
  s,
  contact: new Vector3(-s * 0.035, -0.054, -0.014),
  rotation: new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(new Vector3(0, s, 0), new Vector3(0, 0, 1), new Vector3(s, 0, 0)),
  ),
}))
const up = new Vector3(0, 1, 0),
  across = new Vector3(1, 0, 0)
const basis = new Quaternion(),
  world = new Quaternion(),
  parent = new Quaternion()
const bend = new Vector3(),
  back = new Vector3()
const local = new Vector3(),
  wrist = new Vector3(),
  socket = new Vector3()
const align = new Quaternion()
const contact = new Vector3()

// One fixed pressure point per hand, attached to the furniture, not to the
// moving pelvis. The flexible hem sags toward the middle of the canvas.
function support(g, origin, z, seat, litter, s) {
  const edge = Math.sign(origin)
  if (seat && !g.flight) {
    const u = 0.117,
      arm = 0.205
    const sag = Math.sin(Math.PI * u) * Math.cos((arm * Math.PI) / 0.579)
    const y = cargo.seat - 0.039 * sag + 0.003 * Math.cos(23 * u)
    contact.set(edge * (1.106 + u * 0.396), y, z - edge * s * arm)
    return (edge * Math.PI) / 2
  }
  if (seat) {
    contact.set(edge * (s === edge ? 1.336 : 0.699), 0.6875, z - 0.212)
    return 0
  }
  const sign = g.flight ? 1 : -1
  const pz = z + sign * (litter ? 0.162 : 0.226)
  contact.set(origin + sign * s * (litter ? 0.239 : 0.249), litter ? 0.724 : cargoFloor(g, pz), pz)
  return g.flight ? 0 : Math.PI
}

export function wakeBrace(actor, b, g, rest, t, origin, litter, lost) {
  if (!g || origin == null || !t) return
  const seat = rest === 'seat'
  const cargoSeat = seat && !g.flight
  // Flex before loading the hands, extend as the opposite boot takes over.
  const brace = ramp(t, 0.025, 0.173) * (1 - ramp(t, 0.368, 0.678))
  if (!brace) return
  if (cargoSeat) b.chest.rotation.x -= 0.287 * brace
  for (const palm of palms) {
    const s = palm.s
    if (lost & (s < 0 ? 1 : 2)) continue
    const inside = s === -Math.sign(origin)
    const lock = seat ? (inside ? 0.14 : 0.175) : 0.213
    const release = seat ? (cargoSeat ? 0.39 : inside ? 0.436 : 0.341) : litter ? 0.285 : 0.295
    const weight = ramp(t, 0.024, lock) * (1 - ramp(t, release, release + 0.213))
    if (!weight) continue
    const yaw = support(g, origin, actor.position.z, seat, litter, s)
    plantPalm(actor, b, s, contact, yaw, weight)
  }
}

export function plantPalm(actor, b, s, goal, yaw, weight) {
  const palm = palms[s < 0 ? 0 : 1]
  // Align the palm to the deck and raise the curled fingertips by a few
  // millimetres. Counter-rotate both the turning actor and its shoulders.
  world.setFromAxisAngle(up, yaw).multiply(align.setFromAxisAngle(across, -0.115)).multiply(palm.rotation)
  basis.copy(actor.quaternion).invert()
  local.copy(goal).sub(actor.position).applyQuaternion(basis).divide(actor.scale)
  world.premultiply(basis)
  wrist.copy(palm.contact).applyQuaternion(world)
  local.sub(wrist)
  const arm = b['arm' + s],
    elbow = b['elbow' + s],
    hand = b['hand' + s]
  socket
    .copy(arm.position)
    .applyQuaternion(b.chest.quaternion)
    .add(b.chest.position)
    .applyQuaternion(b.hips.quaternion)
    .add(b.hips.position)
  // Blend in Cartesian space. A joint-only interpolation sweeps the
  // elbow in a long arc whenever the pelvis passes the support point.
  parent.copy(b.hips.quaternion).multiply(b.chest.quaternion).multiply(arm.quaternion)
  wrist.copy(elbow.position).applyQuaternion(parent).add(socket)
  parent.multiply(elbow.quaternion)
  socket.copy(hand.position).applyQuaternion(parent).add(wrist)
  local.lerp(socket, 1 - weight)
  world.slerp(parent.multiply(hand.quaternion), 1 - weight)
  bend
    .copy(elbow.position)
    .applyQuaternion(arm.quaternion)
    .lerp(back.set(s * 0.143, -0.27, 0.23), weight)
  liftWrist(b, s, local.x, local.y, local.z, bend)
  parent
    .copy(b.hips.quaternion)
    .multiply(b.chest.quaternion)
    .multiply(arm.quaternion)
    .multiply(elbow.quaternion)
  hand.quaternion.copy(parent.invert()).multiply(world)
}

// Non-looping FAIR recovery. Weight the measured torso and arms while
// reserving the legs for the contact solver. Mirror the leading arm when
// the gust comes from the opposite side. Filter the start and release.
const capture = new Float32Array(11)
function recoverBalance(b, air) {
  const t = (air.gust - 0.27) / 0.597
  if (!(t > 0 && t < 1)) return
  const edge = Math.min(1, t / 0.09, (1 - t) / 0.32)
  const k = air.intensity * 0.78 * edge * edge * (3 - 2 * edge)
  const c = recoveryCapture(t, capture)
  const mirror = air.side
  const mix = (v, w) => v + (w - v) * k
  b.hips.position.y -= 0.318 * k * Math.max(0, c[10])
  b.chest.rotation.x = mix(b.chest.rotation.x, c[0])
  b.chest.rotation.y = mix(b.chest.rotation.y, c[1] * mirror)
  b.chest.rotation.z = mix(b.chest.rotation.z, c[2] * mirror)
  b.head.rotation.x = mix(b.head.rotation.x, c[3])
  for (const s of [-1, 1]) {
    const i = s * mirror < 0 ? 4 : 7
    const arm = b['arm' + s].rotation,
      fore = b['elbow' + s].rotation
    arm.x = mix(arm.x, c[i] + 0.083)
    arm.z = mix(arm.z, c[i + 1] * mirror - 0.11 * s)
    fore.x = mix(fore.x, c[i + 2] - 0.53)
  }
}

export function balanceCabin(actor, b, g, low, time, freeHands) {
  const lag = Math.min(0.18, Math.max(0, (g.time ?? time) - time))
  const air = cabinInertia(g, g.phaseTime - lag)
  const { bank, pitch, load } = air
  if (!bank && !pitch) return
  if (freeHands) recoverBalance(b, air)
  const sin = Math.sin(actor.rotation.y),
    cos = Math.cos(actor.rotation.y)
  const lateral = (bank * cos - pitch * sin) * (1 - 0.51 * low)
  const longitudinal = (bank * sin + pitch * cos) * (1 - 0.51 * low)
  // Flex knees on a positive vertical load. Counterbalance at the pelvis
  // before the stance solver locks the ankles to the moving floor.
  b.hips.position.x -= 0.33 * lateral
  b.hips.position.z -= 0.29 * longitudinal
  b.hips.position.y -= 0.162 * Math.max(0, load - 1) + 0.14 * Math.abs(lateral)
  b.hips.rotation.z += 0.43 * lateral
  b.chest.rotation.z += 0.52 * lateral
  b.chest.rotation.x -= 0.71 * longitudinal
  b.head.rotation.z -= 0.38 * lateral
  b.head.rotation.x += 0.22 * longitudinal
}
