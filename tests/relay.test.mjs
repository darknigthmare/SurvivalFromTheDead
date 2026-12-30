import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { guardPost, provision, newBase, radio, production } from '../src/outpost.mjs'
import { decode, encode, hostFiles } from '../scripts/relay.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { terminal, platform } from '../src/metro-layout.mjs'
import { restoreMetroSpace } from '../src/metro.mjs'

const tick = 1 / 60
function ground(votes = ['gate', 'gate']) {
  const g = createTeam(
    votes.map(() => 'rifle'),
    800,
  )
  provision(g, newBase(), votes)
  g.player.z = -6
  teamStep(g, [{ jump: true }])
  for (let i = 0; i < 367; i++) teamStep(g)
  assert.equal(g.phase, 'ground')
  return g
}
test('Poste Nord, majorité, départage, aucun surcoût, protection des stocks', () => {
  const g = ground(['mill', 'lab', 'lab'])
  assert.equal(g.post.base.lab, 1)
  assert.equal(g.post.base.stock, 0)
  assert.equal(g.squad[2].medkits, 3)
  assert.equal(ground(['mill', 'gate']).post.base.mill, 1)
  assert.equal(ground(['', 'lab']).post.base.stock, 3)
  assert.equal(ground(['__proto__', 'bad']).post.life, 100)
  assert.equal(ground().post.life, 135)
  const base = { ...newBase(), gate: 3, stock: 99 }
  provision(g, base, ['gate'])
  assert.deepEqual(g.post.base, base)
  assert.deepEqual(production(g, 'hold').stock, 99)
})
test('Défense optionnelle, deux assauts, rappel, soutien et règlement unique même après redémarrage', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'poste-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const g = ground()
  guardPost(g, tick)
  assert.equal(g.post.status, 'idle')
  Object.assign(g.player, { x: radio.x, z: radio.z + 2 })
  guardPost(g, tick)
  assert.equal(g.post.status, 'alarm')
  g.player.x = 0
  g.actors = []
  for (let i = 0; i < 1340; i++) {
    g.time += tick
    guardPost(g, tick)
  }
  assert.equal(g.post.wave, 2)
  assert.ok(g.actors.length >= 7)
  assert.equal(g.post.status, 'alarm')
  g.player.x = radio.x
  const count = g.player.reserve
  guardPost(g, tick)
  guardPost(g, tick)
  assert.equal(g.post.status, 'safe')
  assert.equal(g.player.reserve, count + 24)
  const files = hostFiles(dir)
  files.checkpoint({ id: 'alpha', g })
  assert.equal(files.resume().g.post.life, 135)
  g.outcome = 'extracted'
  files.settle({ id: 'alpha', g })
  files.settle({ id: 'alpha', g })
  assert.equal(hostFiles(dir).base().stock, 8)
  assert.equal(hostFiles(dir).base().runs, 1)
  assert.throws(() => files.settle({ id: 'beta', g }), /Conflit/)
  g.post.base = files.base()
  files.settle({ id: 'beta', g })
  writeFileSync(join(dir, 'poste.json'), '{')
  const recovered = hostFiles(dir)
  assert.equal(recovered.base().last, 'alpha')
  assert.equal(recovered.restored, true)
})
test('Destruction de la radio, poursuite de l’opération et réapprovisionnement minimal', () => {
  const g = ground()
  g.actors = []
  Object.assign(g.player, { x: radio.x, z: radio.z + 2 })
  spawn(g, 'walker', { x: radio.x, z: radio.z + 1 })
  for (let i = 0; i < 1200; i++) {
    g.time += tick
    guardPost(g, tick)
  }
  assert.equal(g.post.status, 'lost')
  assert.equal(g.post.life, 0)
  assert.equal(g.outcome, null)
  g.outcome = 'dead'
  assert.equal(production(g, 'delta').stock, 1)
})
test('Relais en véhicule et sous terre, identités reconstruites, pas de duplication ni de perte des grilles', () => {
  let g = ground()
  Object.assign(g.player, { x: 1, z: 5 })
  teamStep(g, [{ use: true }])
  assert.equal(g.player.vehicleId, 0)
  const reload = () => decode(encode({ id: 'gamma', g })).g
  g = reload()
  assert.equal(g.vehicle, g.vehicles[0])
  assert.equal(g.player, g.squad[0])
  assert.equal(g.player.raid, g.raid)
  teamStep(g, [{ use: true }])
  for (const p of g.squad) Object.assign(p, { x: 8.5, z: 48 + 0.25 * p.slot })
  teamStep(g, [{ use: true }])
  assert.equal(g.phase, 'metro')
  g = reload()
  assert.ok(g.metro.space.road.length)
  assert.ok(g.metro.surface.vehicles.length)
  g.metro.aboard = true
  g.metro.power = true
  g.metro.boardedAt = g.metro.clock
  g.extraction = { exit: terminal, progress: 0 }
  restoreMetroSpace(g.metro)
  for (const p of g.squad) Object.assign(p, { x: terminal.x + p.slot, z: platform.rail })
  g = reload()
  const rendered = {}
  applyFrame(rendered, JSON.parse(JSON.stringify(snapshot(g, 0))))
  assert.equal(rendered.extraction.exit, terminal)
  assert.ok(rendered.metro.space)
  teamStep(g)
  assert.ok(g.extraction.progress > 0)
  assert.throws(() => decode('{"version":3}'))
})

test('un relais ancien ou réduit à un joueur ne remplace jamais le dernier point valide', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'reprise-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const files = hostFiles(dir)
  const g = ground()
  assert.equal(files.checkpoint({ id: 'alpha', g }), true)
  g.squad[1].left = true
  assert.equal(files.checkpoint({ id: 'solo', g }), false)
  const saved = files.resume()
  assert.equal(saved.id, 'alpha')
  assert.equal(saved.g.squad.filter((p) => !p.left).length, 2)
  g.outcome = 'dead'
  files.settle({ id: 'beta', g })
  files.checkpoint(saved)
  assert.throws(() => files.resume(), /poste local/)
  assert.equal(files.base().last, 'beta')
})
