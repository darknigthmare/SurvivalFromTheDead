import { looseWire } from './loose.mjs'
import { flyMonaco, monacoLanded, monacoUse, teamMonacoStep, monacoFrame } from './monaco-team.mjs'
import { readBeacon, rendezvous } from './earth-beacon.mjs'
import { stepCrossing, readyToLaunch, pierAction } from './crossing.mjs'
import { shipOrders } from './crossing-team.mjs'
import { shoreline } from './crossing-shore.mjs'
import { flyTokyoTeam, lineLanded, lineUse, embark, teamTokyoStep, tokyoFrame } from './tokyo-team.mjs'
import { cockpitClock } from './cockpit.mjs'
import { wakeCabin } from './cabin-wake.mjs'
import { startAssists, advanceAssists } from './team-aid.mjs'
import { cargoPlace } from './cargo-layout.mjs'
import { flyParis, parisUse, teamParisStep, parisView } from './paris.mjs'
import { prepareJump, rollFilm } from './halo.mjs'
import { cargoState, formationStep, splitFormation } from './team-launch.mjs'
import { flyTeamAlps, teamLanded } from './alps-team.mjs'
import { flyManhattan, manhattanUse, teamManhattanStep, manhattanLanded, nyFrame } from './manhattan.mjs'
import { atCustoms, operationName } from './operations.mjs'
import { inspect as inspectBunker } from './bunker.mjs'
import { descendTogether, teamBunkerStep } from './bunker-team.mjs'
import { setStructures, structureStep } from './bunker-structure.mjs'
import { altitudeStep, alpineUse, teamAlpsStep, alpineView } from './alps-team.mjs'
import { grade } from './alps-layout.mjs'
import { roadPulse, pursuitView } from './pursuit.mjs'
import { startVersus, versusStep, duelView } from './versus.mjs'
import { nextWave, paced, staged, stepTension, tensionView } from './tension.mjs'
import { stepRounds } from './round-flight.mjs'
import { boarding, flightClock, cabinUse, recordFlight } from './flight.mjs'
import { advanceFront, callFront, frontSnapshot } from './sim-front.mjs'
import { portAction, stepRoutes } from './evac-routes.mjs'
import { collapseStep } from './heights-fracture.mjs'
import { heightsActions, heightsExit, heightsDecoy, heightsTraffic } from './heights.mjs'
import { patrol } from './heights-patrol.mjs'
import { roadGate, roadControl } from './heights-transit.mjs'
import { followStairs, selectHeight, heightsSnapshot } from './heights-space.mjs'
// Simulation d'une sortie coopérative. Seul le serveur avance cette horloge.
import {
  createGame,
  pickup,
  movement,
  combat,
  traceShot,
  interact,
  deploy,
  land,
  distraction,
  PLANE_TIME,
  EXTRACTION_TIME,
  EXTRACTION_RADIUS,
} from './simulation.mjs'
import { prepareStep, loungeState } from './team-refuge.mjs'
import { updateActors, spawnPack } from './sim-actors.mjs'
import { infect, treatPlayer, ration } from './sim-supplies.mjs'
import { missionStep } from './mission.mjs'
import { advanceTrauma, antidote } from './medical.mjs'
import { buildCover, doorAction } from './sim-cover.mjs'
import { exits, bunker } from './world-layout.mjs'
import { electricity, metroFight } from './metro.mjs'
import { teamTrain, lift, metroSnapshot, subwayUse } from './metro-team.mjs'
import {
  clearCarry,
  handleCarries,
  admitPatient,
  moveCarriers,
  readyForTransit,
  checkCarriers,
  revive,
} from './team-carry.mjs'
import { filterAction, syncCarry } from './field-actions.mjs'
import { previewCase, readSelection, salvage } from './salvage.mjs'
import { streetTick } from './street-damage.mjs'
import { stepThrows } from './throwables.mjs'
import { fieldHooks } from './vehicles.mjs'
import { initRider, reconcileSeats, vehicleFor } from './vehicle-seats.mjs'
import { distance, clamp, street, navigator } from './sim-space.mjs'
import { equippedMods } from './armory.mjs'

