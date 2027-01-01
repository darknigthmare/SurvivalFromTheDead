import { ramp, pulse } from './models-motion.mjs'

// Shoulders rise before the wrist rotates. The impact pose connects the
// last frame of the preparation to the first of the follow-through.
// Upper arm lift, abduction, elbow flex, counter-rotation and squat.
const poses = {
  walker: [1.15, 0.84, 0.83, 0.44, 0.037],
  runner: [0.33, 1.08, 1.24, 0.56, 0.091],
  brute: [2.64, 0.52, 0.57, 0.13, 0.147],
  armored: [0.96, 0.28, 1.61, 0.64, 0.06],
  sleeper: [0.37, 0.67, 1.1, 0.24, 0.135],
  screamer: [1.42, 0.97, 1.34, 0.29, 0.031],
  climber: [2.08, 0.44, 0.97, 0.45, 0.085],
  nocturnal: [0.87, 1.2, 0.51, 0.5, 0.122],
}
const blend = (a, b, t) => a + (b - a) * t
export function attackPose(b, kind, lead, t, rest, hurt, hit, lost) {
  const values = poses[kind]
  if (!values || !(t || rest || hurt || hit)) return
  const [lift, spread, curl, twist] = values
  if (lost & 3) lead = lost & 1 ? 1 : -1
  const draw = pulse(t, 0, 0.61, 1)
  const release = Math.max(hit, ramp(t, 0.62, 1))
  const follow = rest ? pulse(rest, 0, 0.57, 1) : 0
  const stagger = ramp(hurt)
  const both = kind === 'brute' || kind === 'sleeper'
  b.chest.rotation.x += 0.22 * draw - 0.17 * follow + 0.26 * stagger
  b.chest.rotation.y += lead * (twist * (draw - 0.57 * release - 0.84 * follow) - 0.23 * stagger)
  b.chest.rotation.z += lead * (-0.14 * draw + 0.15 * follow + 0.19 * stagger)
  b.head.rotation.x += 0.13 * release - 0.24 * draw - 0.21 * stagger
  b.head.rotation.y -= lead * twist * (0.78 * draw - 0.36 * release)
  b.jaw.rotation.x -= 0.21 * draw + 0.17 * release + 0.082 * follow
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1,
      active = both || lead === s
    const arm = b['arm' + s].rotation,
      elbow = b['elbow' + s].rotation,
      hand = b['hand' + s].rotation
    const pull = draw * (active ? 1 : 0.48)
    arm.x = blend(arm.x, lift, pull)
    arm.z = blend(arm.z, s * spread, pull)
    elbow.x = blend(elbow.x, curl, pull)
    const reach = release * (active ? 1 : 0.4)
    arm.x = blend(arm.x, kind === 'armored' ? 1.22 : 1.75, reach)
    arm.z = blend(arm.z, s * 0.11, reach)
    elbow.x = blend(elbow.x, kind === 'armored' ? 0.96 : 0.17, reach)
    arm.y += s * (0.22 * pull + 0.32 * follow)
    arm.x -= 0.42 * follow + 0.35 * stagger
    arm.z += s * (0.3 * follow + 0.31 * stagger)
    hand.z += s * (0.59 * pull - 0.36 * reach)
    hand.x += 0.38 * pull - 0.49 * reach - 0.27 * follow
  }
}
export function attackDrop(kind, t, rest, hurt) {
  return poses[kind]
    ? poses[kind][4] * (pulse(t, 0, 0.55, 1) + 0.72 * pulse(rest, 0, 0.59, 1)) + 0.088 * ramp(hurt)
    : 0
}
