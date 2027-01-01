import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planBroadcast, eventBatch } from '../scripts/broadcast-plan.mjs'
import { largePacket } from '../scripts/large-packet.mjs'
import { applyFrame } from '../src/online.mjs'
import { unpackFormation } from '../src/team-patch.mjs'
import { createTeam, dispatchFerry, teamStep, snapshot, broadcastCache } from '../src/team.mjs'

test('Diffusion · les signaux restent ordonnés et uniques à chaque place même au dernier pas', () => {
  for (const size of [2, 16, 32, 64, 100]) {
    const room = { size }
    const receive = Array.from({ length: size }, () => [])
    const cadence = Array.from({ length: size }, () => [])
    const queue = []
    for (let frame = 1; frame <= 125; frame++) {
      const warm = frame < 26,
        ended = frame === 125
      queue.push(frame)
      const plan = planBroadcast(room, frame, warm, ended)
      if (!plan) continue
      const batch = eventBatch(room, plan, queue)
      for (let seat = 0; seat < size; ++seat) {
        const events = batch.eventsAt(seat)
        if (events) {
          receive[seat].push(...events)
          if (!warm && !ended) cadence[seat].push(frame)
        }
      }
      batch.finish()
      queue.length = 0
    }
    for (let seat = 0; seat < size; ++seat) {
      assert.deepEqual(
        receive[seat],
        Array.from({ length: 125 }, (_, i) => i + 1),
      )
      const gap = size > 32 ? 8 : size > 8 ? 6 : 4,
        frames = cadence[seat]
      assert.ok(frames.every((v, i) => !i || v - frames[i - 1] === gap))
    }
  }
})
test('Paquets 2 · suppression, retour dans le champ et mutations imbriquées après une trame perdue', () => {
  const body = {
    id: 7,
    kind: 'rival',
    hp: 98,
    x: 14,
    y: 1,
    z: 0.125,
    assist: { side: -1, progress: 0 },
    pose: 'debout',
    mods: { muzzle: 2 },
  }
  const g = { mates: [body], actors: [], crates: [], destructibles: [], vehicles: [], insert: null, time: 1 }
  const serverA = { version: 2 },
    a = {},
    serverB = { version: 2 },
    b = {}
  function send(cache, server, client) {
    const packet = JSON.parse(largePacket(g, cache, server))
    assert.equal(packet.patch, 2)
    const raw = packet.state.mates[0]
    assert.deepEqual(unpackFormation(packet.state, client), JSON.parse(JSON.stringify(g)))
    return raw
  }
  let cache = new Map()
  assert.equal(send(cache, serverA, a).id, 7)
  send(cache, serverB, b)
  body.assist.progress = 0.24
  body.x = 14.123456789
  delete body.pose
  const update = send(new Map(), serverA, a)
  assert.deepEqual(update, [7, { x: body.x, assist: { side: -1, progress: 0.24 } }, ['pose']])
  body.assist = null
  body.mods.muzzle = 3
  cache = new Map()
  send(cache, serverA, a)
  send(cache, serverB, b)
  assert.equal(send(new Map(), serverA, a), 7)
  g.mates = []
  send(new Map(), serverA, a)
  g.mates = [body]
  assert.equal(send(new Map(), serverA, a).id, 7)
  assert.throws(() => unpackFormation({ mates: [[1, { hp: 10 }]] }, {}))
})
test('Paquets 2 · mêmes silhouettes, équipes et signaux en cabine puis au sol, sans références privées', () => {
  const g = createTeam(Array(16).fill('rifle'), 17, 'cargo', true)
  dispatchFerry(g)
  const clients = Array.from({ length: 16 }, () => ({ server: { version: 2 }, client: {} }))
  const cases = () => {
    const cache = broadcastCache(),
      strings = new Map()
    for (const [slot, { server, client }] of clients.entries()) {
      const events = [
        { slot: slot, text: 'Soins' },
        { slot: (slot + 1) % 16, text: 'Privé' },
      ]
      const visible = snapshot(g, slot, cache, events)
      const full = JSON.parse(JSON.stringify(visible))
      full.insert ??= null
      const packet = JSON.parse(largePacket(visible, strings, server))
      const state = unpackFormation(packet.state, client)
      assert.deepEqual(state, full)
      assert.deepEqual(state.events, [{ slot, text: 'Soins' }])
      assert.ok(state.mates.every((q) => q.slot % 2 === slot % 2))
    }
  }
  cases()
  g.squad[0].z = g.squad[1].z = -5
  teamStep(g, [{ jump: true }, { jump: true }])
  cases()
  for (let n = 0; n < 370; n++) teamStep(g)
  assert.equal(g.phase, 'ground')
  g.actors = [
    {
      id: 76543,
      kind: 'runner',
      hp: 100,
      x: g.squad[0].x,
      y: 0,
      z: g.squad[0].z,
      latent: true,
      crawl: 1,
      brace: 0.2,
      rest: 'seat',
      rise: 0.4,
      alert: 0.5,
      plates: 0.12,
    },
  ]
  cases()
  const view = snapshot(g, 0)
  const body = view.actors.find((v) => v.id === 76543)
  for (const k of ['latent', 'crawl', 'brace', 'rest', 'rise', 'alert', 'plates'])
    assert.equal(body[k], g.actors[0][k])
  g.actors[0].rest = null
  g.actors[0].latent = false
  g.actors[0].rise = 1
  cases()
  clients[6] = { server: { version: 2 }, client: {} }
  cases()
})

test('Le réveil en cabine efface les postures assises sans perdre le modèle affiché', () => {
  const g = createTeam(Array(16).fill('rifle'), 17, 'cargo', true)
  dispatchFerry(g)
  const actor = g.wings[0].actors[0]
  Object.assign(actor, { rest: 'seat', rise: 0.3, latent: 1, plates: 1 })
  const client = {},
    history = {},
    server = { version: 2 }
  const show = () => {
    const packet = JSON.parse(largePacket(snapshot(g, 0), new Map(), server))
    applyFrame(client, unpackFormation(packet.state, history))
    return client.actors.find((a) => a.id === actor.id)
  }
  const seated = show()
  assert.equal(seated.rest, 'seat')
  assert.equal(seated.rise, 0.3)
  delete actor.rest
  delete actor.rise
  actor.latent = 0
  actor.plates = 0
  const standing = show()
  assert.equal(standing, seated)
  assert.ok(!Object.hasOwn(standing, 'rest'))
  assert.ok(!Object.hasOwn(standing, 'rise'))
  assert.equal(standing.latent, 0)
  assert.equal(standing.plates, 0)
})
