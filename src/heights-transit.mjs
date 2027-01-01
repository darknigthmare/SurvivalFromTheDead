import { casesOf } from './aster-record.mjs'
import { followRoad } from './pursuit.mjs'
import { returnInfected } from './identity.mjs'
import { clear, distance, navigator } from './sim-space.mjs'
import { cacheSpots, hostiles, portals } from './heights-layout.mjs'
import { restoreHeights } from './heights-space.mjs'
import { spawn } from './sim-actors.mjs'
import { placeCrate } from './sim-supplies.mjs'
import { parking } from './vehicles.mjs'
import { point, touches, overlaps } from './vehicle-impact.mjs'
import { syncCrew, vehicleFor } from './vehicle-seats.mjs'
import { releasePatients } from './team-carry.mjs'
import { bounds } from './world-layout.mjs'

const crew = (g) => g.squad?.filter((p) => !p.left) ?? [g.player]
const message = (g, text) => g.events.push({ type: 'message', text })

// Parked vehicles belong to the sector where they were left. Fleet IDs
// are stable across the whole run, including a return by a different gate.
function reserve(g) {
  const vehicles = []
  if (g.hooks.control) {
    const stock = parking()
    for (const [index, kind, x, z, yaw] of [
      [0, 'car', -17, 64, Math.PI / 2],
      [1, 'bike', 32, 36, -Math.PI / 2],
      [2, 'truck', 37, -59, Math.PI],
    ]) {
      const car = stock.find((v) => v.kind === kind)
      if (car) vehicles.push(Object.assign(car, { id: 100 + index, x, z, yaw, gunnerYaw: yaw }))
    }
  }
  return restoreHeights({
    actors: [],
    crates: [],
    vehicles,
    destructibles: [],
    horde: 0,
    wave: 1,
    phaseTime: 0,
    floor: 0,
    jump: 0,
    stairs: false,
    site: null,
    radio: false,
    station: null,
    local: false,
    fires: [],
    flood: 0,
    rain: 0,
  })
}
function seed(g) {
  for (const c of cacheSpots) {
    placeCrate(g, c.kind, c)
    Object.assign(g.crates.at(-1), { floor: c.floor, y: c.y })
  }
  for (const p of hostiles) {
    const a = spawn(g, p.kind, p)
    if (a) Object.assign(a, { floor: p.floor, y: p.y })
  }
  returnInfected(g, spawn)
}

function exchange(g, save, load) {
  for (const key of [
    'actors',
    'crates',
    'vehicles',
    'destructibles',
    'phaseTime',
    'horde',
    'wave',
    'noise',
    'decoy',
    'fires',
    'flood',
    'rain',
  ]) {
    save[key] = g[key]
    g[key] = load[key]
  }
  g.prompt = null
  g.extraction = null
  g.navigate = navigator(g)
  g.parkingVersion = (g.parkingVersion ?? 0) + 1
  g.crossedAt = g.time
}

// Reserve *all* destination footprints before changing either sector. A
// parked chassis, barricade or infected on the first bay shifts the convoy
// to the next free bay. A closed exit never drops a player into a collider.
function arrival(g, destination, e, people, convoy, up) {
  const origin = up ? { ...e.entry, yaw: e.entry.z > 0 ? 0 : Math.PI } : { ...e, yaw: e.yaw + Math.PI }
  const area = up
    ? { phase: 'heights', heights: destination }
    : { phase: 'ground', destructibles: destination.destructibles }
  const reserved = [...(destination.vehicles ?? [])],
    places = new Map(),
    walkers = []
  const dangers = destination.actors.filter((a) => a.hp && Math.abs(a.y) < 1.4)
  function spot(body, vehicle) {
    const depth = vehicle ? 7.2 : up ? 4.43 : 2
    const radius = body.radius + 0.08
    const reach = vehicle ? body.length * 0.5 - body.radius : 0
    const offsets = vehicle
      ? [0, 3, -3, 6, -6, 9, -9]
      : [0, 0.94, -0.94, 1.88, -1.88, 2.82, -2.82, 3.76, -3.76]
    for (let d = depth; d <= 19; d += vehicle ? 3.1 : 1.04) {
      for (const u of offsets) {
        const pose = { ...point(origin, u, -d), yaw: origin.yaw }
        const start = point(pose, 0, -reach),
          end = point(pose, 0, reach)
        if (
          Math.max(Math.abs(start.x), Math.abs(start.z), Math.abs(end.x), Math.abs(end.z)) >
          bounds - radius
        )
          continue
        if (!clear(start, end, 0, 0, radius, area)) continue
        if (vehicle) {
          const box = { ...pose, length: body.length + 0.24, radius }
          if (reserved.some((v) => touches(v, box)) || dangers.some((a) => overlaps(box, a, a.radius + 0.34)))
            continue
          reserved.push(box)
        } else {
          if (
            reserved.some((v) => overlaps(v, pose, radius)) ||
            walkers.some((w) => distance(w, pose) < 0.82) ||
            dangers.some((a) => distance(a, pose) < 2)
          )
            continue
          walkers.push(pose)
        }
        places.set(body, pose)
        return true
      }
    }
    return false
  }
  for (const v of convoy) if (!spot(v, true)) return
  for (const p of people) if (p.vehicleId == null && !spot(p, false)) return
  return places
}

