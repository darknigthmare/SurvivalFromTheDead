import { test } from 'node:test'
import assert from 'node:assert/strict'
import { profile, loadout, record } from '../src/profile.mjs'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { metroStops } from '../src/metro-layout.mjs'
import { pilotSites, pilotTarget, pilotDesk } from '../src/pilot.mjs'
import { journal } from '../src/careers.mjs'
import { createVisit, visitStep } from '../src/refuge.mjs'

const dt = 1 / 60
function begin(p) {
  const g = createGame({ ...loadout(p), seed: 1151, hooks: fieldHooks(p.base), mode: 'classic' })
  deploy(g)
  land(g)
  const s = metroStops[0]
  Object.assign(g.player, { x: s.x + 1.52, z: s.z })
  step(g, { use: true }, dt)
  assert.equal(g.phase, 'metro')
  g.actors = []
  g.horde = 0
  return g
}
function walk(g, x, z) {
  const p = g.player
  for (let i = 0; i < 1200; i++) {
    if (Math.hypot(p.x - x, p.z - z) < 0.12) return
    p.yaw = Math.atan2(p.x - x, p.z - z)
    step(g, { forward: 1, sprint: true }, dt)
  }
  assert.fail('Obstacle à ' + [p.x, p.z] + ' vers ' + [x, z])
}
function use(g, ticks = 1) {
  for (let i = 0; i < ticks; i++) step(g, { use: i === 0 }, dt)
}
test('Vol 07 · accès lié aux archives, ancien profil et interruption du décodage', () => {
  const locked = profile({ alpineFile: 2, base: { pilotReady: true, pilotLog: ['seal'] } })
  assert.deepEqual(locked.base.pilotLog, [])
  assert.equal(pilotTarget(begin(locked)), null)
  const p = profile({ alpineFile: 3, base: { pilotLog: ['bad', '__proto__', null] } })
  assert.deepEqual(p.base.pilotLog, [])
  const g = begin(p)
  assert.equal(pilotTarget(g).code, 'P')
  walk(g, -54, 7.14)
  walk(g, -46.5, 7.14)
  use(g, 41)
  assert.ok(g.pilot.task)
  walk(g, -41, 7.14)
  assert.ok(!g.pilot.task && !g.pilot.played)
  record(p, Object.assign(g, { outcome: 'dead', pilot: { played: true, choice: 'relay' } }))
  assert.deepEqual(p.base.pilotLog, [])
})

test('Vol 07 · les deux conclusions à pied avec extraction M2, relecture et souvenir au refuge', (t) => {
  let p = profile({ alpineFile: 3 })
  for (const [choice, sign] of [
    ['relay', -1],
    ['seal', 1],
  ]) {
    const g = begin(p)
    walk(g, -54, 7.14)
    walk(g, -46.5, 7.14)
    use(g, 100)
    assert.ok(g.pilot.played)
    assert.equal(pilotTarget(g).code, 'ϟ')
    walk(g, 0, 7.14)
    use(g)
    assert.deepEqual(
      pilotSites(g).map((s) => s.code),
      ['R', 'S'],
    )
    const x = sign * 23.5
    walk(g, x, 7.14)
    walk(g, x, 37.24)
    use(g, 130)
    assert.equal(g.pilot.choice, choice)
    assert.equal(pilotTarget(g), null)
    assert.equal(!!(g.noise?.until > g.time), choice === 'relay')
    walk(g, x, 7.14)
    walk(g, 54, 7.14)
    walk(g, 54, -2.3)
    use(g)
    assert.ok(g.extraction)
    for (let k = 0; k < 2000 && g.phase === 'metro'; k++) step(g, {}, dt)
    assert.equal(g.outcome, 'extracted')
    t.diagnostic(choice + ' · ' + g.time.toFixed(2) + ' s')
    record(p, g)
    p = profile(JSON.parse(JSON.stringify(p)))
    assert.equal(p.base.pilotLog.at(-1), choice)
    const r = createVisit(p)
    Object.assign(r.player, { x: pilotDesk.x + 1.24, z: pilotDesk.z })
    visitStep(r, { use: true }, dt)
    assert.ok(r.events.some((e) => e.type === 'station' && e.page === 'journal'))
  }
  assert.deepEqual(p.base.pilotLog, ['relay', 'seal'])
  const log = journal(p, () => '')
  assert.match(log, /Une voix en clair/)
  assert.match(log, /Le secret de la ligne 07/)
})
