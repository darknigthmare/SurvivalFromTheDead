import { shotInStreet, streetTick } from './street-damage.mjs'
import { cityUse } from './city-services.mjs'
import { reportShot, shotEnd } from './shot-path.mjs'
import { traceFallen } from './combat-remains.mjs'
import { lowContact } from './combat-prone.mjs'
import { shoreline } from './crossing-shore.mjs'
import { pierAction, stepCrossing } from './crossing.mjs'
import { yardAction } from './outer-port-action.mjs'
import { cockpitAction, cockpitClock, cockpitDrop, cockpitLanded } from './cockpit.mjs'
import { knock } from './infected-search.mjs'
import { crossStep } from './cabin-dynamics.mjs'
import { cargoPatients, wakeCabin } from './cabin-wake.mjs'
import { shoulder, peek } from './lean.mjs'
import { pedal } from './earth-cycle.mjs'
import { supply } from './cargo-layout.mjs'
import { pilotFlight, pilotLanding } from './pilot.mjs'
import { stance, eyeLine, low } from './stance.mjs'
import { focusedCase } from './search.mjs'
import { flyTokyo, landTokyo, stepTokyo } from './tokyo.mjs'
import { recordExit } from './exit-path.mjs'
import { INTRO, rollFilm, prepareJump, flightPath, expressPose, fly } from './halo.mjs'
import { rendezvous } from './evac-layout.mjs'
import { setStructures, structureStep } from './bunker-structure.mjs'
import { enterBunker, stepBunker } from './bunker.mjs'
import { formPatrols, controlRelay } from './factions.mjs'
import { transform, hunt } from './turn.mjs'
import { roadPulse } from './pursuit.mjs'
import { advanceFront, callFront } from './sim-front.mjs'
import { createTension, nextWave, paced, rhythmic, staged, stageTension, stepTension } from './tension.mjs'
import { exitBonus, placeTrails, trailed } from './port-routes.mjs'
import { reveal, staminaRecovery } from './survival.mjs'
import { initialRoutes, portAction, stepRoutes } from './evac-routes.mjs'
import { hospitalTransfer, openChannel, followContact, helpContact } from './channels.mjs'
import { flyEarth, landEarth, stepEarth } from './earth.mjs'
import { earthGravity } from './earth-altitude.mjs'
import { flyParis, landParis, stepParis } from './paris.mjs'
import { flyAlps, landAlps, stepAlps, alpineSight } from './alps.mjs'
import { stepHeights } from './heights.mjs'
import { roadGate, roadControl } from './heights-transit.mjs'
import { traceSurface } from './combat-ballistics.mjs'
import { launchRound, stepRounds } from './round-flight.mjs'
import { boarding, recordFlight, stepFlight } from './flight.mjs'
import { cargoDuration } from './flight-layout.mjs'
import { approach } from './flight-aid.mjs'
import { missingAt } from './combat-limbs.mjs'
import { traumaState, advanceTrauma, antidote } from './medical.mjs'
import { parkour } from './parkour.mjs'
import { stepMetro, metroPrompt } from './metro.mjs'
import { floodAt } from './hazards.mjs'
import { doorAction } from './sim-cover.mjs'
import { begin, board, createMatch, jump, loot, settle } from './match.mjs'
import { exits, bounds } from './world-layout.mjs'
import { clamp, clear, distance, move, navigator, street, traceCover, walkingSpace } from './sim-space.mjs'
import { random, safeSpawn, spawn, spawnPack, updateActors, wound } from './sim-actors.mjs'
import { consume, createRaid, supplyAmmo } from './scavenger-raid.mjs'
import { filterAction, syncCarry, seatMagazine, shotWear, stoppage } from './field-actions.mjs'
import { pickup, salvage } from './salvage.mjs'
import { equip, infect, placeCrate, ration, treatPlayer } from './sim-supplies.mjs'
import { createSiege, startSiege, stepSiege } from './sim-siege.mjs'
import { initCover, damageCover, buildCover } from './sim-cover.mjs'
import { initMission, missionStep, missionInteract, canExtract } from './mission.mjs'

import { rememberStep, returnInfected, readIdentity, tracksIdentity } from './identity.mjs'

export const PLANE_TIME = cargoDuration
export const DROP_TIME = 6
export const EXTRACTION_TIME = 8
export const EXTRACTION_RADIUS = 5
import { allotment, spare, weapons, fitMods, tuned, selectGun } from './armory.mjs'
import { triggerStep, wantsShot, discharge, pattern } from './weapon-action.mjs'
export { weapons }

const SELF = 'local'
const DIVE_HEIGHT = 60
const crateLabels = {
  supply: 'Prendre les provisions',
  medical: 'Ouvrir la trousse',
  ammo: 'Prendre les munitions',
  treasure: 'Récupérer le butin',
}

