import { clear, distance, navigator } from './sim-space.mjs'
import { wound } from './sim-damage.mjs'
import { damageCover } from './sim-cover.mjs'
import { traceCover } from './sim-space.mjs'
import { traumaState } from './medical.mjs'

// Simulation individuelle. Aucune position de survivant n'est diffusée en réseau.
export function transform(g) {
  const p = g.player
  Object.assign(p, {
    armor: 0,
    hp: 100,
    medkits: 0,
    ammo: 0,
    reserve: 0,
    loot: 0,
    melee: 0,
    recoil: 0,
    reload: 0,
    trauma: traumaState(),
    infection: 0,
  })
  p.aim = 0
  g.raid.bag.items = {}
  g.turned = true
  g.callAt = 0
  g.hunt = 0
  g.events.push({ type: 'scream', x: p.x, z: p.z })
}
export function scent(g) {
  const p = g.player
  let target = null,
    d = Infinity
  for (const a of g.actors)
    if (a.kind === 'rival' && a.hp && distance(a, p) < d) {
      target = a
      d = distance(a, p)
    }
  if (!target) return
  const bearing = Math.atan2(p.x - target.x, p.z - target.z) - p.yaw
  return { angle: Math.atan2(Math.sin(bearing), Math.cos(bearing)), meters: Math.ceil(d), target }
}
export function hunt(g, input, dt) {
  const p = g.player
  p.recoil = Math.max(0, p.recoil - dt * 2.5)
  p.cooldown = Math.max(0, p.cooldown - dt)
  const target = scent(g)?.target
  if ((input.aim || input.decoy) && g.time >= g.callAt && target) {
    const rally = { x: target.x, z: target.z, until: g.time + 6, navigate: navigator(g) }
    for (const a of g.actors)
      if (a.kind !== 'rival' && a.hp && distance(a, p) < 37) {
        a.rally = rally
        a.sleep = 0
        a.think = 0
      }
    g.callAt = g.time + 9
    g.events.push({ type: 'scream', x: p.x, z: p.z })
  }
  if ((input.fire || input.melee) && !p.cooldown && !p.parkour?.busy) {
    p.recoil = 1
    p.cooldown = 0.53
    g.events.push({ type: 'melee' })
    let best,
      r = 2.55
    for (const a of g.actors) {
      if (!a.hp || a.kind !== 'rival') continue
      const d = distance(a, p)
      if (
        d >= r ||
        (p.x - a.x) * Math.sin(p.yaw) + (p.z - a.z) * Math.cos(p.yaw) < 0.38 * d ||
        !clear(p, a, 1, 1, 0, g)
      )
        continue
      best = a
      r = d
    }
    if (best) {
      wound(g, p, best, 68)
      p.hp = Math.min(100, p.hp + 18)
      ++g.hunt
    } else {
      const hit = traceCover(
        g,
        p,
        { x: p.x - 2.5 * Math.sin(p.yaw), z: p.z - 2.5 * Math.cos(p.yaw) },
        1,
        1,
        0.1,
      )
      if (hit) damageCover(g, hit.cover, 76)
    }
  }
}