const dt = 1 / 60
const axes = (n) => (Number.isFinite(n) ? clamp(n, -1, 1) : 0)
const taps = [
  'use',
  'melee',
  'reload',
  'heal',
  'aid',
  'jump',
  'ration',
  'decoy',
  'antidote',
  'tablet',
  'carry',
  'build',
  'grenade',
  'swap',
  'flare',
]
export function readCommand(input, prev = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) input = {}
  const clean = {
    forward: axes(input.forward),
    right: axes(input.right),
    lean: axes(input.lean),
    fire: input.fire === true,
    aim: input.aim === true,
    sprint: input.sprint === true,
    crouch: input.crouch === true,
  }
  if (Number.isFinite(input.yaw)) clean.yaw = input.yaw % (2 * Math.PI)
  if (Number.isFinite(input.pitch)) clean.pitch = clamp(input.pitch, -1.47, 1.47)
  for (const key of taps) clean[key] = prev?.[key] === true || input[key] === true
  const beacon = readBeacon(prev?.beacon) ?? readBeacon(input.beacon)
  if (beacon) clean.beacon = beacon
  const order = readSelection(prev?.salvage) ?? readSelection(input.salvage)
  if (order) clean.salvage = order
  return clean
}
export function createTeam(
  weapons,
  seed = Date.now(),
  flight = 'cargo',
  assault = false,
  operation = 'port',
) {
  // Le paquetage du réseau est fourni à tous. Aucun inventaire client n'entre sur le serveur.
  const g = createGame({ mode: 'coop', weapon: weapons[0], seed, hooks: fieldHooks() })
  g.assault = !!assault
  g.operation = assault || weapons.length > 4 ? 'port' : operationName(operation)
  if (g.operation === 'nyc' || g.operation === 'monaco') g.sector = g.operation
  if (g.operation === 'monaco') g.earthNight = true
  if (atCustoms(g)) {
    g.weather.rain = 1
    setStructures(g, true)
  }
  g.rescues = 0
  g.squad = weapons.map((gun, i) => {
    const { player, raid } = i === 0 ? g : createGame({ mode: 'coop', weapon: gun, seed })
    initRider(player)
    clearCarry(player)
    return Object.assign(player, {
      driven: 0,
      visited: [],
      disconnected: false,
      raid,
      slot: i,
      gun,
      ...(assault ? { side: 1 + (i % 2) } : {}),
      ...cargoPlace(i, weapons.length),
      down: 0,
      reviving: 0,
    })
  })
  g.player = g.squad[0]
  if (['aid', 'civil'].includes(flight)) {
    g.actors = []
    g.horde = 0
    g.crates = []
    boarding(g, flight)
    for (const p of g.squad)
      Object.assign(p, { x: ((p.slot % 2) - 0.5) * 0.81, z: 9.89 - Math.floor(p.slot / 2) * 0.74 })
  }
  return g
}
export function dispatchFerry(g) {
  splitFormation(g, createTeam)
}
function select(g, p) {
  g.player = p
  g.raid = p.raid
  g.weapon = p.gun
  g.vehicle = vehicleFor(g, p)
  selectHeight(g, p)
}
const alive = (p) => p && !p.left && p.hp > 0
// Un corps en attente de reconnexion reste exposé mais ne fixe pas le
// point d'atterrissage ni les renforts loin des équipiers connectés.
const chooseLeader = (team) => team.find((p) => alive(p) && !p.disconnected) ?? team.find(alive)

function look(g, p, input) {
  // Le premier paquet reçu à bord peut encore contenir l'angle de visée du quai.
  if (g.time - g.crossedAt <= 9 * dt) return
  if (g.metro?.aboard && g.metro.clock - g.metro.boardedAt <= 4 * dt) return
  if (Number.isFinite(input.yaw)) p.yaw = input.yaw
  // Le premier instantané du parachute ou du sol impose la nouvelle
  // inclinaison. Les entrées encore en vol appartiennent à la phase d'avant.
  if ((g.phase === 'plane' || g.phaseTime > 4 * dt) && Number.isFinite(input.pitch)) p.pitch = input.pitch
}