export function createGame({
  mode = 'classic',
  sector = 'nyc',
  earthNight = true,
  dispatches,
  halo = false,
  autoDeploy,
  cinema = halo,
  flight,
  weapon = 'rifle',
  mods,
  seed = Date.now(),
  armor = 25,
  medkits = 2,
  raid,
  archive = 0,
  memory = null,
  witness = null,
  channel = 0,
  hooks = {},
  actorBudget = mode === 'siege' ? 72 : 40,
} = {}) {
  weapon = selectGun(weapon)
  const { mag } = weapons[weapon]
  const g = {
    mode,
    sector,
    earthNight: mode === 'earth' && earthNight === true,
    dispatches: mode === 'earth' ? dispatches : undefined,
    halo,
    intro: cinema ? INTRO : 0,
    siege: mode === 'siege' ? createSiege() : null,
    weapon,
    hooks,
    channel,
    witness,
    memory: tracksIdentity(mode) ? readIdentity(memory) : null,
    actorBudget: Number.isFinite(actorBudget) ? clamp(Math.round(actorBudget), 16, 112) : 40,
    seed: seed >>> 0,
    // `seed` avance à chaque tirage. L'origine, elle, nomme la partie.
    origin: seed >>> 0,
    match: createMatch(),
    raid: raid ?? createRaid(),
    time: 0,
    phaseTime: 0,
    phase: 'plane',
    outcome: null,
    prompt: null,
    extraction: null,
    events: [],
    actors: [],
    crates: [],
    nextId: 0,
    rivals: [
      'earth',
      'tokyo',
      'paris',
      'alps',
      'horde',
      'signal',
      'bunker',
      'siege',
      'coop',
      'rescue',
      'endless',
    ].includes(mode)
      ? 0
      : 7,
    horde: 0,
    wave: 0,
    quota: 12,
    player: {
      autoDeploy,
      x: 0,
      y: 0,
      z: 6,
      yaw: 0,
      pitch: 0,
      radius: 0.34,
      vy: 0,
      speed: 0,
      hp: 100,
      armor,
      stamina: 100,
      infection: 0,
      trauma: traumaState(),
      medkits,
      ammo: mag,
      reserve: allotment(weapon) - mag,
      kills: 0,
      rivalKills: 0,
      infectedKills: 0,
      loot: 0,
      aim: 0,
      sprint: 0,
      melee: 0,
      reload: 0,
      recoil: 0,
      cooldown: 0,
    },
  }
  initCover(g)
  if (mode === 'bunker') setStructures(g, true)
  g.navigate = navigator(g)
  board(g.match, SELF)
  equip(g.player, g.raid.bag)
  // Reserve numeric IDs for the rival roster before spawning cabin actors.
  for (let i = 0; i < g.rivals; i++) board(g.match, ++g.nextId)
  if ((flight === 'civil' || flight === 'aid') && mode !== 'coop') boarding(g, flight)
  else {
    cargoPatients(g)
    placeCrate(g, 'supply', supply)
    Object.assign(g.crates.at(-1), { y: 0.24, yaw: Math.PI / 2 })
  }
  initMission(g, archive)
  if (mods) fitMods(g.player, weapon, mods)
  if (g.mode === 'zero') {
    g.raid.bag.items = {}
    g.player.trauma.tablets = 0
    Object.assign(g.player, { armor: 0, medkits: 0, ammo: 0, reserve: 0 })
  }
  hooks.init?.(g)
  return g
}

function emit(g, type, text) {
  g.events.push({ type, text })
}

function deploy(g) {
  const p = g.player
  g.insert = flightPath(g)
  if (g.halo) g.insert.exit = recordExit(g)
  g.intro = 0
  recordFlight(g)
  if (g.flight) {
    g.flight = null
    p.yaw = 0
  }
  jump(g.match, SELF)
  g.phase = 'drop'
  g.phaseTime = 0
  g.prompt = null
  g.actors.length = g.crates.length = g.horde = 0
  Object.assign(p, {
    x: 0,
    z: 0,
    y: DIVE_HEIGHT,
    pitch: -0.67,
    speed: 0,
    aim: 0,
    sprint: 0,
    melee: 0,
    reload: 0,
    recoil: 0,
    cooldown: 0,
  })
  if (g.mode === 'earth') flyEarth(g)
  if (g.mode === 'tokyo') flyTokyo(g)
  if (g.mode === 'paris') flyParis(g)
  if (g.mode === 'alps') flyAlps(g)
  prepareJump(g, p)
  emit(g, 'drop')
  cockpitDrop(g)
}

