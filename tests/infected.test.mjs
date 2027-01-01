import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step, traceShot, weapons } from '../src/simulation.mjs'
import { spawn, spawnPack, wound } from '../src/sim-actors.mjs'
import { clear, distance, street } from '../src/sim-space.mjs'
import { objective } from '../src/mission.mjs'

function ticks(g, n, input = {}) {
  for (let i = 0; i < n; i++) step(g, input, 1 / 60)
}

function land(mode) {
  const g = createGame({ mode, seed: 123 })
  g.player.z = -5
  ticks(g, 1, { jump: true })
  ticks(g, 361)
  assert.equal(g.phase, 'ground')
  return g
}

function encounter() {
  const g = land('horde')
  g.actors.length = g.events.length = g.horde = 0
  g.nextPack = Infinity
  return g
}

test('spécialistes en périphérie puis par vagues, nocturnes réservés à la nuit', () => {
  for (const mode of ['classic', 'royale', 'signal', 'horde']) {
    const g = land(mode)
    for (const kind of ['armored', 'sleeper', 'screamer', 'climber']) {
      const first = g.actors.find((a) => a.kind === kind)
      assert.ok(first && Math.abs(first.x) > 10, kind + ' hors de la première avenue')
      assert.ok(clear(first, first, 0, 0, first.radius))
    }
    assert.equal(
      g.actors.some((a) => a.kind === 'nocturnal'),
      mode === 'horde',
    )
    assert.equal(g.rivals, ['signal', 'horde'].includes(mode) ? 0 : 7)
    g.actors.length = g.horde = 0
    g.wave = 3
    spawnPack(g, 50, g.player, 28)
    assert.equal(g.actors.length, 40)
    assert.equal(g.horde, 40)
    assert.equal(
      g.actors.some((a) => a.kind === 'nocturnal'),
      mode === 'horde',
    )
    for (const kind of ['armored', 'sleeper', 'screamer', 'climber'])
      assert.ok(g.actors.some((a) => a.kind === kind))
  }
})

test('le hurlement attire les voisins, réveille les dormeurs et ne crée aucun ennemi', () => {
  const g = encounter()
  const caller = spawn(g, 'screamer', { x: 0, z: -11 })
  const walker = spawn(g, 'walker', { x: 0, z: -40 })
  const near = spawn(g, 'sleeper', { x: 0, z: -28 })
  const far = spawn(g, 'sleeper', { x: 0, z: -60 })
  ticks(g, 30)
  assert.ok(caller.scream > 0 && caller.scream < 1)
  assert.equal(walker.z, -40)
  assert.equal(near.sleep, 1)
  assert.ok(!g.events.some((e) => e.type === 'scream'))
  ticks(g, 120)
  const cries = g.events.filter((e) => e.type === 'scream')
  assert.equal(cries.length, 1)
  assert.deepEqual([cries[0].x, cries[0].z], [0, -11])
  assert.ok(g.events.some((e) => e.type === 'message' && e.text.includes('Hurleur')))
  assert.ok(walker.z > -39)
  assert.equal(caller.scream, 0)
  assert.equal(near.sleep, 0)
  assert.equal(far.sleep, 1)
  assert.equal(g.horde, 4)
  assert.equal(g.player.hp, 100)
  ticks(g, 320)
  assert.equal(walker.rally, null)
  assert.equal(g.events.filter((e) => e.type === 'scream').length, 1)
})

test('abattre le hurleur pendant son inspiration empêche son appel', () => {
  const g = encounter()
  const caller = spawn(g, 'screamer', { x: 0, z: -8 })
  ticks(g, 31)
  assert.ok(caller.scream > 0)
  ticks(g, 1, { fire: true })
  assert.equal(caller.hp, 0)
  ticks(g, 110)
  assert.ok(!g.events.some((e) => e.type === 'scream'))
})

test('aucune usure des plaques, casque fermé derrière et visage découvert devant', () => {
  const g = encounter()
  const a = spawn(g, 'armored', { x: 0, z: -9 })
  a.yaw = Math.PI
  const hp = a.hp
  g.player.pitch = Math.atan2(1.23 - 1.6, 9)
  ticks(g, 1, { fire: true })
  assert.ok(g.events.some((e) => e.zone === 'chest' && e.plated && !e.headshot))
  for (let n = 0; n < 100; n++) wound(g, g.player, a, 100, false, { x: 0, y: 1.28, z: -9 })
  wound(g, g.player, a, 100, true, { x: 0, y: 1.76, z: -9 })
  a.yaw = 0
  wound(g, g.player, a, 100, true, { x: 0, y: 1.6, z: -9 })
  assert.equal(a.hp, hp)
  assert.equal(a.plates, 1)
  assert.equal(a.impact, undefined)
  assert.equal(a.hit, 0)
  assert.equal(a.lost, undefined)
  assert.equal(g.events.filter((e) => e.zone === 'helmet').length, 2)
  a.yaw = Math.PI
  g.player.pitch = 0
  ticks(g, 9, { fire: true })
  assert.equal(a.hp, 0)
  assert.equal(g.player.infectedKills, 1)
  assert.ok(g.events.some((e) => e.type === 'hit' && e.headshot && !e.plated))
})

