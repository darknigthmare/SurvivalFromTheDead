import { gripLoss } from './infected-injury.mjs'

// Reach measured from the outside of the attacker's cylinder. The cone
// is a half-angle in radians. A swing never acquires a new target.
export const strikes = {
  walker: { prepare: 0.46, reach: 1.18, cone: 0.71, rest: 0.72 },
  runner: { prepare: 0.26, reach: 1.27, cone: 0.47, rest: 0.67 },
  brute: { prepare: 0.71, reach: 1.48, cone: 1.09, rest: 1.04 },
  armored: { prepare: 0.54, reach: 1.24, cone: 0.83, rest: 0.88 },
  sleeper: { prepare: 0.33, reach: 1.16, cone: 0.63, rest: 0.59 },
  screamer: { prepare: 0.43, reach: 1.09, cone: 0.64, rest: 0.67 },
  climber: { prepare: 0.37, reach: 1.25, cone: 0.57, rest: 0.76 },
  nocturnal: { prepare: 0.3, reach: 1.36, cone: 0.41, rest: 0.91 },
}
export function prepare(g, a, target) {
  a.strikeTarget = target
  a.windup = 0.0001
  a.dashUntil = a.dash = 0
  g.events.push({ type: 'snarl', kind: a.kind, x: a.x, z: a.z })
}
// Hold facing through impact. Hit testing (including doors, range and
// floor) is repeated by the caller on the contact tick.
export function committed(g, a, dt, contact) {
  const spec = strikes[a.kind]
  if (!spec) return false
  if (a.stagger > 0) a.stagger = Math.max(0, a.stagger - dt / 0.42)
  if (a.recover > 0) a.recover = Math.max(0, a.recover - dt / spec.rest)
  if (!a.windup) return a.stagger > 0 || a.recover > 0.4
  a.windup = Math.min(1, a.windup + (dt * (1 - gripLoss(a))) / spec.prepare)
  if (a.windup < 1) return true
  const t = a.strikeTarget
  a.strikeTarget = null
  a.windup = 0
  a.attack = a.recover = 1
  a.cooldown = g.phase === 'plane' ? 2 : spec.rest + 0.42
  a.think = 0
  if (!t?.hp || t.left) return true
  const x = a.x - t.x,
    z = a.z - t.z
  const alignment = x * Math.sin(a.yaw) + z * Math.cos(a.yaw)
  if (alignment >= Math.hypot(x, z) * Math.cos(spec.cone)) contact(g, a, t, g.phase === 'plane', true)
  return true
}

export function interruptStrike(a, amount, headshot, plated, broken) {
  if (!strikes[a.kind] || plated || a.sleep || a.vault) return
  if (!broken && (!headshot || amount < (a.kind === 'brute' ? 42 : 17))) return
  a.windup = a.dash = a.dashUntil = 0
  a.strikeTarget = null
  if (a.call && !a.call.fired) {
    a.call = null
    a.scream = 0
  }
  a.stagger = 1
  a.think = 0
  a.cooldown = Math.max(a.cooldown, 0.57)
}
