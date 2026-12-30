import test from 'node:test'
import assert from 'node:assert/strict'
import { parkour } from '../src/parkour.mjs'
import { clear, walkingSpace } from '../src/sim-space.mjs'

const dt = 1 / 60
function street(x = 4.6, z = -4.2) {
  return {
    phase: 'ground',
    events: [],
    player: { x, z, y: 0, yaw: 0, sprint: 0, aim: 0, hp: 100, stamina: 100, radius: 0.34 },
  }
}

function finish(g) {
  const p = g.player
  let high = 0
  for (let i = 0; i < 180 && p.parkour?.busy; i++) {
    assert.equal(parkour(g, {}, dt), true)
    assert.ok([p.x, p.y, p.z, p.speed, p.vy].every(Number.isFinite))
    assert.ok(p.y >= 0)
    high = Math.max(p.y, high)
  }
  assert.ok(!p.parkour?.busy)
  assert.ok(clear(p, p, p.y, p.y, p.radius, walkingSpace(g)))
  return high
}

test('la touche de saut franchit une barrière et une voiture puis rend le contrôle au sol', () => {
  for (const g of [street(), street(4.4, -12.8)]) {
    const p = g.player,
      z = p.z
    assert.ok(parkour(g, { jump: true }, dt))
    assert.equal(p.parkour.kind, 'vault')
    const { top } = p.parkour
    assert.ok(finish(g) >= top)
    assert.ok(p.z < z - 1.6)
    assert.equal(p.stamina, 88)
    assert.equal(p.y, 0)
    assert.equal(p.vy, 0)
    assert.equal(g.events.length, 1)
    assert.equal(parkour(g, {}, dt), false)
  }
})

test('escalade, reprise réseau, déplacement sur le toit et réception au pied du conteneur', () => {
  const g = street(-38, -66.2)
  assert.ok(parkour(g, { jump: true }, dt))
  const p = g.player
  assert.equal(p.parkour.kind, 'climb')
  assert.equal(p.stamina, 76)
  for (let i = 0; i < 34; i++) parkour(g, {}, dt)
  const copy = JSON.parse(JSON.stringify(g))
  finish(copy)
  finish(g)
  assert.deepEqual(copy.player, p)
  assert.equal(p.parkour.kind, 'roof')
  assert.equal(p.y, 2.6)
  const start = p.x
  parkour(g, { forward: 1, sprint: true }, dt, 0.09, 0)
  assert.ok(p.x > start && p.sprint > 0)
  for (let i = 0; i < 16 && !p.parkour.busy; i++) parkour(g, {}, dt, 0, 0.08)
  assert.equal(p.parkour.kind, 'drop')
  finish(g)
  assert.equal(p.y, 0)
  assert.ok(p.z > -66.36)
})

test('une réception obstruée annule le saut même en cas de construction tardive', () => {
  const g = street()
  const obstacle = { x: 4.6, z: -5.87, w: 1, d: 0.31, h: 1.75, hp: 150 }
  g.destructibles = [obstacle]
  assert.equal(parkour(g, { jump: true }, dt), false)
  assert.equal(g.player.stamina, 100)
  obstacle.hp = 0
  g.coverVersion = 1
  assert.ok(parkour(g, { jump: true }, dt))
  obstacle.hp = 150
  g.coverVersion++
  finish(g)
  assert.equal(g.player.z, -4.2)
})

test('aucune téléportation depuis un véhicule, une autre zone, en plein saut ou à bout de souffle', () => {
  for (const setup of [{ phase: 'plane' }, { phase: 'metro' }, { vehicle: { kind: 'bike' } }]) {
    const g = Object.assign(street(), setup)
    assert.equal(parkour(g, { jump: true }, dt), false)
  }
  for (const setup of [
    { y: 0.5 },
    { vy: 0.1 },
    { hp: 0 },
    { stamina: 10 },
    { reload: 0.5 },
    { yaw: Math.PI },
  ]) {
    const g = street(-38, -66.2)
    Object.assign(g.player, setup)
    const player = { ...g.player }
    assert.equal(parkour(g, { jump: true }, dt), false)
    assert.deepEqual(g.player, player)
  }
})

test('les blessures ralentissent la prise du rebord et empêchent le sprint sur le toit', () => {
  const g = street(-38, -66.2),
    other = street(-38, -66.2)
  g.player.trauma = { arm: 12, fracture: 4 }
  for (const match of [g, other]) parkour(match, { jump: true }, dt)
  assert.ok(g.player.parkour.duration > other.player.parkour.duration)
  finish(g)
  parkour(g, { sprint: true, forward: 1 }, dt, 0.03, 0)
  assert.equal(g.player.sprint, 0)
})

test('le déplacement au port donne la priorité à l’escalade puis conserve le saut en espace libre', async () => {
  const { createGame, movement } = await import('../src/simulation.mjs')
  const g = createGame({ seed: 164 })
  g.phase = 'ground'
  const p = g.player
  Object.assign(p, { x: -38, z: -66.2 })
  movement(g, { jump: true, forward: 1 }, dt)
  assert.equal(p.parkour.kind, 'climb')
  assert.equal(p.stamina, 76)
  for (let i = 0; i < 80; i++) movement(g, {}, dt)
  assert.equal(p.y, 2.6)
  assert.equal(p.parkour.kind, 'roof')
  for (let i = 0; i < 72; i++) movement(g, { forward: -1 }, dt)
  assert.equal(p.y, 0)
  assert.equal(p.parkour, null)
  p.yaw = Math.PI
  movement(g, { jump: true }, dt)
  assert.ok(p.y > 0 && p.vy > 0)
  assert.equal(p.parkour, null)
})
