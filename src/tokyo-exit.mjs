// The ticket and inventory have already been settled by the simulation.
// The local departure uses no additional game ticks or inventory changes.
const ease = (t) => {
  t = Math.min(1, Math.max(0, t))
  return t * t * (3 - 2 * t)
}
export function rideView(g) {
  const r = g.railFilm,
    t = r.time,
    enter = ease(t / 2.42)
  const close = ease((t - 2.67) / 0.91)
  const roll = Math.max(0, t - 3.68)
  const offset = 2.15 * roll ** 2
  const look = ease((t - 2.04) / 1.31)
  const glance = ease((t - 3.55) / 1.35)
  const sway = Math.sin(t * 11) * 0.033 * (1 - enter)
  const d = g.player.yaw - r.yaw
  const yaw =
    1.48 * look + 1.17 * glance + Math.max(-0.49, Math.min(0.49, Math.atan2(Math.sin(d), Math.cos(d)))) * look
  const x = r.x + (5.15 - r.x) * ease(t / 1.53) + offset
  const y = 1.59 + 0.076 * enter + sway + Math.sin(roll * 22) * 0.012
  return {
    x,
    y,
    z: r.z + (-85.41 - r.z) * enter,
    yaw,
    pitch: -0.054 + 0.024 * glance,
    offset,
    open: 1 - close,
  }
}
export function boardCamera(g, camera) {
  const v = rideView(g)
  camera.position.set(v.x, v.y, v.z)
  camera.rotation.set(v.pitch, v.yaw, 0, 'YXZ')
}
export function advanceRide(g, now, controls, sound) {
  const r = g.railFilm
  r.time = Math.max(0, (now - r.start) / 1000)
  if (r.time > 6.36 || controls.press.jump || document.hidden) {
    delete g.railFilm
    return true
  }
  if (!r.shut && r.time >= 2.65) {
    r.shut = true
    sound.fx('door', {}, g)
  }
  if (!r.rolling && r.time >= 3.65) {
    r.rolling = true
    sound.fx('departure', {}, g)
  }
  return false
}
