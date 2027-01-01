import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Scene } from 'three'
import { createGame, combat, deploy, land, traceShot, weapons } from '../src/simulation.mjs'
import { spawn, updateActors, wound } from '../src/sim-actors.mjs'
import { fallenNodes, traceFallen, abdomen, thorax } from '../src/combat-remains.mjs'
import { createActor } from '../src/models-actors.mjs'
import { solveFall, fallScale } from '../src/body-collapse.mjs'
import { Blood } from '../src/blood.mjs'
import { createTeam, snapshot, readCommand } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'

const dt = 1 / 60
function range(kind = 'rival', killer, headshot = false) {
  const g = createGame({ weapon: 'rifle', seed: 214, mode: 'classic' })
  deploy(g)
  land(g)
  const rival = g.actors.find((a) => a.kind === 'rival')
  g.actors = []
  g.vehicles = []
  g.destructibles = []
  g.horde = 0
  g.rivals = 1
  g.coverVersion++
  const a = kind === 'rival' ? rival : spawn(g, kind, { x: 0, z: -5 })
  if (kind === 'rival') g.actors.push(a)
  Object.assign(a, { x: 0, z: -5, y: 0, yaw: Math.PI })
  wound(g, killer ?? g.player, a, 305, headshot, { x: 0, y: headshot ? 1.69 : 0.72, z: -5 })
  assert.equal(a.hp, 0)
  const step = (n) => {
    for (let i = 0; i < n; ++i) {
      g.time += dt
      updateActors(g, dt)
    }
  }
  step(80)
  const strike = (part, force = 39) =>
    wound(g, g.player, a, force, part === 16, { ...fallenNodes(g, a).ribs, part })
  return { g, a, step, strike }
}

function aim(g, a, joint, part, distance = 4) {
  const p = g.player,
    q = fallenNodes(g, a)[joint]
  for (let i = 0; i < 32; i++) {
    const yaw = (i * Math.PI) / 16
    Object.assign(p, {
      x: q.x + distance * Math.sin(yaw),
      z: q.z + distance * Math.cos(yaw),
      yaw,
      pitch: Math.atan2(q.y - 1.6, distance),
    })
    const contact = traceShot(g, yaw, p.pitch, weapons.rifle)
    if (contact?.impact?.part === part && contact.hit === a) return contact
  }
  assert.fail('Cible occultée de tous les côtés ' + joint)
}

test('une balle détache une jambe d’un mort et une frappe dirigée au sol atteint sa tête', () => {
  for (const kind of ['rival', 'walker']) {
    const { g, a } = range(kind)
    const kills = g.player.kills,
      crates = g.crates.length
    aim(g, a, 'ankle1', 8)
    combat(g, { fire: true, aim: true }, dt)
    assert.ok(a.lost & 8)
    assert.equal(g.events.at(-1).type, 'sever')
    const shot = aim(g, a, 'crown', 16, 1.44)
    assert.ok(shot.headshot)
    combat(g, { melee: true }, dt)
    assert.ok(a.lost & 16)
    assert.equal(a.fall.delay, 0)
    assert.equal(g.player.kills, kills)
    assert.equal(g.crates.length, crates)
    assert.equal(a.hp, 0)
  }
})

test('le premier obstacle masque le corps et une pièce arrachée ne fournit plus de cible', () => {
  const { g, a } = range('walker')
  const { player: p } = g
  const q = aim(g, a, 'crown', 16)
  const x = (p.x + q.impact.x) * 0.5,
    z = (p.z + q.impact.z) * 0.5
  g.destructibles = [{ kind: 'barricade', id: 407, x, z, w: 1, d: 1, h: 2.1, hp: 50 }]
  ++g.coverVersion
  assert.equal(traceShot(g, p.yaw, p.pitch, weapons.rifle)?.cover, g.destructibles[0])
  g.destructibles = []
  ++g.coverVersion
  wound(g, p, a, 36, true, q.impact)
  const next = traceFallen(g, a, p, 1.6, Math.sin(p.yaw), Math.cos(p.yaw), Math.tan(p.pitch), 5)
  assert.notEqual(next?.impact.part, 16)
})

