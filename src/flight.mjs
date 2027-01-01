import { circulate, isolate, ventClock } from './flight-vent.mjs'
import { steerPassenger } from './cabin-flow.mjs'
import { aidInteraction, boardPatients } from './flight-aid.mjs'
import { createFlight, advanceFlight } from './aircraft.mjs'
import { createSpace, move, clamp, distance } from './sim-space.mjs'
import { firstCase, turnPatient, boardInjured } from './cabin-wake.mjs'
import { wound } from './sim-damage.mjs'
import { placeCrate } from './sim-supplies.mjs'
import {
  rows,
  deck,
  clinic,
  seatX,
  sections,
  stations,
  doorway,
  outlet,
  burner,
  cargoDuration,
  flightDuration,
  aidDuration,
} from './flight-layout.mjs'

let cabinSpace, aidSpace
const ramp = (n) => clamp(n, 0, 1)
const message = (g, text, type = 'message', pos) => g.events.push({ type, text, ...pos })
export function boarding(g, kind) {
  const aid = kind === 'aid'
  const side = (g.seed >>> 1) & 1 ? -1 : 1
  const origin = sections[g.seed % 3]
  const f = (g.flight = {
    ...createFlight({ sections, duration: aid ? aidDuration : flightDuration, seed: origin }),
    kind,
    aid,
    supplies: [],
    side,
    altitude: 2350,
    diversion: side * (aid ? 5.3 : 3.28) * (0.77 + ((g.seed >>> 3) % 17) / 47),
    pressure: 1,
    hole: 0,
    opened: false,
    crank: 0,
    saved: 0,
    blaze: 0,
    extinguished: false,
    scorch: 0,
    jolt: 0,
    passengers: [],
  })
  restoreCabin(f)
  g.player.z = 9.79
  if (aid) boardPatients(g)
  else
    for (const [row, s, section] of [
      [1, -1, 'arrière'],
      [4, 1, 'cabine'],
      [6, -1, 'cabine'],
      [9, 1, 'poste'],
    ]) {
      const x = side * s * seatX[0],
        z = rows[row]
      f.passengers.push({
        id: ++g.nextId,
        kind: 'passenger',
        x,
        y: 0,
        z,
        yaw: 0,
        hp: 100,
        speed: 0,
        seated: 1,
        section,
        startX: x,
        startZ: z,
        rescued: false,
      })
    }
  boardInjured(f)
  firstCase(g, origin)
  if (!aid) placeCrate(g, 'supply', { x: side * 1.35, z: 9.19 })
  placeCrate(g, 'medical', { x: -side * 1.56, z: -9.03 })
}

export function restoreCabin(f) {
  if (!f || f.space) return
  const space = f.aid ? (aidSpace ??= createSpace(clinic, 0, 0)) : (cabinSpace ??= createSpace(deck, 0, 0))
  Object.defineProperty(f, 'space', { value: space })
}
function escort(g, dt) {
  const f = g.flight
  for (let i = f.passengers.length - 1; i >= 0; i--) {
    const a = f.passengers[i]
    if (!a.rescued) continue
    if (a.seated > 0) {
      // Let the moving line pass before stepping off a seat or a stretcher.
      if (
        a.seated > 0.53 &&
        a.seated < 0.63 &&
        f.passengers.some((b) => b !== a && b.rescued && !b.seated && Math.abs(b.z - a.z) < 0.66)
      ) {
        a.flow = 'queue'
        continue
      }
      a.flow = 'rise'
      a.seated = ramp(a.seated - dt / (a.litter ? 1.12 : 0.54))
      a.x = a.startX * (a.seated * a.seated * (3 - 2 * a.seated))
      a.yaw = Math.sign(a.startX) * Math.sin(a.seated * Math.PI) * 0.74
      continue
    }
    steerPassenger(g, a, dt)
    const door = doorway(f, a.goal)
    if (distance(a, door) < 0.29) {
      f.passengers.splice(i, 1)
      if (f.aid) {
        const card = a.bracelet ?? { id: a.id, litter: a.litter }
        if (!f.transfer) f.transfer = card
        else if (f.transfer.id !== card.id) f.secondTransfer ??= card
      }
      ++f.saved
      for (const p of g.squad ?? [g.player])
        if (!p.left) {
          p.loot += f.aid ? 20 : 35
          if (f.aid && f.saved % 2 === 0) p.medkits++
        }
      if (f.aid) {
        message(g, 'Blessé évacué · 20 CR' + (f.saved % 2 === 0 ? ' + 1 soin' : ''), 'loot')
      } else {
        message(g, 'Passager évacué · 35 CR dans le sac', 'loot')
      }
    }
  }
}

