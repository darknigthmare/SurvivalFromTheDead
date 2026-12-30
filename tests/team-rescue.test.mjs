import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createTeam, teamStep, readCommand, snapshot } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { exits } from '../src/world-layout.mjs'
import { distance, clear } from '../src/sim-space.mjs'
import { add } from '../src/scavenger-inventory.mjs'
import { spawn } from '../src/sim-actors.mjs'

const tick = (g, n, commands = []) => {
  for (let i = 0; i < n && !g.outcome; i++) teamStep(g, commands)
}
function ground(n = 2) {
  const g = createTeam(Array(n).fill('rifle'), 71)
  g.squad[0].z = -5
  tick(g, 1, [{ jump: true }])
  tick(g, 365)
  assert.equal(g.phase, 'ground')
  g.actors = []
  g.horde = 0
  g.events = []
  g.nextPack = 1e6
  for (const [i, p] of g.squad.entries()) Object.assign(p, { x: 0, z: i * 0.85, yaw: 0 })
  return g
}
function injury(p) {
  Object.assign(p, { hp: 0, down: 18 })
}

test('portage piloté par le serveur avec dépôt et réanimation en deux secondes', () => {
  const g = ground()
  const [a, b] = g.squad
  injury(b)
  const command = readCommand(
    {},
    readCommand({ carry: true, carrySlot: 77, carriedBy: 2, carryPose: 'front' }),
  )
  assert(command.carry)
  assert.equal(command.carrySlot, undefined)
  assert.equal(command.carryPose, undefined)
  tick(g, 1, [command])
  const initial = b.down
  assert.equal(b.carriedBy, 0)
  assert.equal(a.carryPose, 'shoulder')
  tick(g, 120, [{ forward: 1, sprint: true, fire: true, jump: true }])
  assert.equal(a.y, 0)
  assert.ok(Math.abs(a.z + 5.1) < 0.01)
  assert.equal(a.ammo, 30)
  assert(Math.abs(initial - b.down - 1) < 0.001)
  assert.equal(distance(a, b), 0)
  const game = {}
  applyFrame(game, JSON.parse(JSON.stringify(snapshot(g, 0))))
  assert.equal(game.mates[0].dead, 0)
  assert.equal(game.mates[0].carryPose, 'shouldered')
  tick(g, 1, [{ carry: true }])
  assert.equal(b.carriedBy, null)
  assert(distance(a, b) < 2.5)
  assert(clear(a, b, 0.8, 0.8, 0, g))
  tick(g, 1, [{ use: true }])
  tick(g, 119)
  assert.equal(b.hp, 55)
  assert.equal(g.rescues, 1)
})

test('un porteur de passage ne détourne pas un soin en cours sur une autre personne', () => {
  const g = ground(4)
  const [medic, injured, carrier, patient] = g.squad
  injury(injured)
  injury(patient)
  injured.z = 1.8
  carrier.z = -3
  patient.z = -3.6
  tick(g, 1, [{ use: true }, {}, { carry: true }])
  assert.equal(carrier.carryPose, 'shoulder')
  tick(g, 50, [{}, {}, { forward: -1 }])
  assert(distance(carrier, medic) < distance(injured, medic))
  tick(g, 69)
  assert.equal(injured.hp, 55)
  assert.equal(patient.hp, 0)
  assert.equal(patient.carryPose, 'shouldered')
  assert.equal(g.rescues, 1)
})

test('portage impossible à travers un rideau ou en escalade', () => {
  const g = ground()
  const [a, b] = g.squad
  injury(b)
  Object.assign(a, { x: -54, z: 103 })
  Object.assign(b, { x: -54, z: 105 })
  tick(g, 1, [{ carry: true }])
  assert.equal(a.carryPose, null)
  a.z = 105.9
  b.parkour = { top: 1 }
  tick(g, 1, [{ carry: true }])
  assert.equal(a.carryPose, null)
})

