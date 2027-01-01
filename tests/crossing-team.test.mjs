import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { setTimeout as wait } from 'node:timers/promises'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { WebSocket } from 'ws'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { encode, decode, hostFiles } from '../scripts/relay.mjs'
import { attachSquads } from '../scripts/squad-server.mjs'
import { accountsAt } from '../scripts/accounts.mjs'
import { receiveVessel, sailPose } from '../src/crossing-pose.mjs'
import { createGame, land, deploy, step } from '../src/simulation.mjs'
import { total } from '../src/horde-aggregate.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { pilot, blackBox, berths, steering, canSail } from '../src/crossing.mjs'
import { marineSound } from '../src/crossing-shore.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { exits } from '../src/world-layout.mjs'
const tick = (g, n = 1, slot = 0, cmd = {}) => {
  const cmds = []
  cmds[slot] = cmd
  for (let i = 0; i < n && !g.outcome; i++) {
    teamStep(g, cmds)
    g.events.length = 0
  }
}
const use = (g, i = 0) => tick(g, 1, i, { use: true })
const copy = (g) => decode(encode({ id: 'voyage', g })).g
const loot = (g) => g.squad.map((p) => p.loot)
const boat = exits.find((p) => p.kind === 'boat')
function start(n = 3, join = true) {
  const g = createTeam(Array(n).fill('rifle'), 42, 'cargo', false, 'port')
  provision(g, newBase(), [])
  g.player.z = -6
  teamStep(g, [{ jump: true }])
  for (let i = 0; i < 390 && g.phase === 'drop'; i++) teamStep(g)
  assert.equal(g.phase, 'ground')
  g.actors = []
  g.nextPack = 1e6
  g.horde = 0
  g.squad.forEach((p, i) => Object.assign(p, { x: pilot.x + i * 0.66, z: pilot.z }))
  if (join) {
    for (let i = 0; i < n; i++) use(g, i)
    assert.ok(g.crossing, g.prompt?.text)
  }
  return g
}
function drive(g, target, stop = (q) => distance(q, target) < 10 && q.speed < 2) {
  for (let i = 0; i < 55 * 60; i++) {
    const q = g.crossing
    if (stop(q)) return
    const gap = distance(q, target),
      delta = steering(q, target)
    const right = Math.max(-1, Math.min(1, -delta * 3.1))
    const forward = Math.abs(delta) > 0.28 ? 0 : gap > (q.speed * q.speed) / 12.4 + 5 ? 1 : 0
    tick(g, 1, q.stations[0], { forward, right })
  }
  assert.fail(JSON.stringify(g.crossing))
}
function arrival(n = 2) {
  const g = start(n)
  Object.assign(g.crossing, { stage: 'in', engine: 'fixed', x: 0, z: -98 })
  tick(g)
  return copy(g)
}
test('Port · accord révocable, ordre du manifeste, poste libéré si on s’écarte', () => {
  let g = start(3, false)
  use(g, 1)
  use(g, 0)
  use(g, 1)
  assert.deepEqual(g.muster, [0])
  g.squad[0].x += 6
  tick(g)
  assert.ok(!g.muster)
  g.squad[0].x -= 6
  use(g, 1)
  use(g, 0)
  g = copy(g)
  assert.deepEqual(g.muster, [1, 0])
  assert.ok(!g.crossing)
  use(g, 2)
  assert.deepEqual(g.crossing.manifest, [1, 0, 2])
  tick(g, 120, 0, { forward: 1 })
  assert.equal(g.crossing.speed, 0)
  tick(g, 120, 1, { forward: 1 })
  assert.ok(g.crossing.speed > 8)
  const corrupt = JSON.parse(encode({ id: 'voyage', g }))
  corrupt.game.crossing.stations = [0, 0]
  assert.throws(() => decode(JSON.stringify(corrupt)), /invalide/)
})
for (const dock of berths)
  test('Port · traversée réelle à quatre, panne, récupération, ' + dock.name + ' et extraction', (t) => {
    let g = start(4)
    use(g, 1)
    assert.ok(g.crossing.quiet)
    drive(g, blackBox, (q) => q.engine === 'failed')
    tick(g, 190)
    use(g)
    assert.equal(g.crossing.engine, 'failed')
    use(g, 1)
    tick(g, 90)
    g.squad[1].disconnected = true
    tick(g)
    assert.equal(g.crossing.engine, 'failed')
    g.squad[1].disconnected = false
    use(g, 1)
    tick(g, 73)
    g = copy(g)
    assert.equal(g.crossing.engine, 'repair')
    tick(g, 168)
    assert.equal(g.crossing.engine, 'fixed')
    use(g, 1)
    assert.ok(!g.crossing.quiet)
    drive(g, blackBox)
    use(g)
    assert.equal(g.crossing.stage, 'in')
    assert.deepEqual(loot(g), [0, 0, 0, 0])
    g = copy(g)
    drive(g, dock)
    g.squad[2].disconnected = true
    use(g)
    assert.ok(!g.mission.sailed)
    g.squad[2].disconnected = false
    use(g)
    assert.equal(g.mission.sailed?.dock, dock.name)
    assert.equal(g.mission.sailed?.value, 95)
    assert.deepEqual(loot(g), [24, 24, 24, 23])
    assert.ok(!canSail(g))
    for (const p of g.squad) {
      assert.ok(distance(p, dock.land) < 2.1)
      assert.ok(clear(p, p, 0, 0, 0.37, g))
    }
    use(g)
    assert.deepEqual(loot(g), [24, 24, 24, 23])
    for (const p of g.squad) Object.assign(p, { x: boat.x, z: boat.z })
    use(g)
    assert.ok(g.extraction)
    for (let i = 0; i < 610 && !g.outcome; i++) {
      g.actors = []
      tick(g)
    }
    assert.equal(g.outcome, 'extracted')
    t.diagnostic(JSON.stringify(g.mission.sailed))
  })
