import { rearCompartment } from './boot.mjs'
import { clinicReady, beginCare, stopCare } from './ambulance.mjs'
import { bounds, exits } from './world-layout.mjs'
import { clear, distance } from './sim-space.mjs'
import { overlaps, point } from './vehicle-impact.mjs'

const roles = ['driver', 'gunner', 'passenger', 'passenger']
const labels = ['Pilote', 'Tireur', 'Passager gauche', 'Passager droit']
const label = (v, i) => (v.clinic && i === 1 ? 'Accompagnant' : labels[i])
const verbs = ['Conduire', 'Monter au poste de tir', 'Monter à l’arrière', 'Monter à l’arrière']

export function initRider(p) {
  Object.assign(p, { vehicleId: null, seat: null, role: null, ridingBike: false })
}
export function vehicleFor(g, p) {
  if (p.vehicleId == null) return null
  return g.vehicles.find((v) => v.id === p.vehicleId) ?? null
}
export function notify(g, text, type = 'message', p = g.player) {
  g.events.push({ type, text, slot: p.slot })
}
function occupant(g, slot) {
  return g.squad ? g.squad[slot] : g.player
}

function sync(v, p) {
  p.x = v.x
  p.z = v.z
  // Les pieds restent au plancher. Un infecté au contact peut toujours
  // s'en prendre à la coque, même s'il cible le tireur du blindé.
  p.y = v.y ?? 0
  p.speed = p.role === 'driver' ? Math.abs(v.v) : 0
  if (p.role === 'driver') {
    p.yaw = v.yaw
    p.pitch = -0.19
  }
  if (p.role === 'gunner') {
    v.gunnerYaw = p.yaw
    v.gunnerPitch = p.pitch
  }
}
export function syncCrew(g, v) {
  for (const slot of v.seats) if (slot != null) sync(v, occupant(g, slot))
}

function occupy(g, v, p, seat) {
  v.seats[seat] = p.slot ?? 0
  Object.assign(p, {
    vehicleId: v.id,
    seat,
    role: v.clinic && seat ? 'passenger' : roles[seat],
    ridingBike: v.kind === 'bike',
    yaw: v.yaw,
    pitch: seat === 1 ? -0.06 : -0.19,
    vy: 0,
    aim: 0,
    sprint: 0,
    recoil: 0,
    reload: 0,
    melee: 0,
    reviving: 0,
    prompt: null,
  })
  if (p === g.player) {
    g.vehicle = v
    g.prompt = null
  }
  sync(v, p)
  g.parkingVersion++
}

// Prendre le volant d'une voiture que l'on vient de démarrer.
export function seatDriver(g, v) {
  occupy(g, v, g.player, 0)
  g.noise = { x: v.x, z: v.z, until: g.time + 3, radius: 0.7 }
  notify(g, v.name + ' · Frein au clic droit', 'motor')
}

function dismount(v) {
  v.v = 0
  v.turning = 0
  v.drift = 0
  v.braking = false
}

function vacate(g, v, p) {
  const driving = p.seat === 0
  v.seats[p.seat] = null
  v.request = null
  initRider(p)
  if (p === g.player) g.vehicle = null
  if (driving) dismount(v)
  Object.assign(p, { speed: 0, y: v.y ?? 0, vy: 0, aim: 0, recoil: 0, reload: 0, pitch: 0, prompt: null })
  g.parkingVersion++
}

function exitPoint(g, v, p, emergency = false) {
  const side = p.seat % 2 === 1 ? 1 : -1
  const along = p.seat >= 2 ? 0.72 : -0.48
  const margin = v.radius + 0.65
  const end = v.length / 2 + 0.64
  const points = []
  for (const s of [side, -side]) {
    for (const z of [along, 0, -along, 1.26, -1.26]) points.push(point(v, s * margin, z))
  }
  for (const z of [end, -end]) for (const x of [0, 0.78, -0.78]) points.push(point(v, x, z))
  let fallback
  for (const a of points) {
    if (
      (g.phase === 'earth' ? g.baseSpace.solid(a.x, a.z, 0.37) : Math.max(Math.abs(a.x), Math.abs(a.z)) > bounds - 0.5) ||
      !clear(v, a, 0, 0, 0.37, g) ||
      g.vehicles.some((car) => overlaps(car, a, 0.35))
    )
      continue
    fallback ??= a
    if (g.squad?.some((q) => q !== p && !q.left && q.vehicleId == null && distance(q, a) < 0.73)) continue
    if (!emergency && g.actors.some((b) => b.hp && Math.abs(b.y) < 1.3 && distance(b, a) < b.radius + 0.35))
      continue
    return a
  }
  if (emergency) return fallback ?? { x: v.x, z: v.z }
}

