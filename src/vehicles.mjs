import { bounds, districts, exits } from './world-layout.mjs'
import { clamp, distance, clear, street, move } from './sim-space.mjs'
import { coverAt, damageCover } from './sim-cover.mjs'
import { wound } from './sim-damage.mjs'
import { add } from './scavenger-inventory.mjs'
import { consume } from './scavenger-raid.mjs'
import { placeCrate } from './sim-supplies.mjs'

export const fleet = {
  car: { name: 'Break Rive', radius: 0.94, length: 4.44, top: 21, accel: 7, turn: 1.55, protection: 0.62 },
  bike: {
    name: 'Moto Sillage',
    radius: 0.39,
    length: 2.08,
    top: 26,
    accel: 10,
    turn: 2.23,
    protection: 0.06,
  },
  truck: {
    name: 'Blindé Bastide',
    radius: 1.14,
    length: 5.22,
    top: 16,
    accel: 5.4,
    turn: 1.2,
    protection: 0.9,
  },
}
export function parking() {
  return [
    ['car', 2, 5, Math.PI],
    ['bike', 0, 49, Math.PI],
    ['truck', -30, 78, Math.PI / 2],
    ['car', 15, 78, -Math.PI / 2],
    ['bike', -79, 29, Math.PI],
    ['truck', 79, -22, Math.PI],
  ].map(([kind, x, z, yaw], id) => ({
    id,
    kind,
    x,
    z,
    yaw,
    ...fleet[kind],
    fuel: 68,
    hp: 100,
    v: 0,
    turning: 0,
    spin: 0,
  }))
}
function say(g, text, type = 'message') {
  g.events.push({ type, text })
}
function point(v, side, along) {
  const c = Math.cos(v.yaw),
    s = Math.sin(v.yaw)
  return { x: v.x + side * c + along * s, z: v.z - side * s + along * c }
}
function overlaps(v, a, r) {
  const c = Math.cos(v.yaw),
    s = Math.sin(v.yaw),
    x = a.x - v.x,
    z = a.z - v.z
  return Math.abs(x * c - z * s) < v.radius + r && Math.abs(z * c + x * s) < v.length * 0.5 + r
}
function exitCar(g, v) {
  if (Math.abs(v.v) > 2) return say(g, 'Freinez avant de descendre')
  for (const [side, z] of [
    [-1, 0],
    [1, 0],
    [0, 1],
    [0, -1],
  ]) {
    const a = point(v, side * (v.radius + 0.68), z * (v.length * 0.5 + 0.7))
    if (
      Math.max(Math.abs(a.x), Math.abs(a.z)) > bounds - 0.5 ||
      !clear(v, a, 0, 0, 0.37, g) ||
      g.vehicles.some((car) => overlaps(car, a, 0.35))
    )
      continue
    v.v = v.turning = 0
    Object.assign(g.player, a, { yaw: v.yaw, pitch: 0, y: 0, speed: 0 })
    g.vehicle = null
    g.parkingVersion++
    g.prompt = null
    return say(g, 'À pied', 'door')
  }
  say(g, 'Sorties bloquées · Reculez')
}
function service(g, v, repair) {
  if (Math.abs(v.v) > 0.2) return say(g, 'Immobilisez le véhicule')
  const item = repair ? 'repair' : 'tank',
    stat = repair ? 'hp' : 'fuel'
  if (v[stat] >= 100) return say(g, repair ? 'Carrosserie intacte' : 'Réservoir plein')
  if (!g[item] && !consume(g.raid.bag, 'parts', 2)) return say(g, 'Il faut 2 pièces')
  g[item] = false
  v[stat] = Math.min(100, v[stat] + 60)
  say(g, repair ? 'Moteur réparé' : 'Pompe de secours activée', 'build')
}
function drive(g, input, dt) {
  const v = g.vehicle,
    p = g.player
  if (!v) return false
  if (input.use) {
    exitCar(g, v)
    return true
  }
  if (input.reload || input.melee) service(g, v, input.reload)
  const throttle = clamp(input.forward || 0, -1, 1)
  const braking = input.jump || input.aim || input.fire
  const desired = braking || !v.fuel || !v.hp ? 0 : throttle * v.top * (throttle < 0 ? 0.36 : 1)
  const force = (braking || v.v * desired < 0 ? 19 : desired === 0 ? 5.8 : v.accel) * dt
  v.v += clamp(desired - v.v, -force, force)
  v.turning += (clamp(input.right || 0, -1, 1) - v.turning) * Math.min(1, dt * 7)
  const previous = { x: v.x, z: v.z, yaw: v.yaw }
  const travel = v.v * dt
  v.yaw -= Math.sign(v.v) * v.turning * v.turn * clamp(Math.abs(v.v) / 5, 0, 1) * dt
  v.x -= Math.sin(v.yaw) * travel
  v.z -= Math.cos(v.yaw) * travel
  const speed = Math.abs(v.v)
  const reach = v.length / 2 - v.radius
  let blocked = false
  for (const shift of [-reach, 0, reach]) {
    const a = point(v, 0, shift)
    const cover = coverAt(g, a.x, a.z, v.radius)
    if (cover && speed > 3) {
      damageCover(g, cover, Math.ceil(speed * (v.kind === 'truck' ? 23 : 11)), p)
      v.hp = Math.max(0, v.hp - (v.kind === 'truck' ? 2 : 7))
    }
    if (
      Math.abs(a.x) > bounds - v.radius ||
      Math.abs(a.z) > bounds - v.radius ||
      !clear(a, a, 0, 0, v.radius, g) ||
      g.vehicles.some((o) => o !== v && overlaps(o, a, v.radius))
    )
      blocked = true
  }
  if (blocked) {
    Object.assign(v, previous)
    if (speed > 4) {
      v.hp = Math.max(0, v.hp - Math.ceil(speed * (1.9 - v.protection)))
      say(g, 'Collision · Coque ' + v.hp + ' %', 'crash')
    }
    v.v = 0
  } else {
    g.driven += Math.abs(travel)
    v.spin += travel / 0.37
    v.fuel = Math.max(0, v.fuel - Math.abs(travel) * (g.duty === 'mechanic' ? 0.18 : 0.27))
    if (speed > 2) g.noise = { x: v.x, z: v.z, until: g.time + 3 }
    for (const a of g.actors) {
      if (!a.hp || a.y > 1.3 || !overlaps(v, a, a.radius) || a.rammedUntil > g.time || speed < 4) continue
      a.rammedUntil = g.time + 0.75
      wound(g, p, a, Math.round(speed * (v.kind === 'bike' ? 6 : 14)))
      v.hp = Math.max(0, v.hp - (v.kind === 'truck' ? 1 : v.kind === 'bike' ? 10 : 4))
      v.v *= 0.92
      g.events.push({ type: 'crash', x: a.x, z: a.z })
    }
  }
  Object.assign(p, {
    x: v.x,
    z: v.z,
    yaw: v.yaw,
    pitch: -0.19,
    speed: Math.abs(v.v),
    y: 0,
    aim: 0,
    sprint: 0,
    recoil: 0,
  })
  g.prompt =
    Math.abs(v.v) > 2
      ? null
      : {
          action: 'use',
          text:
            v.hp === 0 ? 'Descendre · Moteur HS' : v.fuel === 0 ? 'Descendre · Réservoir vide' : 'Descendre',
        }
  return true
}
function enter(g, input) {
  const p = g.player
  if (p.y > 0.2 || g.mission.transmitting || exits.some((e) => distance(p, e) <= 5)) return false
  const v = g.vehicles.find((a) => overlaps(a, p, 1.5) && clear(p, a, 0.9, 0.9, 0, g))
  if (!v) return false
  if (!input.use) g.prompt = { action: 'use', text: 'Conduire · ' + v.name }
  else {
    g.vehicle = v
    g.parkingVersion++
    Object.assign(p, { x: v.x, z: v.z, yaw: v.yaw, pitch: -0.19, speed: 0, aim: 0, melee: 0, reload: 0 })
    g.prompt = null
    say(g, v.name + ' · Frein au clic droit', 'motor')
  }
  return true
}
function keepOutside(body, v, g) {
  if (!overlaps(v, body, body.radius) || body.y > 1.25) return
  const c = Math.cos(v.yaw),
    s = Math.sin(v.yaw),
    x = body.x - v.x,
    z = body.z - v.z
  const side = x * c - z * s,
    along = z * c + x * s
  const dx = v.radius + body.radius - Math.abs(side),
    dz = v.length * 0.5 + body.radius - Math.abs(along)
  const shift =
    dx < dz
      ? point(v, Math.sign(side || 1) * (v.radius + body.radius), along)
      : point(v, side, Math.sign(along || 1) * (v.length * 0.5 + body.radius))
  move(body, shift.x - body.x, shift.z - body.z, false, g)
}

