import { callPatrol } from './relay-aftermath.mjs'
import { restoreEntrances } from './yard-memory.mjs'
import { pump, site13 } from './dispatch-layout.mjs'
import { issueParcels } from './refuge-return.mjs'
import { repairStock, restoreMotor } from './work-orders.mjs'
import { perks } from './careers.mjs'
import { bounds, districts } from './world-layout.mjs'
import { clamp, distance, clear, street, move } from './sim-space.mjs'
import { coverAt, damageCover } from './sim-cover.mjs'
import { wound } from './sim-damage.mjs'
import { add } from './scavenger-inventory.mjs'
import { consume } from './scavenger-raid.mjs'
import { placeCrate } from './sim-supplies.mjs'
import { floodAt } from './hazards.mjs'
import { blast, impact, traceVehicle, point, local, overlaps, touches } from './vehicle-impact.mjs'
import { enter, exitCar, switchSeat, syncCrew, notify, initRider } from './vehicle-seats.mjs'
import { advanceCare } from './ambulance.mjs'
import { blockedWheels } from './earth-rides.mjs'

export const fleet = {
  ambulance: {
    name: 'Ambulance Calanque',
    radius: 1.09,
    length: 5.8,
    top: 18,
    accel: 5.6,
    turn: 1.31,
    protection: 0.66,
  },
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
    ['ambulance', -4.25, 4.5, 0],
    ['ambulance', -56, 80, -Math.PI / 2],
  ].map(([kind, x, z, yaw], id) => ({
    id,
    kind,
    x,
    z,
    yaw,
    ...fleet[kind],
    ...(kind === 'ambulance' ? { clinic: { kits: 3, patient: null, progress: 0 } } : {}),
    seats: Array(kind === 'bike' ? 1 : 4).fill(null),
    gunHeight: kind === 'truck' ? 3.19 : 2.07,
    gunnerYaw: yaw,
    gunnerPitch: 0,
    engine: 100,
    tires: 100,
    tank: 100,
    wheels: Array(kind === 'bike' ? 2 : 4).fill(100),
    drift: 0,
    grip: 1,
    braking: false,
    request: null,
    contact: null,
    fuel: 68,
    hp: 100,
    v: 0,
    turning: 0,
    spin: 0,
  }))
}
function service(g, v, repair) {
  if (Math.abs(v.v) > 0.2) return notify(g, 'Immobilisez le véhicule')
  const item = repair ? 'repair' : 'tank'
  if (repair ? !v.panes && !v.burn && [v.hp, v.engine, v.tank, ...v.wheels].every((n) => n === 100) : v.fuel >= 100)
    return notify(g, repair ? 'Véhicule intact' : 'Réservoir plein')
  const s = site13(g)
  if (!repair && g.phase === 'ground' && s?.powered && distance(v, pump) < 4.25 && s.fuel > 0) {
    const dose = Math.min(s.fuel, 100 - v.fuel)
    s.fuel -= dose
    v.fuel += dose
    return notify(g, 'Pompe P · +' + Math.round(dose) + ' · Réserve ' + Math.floor(s.fuel), 'build')
  }
  if (repair && restoreMotor(g, v)) return
  const spare = !repair && g.spare13
  if (spare) g.spare13 = false
  else {
    if (!g[item] && !consume(g.raid.bag, 'parts', 2)) return notify(g, 'Il faut 2 pièces')
    g[item] = g[item] === 2 ? true : false
  }
  if (repair) {
    for (const key of ['hp', 'engine', 'tank']) v[key] = Math.min(100, v[key] + 60)
    v.burn=v.leak=v.wreck=v.glassHit=null
    v.puncture=v.panes=0
    v.wheels.fill(100)
    v.tires = 100
    v.contact = null
  } else v.fuel = Math.min(100, v.fuel + 60)
  notify(g, repair ? 'Véhicule réparé' : spare ? 'Bidon d’Inès utilisé' : 'Pompe de secours activée', 'build')
}

