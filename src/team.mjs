// Simulation d'une sortie coopérative. Seul le serveur avance cette horloge.
import {
  createGame,
  movement,
  combat,
  interact,
  deploy,
  distraction,
  PLANE_TIME,
  EXTRACTION_TIME,
  EXTRACTION_RADIUS,
} from './simulation.mjs'
import { updateActors, spawnPack } from './sim-actors.mjs'
import { infect, treatPlayer, ration } from './sim-supplies.mjs'
import { missionStep } from './mission.mjs'
import { advanceTrauma, antidote, bandage } from './medical.mjs'
import { fieldHooks } from './vehicles.mjs'
import { initRider, reconcileSeats, vehicleFor } from './vehicle-seats.mjs'
import { clear, distance, clamp } from './sim-space.mjs'

const dt = 1 / 60
const axes = (n) => (Number.isFinite(n) ? clamp(n, -1, 1) : 0)
const taps = ['use', 'melee', 'reload', 'heal', 'jump', 'ration', 'decoy', 'antidote']
export function readCommand(input, prev = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) input = {}
  const clean = {
    forward: axes(input.forward),
    right: axes(input.right),
    fire: input.fire === true,
    aim: input.aim === true,
    sprint: input.sprint === true,
  }
  if (Number.isFinite(input.yaw)) clean.yaw = input.yaw % (2 * Math.PI)
  if (Number.isFinite(input.pitch)) clean.pitch = clamp(input.pitch, -1.47, 1.47)
  for (const key of taps) clean[key] = prev?.[key] === true || input[key] === true
  return clean
}
export function createTeam(weapons, seed = Date.now()) {
  // Le paquetage du réseau est fourni à tous. Aucun inventaire client n'entre sur le serveur.
  const g = createGame({ mode: 'coop', weapon: weapons[0], seed, hooks: fieldHooks() })
  g.rescues = 0
  g.squad = weapons.map((gun, i) => {
    const { player, raid } = i === 0 ? g : createGame({ mode: 'coop', weapon: gun, seed })
    initRider(player)
    return Object.assign(player, {
      driven: 0,
      visited: [],
      disconnected: false,
      raid,
      slot: i,
      gun,
      x: (i - (weapons.length - 1) / 2) * 1.12,
      down: 0,
      reviving: 0,
    })
  })
  g.player = g.squad[0]
  return g
}
function select(g, p) {
  g.player = p
  g.raid = p.raid
  g.weapon = p.gun
  g.vehicle = vehicleFor(g, p)
}
const alive = (p) => p && !p.left && p.hp > 0
// Un corps en attente de reconnexion reste exposé mais ne fixe pas le
// point d'atterrissage ni les renforts loin des équipiers connectés.
const chooseLeader = (team) => team.find((p) => alive(p) && !p.disconnected) ?? team.find(alive)

function look(g, p, input) {
  if (Number.isFinite(input.yaw)) p.yaw = input.yaw
  // Le premier instantané du parachute ou du sol impose la nouvelle
  // inclinaison. Les entrées encore en vol appartiennent à la phase d'avant.
  if ((g.phase === 'plane' || g.phaseTime > 4 * dt) && Number.isFinite(input.pitch)) p.pitch = input.pitch
}

