import { test } from 'node:test'
import assert from 'node:assert/strict'
import { add } from '../src/scavenger-inventory.mjs'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { spawn, updateActors, wound } from '../src/sim-actors.mjs'
import {
  advanceCondition,
  conditionText,
  concealment,
  followScent,
  staminaRecovery,
  visibility,
} from '../src/survival.mjs'
import { ration } from '../src/sim-supplies.mjs'
import { advanceFront, callFront, frontSnapshot, obscured } from '../src/sim-front.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { total } from '../src/horde-aggregate.mjs'

const dt = 1 / 60
function sortie(mode = 'horde') {
  const g = createGame({ seed: 17, mode })
  deploy(g)
  land(g)
  g.actors = []
  g.horde = g.rivals = 0
  g.nextPack = 9999
  g.events = []
  return g
}
function run(g, n, command) {
  for (let i = 0; i < n; ++i) step(g, command, dt)
}
function decide(g, a) {
  a.think = 0
  updateActors(g, dt)
}

test('la masse portée fatigue en course, la visée stabilise le tir, boire et se reposer restaurent la précision', () => {
  const light = sortie(),
    heavy = sortie()
  assert(add(heavy.raid.bag, 'parts', 46))
  assert(add(heavy.raid.bag, 'water'))
  for (const g of [light, heavy]) run(g, 360, { forward: 1, sprint: true })
  const p = heavy.player,
    s = p.survival
  assert(s.fatigue > light.player.survival.fatigue * 1.6)
  assert(staminaRecovery(p) < staminaRecovery(light.player))
  assert(s.tremor > 0.1 && Math.abs(s.yaw) + Math.abs(s.pitch) > 0)
  assert.match(conditionText(p), /FATIGUE.*TREMBLEMENTS/)
  const shaking = s.tremor
  run(heavy, 15, { aim: true })
  assert(s.tremor < shaking / 2)
  const smell = s.scent
  run(heavy, 1, { ration: true })
  assert(s.scent < smell * 0.56)
  run(heavy, 1, {})
  assert(s.tremor === 0 && s.fatigue < 0.2)
  assert.equal(heavy.raid.bag.items.water, undefined)
  run(heavy, 180, {})
  assert.equal(s.fatigue, 0)
  assert.equal(s.yaw + Math.abs(s.pitch), 0)
})
test('un porteur transpire et peut manger même à pleine santé, au repos la fatigue est indépendante de la fréquence', () => {
  for (const frequency of [30, 60, 120]) {
    const g = sortie(),
      p = g.player
    p.carrySlot = 0
    p.speed = 2
    for (let i = 0; i < frequency * 10; i++) {
      g.time += 1 / frequency
      advanceCondition(g, p, 1 / frequency)
    }
    assert(Math.abs(p.survival.fatigue - 0.46) < 1e-6)
    assert.equal(p.survival.scent, 1)
    assert(g.scents.length <= 17)
    assert(add(g.raid.bag, 'food'))
    ration(g)
    assert.equal(p.survival.fatigue, 0)
  }
})
test('camouflage nocturne en visée, déplacement lent, rupture au coup de feu et à la morsure', () => {
  const g = sortie(),
    p = g.player
  run(g, 135, { aim: true })
  assert.equal(concealment(g, p), 1)
  run(g, 30, { aim: true, forward: 1 })
  assert(concealment(g, p) > 0.94)
  const a = spawn(g, 'walker', { x: 0, z: -14 })
  decide(g, a)
  assert(!a.target && !a.waypoint)
  p.yaw = Math.PI / 2
  run(g, 1, { fire: true, aim: true })
  assert.equal(concealment(g, p), 0)
  decide(g, a)
  assert.equal(a.target, p)
  g.actors = []
  run(g, 260, { aim: true })
  assert.equal(concealment(g, p), 1)
  wound(g, a, p, 4)
  assert.equal(concealment(g, p), 0)
})
test('en extérieur le couvert aide, la pluie gêne moins les nocturnes et la foudre révèle brièvement le tireur', () => {
  const g = sortie('classic'),
    p = g.player
  g.rivals = 1
  run(g, 135, { aim: true })
  assert.equal(concealment(g, p), 0.6)
  g.destructibles.push({ x: 1.3, z: 0, w: 0.2, d: 4, h: 2, hp: 3 })
  g.coverVersion++
  run(g, 70, { aim: true })
  assert.equal(concealment(g, p), 1)
  g.rain = 1
  const a = spawn(g, 'walker', { x: 0, z: -14 })
  assert(visibility(g, p, a) < visibility(g, p, { kind: 'nocturnal' }))
  decide(g, a)
  assert(!a.target)
  g.weather.flash = 1
  assert.equal(concealment(g, p), 0)
  decide(g, a)
  assert.equal(a.target, p)
  g.weather.flash = 0
  assert.equal(concealment(g, p), 1)
})
test('l’odeur persiste à sa position, réveille un dormant, reste séparée par les cloisons, les étages et les cartes', () => {
  const g = sortie(),
    p = g.player
  p.trauma.bleed = 8
  run(g, 150, {})
  const a = spawn(g, 'sleeper', { x: 0, z: -7 })
  p.z = -30
  const trail = followScent(g, a)
  assert(trail && trail.z === 0 && trail.x === 0)
  assert(!followScent(g, { ...a, floor: 1 }))
  assert(!followScent(g, { ...a, kind: 'rival' }))
  g.phase = 'metro'
  assert(!followScent(g, a))
  g.phase = 'ground'
  const wall = { x: 0, z: -4, w: 3, d: 0.2, h: 1, hp: 3 }
  g.destructibles.push(wall)
  g.coverVersion++
  assert(!followScent(g, a))
  wall.hp = 0
  g.coverVersion++
  decide(g, a)
  assert(a.sleep < 1)
  g.time += 10
  assert(!followScent(g, a))
})
test('deux équipiers distants, l’infecté préfère celui qui reste exposé', () => {
  const g = sortie(),
    p = g.player
  run(g, 140, { aim: true })
  const ally = { ...p, z: -24, survival: null }
  g.squad = [p, ally]
  const a = spawn(g, 'walker', { x: 0, z: -8 })
  decide(g, a)
  assert.equal(a.target, ally)
})