test('Port · reprise de barre, équipier seul, aucun paiement au joueur définitivement parti', () => {
  const g = arrival(2)
  g.squad[0].left = true
  tick(g)
  assert.deepEqual(g.crossing.stations, [1])
  use(g, 1)
  assert.deepEqual(loot(g), [0, 95])
  assert.deepEqual(g.mission.sailed.crew, [1])
})
test('Port · SOS personnel, remorquage sans crédit même avec cargaison, blessé ramené', () => {
  let g = arrival(3)
  const sos = (i) => tick(g, 1, i, { jump: true })
  sos(1)
  sos(2)
  assert.ok(!g.crossing.towing)
  sos(1)
  assert.ok(g.crossing.towing)
  g = copy(g)
  tick(g, 362)
  assert.deepEqual(loot(g), [0, 0, 0])
  assert.ok(canSail(g))
  g = arrival()
  g.squad[1].hp = 0
  tick(g)
  assert.ok(g.crossing.towing)
  tick(g, 362)
  assert.ok(g.squad[1].down > 0)
  assert.ok(!g.mission.sailed)
})
test('Port · le bruit déplace la horde existante, alerte de retour et diversion unique', () => {
  let g = start()
  const q = g.crossing
  const source = { x: 11, z: -65 }
  const actor = spawn(g, 'walker', source)
  const a = actor.id
  tick(g, 126, 0, { forward: 1 })
  assert.ok(g.noise?.motor)
  assert.ok(actor.rally?.marine)
  assert.ok(distance(source, actor) > 1)
  assert.ok(marineSound(q) > marineSound({ ...q, quiet: true }))
  Object.assign(q, { stage: 'in', engine: 'fixed' })
  tick(g)
  assert.ok(q.warned[0])
  assert.equal(q.contact[0].count, 1)
  use(g, 2)
  tick(g, 80)
  assert.ok(g.decoy)
  assert.equal(q.flares[2], 0)
  assert.equal(q.flare.slot, 2)
  g = copy(g)
  assert.equal(g.actors.filter((p) => p.id === a).length, 1)
  tick(g, 590)
  assert.ok(!g.decoy)
  const started = g.crossing.flare.start
  use(g, 2)
  assert.equal(g.crossing.flare.start, started)
})
test('Port · socket privée, reprise de J2 et reçu final rejouable sans double paiement', async (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'sftd-port-'))
  const server = createServer(),
    profiles = accountsAt(temp)
  const g = arrival()
  const squads = attachSquads(server, profiles, {
    saved: { g, id: 'balise03' },
    code: 'NUIT',
    size: 2,
    key: 'local',
    files: hostFiles(temp),
  })
  const clients = []
  t.after(() => {
    for (const c of clients) c.terminate()
    squads.close()
    server.close()
    rmSync(temp, { recursive: true, force: true })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const address = '127.0.0.1:' + server.address().port
  async function connect(data) {
    const ws = new WebSocket('ws://' + address + '/escouade', { origin: 'http://' + address })
    clients.push(ws)
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw)
      if (msg.ticket) ws.ticket = msg.ticket
      if (msg.state) ws.state = msg.state
      if (msg.type === 'lobby') ws.lobby = msg
    })
    await once(ws, 'open')
    ws.send(JSON.stringify({ type: 'join', ...data }))
    return ws
  }
  async function until(fn) {
    for (let i = 0; i < 250; i++) {
      if (fn()) return
      await wait(20)
    }
    assert.fail('Message absent')
  }
  const opts = { code: 'NUIT', key: 'local', size: 2, weapon: 'rifle', operation: 'alps' }
  const keys = ['3'.repeat(64), '4'.repeat(64)]
  const a = await connect({ ...opts, profile: keys[0] })
  const b = await connect({ ...opts, profile: keys[1] })
  await until(() => a.state && b.state)

  assert.equal(a.lobby.operation, 'port')
  assert.deepEqual(b.state.crossing.stations, [0, 1])
  b.terminate()
  await until(() => g.squad[1].disconnected && a.state.crossing?.online[1] === false)
  const before = g.time
  const activate = () => a.send(JSON.stringify({ type: 'input', use: true }))
  activate()
  await until(() => g.time > before + 0.25)
  assert.ok(!g.mission.sailed)
  const c = await connect({ resume: b.ticket })
  await until(() => c.state?.crossing?.online[1])
  assert.equal(c.state.player.slot, 1)
  activate()
  await until(() => !a.state.crossing && !c.state.crossing)
  assert.equal(c.state.player.loot, 47)
  assert.equal(a.state.player.loot, 48)
  for (const p of g.squad) Object.assign(p, { x: boat.x, z: boat.z })
  activate()
  await until(() => g.extraction?.progress > 0)
  for (let i = 0; i < 395 && !g.outcome; i++) {
    g.actors = []
    tick(g)
  }
  await until(() => a.state.receipt && c.state.receipt)
  assert.equal(a.state.receipt, 'balise03/1')
  assert.equal(c.state.receipt, 'balise03/2')
  const retry = await connect({ resume: c.ticket })
  await until(() => retry.state)
  assert.equal(retry.state.receipt, c.state.receipt)
  for (const key of keys) {
    const account = profiles.open(key)
    assert.equal(account.summary().evacs, 1)
    assert.equal(account.summary().games, 1)
    assert.equal(account.load().credits, key === keys[0] ? 98 : 97)
    assert.deepEqual(account.load().receipts, ['balise03'])
  }
})

