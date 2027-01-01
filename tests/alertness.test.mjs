import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { Blood } from '../src/blood.mjs'
import { bloodContact, ceiling } from '../src/blood-contact.mjs'
import { createGame, deploy, land, traceShot, weapons } from '../src/simulation.mjs'
import { createActor } from '../src/models.mjs'
import { updateActors, spawn, wound } from '../src/sim-actors.mjs'
import { distance } from '../src/sim-space.mjs'
import { protectedZone } from '../src/combat-armor.mjs'
const tick = (g, n) => {
  for (let i = 0; i < n; i++) {
    g.time += 1 / 60
    updateActors(g, 1 / 60)
  }
}
function match() {
  const g = createGame({ mode: 'classic', seed: 543 })
  deploy(g)
  land(g)
  g.actors = []
  g.horde = 0
  g.vehicles = []
  g.destructibles = []
  g.events = []
  g.coverVersion++
  g.front = null
  Object.assign(g.player, { x: 0, z: 0 })
  return g
}
test('Dos tourné, attente, réaction graduelle au bruit puis retour au calme loin de la piste', () => {
  const g = match()
  const a = spawn(g, 'walker', { x: 0, z: -14 })
  tick(g, 85)
  assert.equal(a.latent, 1)
  assert.equal(a.z, -14)
  a.think = 0
  g.noise = { x: 0, z: 0, until: g.time + 1 }
  tick(g, 3)
  assert.ok(a.alert > 0 && a.alert < 0.5)
  tick(g, 60)
  assert.ok(a.z > -13 && a.alert === 1)
  g.player.z = 62
  tick(g, 420)
  assert.equal(a.latent, 1)
  assert.equal(a.speed, 0)
})
for (const width of [1.01, 1.56, 2.94]) {
  test('Couloir de ' + width + ' m · ordre de passage, épaules et fermeture du battant', () => {
    const g = match()
    for (const s of [-1, 1])
      g.destructibles.push({ x: (s * (width + 0.2)) / 2, z: -4, w: 0.2, d: 12, h: 2.6, hp: 500 })
    const a = spawn(g, 'walker', { x: 0, z: -4 })
    const b = spawn(g, 'runner', { x: 0, z: -5.5 })
    Object.assign(a, { yaw: Math.PI, think: 0, pace: 1.55 })
    Object.assign(b, { yaw: Math.PI, think: 0, pace: 4 })
    let away = 0,
      dist = 1000
    for (let i = 0; i < 75; i++) {
      tick(g, 1)
      away = Math.max(away, Math.abs(b.x))
      dist = Math.min(dist, distance(a, b))
      for (const actor of [a, b]) assert.ok(Math.abs(actor.x) + actor.radius <= width * 0.5 + 1e-6)
    }
    assert.ok(dist >= a.radius + b.radius - 0.015, dist)
    if (width > 2) assert.ok(away > 0.59, away)
    else assert.ok(a.z > b.z)
    const z = Math.max(a.z, b.z) + 0.49
    const door = { kind: 'shutter', x: 0, z, w: width, d: 0.16, h: 2.5, hp: 3000 }
    g.destructibles.push(door)
    g.coverVersion++
    tick(g, 47)
    assert.ok(a.z < z && b.z < z)
  })
}
test('Cuirasse militaire · face, nuque, flanc, protection dorsale et frontale', () => {
  for (const kind of ['armored', 'brute']) {
    const g = match(),
      p = g.player,
      a = spawn(g, kind, { x: 0, z: -5 })
    const point = { x: 0, y: a.height * 0.68, z: -5 }
    const hp = a.hp
    for (const [yaw, name] of [
      [0, 'back'],
      [Math.PI, 'chest'],
    ]) {
      a.yaw = yaw
      assert.equal(protectedZone(a, p, point), name)
      wound(g, p, a, 200, false, point)
      assert.equal(a.hp, hp)
      assert.equal(a.tissue, undefined)
      assert.equal(a.stagger, undefined)
      assert.equal(a.pushZ, undefined)
      assert.equal(g.events.at(-1).zone, name)
    }
    assert.equal(protectedZone(a, p, { ...point, x: 0.27 }), null)
    assert.equal(protectedZone(a, p, { ...point, y: a.height * 0.83 }), null)
    a.yaw = Math.PI / 2
    wound(g, p, a, 13, false, point)
    assert.equal(a.hp, hp - 13)
  }
})
test('Têtes et chevilles raccordées aux postures de repos et aux tirs en plongée', () => {
  const g = match()
  const a = spawn(g, 'walker', { x: 0, z: -5 })
  Object.assign(a, { rest: 'floor', height: 0.486, rise: 0 })
  const aim = (y, z) => traceShot(g, 0, Math.atan2(y - 1.6, z), weapons.rifle)
  assert.equal(aim(0.4, 4.35).headshot, true)
  assert.equal(aim(1.6, 5), undefined)
  Object.assign(a, { rest: 'seat', height: 1.285 })
  assert.equal(aim(1.15, 5.19).headshot, true)
  const actor = createActor('walker', 5)
  actor.userData.animate({ time: 1, rest: 'seat' })
  actor.updateMatrixWorld(true)
  for (const s of [-1, 1]) {
    const ankle = actor.getObjectByName('ankle' + s).getWorldPosition(new Vector3())
    assert.ok(ankle.y > 0.101 && ankle.y < 0.137, ankle.y)
  }
  for (const rest of ['seat', 'floor'])
    for (const fps of [30, 60, 120]) {
      let previous
      for (let i = 0; i <= fps * 2; i++) {
        actor.userData.animate({ time: i / fps, rest, rise: i / (fps * 2) })
        actor.updateMatrixWorld(true)
        const now = actor.getObjectByName('hand1').getWorldPosition(new Vector3())
        if (previous) assert.ok(previous.distanceTo(now) < 0.16, rest + ' ' + i)
        previous = now
      }
    }
  actor.userData.dispose()
})
test('Perte croisée bras et jambe · ramper, prendre appui puis relâcher le membre intact', () => {
  for (const side of [-1, 1]) {
    const g = match(),
      p = g.player
    const a = spawn(g, 'brute', { x: 0, z: -4 })
    wound(g, p, a, 65, false, { x: side * 0.29, y: 1.21, z: -4 })
    wound(g, p, a, 65, false, { x: -side * 0.12, y: 0.27, z: -4 })
    assert.ok(a.crawling)
    a.pushX = a.pushZ = 0
    a.yaw = Math.PI
    g.destructibles.push({ x: side * 0.56, z: -3, w: 0.15, d: 4, h: 0.65, hp: 500 })
    g.coverVersion++
    tick(g, 45)
    assert.equal(a.crawl, 1)
    assert.ok(a.height < 0.74)
    assert.equal(a.brace, -side)
    assert.ok(!traceShot(g, 0, 0, weapons.rifle))
    g.destructibles = []
    g.coverVersion++
    tick(g, 16)
    assert.equal(a.brace, 0)
    assert.ok(a.z > -4)
  }
})
test('Traces au premier contact · plafond, deux panneaux, dessus, eau et suspension du rendu', () => {
  const drop = () => ({
    x: 0,
    y: 1.25,
    z: 0,
    dx: 0,
    dy: 1,
    dz: 4,
    flight: 0.7,
    r: 0.02,
    color: 0x771110,
    t: 0,
  })
  const box = (z) => ({ left: -2, right: 2, back: z, front: z + 0.035, height: 2 })
  const front = box(0.5),
    rear = box(1.2)
  const g = match(),
    b = new Blood(new Scene())
  const wall = drop()
  front.panel = { id: 1, hp: 25 }
  g.destructibles = [front.panel]
  assert.equal(bloodContact(wall, [rear, front]).nz, -1)
  assert.equal(wall.flight, 0.125)
  const up = { ...drop(), dy: 6 }
  assert.equal(bloodContact(up, [], ceiling({ phase: 'plane' }, 0, 0)).ny, -1)
  const top = { ...drop(), dz: 1 }
  assert.equal(bloodContact(top, [{ ...front, back: 0.1, front: 2, height: 0.6 }]).ny, 1)
  Object.assign(b, { phase: g.phase, spray: [wall, up] })
  g.time = 1
  b.update(g, true)
  assert.equal(b.stains.length, 2)
  g.destructibles[0].open = true
  b.update(g, true)
  assert.equal(b.stains.length, 1)
  b.burst(g, { kind: 'walker', x: 0, y: 1, z: -82, fatal: true })
  assert.equal(b.spray.length, 0)
  b.update(g, false)
  assert.equal(b.marks.count, 0)
})