// L'adhérence agit sur l'accélération, le freinage et le lacet. La vitesse
// latérale de glisse se dissipe plus lentement sur les rues inondées.
function traction(g, v, input, dt) {
  const rain = clamp(g.rain ?? g.weather?.rain ?? 0, 0, 1)
  const water = floodAt(g, v.x, v.z)
  v.water = water
  const grip = (v.grip = clamp((1 - 0.3 * rain - 0.28 * water) * (0.38 + (0.62 * v.tires) / 100), 0.26, 1))
  const motor = v.engine > 0 && v.hp > 0 && v.fuel > 0
  const throttle = clamp(input.forward || 0, -1, 1)
  v.braking = Boolean(g.player.disconnected || input.aim || input.fire || input.jump)
  const limit =
    v.top *
    (0.34 + 0.0066 * v.engine) *
    (0.45 + 0.0055 * v.tires) *
    (1 - water * (v.kind === 'truck' ? 0.18 : 0.47))
  const desired = !motor || v.braking ? 0 : throttle * limit * (throttle < 0 ? 0.36 : 1)
  const accel = (v.braking || v.v * desired < 0 ? 19 : desired === 0 ? 5.8 : v.accel) * grip
  v.v += clamp(desired - v.v, -accel * dt, accel * dt)
  const turn = clamp(input.right || 0, -1, 1)
  v.turning += (turn - v.turning) * (1 - Math.exp(-7 * dt))
  const bias = v.kind === 'bike' ? 0 : (v.wheels[0] - v.wheels[1]) * 0.0016
  const rate =
    Math.sign(v.v) * (v.turning + bias) * v.turn * clamp(Math.abs(v.v) / 5, 0, 1) * (0.48 + 0.52 * grip)
  v.yaw -= rate * dt
  const slip = clamp(-rate * Math.abs(v.v) * (1 - grip) * 0.24, -3.3, 3.3)
  v.drift += (slip - v.drift) * (1 - Math.exp(-(4 + 6 * grip) * dt))
  if (Math.abs(v.v) < 0.3) v.drift = 0
  const travel = v.v * dt
  Object.assign(v, point(v, v.drift * dt, -travel))
  return travel
}

function collision(g, v, speed, from) {
  for (const other of g.vehicles) {
    if (other !== v && touches(v, other)) return { at: other, other }
  }
  // Un équipier à pied ne peut ni être écrasé ni être poussé dans un mur.
  if (g.squad?.some((p) => !p.left && p.vehicleId == null && Math.abs(p.y) < 1.3 && overlaps(v, p, p.radius)))
    return { ally: true }
  const reach = v.length / 2 - v.radius
  const sign = v.v < 0 ? -1 : 1
  for (const shift of [-sign * reach, 0, sign * reach]) {
    const at = point(v, 0, shift)
    const cover = coverAt(g, at.x, at.z, v.radius)
    if (cover && speed > 3) {
      damageCover(g, cover, Math.ceil(speed * (v.kind === 'truck' ? 23 : 11)), g.player)
      impact(g, v, cover, v.kind === 'truck' ? 2 : 7, 'crash')
    }
    if (g.phase === 'earth') {
      if (blockedWheels(g, v, at, from)) return { at }
    } else if (
      Math.abs(at.x) > bounds - v.radius ||
      Math.abs(at.z) > bounds - v.radius ||
      !clear(at, at, 0, 0, v.radius, g)
    )
      return { at }
  }
}

function drive(g, v, input, dt) {
  if (v.box?.opened && (input.forward || Math.abs(v.v) > 0.15)) {
    v.box.opened = false
    v.box.at = g.time
  }
  const p = g.player
  if (input.reload || input.melee) service(g, v, input.reload)
  const previous = { x: v.x, z: v.z, yaw: v.yaw }
  const travel = traction(g, v, input, dt)
  const speed = Math.abs(v.v)
  if (speed <= 1e-6) return
  const hit = collision(g, v, speed, previous)
  if (hit) {
    Object.assign(v, previous)
    if (speed > 4 && !hit.ally) {
      const damage = Math.ceil(speed * (1.9 - v.protection))
      impact(g, v, hit.at, damage, 'crash')
      if (hit.other) impact(g, hit.other, v, Math.ceil(damage * 0.65), 'crash')
    }
    v.v = v.drift = 0
    return
  }
  const moved = Math.abs(travel)
  g.driven += moved
  if (g.squad) p.driven += moved
  if (v.ride) v.travel = (v.travel ?? 0) + travel
  v.spin += travel / (v.kind === 'bike' ? 0.32 : v.kind === 'truck' ? 0.43 : 0.37)
  v.fuel = Math.max(0, v.fuel - moved * (g.duty === 'mechanic' ? 0.18 : 0.27) * (v.ride ? 0.07 : 1))
  if (speed > 2 && (g.noise?.until ?? 0) <= g.time + 3) g.noise = { x: v.x, z: v.z, until: g.time + 3 }
  for (const a of g.actors) {
    if (!a.hp || Math.abs(a.y - (v.y ?? 0)) > 1.3 || !overlaps(v, a, a.radius) || a.rammedUntil > g.time || speed < 4)
      continue
    a.rammedUntil = g.time + 0.75
    wound(g, p, a, Math.round(speed * (v.kind === 'bike' ? 6 : 14)))
    impact(g, v, a, v.kind === 'truck' ? 1 : v.kind === 'bike' ? 10 : 4, 'crash')
    v.v *= 0.92
  }
}