function land(g) {
  const p = g.player
  if (g.halo && p.descent?.landed && p.descent.ground != null) {
    Object.assign(p, { y: p.descent.ground, speed: 0, stamina: 100 })
    if (p.parkour?.terrace) emit(g, 'message', 'Terrasse · Suivez les flèches orange pour descendre')
  } else Object.assign(p, street(p.x, p.z, g), { y: 0, pitch: 0, speed: 0, stamina: 100 })
  begin(g.match)
  if (p.loot) loot(g.match, SELF, p.loot)
  g.phase = 'ground'
  g.transport = initialRoutes()
  g.phaseTime = 0
  g.wave = 1
  g.nextPack = 10
  emit(g, 'land')
  cockpitLanded(g)
  if (g.pilotFlight) pilotLanding(g, spare(weapons[g.weapon]))
  if (g.earth) {
    landEarth(g)
    // Utrecht est une longue traversée, sans alarme de ville.
    if (['nyc', 'monaco'].includes(g.earth.id)) stageTension(g, !g.manhattan)
    approach(g)
    return
  }
  if (g.tokyo) {
    landTokyo(g)
    approach(g)
    return
  }
  if (g.paris) {
    landParis(g)
    approach(g)
    return
  }
  if (g.alps) {
    landAlps(g)
    approach(g)
    return
  }

  const rivalStarts = [
    [-46, -35],
    [33, 2],
    [6, 48],
    [55, -34],
    [-50, 23],
    [-12, 57],
    [39, 43],
  ]
  for (let i = 0; i < g.rivals; ++i) {
    const start = street(...rivalStarts[i], g)
    const place = distance(p, start) < 15 ? street(-start.x, -start.z, g) : start
    spawn(g, 'rival', place, i + 1)
  }
  // The avenue always has a slow initial contact. One of the side streets
  // can instead harbor a runner, leaving the central landing approachable.
  const runnerSide = g.seed % 3
  for (const [x, z, side] of [
    [0, -13],
    [4, -26],
    [-4, -32],
    [-12, 17, 1],
    [9, 23, 2],
  ]) {
    const loc = street(x, z, g)
    if (safeSpawn(g, loc, 8)) spawn(g, side === runnerSide ? 'runner' : 'walker', loc)
  }
  spawnPack(g, 9, p, 26)
  const kinds = Object.keys(crateLabels)
  function addCrate(kind, loc, variant) {
    if (g.crates.some((c) => distance(c, loc) < 1.5)) return
    placeCrate(g, kind, loc, variant)
  }
  addCrate('treasure', street(p.x + 1, p.z - 4, g))
  addCrate('ammo', street(-1, -16))
  addCrate('medical', street(2, -25))
  const sample = () => (random(g) * 2 - 1) * 100
  for (let i = 0; i < 32; ++i) {
    const loc = street(sample(), sample(), g)
    if (
      g.crates.every((c) => distance(c, loc) > 5) &&
      exits.every((e) => distance(e, loc) > 6) &&
      rendezvous.every((e) => distance(e, loc) > 4.5)
    ) {
      addCrate(kinds[i % kinds.length], loc, Math.floor(i / kinds.length))
    }
  }
  if (rhythmic(g)) g.tension = createTension()
  if (trailed(g)) placeTrails(g, g.origin)
  // The specialised infected guard side streets, away from the initial
  // beacon. Steering the parachute there still guarantees room to land.
  for (const [kind, x, z] of [
    ['armored', -33, -11],
    ['sleeper', 50, 19],
    ['climber', 16, 34],
    ['screamer', -30, 37],
    ['nocturnal', 39, -19],
  ]) {
    if (kind === 'nocturnal' && g.mode !== 'horde') continue
    const loc = street(x, z, g)
    if (safeSpawn(g, loc, 12) && !g.actors.some((a) => distance(a, loc) < 1.5)) spawn(g, kind, loc)
  }
  if (g.siege) {
    startSiege(g)
    addCrate('supply', street(p.x - 3, p.z - 3, g))
    addCrate('ammo', street(p.x + 4, p.z + 1, g))
  }
  // Les rideaux donnent sur des cours étroites. Deux dormeurs côté cour
  // réagissent au bruit et au passage d'un équipier près du mécanisme.
  if (g.squad) {
    for (const c of g.destructibles) {
      if (c.kind !== 'shutter') continue
      for (const offset of [-0.77, 0.77]) {
        const pos =
          c.w > c.d
            ? { x: c.x + offset, z: c.z + Math.sign(c.z) * 2.12 }
            : { x: c.x + Math.sign(c.x) * 2.12, z: c.z + offset }
        if (safeSpawn(g, pos, 9) && clear(pos, pos, 0, 0, 0.4, g)) spawn(g, 'sleeper', pos)
      }
    }
  }
  g.hooks.land?.(g)
  returnInfected(g, spawn)
  approach(g)
  if (g.mode === 'rescue') openChannel(g, g.channel)
  hospitalTransfer(g)
  if (g.mode === 'endless') g.portWave = 1
  if (g.mode === 'factions') formPatrols(g)
  if (g.mode === 'infected') transform(g)
}

