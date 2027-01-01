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
import { clear, distance, navigator } from '../src/sim-space.mjs'
import { trainPosts, destination } from '../src/tokyo-journey.mjs'
import { panels } from '../src/tokyo.mjs'
import { wardLayout } from '../src/tokyo-layout.mjs'
import { readField } from '../src/field-report.mjs'
import { prepare, committed } from '../src/infected-attack.mjs'

const tick = (g, n = 1, cmd = []) => {
  for (let i = 0; i < n && !g.outcome; i++) {
    g.actors = []
    teamStep(g, cmd)
    g.events.length = 0
  }
}
function action(g, n = 0, cmd = { use: true }) {
  const inputs = []
  inputs[n] = cmd
  tick(g, 1, inputs)
}
const at = (p, t) => Object.assign(p, { x: t.x, z: t.z, y: 0, vy: 0 })
const pose = (g, t) => g.squad.forEach((p) => at(p, t))
const copy = (g) => decode(encode({ id: 'ligne', g })).g
const view = (g, n) => {
  const game = {}
  applyFrame(game, JSON.parse(JSON.stringify(snapshot(g, n))))
  return game
}
function start(n = 2) {
  const g = createTeam(Array(n).fill('rifle'), 42, 'cargo', false, 'tokyo')
  provision(g, newBase(), [])
  g.player.z = -6
  teamStep(g, [{ jump: true }])
  assert.equal(g.phase, 'drop')
  const trip = copy(g)
  for (let i = 0; i < 390 && trip.phase === 'drop'; i++) teamStep(trip)
  assert.equal(trip.phase, 'tokyo')
  return trip
}
const loot = (g) => g.squad.reduce((total, p) => total + p.loot, 0)
function quai(n = 2, path = 'IFBA') {
  const g = start(n)
  for (const [i, id] of [...path].entries()) {
    const p = g.squad[i % n],
      panel = panels[id]
    at(p, panel)
    action(g, p.slot)
    assert.equal(g.tokyo.work?.code, id)
    tick(g, Math.ceil(panel.duration * 60) + 110)
  }
  tick(g, 680)
  assert.equal(loot(g), path === 'IFBA' ? 330 : 280)
  return copy(g)
}
function voiture(n = 2, path) {
  const g = quai(n, path)
  pose(g, panels.X)
  action(g)
  tick(g, 340)
  assert.equal(g.tokyo.journey.stage, 'isolate')
  at(g.squad[0], trainPosts.D)
  action(g)
  assert.equal(g.tokyo.journey.stage, 'choice')
  return copy(g)
}
function quartier(route, n = 2) {
  const g = voiture(n, route === 'S' ? 'IGAL' : 'IFBA')
  pose(g, trainPosts[route])
  tick(
    g,
    1,
    g.squad.map(() => ({ use: true })),
  )
  tick(g, 2400)
  assert.equal(g.tokyo.journey.stage, 'arrival')
  pose(g, destination(route))
  action(g)
  tick(g, 60)
  assert.equal(g.tokyo.ward.route, route)
  return copy(g)
}
function sortie(route, n = 2) {
  const g = quartier(route, n)
  const { posts } = wardLayout(route)
  for (const [i, id] of [...(route === 'S' ? 'JNT' : 'HVT')].entries()) {
    at(g.squad[i % n], posts[id])
    action(g, i % n)
    assert.equal(g.tokyo.ward.done[id], true)
    const sum = loot(g)
    action(g, i % n)
    assert.equal(loot(g), sum)
  }
  assert.equal(loot(g), route === 'S' ? 665 : 560)
  pose(g, posts.Z)
  return copy(g)
}

