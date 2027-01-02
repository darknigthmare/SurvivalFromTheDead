import { bladeOf } from './blade-catalog.mjs'
import { hearAisle } from './infected-search.mjs'
import { hearCabin, listenToCabin } from './cabin-acoustics.mjs'
import { cargoFloor } from './air-contact.mjs'
import { spawn, random } from './sim-actors.mjs'
import { distance, clamp } from './sim-space.mjs'
import { cargo } from './cargo-layout.mjs'
import { rows, seatX, sections } from './flight-layout.mjs'

const smooth = (t) => {
  const v = clamp(t, 0, 1)
  return v * v * (3 - 2 * v)
}

// Rest, reaction and stand-up all belong to the same actor. No client timer,
// no asynchronous spawn and no second copy on reconnect.
function rest(g, kind, point, posture, alarm, fromLitter = false) {
  const a = spawn(g, kind, point, point.id)
  if (!a) return
  const lift = fromLitter ? 0.724 : 0
  const low = posture === 'seat' ? 1.285 : 0.486
  a.bunk = {
    x: a.x,
    y: lift,
    z: a.z,
    angle: point.yaw,
    base: low,
    top: a.height,
    alarm,
    duration: fromLitter ? 2.16 : posture === 'seat' ? 1.56 : 2.06,
  }
  Object.assign(a, {
    rest: posture,
    seatOrigin: a.x,
    rise: 0,
    y: lift + cargoFloor(g, a.z),
    yaw: point.yaw,
    height: low,
  })
  return a
}

export function cargoPatients(g) {
  const side = random(g) < 0.5 ? -1 : 1
  // Pick only installed seats, away from the electrical bay and crate.
  // Read bits of the existing seed without altering the port's RNG stream.
  const row = 2 + ((g.seed >>> 13) % 6)
  const z = cargo.hinge + (1.25 * cargo.floor) / 12 + cargo.pitch * (row + 0.5)
  rest(g, 'walker', { x: side * 1.39, z, yaw: (side * Math.PI) / 2 }, 'seat', 2.45)
  // The extra crew member must not change the port's map seed.
  const seed = g.seed
  rest(
    g,
    seed % 3 === 1 ? 'runner' : 'walker',
    { x: -side * 0.945, z: -5.63 - (seed % 5) * 0.103, yaw: Math.PI },
    'floor',
    11,
  )
  g.seed = seed
}

export function firstCase(g, section) {
  const index = sections.indexOf(section)
  const f = g.flight
  if (f.aid) {
    const z = [-5.22, 1.52, 5.83][index] + (((g.seed >> 3) % 5) - 2) * 0.172
    return rest(g, 'walker', { x: f.side * (index === 1 ? -0.324 : 0.324), z, yaw: 0 }, 'floor', 2.8)
  }
  const seats = [
    [8, 10, 7],
    [4, 5, 6],
    [0, 2, 3],
  ][index]
  const z = rows[seats[(g.seed >>> 2) % 3]]
  return rest(g, 'walker', { x: (z === rows[4] ? -1 : 1) * f.side * seatX[0], z, yaw: 0 }, 'seat', 2.8)
}

export function boardInjured(f) {
  for (const guest of f.passengers) {
    // Bind-space stain and fatigue are individual, never baked into the
    // shared passenger geometry. The same wound survives a conversion.
    guest.impact = { region: guest.id % 2 ? 'arm' : 'leg', side: guest.x < 0 ? 1 : -1 }
    guest.trauma = { bruise: guest.urgent ? 0.86 : guest.litter ? 0.71 : 0.52 }
  }
}

export function turnPatient(g, section) {
  const passengers = g.flight.passengers
  const i = passengers.findIndex((a) => a.section === section && a.seated === 1 && !a.rescued)
  if (i < 0) return
  const guest = passengers[i]
  // Use the passenger's identity, stretcher height and exact coordinates.
  // Evacuating a compartment in time really removes this threat.
  const actor = rest(g, 'walker', guest, guest.litter ? 'floor' : 'seat', g.phaseTime, !!guest.litter)
  if (!actor) return
  passengers.splice(i, 1)
  if (g.flight.task?.target === guest) g.flight.task = null
  actor.hp = Math.max(1, Math.round(actor.hp * Math.min(1, guest.hp / 100)))
  const { impact, trauma, litter, fever } = guest
  for (const key of Object.keys(guest)) delete guest[key]
  Object.assign(guest, actor, { converted: true, impact, trauma, litter, fever })
  g.actors[g.actors.indexOf(actor)] = guest
  return guest
}

function stimulus(g, a, crew, sounds, dt) {
  if (a.hit || (!a.converted && a.impact)) return 'blessure'
  if (g.noise?.until > g.time && distance(g.noise, a) < 30 * (g.noise.radius ?? 1))
    return g.noise.cockpit ? 'radio' : 'tir'
  for (const p of crew) {
    if (p.left || p.hp <= 0) continue
    const d = distance(a, p)
    if (d < (p.crouch > 0.55 ? 0.59 : 2.14)) return 'présence'
    if (p.melee > 0 && d < bladeOf(p).wake) return 'bruit'
  }
  return listenToCabin(g, a, sounds, dt)
}

function rise(g, a, dt, crew, sounds) {
  const b = a.bunk
  if (!b.trigger) {
    b.trigger = stimulus(g, a, crew, sounds, dt)
    if (!b.trigger) return
    g.events.push({
      type: 'scream',
      x: a.x,
      z: a.z,
      text:
        b.trigger === 'alarme' ? 'Alarme cabine · Un infecté se redresse' : 'Mouvement à bord · ' + b.trigger,
    })
  }
  const t = Math.min(1, a.rise + dt / b.duration)
  const slide = smooth((t - 0.18) / 0.69)
  const destination = Math.sign(b.x) * (g.flight ? 0.21 : 0.366)
  // Before committing to the aisle, wait briefly for someone to pass.
  // A parked player cannot prevent a hostile from rising indefinitely.
  const occupied = (p) => p.hp && !p.left && Math.abs(p.z - b.z) < 0.51 && Math.abs(p.x - destination) < 0.555
  if (t > 0.298 && a.rise < 0.33 && (crew.some(occupied) || g.actors.some((o) => o !== a && occupied(o)))) {
    b.pause = (b.pause ?? 0) + dt
    if (b.pause < 0.68) return
  }
  const up = smooth((t - 0.134) / 0.84)
  a.x = b.x + (destination - b.x) * slide
  a.y = b.y * (1 - smooth((t - 0.34) / 0.51)) + cargoFloor(g, a.z)
  a.height = b.base + (b.top - b.base) * up
  a.yaw = b.angle + (!b.angle ? Math.sign(b.x) * Math.sin(slide * Math.PI) * 0.82 : 0)
  a.rise = t
  if (t < 1) return
  a.y = cargoFloor(g, a.z)
  a.height = b.top
  a.cooldown = 0.39
  a.think = 0
  delete a.rest
  delete a.rise
  delete a.bunk
  delete a.seatOrigin
}

export function wakeCabin(g, dt) {
  const crew = g.squad ?? [g.player]
  const sounds = hearCabin(g, crew, dt)
  if (!g.flight) for (const p of crew) if (!p.left) p.y = cargoFloor(g, p.z)
  for (const a of g.actors) {
    if (!g.flight && !a.dead) a.y = cargoFloor(g, a.z)
    if (a.hp && a.rest && a.bunk) rise(g, a, dt, crew, sounds)
    if (sounds.length) hearAisle(g, a, sounds)
  }
}