test('le dormeur est accroupi et inerte jusqu’à un tir ou une présence proche', () => {
  for (const gunfire of [true, false]) {
    const g = encounter()
    const sleeper = spawn(g, 'sleeper', { x: 0, z: -11 })
    ticks(g, 150)
    assert.equal(sleeper.sleep, 1)
    assert.equal(sleeper.z, -11)
    assert.equal(traceShot(g, 0, 0, weapons.rifle), undefined)
    assert.equal(traceShot(g, 0, Math.atan2(0.9 - 1.6, 11), weapons.rifle).headshot, true)
    if (gunfire) ticks(g, 1, { fire: true })
    else g.player.z = -7
    ticks(g, 18)
    assert.ok(sleeper.sleep > 0 && sleeper.sleep < 1)
    assert.equal(sleeper.speed, 0)
    ticks(g, 38)
    assert.equal(sleeper.sleep, 0)
    assert.equal(traceShot(g, 0, 0, weapons.rifle).headshot, true)
    assert.ok(sleeper.z > -11)
  }
})

test('dans Signal, le relais réveille les dormeurs sans exiger de tir du joueur', () => {
  const g = land('signal')
  g.actors.length = g.horde = 0
  const radio = objective(g)
  Object.assign(g.player, { x: radio.x, z: radio.z })
  ticks(g, 1, { use: true })
  assert.ok(g.mission.recovered)
  const relay = objective(g)
  Object.assign(g.player, { x: relay.x, z: relay.z })
  const guard = spawn(g, 'sleeper', street(relay.x, relay.z + 11))
  ticks(g, 12)
  assert.equal(guard.sleep, 1)
  ticks(g, 1, { use: true })
  assert.ok(g.mission.transmitting)
  ticks(g, 45)
  assert.equal(guard.sleep, 0)
  assert.equal(g.outcome, null)
  assert.ok(!g.events.some((e) => e.type === 'shot'))
})

test('le nocturne alterne accélération et récupération à vue', () => {
  const g = encounter()
  const hunter = spawn(g, 'nocturnal', { x: 0, z: -14 })
  ticks(g, 18)
  assert.equal(hunter.dash, 1)
  assert.ok(hunter.speed > 6)
  ticks(g, 78)
  assert.equal(hunter.dash, 0)
  assert.ok(hunter.speed > 0 && hunter.speed < 4)
  assert.equal(g.player.hp, 100)
})

test('le grimpeur franchit barrières et voitures sans attaquer à travers', () => {
  for (const [x, z, from, top] of [
    [-4, -23, -16, 1],
    [7, -24, -14, 1.53],
  ]) {
    const g = encounter()
    Object.assign(g.player, { x, z })
    const climber = spawn(g, 'climber', { x, z: from })
    let above = false
    for (let i = 0; i < 300 && g.player.hp === 100; ++i) {
      ticks(g, 1)
      if (climber.climb > 0) assert.equal(g.player.hp, 100)
      if (!clear(climber, climber, 0, 0)) {
        above = true
        assert.ok(climber.y >= top)
        assert.equal(climber.climb, 1)
      }
    }
    assert.ok(above)
    assert.equal(climber.y, 0)
    assert.ok(distance(climber, g.player) < 2)
    assert.ok(g.player.hp < 100)
  }
})

test('le tir suit la hauteur du grimpeur, qui retombe sur son support', () => {
  const g = encounter()
  Object.assign(g.player, { x: 7, z: -24, yaw: Math.PI })
  const climber = spawn(g, 'climber', { x: 7, z: -14 })
  for (let i = 0; i < 210 && climber.z > -20; i++) ticks(g, 1)
  assert.ok(climber.y >= 1.53)
  assert.equal(traceShot(g, Math.PI, 0, weapons.rifle), undefined)
  g.player.pitch = Math.atan2(climber.y + 1.57 - 1.6, distance(g.player, climber))
  ticks(g, 1, { fire: true })
  assert.equal(climber.hp, 0)
  assert.ok(g.events.some((e) => e.type === 'kill' && e.headshot))
  ticks(g, 50)
  assert.equal(climber.y, 1.53)
})

test('un conteneur haut impose toujours un détour au grimpeur', () => {
  const g = encounter()
  Object.assign(g.player, { x: 10, z: -23 })
  const climber = spawn(g, 'climber', { x: 19, z: -23 })
  // This approach is hidden by a stack. Give the climber a sound to pursue.
  g.noise = { ...g.player, until: g.time + 10 }
  let diverted = false
  for (let i = 0; i < 600 && g.player.hp === 100; ++i) {
    ticks(g, 1)
    if (climber.z < -29 || climber.z > -17) diverted = true
    assert.equal(climber.y, 0)
  }
  assert.ok(diverted)
  assert.ok(g.player.hp < 100)
})