test('brancard à deux, vitesse, limite du pivot, perte de porteuse et reprise à l’épaule', () => {
  const g = ground(3)
  const [a, b, c] = g.squad
  injury(b)
  tick(g, 1, [{ carry: true }])
  tick(g, 1, [{}, {}, { carry: true }])
  assert.deepEqual(
    g.squad.map((p) => p.carryPose),
    ['front', 'stretcher', 'rear'],
  )
  const initial = b.down
  tick(g, 120, [{ forward: 1 }, {}, { fire: true, right: 1 }])
  assert.equal(c.ammo, 30)
  assert.ok(Math.abs(a.z + 8.1) < 0.01)
  assert.ok(Math.abs(distance(c, a) - 2.3) < 1e-6)
  assert.ok(Math.abs(distance(a, b) - 1.15) < 1e-6)
  assert.ok(Math.abs(initial - b.down - 0.4) < 1e-6)
  const z = c.z
  tick(g, 1, [{ yaw: Math.PI }])
  assert(Math.abs(z - c.z) < 0.01)
  c.disconnected = true
  tick(g, 1)
  assert(g.squad.every((p) => !p.carryPose))
  assert.equal(b.down > 0, true)
  tick(g, 1, [{ carry: true }])
  assert.equal(a.carryPose, 'shoulder')
  a.hp = 0
  tick(g, 1)
  assert(g.squad.every((p) => !p.carryPose))
  assert.ok(b.down > 0)
})

test('le brancard ne traverse pas un obstacle même en reculant', () => {
  const g = ground(3)
  const [p, q, r] = g.squad
  injury(q)
  Object.assign(p, { x: -54, z: 100 })
  Object.assign(q, { x: -54, z: 101 })
  Object.assign(r, { x: -54, z: 102 })
  tick(g, 1, [{ carry: true }, {}, { carry: true }])
  tick(g, 130, [{ forward: -1 }])
  assert.equal(q.carryPose, 'stretcher')
  assert(r.z < 103.6)
  assert(clear(p, r, 0, 0, 0.33, g))
  assert.ok(Math.abs(distance(r, p) - 2.3) < 1e-6)
})

test('un équipier porté peut évacuer si les porteurs tiennent la zone huit secondes', () => {
  const g = ground()
  const [a, b] = g.squad
  injury(b)
  Object.assign(a, { x: exits[0].x, z: exits[0].z })
  Object.assign(b, { x: a.x + 1, z: a.z })
  tick(g, 1, [{ carry: true }])
  tick(g, 1, [{ use: true }])
  g.actors = []
  assert(g.extraction)
  tick(g, 478)
  assert(!g.outcome)
  tick(g, 1)
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.rescues, 1)
  assert(b.down > 0)
})

test('la pose simultanée d’une barricade ne dépense qu’un lot et préserve le propriétaire', () => {
  const g = ground()
  const [a, b] = g.squad
  b.z = a.z
  for (const p of g.squad) add(p.raid.bag, 'parts', 3)
  tick(g, 1, [{ build: true }, { build: true }])
  assert.equal(g.destructibles.filter((c) => c.built).length, 1)
  assert.equal(a.raid.bag.items.parts, undefined)
  assert.equal(b.raid.bag.items.parts, 3)
  assert(snapshot(g, b.slot).events.some((e) => e.text?.startsWith('Dégagez')))
  assert(!snapshot(g, a.slot).events.some((e) => e.text?.startsWith('Dégagez')))
})

test('un équipier ne peut pas bâtir en portant un blessé', () => {
  const g = ground()
  const [a, b] = g.squad
  add(a.raid.bag, 'parts', 3)
  injury(b)
  tick(g, 1, [{ carry: true, build: true }])
  assert.equal(a.raid.bag.items.parts, 3)
  assert(!g.destructibles.some((c) => c.built))
})

test('les tableaux d’état contiennent les blessures des infectés et laissent les cibles au serveur', () => {
  const g = ground()
  const a = spawn(g, 'walker', { x: 0, z: -5 })
  Object.assign(a, { lost: 2, severAt: 15, sever: 2, target: g.player })
  const body = snapshot(g, 0).actors[0]
  assert.deepEqual([body.lost, body.severAt, body.sever], [2, 15, 2])
  assert(!('target' in body))
})
