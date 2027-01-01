import { pilotAction, pilotRadio, pilotTarget } from './pilot.mjs'
import { tunnelMap, runGoal, brakeAction, brakeStep } from './metro-tunnel.mjs'
import { returnInfected } from './identity.mjs'
import { movement, combat, distraction } from './simulation.mjs'
import {
  metroSolids,
  coachSolids,
  throughSolids,
  rearOffset,
  gangway,
  joliette,
  platform,
  metroStops,
  breaker,
  current,
  leaks,
  service,
  stock,
  terminal,
} from './metro-layout.mjs'
import { createSpace, distance, clear, street, walkingSpace, navigator } from './sim-space.mjs'
import { canExtract } from './mission.mjs'
import { placeCrate, collect, equip, infect, treatPlayer, ration } from './sim-supplies.mjs'
import { describe } from './scavenger-raid.mjs'
import { loot, settle } from './match.mjs'
import { spawn, updateActors, wound } from './sim-actors.mjs'
import { advanceTrauma, antidote } from './medical.mjs'

const floor = createSpace(metroSolids, 0, 6)
const coach = createSpace(coachSolids, terminal.x, -6)
const through = createSpace(throughSolids, terminal.x, -6)
// Grilles immuables partagées. Elles n'entrent ni dans les trames de jeu
// ni dans l'état persistant en cas de migration de l'hôte.
export function restoreMetroSpace(metro) {
  if (!metro) return metro
  const value = metro.brake?.open
    ? tunnelMap(metro.linked)
    : metro.aboard
      ? metro.linked
        ? through
        : coach
      : floor
  if (metro.space !== value) Object.defineProperty(metro, 'space', { value, configurable: true })
  return metro
}
const message = (g, text, type = 'message') => g.events.push({ type, text })
const prompt = (g, text) => {
  g.prompt = { action: 'use', text }
  return true
}
const near = (g, p, range = 2.35) => distance(g.player, p) < range && clear(g.player, p, 1.42, 1.17, 0, g)
const stopAt = (g) =>
  metroStops.find(
    (s) =>
      distance(g.player, s) < 2.45 &&
      clear(g.player, { x: s.x + s.direction * 0.18, z: s.z }, 1.42, 1.12, 0, g),
  )

export function surfaceStop(g) {
  if (g.war) return
  if (
    g.phase !== 'ground' ||
    g.net ||
    (g.mode === 'coop' && !g.squad) ||
    g.vehicle ||
    g.extraction ||
    g.player.parkour?.busy ||
    g.player.y > 0.15 ||
    g.mission.transmitting ||
    g.player.hp <= 0
  )
    return
  return stopAt(g)
}
export function metroPrompt(g) {
  const stop = surfaceStop(g)
  if (!stop) return false
  if (g.siege?.remaining > 0) return prompt(g, 'Métro fermé · Terminez le siège')
  return prompt(g, 'Descendre · M2 ' + stop.name)
}

function initialState(g) {
  // Twelve physical enemies. The platform at either end has a quiet lift,
  // flanking columns and a medical cache. Pump rooms are optional ambushes.
  for (const s of [-1, 1]) {
    for (const [kind, x, z] of [
      ['walker', 43, -1.7],
      ['sleeper', 62, -0.3],
      ['runner', 26, 6.1],
      ['sleeper', 16, 13.2],
      ['walker', 17, -1],
      ['walker', 8, 6.7],
    ])
      spawn(g, kind, { x: x * s, z })
  }
  for (const [kind, x, z] of stock) placeCrate(g, kind, { x, z })
}

// Each floor retains its actors and uncollected stacks. Never duplicate the
// player, weapon, progression, random stream, raid bag or accounting ledger.
function exchange(g, from, to) {
  for (const field of [
    'phaseTime',
    'actors',
    'horde',
    'wave',
    'crates',
    'decoy',
    'noise',
    'vehicles',
    'destructibles',
    'rain',
    'flood',
    'fires',
  ]) {
    from[field] = g[field]
    g[field] = to[field]
  }
  g.navigate = navigator(g)
  g.prompt = null
  g.extraction = null
  Object.assign(g.player, { pitch: 0, y: 0, vy: 0, speed: 0, sprint: 0, aim: 0, parkour: null })
}