function onFoot(g, p, input, previousYaw) {
  const phase = g.phase,
    carried = !!p.carryPose
  if (carried) moveCarriers(g, p, input, dt, previousYaw)
  else {
    if (phase === 'heights') heightsDecoy(g, input)
    else if (input.decoy && phase !== 'plane') distraction(g)
    if (g.metro?.aboard) input.jump = false
    movement(g, input, dt)
    if (
      phase === 'plane' &&
      (g.flight ? cabinUse(g, input, dt) : (input.jump && p.z <= -4) || g.phaseTime >= PLANE_TIME)
    ) {
      launch(g)
      return
    }
    if (input.build && phase === 'ground' && !p.parkour?.busy) buildCover(g)
  }
  if (p.parkour?.busy) {
    p.reviving = 0
    return
  }
  if (phase === 'heights' && p.carryPose !== 'rear') followStairs(g, carried ? {} : input, dt)
  if (phase === 'metro') electricity(g)
  if (phase === 'alps') altitudeStep(g, carried ? {} : input, dt)
  if (p.hp && phase === 'ground' && carried && p.carrySlot < 0 && pierAction(g, input)) return
  if (!p.hp || p.carryPose === 'rear') return
  if (!carried && revive(g, p, input, dt)) return
  if (!g.prompt || carried) {
    if (phase === 'bunker') inspectBunker(g, input, carried)
    else if (phase === 'tokyo') lineUse(g, input, dt, pickup, carried)
    else if (phase === 'earth' && g.operation === 'monaco') monacoUse(g, input, pickup, carried)
    else if (phase === 'earth') manhattanUse(g, input, pickup, carried)
    else if (phase === 'paris') parisUse(g, input, pickup, carried)
    else if (phase === 'alps') alpineUse(g, input, carried)
    else if (phase === 'metro') subwayUse(g, input, carried)
    else if (phase === 'heights') heightsActions(g, input, carried)
    else if (!roadGate(g, input) && !lift(g, input)) {
      const linking = g.mission.transmitting
      if (!carried) interact(g, input)
      else if (phase === 'ground' && doorAction(g, input)) return
      else if (portAction(g, input)) return
      else if (
        phase === 'ground' &&
        !g.extraction &&
        (exits.some((e) => distance(p, e) <= EXTRACTION_RADIUS) ||
          (g.mission.transmitted && distance(p, bunker) < 2.6))
      ) {
        // Pouvoir appeler le secours en duo, sans abandonner le blessé.
        interact(g, input)
      }
      if (!linking && g.mission.transmitting) g.transmitter = p.slot
    }
  }
  if (!carried && !g.vehicle && phase === g.phase) {
    if (phase === 'metro') metroFight(g, input, dt)
    else combat(g, input, dt)
  }
}
function launch(g) {
  // Le membre qui atteint la rampe dirige le largage même si J1 a quitté.
  const cabin = !!g.flight
  deploy(g)
  for (const p of g.squad) {
    if (p.left) continue
    Object.assign(p, {
      x: (p.slot - (g.squad.length - 1) / 2) * 1.3,
      ...(cabin ? { yaw: 0, cabinTask: null, handle: 0 } : {}),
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
      crouch: 0,
      recoil: 0,
      cooldown: 0,
      reviving: 0,
      prompt: null,
    })
  }
  if (g.operation === 'tokyo') flyTokyoTeam(g)
  if (g.operation === 'nyc') flyManhattan(g)
  if (g.operation === 'monaco') flyMonaco(g)
  if (g.operation === 'paris') flyParis(g)
  if (g.operation === 'alps') flyTeamAlps(g)
  for (const p of g.squad) if (!p.left) prepareJump(g, p, p.x)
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
    if (g.phase !== 'drop') break
  }
  if (g.phase === 'drop' && g.halo && team.every((p) => p.descent.landed)) {
    select(g, leader)
    land(g)
  }
  for (const p of g.squad) {
    if (p.left) continue
    // Un blessé de la soute est évacué avec le premier parachutiste valide.
    if (!p.hp)
      Object.assign(p, {
        x: leader.x,
        y: leader.y,
        z: leader.z,
        descent: leader.descent,
        parkour: leader.parkour?.terrace ? { ...leader.parkour } : null,
      })
    if (g.phase === 'ground')
      Object.assign(p, {
        y: p.parkour?.top ?? 0,
        pitch: g.halo && p.descent.ground != null ? p.pitch : 0,
        stamina: 100,
      })
  }
  if (g.phase === 'paris') {
    for (const p of g.squad) Object.assign(p, { ...street(p.x, p.z, g), y: 0, vy: 0, pitch: 0, stamina: 100 })
    g.navigate = navigator(g)
  }
  if (g.phase === 'tokyo') lineLanded(g)
  if (g.phase === 'earth' && g.operation === 'monaco') monacoLanded(g)
  else if (g.phase === 'earth') manhattanLanded(g)
  if (g.phase === 'alps') teamLanded(g)
  select(g, leader)
  if (g.assault && g.phase === 'ground') startVersus(g)
}
function rescue(g) {
  const active = g.squad.filter((p) => !p.left)
  if (!g.extraction) return
  const nearby = active.filter((p) => distance(p, g.extraction.exit) <= EXTRACTION_RADIUS)
  if (!nearby.length) {
    g.extraction = null
    g.events.push({ type: 'message', text: 'Extraction annulée · Zone quittée' })
  } else if (active.every(readyForTransit) && nearby.length === active.length) {
    g.extraction.progress += dt / EXTRACTION_TIME
    if (g.extraction.progress >= 1 - 1e-8) {
      if (atCustoms(g) && g.extraction.exit.kind === 'bunker') return descendTogether(g)
      // Un blessé sorti sur l’épaule ou la civière compte comme un
      // sauvetage pour le contrat de l’équipe, une fois par personne.
      g.rescues += active.filter((p) => p.carriedBy != null).length
      g.outcome = 'extracted'
    }
  } else g.extraction.progress = 0
}
function markDown(g) {
  for (const p of g.squad) {
    if (p.haul && (!p.hp || p.left || p.disconnected)) syncCarry(g, p)
    if (!p.hp) p.fabricating = null
    if (p.hp || p.left || p.down) continue
    if (p.parkour?.busy) {
      const landing = p.parkour.kind === 'drop' ? p.parkour.end : p.parkour.begin
      Object.assign(p, landing)
      p.parkour = null
    }
    Object.assign(p, {
      down: 25,
      treatment: null,
      sling: null,
      reviving: 0,
      prompt: null,
      sprint: 0,
      crouch: 0,
      speed: 0,
      recoil: 0,
      melee: 0,
      toss: 0,
      reload: 0,
      aim: 0,
      y:
        g.phase === 'alps'
          ? grade(p.z)
          : g.phase === 'heights'
            ? p.y - (p.jumpHeight ?? 0)
            : (p.parkour?.top ?? 0),
      jumpHeight: 0,
      vy: 0,
    })
    if (p.role !== 'patient')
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

function voyage(g, inputs) {
  for (const p of g.squad) {
    if (p.left) continue
    select(g, p)
    const input = inputs[p.slot]
    if (p.hp) {
      advanceTrauma(g, p, dt)
      if (p.infection) infect(g, { seconds: dt })
    }
    if (p.hp) {
      const first = g.events.length
      if (input.antidote) antidote(g, p)
      treatPlayer(g, input, dt)
      if (input.ration) ration(g)
      for (let i = first; i < g.events.length; ++i) g.events[i].slot = p.slot
    } else if (p.down && (p.down -= dt) <= 0) {
      g.outcome = 'dead'
      return
    }
  }
  markDown(g)
  const leader = chooseLeader(g.squad)
  if (!leader) {
    g.outcome = 'dead'
    return
  }
  select(g, leader)
  missionStep(g, dt)
  stepCrossing(g, shipOrders(g, inputs), dt)
  if (g.crossing) shoreline(g, dt)
  markDown(g)
  if (!chooseLeader(g.squad)) g.outcome = 'dead'
}

export function teamStep(g, commands = []) {
  if (g.outcome) return
  if (g.wings) return formationStep(g, commands, teamStep, readCommand, select)
  if (
    g.intro &&
    rollFilm(
      g,
      g.squad.map((p) => (alive(p) && !p.disconnected ? commands[p.slot] : null)),
      dt,
    )
  )
    return
  g.time += dt
  g.phaseTime += dt
  streetTick(g,dt)
  const team = g.squad.filter(alive)
  roadPulse(g)
  stepRounds(g, traceShot, dt, select)
  stepThrows(g, dt, select)
  if (g.duel)
    return versusStep(
      g,
      g.squad.map((p) => readCommand(p.disconnected ? null : commands?.[p.slot])),
      select,
    )
  if (!team.length || g.time >= 1200) {
    g.outcome = 'dead'
    return
  }
  const inputs = g.squad.map((p) => readCommand(p.disconnected ? null : commands?.[p.slot]))
  if (g.crossing) return voyage(g, inputs)
  if (g.muster && g.phase !== 'ground') g.muster = null
  if (g.phase === 'refuge') return prepareStep(g, inputs, dt)
  if (g.tokyo?.journey?.stage === 'boarding') return embark(g, inputs, dt)
  if (g.phase === 'plane' && !g.flight) cockpitClock(g, dt)
  if (g.phase === 'plane' && g.flight) {
    select(g, team[0])
    if (flightClock(g, dt)) return launch(g)
  }
  if (g.phase === 'drop') {
    // En HALO, le dernier contact au sol lance la mission.
    team.sort((a, b) => Number(!!a.disconnected) - Number(!!b.disconnected))
    return descend(g, inputs, team)
  }
  if (g.decoy && g.time >= g.decoy.until) g.decoy = null
  if (g.phase === 'ground' || g.phase === 'heights') {
    if (g.phase === 'ground') radio(g, team[0])
    else selectHeight(g, {})
    reconcileSeats(g)
    // Le tireur reçoit l'origine du tir après le déplacement du châssis,
    // indépendamment de l'ordre des connexions.
    team.sort((a, b) => Number(b.role === 'driver') - Number(a.role === 'driver'))
  }
  if (g.phase === 'metro') g.metro.clock += dt
  if (['metro', 'ground', 'heights', 'bunker', 'alps', 'paris', 'earth', 'tokyo'].includes(g.phase))
    handleCarries(g, inputs)
  if (g.phase !== 'plane') startAssists(g, inputs)
  // Faire jouer les survivants du début de la frame avant les délais de
  // secours. Une explosion peut toucher un autre joueur pendant cette boucle.
  for (const p of team) {
    if (!p.hp) continue
    let input = inputs[p.slot]
    select(g, p)
    const previousYaw = p.yaw
    look(g, p, input)
    if (['metro', 'ground', 'heights', 'bunker', 'alps', 'paris', 'earth', 'tokyo'].includes(g.phase))
      advanceTrauma(g, p, dt)
    if (p.infection) infect(g, { seconds: dt })
    if (!p.hp) continue
    if (input.beacon) rendezvous(g, p, input.beacon)
    if (input.salvage) {
      salvage(g, input.salvage)
      input = {}
    }
    input = filterAction(g, input)
    const personal = g.events.length
    if (input.antidote) antidote(g, p)
    treatPlayer(g, input, dt)
    if (input.ration) ration(g)
    for (let i = personal; i < g.events.length; i++) g.events[i].slot = p.slot
    g.prompt = null
    const begin = g.events.length
    const before = g.phase
    const riding = (g.phase === 'ground' || g.phase === 'heights') && roadControl(g, input, dt)
    if (g.phase !== before) return
    if (riding) {
      if (p.role === 'gunner' && !input.use && !input.jump) {
        // La caméra et les tirs partent de la trappe. Les dégâts reçus
        // pour le véhicule restent calculés au niveau de la chaussée.
        p.y = g.vehicle.gunHeight - 1.6
        combat(g, { ...input, melee: false }, dt)
        p.y = 0
      }
    } else {
      const phase = g.phase
      onFoot(g, p, input, previousYaw)
      if (g.phase !== phase) return
    }
    p.prompt = g.prompt
    for (let i = begin; i < g.events.length; i++) {
      const ev = g.events[i]
      if (['shot', 'hit', 'kill', 'loot', 'empty', 'reload'].includes(ev.type)) ev.slot ??= p.slot
    }
  }
  for (const p of g.squad) {
    if (p.left || p.hp || !p.down || p.role === 'patient') continue
    p.down -= dt * (p.carryPose === 'stretcher' ? 0.2 : p.carryPose === 'shouldered' ? 0.5 : 1)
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
  if (g.phase === 'plane') wakeCabin(g, dt)
  if (g.phase === 'ground') g.hooks.simulate(g, null, dt)
  if (g.slabs && (g.phase === 'ground' || g.phase === 'bunker')) structureStep(g)
  if (g.phase === 'heights') {
    collapseStep(g)
    heightsTraffic(g, null, dt)
    patrol(g, dt)
    selectHeight(g, {})
  } else updateActors(g, dt)
  if (g.phase === 'ground' || g.phase === 'heights') reconcileSeats(g)
  markDown(g)
  advanceAssists(g, dt)
  checkCarriers(g)
  if (g.phase === 'ground') admitPatient(g, dt)
  const survivor = chooseLeader(g.squad)
  if (!survivor) {
    g.outcome = 'dead'
    return
  }
  select(g, survivor)
  if (staged(g)) stepTension(g, dt)
  if (g.phase === 'bunker') return teamBunkerStep(g, dt)
  if (g.phase === 'tokyo') return teamTokyoStep(g, dt)
  if (g.phase === 'earth' && g.operation === 'monaco') return teamMonacoStep(g, dt)
  if (g.phase === 'earth') return teamManhattanStep(g, dt)
  if (g.phase === 'paris') return teamParisStep(g, dt)
  if (g.phase === 'alps') return teamAlpsStep(g, dt)
  if (g.phase === 'heights') return heightsExit(g, dt)
  if (g.phase === 'metro') return teamTrain(g, dt)
  if (g.phase !== 'ground') return
  readyToLaunch(g)
  if (g.crossing) return
  const service = stepRoutes(g, dt)
  if (service === 'departed') g.outcome = 'extracted'
  if (!service) rescue(g)
  if (g.phase !== 'ground') return
  advanceFront(g)
  if (paced(g)) stepTension(g, dt)
  if (!g.outcome && g.phaseTime >= g.nextPack) {
    const plan = paced(g) ? nextWave(g) : null
    if (plan?.radio) g.events.push({ type: 'radio', text: plan.radio })
    if (plan && !plan.amount) {
      g.nextPack = g.phaseTime + plan.wait
      return
    }
    g.wave++
    g.nextPack += plan?.wait ?? Math.max(7, 15 - g.wave)
    const count = plan?.amount ?? Math.min(14, 3 + g.wave + g.squad.filter((p) => !p.left).length)
    if (!callFront(g, count)) spawnPack(g, count, survivor, 19)
  }
}

// État de rendu uniquement. Ne pas sérialiser le graphe de navigation ou les cibles IA.
const actorKeys =
  'id kind hp x y z floor yaw speed crouch lean attack dead hit plates scars dash climb sleep scream height radius limp impact lost severAt sever fall turned revival opened windup recover stagger latent crawl alert brace rest rise handle converted litter trauma seatOrigin listen fever injuries stumble deflect suspicion tracking ram dazed'.split(
    ' ',
  )
const actorState = (a) => {
  const row = {}
  for (const key of actorKeys) if (a[key] !== undefined) row[key] = a[key]
  return row
}
// Les objets de visibilité sont immuables pendant une seule diffusion.
// Garder deux projections distinctes d'une même personne selon le camp.
export function broadcastCache() {
  return { friends: new Map(), enemies: new Map(), actors: new Map(), crates: new Map() }
}
function project(map, build) {
  if (!map) return build
  return (value) => {
    let v = map.get(value)
    if (!v) map.set(value, (v = build(value)))
    return v
  }
}
export function snapshot(g, slot, cache, events = g.events) {
  const p = g.squad[slot]
  if (g.wings && p.airborne) {
    const { state, slot: seat, flight } = cargoState(g, p, events)
    const view = snapshot(state, seat, cache)
    view.flightCode = flight
    view.airOffset = state.airOffset
    return view
  }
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
    .filter((a) => a !== p && !a.left && (!g.duel || (!a.airborne && p.side === a.side)))
    .map(
      project(cache?.friends, (a) => ({
        ...actorState(a),
        id: -1 - a.slot,
        slot: a.slot,
        vehicleId: a.vehicleId,
        role: a.role,
        seat: a.seat,
        ridingBike: a.ridingBike,
        vy: a.vy,
        jumpHeight: a.jumpHeight,
        gun: a.gun,
        ...(!g.duel ? { haul: a.haul ?? null, handover: a.handover ?? null } : {}),
        ...(!g.duel
          ? {
              reserve: a.reserve,
              armor: a.armor,
              loadFlags: ['medkit', 'water', 'parts'].reduce(
                (m, k, i) => m | (a.raid?.bag.items[k] ? 1 << i : 0),
                0,
              ),
            }
          : {}),
        mods: equippedMods(a),
        parkour: a.parkour ?? null,
        trauma: a.trauma,
        treatment: a.treatment,
        assist: a.assist,
        disconnected: a.disconnected,
        kind: 'player',
        pitch: a.pitch,
        descent: phase === 'drop' ? a.descent : undefined,
        down: a.down,
        attack: a.recoil,
        melee: a.melee,
        blade: a.blade,
        toss: a.toss,
        ...(a.flare ? { flare: true } : {}),
        grenade: a.grenade,
        reload: a.reload,
        dead: a.down && !a.carryPose ? 0.92 : 0,
        carryPose: a.carryPose,
        carrySlot: a.carrySlot,
        carriedBy: a.carriedBy,
        rearSlot: a.rearSlot,
      })),
    )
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
    intro: g.intro,
    halo: g.halo,
    insert: g.insert,
    operation: g.operation ?? 'port',
    vault: g.vault ?? null,
    slabs: g.phase === 'ground' || g.phase === 'bunker' ? (g.slabs ?? null) : null,
    alps: alpineView(g, p),
    paris: parisView(g.paris),
    ...nyFrame(g),
    ...monacoFrame(g, p),
    ...tokyoFrame(g, p),
    crossing: g.crossing ?? null,
    muster: g.muster ?? null,
    flight:
      g.phase === 'plane' && g.flight
        ? { ...g.flight, crank: p.handle ?? 0, panel: Math.max(...g.squad.map((a) => a.handle ?? 0)) }
        : null,
    flightReport: p.manifest ?? g.flightReport,
    hearing: g.phase === 'plane' ? g.hearing : null,
    cockpit: g.phase === 'plane' || g.phase === 'drop' ? (g.cockpit ?? null) : null,
    transport: g.transport,
    metro: metroSnapshot(g.metro),
    front: frontSnapshot(g),
    tension: tensionView(g),
    trails: g.trails ?? null,
    trailPlan: g.trailPlan ?? null,
    heights: heightsSnapshot(g, p),
    rescues: g.rescues,
    pursuit: pursuitView(g),
    sos: g.sos?.team ? g.sos : null,
    medevac: !!g.medevac,
    services:g.services,
    vehicles: g.vehicles,
    parkingVersion: g.parkingVersion,
    driven: p.driven,
    visited: p.visited,
    rain: g.alps && p.thermal?.sheltered ? 0 : (g.rain ?? 0),
    flood: g.flood ?? 0,
    fires: g.fires ?? [],
    throws: g.throws ?? [],
    skyflare: g.skyflare ?? null,
    looseSeen: looseWire(g, p),
    clouds: g.clouds ?? [],
    // La portée du fusil le plus long est de 95 m. Conserver une marge pour le déplacement.
    ...duelView(g, p),
    actors: g.actors
      .filter((a) => distance(a, p) <= 112)
      .map(project(cache?.actors, actorState))
      .concat(
        g.duel
          ? g.squad
              .filter((q) => q.side !== p.side && !q.left && !q.airborne && q.hp && distance(q, p) <= 112)
              .map(
                project(cache?.enemies, (q) => ({
                  ...actorState(q),
                  gun: q.gun,
                  treatment: q.treatment,
                  mods: equippedMods(q),
                  vy: q.vy,
                  jumpHeight: q.jumpHeight,
                  kind: 'rival',
                  id: 49000 + q.slot,
                  attack: q.recoil,
                  reload: q.reload,
                  pitch: q.pitch,
                  melee: q.melee,
                  blade: q.blade,
                  toss: q.toss,
                  grenade: q.grenade,
                })),
              )
          : [],
      ),
    crates: g.crates
      // Les caches des pistes figurent sur la carte de tous, sans leur contenu.
      .filter((c) => c.trail || distance(c, p) <= 112)
      .map(
        project(cache?.crates, ({ id, kind, x, y, z, floor, flight, yaw, rev, bearer, trail }) => ({
          ...(bearer !== undefined ? { bearer } : {}),
          id,
          kind,
          x,
          y,
          z,
          floor,
          ...(yaw ? { yaw } : {}),
          ...(flight ? { flight } : {}),
          ...(rev ? { rev } : {}),
          ...(trail ? { trail } : {}),
        })),
      ),
    player: {
      ...p,
      mods: equippedMods(p),
      y: p.role === 'gunner' ? vehicleFor(g, p).gunHeight - 1.6 : p.y,
      parkour: p.parkour ?? null,
    },
    search: previewCase(g, p),
    prompt: p.prompt,
    weapon: p.gun,
    ...loungeState(g, p),
    raid: p.raid,
    mode: 'coop',
    rivals: 0,
    events: events.filter((e) => (!e.wing || !g.duel) && (e.slot == null || e.slot === p.slot)),
  }
}
