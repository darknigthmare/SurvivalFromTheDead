import { gait, leap } from './models-mocap.mjs'

// One fixed buffer per actor. Index by locomotion phase, never by renderer FPS.
// Track layout: chest pitch/yaw/roll, neck pitch and 3 channels per side.
// Walk: upper arm pitch/abduction, elbow flexion. Jump: ankle Y/Z and toe pitch.
const channels = 10
function decode(clip, frame, out) {
  const count = clip.length / channels
  const i = Math.floor(frame)
  const a = (i % count) * channels,
    b = ((i + 1) % count) * channels
  const t = frame - i
  for (let k = 0; k < channels; k++) out[k] = (clip[a + k] + t * (clip[b + k] - clip[a + k])) * 0.001
  return out
}

export function walkCapture(cycle, out) {
  return decode(gait, 32 * ((cycle % 4) + 4), out)
}

export function jumpCapture(vy, out) {
  const fraction = Math.min(1, Math.max(0, 0.5 - vy / 10.4))
  return decode(leap, fraction * (leap.length / channels - 1), out)
}
