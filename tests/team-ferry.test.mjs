import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { setTimeout as wait } from 'node:timers/promises'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { WebSocket } from 'ws'
import { createTeam, dispatchFerry, teamStep, snapshot, broadcastCache } from '../src/team.mjs'
import { ferryGoal, finishFerry } from '../src/team-ferry.mjs'
import { resultFor } from '../src/versus.mjs'
import { unpackFormation } from '../src/team-patch.mjs'
import { applyFrame } from '../src/online.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { largePacket } from '../scripts/large-packet.mjs'
import { attachSquads } from '../scripts/squad-server.mjs'
import { accountsAt } from '../scripts/accounts.mjs'
import { distance, navigator } from '../src/sim-space.mjs'

const tick = (g, n, commands = []) => {
  for (let i = 0; i < n && !g.outcome; ++i) teamStep(g, commands)
}
const relay = (g) => decode(encode({ id: 'vedette', g })).g
const jump = { jump: true }
const reserve = { use: true }
function start(n = 4, halo = false) {
  const g = createTeam(Array(n).fill('rifle'), 91, 'cargo', true)
  provision(g, newBase(), [])
  g.halo = halo
  dispatchFerry(g)
  return g
}
function dropBoth(g) {
  g.squad[0].z = g.squad[1].z = -5
  teamStep(g, [jump, jump])
  tick(g, 365)
  assert.equal(g.phase, 'ground')
  g.actors = []
  g.horde = 0
  g.nextPack = 10000
  return g
}
function atBoat(g) {
  for (const p of g.squad) Object.assign(p, { x: -1.5 + p.slot * 0.8, z: -75 })
}

test('Dernière vedette · horloges indépendantes, opposition seulement au sol, reprise pendant le vol', () => {
  let g = start()
  assert.equal(snapshot(g, 0).flightCode, 'NEX-13')
  assert.equal(snapshot(g, 1).flightCode, 'NEX-19')
  assert.notEqual(snapshot(g, 0).airOffset, snapshot(g, 1).airOffset)
  assert.deepEqual(
    snapshot(g, 0).mates.map((a) => a.slot),
    [2],
  )
  g.squad[0].z = -5
  teamStep(g, [jump])
  tick(g, 50)
  assert.equal(snapshot(g, 0).phase, 'drop')
  assert.equal(snapshot(g, 1).phase, 'plane')
  assert.equal(snapshot(g, 0).crates.length, 0)
  assert.equal(snapshot(g, 1).crates.length, 1)
  g = relay(g)
  tick(g, 312)
  assert.equal(snapshot(g, 0).phase, 'ground')
  assert.equal(snapshot(g, 3).phase, 'plane')
  assert.ok(snapshot(g, 0).actors.every((a) => a.kind !== 'rival'))
  Object.assign(g.squad[0], { x: 0, z: -74 })
  teamStep(g, [reserve])
  assert.equal(g.extraction, null)
  g.squad[1].z = -5
  teamStep(g, [{}, jump])
  tick(g, 390)
  assert.equal(g.wings, undefined)
  assert.equal(snapshot(g, 1).phase, 'ground')
  assert.ok(snapshot(g, 1).actors.some((a) => a.kind === 'rival'))
  assert.ok(g.squad[1].x > 14)
  assert.equal(g.squad[0].slot, 0)
  assert.equal(g.squad[3].slot, 3)
})

test('Dernière vedette · préservation des parcours de rampe en HALO', () => {
  let g = start(4, true)
  g.squad[2].z = g.squad[3].z = -5
  teamStep(g, [{}, {}, jump, jump])
  for (const p of g.squad) {
    const view = snapshot(g, p.slot)
    assert.equal(view.phase, 'drop')
    assert.ok(p.x * (p.side === 1 ? -1 : 1) > 10)
    if (view.insert.exit) assert.ok(view.insert.exit.paths[p.slot])
  }
  tick(g, 400)
  g = relay(g)
  tick(g, 850)
  assert.equal(g.phase, 'ground')
  assert.equal(g.wings, undefined)
})

test('Dernière vedette · file FIFO, désistement, blessure, départ et verdict individuel', () => {
  let g = dropBoth(start())
  atBoat(g)
  for (const i of [1, 0, 3, 2]) {
    const commands = []
    commands[i] = reserve
    teamStep(g, commands)
  }
  assert.equal(g.duel.capacity, 2)
  assert.deepEqual(g.duel.queue, [1, 0, 3, 2])
  teamStep(g, [reserve, reserve])
  assert.deepEqual(g.duel.queue, [1, 0, 3, 2])
  assert.equal(g.extraction.exit.kind, 'boat')
  g.squad[1].z = -66
  g.squad[3].hp = 0
  teamStep(g)
  assert.deepEqual(g.duel.queue, [0, 2])
  g = relay(g)
  g.squad[3].z = -63
  g.squad[1].z = -74
  teamStep(g, [{}, reserve])
  const s = {}
  applyFrame(s, JSON.parse(JSON.stringify(snapshot(g, 1))))
  assert.match(ferryGoal(s), /Attente/)
  assert.equal(s.extraction.exit.kind, 'boat')
  g.squad[0].disconnected = true
  finishFerry(g, 16)
  assert.deepEqual(g.duel.departed, [2, 1])
  for (const p of g.squad) {
    const expected = [1, 2].includes(p.slot) ? 'extracted' : 'dead'
    assert.equal(snapshot(g, p.slot).outcome, expected)
    assert.equal(resultFor(g, p).outcome, expected)
  }
  g.squad[0].disconnected = false
  finishFerry(g, 16)
  assert.deepEqual(g.duel.departed, [2, 1])
})

