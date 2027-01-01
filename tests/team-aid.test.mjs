import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import { WebSocket } from 'ws'
import { createTeam, teamStep, snapshot, readCommand } from '../src/team.mjs'
import { wound } from '../src/sim-damage.mjs'
import { clear, createSpace } from '../src/sim-space.mjs'
import { add } from '../src/scavenger-inventory.mjs'
import { treatmentAction, treatmentLabel } from '../src/treatment.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { attachSquads } from '../scripts/squad-server.mjs'
const tick = (g, n) => {
  for (let i = 0; i < n; ++i) teamStep(g)
}
const aid = { aid: true }
const hit = (g, p, s, n = 15) =>
  wound(g, { kind: 'rival', x: p.x + s * 2, z: p.z - 1 }, p, n, false, { x: p.x + s * 0.4, z: p.z, y: 1.04 })
function actors() {
  const g = createTeam(['rifle', 'smg', 'rifle'], 4242)
  provision(g, newBase(), [])
  g.player.z = -6
  teamStep(g, [{ jump: true }])
  tick(g, 370)
  assert.equal(g.phase, 'ground')
  g.actors = []
  g.horde = 0
  g.nextPack = 1e5
  g.vehicles = []
  g.crates = []
  const [p, q, t] = g.squad
  for (const u of g.squad) Object.assign(u, { x: 0, z: 0, pitch: 0, yaw: 0, armor: 0 })
  p.z = 1.42
  t.z = 1.16
  t.x = 0.86
  assert.ok(clear(p, q, 0.9, 0.9, 0.08, g))
  hit(g, q, 1, 18)
  return g
}
const replay = (g) => decode(encode({ id: 'alpha', g })).g