function control(g, input, dt) {
  const v = g.vehicle,
    p = g.player
  if (!v) return false
  g.prompt = null
  if (input.use && Math.abs(v.v) <= 2) {
    exitCar(g, v)
    return true
  }
  if (input.use) notify(g, 'Freinez avant de descendre')
  if (input.jump && g.squad && v.seats.length > 1 && Math.abs(v.v) <= 0.2) {
    switchSeat(g, v)
    return true
  }
  if (p.role === 'driver') drive(g, v, input, dt)
  if (p.role === 'gunner') p.aim += (Number(Boolean(input.aim && !p.reload)) - p.aim) * Math.min(1, dt * 15)
  syncCrew(g, v)
  if (Math.abs(v.v) <= 2) {
    const note = !v.fuel
      ? ' · Réservoir vide'
      : repairStock(g) && p.role === 'driver'
        ? ' · Kit atelier disponible'
        : !v.hp || !v.engine
          ? ' · Moteur HS'
          : ''
    g.prompt = { action: 'use', text: 'Descendre' + note }
    if (g.squad && Math.abs(v.v) <= 0.2) {
      const request = v.request
      if (request && request.slot !== p.slot)
        g.prompt = { action: 'jump', text: 'Échanger avec J' + (request.slot + 1) }
      else if (v.seats[0] == null) g.prompt = { action: 'jump', text: 'Prendre le volant' }
    }
  }
  return true
}

function keepOutside(body, v, g) {
  if (
    !overlaps(v, body, body.radius) ||
    Math.abs(body.y - (v.y ?? 0)) > 1.25 ||
    (g.phase === 'heights' && (body.floor || body.stairs || body.flight))
  )
    return
  const { x, z } = local(v, body)
  const dx = v.radius + body.radius - Math.abs(x),
    dz = v.length * 0.5 + body.radius - Math.abs(z)
  const shift =
    dx < dz
      ? point(v, Math.sign(x || 1) * (v.radius + body.radius), z)
      : point(v, x, Math.sign(z || 1) * (v.length * 0.5 + body.radius))
  move(body, shift.x - body.x, shift.z - body.z, false, g)
}

function simulate(g, input, dt) {
  for (const v of g.vehicles) {
    if (v.tank < 60) v.fuel = Math.max(0, v.fuel - dt * (60 - v.tank) * 0.045)
    if (v.clinic?.patient != null) advanceCare(g, v, dt)
    syncCrew(g, v)
  }
  for (const p of g.squad ?? [g.player]) {
    if (!p.hp || p.left || p.vehicleId != null || p.parkour?.busy) continue
    for (const v of g.vehicles) keepOutside(p, v, g)
    if (g.phase === 'heights' || g.phase === 'earth') continue
    const visited = g.squad ? p.visited : g.visited
    for (const d of districts) {
      if (Math.abs(d.x - p.x) >= d.w / 2 || Math.abs(d.z - p.z) >= d.d / 2 || visited.includes(d.id)) continue
      visited.push(d.id)
      notify(
        g,
        d.name + (g.depots?.includes(d.id) ? ' · Dépôt de secours' : ' · Secteur reconnu'),
        'message',
        p,
      )
    }
  }
  for (const v of g.vehicles) {
    if (v.seats.some((s) => s != null)) continue
    if (v.hp && g.fires?.length && (v.nextBurn ?? 0) <= g.time) {
      const fire = g.fires.find((f) => distance(v, f) < f.radius + v.radius && clear(f, v, 0.7, 0.9, 0, g))
      if (fire) {
        v.nextBurn = g.time + 0.5
        impact(g, v, fire, v.kind === 'truck' ? 2 : 4)
      }
    }
    for (const a of g.actors) if (a.hp && !a.vault && distance(a, v) < 4) keepOutside(a, v, g)
  }
}

export function fieldHooks(base = {}, battle) {
  return {
    init(g) {
      restoreEntrances(base, g)
      g.parkingVersion = 0
      g.driven = 0
      g.visited = []
      g.vehicles = []
      g.vehicle = null
      initRider(g.player)
      if (['hardcore', 'coop', 'infected', 'zero'].includes(g.mode)) return
      g.depots = Object.keys(base.routes ?? {}).filter((id) => base.routes[id] === 2)
      g.repair = g.tank = base.garage
      g.duty = base.duty
      if (base.arsenal) g.player.reserve += g.player.ammo
      if (g.duty === 'quartermaster') add(g.raid.bag, 'parts', 4)
      perks(g, base)
      issueParcels(g)
    },
    land(g) {
      callPatrol(g, battle)
      const bodies = g.squad ?? [g.player]
      g.vehicles = parking().filter((v) => !bodies.some((p) => !p.left && overlaps(v, p, 0.6)))
      for (const d of districts) {
        const loc = street(d.x, d.z, g)
        if (g.depots?.includes(d.id)) {
          const second = street(d.x + 4, d.z - 4, g)
          placeCrate(g, d.id === 'hospital' ? 'medical' : d.id === 'police' ? 'ammo' : 'supply', second)
        }
        placeCrate(g, { hospital: 'medical', police: 'ammo', market: 'supply', metro: 'treasure' }[d.id], loc)
      }
    },
    control,
    interact: enter,
    simulate,
    impact,
    traceVehicle,
    blast,
  }
}