test('Tokyo · un seul opérateur, interruption, identité de la cible après relais', () => {
  let g = start()
  const a = g.actors[0],
    p = g.squad[1]
  a.kind = 'walker'
  prepare(g, a, p)
  g = copy(g)
  assert.equal(g.actors[0].strikeTarget, g.squad[1])
  Object.assign(g.actors[0], { x: g.squad[1].x, z: g.squad[1].z + 1, yaw: 0 })
  let hit
  committed(g, g.actors[0], 0.5, (_g, _a, target) => {
    hit = target
  })
  assert.equal(hit, g.squad[1])
  pose(g, panels.I)
  action(g, 1)
  action(g, 0)
  g = copy(g)
  assert.equal(view(g, 0).tokyo.remoteWork.slot, 1)
  assert.equal(view(g, 1).tokyo.work.slot, 1)
  action(g, 1, { fire: true })
  assert.equal(g.tokyo.work, null)
  action(g)
  g.squad[0].disconnected = true
  tick(g)
  assert.equal(g.tokyo.work, null)
  assert.equal(g.tokyo.radio, false)
})

test('Tokyo · attente X, placement de la file, isoler D sans enfermer un partenaire', () => {
  let g = quai(4)
  at(g.squad[0], panels.X)
  action(g)
  tick(g, 98)
  assert.equal(g.extraction.ready, 1)
  assert.match(view(g, 2).tokyo.assembly, /1\/4 .*J2/)
  pose(g, panels.X)
  g.squad[1].disconnected = true
  tick(g, 99)
  assert.equal(g.extraction.progress, 0)
  assert.match(g.tokyo.assembly, /Hors ligne J2/)
  g.squad[1].disconnected = false
  tick(g, 68)
  g = copy(g)
  assert.equal(g.tokyo.journey.stage, 'boarding')
  assert.equal(view(g, 3).tokyo.journey.entries, undefined)
  action(g, 2, { jump: true })
  assert.equal(g.tokyo.journey.stage, 'boarding')
  tick(g, 270)
  assert.equal(new Set(g.squad.map((p) => p.x)).size, 4)
  at(g.squad[0], { x: -15, z: -85.35 })
  at(g.squad[3], trainPosts.D)
  action(g, 3)
  assert.equal(g.tokyo.journey.sealed, false)
  at(g.squad[0], trainPosts.R)
  action(g, 3)
  assert.ok(g.tokyo.journey.sealed)
  assert.equal(clear({ x: -13, z: -85.35 }, { x: -9, z: -85.35 }, 1, 1, 0, view(g, 0)), false)
})

test('Tokyo · scrutin modifiable, coupure, partage des voix, sortie Y à plusieurs', () => {
  let g = voiture()
  at(g.squad[0], trainPosts.R)
  at(g.squad[1], trainPosts.S)
  action(g, 1)
  action(g, 1)
  assert.deepEqual(g.tokyo.journey.votes, [null, null])
  action(g, 1)
  action(g)
  tick(g, 45)
  assert.ok(g.tokyo.journey.confirm > 0)
  g.squad[0].disconnected = true
  tick(g, 150)
  assert.equal(g.tokyo.journey.confirm, 0)
  assert.deepEqual(g.tokyo.journey.ballot.waiting, [0])
  g = copy(g)
  assert.deepEqual(g.tokyo.journey.votes, ['R', 'S'])
  tick(g)
  assert.match(readField(view(g, 1), { diegetic: true }, 'auto').status, /Égalité/)
  tick(g, 124)
  assert.equal(g.tokyo.journey.route, 'R')
  g = copy(g)
  tick(g, 2300)
  const to = destination('R')
  at(g.squad[1], to)
  action(g, 1)
  tick(g, 88)
  assert.equal(g.extraction.ready, 1)
  g = copy(g)
  at(g.squad[0], to)
  tick(g, 62)
  assert.equal(g.tokyo.ward.route, 'R')
  assert.equal(g.extraction, null)
})

test('Tokyo · triage à trois, récompenses uniques, sortie Z interrompue puis reprise', () => {
  let g = sortie('S', 3)
  action(g)
  tick(g, 181)
  assert.ok(g.extraction.progress > 0.37)
  at(g.squad[1], wardLayout('S').posts.T)
  tick(g, 2)
  assert.equal(g.extraction.progress, 0)
  at(g.squad[1], wardLayout('S').posts.Z)
  tick(g, 149)
  g = copy(g)
  tick(g, 324)
  assert.equal(g.outcome, null)
  tick(g, 10)
  assert.equal(g.outcome, 'extracted')
})