function conditions(g, dt) {
  const p = g.player,
    f = g.flight,
    t = g.phaseTime
  // Work from absolute simulation time. A suspended tab cannot run the
  // altimeter, door motor or decompression faster than the match clock.
  f.altitude = g.halo
    ? Math.round(2350 - (310 * t) / f.duration)
    : Math.round(2350 - 2290 * (t / f.duration) ** 1.17)
  f.jolt = Math.max(0, f.jolt - dt * 0.72)
  if (t >= 8 && !f.hole) {
    f.hole = 1
    f.jolt = 1
    message(g, 'Dépressurisation · Éloignez-vous de la brèche', 'breachAir', outlet(f))
  }
  if (f.hole) {
    f.pressure = 1 - 0.78 * ramp((t - 8) / 9)
    const leak = outlet(f)
    const wind = ramp((t - 8) * 3) * ramp((20 - t) / 6)
    for (const a of [...(g.squad ?? [p]), ...g.actors]) {
      if (!a.hp || a.rest) continue
      const d = distance(a, leak)
      // The galley bulkheads shield the ends of the cabin. Grasping a
      // rail, restraint or door handle allows a short action under pressure.
      const braced = g.squad ? !!(a.cabinTask || a.handle) : a === p && (f.task || (!f.opened && f.crank > 0))
      const force = (wind * dt * 3.46 * ramp((6.4 - d) / 4) * (braced ? 0.139 : 1)) / (0.64 + d * d * 0.58)
      move(a, (leak.x - a.x) * force, (leak.z - a.z) * force, true, g)
    }
  }
  if (t >= 17 && !f.ignition) {
    f.ignition = true
    f.jolt = 0.59
    message(g, 'Feu près de la porte 1 · Extincteur dans l’allée', 'onFire', burner(f))
  }
  if (f.ignition) {
    f.blaze = ramp(f.blaze + (f.extinguished ? -2.4 : 0.49) * dt)
    const source = burner(f)
    if (f.blaze > 0.39)
      for (const who of g.squad ?? [p]) {
        if (!who.hp || who.left || distance(who, source) >= 1.55 || g.time < (who.burnAt ?? 0)) continue
        wound(g, { ...source, kind: 'fire' }, who, 5)
        who.burnAt = g.time + 0.64
        f.scorch = who.burnAt
      }
  }
  if (!f.warned && t >= f.duration - 6) {
    f.warned = true
    message(g, 'Altitude critique · Parachute de secours armé', 'lowFlight')
  }
}

export function nearDoor(g, i) {
  const d = doorway(g.flight, i)
  const p = g.player
  return Math.abs(p.z - d.z) < 0.92 && Math.sign(d.x) * p.x > 0.76
}

function control(g, input, dt) {
  const f = g.flight,
    p = g.player
  const prompt = (text, action = 'use') => {
    g.prompt = { action, text }
  }
  g.prompt = null
  if (isolate(g, input, dt)) return
  for (const i of [1, 0]) {
    if (!nearDoor(g, i)) continue
    f.task = null
    if (i || f.opened) {
      prompt('Sauter · Porte ' + (i ? '1' : '2'), 'jump')
      if (input.jump) {
        f.exit = i ? '1' : '2'
        return true
      }
      return
    }
    if (input.use || f.crank) {
      f.crank = ramp(f.crank + dt / 1.53)
      prompt('Déverrouillage · ' + Math.ceil(f.crank * 100) + ' %')
      if (f.crank >= 1) {
        f.opened = true
        message(g, 'Porte 2 ouverte · Saut autorisé', 'airDoor', doorway(f, 0))
        prompt('Sauter · Porte 2', 'jump')
      }
    } else prompt('Débloquer la porte 2')
    return
  }
  if (!f.opened) f.crank = 0
  if (f.ignition && !f.extinguished && distance(p, burner(f)) < 2.88) {
    f.task = null
    prompt('Éteindre le feu de cabine')
    if (input.use) {
      f.extinguished = f.consumed = true
      message(g, 'Incendie maîtrisé', 'sprayAir', burner(f))
      g.prompt = null
    }
    return
  }
  if (f.aid) return aidInteraction(g, input, dt)
  let best = 0.99,
    guest
  for (const a of f.passengers) {
    if (a.rescued) continue
    const d = Math.hypot((p.x - a.x) * 0.61, p.z - a.z)
    if (d < best) {
      best = d
      guest = a
    }
  }
  if (guest) {
    prompt('Libérer le passager · Rang ' + (rows.indexOf(guest.startZ) + 1))
    if (input.use) {
      guest.rescued = f.consumed = true
      g.prompt = null
      message(g, 'Passager en route vers la sortie', 'airDoor', { x: guest.x, z: guest.z })
    }
  }
}