function cross(g, e, people) {
  const up = g.phase === 'ground'
  const first = up && !g.uplands
  const destination = up ? (g.uplands ?? reserve(g)) : g.heights.city
  const convoy = (g.vehicles ?? []).filter((v) => people.some((p) => p.vehicleId === v.id))
  const places = arrival(g, destination, e, people, convoy, up)
  if (!places) return message(g, 'Sortie A7 encombrée · Essayez l’autre accès')
  followRoad(g, e, up)
  if (g.squad) releasePatients(g)
  for (const v of convoy) {
    g.vehicles.splice(g.vehicles.indexOf(v), 1)
    destination.vehicles.push(v)
    Object.assign(v, places.get(v), { drift: 0, v: 0, turning: 0, request: null, braking: true })
  }
  if (up) {
    const city = {}
    exchange(g, city, destination)
    g.heights = destination
    g.heights.city = city
    g.uplands = null
    g.phase = 'heights'
    if (first) seed(g)
  } else {
    exchange(g, g.heights, destination)
    delete g.heights.city
    g.uplands = g.heights
    g.heights = null
    g.phase = 'ground'
  }
  for (const p of people) {
    const vehicle = vehicleFor(g, p)
    const pose = places.get(vehicle ?? p)
    Object.assign(p, pose, {
      floor: 0,
      stairs: false,
      jumpHeight: 0,
      vy: 0,
      y: 0,
      pitch: 0,
      sprint: 0,
      speed: 0,
      aim: 0,
      parkour: null,
      reviving: 0,
      prompt: null,
    })
  }
  for (const v of convoy) syncCrew(g, v)
  g.vehicle = vehicleFor(g, g.player)
  message(g, up ? 'Hautes-Terres · ' + e.name + ' · Port derrière vous' : 'Massilia · Retour au port')
}

function ready(g, p, origin) {
  if (p.disconnected || p.y > 0.15 || p.parkour?.busy || distance(p, origin) > 9) return false
  if (!p.hp && p.carriedBy == null && p.role !== 'patient') return false
  if (p.vehicleId != null) {
    const v = vehicleFor(g, p)
    if (!v || v.seats[0] == null || Math.abs(v.v) > 2 || !v.engine || !v.hp || !v.fuel) return false
  }
  return clear(p, origin, 1.34, 1.34, 0, g)
}

export function roadGate(g, input = {}) {
  if (g.war) return false
  const p = g.player,
    up = g.phase === 'ground'
  if (
    (!up && g.phase !== 'heights') ||
    g.net ||
    (g.mode === 'coop' && !g.squad) ||
    g.extraction ||
    !p.hp ||
    p.y > 0.15 ||
    p.parkour?.busy ||
    g.mission.transmitting ||
    (!up && p.floor) ||
    (g.vehicle && p.role !== 'driver')
  )
    return false
  const e = portals.find((s) => distance(p, up ? s : s.entry) < (g.vehicle ? 6.28 : 3.63))
  if (!e) return false
  if (
    up &&
    g.sos?.team &&
    casesOf(g).some(s => s.ally.car != null &&
      g.squad.some((q) => !q.left && q.vehicleId === s.ally.car))
  ) {
    g.prompt = { action: 'use', text: 'Déchargez le patient d’Aster avant l’A7' }
    return true
  }
  const team = crew(g),
    origin = up ? e : e.entry
  const count = team.filter((member) => ready(g, member, origin)).length
  const locked = g.siege?.remaining > 0
  const label = locked
    ? 'A7 fermée · Terminez le siège'
    : g.vehicle && Math.abs(g.vehicle.v) > 2
      ? 'A7 · Freinez pour traverser'
      : g.vehicle && (!g.vehicle.hp || !g.vehicle.engine || !g.vehicle.fuel)
        ? 'A7 · Réparez ou faites le plein'
        : count < team.length
          ? 'A7 · Regroupez-vous à 9 m · ' + count + '/' + team.length
          : (up ? 'Hautes-Terres · ' : 'Revenir au port · ') + e.name
  g.prompt = { action: 'use', text: label }
  if (input.use) {
    if (locked || count < team.length) message(g, label)
    else cross(g, e, team)
  }
  return true
}

// Brake + interact lets the driver dismount even in the middle of a
// checkpoint. The ordinary dismount and seat swap still serve passengers.
export function roadControl(g, input, dt) {
  if (!g.vehicle) return false
  if (input.use && !input.aim && roadGate(g, input)) return true
  const riding = g.hooks.control?.(g, input, dt)
  if (g.vehicle && g.player.role === 'driver' && roadGate(g) && Math.abs(g.vehicle.v) <= 2)
    g.prompt.text += ' · Frein + action pour sortir'
  return riding
}