test('Tokyo · de l’atterrissage à Z à deux, uniquement par les commandes du jeu', (t) => {
  const g = start()
  let metres = 0
  function walk(post) {
    const paths = g.squad.map(() => navigator(g))
    let max = 14200
    while (g.squad.some((p) => distance(p, post) > 1.17) && --max) {
      const { x, z } = g.player
      tick(
        g,
        1,
        g.squad.map((p, i) => {
          if (distance(p, post) <= 1.17) return {}
          const w = paths[i](p, post, g.time)
          return { yaw: Math.atan2(p.x - w.x, p.z - w.z), forward: 1, sprint: true }
        }),
      )
      metres += Math.hypot(g.player.x - x, g.player.z - z)
    }
    assert.ok(max, JSON.stringify([post, g.squad.map((p) => [p.x, p.z])]))
  }
  const startTime = g.time
  for (const id of 'IFBA') {
    walk(panels[id])
    action(g)
    tick(g, Math.ceil(panels[id].duration * 60) + 107)
  }
  tick(g, 680)
  walk(panels.X)
  action(g)
  tick(g, 320)
  walk(trainPosts.D)
  action(g)
  walk(trainPosts.R)
  tick(g, 1, [{ use: true }, { use: true }])
  tick(g, 2400)
  walk(destination('R'))
  action(g)
  tick(g, 66)
  assert.equal(g.tokyo.ward.route, 'R')
  for (const id of 'HVTZ') {
    walk(wardLayout('R').posts[id])
    action(g, 1)
  }
  tick(g, 481)
  assert.equal(g.outcome, 'extracted')
  t.diagnostic(Math.round(metres) + ' m, ' + Math.round(g.time - startTime) + ' s')
})

test('Tokyo · socket privée, reprise de J2 et reçu final rejouable sans double paiement', async (t) => {
  const temp = mkdtempSync(join(tmpdir(), 'sftd-rail-'))
  const server = createServer(),
    profiles = accountsAt(temp)
  const g = sortie('R')
  const squads = attachSquads(server, profiles, {
    saved: { g, id: 'ligne03' },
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
  assert.equal(a.lobby.operation, 'tokyo')
  assert.equal(b.state.tokyo.ward.route, 'R')
  a.send(JSON.stringify({ type: 'input', use: true }))
  await until(() => a.state.extraction?.progress > 0)
  b.terminate()
  await until(() => g.squad[1].disconnected && g.extraction?.ready === 1)
  assert.equal(g.extraction.progress, 0)
  const c = await connect({ resume: b.ticket })
  await until(() => c.state?.extraction?.progress > 0)
  assert.equal(c.state.player.slot, 1)
  assert.equal(c.state.player.loot, b.state.player.loot)
  g.actors = []
  tick(g, 395)
  await until(() => a.state.receipt && c.state.receipt)
  assert.equal(a.state.receipt, 'ligne03/1')
  assert.equal(c.state.receipt, 'ligne03/2')
  const retry = await connect({ resume: c.ticket })
  await until(() => retry.state)
  assert.equal(retry.state.receipt, c.state.receipt)
  for (const key of keys) {
    const account = profiles.open(key)
    assert.equal(account.summary().evacs, 1)
    assert.equal(account.summary().games, 1)
    assert.deepEqual(account.load().receipts, ['ligne03'])
  }
})

test('Tokyo · vote du membre parti retiré, relais dégradé rejeté, aucune destination envoyée par le client', () => {
  const g = voiture(3)
  at(g.squad[0], trainPosts.R)
  at(g.squad[1], trainPosts.S)
  at(g.squad[2], trainPosts.S)
  tick(g, 1, [{ use: true, vote: 'S' }, { use: true }, { use: true }])
  assert.deepEqual(g.tokyo.journey.votes, ['R', 'S', 'S'])
  const data = JSON.parse(encode({ id: 'ligne', g }))
  data.game.tokyo.journey.votes[0] = 'Z'
  assert.throws(() => decode(JSON.stringify(data)), /invalide/)
  g.squad[2].left = true
  tick(g, 121)
  assert.equal(g.tokyo.journey.route, 'R')
  assert.equal(g.tokyo.journey.ballot.total, 2)
})
