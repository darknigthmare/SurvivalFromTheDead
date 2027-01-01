import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createGame, deploy, land, step, traceShot, weapons } from '../src/simulation.mjs'
import { distance, navigator, clear, street, move } from '../src/sim-space.mjs'
import { clinic, register, cable, heli, fuse, fires, grade, shelters, bridges } from '../src/alps-layout.mjs'
import { alpineRoof, alpineSight, alpineTarget, alpineGoal } from '../src/alps.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { spawn } from '../src/sim-actors.mjs'

const dt = 1 / 60

function arrive(seed = 113) {
  const g = createGame({ mode: 'alps', seed, hooks: fieldHooks() })
  deploy(g)
  land(g)
  return g
}

function calm(g) {
  g.actors.length = 0
  g.horde = 0
}

function wait(g, n, input = {}) {
  for (let i = 0; i < n && !g.outcome; i++) step(g, input, dt)
}

function place(g, site, action = false, together = false) {
  const coords = { x: site.x, z: site.z, y: grade(site.z) }
  Object.assign(g.player, coords)
  if (together) Object.assign(g.alps.noor, { ...coords, z: coords.z + 1.23 })
  step(g, { use: action }, dt)
}

test('White Death · cargo, civil et sanitaire tombent dans la vallée sans toucher au port', () => {
  for (const flight of [undefined, 'civil', 'aid'])
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const g = createGame({ mode: 'alps', flight, seed: 7, hooks: fieldHooks() })
      assert.equal(g.phase, 'plane')
      assert.ok(!g.alps)
      deploy(g)
      assert.equal(g.phase, 'drop')
      assert.ok(!g.flight)
      assert.equal(g.player.z, 68)
      if (flight === 'aid') g.flightReport.manifest = ['supply', 'ammo']
      g.player.yaw = yaw
      wait(g, 359, { forward: 1, sprint: true })
      assert.equal(g.phase, 'drop')
      assert.ok(g.flared)
      wait(g, 2)
      assert.equal(g.phase, 'alps')
      assert.ok(g.alps.noor)
      assert.equal(g.player.y, 0)
      assert.ok(clear(g.player, g.player, 0, 0, g.player.radius, g))
      assert.equal(g.vehicles.length, 0)
      assert.equal(g.rivals, 0)
      assert.ok(!g.transport)
      assert.ok(!g.destructibles.length)
      if (flight === 'aid') assert.equal(g.crates.filter((c) => c.flight).length, 2)
    }
})

test('Relief · les trois ponts montent de 8 m et le torrent bloque la marche, le sprint et les sauts', () => {
  const g = arrive()
  const count = g.baseSpace.road.reduce((sum, n) => sum + n, 0)
  assert.ok(count >= 29000 && count <= 31000)
  assert.equal(g.crates.length, 24)
  assert.equal(g.actors.length, 22)
  for (const target of [...g.crates, ...g.actors, g.alps.noor, clinic, register, fuse, heli, cable]) {
    assert.ok(clear(target, target, 0, 0, target.radius ?? 0.45, g))
    assert.ok(distance(street(target.x, target.z, g), target) < 0.01)
    if ('y' in target) assert.equal(target.y, grade(target.z))
  }
  calm(g)
  for (const x of bridges) {
    place(g, { x, z: 17 })
    g.player.yaw = 0
    wait(g, 230, { forward: 1 })
    assert.ok(Math.abs(g.player.y - 4) < 0.1)
    wait(g, 9, { forward: 1, jump: true })
    assert.ok(g.player.y > grade(g.player.z) + 0.49)
    wait(g, 220, { forward: 1 })
    assert.equal(g.player.y, 8)
    assert.ok(g.player.z < -16)
  }
  place(g, { x: 34, z: 17 })
  wait(g, 20, { forward: 1, sprint: true, jump: true })
  assert.ok(g.player.z > 16)
  move(g.player, 0, -36, false, g)
  assert.ok(g.player.z > 16)
})

test('Balistique · la lèvre du plateau, les murs et les portes délimitent la ligne de tir', () => {
  const g = arrive()
  calm(g)
  const p = g.player
  place(g, { x: 72, z: 14 })
  const e = spawn(g, 'walker', { x: 72, z: -32 })
  e.y = grade(e.z)
  p.yaw = 0
  const shoot = () => traceShot(g, 0, Math.atan2(e.y + 1.45 - p.y - 1.6, distance(p, e)), weapons.rifle)
  assert.equal(alpineSight(g, p, e, p.y + 1.6, e.y + 1.45), false)
  assert.ok(!shoot()?.hit)
  place(g, { x: 72, z: -18 })
  assert.ok(alpineSight(g, p, e, p.y + 1.6, e.y + 1.45))
  assert.equal(shoot()?.hit, e)
  place(g, { x: 68, z: -65 })
  Object.assign(e, { x: 68, z: -69 })
  assert.ok(!shoot()?.hit)
  p.x = e.x = 72
  assert.equal(shoot()?.hit, e)
})