test('les tissus cumulent les impacts indépendamment du tronc et les plaques restent actives après la mort', () => {
  const { g, a, strike } = range('armored')
  strike(16, 190)
  strike(thorax, 90)
  assert.equal(a.lost, undefined)
  assert.equal(a.opened, undefined)
  assert.ok(g.events.at(-1).plated)
  strike(1, 14)
  assert.equal(a.lost, undefined)
  strike(1, 14)
  strike(abdomen)
  assert.equal(a.lost, 1)
  assert.equal(a.opened, abdomen)
  const { a: b, strike: fire } = range('runner')
  fire(abdomen)
  fire(thorax)
  assert.equal(b.opened, 96)
})

test('le même rival revient affaibli. Le registre, le score, le sac et les bras perdus restent cohérents', () => {
  const { g, a, step, strike } = range()
  const { id } = a
  const crates = g.crates.length
  const kills = g.player.kills
  const delay = a.fall.delay
  strike(1)
  strike(abdomen)
  step(Math.ceil(delay * 60) - 80)
  assert.equal(a.turned, true)
  assert.equal(a.kind, 'walker')
  assert.equal(a.id, id)
  assert.equal(g.match.players.find((p) => p.id === id).state, 'dead')
  assert.equal(a.lost, 1)
  assert.ok(a.damage < 9 && a.hp < 55)
  assert.equal(a.weapon, undefined)
  assert.equal(a.bag, undefined)
  assert.equal(g.rivals, 0)
  assert.equal(g.horde, 1)
  assert.ok(g.events.some((e) => e.type === 'growl'))
  step(129)
  assert.equal(a.revival, undefined)
  assert.equal(a.rest, undefined)
  assert.equal(a.height, 1.8)
  wound(g, g.player, a, 132, true, { x: 0, y: 1.65, z: -5 })
  strike(8)
  assert.equal(a.fall.delay, 0)
  assert.equal(g.player.kills, kills)
  assert.equal(g.crates.length, crates)
  assert.equal(g.horde, 0)
  step(60 * 47)
  assert.ok(!g.actors.includes(a))
})

test('une morsure hâte la transformation. Les deux jambes perdues imposent la reptation, la tête perdue annule le réveil', () => {
  const { a, strike, step } = range('rival', { kind: 'walker', x: 0, y: 0, z: -4 })
  assert.ok(a.fall.delay < 8.4)
  strike(4)
  strike(8)
  step(60 * 10)
  assert.equal(a.kind, 'walker')
  assert.ok(a.crawling && a.crawl === 1 && a.height < 0.63)
  const twin = range()
  twin.strike(16)
  twin.step(60 * 15)
  assert.ok(twin.a.dead && !twin.a.turned && !twin.g.horde)
})

test('un client tardif reconstruit les volumes articulés et une pose de retour sans changer de squelette', () => {
  const { g, a, step, strike } = range()
  const model = createActor('rival', a.id)
  model.position.set(a.x, a.y, a.z)
  model.rotation.y = a.yaw
  const pose = (gore = true, nearby = true) => {
    model.userData.animate({ ...a, world: g, nearby, gore, time: g.time })
    model.updateMatrixWorld(true)
    model.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
  }
  pose()
  const m = model.children[0].getObjectForDistance(1)
  const b = Object.fromEntries(m.skeleton.bones.map((b) => [b.name, b]))
  const nodes = fallenNodes(g, a)
  for (const j of ['hips', 'head', 'elbow1', 'knee-1', 'ankle1']) {
    const expected = nodes[j === 'head' ? 'neck' : j]
    assert.ok(b[j].getWorldPosition(new Vector3()).distanceTo(expected) < 0.116, j)
  }
  const original = m.geometry
  strike(2)
  strike(32)
  strike(64)
  pose()
  const blood = new Blood(new Scene())
  blood.burst(
    g,
    g.events.find((e) => e.remains && e.type === 'sever'),
  )
  assert.ok(blood.spray.length > 0)
  const organs = ['viscera', 'rib-cage'].map((n) => model.getObjectByName(n))
  assert.ok(organs.every((o) => o.visible && o.geometry.index.count > 3000))
  assert.notEqual(m.geometry, original)
  assert.ok(model.getObjectByName('fragment-elbow1'))
  pose(false)
  blood.update(g, false)
  assert.ok(!blood.stains.length && !blood.spray.length)
  assert.equal(m.geometry, original)
  assert.ok(!model.getObjectByName('fragment-elbow1'))
  assert.ok(organs.every((o) => !o.visible))
  pose(true, false)
  assert.ok(organs.every((o) => !o.visible))
  pose()
  assert.ok(organs.every((o) => o.visible))
  const ground = b.hips.position.clone()
  for (let n = 0; n < 16 * 60 && !a.turned; n++) step(1)
  assert.equal(a.turned, true)
  pose()
  assert.ok(ground.distanceTo(b.hips.position) < 0.01)
  assert.ok(!b.receiver.visible)
  for (let i = 0; i < 138; i++) {
    step(1)
    pose()
  }
  assert.ok(b.hips.position.y > 0.6)
  assert.equal(a.lost, 2)
  model.userData.dispose()
})