function revive(g, p, input) {
  const friend = g.squad.find(
    (q) =>
      q !== p &&
      !q.left &&
      q.hp === 0 &&
      q.down > 0 &&
      Math.abs(q.y - p.y) < 1.2 &&
      distance(q, p) < 2.5 &&
      clear(p, q, p.y + 1.2, q.y + 0.6, 0, g),
  )
  if (p.rescue !== friend?.slot) p.reviving = 0
  p.rescue = friend?.slot
  if (!friend) return false
  // Être à côté d’un blessé ne doit pas empêcher de repousser la horde.
  g.prompt = { action: 'use', text: 'Relever J' + (friend.slot + 1) }
  if (!input.use && !p.reviving) return false
  if (input.use && p.reviving) {
    p.reviving = 0
    return true
  }
  p.reviving += dt
  if (p.reviving >= 2 - 1e-8) {
    bandage(friend)
    Object.assign(friend, { hp: 55, infection: 0, down: 0 })
    p.reviving = 0
    ++g.rescues
    g.prompt = null
    g.events.push({ type: 'heal', text: 'Équipier relevé' })
  } else g.prompt = { action: 'use', text: 'Réanimation · ' + Math.ceil(2 - p.reviving) + ' s' }
  return true
}
function launch(g) {
  // Le membre qui atteint la rampe dirige le largage même si J1 a quitté.
  deploy(g)
  for (const p of g.squad) {
    if (p.left) continue
    Object.assign(p, {
      x: (p.slot - (g.squad.length - 1) / 2) * 1.3,
      y: 60,
      z: 0,
      pitch: -0.67,
      flared: false,
      speed: 0,
      vy: 0,
      reload: 0,
      melee: 0,
      aim: 0,
      sprint: 0,
      recoil: 0,
      cooldown: 0,
      reviving: 0,
      prompt: null,
    })
  }
}
function descend(g, inputs, team) {
  // L'atterrissage crée les caisses et les ennemis exactement une fois.
  const leader = team[0]
  for (const p of team) {
    select(g, p)
    const input = inputs[p.slot]
    look(g, p, input)
    g.flared = p.flared
    movement(g, input, dt)
    p.flared = g.flared
    if (g.phase === 'ground') break
  }
  for (const p of g.squad) {
    if (p.left) continue
    // Un blessé de la soute est évacué avec le premier parachutiste valide.
    if (!p.hp) Object.assign(p, { x: leader.x, y: leader.y, z: leader.z })
    if (g.phase === 'ground') Object.assign(p, { y: 0, pitch: 0, stamina: 100 })
  }
  select(g, leader)
}
function rescue(g) {
  const active = g.squad.filter((p) => !p.left)
  if (!g.extraction) return
  const nearby = active.filter((p) => distance(p, g.extraction.exit) <= EXTRACTION_RADIUS)
  if (!nearby.length) {
    g.extraction = null
    g.events.push({ type: 'message', text: 'Extraction annulée · Zone quittée' })
  } else if (active.every((p) => p.hp > 0 && p.vehicleId == null) && nearby.length === active.length) {
    g.extraction.progress += dt / EXTRACTION_TIME
    if (g.extraction.progress >= 1 - 1e-8) g.outcome = 'extracted'
  } else g.extraction.progress = 0
}
function markDown(g) {
  for (const p of g.squad) {
    if (p.hp || p.left || p.down) continue
    if (p.parkour?.busy) {
      const landing = p.parkour.kind === 'drop' ? p.parkour.end : p.parkour.begin
      Object.assign(p, landing)
      p.parkour = null
    }
    Object.assign(p, {
      down: 25,
      reviving: 0,
      prompt: null,
      sprint: 0,
      speed: 0,
      recoil: 0,
      melee: 0,
      reload: 0,
      aim: 0,
      y: p.parkour?.top ?? 0,
      vy: 0,
    })
    g.events.push({ type: 'message', text: 'J' + (p.slot + 1) + ' à terre · 25 s pour le relever' })
  }
}

function radio(g, leader) {
  const sender = g.squad[g.transmitter]
  if (g.mission.transmitting && (!alive(sender) || sender.disconnected)) {
    g.mission.transmitting = false
    g.mission.progress = 0
    g.events.push({ type: 'message', text: 'Liaison perdue · Relancez le relais' })
  }
  select(g, g.mission.transmitting ? sender : leader)
  missionStep(g, dt)
}

