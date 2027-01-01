import { shotCone } from './armory.mjs'
import { random } from './sim-actors.mjs'

// Shared by a live mission and the solo shooting gallery. A held trigger
// preserves only the fraction of a tick after a cadence boundary.
export function triggerStep(p, input, time, dt) {
  p.trigger = !!input.fire
  const credit = p.cooldown > 0 ? Math.max(0, dt - p.cooldown) : 0
  p.cooldown = Math.max(0, p.cooldown - dt)
  p.recoil = Math.max(0, p.recoil - dt * 13)
  p.volley = Math.max(0, (p.volley || 0) - dt * 1.18)
  if (input.melee || p.melee || input.reload || p.reload || !p.ammo || time > p.burstEnd) p.burstLeft = 0
  return credit
}

export function wantsShot(p, gun, held) {
  if (p.cooldown > 1e-8) return false
  if (gun.mode === 'burst' && p.burstLeft > 0) return true
  return p.trigger && (!held || gun.mode === 'auto' || gun.mode === 'pump')
}

export function discharge(p, gun, held, time, credit) {
  const continuing = gun.mode === 'burst' && p.burstLeft > 0
  --p.ammo
  p.cooldown = 1 / gun.rate - (held || continuing ? credit : 0)
  if (gun.mode === 'burst') {
    p.burstLeft = continuing ? p.burstLeft - 1 : 2
    p.burstEnd = time + 0.32
    if (!p.burstLeft) p.cooldown += 0.13
  }
  p.recoil = 1
}

// Invoke the collision solver before drawing the next pellet. Other events
// in the simulation use the same seeded sequence between impacts.
export function pattern(g, gun, aim, hit) {
  const p = g.player
  const cone = shotCone(gun, p, aim)
  p.volley = Math.min(1, p.volley + 0.29 * gun.kick)
  const direction = cone ? random(g) * Math.PI * 2 : 0
  const offset = cone ? cone * Math.sqrt(random(g)) : 0
  const yaw = p.yaw + (p.survival?.yaw || 0) + Math.cos(direction) * offset
  const pitch = p.pitch + (p.survival?.pitch || 0) + Math.sin(direction) * offset
  for (let i = 0; i < gun.pellets; ++i) {
    const angle = i ? random(g) * Math.PI * 2 : 0
    const radius = i ? Math.sqrt(random(g)) * (aim ? 0.044 : 0.068) * gun.spread : 0
    hit(yaw + Math.cos(angle) * radius, pitch + Math.sin(angle) * radius)
  }
}