test('Le blizzard laisse intacte la santé et freine le sprint, les quatre refuges et six feux réchauffent', () => {
  const g = arrive()
  calm(g)
  const a = g.alps,
    p = g.player
  wait(g, 17 * 60)
  assert.ok(a.advised)
  wait(g, 10 * 60)
  assert.equal(a.storm, 1)
  assert.equal(g.rain, 1)
  assert.equal(p.hp, 100)
  assert.ok(a.heat < 70)
  wait(g, 18 * 60)
  assert.equal(a.storm, 0)
  assert.ok(a.heat < 25)
  assert.ok(p.stamina < 90)
  assert.ok(p.survival.fatigue > 0.6)
  for (const f of fires) {
    a.heat = 6
    place(g, { x: f.x + 1, z: f.z })
    wait(g, 119)
    assert.ok(a.warm && a.heat > 53)
  }
  for (const s of shelters) {
    assert.ok(alpineRoof(s))
    a.heat = 35
    place(g, s)
    wait(g, 59)
    assert.ok(a.sheltered && a.heat > 37)
  }
  assert.equal(p.hp, 100)
})

test('Registre · Noor indispensable, copie interrompue, pas de butin ni de vague doublés', () => {
  const g = arrive()
  calm(g)
  const a = g.alps,
    p = g.player
  assert.equal(alpineTarget(g), a.noor)
  place(g, register, true)
  assert.match(g.prompt.text, /Noor/)
  assert.ok(!a.recording)
  place(g, clinic, true)
  assert.ok(a.joined)
  assert.equal(alpineTarget(g), register)
  place(g, register, true, true)
  assert.ok(a.recording && g.wave === 2)
  assert.equal(g.actors.length, 3)
  assert.ok(g.actors.every((e) => distance(p, e) > 11))
  calm(g)
  wait(g, 119)
  assert.ok(a.copy >= 0.49 && a.copy < 0.51)
  place(g, { x: register.x, z: register.z + 3.4 })
  assert.equal(a.copy, 0)
  assert.ok(!a.registry && !a.recording)
  place(g, register, true, true)
  wait(g, 238)
  assert.ok(!a.registry)
  step(g, {}, dt)
  assert.ok(a.registry)
  assert.equal(p.loot, 160)
  assert.equal(g.wave, 2)
  assert.equal(alpineTarget(g), heli)
  place(g, register, true, true)
  assert.equal(p.loot, 160)
  place(g, cable, true, true)
  assert.match(g.prompt.text, /courant/)
  assert.ok(!g.extraction)
  place(g, heli, true, true)
  assert.equal(g.extraction.exit.id, 'heli')
  calm(g)
  place(g, { x: heli.x, z: heli.z + 5 })
  assert.ok(!g.extraction)
  place(g, heli, true, true)
  assert.equal(g.wave, 3)
  wait(g, 478)
  assert.ok(!g.outcome)
  step(g, {}, dt)
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.match.stash.local, 160)
})

test('Escorte · mise à terre, secours et défense recommencée après une attaque', () => {
  const g = arrive()
  calm(g)
  const a = g.alps
  place(g, clinic, true)
  a.registry = true
  a.noor.hp = 8
  a.nextWound = 0
  place(g, heli, true, true)
  calm(g)
  Object.assign(spawn(g, 'walker', a.noor), { cooldown: 0 })
  step(g, {}, dt)
  assert.equal(a.noor.hp, 0)
  assert.ok(!g.extraction)
  assert.match(alpineGoal(g), /Relevez/)
  calm(g)
  step(g, { use: true }, dt)
  assert.equal(a.noor.hp, 65)
  assert.ok(!g.extraction)
  step(g, { use: true }, dt)
  assert.equal(g.extraction.exit.id, 'heli')
  g.player.hp = 0
  step(g, {}, dt)
  assert.equal(g.outcome, 'dead')
  assert.equal(g.deathSite, 'alps')
  assert.equal(g.match.players[0].state, 'dead')
  assert.equal(g.match.stash.local, undefined)
})

test('L’asset Blender de la cabine contient une suspente et des matériaux', () => {
  const file = readFileSync(new URL('../src/art/alps.glb', import.meta.url))
  assert.equal(file.subarray(0, 4).toString(), 'glTF')
  const gltf = JSON.parse(file.subarray(20, 20 + file.readUInt32LE(12)).toString())
  assert.ok(gltf.nodes.some((n) => n.name.includes('Aiguille')))
  assert.ok(gltf.nodes.some((n) => n.name.includes('Suspente')))
  assert.ok(gltf.materials.length >= 2)
})