export function descend(g, stop) {
  const first = !g.subway
  const destination = g.subway ?? {
    phaseTime: 0,
    actors: [],
    horde: 0,
    wave: 1,
    crates: [],
    destructibles: [],
    vehicles: [],
    rain: 0,
    flood: 0,
    fires: [],
    aboard: false,
    power: false,
    shockUntil: 0,
  }
  restoreMetroSpace(destination)
  destination.clock = g.time
  const surface = {}
  exchange(g, surface, destination)
  g.phase = 'metro'
  g.metro = destination
  g.metro.surface = surface
  g.subway = null
  Object.assign(g.player, { x: stop.lift.x, z: 5.74, yaw: 0 })
  if (first) {
    initialState(g)
    returnInfected(g, spawn)
  }
  message(g, 'M2 · ' + stop.name + ' · Sortie derrière vous')
}

export function ascend(g, stop) {
  const m = g.metro
  exchange(g, m, m.surface)
  delete m.surface
  g.subway = m
  g.metro = null
  g.phase = 'ground'
  const start = street(stop.x + stop.direction * 1.58, stop.z, walkingSpace(g))
  Object.assign(g.player, start, { yaw: -Math.PI * 0.5 * stop.direction })
  message(g, 'Surface · ' + stop.name)
}

function finish(g, outcome) {
  settle(g.match, 'local', outcome)
  if (outcome === 'dead') g.deathSite = 'metro'
  g.outcome = outcome
  g.phase = 'end'
  g.phaseTime = 0
  g.player.speed = 0
  g.prompt = null
}

function lootCache(g, c) {
  const { cash, items } = collect(g, c, g.raid.bag)
  const rewards = []
  if (cash) {
    g.player.loot += cash
    loot(g.match, 'local', cash)
    rewards.push('+' + cash + ' CR')
    if (c.kind === 'medical') {
      ++g.player.trauma.doses
      rewards.push('Antidote')
    }
  }
  if (Object.keys(items).length) rewards.push(describe({ items }))
  equip(g.player, g.raid.bag)
  if (c.identity && rewards.length) {
    g.recoveredIdentity = true
    rewards.unshift('Ancien sac')
  }
  message(g, rewards.join(' · ') || 'Sac plein', rewards.length ? 'loot' : 'message')
}

function lock(g) {
  if (g.mode === 'rescue' && !canExtract(g)) return 'Secourez le contact au port'
  if (g.mode === 'endless' && !canExtract(g)) return 'Tenez jusqu’à la vague 4 au port'
  if (g.mode === 'royale') return 'Train fermé · Retour en surface'
  if (g.mode === 'signal' && !g.mission.transmitted) return 'Train fermé · Transmettez le signal'
  if (g.mode === 'horde' && g.player.infectedKills < g.quota)
    return 'Train fermé · ' + (g.quota - g.player.infectedKills) + ' infectés à éliminer'
  return 'Train fermé · Retour en surface'
}
function atGate(g) {
  return distance(terminal, g.player) <= 3.32
}
export function metroGoal(g) {
  if (g.phase !== 'metro') return ''
  const m = g.metro,
    p = g.player
  if (p.down) return (p.carryPose ? 'Transport en cours' : 'À terre') + ' · ' + Math.ceil(p.down) + ' s'
  if (g.extraction) {
    if (m.aboard) {
      if (m.brake) return runGoal(g)
      if (g.extraction.progress >= 1 && g.mates?.some((a) => a.disconnected))
        return 'Rame en attente · Liaison perdue'
      if (g.extraction.progress >= 1 && g.mates?.some((a) => a.down)) return 'Secourez les blessés de la rame'
      const location = !m.linked
        ? m.emergencyUsed
          ? 'Défendez la rame · Sas à l’arrière'
          : 'Défendez la rame · Frein à l’avant'
        : p.x < terminal.x + rearOffset / 2
          ? 'Voiture 02 · Fret'
          : 'Sas ouvert · Voiture 02'
      return location + ' · ' + Math.ceil(8 * (1 - g.extraction.progress)) + ' s'
    }
    if (
      g.mates &&
      [p, ...g.mates].some((a) => distance(a, terminal) > 3.32 || a.disconnected || (a.down && !a.carryPose))
    )
      return 'Regroupement sur le marquage bleu'
    const left = Math.ceil(g.extraction.opens - m.clock)
    return left > 0
      ? 'Tenez le quai · Rame dans ' + left + ' s'
      : 'Embarquement · ' + Math.ceil(8 * (1 - g.extraction.progress)) + ' s'
  }
  const onboard = pilotTarget(g)
  if (onboard && (p.x < -38 || g.pilot.played) && !g.pilot.choice) {
    if (g.pilot.played && m.power) return 'Vol 07 · Joliette-Basse · R diffuser ou S sceller'
    return 'Vol 07 · ' + onboard.code + ' ' + onboard.name + ' · ' + Math.ceil(distance(p, onboard)) + ' m'
  }
  if (p.z > 16.2) {
    if (!m.backup) return 'Joliette-Basse · Groupe de secours · ' + Math.ceil(distance(p, joliette)) + ' m'
    return 'Retour par le dépôt A ou B'
  }
  if (g.mode === 'royale') return lock(g)
  if (!m.power) return 'Réarmez le poste central · ' + Math.ceil(distance(p, breaker)) + ' m'
  if (!canExtract(g, terminal)) return lock(g)
  return 'Quai Saint-Roch · ' + Math.ceil(distance(p, terminal)) + ' m'
}

