import { clear, walkingSpace } from './sim-space.mjs'
import { eyeLine } from './stance.mjs'

const shift = 0.32
// Body origin stays between the feet. Only the upper body, eye and muzzle
// move. Retest the whole segment after walking or turning, even on release.
export function shoulder(p, amount = p.lean || 0) {
  if (!amount) return p
  return { ...p, x: p.x + shift * amount * Math.cos(p.yaw), z: p.z - shift * amount * Math.sin(p.yaw) }
}
export function peek(g, input, dt) {
  const p = g.player
  if (
    p.down ||
    p.carryPose ||
    p.parkour?.busy ||
    p.seated ||
    p.vehicleId != null ||
    p.ridingBike ||
    p.vy ||
    input.jump ||
    input.sprint ||
    g.phase === 'drop' ||
    g.turned ||
    g.vehicle ||
    g.tokyo?.journey?.stage === 'boarding'
  ) {
    p.lean = 0
    return
  }
  const intent = Number.isFinite(input.lean) ? Math.max(-1, Math.min(1, input.lean)) : 0
  const u = p.lean || 0
  p.lean = u + Math.max(-5 * dt, Math.min(5 * dt, intent - u))
  if (!p.lean) return
  const eye = p.y + eyeLine(p),
    space = walkingSpace(g)
  const open = (t) => clear(p, shoulder(p, t), eye - 0.14, eye - 0.14, 0.091, space)
  if (open(p.lean)) return
  let near = 0,
    far = p.lean
  for (let n = 0; n < 6; n++) {
    const t = (near + far) / 2
    if (open(t)) near = t
    else far = t
  }
  p.lean = near
}
