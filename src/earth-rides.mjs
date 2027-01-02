import { clamp, distance } from './sim-space.mjs'
import { fleet } from './vehicles.mjs'
import { seatDriver, syncCrew } from './vehicle-seats.mjs'
import { touches } from './vehicle-impact.mjs'
import { spot } from './earth-program.mjs'
import { anchorOf, first, hotwire, ignition, temper, useLot } from './earth-garage.mjs'

// Une moto et une fourgonnette d'artisan attendent près de l'arrivée, sur une
// vraie chaussée. Même conduite, mêmes pneus et même essence qu'à Marseille.
export const rides = [
  {
    kind: 'bike', model: 'moto-trail', name: 'Trail de voyage', radius: 0.45, length: 2.25, height: 1.4, top: 19,
    accel: 8, turn: 2, tints: [0xb8632c, 0x3f5a63, 0x7f8a55],
  },
  {
    kind: 'car', model: 'fourgonnette', name: 'Fourgonnette d’artisan', radius: 0.91, length: 4.3, height: 1.81, top: 15.5,
    accel: 5.2, turn: 1.4, eye: 1.5, tints: [0xd9d4c5, 0x4f6f80, 0xb9a15a],
  },
]
// Longueur de chaussée libre devant le capot, au gabarit du véhicule.
function run(map, x, z, yaw, r, max) {
  for (let d = 0; d <= max; d += 0.8) if (map.solid(x - Math.sin(yaw) * d, z - Math.cos(yaw) * d, r)) return d
  return max
}
const level = (map, x, z) => map.ground?.(x, z) ?? 0
export function slopeAt(map, v) {
  const s = (Math.sin(v.yaw) * v.length) / 2, c = (Math.cos(v.yaw) * v.length) / 2
  return (level(map, v.x - s, v.z - c) - level(map, v.x + s, v.z + c)) / v.length
}
function site(g, ride, taken) {
  const map = g.baseSpace, half = ride.length / 2
  let best, score = -Infinity
  for (let i = 0; i < 160; i++) {
    const n = spot(i, ride.length, 91)
    const a = i * 2.39996, d = 9 + Math.sqrt(i) * 3.6
    const x = Math.round((g.player.x + Math.sin(a) * d) * 4) / 4, z = Math.round((g.player.z + Math.cos(a) * d) * 4) / 4
    if (map.solid(x, z, ride.radius + 0.5) || taken.some((o) => distance(o, { x, z }) < (o.gap ?? 4))) continue
    const road = map.street(x, z)
    if (Math.hypot(road.x - x, road.z - z) > 1.2) continue
    for (let k = 0; k < 12; k++) {
      const yaw = (k * Math.PI) / 6
      const back = { x: x + Math.sin(yaw) * half, z: z + Math.cos(yaw) * half }
      if (map.solid(back.x, back.z, ride.radius + 0.2)) continue
      const ahead = run(map, x, z, yaw, ride.radius + 0.35, 34)
      if (ahead < 16 || Math.abs(slopeAt(map, { x, z, yaw, length: ride.length })) > 0.1) continue
      const value = ahead - d * 0.55 + (n % 7) * 0.1
      if (value > score) {
        score = value
        best = { x, z, yaw }
      }
    }
  }
  return best
}
function forge(g, id, at, car) {
  const { tints, ...ride } = car ? { ...temper(car), tints: [car.tint], lot: car.id } : rides[id]
  const two = ride.kind === 'bike'
  return {
    id, ...fleet[ride.kind], ...ride, ...at, ride: true, tint: tints[spot(at.x, at.z, 7) % tints.length],
    fit: two ? [1, 1, 1] : [ride.radius / 0.97, ride.height / 1.56, ride.length / 4.44],
    y: level(g.baseSpace, at.x, at.z), slope: 0, seats: [null], gunHeight: 2.07, gunnerYaw: at.yaw, gunnerPitch: 0,
    engine: 100, tires: 100, tank: 100, hp: 100, fuel: 82, wheels: Array(two ? 2 : 4).fill(100),
    drift: 0, grip: 1, braking: false, request: null, contact: null, v: 0, turning: 0, spin: 0,
  }
}
const settleOn = (g, v) => {
  v.y = level(g.baseSpace, v.x, v.z)
  v.slope = slopeAt(g.baseSpace, v)
  return v
}
// En solo seulement : le serveur d'escouade ne réplique pas encore ce parc.
export const ridable = (g) => g.phase === 'earth' && !g.squad && !g.net && !g.manhattan && !!g.hooks?.control
export function placeRides(g) {
  if (!ridable(g)) return
  const q = g.earth, map = g.baseSpace
  const taken = [
    { ...g.player, gap: 5 }, ...g.crates, ...g.actors,
    ...q.posts.map((p) => ({ x: p.x, z: p.z, gap: 8 })),
    ...(map.shops ?? []).map((s) => ({ x: s.x, z: s.z, gap: 6 })),
    ...(map.parking?.cars ?? []).map((c) => ({ ...c.boot, gap: 3 })),
  ]
  if (q.bike) taken.push({ ...q.bike, gap: 5 })
  for (const id of rides.keys()) {
    const at = site(g, rides[id], taken)
    if (!at) continue
    g.vehicles.push(settleOn(g, forge(g, id, at)))
    taken.push({ ...at, gap: 7 })
  }
}
// La voiture quitte sa place : même caisse, même teinte, mêmes dégâts.
function unparkCar(g, car) {
  const q = g.earth
  const v = settleOn(g, forge(g, first + car.id, { x: car.x, z: car.z, yaw: car.yaw }, car))
  v.fuel = ignition(car).fuel
  const old = q.damage?.[car.id]
  if (old) {
    for (const k of ['engine', 'tires', 'tank', 'hp', 'panes', 'puncture', 'leak']) if (old[k] !== undefined) v[k] = old[k]
    v.wheels = [...old.wheels]
    delete q.damage[car.id]
  }
  ;(q.away ??= []).push(car.id)
  useLot(g)
  g.vehicles.push(v)
  return v
}
const gauges = ['engine', 'tires', 'tank', 'hp', 'fuel']
export const packRides = (g) =>
  (g.vehicles ?? []).filter((v) => v.ride).map((v) => ({
    id: v.id, x: v.x, z: v.z, yaw: v.yaw, wheels: [...v.wheels], wreck: !!v.wreck, parts: v.box?.parts ?? 2, ...(v.lot === undefined ? {} : { lot: v.lot }),
    ...Object.fromEntries(gauges.map((k) => [k, v[k]])),
  }))