// La branche facultative se peuple à la première entrée dans l'une des
// galeries. Les réserves et les adversaires ne reviennent pas après remontée.
function branch(g) {
  const m = g.metro
  if (m.joliette || g.player.z < 16.22) return
  m.joliette = true
  for (const sign of [-1, 1]) {
    spawn(g, 'sleeper', { x: 18 * sign, z: 38.25 })
    spawn(g, sign > 0 ? 'armored' : 'runner', { x: 10 * sign, z: 32.25 })
    placeCrate(g, sign > 0 ? 'ammo' : 'medical', { x: 25.55 * sign, z: 38.55 })
  }
  spawn(g, 'brute', { x: 0.52, z: 32.7 })
  message(g, 'Joliette-Basse · Alimentation de secours au bout du souterrain', 'radio')
}
export function enterTrain(g) {
  const m = g.metro
  m.station = { actors: g.actors, crates: g.crates, horde: g.horde, wave: g.wave, noise: null, decoy: null }
  m.aboard = true
  m.boardedAt = m.clock
  restoreMetroSpace(m)
  g.actors = []
  g.horde = 0
  g.crates = []
  g.wave = 4
  g.navigate = navigator(g)
  g.decoy = g.noise = g.prompt = null
}
function aboard(g, input, transport) {
  const m = g.metro
  if (brakeAction(g, input)) return
  if (!m.linked && near(g, gangway, 2.1)) {
    if (!input.use) return prompt(g, 'Déverrouiller le sas · Fret voiture 02')
    m.linked = true
    m.linkedAt = m.clock
    restoreMetroSpace(m)
    g.navigate = navigator(g)
    const x = terminal.x + rearOffset
    const z = platform.rail
    spawn(g, 'runner', { x: x + 2.1, z })
    placeCrate(g, 'treasure', { x: x - 0.9, z: z - 0.72 })
    message(g, 'Sas ouvert · Menace dans la seconde voiture', 'door')
    return
  }
  if (!transport) search(g, input)
}
function boardAlone(g) {
  enterTrain(g)
  const x = terminal.x,
    z = platform.rail
  Object.assign(g.player, {
    x,
    y: 0,
    z,
    yaw: Math.PI / 2,
    pitch: 0,
    vy: 0,
    speed: 0,
    sprint: 0,
    aim: 0,
  })
  spawn(g, 'walker', { x: x - 5.76, z })
  message(g, 'À bord · Surveillez la porte arrière', 'door')
}

export function actions(g, input, transport = false) {
  const p = g.player,
    m = g.metro
  g.prompt = null
  if (m.aboard) return aboard(g, input, transport)
  branch(g)
  if (g.extraction) {
    if (g.squad) return
    if (!atGate(g) || !canExtract(g, terminal)) {
      g.extraction = null
      message(g, 'Quai quitté · Embarquement annulé')
    }
    return
  }
  if (!g.squad && pilotAction(g, input)) return
  const bag = !g.squad && g.crates.find((c) => c.identity && near(g, c, 1.55))
  if (bag) return input.use ? lootCache(g, bag) : prompt(g, 'Reprendre mon ancien sac')
  if (!g.squad)
    for (const s of metroStops) {
      if (near(g, s.lift)) {
        if (input.use) ascend(g, s)
        else prompt(g, 'Remonter · ' + s.name)
        return
      }
    }
  if (!transport && !m.backup && near(g, joliette)) {
    if (!input.use) return prompt(g, 'Groupe auxiliaire · Libérer le fret')
    m.backup = m.power = true
    g.wave = 2
    g.noise = { ...joliette, until: g.time + 5 }
    placeCrate(g, 'treasure', { x: -3.4, z: 39.1 })
    placeCrate(g, 'medical', { x: 3.4, z: 39.1 })
    message(g, 'Groupe démarré · Fret et soins disponibles · Quai alimenté', 'call')
    return
  }
  if (!transport && !m.power && near(g, breaker)) {
    if (input.use) {
      m.power = true
      g.wave = 2
      g.noise = { ...breaker, until: g.time + 6 }
      message(g, 'Pompes actives · Quai Saint-Roch alimenté', 'call')
    } else prompt(g, 'Réarmer les pompes et le quai')
    return
  }
  if (atGate(g)) {
    if (!m.power || !canExtract(g, terminal)) {
      const closed = !canExtract(g, terminal) ? lock(g) : 'Hors tension · Poste central'
      if (input.use) message(g, closed)
      else prompt(g, closed)
      return
    }
    const wait = service(m.clock).wait
    if (input.use) {
      g.extraction = { exit: terminal, progress: 0, opens: m.clock + wait }
      g.wave = 3
      g.noise = { ...terminal, until: g.time + wait + 8 }
      message(g, 'Restez dans le marquage bleu', 'call')
    } else prompt(g, wait > 0 ? 'Réserver le train · ' + Math.ceil(wait) + ' s' : 'Embarquer · Tenir 8 s')
    return
  }
  if (!transport) search(g, input)
}