test('migration à deux regards opposés, ensemble fini et sans dégâts abstraits, 96 arrivées cachées en deux minutes', () => {
  const g = sortie()
  g.squad = [g.player, { ...g.player, yaw: Math.PI }]
  g.wave = 3
  const ids = new Set(),
    origins = new Set()
  let first
  for (let i = 0; i < 7200; i++) {
    g.time = g.phaseTime = i * dt
    advanceFront(g)
    const f = g.front
    if (i % 600 === 0) assert(callFront(g, 8))
    assert(f.active <= 2)
    for (const a of g.actors) {
      first ??= g.time
      assert(g.squad.every((p) => obscured(g, p, a)))
      assert(clear(a, a, 0, 0, a.radius, g))
      assert(!ids.has(a.id))
      ids.add(a.id)
      origins.add(a.sector)
      wound(g, g.player, a, 1000)
    }
    g.actors.length = 0
    assert.equal(total(f), 408)
    assert.equal(
      f.reserve,
      f.groups.reduce((n, b) => n + b.count, 0),
    )
    assert(g.squad.every((p) => p.hp === 100))
  }
  assert(first > 8)
  assert.equal(origins.size, 6)
  assert.equal(ids.size, 96)
  assert.equal(g.front.eliminated, 96)
  assert.equal(g.horde, 0)
  const frame = frontSnapshot(g)
  assert.equal(frame.groups.length, 6)
  assert(!JSON.stringify(frame).includes('returning'))
})
test('un rescapé lointain peut rejoindre sa colonne sans perdre son identité ni créer de doublon', () => {
  const g = sortie()
  g.wave = 3
  advanceFront(g)
  callFront(g, 1)
  while (!g.actors.length && g.time < 40) {
    g.time = g.phaseTime += 0.4
    advanceFront(g)
  }
  const a = g.actors[0]
  assert(a)
  const b = g.front.groups.find((b) => b.id === a.sector)
  assert(distance(a, b) <= 8)
  Object.assign(g.player, { x: 79, z: 95 })
  assert(distance(a, g.player) > 66)
  g.player.yaw = Math.PI
  // Une IA en train de tirer sur lui conserve une cible physique.
  const rival = spawn(g, 'rival', { x: a.x + 1, z: a.z })
  rival.target = a
  g.time = g.phaseTime += 0.4
  advanceFront(g)
  assert.equal(g.front.active, 1)
  g.actors.pop()
  g.time = g.phaseTime += 0.4
  advanceFront(g)
  assert.equal(g.front.reserve, 324)
  assert.equal(g.actors.length, 0)
  const group = g.front.groups.find((b) => b.returning.length)
  assert.equal(group.returning[0].id, a.id)
  assert.equal(group.returning[0].kind, a.kind)
  Object.assign(g.player, { x: 0, z: 0, yaw: 0 })
  callFront(g, 20)
  while (!g.actors.some((b) => b.id === a.id) && g.time < 50) {
    g.time = g.phaseTime += 0.4
    advanceFront(g)
  }
  const found = g.actors.filter((b) => b.id === a.id)
  assert.equal(found.length, 1)
  assert.equal(found[0].pace, a.pace)
  assert.equal(found[0].kind, a.kind)
  assert.equal(total(g.front), 324)
})
test('les premières minutes du Siège conservent leur propre réserve et le métro suspend la marche du front', () => {
  const g = sortie('siege')
  g.wave = 4
  advanceFront(g)
  assert(!g.front)
  assert(!callFront(g, 1))
  const port = sortie()
  port.wave = 3
  advanceFront(port)
  const before = JSON.stringify(port.front)
  port.phase = 'metro'
  port.time = port.phaseTime = 45
  advanceFront(port)
  assert.equal(JSON.stringify(port.front), before)
  assert.equal(frontSnapshot(port), null)
})

