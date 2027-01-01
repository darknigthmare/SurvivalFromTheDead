import { gait, returnGait, leap, recovery } from './models-mocap.mjs'

// One fixed buffer per actor. Index by locomotion phase, never by renderer FPS.
// Track layout: chest pitch/yaw/roll, neck pitch and 3 channels per side.
// Walk: upper arm pitch/abduction, elbow flexion. Jump: ankle Y/Z and toe pitch.
const channels = 10
function decode(clip, frame, out, second, blend, width = channels) {
  const count = clip.length / width
  const i = Math.floor(frame)
  const a = (i % count) * width,
    b = ((i + 1) % count) * width
  const t = frame - i
  for (let k = 0; k < width; k++) {
    let v = clip[a + k] + t * (clip[b + k] - clip[a + k])
    if (blend) v += blend * (second[a + k] + t * (second[b + k] - second[a + k]) - v)
    out[k] = v * 0.001
  }
  return out
}

export function walkCapture(cycle, out, variation = 0) {
  return decode(gait, 32 * ((cycle % 4) + 4), out, returnGait, variation)
}

// Unlike the airborne legs, the recovery keeps both arms and the
// fractional compression of the hip above the ground in channel 11.
export function recoveryCapture(t, out) {
  return decode(recovery, Math.min(1, Math.max(0, t)) * (recovery.length / 11 - 1), out, null, 0, 11)
}

export function jumpCapture(vy, out) {
  const fraction = Math.min(1, Math.max(0, 0.5 - vy / 10.4))
  return decode(leap, fraction * (leap.length / channels - 1), out)
}
