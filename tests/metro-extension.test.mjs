import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { applyFrame } from '../src/online.mjs'
import { descend } from '../src/metro.mjs'
import { metroStops, platform, terminal, gangway, rearOffset, tunnels } from '../src/metro-layout.mjs'
import { clear, street, distance } from '../src/sim-space.mjs'

const dt = 1 / 60
function visit(team = false) {
  const g = team ? createTeam(['rifle', 'rifle'], 27) : createGame({ seed: 27 })
  deploy(g)
  land(g)
  if (team) provision(g, newBase(), [])
  descend(g, metroStops[0])
  for (const p of g.squad ?? [g.player]) Object.assign(p, { x: -54, y: 0, z: 5.74 })
  g.actors = []
  g.horde = 0
  return g
}
function walk(g, x, z) {
  const p = g.player
  for (let i = 0; i < 650; ++i) {
    if (distance(p, { x, z }) < 0.1) return
    assert(!g.outcome)
    p.yaw = Math.atan2(p.x - x, p.z - z)
    step(g, { forward: 1, sprint: true }, dt)
  }
  assert.fail('Obstacle en ' + p.x + ',' + p.z)
}
test('Joliette-Basse, deux tunnels et une réserve facultative sans impasse', () => {
  for (const x of tunnels) {
    const g = visit()
    Object.assign(g.player, { x, z: 6.6 })
    walk(g, x, 18)
    assert.equal(g.actors.length, 5)
    assert.equal(g.crates.length, 12)
    for (const o of [...g.actors, ...g.crates]) {
      assert(clear(o, o, 0, 0, o.radius || 0.34, g))
      assert(distance(street(o.x, o.z, g), o) < 1.15)
    }
    g.actors = []
    g.horde = 0
    walk(g, x, 33.25)
    walk(g, 0, 33.25)
    walk(g, 0, 38.5)
    assert.match(g.prompt.text, /Groupe auxiliaire/)
    step(g, { use: true }, dt)
    assert(g.metro.power && g.metro.backup)
    assert.equal(g.crates.length, 14)
    walk(g, -3.4, 39)
    step(g, { use: true }, dt)
    const reward = g.player.loot
    assert(reward > 0)
    walk(g, -3.4, 33.25)
    walk(g, -x, 33.25)
    walk(g, -x, 6.65)
    const stop = metroStops[0]
    Object.assign(g.player, { x: stop.lift.x, z: 7.7 })
    step(g, { use: true }, dt)
    assert.equal(g.phase, 'ground')
    step(g, { use: true }, dt)
    assert(g.metro.power)
    Object.assign(g.player, { x: -3.4, z: 39 })
    step(g, { use: true }, dt)
    assert.equal(g.player.loot, reward)
    assert.equal(g.actors.length, 0)
  }
})
test('la réserve de Joliette reste commune après la migration du serveur', () => {
  let g = visit(true)
  for (const p of g.squad) Object.assign(p, { x: 0, z: 38.65 })
  teamStep(g, [{ use: true }, { use: true }])
  assert.equal(g.crates.length, 14)
  g = decode(encode({ id: 'gare', g })).g
  assert(g.metro.backup)
  for (const p of g.squad) Object.assign(p, { x: 3.4, z: 39 })
  teamStep(g, [{ use: true }, { use: true }])
  assert.equal(g.squad[0].trauma.doses + g.squad[1].trauma.doses, 1)
  assert(snapshot(g, 1).metro.backup)
})
function train(team) {
  const g = visit(team)
  for (const p of g.squad ?? [g.player]) Object.assign(p, { x: terminal.x, z: terminal.z })
  g.metro.power = true
  g.metro.clock = 12
  if (team) teamStep(g, [{ use: true }])
  else step(g, { use: true }, dt)
  assert(g.metro.aboard)
  return g
}
test('rame solo, combat et traversée physique du sas jusqu’au fret avant extraction', () => {
  const g = train(false)
  const p = g.player
  const destination = { x: terminal.x + rearOffset, z: platform.rail }
  assert(!clear(p, destination, 1.6, 1.6, 0, g))
  for (let i = 0; i < 32; ++i) step(g, { aim: true, fire: true }, dt)
  assert.equal(p.kills, 1)
  walk(g, gangway.x + 0.77, platform.rail)
  assert.match(g.prompt.text, /sas/)
  step(g, { use: true }, dt)
  assert(g.metro.linked)
  assert(clear(p, destination, 1.6, 1.6, 0, g))
  assert(distance(street(destination.x, destination.z, g), destination) < 0.5)
  for (let i = 0; i < 30; ++i) step(g, { aim: true, fire: true }, dt)
  assert.equal(p.kills, 2)
  walk(g, destination.x, destination.z)
  step(g, { use: true }, dt)
  assert(p.loot > 0)
  for (let i = 0; i < 480; ++i) step(g, {}, dt)
  assert.equal(g.outcome, 'extracted')
})
test('sas en escouade, une ouverture commune, collisions et reprise dans la seconde voiture', () => {
  let g = train(true)
  for (const p of g.squad) Object.assign(p, { x: gangway.x + 1, z: platform.rail, yaw: Math.PI / 2 })
  teamStep(g, [{ use: true }, { use: true }])
  assert.equal(g.crates.length, 1)
  assert.equal(g.actors.length, 3)
  const view = {}
  applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, 1))))
  assert(view.metro.linked)
  assert.equal(g.metro.space, view.metro.space)
  g.actors = []
  g.horde = 0
  for (let i = 0; i < 165; ++i) teamStep(g, [{ forward: 1, sprint: true }])
  assert(g.squad[0].x < terminal.x + rearOffset / 2)
  g = decode(encode({ id: 'sas', g })).g
  assert(g.metro.linked)
  assert(clear(g.squad[0], g.squad[1], 1, 1, 0, g))
  for (let i = 0; i < 360; ++i) teamStep(g)
  assert.equal(g.outcome, 'extracted')
})
