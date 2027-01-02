import { clear, distance } from './sim-space.mjs'
import { impact, traceVehicle } from './vehicle-impact.mjs'
import { serviceRay, supply, pressure } from './city-services.mjs'
import { wound } from './sim-damage.mjs'
import { ignite } from './hazards.mjs'

// The parking geometry is cached by the atlas. Damage belongs to a run,
// never to the shared mask or the next expedition that loads this sector.
const pools = new WeakMap()
export function parkedVehicles(map) {
  const lot = map?.parking
  if (!lot) return []
  if (!pools.has(lot))
    pools.set(
      lot,
      lot.cars.map((v) => ({
        ...v,
        parked: true,
        kind: v.truck ? 'truck' : 'car',
        length: v.l * 2,
        radius: v.w,
      })),
    )
  return pools.get(lot)
}
export function shotInStreet(g, p, end, eye, h) {
  const prop = serviceRay(g, p, end, eye, h)
  if (g.phase !== 'earth' || (g.manhattan && g.manhattan.room !== 'street')) return prop
  const lot = g.baseSpace?.parking
  const all = parkedVehicles(g.baseSpace)
  const cars = lot?.away ? all.filter((v) => !lot.away.has(v.id)) : all
  const fleet = g.vehicles ?? []
  if (!cars.length && !fleet.length) return prop
  // Broad phase before testing the four wheel boxes and the cabin.
  const dx = end.x - p.x,
    dz = end.z - p.z,
    sq = dx * dx + dz * dz
  const vehicles = [...cars, ...fleet].filter((c) => {
    const t = Math.max(0, Math.min(1, ((c.x - p.x) * dx + (c.z - p.z) * dz) / (sq || 1)))
    return (p.x + t * dx - c.x) ** 2 + (p.z + t * dz - c.z) ** 2 < 12
  })
  const car = traceVehicle({ vehicles, baseSpace: g.baseSpace, phase: 'earth' }, p, end, eye, h)
  return car && (!prop || distance(p, car.impact) < distance(p, prop.impact)) ? car : prop
}
export function parkedImpact(g, v, pt, amount) {
  const pool = (g.earth.damage ??= {})
  const car = (pool[v.id] ??= {
    ...v,
    engine: 100,
    hp: 100,
    tires: 100,
    tank: 100,
    fuel: 35,
    wheels: [100, 100, 100, 100],
    seats: [],
    v: 0,
    turning: 0,
    spin: 0,
  })
  const dx = pt.x - v.x,
    dz = pt.z - v.z
  const y = pt.y - v.y - 0.048 - v.slope * (dx * v.dx + dz * v.dz) - v.bank * (dz * v.dx - dx * v.dz)
  impact(g, car, { ...pt, y }, amount, 'shot')
  return car
}
function exposed(g, v, a) {
  const d = distance(v, a)
  if (d > 7 || Math.abs((v.y ?? 0) - a.y) > 3) return false
  if (!v.parked) return clear(v, a, 0.8, a.y + 1, 0, g)
  const k = Math.min(1, 3.2 / Math.max(0.1, d))
  return clear({ x: v.x + (a.x - v.x) * k, z: v.z + (a.z - v.z) * k }, a, v.y + 0.8, a.y + 1, 0, g)
}
function detonate(g, v) {
  const source = g.squad?.[v.burn.slot] ?? g.player
  v.burn = null
  v.wreck = { at: g.time }
  if(v.parked && g.earth.alarm?.id===v.id)g.earth.alarm=null
  v.hp = v.engine = v.tank = v.fuel = v.v = 0
  v.panes = 63
  const centre = { kind: 'fire', x: v.x, y: (v.y ?? 0) + 0.76, z: v.z }
  g.events.push({ type: 'explosion', ...centre })
  g.noise = { ...centre, until: g.time + 9, radius: 1.55 }
  if (!v.parked) {
    ignite(g, centre)
    g.hooks?.blast?.(g, centre)
  }
  for (const person of [...(g.squad ?? [g.player]), ...g.actors]) {
    if (!person.hp || person.left || !exposed(g, v, person)) continue
    const player = person === g.player || g.squad?.includes(person)
    const damage = Math.ceil((player ? 63 : 179) * (1 - distance(person, v) / 7))
    if (damage > 0) wound(g, player ? centre : source, person, damage)
  }
}
export function streetTick(g, dt) {
  const outdoor = g.phase === 'earth'
  if (outdoor ? g.manhattan && g.manhattan.room !== 'street' : g.phase !== 'ground') return
  const vehicles = outdoor ? Object.values(g.earth?.damage ?? {}).concat(g.vehicles ?? []) : g.vehicles
  if (!vehicles?.length) return
  const net = supply(g)
  for (const v of vehicles) {
    if (v.puncture) {
      let sum = 0
      for (let i = 0; i < v.wheels.length; i++) {
        if (v.puncture & (1 << i)) {
          v.wheels[i] = Math.max(0, v.wheels[i] - dt * 32)
          if (!v.wheels[i]) v.puncture &= ~(1 << i)
        }
        sum += v.wheels[i]
      }
      v.tires = Math.round(sum / v.wheels.length)
    }
    if (!v.burn) continue
    if (net?.pipes.some((q) => pressure(net, q, g.time) && distance(q, v) < 4.4)) {
      v.burn = null
      g.events.push({ type: 'radio', text: 'Fuite refroidie par la borne · Incendie maîtrisé' })
      continue
    }
    if (g.time >= v.burn.until) detonate(g, v)
  }
}
export function validStreetState(q) {
  const grid = q?.services
  if (grid) {
    const keys = (entries) =>
      Array.isArray(entries) &&
      entries.length <= 8192 &&
      entries.every((x) => typeof x === 'string' && /^-?\d{1,7}\/-?\d{1,7}$/.test(x))
    if (
      !Number.isSafeInteger(grid.version) ||
      ![grid.toggles, grid.drained, grid.shattered].every(keys) ||
      !Array.isArray(grid.pipes) ||
      grid.pipes.length > 3000 ||
      !grid.pipes.every(
        (p) => p && keys([p.id, p.feed]) && [p.start, p.until, p.x, p.y, p.z].every(Number.isFinite),
      )
    )
      return false
  }
  if (q?.damage !== undefined) {
    if (!q.damage || typeof q.damage !== 'object' || Array.isArray(q.damage)) return false
    for (const [key, c] of Object.entries(q.damage))
      if (
        !c?.parked ||
        !Number.isInteger(c.id) ||
        String(c.id) !== key ||
        c.id < 0 ||
        c.id >= 256 ||
        !['car', 'truck'].includes(c.kind) ||
        !Array.isArray(c.wheels) ||
        c.wheels.length !== 4 ||
        !Array.isArray(c.seats) ||
        ![c.x, c.z, c.y, c.yaw, c.engine, c.hp, c.tank, c.tires, ...c.wheels].every(Number.isFinite)
      )
        return false
  }
  return true
}
