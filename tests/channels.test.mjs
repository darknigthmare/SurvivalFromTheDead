import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { channels, helpContact, followContact, rescuePoint } from '../src/channels.mjs'
import { profile, record, claim, contracts } from '../src/profile.mjs'
import { distance } from '../src/sim-space.mjs'
import { canExtract } from '../src/mission.mjs'
import { fieldHooks } from '../src/vehicles.mjs'

function start(mode, channel = 0) {
  const g = createGame({ mode, channel, seed: 3, hooks: fieldHooks() })
  deploy(g)
  land(g)
  assert.equal(g.rivals, 0)
  assert.ok(!canExtract(g))
  g.actors.length = 0
  return g
}
test('Sauvetage · les sept contacts franchissent leurs itinéraires à pied, le témoignage reste lié à une extraction', (t) => {
  const p = profile()
  for (const contact of channels) {
    const g = start('rescue', contact.index)
    const ally = rescuePoint(g)
    assert.ok(ally)
    Object.assign(g.player, { x: ally.x, z: ally.z })
    step(g, { use: true }, 1 / 60)
    assert.equal(g.sos.phase, 'escort', contact.faction)
    const dest = rescuePoint(g)
    Object.assign(g.player, { x: dest.x, z: dest.z })
    g.actors.length = 0
    for (let i = 0; i < 3500; i++) {
      g.time += 1 / 60
      followContact(g, 1 / 60)
      if (g.sos.phase === 'saved') break
    }
    assert.ok(distance(dest, ally) <= 5, JSON.stringify([contact.faction, dest, ally]))
    assert.equal(g.sos.phase, 'saved')
    assert.ok(canExtract(g))
    t.diagnostic(contact.name + ' · ' + g.time.toFixed(2) + ' s sans combat')
    g.outcome = 'extracted'
    record(p, g)
    record(p, g)
    assert.equal(p.reports, contact.index + 1)
    assert.ok(profile(p).intel.includes(contact.index))
  }
  const id = contracts.findIndex((c) => c[2] === 'reports' && c[3] === 7)
  const before = p.credits
  claim(p, id)
  claim(p, id)
  assert.equal(p.credits, before + 950)
})
test('SOS · réanimation au contact et perte du témoignage après une mort', () => {
  const p = profile()
  const g = start('rescue')
  const a = rescuePoint(g)
  Object.assign(g.player, { x: a.x, z: a.z })
  helpContact(g, { use: true })
  g.actors = [{ ...a, kind: 'walker' }]
  for (let i = 0; i < 380; i++) {
    g.time += 1 / 60
    followContact(g, 1 / 60)
  }
  assert.equal(a.hp, 0)
  assert.equal(rescuePoint(g), a)
  helpContact(g, { use: true })
  assert.equal(a.hp, 55)
  g.outcome = 'dead'
  g.sos.phase = 'saved'
  record(p, g)
  assert.equal(p.reports, 0)
})
test('Sans répit · la quatrième vague permet le départ, la cinquième libère un blindé lourd', () => {
  const g = start('endless')
  const stock = g.crates.length
  for (let i = 2; i <= 5; i++) {
    g.actors.length = 0
    g.phaseTime = g.nextPack
    step(g, {}, 1 / 60)
    assert.ok(!g.outcome)
    assert.equal(canExtract(g), i >= 4)
    assert.equal(g.portWave, i)
  }
  assert.equal(g.crates.length, stock + 2)
  assert.ok(g.actors.some((a) => a.hp > 400))
  const p = profile()
  g.outcome = 'dead'
  record(p, g)
  assert.equal(p.bestWave, 5)
})

test('La mutation n’affecte que le mode dédié. Les griffes, le cri et les cibles respectent le camp choisi', () => {
  const p = profile({ mode: 'infected', vest: true, kit: true })
  const g = createGame({ mode: p.mode, seed: 17 })
  assert.equal(g.turned, undefined)
  deploy(g)
  land(g)
  assert.equal(g.turned, true)
  assert.equal(canExtract(g), false)
  const one = g.actors.find((a) => a.kind === 'rival')
  const walker = g.actors.find((a) => a.kind === 'walker')
  g.actors = [one, walker]
  g.rivals = 1
  Object.assign(g.player, { x: 0, z: 0, yaw: 0 })
  Object.assign(one, { x: 0, z: -2, armor: 0, hp: 110, cooldown: 20 })
  Object.assign(walker, { x: 1, z: 0, cooldown: 20 })
  step(g, { fire: true, aim: true }, 1 / 60)
  assert.equal(one.hp, 42)
  assert.ok(walker.rally)
  assert.notEqual(walker.target, g.player)
  assert.equal(g.player.ammo, 0)
  for (let i = 0; i < 80 && !g.outcome; i++) step(g, { fire: true }, 1 / 60)
  assert.equal(g.outcome, 'victory')
  assert.equal(g.player.rivalKills, 1)
  assert.equal(g.player.loot, 0)
})
test('Ground Zero laisse les achats au refuge et démarre sans munitions', () => {
  const p = profile({ mode: 'zero', vest: true, kit: true })
  const g = createGame({ mode: p.mode })
  assert.deepEqual([g.player.ammo, g.player.reserve, g.player.armor, g.player.medkits], [0, 0, 0, 0])
  assert.deepEqual(g.raid.bag.items, {})
})

import { wound } from '../src/sim-damage.mjs'
import { controlRelay } from '../src/factions.mjs'
test('Guerre de factions · alliés protégés, poste contesté et capture cumulée', () => {
  const g = createGame({ mode: 'factions', seed: 3, hooks: fieldHooks() })
  deploy(g)
  land(g)
  assert.equal(g.actors.filter((a) => a.side === 1).length, 3)
  assert.equal(g.actors.filter((a) => a.side === 2).length, 4)
  const ally = g.actors.find((a) => a.side === 1)
  const red = g.actors.find((a) => a.side === 2)
  const before = ally.hp
  wound(g, g.player, ally, 300)
  assert.equal(ally.hp, before)
  assert.equal(canExtract(g), false)
  const { x, z } = g.war.position
  Object.assign(g.player, { x, z })
  controlRelay(g, 12)
  assert.equal(g.war.blue, 12)
  Object.assign(red, { x, z })
  controlRelay(g, 25)
  assert.equal(g.war.blue, 12)
  assert.equal(g.war.status, 'disputé')
  red.x += 20
  assert.equal(controlRelay(g, 13), 'victory')
})
test('Guerre de factions · élimination de la patrouille adverse ou prise par Black Meridian', () => {
  const g = createGame({ mode: 'factions', seed: 17 })
  deploy(g)
  land(g)
  const red = g.actors.filter((a) => a.side === 2)
  Object.assign(red[0], { x: g.war.position.x, z: g.war.position.z })
  assert.equal(controlRelay(g, 25), 'dead')
  for (const a of red) wound(g, g.player, a, 999)
  assert.equal(controlRelay(g, 0.1), 'victory')
})
