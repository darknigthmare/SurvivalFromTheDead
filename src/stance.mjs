// One eye line for the camera, ballistics, laser and hearing. Only a
// boolean command crosses the network. The server owns the transition.
export const low = (p) =>
  p.carryPose || p.down || p.parkour?.busy || p.vehicleId != null || p.seated
    ? 0
    : Math.min(1, Math.max(0, p.crouch || 0))
export const eyeLine = (p) => 1.6 - 0.42 * low(p)
export function stance(g, p, input, dt) {
  if (g.phase === 'drop' || p.down || p.vehicleId != null || p.carryPose || p.parkour?.busy || g.turned) {
    p.crouch = 0
    return 0
  }
  const intent = input.crouch === true && !input.jump && !input.sprint && !p.vy
  const u = low(p)
  p.crouch = intent ? Math.min(1, u + 4.4 * dt) : Math.max(0, u - 5.8 * dt)
  return p.crouch
}