export function teamStep(g, commands = []) {
  if (g.outcome) return
  g.time += dt
  g.phaseTime += dt
  const team = g.squad.filter(alive)
  if (!team.length || g.time >= 1200) {
    g.outcome = 'dead'
    return
  }
  const inputs = g.squad.map((p) => readCommand(p.disconnected ? null : commands?.[p.slot]))
  if (g.phase === 'drop') {
    // movement() initialise la ville dès que le premier atteint le sol.
    team.sort((a, b) => Number(!!a.disconnected) - Number(!!b.disconnected))
    return descend(g, inputs, team)
  }
  if (g.decoy && g.time >= g.decoy.until) g.decoy = null
  if (g.phase === 'ground') {
    radio(g, team[0])
    reconcileSeats(g)
    // Le tireur reçoit l'origine du tir après le déplacement du châssis,
    // indépendamment de l'ordre des connexions.
    team.sort((a, b) => Number(b.role === 'driver') - Number(a.role === 'driver'))
  }
  // Faire jouer les survivants du début de la frame avant les délais de
  // secours. Une explosion peut toucher un autre joueur pendant cette boucle.
  for (const p of team) {
    if (!p.hp) continue
    const input = inputs[p.slot]
    select(g, p)
    look(g, p, input)
    if (g.phase === 'ground') advanceTrauma(g, p, dt)
    if (p.infection) infect(g, { seconds: dt })
    if (!p.hp) continue
    const personal = g.events.length
    if (input.antidote) antidote(g, p)
    if (input.heal) treatPlayer(g)
    if (input.ration) ration(g)
    for (let i = personal; i < g.events.length; i++) g.events[i].slot = p.slot
    g.prompt = null
    const begin = g.events.length
    const riding = g.phase === 'ground' && g.hooks.control(g, input, dt)
    if (riding) {
      if (p.role === 'gunner' && !input.use && !input.jump) {
        // La caméra et les tirs partent de la trappe. Les dégâts reçus
        // pour le véhicule restent calculés au niveau de la chaussée.
        p.y = g.vehicle.gunHeight - 1.6
        combat(g, { ...input, melee: false }, dt)
        p.y = 0
      }
    } else {
      if (input.decoy && g.phase === 'ground') distraction(g)
      movement(g, input, dt)
      if (g.phase === 'plane' && ((input.jump && p.z <= -4) || g.phaseTime >= PLANE_TIME)) return launch(g)
      if (!p.parkour?.busy && !revive(g, p, input)) {
        if (!g.prompt) {
          const linking = g.mission.transmitting
          interact(g, input)
          if (!linking && g.mission.transmitting) g.transmitter = p.slot
        }
        if (!g.vehicle) combat(g, input, dt)
      }
    }
    p.prompt = g.prompt
    for (let i = begin; i < g.events.length; i++) {
      const ev = g.events[i]
      if (['shot', 'hit', 'kill', 'loot', 'empty', 'reload'].includes(ev.type)) ev.slot = p.slot
    }
  }
  for (const p of g.squad) {
    if (p.left || p.hp || !p.down) continue
    p.down -= dt
    if (p.down <= 1e-8) {
      p.down = 0
      g.outcome = 'dead'
      return
    }
  }
  const leader = chooseLeader(g.squad)
  if (!leader) {
    g.outcome = 'dead'
    return
  }
  select(g, leader)
  if (g.phase === 'ground') g.hooks.simulate(g, null, dt)
  updateActors(g, dt)
  if (g.phase === 'ground') reconcileSeats(g)
  markDown(g)
  const survivor = chooseLeader(g.squad)
  if (!survivor) {
    g.outcome = 'dead'
    return
  }
  select(g, survivor)
  if (g.phase !== 'ground') return
  rescue(g)
  if (!g.outcome && g.phaseTime >= g.nextPack) {
    g.wave++
    g.nextPack += Math.max(7, 15 - g.wave)
    spawnPack(g, Math.min(14, 3 + g.wave + g.squad.filter((p) => !p.left).length), survivor, 19)
  }
}

// État de rendu uniquement. Ne pas sérialiser le graphe de navigation ou les cibles IA.
const actorKeys =
  'id kind hp x y z yaw speed attack dead hit plates dash climb sleep scream height radius limp impact'.split(
    ' ',
  )
const actorState = (a) => Object.fromEntries(actorKeys.map((k) => [k, a[k]]))
export function snapshot(g, slot) {
  const p = g.squad[slot]
  const {
    phase,
    time,
    phaseTime,
    weather,
    mission,
    extraction,
    wave,
    decoy,
    outcome,
    destructibles,
    coverVersion,
  } = g
  const mates = g.squad
    .filter((a) => a !== p && !a.left)
    .map((a) => ({
      ...actorState(a),
      id: -1 - a.slot,
      slot: a.slot,
      vehicleId: a.vehicleId,
      role: a.role,
      seat: a.seat,
      ridingBike: a.ridingBike,
      parkour: a.parkour ?? null,
      trauma: a.trauma,
      disconnected: a.disconnected,
      kind: 'player',
      pitch: a.pitch,
      down: a.down,
      attack: a.recoil,
      melee: a.melee,
      reload: a.reload,
      dead: a.down ? 0.92 : 0,
    }))
  return {
    phase,
    time,
    phaseTime,
    weather,
    mission,
    extraction,
    wave,
    decoy,
    outcome,
    destructibles,
    coverVersion,
    mates,
    rescues: g.rescues,
    vehicles: g.vehicles,
    parkingVersion: g.parkingVersion,
    driven: p.driven,
    visited: p.visited,
    rain: g.rain ?? 0,
    flood: g.flood ?? 0,
    fires: g.fires ?? [],
    actors: g.actors.map(actorState),
    crates: g.crates.map(({ id, kind, x, z }) => ({ id, kind, x, z })),
    player: {
      ...p,
      y: p.role === 'gunner' ? vehicleFor(g, p).gunHeight - 1.6 : p.y,
      parkour: p.parkour ?? null,
    },
    prompt: p.prompt,
    weapon: p.gun,
    raid: p.raid,
    mode: 'coop',
    rivals: 0,
    events: g.events.filter((e) => e.slot == null || e.slot === slot),
  }
}
