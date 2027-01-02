import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step, pickup } from '../src/simulation.mjs'
import { placeCrate } from '../src/sim-supplies.mjs'
import { previewCase, salvage, readSelection } from '../src/salvage.mjs'
import { createTeam, teamStep, snapshot, readCommand } from '../src/team.mjs'
import { add, weight } from '../src/scavenger-inventory.mjs'
import { newStash, settleRaid, saveStash, loadStash } from '../src/scavenger-raid.mjs'
import { largePacket } from '../scripts/large-packet.mjs'
import { unpackFormation } from '../src/team-patch.mjs'
import { applyFrame } from '../src/online.mjs'
import { decode, encode } from '../scripts/relay.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { workshops } from '../src/outer-port.mjs'
import { createCrate } from '../src/models.mjs'

const scene = (online = false) => {
  const g = online ? createTeam(['rifle', 'rifle'], 71) : createGame({ seed: 42 })
  if (online) {
    provision(g, newBase(), ['gate', 'gate'])
    g.squad[0].z = -5
    teamStep(g, [{ jump: true }])
    for (let i = 0; i < 365; i++) teamStep(g)
  } else {
    deploy(g)
    land(g)
  }
  Object.assign(g, { actors: [], nextPack: 1e6, postsSeen: 7, horde: 0, crates: [], events: [] })
  for (const [i, p] of (g.squad ?? [g.player]).entries()) Object.assign(p, { x: i * 0.82, z: -3, yaw: 0 })
  placeCrate(g, 'medical', { x: 0, z: -4.6 })
  const c = g.crates[0]
  return { g, c, order: { id: c.id, rev: 0, cash: false, counts: [0, 1, 0, 0, 0, 0] } }
}
test('Fouille · dépôt, reste, antidote et règlement unique de la sortie', () => {
  const { g, c, order } = scene()
  const { bag } = g.raid
  const doses = g.player.trauma.doses
  assert.ok(add(bag, 'food', 1))
  order.counts[3] = -1
  step(g, { salvage: order }, 1 / 60)
  assert.deepEqual(bag.items, { medkit: 1 })
  assert.deepEqual(c.bag.items, { medkit: 1, food: 2, bandage: 2, alcohol: 1 })
  assert.equal(g.player.loot, 0)
  assert.equal(c.rev, 1)
  assert.equal(salvage(g, order), false)
  assert.ok(salvage(g, { ...order, rev: 1, cash: true, counts: Array(6).fill(0) }))
  assert.equal(g.player.loot, 25)
  assert.equal(g.player.trauma.doses, doses + 1)
  assert.equal(c.cash, 0)
  pickup(g, c)
  assert.equal(g.match.players[0].loot, 25)
  assert.equal(g.player.trauma.doses, doses + 1)
  assert.ok(!g.crates.includes(c))
  const stash = settleRaid(g.raid, newStash(), 'extracted')
  assert.deepEqual(stash.items, { medkit: 2, food: 2, bandage: 2, alcohol: 1 })
  assert.equal(settleRaid(g.raid, stash, 'extracted'), null)
  const store = new Map()
  saveStash({ setItem: (k, v) => store.set(k, v) }, stash)
  assert.deepEqual(loadStash({ getItem: (k) => store.get(k) }), stash)
})
test('Fouille · les deux capacités sont vérifiées avant d’engager les pièces ou le portefeuille', () => {
  const { g, c, order } = scene()
  const bag = g.raid.bag
  assert.ok(add(bag, 'parts', 50))
  order.cash = true
  assert.equal(salvage(g, order), false)
  assert.equal(c.cash, 25)
  assert.ok(Math.abs(weight(bag) - 15) < 1e-8)
  order.counts[5] = -3
  c.bag.capacity = 2.2
  assert.equal(salvage(g, order), false)
  assert.equal(c.cash, 25)
  order.counts[5] = -2
  assert.ok(salvage(g, order))
  assert.ok(Math.abs(weight(bag) - 15) < 1e-8)
  assert.equal(bag.items.parts, 48)
  assert.equal(c.bag.items.parts, 2)
  assert.equal(g.noise.radius, 0.71)
  assert.deepEqual(settleRaid(g.raid, newStash(), 'dead').items, {})
})
test('Fouille · rideau fermé, blessé à terre, requêtes incohérentes et contenu indisponible', () => {
  const { g, c, order } = scene()
  assert.ok(previewCase(g))
  for (const counts of [
    [],
    [0, 0, 0, 0, 0, 0],
    [1.5, 0, 0, 0, 0, 0],
    [5001, 0, 0, 0, 0, 0],
    ['1', 0, 0, 0, 0, 0],
  ]) {
    assert.equal(readSelection({ ...order, counts }), undefined)
    assert.equal(readCommand({ salvage: { ...order, counts } }).salvage, undefined)
  }
  assert.ok(!salvage(g, { ...order, counts: [0, 3, 0, 0, 0, 0] }))
  g.player.down = 18
  assert.equal(previewCase(g), null)
  g.player.down = 0
  const door = workshops[2].doors[0]
  Object.assign(g.player, { x: door.x, z: door.z - 1 })
  Object.assign(c, { x: door.x, z: door.z + 1 })
  assert.equal(previewCase(g), null)
  assert.ok(!salvage(g, order))
  assert.equal(c.bag.items.medkit, 2)
})
test('Fouille · une seule transaction simultanée, inventaire de proximité et reprise du relais', () => {
  const { g, c, order } = scene(true)
  const [p, q] = g.squad
  const client = { net: true },
    tx = { version: 2 },
    rx = {}
  function receive() {
    const packet = JSON.parse(largePacket(snapshot(g, 0), new Map(), tx))
    applyFrame(client, unpackFormation(packet.state, rx))
    assert.ok(client.crates.every((crate) => !crate.bag))
    return previewCase(client)
  }
  assert.equal(receive().id, c.id)
  q.x = 20
  assert.equal(snapshot(g, 1).search, null)
  q.x = 0.82
  teamStep(g, [{ salvage: order }, { salvage: order }])
  assert.equal((p.raid.bag.items.medkit ?? 0) + (q.raid.bag.items.medkit ?? 0), 1)
  assert.equal(c.rev, 1)
  assert.equal(c.bag.items.medkit, 1)
  assert.equal(receive().rev, 1)
  assert.equal(client.crates.find((v) => v.id === c.id).rev, 1)
  p.x = 20
  assert.equal(receive(), null)
  p.x = 0
  const restored = decode(encode({ id: 'bag', g })).g
  teamStep(restored, [{}, { salvage: order }])
  assert.equal(snapshot(restored, 1).search.items.medkit, 1)
  assert.equal(snapshot(restored, 1).search.rev, 1)
})
test('Fouille · le contenu du coffret 3D reflète les familles déposées puis retirées', () => {
  const box = createCrate('medical')
  const keys = ['medkit', 'food', 'water', 'ammo', 'armor', 'parts']
  box.userData.animate({
    opened: 1,
    manifest: { items: Object.fromEntries(keys.map((k) => [k, 1])), cash: 25 },
  })
  const root = box.getObjectByName('Contenu')
  for (const k of keys) assert.ok(root.getObjectByName(k), k)
  box.userData.animate({ opened: 1, manifest: { items: { parts: 1 }, cash: 0 } })
  assert.ok(root.getObjectByName('parts'))
  assert.ok(!root.getObjectByName('medkit'))
})