function finish(g, outcome) {
  const p = g.player
  if (g.phase === 'plane') recordFlight(g, true)
  // A death in the cabin occurs before the match's ground settlement phase.
  if (
    g.phase === 'ground' ||
    g.phase === 'alps' ||
    g.phase === 'tokyo' ||
    g.phase === 'paris' ||
    g.phase === 'earth'
  )
    settle(g.match, SELF, outcome === 'dead' ? 'dead' : 'extracted')
  if (outcome === 'dead') g.deathSite = g.phase
  g.outcome = outcome
  g.phase = 'end'
  g.phaseTime = 0
  g.prompt = null
  p.speed = 0
  emit(g, 'end')
}

function movement(g, input, dt) {
  movePlayer(g, input, dt)
  if (g.player.haul) syncCarry(g, g.player)
  peek(g, input, dt)
}
function movePlayer(g, input, dt) {
  const p = g.player
  if (g.earth?.bike?.mounted) return pedal(g, input, dt)
  if (g.tokyo?.journey?.stage === 'boarding') return
  const forward = input.forward || 0,
    right = input.right || 0
  const length = Math.max(1, Math.hypot(forward, right))
  const sprint =
    input.sprint && !input.aim && !input.fire && forward > 0 && !p.exhausted && !p.trauma?.fracture
  const lowered = stance(g, p, input, dt)
  let speed = (sprint ? 7.4 : input.aim ? 2.5 : 4.5) * (1 - 0.59 * lowered)
  if (p.trauma?.fracture) speed *= 0.72
  if (p.haul) speed *= 0.49
  if (g.phase === 'drop' && !g.halo && g.cockpit?.channel === 'guide') speed *= 1.32
  if (g.phase === 'ground' && g.flood && !p.y) speed *= 1 - 0.38 * floodAt(g, p.x, p.z)
  if (g.phase === 'ground' && !p.y) {
    // A single enemy can be shouldered aside. Crowds impede movement until
    // the player opens a gap, without applying any invisible area damage.
    let crowd = 0
    for (const a of g.actors) {
      if (a.hp && !a.sleep && a.y < 0.8 && distance(a, p) < 1.4) ++crowd
    }
    if (crowd >= 2) speed *= Math.max(0.45, 1 - 0.15 * crowd)
  }
  const step = (speed * dt) / length
  const dx = (right * Math.cos(p.yaw) - forward * Math.sin(p.yaw)) * step
  const dz = (-forward * Math.cos(p.yaw) - right * Math.sin(p.yaw)) * step
  const { x, z } = p
  if (g.phase === 'drop') {
    if (g.halo) {
      fly(g, p, input, dt)
      if (p.descent.landed && !g.squad) land(g)
      return
    }
    // At low altitude project onto the nearest open street, away from rooftops.
    p.y = Math.max(0, DIVE_HEIGHT * (1 - g.phaseTime / DROP_TIME))
    p.x += dx
    p.z += dz
    if (p.y < 17 && !g.flared) {
      Object.assign(p, street(p.x, p.z, g))
      g.flared = true
    } else if (g.flared) {
      p.x = x
      p.z = z
      move(p, dx, dz, false, g)
    }
    expressPose(g, p)
    if (p.y <= 0) land(g)
    else if (g.earth && g.baseSpace.ground) p.y += g.baseSpace.ground(p.x, p.z)
    return
  }
  if (g.phase === 'ground' && parkour(g, input, dt, dx, dz)) return
  const drift = g.phase === 'plane' ? crossStep(g, p, dt, sprint) : 0
  move(p, dx + drift, dz, g.phase === 'plane', g)
  p.speed = Math.hypot(p.x - x, p.z - z) / dt
  p.sprint += (Number(Boolean(sprint)) - p.sprint) * Math.min(dt * 9, 1)
  p.aim +=
    (Number(Boolean(input.aim && !p.reload && !p.melee)) - p.aim) *
    Math.min(dt * tuned(g.weapon, p.mods).ads, 1)
  const regeneration = (p.infection >= 75 ? 6 : p.infection >= 45 ? 9 : 12) * staminaRecovery(p)
  p.stamina = clamp(p.stamina + (sprint && p.speed > 0 ? -16 : regeneration) * dt, 0, 100)
  if (!p.stamina) p.exhausted = true
  if (p.stamina > 25) p.exhausted = false
  if (g.phase === 'earth' && g.baseSpace.ground) return earthGravity(g, input, dt)
  if (
    g.phase === 'tokyo' ||
    g.phase === 'paris' ||
    g.phase === 'earth' ||
    g.phase === 'ground' ||
    g.phase === 'metro' ||
    g.phase === 'bunker'
  ) {
    if (input.jump && !p.y && p.stamina >= 10) {
      p.vy = 5.2
      p.stamina -= 10
      emit(g, 'jump')
    }
    p.vy -= 14 * dt
    p.y = Math.max(0, p.y + p.vy * dt)
    if (!p.y) p.vy = 0
  }
}