test('reprise de l’hôte pendant une migration avec équipiers exposés, traces persistantes et quotas conservés', () => {
  let g = createTeam(['rifle', 'smg'], 479)
  g.player.z = -5
  teamStep(g, [{ jump: true }])
  while (g.phase === 'drop') teamStep(g)
  g.actors = []
  g.horde = 0
  g.nextPack = 9000
  provision(g, newBase(), [])
  g.wave = 3
  for (let i = 0; i < 190; ++i) teamStep(g, [{ sprint: true, forward: 1 }, { aim: true }])
  assert(g.scents.length)
  assert(g.squad[1].survival.camouflage >= 0.6)
  const before = snapshot(g, 0)
  assert(before.front.groups.length === 6)
  assert(!before.scents)
  assert(callFront(g, 7))
  g = decode(encode({ id: 'migration', g })).g
  assert.deepEqual(snapshot(g, 0).front, before.front)
  assert.deepEqual(g.squad[0].survival, before.player.survival)
  assert(g.scents.length)
  for (let i = 0; i < 1500 && g.front.requested; i++) teamStep(g)
  assert.equal(g.front.active, 7)
  assert.equal(g.front.reserve, 401)
  assert.equal(g.front.requested, 0)
  assert.equal(g.actors.filter((a) => a.sector).length, 7)
  assert(!g.outcome)
})
test('un tir et un leurre dévient la colonne, la pluie en ralentit la progression', () => {
  function probe(source, rain) {
    const g = sortie()
    g.wave = 3
    advanceFront(g)
    const b = g.front.groups[0]
    Object.assign(b, { x: 0, z: -25 })
    g.rain = rain
    g.player.z = 10
    if (source) g[source] = { x: 0, z: -59, start: 0, until: 20, navigate: g.navigate }
    g.time = g.phaseTime = 1
    advanceFront(g)
    return b.dz
  }
  assert(probe(null, 0) > probe(null, 1))
  assert(probe('noise', 0) < 0)
  assert(probe('decoy', 0) < 0)
})

test('la déviation du tir suit le viseur des trois armes avec des focales différentes', async () => {
  const { createWeapon } = await import('../src/models-weapons.mjs')
  const { PerspectiveCamera, Vector3 } = await import('three')
  const survival = { yaw: 0.0043, pitch: -0.0037, tremor: 0.33 }
  const gunCamera = new PerspectiveCamera(72, 16 / 9, 0.025, 5)
  const pitch = 0.2
  for (const gunId of ['rifle', 'smg', 'shotgun']) {
    const gun = createWeapon(gunId)
    const reticle = gun.getObjectByName('reticle')
    for (const fov of [38, 46, 68]) {
      const camera = new PerspectiveCamera(fov, 16 / 9, 0.1, 80)
      const sightScale = camera.projectionMatrix.elements[5] / gunCamera.projectionMatrix.elements[5]
      gun.userData.animate({ time: 1, ammo: 6, aim: 1, pitch, survival, sightScale })
      const dot = reticle.getWorldPosition(new Vector3()).project(gunCamera)
      const expected = new Vector3(-survival.yaw * Math.cos(pitch), survival.pitch, -1).project(camera)
      assert(Math.abs(dot.x - expected.x) < 0.00015)
      assert(Math.abs(dot.y - expected.y) < 0.00015)
    }
  }
})

test('une barricade construite sur le repère de la colonne laisse les six réserves navigables', () => {
  const g = sortie()
  g.wave = 2
  advanceFront(g)
  const b = g.front.groups[0]
  const wall = { x: b.x, z: b.z, w: 3, d: 0.5, h: 1.6, hp: 30 }
  g.destructibles.push(wall)
  g.coverVersion++
  assert(!clear(b, b, 0, 0, b.radius, g))
  g.time = g.phaseTime = 0.4
  advanceFront(g)
  assert(clear(b, b, 0, 0, b.radius, g))
  assert(distance(b, wall) < 4)
  assert.equal(g.front.reserve, 324)
  assert.equal(g.horde, 0)
})
test('un passage sous l’orage réduit la durée des traces, le quai et la rame ne partagent pas les odeurs', () => {
  const g = sortie(),
    p = g.player,
    a = { kind: 'walker', x: 0, z: -1 }
  g.rain = 1
  p.trauma.bleed = 8
  for (let i = 0; i < 240; i++) {
    g.time += dt
    advanceCondition(g, p, dt)
  }
  assert.equal(followScent(g, a).life, 3)
  g.time += 3.1
  assert(!followScent(g, a))
  g.phase = 'metro'
  g.metro = { aboard: false }
  advanceCondition(g, p, dt)
  assert.equal(followScent(g, a).life, 9)
  g.metro.aboard = true
  assert(!followScent(g, a))
})
