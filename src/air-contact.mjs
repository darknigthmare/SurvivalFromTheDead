import { cargo } from './cargo-layout.mjs'
import { stations } from './flight-layout.mjs'

// The ramp actuator levels the lowered door under load. A small deflection
// follows the next two pressure cycles. Both simulations use the flight clock.
export function rampAngle(t) {
  const opening = Math.max(0, 1 - t / 4.65)
  const pulse = t > 4.65 ? Math.sin(Math.PI * Math.min(1, (t - 4.65) / 6.32)) : 0
  return 0.047 * opening ** 2 * (3 - 2 * opening) + 0.038 * pulse ** 2
}

export function cargoFloor(g, z) {
  if (g?.phase !== 'plane' || g.flight || z >= cargo.hinge) return 0
  return Math.min(cargo.ramp, cargo.hinge - z) * Math.tan(rampAngle(g.phaseTime || 0))
}

// Handle rotation precedes the descent of the sliding panel. Release before
// the panel travels below waist level. The handle pivot is shared with art.
export const releaseArm = 0.173
export const releaseAngle = (t) => 1.72 * Math.min(1, t / 0.46)
export function doorTravel(t) {
  const k = Math.max(0, Math.min(1, (t - 0.4) / 0.6))
  return 2.35 * k * k * (3 - 2 * k)
}
export function doorContact(f, t) {
  if (!f || f.opened || !(t > 0 && t < 0.56)) return null
  const theta = releaseAngle(t)
  const weight = Math.min(1, t / 0.108, (0.56 - t) / 0.11)
  return {
    x: f.side * (2.213 - 0.214),
    y: 1.042 + releaseArm * Math.cos(theta) - doorTravel(t),
    z: stations[0] + f.side * (0.319 - releaseArm * Math.sin(theta)),
    weight: weight * weight * (3 - 2 * weight),
  }
}