export function traceShot(g, yaw, pitch, gun, excluded) {
  const p = shoulder(g.player)
  const eye = p.y + eyeLine(p)
  const sx = Math.sin(yaw),
    cz = Math.cos(yaw)
  const slope = Math.tan(pitch)
  let hit, headshot, impact
  let nearest = gun === weapons[g.weapon] ? tuned(g.weapon, p.mods).range : gun.range
  for (const a of g.actors) {
    if (!a.hp) {
      const body = traceFallen(g, a, p, eye, sx, cz, slope, nearest)
      if (!body) continue
      const pt = body.impact
      if (g.alps ? !alpineSight(g, p, pt, eye, pt.y) :
        !clear(p, pt, eye, pt.y, 0, g.phase === 'ground' ? undefined : g, a)) continue
      nearest = body.depth
      hit = a
      impact = pt
      headshot = pt.part === 16
      continue
    }
    let x = p.x - a.x,
      z = p.z - a.z
    let depth = x * sx + z * cz
    if (a.lean) {
      const weight = clamp(((eye + slope * depth - a.y) / (a.height - 0.42 * low(a)) - 0.45) * 2, 0, 1)
      const centre = shoulder(a, a.lean * weight)
      x = p.x - centre.x
      z = p.z - centre.z
      depth = x * sx + z * cz
    }
    const prone = (a.rest === 'floor' && a.rise < 0.19) || a.crawl > 0.85
    let lowHit
    if (prone) {
      lowHit = lowContact(a, p, eye, sx, cz, slope)
      if (!lowHit) continue
      depth = lowHit.depth
    } else if (a.rest === 'seat' && a.rise < 0.85 && eye + depth * slope - a.y > a.height * 0.71) {
      const offset = 0.193 * (1 - a.rise)
      x += Math.sin(a.yaw) * offset
      z += Math.cos(a.yaw) * offset
      depth = x * sx + z * cz
    }
    if (depth <= 0 || depth >= nearest) continue
    const y = eye + slope * depth
    const localY = y - a.y
    const height = a.height - 0.42 * low(a)
    if (!prone && (localY < 0 || localY > height + (a.rest ? 0.062 : 0.04))) continue
    const head = prone ? lowHit.head : localY >= height - 0.18 * a.height
    const radius = a.radius * (head ? 0.8 : 1)
    if (!prone && Math.abs(x * cz - z * sx) > radius) continue
    const point = { x: p.x - sx * depth, y, z: p.z - cz * depth }
    if (!prone && a.lost && missingAt(a, point)) continue
    if (g.alps && !alpineSight(g, p, point, eye, y)) continue
    if (g.phase === 'plane' && !clear(p, point, eye, y, 0, g, a.rest ? a : null)) continue
    if (
      (g.phase === 'tokyo' ||
        g.phase === 'paris' ||
        g.phase === 'earth' ||
        g.phase === 'ground' ||
        g.phase === 'metro' ||
        g.phase === 'heights' ||
        g.phase === 'bunker') &&
      !clear(p, point, eye, y, 0, g.phase === 'ground' ? undefined : g)
    )
      continue
    nearest = depth
    hit = a
    impact = point
    headshot = head
  }
  if (g.phase === 'ground' || g.phase === 'heights' || g.phase === 'bunker'|| g.phase==='earth') {
    const end = { x: p.x - sx * nearest, z: p.z - cz * nearest }
    const surface = g.phase==='earth'?null:traceSurface(g, p, end, eye, eye + slope * nearest, excluded)
    if(g.phase==='earth'||g.phase==='ground'){
      const object=shotInStreet(g,p,end,eye,eye+slope*nearest)
      if(object && (!surface || distance(object.impact,p)<distance(surface.impact,p)))return object
    }
    if (surface) return surface
  }
  if (hit) return { hit, impact, headshot }
}