export function flightClock(g, dt) {
  const f = g.flight
  f.consumed = false
  conditions(g, dt)
  if (!g.squad && !g.player.hp) return false
  escort(g, dt)
  circulate(g, dt)
  for (const guest of f.passengers) {
    if (guest.fever && (guest.rescued || !f.vent?.active)) guest.fever = Math.max(0, guest.fever - dt * 0.19)
  }
  // Reuse the section spread clock. Only when a 15 s boundary is crossed
  // does a new set of affected compartments need to be allocated.
  if (Math.floor(g.phaseTime / 15) !== Math.floor(f.elapsed / 15)) {
    const next =
      f.vent.isolated >= Math.floor(g.phaseTime / 15) * 15 ? f : advanceFlight(f, g.phaseTime - f.elapsed)
    f.vent.active = false
    for (const section of next.infected) {
      if (f.infected.includes(section)) continue
      const changed = turnPatient(g, section)
      if (!changed) message(g, 'NEX-13 · ' + section + ' évacué' + (section === 'cabine' ? 'e' : ''))
    }
    f.infected = next.infected
  }
  f.elapsed = g.phaseTime
  if (g.phaseTime >= f.duration - 1e-8) {
    f.exit = 'secours'
    return true
  }
  return false
}
export function stepFlight(g, input, dt) {
  return flightClock(g, dt) || (!!g.player.hp && control(g, input, dt))
}
// Le moteur du serveur n'avance qu'une fois par pas. Chaque soignant garde
// une action personnelle. Deux équipiers ne peuvent pas doubler un colis.
export function cabinUse(g, input, dt) {
  const f = g.flight,
    p = g.player
  f.consumed = false
  f.crank = p.handle ?? 0
  const targets = [...f.passengers, ...(f.pallets ?? [])]
  const target = targets.find(
    (a) => !a.rescued && !a.launched && p.cabinTask?.key === (a.litter ? 'bed' + a.litter : a.kind),
  )
  f.task = target ? { target, progress: p.cabinTask.progress } : null
  const jump = control(g, input, dt)
  p.handle = f.opened ? 0 : f.crank
  const a = f.task?.target
  p.cabinTask = a ? { key: a.litter ? 'bed' + a.litter : a.kind, progress: f.task.progress } : null
  f.task = null
  return jump
}

export function flightStatus(g) {
  const f = g.flight,
    p = g.player
  const early = Math.abs(p.z - stations[0]) < (f.opened ? Math.abs(p.z - stations[1]) : 1.18)
  const door = doorway(f, early ? 0 : 1)
  const dx = door.x - p.x,
    dz = door.z - p.z
  const forward = -dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)
  const lateral = dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)
  const heading =
    Math.abs(forward) > Math.abs(lateral)
      ? forward > 0
        ? 'Devant'
        : 'Derrière'
      : lateral < 0
        ? 'Gauche'
        : 'Droite'
  return (
    'Porte ' +
    door.name +
    (early && !f.opened ? ' bloquée' : '') +
    '  ·  ' +
    heading +
    '  ·  ' +
    Math.ceil(distance(p, door)) +
    ' m' +
    (ventClock(g) ? ' · ' + ventClock(g) : '')
  )
}

export function recordFlight(g, failed = false) {
  const f = g.flight
  if (g.flightReport || (g.squad && !g.flight)) return
  g.flightReport = {
    kind: f?.kind ?? 'cargo',
    time: g.phaseTime,
    exit: failed ? null : (f?.exit ?? (g.phaseTime >= cargoDuration ? 'secours' : 'rampe')),
    saved: f?.saved ?? 0,
    ...(f?.vent?.saved ? { isolations: f.vent.saved } : {}),
    ...(f?.diverted ? { diverted: f.diverted } : {}),
    ...(f?.transfer ? { transfer: { ...f.transfer } } : {}),
    ...(f?.secondTransfer ? { secondTransfer: { ...f.secondTransfer } } : {}),
    supplies: f?.supplies.length ?? 0,
    manifest: [...(f?.supplies ?? [])],
    infected: f ? [...f.infected] : ['soute'],
    extinguished: f?.extinguished ?? false,
    fire: !!f?.ignition,
    leak: !!f?.hole,
  }
}