function sound(g, r, ride) {
  return (
    !!ride && [r.x, r.z, r.yaw].every(Number.isFinite) &&
    Array.isArray(r.wheels) && r.wheels.length === (ride.kind === 'bike' ? 2 : 4) &&
    [...r.wheels, ...gauges.map((k) => r[k])].every((n) => Number.isFinite(n) && n >= 0 && n <= 100) &&
    !g.baseSpace.solid(r.x, r.z, 0.3)
  )
}
export function restoreRides(g) {
  const rows = g.earth?.rides
  delete g.earth?.rides
  if (g.earth) {
    delete g.earth.away
    delete g.earth.wiring
    useLot(g)
  }
  g.vehicles = []
  g.vehicle = null
  Object.assign(g.player, { vehicleId: null, seat: null, role: null, ridingBike: !!g.earth?.bike?.mounted })
  if (!Array.isArray(rows) || !ridable(g)) return
  // Une place n'est vide que si sa voiture est bien là, ailleurs.
  const cars = rows.filter((r) => Number.isInteger(r?.lot) && r.lot >= 0 && r.id === first + r.lot && anchorOf(g, r.lot)).slice(0, 64)
  g.earth.away = [...new Set(cars.map((r) => r.lot))]
  useLot(g)
  const back = (r) => {
    if (r.lot === undefined) return
    g.earth.away = g.earth.away.filter((n) => n !== r.lot)
    useLot(g)
  }
  for (const r of [...rows.filter((a) => a && a.lot === undefined).slice(0, rides.length), ...cars]) {
    const car = r.lot === undefined ? null : anchorOf(g, r.lot)
    const ride = car ? { kind: 'car' } : rides[r.id]
    if (g.vehicles.some((v) => v.id === r.id)) continue
    if (!sound(g, r, ride)) {
      back(r)
      continue
    }
    const v = settleOn(g, forge(g, r.id, { x: r.x, z: r.z, yaw: r.yaw }, car))
    for (const k of gauges) v[k] = r[k]
    v.wheels = [...r.wheels]
    if (r.wreck) Object.assign(v, { wreck: { at: 0 }, hp: 0, engine: 0, panes: 63 })
    if (!car && ride.kind === 'car') v.box = { parts: r.parts === 0 ? 0 : 2, opened: false }
    g.vehicles.push(v)
  }
}
// Vrai tant que l'on roule : ni marche, ni tir, ni postes à activer.
export function rideEarth(g, input, dt) {
  useLot(g)
  if (!g.vehicle?.ride || !ridable(g)) return false
  const v = g.vehicle
  g.hooks.control(g, input, dt)
  settleOn(g, v)
  syncCrew(g, v)
  return true
}
// À portée d'une portière : les clés, les fils, ou une batterie à relancer.
export function takeCar(g, input) {
  if (!ridable(g) || g.earth.bike?.mounted || g.player.haul || !g.baseSpace.parking) return false
  const car = hotwire(g, input)
  if (!car || car === true) return !!car
  if (g.vehicles.some((v) => touches(v, { ...car, radius: car.w, length: car.l * 2 }))) {
    g.events.push({ type: 'message', text: 'Un véhicule bloque la place' })
    return true
  }
  seatDriver(g, unparkCar(g, car))
  return true
}
export function restRides(g, input, dt) {
  if (g.vehicles?.length && ridable(g)) g.hooks.simulate?.(g, input, dt)
}
export function boardRide(g, input) {
  if (!g.vehicles?.length || !ridable(g) || g.earth.bike?.mounted || g.player.haul) return false
  return !!g.hooks.interact?.(g, input)
}
// Une marche, un quai ou une volée d'escalier arrête les roues.
export function blockedWheels(g, v, at, from) {
  const map = g.baseSpace
  if (map.solid(at.x, at.z, v.radius)) return true
  if (!map.ground || !from) return false
  const d = clamp(Math.hypot(v.x - from.x, v.z - from.z), 0.01, 2)
  return Math.abs(map.ground(v.x, v.z) - map.ground(from.x, from.z)) > 0.12 + d * 0.45
}