export function fieldHooks(base) {
  return {
    init(g) {
      g.parkingVersion = 0
      g.driven = 0
      g.visited = []
      g.vehicles = []
      if (g.mode === 'hardcore') return
      g.repair = g.tank = base.garage
      g.duty = base.duty
      if (base.arsenal) g.player.reserve += g.player.ammo
      if (g.duty === 'quartermaster') add(g.raid.bag, 'parts', 4)
    },
    land(g) {
      g.vehicles = parking().filter((v) => !overlaps(v, g.player, 0.6))
      for (const d of districts) {
        const loc = street(d.x, d.z, g)
        placeCrate(g, { hospital: 'medical', police: 'ammo', market: 'supply', metro: 'treasure' }[d.id], loc)
      }
    },
    control: drive,
    interact: enter,
    simulate(g) {
      const p = g.player
      if (!g.vehicle) {
        for (const v of g.vehicles) keepOutside(p, v, g)
        for (const d of districts) {
          if (Math.abs(d.x - p.x) >= d.w / 2 || Math.abs(d.z - p.z) >= d.d / 2 || g.visited.includes(d.id))
            continue
          g.visited.push(d.id)
          say(g, d.name + ' · Secteur reconnu')
        }
      }
      for (const a of g.actors)
        if (a.hp && !a.vault)
          for (const v of g.vehicles) if (v !== g.vehicle && distance(a, v) < 4) keepOutside(a, v, g)
    },
  }
}
