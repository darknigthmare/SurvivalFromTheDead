import test from 'node:test'
import assert from 'node:assert/strict'
import { berths, pilot, steering, canSail, blackBox, cargoValue, waters } from '../src/crossing.mjs'
import { createGame, land, deploy, interact, step } from '../src/simulation.mjs'
import { distance, clear } from '../src/sim-space.mjs'
import { frequencies } from '../src/field-report.mjs'
import { lastBag, readIdentity } from '../src/identity.mjs'
import { exits } from '../src/world-layout.mjs'

function embark(mode = 'classic') {
  const g = createGame({ mode, seed: 41 })
  deploy(g)
  land(g)
  g.actors = []
  g.nextPack = 1e6
  Object.assign(g.player, { x: pilot.x, z: pilot.z })
  if (mode === 'classic') assert(frequencies(g).some((a) => a.point === pilot))
  step(g, { use: true }, 1 / 60)
  assert.ok(g.crossing, g.prompt?.text)
  assert.ok(!g.extraction)
  return g
}
// Same engine inputs as a gamepad. Throttle is cut with enough space
// for the measured stopping distance plus five metres at each arrival.
function drive(g, target, stop, hz = 60) {
  for (let i = 0; i < hz * 55; i++) {
    const q = g.crossing
    if (stop(q)) return
    const gap = distance(q, target),
      delta = steering(q, target)
    const right = Math.max(-1, Math.min(1, -delta * 3.1))
    const forward = Math.abs(delta) > 0.28 ? 0 : gap > (q.speed * q.speed) / 12.4 + 5 ? 1 : 0
    step(g, { forward, right }, 1 / hz)
  }
  assert.fail(JSON.stringify(g.crossing))
}
function recover(g, hz) {
  const q = g.crossing
  drive(g, blackBox, (q) => q.engine === 'failed', hz)
  assert.ok(distance(q, berths[0]) >= 62)
  step(g, { use: true, forward: 1 }, 1 / hz)
  assert.equal(q.engine, 'failed')
  for (let i = 0; i < 4 * hz; i++) step(g, { forward: 1 }, 1 / hz)
  assert.equal(q.speed, 0)
  step(g, { use: true }, 1 / hz)
  assert.equal(q.engine, 'repair')
  for (let i = 0; i < 4 * hz; i++) step(g, {}, 1 / hz)
  assert.equal(q.engine, 'fixed')
  drive(g, blackBox, (q) => distance(q, blackBox) < 10 && q.speed < 2, hz)
  step(g, { use: true }, 1 / hz)
  assert.equal(q.stage, 'in')
  assert.equal(g.player.loot, 0)
}
for (const [i, dock] of berths.entries())
  test('Vedette · panne, réamorçage, balise et retour par ' + dock.name, (t) => {
    const g = embark()
    const hz = i ? 30 : 60
    recover(g, hz)
    drive(g, dock, (q) => distance(q, dock) < 10 && q.speed < 2, hz)
    step(g, { use: true }, 1 / hz)
    assert.equal(g.crossing, null)
    assert.equal(g.mission.sailed?.dock, dock.name)
    assert.equal(distance(g.player, dock.land), 0)
    assert.ok(clear(g.player, g.player, 0, 0, 0.37, g))
    assert.ok(!canSail(g))
    assert.equal(g.outcome, null)
    assert.equal(g.player.loot, cargoValue)
    assert.equal(g.match.players[0].loot, cargoValue)
    for (let j = 0; j < 3; j++) step(g, { use: true }, 1 / hz)
    assert.equal(g.player.loot, cargoValue)
    assert.equal(g.match.players[0].loot, cargoValue)
    assert.equal(g.crossing, null)
    const exit = exits.find((e) => e.kind === 'boat')
    Object.assign(g.player, { x: exit.x, z: exit.z })
    interact(g, { use: true })
    assert.equal(g.extraction?.exit, exit)
    for (let j = 0; j < hz * 11 && !g.outcome; j++) step(g, {}, 1 / hz)
    assert.equal(g.outcome, 'extracted')
    t.diagnostic(JSON.stringify(g.mission.sailed))
  })
test('Vedette · SOS confirmé après récupération, aucune récompense, nouvelle tentative disponible', () => {
  const g = embark()
  recover(g, 60)
  step(g, { jump: true }, 1 / 60)
  assert.ok(!g.crossing.towing)
  for (let i = 0; i < 220; i++) step(g, {}, 1 / 60)
  assert.ok(!g.crossing.warning)
  step(g, { jump: true }, 1 / 60)
  step(g, { jump: true }, 1 / 60)
  assert.ok(g.crossing.towing)
  for (let i = 0; i < 363; i++) step(g, {}, 1 / 60)
  assert.equal(g.player.loot, 0)
  assert.equal(g.match.players[0].loot, 0)
  assert.equal(g.crossing, null)
  assert.equal(distance(g.player, pilot), 0)
  assert.ok(canSail(g))
  step(g, { use: true }, 1 / 60)
  assert.equal(g.crossing.stage, 'out')
})
test('Vedette · enveloppe côtière, commande de secours et exclusions des autres missions', () => {
  const g = embark('zero')
  for (let i = 0; i < 280; i++) step(g, { forward: -1 }, 1 / 60)
  assert.equal(g.crossing.z, waters.maxZ)
  assert.ok(g.crossing.wall)
  step(g, { jump: true }, 1 / 60)
  step(g, { jump: true }, 1 / 60)
  for (let i = 0; i < 365; i++) step(g, {}, 1 / 60)
  assert.equal(g.crossing, null)
  for (const x of [
    { mode: 'coop' },
    { duel: {} },
    { war: {} },
    { extraction: {} },
    { net: {} },
    { squad: [] },
    { phase: 'plane' },
  ])
    assert.ok(!canSail({ ...g, ...x }))
})

test('Identité · sac sur le nouveau quai et signal de retour à terre en cas de décès en mer', () => {
  const g = embark()
  recover(g, 60)
  g.player.hp = 0
  g.player.loot = 17
  step(g, {}, 1 / 60)
  assert.equal(g.outcome, 'dead')
  const bag = lastBag(g)
  assert.equal(distance(bag, pilot), 0)
  assert.equal(bag.cash, 17)
  assert.equal(g.mission.sailed, undefined)
  const east = berths[1].land
  assert.equal(distance(readIdentity({ ...bag, ...east }), east), 0)
  assert.ok(readIdentity({ ...bag, x: -147, z: 17 }))
  assert.equal(readIdentity({ ...bag, ...blackBox }), null)
})