function combat(g, input, dt) {
  const p = g.player,
    gun = tuned(g.weapon, p.mods)
  const held = !!p.trigger
  const credit = triggerStep(p, input, g.time, dt)
  if (p.melee) {
    p.melee += dt / 0.56
    if (p.melee >= 1) p.melee = 0
    return
  }
  if (input.melee) {
    reveal(g, p)
    p.melee = 0.001
    p.reload = 0
    p.nextSleeve = null
    emit(g, 'melee')
    if (p.pitch < -0.22) {
      // Only a deliberate downward strike can select a body on the ground.
      // Cover, vehicles and standing actors keep their usual precedence.
      const contact = traceShot(g, p.yaw, p.pitch, { range: 2.45 })
      if (contact?.hit?.dead && Math.abs(contact.hit.y - p.y) < 0.88) {
        wound(g, p, contact.hit, 55, contact.headshot, contact.impact)
        return
      }
    }
    let closest,
      reach = 2.5
    for (const a of g.actors) {
      const d = distance(p, a)
      if (!a.hp || d >= reach || a.y > p.y + 0.8) continue
      const facing = (p.x - a.x) * Math.sin(p.yaw) + (p.z - a.z) * Math.cos(p.yaw)
      if (g.alps && !alpineSight(g, p, a, p.y + 1, a.y + 1)) continue
      if (g.phase === 'plane' && !clear(p, a, 1, 1, 0, g, a.rest ? a : null)) continue
      if (g.phase === 'heights' && (Math.abs(a.y - p.y) > 0.88 || !clear(p, a, p.y + 1, a.y + 1, 0, g)))
        continue
      if (
        facing < d * 0.4 ||
        ((g.phase === 'tokyo' ||
          g.phase === 'paris' ||
          g.phase === 'earth' ||
          g.phase === 'ground' ||
          g.phase === 'bunker') &&
          !clear(p, a, g.earth ? p.y + 1 : 1, g.earth ? a.y + 1 : 1, 0, g))
      )
        continue
      closest = a
      reach = d
    }
    if (g.phase === 'ground' || g.phase === 'bunker') {
      const end = { x: p.x - Math.sin(p.yaw) * reach, z: p.z - Math.cos(p.yaw) * reach }
      const blocked = traceCover(g, p, end, 1, 1, 0.08)
      if (blocked) {
        damageCover(g, blocked.cover, 55)
        knock(g, blocked, p)
        return
      }
    }
    if (closest) wound(g, p, closest, 55)
    return
  }
  if (p.haul || p.fabricating || stoppage(g, p, input, dt)) return
  if (p.reload) {
    p.reload += dt / (gun.reload * (p.trauma?.relief ? 1 : p.trauma?.digit ? 1.8 : p.trauma?.arm ? 1.55 : 1))
    if (p.reload >= 1) {
      seatMagazine(p, gun)
      p.reload = 0
    }
    return
  }
  if ((input.reload || (input.fire && !p.ammo)) && p.ammo < gun.mag) {
    // Draw only the missing rounds from the backpack. Unspent ammunition
    // remains physical loot, eligible for extraction.
    supplyAmmo(g.raid.bag, p, gun.mag - p.ammo)
    if (p.reserve) {
      p.reload = 0.001
      emit(g, 'reload')
      return
    }
  }
  if (!wantsShot(p, gun, held)) return
  if (!p.ammo) {
    p.cooldown = 0.45
    emit(g, 'empty')
    return
  }
  reveal(g, p)
  discharge(p, gun, held, g.time, credit)
  shotWear(g, p, gun)
  g.noise = { x: p.x, z: p.z, until: g.time + gun.noise, radius: gun.radius }
  const event = reportShot(g, gun)
  pattern(g, gun, input.aim, (yaw, pitch) => {
    const contact = launchRound(g, traceShot, gun, yaw, pitch, input.aim, dt)
    shotEnd(g, event, yaw, pitch, gun.range, contact)
  })
}

function interact(g, input) {
  const p = g.player
  if (p.haul) {
    g.prompt = { action: 'use', text: 'Déposer la caisse' }
    return
  }
  if (p.fabricating) {
    g.prompt = {
      action: 'use',
      text: 'Interrompre · ' + Math.max(0.1, p.fabricating.end - g.time).toFixed(1) + ' s',
    }
    return
  }
  if (g.flight && (g.prompt || g.flight.consumed)) return
  g.prompt = null
  if (p.parkour?.busy || p.parkour?.terrace) return
  if(g.phase==='ground'&&cityUse(g,input))return
  if (g.phase === 'plane' && cockpitAction(g, input)) return
  const oldBag =
    g.memory &&
    !g.extraction &&
    g.crates.find((c) => c.identity && distance(c, p) < 1.55 && clear(p, c, 0.8, 0.8, 0, g))
  if (oldBag) {
    if (input.use) pickup(g, oldBag)
    else g.prompt = { action: 'use', text: 'Reprendre mon ancien sac' }
    return
  }
  if (yardAction(g, input)) return
  if (pierAction(g, input)) return
  if (g.phase === 'ground' && helpContact(g, input)) return
  if (!g.duel && roadGate(g)) return
  if (g.phase === 'ground' && ((!g.squad && metroPrompt(g)) || doorAction(g, input))) return
  if (g.phase === 'plane' && !g.flight && p.z <= -4) {
    g.prompt = { action: 'jump', text: 'Sauter en parachute' }
    return
  }
  if (g.phase === 'ground' && !g.war && !g.duel && !g.extraction && missionInteract(g, input)) return
  if (!g.duel && portAction(g, input)) return
  if (!g.duel && g.phase === 'ground' && !g.extraction && g.hooks.interact?.(g, input)) return
  if (!g.duel && g.phase === 'ground' && !g.extraction && canExtract(g)) {
    const exit = exits.find((e) => canExtract(g, e) && distance(e, p) <= EXTRACTION_RADIUS)
    if (exit) {
      if (input.use) {
        g.extraction = { exit, progress: 0 }
        emit(g, 'call')
        if (!g.siege) spawnPack(g, exit.kind === 'boat' ? 3 : 7, exit, 13)
      } else {
        g.prompt = {
          action: 'use',
          text:
            (exit.kind === 'boat' ? 'Appeler le bateau' : 'Appeler l’hélicoptère') +
            (exitBonus(g, exit) ? ' · Prime +' + exitBonus(g, exit) + ' CR' : ''),
        }
      }
      return
    }
  }
  const nearest = focusedCase(g)
  if (nearest) {
    if (input.use) pickup(g, nearest)
    else
      g.prompt = {
        action: 'use',
        text: nearest.flight
          ? 'Aster 07 · ' + crateLabels[nearest.kind]
          : nearest.identity
            ? 'Reprendre mon ancien sac'
            : crateLabels[nearest.kind],
      }
  }
}