test('Dernière vedette · dernier appel sans pilote au quai, aucun départ fantôme', () => {
  const g = dropBoth(start())
  finishFerry(g, 240)
  assert.equal(g.extraction.exit.kind, 'boat')
  finishFerry(g, 16)
  assert.equal(g.outcome, 'ended')
  assert.deepEqual(g.duel.departed, [])
  assert.equal(snapshot(g, 2).outcome, 'dead')
})

test('Paquets groupés · mêmes trames qu’en individuel et isolation des sacs des deux camps', () => {
  const g = start(16)
  function check() {
    const cache = broadcastCache(),
      strings = new Map()
    for (const p of g.squad) {
      const expected = JSON.parse(JSON.stringify(snapshot(g, p.slot)))
      const actual = JSON.parse(largePacket(snapshot(g, p.slot, cache), strings)).state
      assert.deepEqual(actual, expected)
      assert.ok(actual.mates.every((m) => !m.raid && !m.loot && !m.locker && m.slot % 2 === p.slot % 2))
      assert.ok(actual.actors.every((m) => !m.raid && !m.loot && !m.locker))
    }
  }
  check()
  dropBoth(g)
  check()
})

test('Vedette · un seul reçu par profil, reconnexion sur le dernier billet après la fermeture du salon', async (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'sftd-test-ferry-'))
  const server = createServer(),
    profiles = accountsAt(temp),
    squads = attachSquads(server, profiles)
  const clients = []
  t.after(() => {
    for (const c of clients) c.terminate()
    squads.close()
    server.close()
    rmSync(temp, { recursive: true, force: true })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const host = '127.0.0.1:' + server.address().port
  async function connect(data) {
    const client = new WebSocket('ws://' + host + '/escouade', { origin: 'http://' + host })
    clients.push(client)
    client.on('message', (raw) => {
      const m = JSON.parse(raw)
      if (m.ticket) client.ticket = m.ticket
      if (m.state) client.state = m.state
    })
    await once(client, 'open')
    client.send(JSON.stringify({ type: 'join', ...data }))
    return client
  }
  async function until(fn) {
    for (let i = 0; i < 250; ++i) {
      if (fn()) return
      await wait(20)
    }
    assert.fail('Message absent')
  }
  const opts = { code: 'NORD', weapon: 'rifle', size: 2, ferry: true }
  const keys = ['1'.repeat(64), '2'.repeat(64)]
  const a = await connect({ ...opts, profile: keys[0] })
  const b = await connect({ ...opts, profile: keys[1] })
  await until(() => b.state && a.state)
  const [room] = squads.rooms
  const g = room.g
  assert.ok(a.ticket && b.ticket)
  assert.equal(a.state.flightCode, 'NEX-13')
  assert.equal(b.state.flightCode, 'NEX-19')
  dropBoth(g)
  atBoat(g)
  teamStep(g, [reserve])
  teamStep(g, [{}, reserve])
  assert.deepEqual(g.duel.queue, [0, 1])
  a.terminate()
  await until(() => g.squad[0].disconnected)
  g.duel.remaining = 0.001
  await until(() => b.state.receipt)
  assert.equal(b.state.outcome, 'extracted')
  assert.equal(squads.rooms.size, 0)
  for (let i = 0; i < 2; ++i) {
    const c = await connect({ resume: a.ticket })
    await until(() => c.state?.receipt)
    assert.equal(c.state.receipt, room.id + '/1')
    assert.equal(c.state.outcome, 'dead')
  }
  assert.equal(b.state.receipt, room.id + '/2')
  for (const [i, key] of keys.entries()) {
    const account = profiles.open(key)
    assert.equal(account.summary().evacs, i)
    assert.equal(account.summary().games, 1)
    assert.deepEqual(account.load().receipts, [room.id])
  }
})

test('Vedette · les deux voies d’approche sont praticables à pied sans combat', (t) => {
  for (const n of [0, 1]) {
    const g = dropBoth(start(2))
    const goal = g.duel.position,
      guide = navigator(g),
      p = g.squad[n],
      startTime = g.time
    for (let i = 0; i < 1800 && !g.extraction; i++) {
      g.actors.length = 0
      const next = guide(p, goal, g.time)
      const commands = []
      commands[n] =
        distance(p, goal) < 4
          ? reserve
          : { yaw: Math.atan2(p.x - next.x, p.z - next.z), sprint: true, forward: 1 }
      teamStep(g, commands)
    }
    assert.equal(g.extraction.exit.kind, 'boat')
    const approach = g.time - startTime
    g.actors = []
    tick(g, 960)
    assert.equal(resultFor(g, p).outcome, 'extracted')
    t.diagnostic(
      'Camp ' +
        n +
        ' · approche ' +
        approach.toFixed(2) +
        ' s, départ ' +
        (g.time - startTime).toFixed(2) +
        ' s',
    )
  }
})

test('Paquets différentiels · une trame sautée puis une nouvelle connexion ne laissent aucun fantôme', () => {
  const g = start(16)
  const history = {},
    latest = {}
  function synchronise(server, client) {
    const state = snapshot(g, 1)
    const raw = largePacket(state, new Map(), server)
    const frame = JSON.parse(raw)
    const full = JSON.parse(JSON.stringify(state))
    full.insert ??= null
    assert.deepEqual(unpackFormation(frame.state, client), full)
    return raw.length
  }
  const bytes = synchronise(history, latest)
  assert.ok(synchronise(history, latest) < bytes * 0.75)
  tick(g, 17)
  g.squad[5].left = true
  synchronise(history, latest)
  dropBoth(g)
  synchronise(history, latest)
  synchronise({}, {})
})