test('les clients reçoivent la chute puis la conversion sur le même identifiant sans imposer leurs propres dégâts', () => {
  const { a, step, strike } = range()
  const g = createTeam(['rifle', 'rifle'], 71)
  g.actors = [a]
  strike(4)
  strike(abdomen)
  const game = {}
  const receive = () => applyFrame(game, JSON.parse(JSON.stringify(snapshot(g, 0))))
  receive()
  const copy = game.actors[0]
  assert.equal(copy.dead, 1)
  assert.ok(copy.fall.delay)
  assert.equal(copy.lost, 4)
  assert.equal(copy.opened, 32)
  const spoof = readCommand({ lost: 16, turned: true, opened: 96, fall: { delay: 0 } })
  for (const key of ['lost', 'turned', 'opened', 'fall']) assert.equal(spoof[key], undefined)
  step(Math.ceil(a.fall.delay * 60) - 79)
  g.time += 14
  receive()
  assert.equal(game.actors[0], copy)
  assert.ok(copy.turned && copy.revival && !copy.fall)
  assert.equal(copy.lost, 4)
  assert.equal(copy.kind, 'walker')
})

test('une mort par tir à la tête est définitive et la pression de la horde évacue seulement les restes inertes', () => {
  const { a, g, step } = range('rival', undefined, true)
  assert.equal(a.fall.delay, 0)
  const inert = []
  for (let i = 0; i < 16; ++i) {
    const z = spawn(g, 'walker', { x: i, z: -2 })
    wound(g, g.player, z, 165, true, { x: z.x, y: 1.67, z: z.z })
    inert.push(z)
  }
  step(60 * 3)
  assert.ok(!a.turned)
  assert.ok(g.actors.length <= 12)
  assert.ok(g.actors.includes(inert.at(-1)))
  g.actorBudget = g.actors.length + 2
  step(1)
  assert.ok(g.actors.length < 12)
  const next = range()
  next.g.actorBudget = 1
  next.step(210)
  assert.ok(next.g.actors.includes(next.a))
})

test('après un impact au genou, le corps ne tient ni en équilibre assis ni les bottes dans le visage', () => {
  for (let i = 0; i < 16; ++i) {
    const actor = {
      position: { x: 0, y: 0, z: -5 },
      rotation: { y: (i * Math.PI) / 8 },
      scale: fallScale('rival'),
    }
    const options = {
      human: true,
      fall: { side: 1, speed: 0, lost: 0, blow: { x: 0, y: 0.08, z: -1, region: 'leg', side: -1 } },
    }
    const solver = solveFall(actor, options)
    solver.advance(1)
    const { crown, neck } = solver.nodes
    assert.ok(crown.at.y < 0.34)
    for (const s of [-1, 1]) assert.ok(neck.at.distanceTo(solver.nodes['ankle' + s].at) > 0.71)
  }
})