test('Port · le profil personnel reprend le poste et le cap, interpolation bornée à la dernière trame', () => {
  const g = start(3)
  const state = (i) => JSON.parse(JSON.stringify(snapshot(g, i)))
  const game = { net: {} }
  applyFrame(game, state(1))
  assert.deepEqual(game.crossing.manifest, [0, 1, 2])
  assert.equal(game.player.slot, 1)
  const first = game.crossing
  game.player.yaw = 2.2
  tick(g, 6, 0, { forward: 1, right: 1 })
  applyFrame(game, state(1))
  assert.equal(game.player.yaw, g.crossing.yaw)
  assert.deepEqual(game.crossing, g.crossing)
  const next = game.crossing
  receiveVessel(first, next, 0)
  const pose = sailPose(next, 50)
  assert.ok(pose.z < first.z && pose.z > next.z)
  assert.equal(sailPose(next, 400), next)
  assert.deepEqual(game.crossing, g.crossing)
  const after = { ...next, x: 93, clock: next.clock + 0.1 }
  receiveVessel(next, after, 0)
  assert.equal(sailPose(after, 30), after)
})

test('Port · migration pendant le SOS, conservation du nombre et de l’identité après la reprise', () => {
  let g = start(4)
  g.wave = 2
  g.nextPack = g.phaseTime
  tick(g, 272)
  const census = () => {
    const ids = g.actors.map((a) => a.id)
    for (const group of g.front.groups) ids.push(...group.returning.map((a) => a.id))
    assert.equal(new Set(ids).size, ids.length)
    assert.equal(total(g.front), 408)
    assert.equal(g.front.active, g.actors.filter((a) => a.sector && a.hp).length)
    assert.equal(
      g.front.reserve,
      g.front.groups.reduce((n, a) => n + a.count, 0),
    )
  }
  assert.ok(g.front.active > 0)
  census()
  tick(g, 240, 0, { forward: 1 })
  tick(g, 2, 2, { jump: true })
  tick(g, 73)
  census()
  g = copy(g)
  census()
  tick(g, 293)
  assert.ok(!g.crossing)
  assert.ok(!g.mission.sailed)
  census()
})