test('Compression · partenaires ciblés par le serveur, deux faces et casier du soignant', () => {
  const g = actors()
  const [p, q, t] = g.squad
  hit(g, q, -1)
  teamStep(g)
  assert.equal(p.assistTarget, 1)
  assert.match(
    treatmentAction(p, () => ''),
    /Soigner J2/,
  )
  p.medkits = 0
  add(p.raid.bag, 'medkit')
  const cmd = readCommand({ aid: true, patient: 2, progress: 1, side: -1 })
  assert.equal(cmd.patient, undefined)
  teamStep(g, [cmd, {}, aid])
  assert.equal(p.assist.patient, 1)
  assert.equal(p.assist.side, 1)
  assert.equal(q.assist.medic, 0)
  assert.ok(!t.assist)
  tick(g, 31)
  const frame = snapshot(g, 1)
  assert.equal(frame.mates[0].assist.progress, frame.player.assist.progress)
  assert.match(
    treatmentAction(p, () => ''),
    /Bras gauche/,
  )
  assert.doesNotMatch(
    treatmentAction(q, () => ''),
    /Bras gauche/,
  )
  assert.match(treatmentLabel(q), /J1.*droit/)
  teamStep(g, [{ reload: true }])
  assert.equal(p.reload, 0)
  assert.equal(p.assist.side, -1)
  tick(g, 142)
  assert.equal(p.raid.bag.items.medkit, 1)
  tick(g, 1)
  assert.equal(p.assist, null)
  assert.ok(!p.raid.bag.items.medkit)
  assert.equal(q.trauma.leftArm, 0)
  assert.ok(q.trauma.rightArm > 0 && q.trauma.bleed > 0)
  assert.equal(q.medkits, 2)
  assert.equal(t.medkits, 2)
  assert.equal(q.hp, 100)
})
test('Compression · dernier pas annulé par le blessé, le tireur, un coup ou un déplacement', () => {
  for (const [member, cmd] of [
    [0, aid],
    [1, aid],
    [0, { fire: true }],
    [1, { forward: 1 }],
    [1, { use: true }],
    [0, { lean: -1 }],
    [1, null],
    [0, null],
  ]) {
    const g = actors(),
      [p, q] = g.squad
    teamStep(g, [aid])
    tick(g, 142)
    assert.ok(p.assist.progress > 0.99)
    if (!cmd) hit(g, g.squad[member], -1)
    else {
      const input = []
      input[member] = cmd
      teamStep(g, input)
    }
    assert.ok(!p.assist && !q.assist)
    assert.equal(p.medkits, 2)
    assert.ok(q.trauma.arm > 0)
  }
})
test('Compression · interrompre est prioritaire sur une relève simultanée', () => {
  const g = actors(),
    [p, q, t] = g.squad
  teamStep(g, [aid])
  tick(g, 42)
  p.disconnected = true
  teamStep(g)
  assert.equal(q.assist.paused, true)
  teamStep(g, [{}, aid, aid])
  for (const player of [p, q, t]) {
    assert.ok(!player.assist)
    assert.equal(player.medkits, 2)
  }
  teamStep(g, [{}, {}, aid])
  assert.equal(q.assist.medic, 2)
  assert.ok(t.assist.progress < 0.01)
})
test('Compression · aucune action à travers une porte, un étage, un camp ou avec une personne à terre', () => {
  const g = actors(),
    [p, q] = g.squad
  const space = g.baseSpace
  g.destructibles = []
  g.baseSpace = createSpace([{ x: 0, z: 0.7, w: 2, d: 0.2, h: 2 }])
  teamStep(g, [aid])
  assert.ok(!p.assist)
  g.baseSpace = space
  for (const props of [
    { floor: 1 },
    { side: 2 },
    { disconnected: true },
    { hp: 0, down: 20 },
    { vehicleId: 71 },
  ]) {
    const f = actors()
    Object.assign(f.squad[1], props)
    teamStep(f, [aid])
    assert.ok(!f.squad[0].assist, JSON.stringify(props))
  }
  p.yaw = Math.PI
  teamStep(g, [aid])
  assert.ok(!q.assist)
  p.yaw = 0
  q.z = -1.25
  teamStep(g, [aid])
  assert.ok(!q.assist)
})
test('Compression · perte de connexion, changement de soignant puis relais serveur sans débit double', () => {
  let g = actors()
  const [p, q, t] = g.squad
  t.kit = 'medic'
  teamStep(g, [aid])
  tick(g, 59)
  const old = p.assist.progress
  p.disconnected = true
  tick(g, 45)
  assert.equal(q.assist.progress, old)
  assert.equal(t.assistTarget, 1)
  teamStep(g, [{}, {}, aid])
  assert.equal(q.assist.medic, 2)
  assert.equal(p.assist, null)
  assert.ok(t.assist.progress > old)
  assert.equal(t.assist.duration, 1.8)
  g = replay(g)
  tick(g, 60)
  assert.ok(g.squad[1].assist.progress > 0.95)
  g = replay(g)
  tick(g, 2)
  assert.equal(g.squad[1].assist, null)
  assert.equal(g.squad[1].trauma.arm, 0)
  assert.deepEqual(
    g.squad.map((p) => p.medkits),
    [2, 2, 1],
  )
  g = replay(g)
  tick(g, 180)
  assert.deepEqual(
    g.squad.map((p) => p.medkits),
    [2, 2, 1],
  )
})
test('Compression · trois connexions WebSocket, coupure réelle et reprise du même geste', async (t) => {
  const server = createServer(),
    { rooms, close } = attachSquads(server)
  const clients = []
  t.after(() => {
    for (const ws of clients) ws.terminate()
    close()
    server.close()
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const host = '127.0.0.1:' + server.address().port
  async function connect(ticket) {
    const client = new WebSocket('ws://' + host + '/escouade', { origin: 'http://' + host })
    clients.push(client)
    client.on('error', () => {})
    client.on('message', (raw) => {
      const m = JSON.parse(raw)
      if (m.type === 'start') client.ticket = m.ticket
      if (m.type === 'frame') client.frame = m.state
    })
    await once(client, 'open')
    client.send(
      JSON.stringify(
        ticket ? { type: 'join', resume: ticket } : { type: 'join', size: 3, code: 'AIDE', weapon: 'rifle' },
      ),
    )
    return client
  }
  async function until(fn) {
    for (let i = 0; i < 600; i++) {
      if (fn()) return
      await wait(15)
    }
    assert.fail('Délai de relève')
  }
  const a = await connect(),
    b = await connect(),
    c = await connect()
  await until(() => a.ticket && b.ticket && c.ticket)
  const room = [...rooms][0]
  room.g = actors()
  await until(() => a.frame?.player.assistTarget === 1)
  a.send(JSON.stringify({ type: 'input', aid: true }))
  await until(() => b.frame?.player.assist?.progress > 0.18)
  a.terminate()
  await until(() => b.frame?.player.assist?.paused)
  const at = b.frame.player.assist.progress
  await wait(180)
  assert.equal(b.frame.player.assist.progress, at)
  const next = await connect(a.ticket)
  await until(() => next.frame?.player.assist?.progress >= at)
  assert.equal(next.frame.player.slot, 0)
  await until(() => b.frame?.player.assist === null && next.frame?.player.medkits === 1)
  assert.equal(b.frame.player.trauma.arm, 0)
  assert.equal(c.frame.player.medkits, 2)
  assert.equal(room.g.squad[0].medkits, 1)
})