function search(g, input) {
  let nearest,
    range = 2.6
  for (const c of g.crates) {
    if (!near(g, c, range)) continue
    nearest = c
    range = distance(g.player, c)
  }
  if (nearest) {
    if (input.use) lootCache(g, nearest)
    else if (nearest.identity) prompt(g, 'Reprendre mon ancien sac')
    else
      prompt(
        g,
        { supply: 'Provisions', medical: 'Soins et antidote', ammo: 'Munitions', treasure: 'Coffre de fret' }[
          nearest.kind
        ],
      )
  }
}

export function electricity(g) {
  const m = g.metro,
    p = g.player
  const cooldown = g.squad ? p : m
  if (m.power || p.y > 0.09 || m.clock < cooldown.shockUntil) return
  for (const [i, pool] of leaks.entries()) {
    if (!current(m, i) || Math.abs(pool.x - p.x) > pool.w / 2 || Math.abs(pool.z - p.z) > pool.d / 2) continue
    cooldown.shockUntil = m.clock + 0.64
    wound(g, { ...pool, kind: 'current' }, p, 7)
    g.events.push({ type: 'message', text: 'Eau sous tension · Prenez la galerie', slot: p.slot })
  }
}

export function metroFight(g, input, dt) {
  if (!input.melee) return combat(g, input, dt)
  const actors = g.actors
  g.actors = actors.filter((a) => clear(g.player, a, 1, 1, 0, g))
  combat(g, input, dt)
  g.actors = actors
}

export function stepMetro(g, input, dt) {
  if (g.squad) return false
  if (g.phase !== 'metro') {
    if (!input.use) return false
    const station = surfaceStop(g)
    if (!station || g.siege?.remaining > 0) return false
    descend(g, station)
    return true
  }
  const p = g.player,
    m = g.metro
  g.time += dt
  g.phaseTime += dt
  m.clock += dt
  advanceTrauma(g, p, dt)
  if (p.infection) infect(g, { seconds: dt })
  if (!p.hp) {
    finish(g, 'dead')
    return true
  }
  if (input.antidote) antidote(g, p)
  if (input.heal) treatPlayer(g)
  if (input.ration) ration(g)
  movement(g, m.aboard && input.jump ? { ...input, jump: false } : input, dt)
  if (g.decoy && g.time >= g.decoy.until) g.decoy = null
  if (input.decoy) distraction(g)
  if (input.build) message(g, 'Construction en surface uniquement')
  electricity(g)
  if (!p.hp) {
    finish(g, 'dead')
    return true
  }
  pilotRadio(g)
  actions(g, input)
  if (g.phase !== 'metro') return true
  metroFight(g, input, dt)
  updateActors(g, dt)
  if (!p.hp) finish(g, 'dead')
  else if (g.extraction) {
    if (brakeStep(g, dt, restoreMetroSpace, ascend)) {
      if (!p.hp) finish(g, 'dead')
      return true
    }
    const amount = (m.clock - g.extraction.opens) / 8
    g.extraction.progress = Math.min(1, Math.max(0, amount))
    if (!m.aboard && amount >= 0 && service(m.clock).doors >= 0.95) boardAlone(g)
    if (amount >= 1 - 1e-8) finish(g, 'extracted')
  }
  return true
}