test('Port · interception solo par les mêmes corps et aucun clone au remorquage', () => {
  const g = createGame({ mode: 'horde', seed: 82 })
  deploy(g)
  land(g)
  g.actors = []
  g.horde = 0
  g.nextPack = 1e6
  Object.assign(g.player, { x: pilot.x, z: pilot.z })
  step(g, { use: true }, 1 / 60)
  const actor = spawn(g, 'walker', { x: 14, z: -65 })
  const first = { ...actor }
  for (let i = 0; i < 130; i++) step(g, { forward: 1 }, 1 / 60)
  assert.ok(actor.rally?.marine)
  assert.ok(distance(first, actor) > 1)
  for (let i = 0; i < 2; i++) step(g, { jump: true }, 1 / 60)
  for (let i = 0; i < 31; i++) step(g, {}, 1 / 60)
  assert.ok(g.crossing.warned[0])
  for (let i = 0; i < 334; i++) step(g, {}, 1 / 60)
  assert.equal(g.crossing, null)
  assert.equal(g.actors.length, 1)
  assert.equal(g.actors[0], actor)
  assert.ok(!actor.rally?.marine)
  assert.equal(g.player.loot, 0)
})

test('Port · un sac déjà chargé garde ses objets et ses crédits lorsque le fret est perdu', () => {
  const g = arrival(2)
  const p = g.squad[1]
  p.loot = 37
  const bag = structuredClone(p.raid.bag)
  tick(g, 2, 1, { jump: true })
  tick(g, 361)
  assert.deepEqual(p.raid.bag, bag)
  assert.equal(p.loot, 37)
  assert.ok(!g.mission.sailed)
})

test('Port · deux signaux simultanés ne consomment qu’une fusée, le second reste disponible', () => {
  const g = start(4)
  teamStep(g, [{}, {}, { use: true }, { use: true }])
  assert.equal(g.crossing.flare.slot, 2)
  assert.deepEqual(g.crossing.flares, [1, 1, 0, 1])
  const data = JSON.parse(encode({ id: 'voyage', g }))
  data.game.crossing.flare.slot = 3
  assert.throws(() => decode(JSON.stringify(data)), /invalide/)
  const restored = copy(g)
  tick(restored, 607)
  use(restored, 3)
  assert.equal(restored.crossing.flare.slot, 3)
  assert.deepEqual(restored.crossing.flares, [1, 1, 0, 0])
})
