import { foot, liftWrist } from './models-motion.mjs'
import { Quaternion } from 'three'
const jointA = new Quaternion(),
  jointB = new Quaternion(),
  jointC = new Quaternion()
function restingFoot(b, s, weight) {
  const leg = b['leg' + s],
    knee = b['knee' + s],
    ankle = b['ankle' + s]
  jointA.copy(leg.quaternion)
  jointB.copy(knee.quaternion)
  jointC.copy(ankle.quaternion)
  foot(b, s, 0.078 * s, b.hips.position.y - 0.116, -0.391 * weight, 0, -s * 0.079, s * 0.106)
  leg.quaternion.slerp(jointA, 1 - weight)
  knee.quaternion.slerp(jointB, 1 - weight)
  ankle.quaternion.slerp(jointC, 1 - weight)
}
// Rotations are relative to the parent in the standing bind pose. The
// solver above this layer keeps its feet and phase for the return to gait.
const sides = [-1, 1]
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const mix = (x, y, k) => x + (y - x) * k
function pose(bone, w, x, y = 0, z = 0) {
  const r = bone.rotation
  r.set(mix(r.x, x, w), mix(r.y, y, w), mix(r.z, z, w))
}
export function idlePose(b, t, seed, rest, rise, latent, alert, crawl, brace, lost, speed, windup, attack) {
  const phase = t * 1.72 + seed,
    breathe = Math.sin(phase),
    side = Math.cos(seed * 17) > 0 ? 1 : -1
  const hips = b.hips,
    h = hips.position
  if (rest) {
    // Head leads the shoulders. Feet tuck under the seat before weight transfer.
    const lying = rest === 'floor'
    const lift = smooth((rise - 0.32) / 0.68)
    const sit = lying ? smooth((rise - 0.08) / 0.54) : 1
    const wake = smooth(rise / 0.33)
    const w = 1 - lift,
      fold = Math.sin(Math.PI * lift)
    h.y = mix(h.y, 0.56 - (1 - sit) * 0.37, w) - 0.024 * fold
    h.z = mix(h.z, 0.02, w) - 0.055 * fold
    pose(hips, w, (1 - sit) * 1.5 - 0.14 * fold, 0, side * (1 - sit) * 0.14)
    pose(
      b.chest,
      w,
      -0.36 * (1 - wake) - 0.09 - 0.38 * fold + 0.014 * breathe + 0.39 * (1 - sit),
      0.07 * side,
      0.105 * side * (1 - wake),
    )
    pose(
      b.head,
      w,
      -0.58 * (1 - wake) + 0.19 * wake + 0.025 * breathe - 0.27 * (1 - sit),
      side * (0.33 - 0.58 * wake),
      -0.26 * side * (1 - wake),
    )
    pose(b.jaw, w, -0.07 - 0.14 * wake - 0.026 * breathe)
    for (const s of sides) {
      pose(b['leg' + s], w, 0.03 + 1.54 * sit - 0.24 * fold, s * 0.08, s * (0.09 + 0.1 * sit))
      pose(b['knee' + s], w, -0.055 - 1.42 * sit - 0.18 * fold)
      pose(b['ankle' + s], w, -0.15 + 0.28 * fold, s * 0.19)
      if (sit * w > 0) restingFoot(b, s, sit * w)
      pose(
        b['arm' + s],
        w,
        0.09 + 0.49 * sit + 0.48 * fold + 0.16 * wake,
        0,
        s * (0.17 + 0.12 * (s === side)),
      )
      pose(b['elbow' + s], w, 0.15 + 0.71 * sit - 0.42 * fold, 0, -s * 0.44)
      pose(b['hand' + s], w, -0.19 - 0.26 * wake, s * 0.16)
    }
  } else if (crawl) {
    const w = smooth(crawl),
      rate = Math.min(1, speed * 2)
    const pulse = t * 5.2 + seed,
      pull = Math.sin(pulse) * rate
    const reach = windup * 0.26 + attack * 0.39
    h.y = mix(h.y, 0.154 + 0.012 * breathe + 0.023 * pull * pull, w)
    h.z = mix(h.z, 0.46 - 0.058 * pull, w)
    h.x = mix(h.x, 0.045 * pull, w)
    pose(hips, w, -1.47, 0.081 * pull, 0.03 * side)
    pose(b.chest, w, 0.29 + reach * 0.22 + 0.05 * pull, 0.21 * pull, -brace * 0.12)
    pose(b.head, w, 0.94 + 0.08 * breathe + 0.26 * reach, 0.12 * side, -0.07 * pull)
    for (const s of sides) {
      const intact = !(lost & (s < 0 ? 1 : 2))
      const hold = brace === s && intact
      const drive = lost & 3 ? pull : s * pull
      pose(b['leg' + s], w, 0.006 + 0.11 * drive, 0, 0.19 * s)
      pose(b['knee' + s], w, -0.14 - 0.09 * drive)
      pose(
        b['arm' + s],
        w,
        hold ? 1.98 : intact ? 1.68 + 0.54 * drive + reach : 1.04,
        0,
        s * (hold ? 0.98 : 0.31),
      )
      pose(b['elbow' + s], w, 0.93 - 0.34 * drive - 0.44 * reach, 0, -s * 0.26)
      pose(b['hand' + s], w, -0.56 - 0.25 * drive, s * 0.12)
      const arm = b['arm' + s],
        elbow = b['elbow' + s]
      jointA.copy(arm.quaternion)
      jointB.copy(elbow.quaternion)
      const swing = Math.max(0, Math.cos(pulse) * (lost & 3 ? 1 : s)) * rate
      const lift = hold ? 0.317 : 0.098 + 0.095 * swing + reach * 0.31
      liftWrist(
        b,
        s,
        hold ? s * 0.533 : s * 0.261,
        intact ? lift : 0.159,
        hold ? -0.24 : -0.339 - 0.14 * drive - 0.12 * reach,
      )
      arm.quaternion.slerp(jointA, 1 - w)
      elbow.quaternion.slerp(jointB, 1 - w)
    }
  } else {
    const w = smooth(latent) * (1 - Math.min(1, speed))
    const shift = Math.sin(seed + t * 0.51)
    pose(b.chest, w, -0.28 + 0.018 * breathe + 0.086 * alert, 0.05 * shift, 0.047 * side)
    pose(b.head, w, -0.32 + 0.51 * alert + 0.045 * Math.sin(t * 1.15 + seed), 0.13 * shift, 0.105 * side)
    pose(b.jaw, w, -0.08 - 0.014 * breathe)
    for (const s of sides) {
      pose(b['arm' + s], w, 0.29 + s * 0.042 * shift + 0.08 * breathe, 0, s * 0.14)
      pose(b['elbow' + s], w, 0.11 + 0.11 * (side === s) + 0.038 * breathe, 0, -s * 0.077)
      pose(b['hand' + s], w, -0.207, s * 0.14)
    }
  }
}