function groundRules(g, dt) {
  if (g.war) {
    const result = controlRelay(g, dt)
    if (result) return finish(g, result)
  }
  if (!['horde', 'signal', 'bunker', 'siege', 'coop', 'rescue', 'endless'].includes(g.mode) && !g.rivals)
    return finish(g, 'victory')
  const service = stepRoutes(g, dt)
  if (service === 'departed') return finish(g, 'extracted')
  if (g.extraction && !service) {
    if (distance(g.extraction.exit, g.player) > EXTRACTION_RADIUS) {
      g.extraction = null
      emit(g, 'message', 'Extraction annulée · Zone quittée')
    } else {
      g.extraction.progress += dt / EXTRACTION_TIME
      if (g.extraction.progress >= 1 - 1e-8) {
        if (g.mode === 'bunker' && g.extraction.exit.kind === 'bunker') return enterBunker(g)
        return finish(g, 'extracted')
      }
    }
  }
  if (g.siege) return stepSiege(g)
  advanceFront(g)
  if (paced(g)) stepTension(g, dt)
  if (g.phaseTime >= g.nextPack) {
    const plan = paced(g) ? nextWave(g) : null
    if (plan?.radio) emit(g, 'radio', plan.radio)
    if (plan && !plan.amount) {
      g.nextPack = g.phaseTime + plan.wait
      return
    }
    ++g.wave
    if (g.mode === 'endless') {
      g.portWave = g.wave
      if (g.wave % 3 === 0) {
        const pos = street(g.player.x + 4, g.player.z + 3, walkingSpace(g))
        placeCrate(g, 'medical', pos)
        placeCrate(g, 'ammo', street(pos.x - 2, pos.z, walkingSpace(g)))
        emit(g, 'radio', 'Ravitaillement · Récupérez soins et munitions')
      }
      if (g.wave % 5 === 0) {
        const brute = spawn(g, 'brute', street(g.player.x > 0 ? -14 : 14, g.player.z - 7, walkingSpace(g)))
        if (brute) {
          brute.hp = 410
          brute.plates = 1
          brute.pace *= 1.37
        }
      }
    }
    g.nextPack +=
      plan?.wait ?? (g.mode === 'endless' ? Math.max(4, 11 - g.wave * 0.5) : Math.max(6, 16 - g.wave))
    const amount = plan?.amount ?? Math.min(12, g.wave + (g.mode === 'horde' ? 6 : 3))
    // At the end of a competitive raid, fire from the remaining rivals also
    // draws a flank of the wave. Only actual infected can harm survivors.
    const rival =
      g.rivals > 0 && g.rivals <= 2 && g.wave >= 4
        ? g.actors.find((a) => a.kind === 'rival' && a.hp > 0)
        : null
    const flank = rival ? Math.floor(amount / 2) : 0
    if (rival) spawnPack(g, flank, rival, 12)
    if (!callFront(g, amount - flank)) spawnPack(g, amount - flank, g.player, Math.max(14, 25 - g.wave))
    emit(g, 'message', 'Horde en approche · Vague ' + g.wave)
  }
}