export function exitCar(g, v) {
  if (Math.abs(v.v) > 2) return notify(g, 'Freinez avant de descendre')
  const p = g.player
  const spot = exitPoint(g, v, p)
  if (!spot) return notify(g, 'Sorties bloquées · Reculez')
  vacate(g, v, p)
  Object.assign(p, spot)
  if (g.baseSpace?.ground) p.y = g.baseSpace.ground(p.x, p.z)
  g.prompt = null
  notify(g, 'À pied', 'door')
}

export function enter(g, input) {
  const p = g.player
  if (
    p.y - (g.baseSpace?.ground?.(p.x, p.z) ?? 0) > 0.2 ||
    p.parkour ||
    p.vehicleId != null ||
    g.mission?.transmitting ||
    (g.phase === 'earth' ? false : g.phase === 'heights' ? p.floor || p.stairs : exits.some((e) => distance(p, e) <= 5))
  )
    return false
  let v
  for (const vehicle of g.vehicles) {
    if (
      Math.abs(vehicle.v) > 2 ||
      !vehicle.seats.includes(null) ||
      !overlaps(vehicle, p, 1.5) ||
      !clear(p, vehicle, (vehicle.y ?? 0) + 0.9, (vehicle.y ?? 0) + 0.9, 0, g)
    )
      continue
    if (!v || distance(p, vehicle) < distance(p, v)) v = vehicle
  }
  if (!v) return false
  if (rearCompartment(g,p,v,input)) return true
  const seat = v.seats.indexOf(null)
  const verb = v.clinic && seat ? 'Accompagner' : verbs[seat]
  if (!input.use) g.prompt = { action: 'use', text: verb + ' · ' + v.name }
  else {
    occupy(g, v, p, seat)
    notify(
      g,
      v.name + ' · ' + (seat === 0 ? 'Frein au clic droit' : label(v, seat)),
      seat === 0 ? 'motor' : 'door',
    )
  }
  return true
}

// Réclamer une place libre est immédiat. Quand le véhicule est plein, un
// second équipier doit accepter l'échange en moins de quatre secondes.
export function switchSeat(g, v) {
  if (Math.abs(v.v) > 0.2) return notify(g, 'Immobilisez le véhicule pour changer de place')
  const p = g.player
  const current = p.seat
  let next = v.seats[0] == null ? 0 : -1
  for (let i = 1; next < 0 && i < v.seats.length; i++) {
    const n = (current + i) % v.seats.length
    if (v.seats[n] === null) {
      next = n
      break
    }
  }
  if (next === -1) {
    const req = v.request
    if (!req || req.until < g.time || req.slot === p.slot) {
      v.request = { slot: p.slot, seat: current, until: g.time + 4 }
      g.events.push({
        type: 'message',
        text: 'J' + (p.slot + 1) + ' propose sa place · ' + label(v, current),
      })
      return
    }
    const other = g.squad[req.slot]
    if (!other.hp || other.left || other.disconnected || v.seats[req.seat] !== req.slot) return
    next = req.seat
    occupy(g, v, other, current)
    notify(g, 'Nouvelle place · ' + label(v, current), 'door', other)
  } else {
    v.seats[current] = null
    if (current === 0) dismount(v)
  }
  occupy(g, v, p, next)
  v.request = null
  notify(g, 'Nouvelle place · ' + label(v, next), 'door')
}

export function admit(g, v, p) {
  if (!clinicReady(v) || p.hp || p.left) return false
  const seat = v.seats.lastIndexOf(null)
  if (seat < 1) return false
  occupy(g, v, p, seat)
  beginCare(g, v, p)
  return true
}

function replaceDriver(g, v) {
  const other = v.seats.find(
    (n) => n != null && g.squad[n].hp && !g.squad[n].left && !g.squad[n].disconnected,
  )
  if (other == null) return
  const replacement = g.squad[other]
  v.seats[replacement.seat] = null
  occupy(g, v, replacement, 0)
  notify(g, 'Pilote indisponible · Vous prenez le volant', 'motor', replacement)
}

// Les places ne contiennent que des indices du serveur, jamais de référence
// à un corps. Un membre déconnecté conserve son siège pendant le délai de reprise.
export function reconcileSeats(g) {
  for (const v of g.vehicles) {
    if (v.request?.until <= g.time) v.request = null
    for (const slot of [...v.seats]) {
      if (slot == null) continue
      const p = g.squad[slot]
      if (p.hp > 0 && !p.left) continue
      if (v.clinic?.patient === slot) {
        if (v.hp && !p.left) continue
        stopCare(v)
        if (!p.left) {
          p.down = Math.max(5, p.down)
          g.events.push({ type: 'message', text: 'Cellule détruite · Relevez J' + (slot + 1) + ' au sol' })
        }
      }
      const spot = exitPoint(g, v, p, true)
      const driver = p.role === 'driver'
      vacate(g, v, p)
      if (driver) replaceDriver(g, v)
      // Un occupant tombé en route rejoint la civière si elle est libre.
      if (!admit(g, v, p)) Object.assign(p, spot)
    }
  }
}