export function assistPose(b, assist, slot, t) {
  const w = smooth(Math.min(assist.progress, 1 - assist.progress) * 9)
  const treating = assist.medic === slot
  const press = 0.05 * Math.sin(t * 4.6)
  pose(b.chest, w, treating ? -0.36 + press : -0.22, 0.16 * assist.side)
  pose(b.head, w, -0.59)
  b.receiver.scale.setScalar(Math.max(0.0001, 1 - 5 * w))
  pose(b.receiver, w, 0.98)
  for (const s of sides) {
    pose(b['arm' + s], w, treating ? 1.3 + press : s === assist.side ? 1.24 : 0.44, 0, s * 0.107)
    pose(b['elbow' + s], w, treating ? 0.46 - press : 0.895, 0, -s * 0.61)
    const arm = b['arm' + s],
      elbow = b['elbow' + s]
    jointA.copy(arm.quaternion)
    jointB.copy(elbow.quaternion)
    liftWrist(
      b,
      s,
      treating ? 0.115 * s : 0.214 * s,
      treating ? 1.12 + press * 0.5 : 1.04,
      treating ? -0.501 : -0.418,
    )
    arm.quaternion.slerp(jointA, 1 - w)
    elbow.quaternion.slerp(jointB, 1 - w)
  }
}

// Les coordonnées cibles restent dans le repère du corps, même en rotation.
export function selfCarePose(b, { kind, progress: t, side }) {
  const w = smooth(Math.min(t * 8, (1 - t) * 9))
  const armSide = side || -1
  const dose = kind === 'tablet' ? smooth((t - 0.41) / 0.4) * (1 - smooth((t - 0.8) / 0.19)) : 0
  const orbit = kind === 'arm' || kind === 'bleed' ? smooth((t - 0.14) / 0.64) * Math.PI * 4.5 : 0
  const pressure = kind === 'finger' ? Math.sin(Math.PI * t) * 0.042 : 0
  const brace = Number(kind === 'fracture')
  pose(b.chest, w, -0.22 - 0.31 * brace, -armSide * 0.11)
  pose(b.head, w, -0.57 + 0.63 * dose)
  b.receiver.scale.setScalar(Math.max(0.0001, 1 - 5 * w))
  for (const s of sides) {
    const helper = s !== armSide
    const arm = b['arm' + s],
      elbow = b['elbow' + s]
    pose(arm, w, 1.08, 0, s * 0.14)
    pose(elbow, w, 0.77, 0, -s * 0.59)
    pose(b['hand' + s], w, -0.1 + (helper ? 0.13 * Math.sin(orbit) : 0), -0.27 * s)
    jointA.copy(arm.quaternion)
    jointB.copy(elbow.quaternion)
    liftWrist(
      b,
      s,
      s * (helper ? -0.013 + pressure + 0.076 * Math.sin(orbit) : 0.064),
      1.16 - 0.24 * brace + (helper ? 0.087 * Math.cos(orbit) + 0.325 * dose : 0),
      -0.392 + (helper ? 0.115 + 0.068 * Math.sin(orbit) + 0.108 * dose : 0),
    )
    arm.quaternion.slerp(jointA, 1 - w)
    elbow.quaternion.slerp(jointB, 1 - w)
  }
}
