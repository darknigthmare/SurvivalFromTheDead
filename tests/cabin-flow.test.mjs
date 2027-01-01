import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame } from '../src/simulation.mjs'
import { flightClock } from '../src/flight.mjs'
import { doorway } from '../src/flight-layout.mjs'
import { distance } from '../src/sim-space.mjs'
import { createTeam } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { encode, decode } from '../scripts/relay.mjs'

function tick(g, frames = 1) {
  while (frames--) {
    g.phaseTime += 1 / 60
    flightClock(g, 1 / 60)
  }
}
function release(g, i, z, x = 0) {
  return Object.assign(g.flight.passengers[i], { rescued: true, x, z, seated: 0 })
}
function ready(flight, seed = 1) {
  const g = createGame({ flight, seed })
  g.actors.splice(0)
  return g
}

for (const flight of ['civil', 'aid'])
  test(flight + ' · barrage, repli et réouverture de la file', () => {
    const g = ready(flight)
    const a = release(g, 0, -4.7)
    g.actors.push({ x: 0, z: -5.3, hp: 100 })
    tick(g, 80)
    assert.ok(a.z > -4.33)
    assert.equal(a.flow, 'hold')
    assert.equal(a.goal, 1)
    assert.equal(g.flight.saved, 0)
    assert.ok(g.events.some((e) => e.text?.includes('Dégagez')))
    g.flight.opened = true
    tick(g)
    assert.equal(a.goal, 0)
    assert.equal(g.flight.diverted, 1)
    tick(g, 185)
    assert.equal(g.flight.saved, 1)
    assert.equal(g.player.loot, flight === 'civil' ? 35 : 20)
  })

test('bifurcation pour éviter une file déjà engagée vers la porte 1', () => {
  for (const crowd of [false, true]) {
    const g = ready('civil')
    g.flight.opened = true
    if (crowd) {
      release(g, 1, -7.5)
      release(g, 2, -6.6)
    }
    const a = release(g, 0, -4)
    tick(g)
    assert.equal(a.goal, crowd ? 0 : 1)
    tick(g, 200)
    assert.equal(g.flight.saved, crowd ? 3 : 1)
  }
})

test('jonction de deux files sur Aster · urgence avant le blessé plus proche', () => {
  const g = ready('aid')
  const d = doorway(g.flight, 1)
  const first = release(g, 1, d.z - 0.79)
  const second = release(g, 2, d.z + 0.7)
  tick(g, 4)
  assert.equal(second.flow, 'queue')
  assert.ok(first.speed > 0)
  tick(g, 114)
  assert.equal(g.flight.saved, 2)
  assert.equal(g.flight.transfer.id, first.id)
  assert.equal(g.player.loot, 40)
})

test('porte enfumée, retour à l’allée et dégagement sans traverser les sièges', () => {
  const g = ready('civil', 2)
  const f = g.flight
  const d = doorway(f, 1)
  const a = release(g, 0, d.z, d.x * 0.6)
  a.goal = 1
  f.opened = true
  f.blaze = 0.8
  tick(g, 12)
  assert.equal(a.goal, 0)
  assert.equal(a.z, d.z)
  assert.ok(Math.abs(a.x) < 1)
  for (let n = 0; n < 244; n++) {
    tick(g)
    if (a.z > d.z + 0.35 && a.z < 0.95) assert.ok(Math.abs(a.x) <= 0.34)
  }
  assert.equal(f.saved, 1)
})

test('relève Aster pendant le blocage puis libération des quatre patients sans paiement double', () => {
  const g = createTeam(['rifle', 'smg'], 79, 'aid')
  provision(g, newBase(), [])
  g.actors = [{ x: 0, z: -5.15, hp: 100 }]
  for (const [i, a] of g.flight.passengers.entries()) release(g, i, a.z)
  tick(g, 131)
  const state = decode(encode({ id: 'vol', g })).g
  assert.deepEqual(g.flight.passengers, state.flight.passengers)
  for (const world of [g, state]) {
    world.actors[0].hp = 0
    tick(world, 380)
    assert.equal(world.flight.saved, 4)
    assert.deepEqual(
      world.squad.map((p) => p.loot),
      [80, 80],
    )
  }
  assert.deepEqual(g.flight.transfer, state.flight.transfer)
})

test('la file se resserre sans se traverser puis repart au dégagement', () => {
  const g = ready('civil')
  const people = [-6.5, -5.5, -4.5, -3.5].map((z, i) => release(g, i, z))
  g.actors.push({ x: 0, z: -7.68, hp: 100 })
  for (let k = 0; k < 110; k++) {
    tick(g)
    for (let i = 1; i < 4; i++) assert.ok(distance(people[i], people[i - 1]) > 0.57)
  }
  assert.equal(g.flight.saved, 0)
  g.actors[0].hp = 0
  tick(g, 182)
  assert.equal(g.flight.saved, 4)
})

test('un passager laisse passer la file avant de quitter son siège', () => {
  const g = ready('civil')
  const a = g.flight.passengers[0]
  a.rescued = true
  const b = release(g, 1, a.z)
  g.actors.push({ x: 0, z: a.z - 1.18, hp: 100 })
  tick(g, 42)
  assert.equal(a.flow, 'queue')
  assert.ok(a.seated > 0.5)
  assert.ok(distance(a, b) > 0.58)
  g.actors[0].hp = 0
  tick(g, 390)
  assert.equal(g.flight.saved, 2)
})

test('après extinction la porte 1 reste utilisable sans forcer le déverrouillage de la porte 2', () => {
  const g = ready('aid')
  const a = release(g, 0, -6.8)
  g.flight.blaze = 0.8
  tick(g, 50)
  assert.equal(a.flow, 'hold')
  assert.equal(g.flight.saved, 0)
  g.flight.blaze = 0
  tick(g, 110)
  assert.equal(g.flight.saved, 1)
  assert.equal(g.flight.opened, false)
})

test('bras levés pendant un blocage et retour à la marche', async () => {
  const { createActor } = await import('../src/models-actors.mjs')
  const actor = createActor('passenger', 2)
  const b = actor.children[0].getObjectForDistance(1).skeleton
  const angle = (wait) => {
    actor.userData.animate({ time: 0.1, wait, flow: wait ? 'hold' : 'move' })
    actor.updateMatrixWorld(true)
    assert.ok(b.bones.every((b) => b.matrixWorld.elements.every(Number.isFinite)))
    return b.getBoneByName('arm1').rotation.x
  }
  const start = angle(0)
  assert.ok(angle(0.9) > start + 0.5)
  assert.equal(angle(0), start)
})