// L’itinéraire est choisi sur le même champ de navigation que les infectés.
// Après le parachutage, seules les commandes et l’orientation changent.
function expedition(stop, { seed = 113, sprint = false, combat = false } = {}) {
  const g = arrive(seed)
  const p = g.player
  let metres = 0
  function tick(control = {}) {
    if (!combat) calm(g)
    const { x, z } = p
    if (combat) {
      const threat = g.actors
        .filter((a) => a.hp && !a.sleep && distance(p, a) < 22 && alpineSight(g, p, a, p.y + 1.6, a.y + 1.4))
        .sort((a, b) => distance(a, p) - distance(b, p))[0]
      if (threat) {
        p.yaw = Math.atan2(p.x - threat.x, p.z - threat.z)
        p.pitch = Math.atan2(
          threat.y + (threat.plates ? threat.height * 0.84 : 1.49) - p.y - 1.6,
          distance(p, threat),
        )
        control = {
          ...control,
          forward: 0,
          right: 0,
          fire: true,
          melee: p.ammo === 0 && distance(p, threat) < 2 && !p.reload,
        }
      } else if (p.ammo < 10) control.reload = true
      if (p.hp < 72) control.heal = true
    }
    step(g, control, dt)
    metres += Math.hypot(p.x - x, p.z - z)
    assert.notEqual(g.outcome, 'dead')
  }
  function walk(goal) {
    const route = navigator(g)
    let limit = 60 * 65
    while (distance(p, goal) > 1.21 && --limit > 0) {
      const n = route(p, goal, g.time)
      p.yaw = Math.atan2(p.x - n.x, p.z - n.z)
      tick({ forward: 1, sprint })
    }
    assert.ok(limit > 0, goal.name)
    tick({ use: true })
    return +g.time.toFixed(2)
  }
  const events = []
  if (stop === cable) {
    events.push(walk(fuse))
    assert.ok(g.alps.powered)
  }
  events.push(walk(clinic))
  assert.ok(g.alps.joined)
  events.push(walk(register))
  for (let i = 0; i < 60 * 15 && !g.alps.registry; i++) tick({ use: true })
  assert.ok(g.alps.registry)
  assert.equal(alpineTarget(g), stop)
  events.push(walk(stop))
  for (let i = 0; i < 60 * 16 && !g.outcome; i++) tick({ use: true })
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.extraction.exit.id, stop.id)
  assert.ok(distance(g.alps.noor, stop) <= 4.8)
  assert.ok(g.alps.noor.hp > 0)
  assert.ok(g.match.stash.local >= 160)
  return { events, metres: +metres.toFixed(1), time: +g.time.toFixed(2), kills: p.infectedKills }
}

for (const stop of [cable, heli]) {
  test('Parcours complet à pied et sous le feu · ' + stop.name, (t) => {
    const walk = expedition(stop)
    const rush = expedition(stop, { sprint: true, combat: true })
    for (const trail of [walk, rush]) {
      assert.ok(trail.metres > 410 && trail.metres < 520)
      assert.ok(trail.time > 80 && trail.time < 140)
    }
    assert.ok(rush.time < walk.time)
    assert.ok(rush.kills > 12)
    t.diagnostic(JSON.stringify({ walk, rush }))
  })
}

test('Le bonnet et le sac de Noor suivent les os de la tête et du thorax jusque dans la chute', async () => {
  const { createActor } = await import('../src/models.mjs')
  const { kitNoor } = await import('../src/alps-noor.mjs')
  const actor = createActor('passenger', 2)
  const head = actor.getObjectByName('head'),
    torso = actor.getObjectByName('chest')
  const before = [head.children.length, torso.children.length]
  kitNoor(actor)
  assert.ok(head.children.length > before[0])
  assert.ok(torso.children.length > before[1])
  for (const [time, dead] of [
    [0.1, 0],
    [0.5, 0.4],
    [1, 0.94],
    [2, 0],
  ]) {
    actor.userData.animate({ time, speed: dead ? 0 : 4.7, dead })
    actor.updateMatrixWorld(true)
    actor.traverse((item) => assert.ok(item.matrixWorld.elements.every(Number.isFinite)))
  }
  actor.userData.dispose()
})

test('Un crédit de registre et un contrat de télécabine par sortie validée', async () => {
  const { profile, record } = await import('../src/profile.mjs')
  const p = profile()
  const g = arrive()
  calm(g)
  place(g, fuse, true)
  place(g, clinic, true)
  place(g, register, true, true)
  calm(g)
  wait(g, 239)
  assert.ok(g.alps.registry)
  place(g, cable, true, true)
  calm(g)
  wait(g, 479)
  assert.equal(record(p, g).secured, 160)
  assert.equal(record(p, g), undefined)
  const saved = profile(JSON.parse(JSON.stringify(p)))
  assert.equal(saved.alpine, 1)
  assert.equal(saved.cable, 1)
  assert.equal(saved.loot, 160)
  assert.equal(saved.evacs, 1)
})
