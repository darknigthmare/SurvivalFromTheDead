import { strikeService } from './city-services.mjs'
import { parkedImpact } from './street-damage.mjs'
import { traceCover, distance } from './sim-space.mjs'
import { damageCover } from './sim-cover.mjs'
import { wound } from './sim-damage.mjs'
import { weapons } from './armory.mjs'

// Aimed shots use the weapon's penetration budget. The dimensions are game
// units: an awning occupies the entire stall but has only two thin sides.
// Perpendicular cost, material name and maximum traversable incidence.
const materials = {
  glass: [0.13, 'glass', 0.21],
  bench: [0.24, 'wood', 0.38],
  stall: [0.31, 'wood', 0.39],
  shutter: [0.49, 'sheet', 0.47],
  garage: [0.49, 'sheet', 0.47],
  barricade: [0.67, 'timber', 0.58],
}

export function pierce(kind, c, yaw, pitch, d) {
  const properties = materials[c.kind]
  if (!properties) return 0
  const [resistance, , minimum] = properties
  const normal = Math.abs(c.w < c.d ? Math.sin(yaw) : Math.cos(yaw)) * Math.cos(pitch)
  if (normal < minimum) return 0
  const capacity = (typeof kind === 'string' ? weapons[kind] : kind)?.pen ?? 0.205
  const loss = (resistance * (1 + d * 0.0054)) / (normal * capacity)
  return Math.max(0, 1 - loss)
}

// Deliberately keep the preview ray pure. Re-evaluating the path after a
// penetration makes the nearest solid win, even when it is a vehicle or
// a second destructible panel. A broken panel is skipped on future shots.
export function projectile(g, trace, gun, yaw, pitch, aim, p = g.player) {
  let power = 1
  let excluded
  for (let n = 0; n < 3; n++) {
    const contact = trace(g, yaw, pitch, gun, excluded)
    if (!contact) return
    const { hit, headshot, cover, vehicle, impact } = contact
    const damage = Math.max(1, Math.round(power * gun.damage))
    // Un étal ou un établi absorbe la balle sans rien y perdre.
    if (contact.scene) return contact
    if(contact.fixture){strikeService(g,contact.fixture);return contact}
    if (vehicle) {
      if(vehicle.parked) parkedImpact(g,vehicle,impact,damage)
      else g.hooks.impact(g, vehicle, vehicle.y ? { ...impact, y: impact.y - vehicle.y } : impact, damage, 'shot')
      return contact
    }
    if (!cover) {
      wound(g, p, hit, damage * (headshot ? 2 : 1), headshot, impact)
      return contact
    }
    damageCover(g, cover, damage, p)
    if (!aim || n === 2 || !p.hp) return contact
    power -= 1 - pierce(gun, cover, yaw, pitch, distance(p, impact))
    if (power < 0.115) return contact
    g.events.push({ type: 'penetrate', material: materials[cover.kind][1], slot: p.slot, ...impact })
    excluded ??= []
    excluded.push(cover)
  }
}

// A panel that was pierced, but not destroyed, must still block the next
// projectile. Never modify the world's collision or navigation cache here.
export function traceSurface(g, p, end, eye, y, excluded) {
  const coverMap = excluded ? { destructibles: g.destructibles.filter((c) => !excluded.includes(c)) } : g
  const obstacle = traceCover(coverMap, p, end, eye, y)
  let cars = g
  if (g.vehicles?.length && g.hooks?.traceVehicle && excluded) {
    // Dynamic panels are already sorted against the vehicle below. Leave
    // the static map enabled without rebuilding a navigation grid per ray.
    cars = { vehicles: g.vehicles }
  }
  const car = g.hooks?.traceVehicle?.(cars, p, end, eye, y)
  if (car && (!obstacle || distance(p, car.impact) < distance(p, obstacle.impact))) return car
  return obstacle
}