// A noisy decoy costs salvaged parts and must land on clear ground.
// Sample along the throw so it cannot pass through a wall to lure a horde.
function distraction(g) {
  const p = g.player
  if (g.decoy) return emit(g, 'message', 'Leurre déjà actif')
  let pos
  for (let d = 1; d <= 16; d++) {
    const target = { x: p.x - Math.sin(p.yaw) * d, z: p.z - Math.cos(p.yaw) * d }
    if (
      (!g.earth && !g.tokyo?.ward && Math.max(Math.abs(target.x), Math.abs(target.z)) > bounds - 1) ||
      !clear(p, target, 0, 0, 0.25, g)
    )
      break
    if (d >= 3) pos = target
  }
  if (!pos) return emit(g, 'message', 'Dégagez la trajectoire du leurre')
  if (!consume(g.raid.bag, 'parts', 2)) return emit(g, 'message', 'Leurre · 2 pièces nécessaires')
  g.decoy = { ...pos, navigate: navigator(g), originX: p.x, originZ: p.z, start: g.time, until: g.time + 6.6 }
  g.events.push({ type: 'message', text: 'Leurre lancé · 6 s' })
}

// Called at a fixed 60 Hz. The caller owns the aim angles and consumes events.
export function step(g, input, dt) {
  if (g.phase === 'end' || dt <= 0) return
  if (rollFilm(g, [input], dt)) return
  rememberStep(g)
  if (g.turned) {
    g.time += dt
    g.phaseTime += dt
    const p = g.player
    movement(g, { forward: input.forward, right: input.right, sprint: input.sprint, jump: input.jump }, dt)
    hunt(g, input, dt)
    missionStep(g, dt)
    updateActors(g, dt)
    if (p.hp <= 0 || g.phaseTime >= 150) return finish(g, 'dead')
    if (g.rivals <= 0) return finish(g, g.hunt > 0 ? 'victory' : 'dead')
    return
  }
  if (input.salvage) {
    salvage(g, input.salvage)
    input = {}
  }
  input = filterAction(g, input)
  roadPulse(g)
  if (stepHeights(g, input, dt)) return
  if (stepMetro(g, input, dt)) return
  if (g.phase === 'bunker') return stepBunker(g, input, dt)
  const p = g.player
  g.time += dt
  g.phaseTime += dt
  streetTick(g,dt)
  stepRounds(g, traceShot, dt)
  if (
    g.phase === 'ground' ||
    g.phase === 'alps' ||
    g.phase === 'tokyo' ||
    g.phase === 'paris' ||
    g.phase === 'earth'
  )
    advanceTrauma(g, p, dt)
  if (p.infection) infect(g, { seconds: dt })
  if (!p.hp) return finish(g, 'dead')
  if (input.antidote) antidote(g, p)
  treatPlayer(g, input, dt)
  if (input.ration) ration(g)
  if (g.crossing) {
    missionStep(g, dt)
    stepCrossing(g, input, dt)
    if (g.crossing) shoreline(g, dt)
    if (!p.hp) return finish(g, 'dead')
    return
  }
  if (g.pilotFlight) pilotFlight(g)
  if (g.phase === 'drop') return movement(g, input, dt)

  const riding = g.phase === 'ground' && roadControl(g, input, dt)
  if (g.phase === 'heights') return
  if (!riding) movement(g, input, dt)
  if (g.phase === 'tokyo' || g.phase === 'paris' || g.phase === 'earth' || g.phase === 'alps') {
    const act =
      g.phase === 'earth'
        ? stepEarth
        : g.phase === 'tokyo'
          ? stepTokyo
          : g.phase === 'paris'
            ? stepParis
            : stepAlps
    const outcome = act(g, input, dt, pickup, distraction)
    if (!g.earth?.bike?.mounted && g.tokyo?.journey?.stage !== 'boarding') combat(g, input, dt)
    updateActors(g, dt)
    if (staged(g)) stepTension(g, dt)
    if (!p.hp || outcome) finish(g, p.hp ? outcome : 'dead')
    return
  }
  if (g.flight) {
    if (stepFlight(g, input, dt)) return deploy(g)
    if (!p.hp) return finish(g, 'dead')
  } else if (g.phase === 'plane') {
    if (g.phaseTime >= PLANE_TIME || (input.jump && p.z <= -4)) return deploy(g)
    cockpitClock(g, dt)
  }
  if (g.decoy && g.time >= g.decoy.until) g.decoy = null
  if (!riding && g.phase === 'ground' && input.build) buildCover(g)
  if (!riding && g.phase === 'ground' && input.decoy) distraction(g)
  if (g.phase === 'ground') {
    missionStep(g, dt)
    if (g.sos) followContact(g, dt)
  }
  if (!riding && !p.parkour?.busy) {
    interact(g, input)
    if (g.crossing) return
    if (!g.vehicle) combat(g, input, dt)
  }
  if (g.phase === 'ground') {
    g.hooks.simulate?.(g, input, dt)
    if (g.slabs) structureStep(g)
  }
  if (g.phase === 'plane') wakeCabin(g, dt)
  updateActors(g, dt)
  if (!p.hp) return finish(g, 'dead')
  if (g.phase === 'ground') groundRules(g, dt)
}

export { movement, combat, interact, deploy, land, distraction, pickup }
