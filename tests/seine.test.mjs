import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step, deploy, land } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { clock, west, hatches, slip, line } from '../src/paris-layout.mjs'
import { relay, pier, entries, access } from '../src/seine-layout.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { navigator, clear, distance } from '../src/sim-space.mjs'
import { profile, record } from '../src/profile.mjs'
const dt = 1 / 60
function play(g, input = {}, n = 1) {
  for (let i = 0; i < n && !g.outcome; i++) {
    g.actors = []
    g.horde = 0
    if (g.squad) teamStep(g, [input])
    else step(g, input, dt)
  }
}
function at(g, target) {
  for (const [i, p] of (g.squad ?? [g.player]).entries())
    Object.assign(p, { x: target.x + (i % 2) * 0.9, z: target.z + Math.floor(i / 2) * 0.88 })
  play(g, { use: true })
}
const copy = (g) => decode(encode({ id: 'seine', g })).g
function start() {
  const g = createTeam(['rifle', 'smg', 'shotgun', 'rifle'], 42, 'cargo', false, 'paris')
  provision(g, newBase(), ['lab', 'lab'])
  g.squad[0].z = -6
  teamStep(g, [{ jump: true }])
  for (let i = 0; i < 380 && g.phase === 'drop'; i++) teamStep(g)
  assert.equal(g.phase, 'paris')
  at(g, clock)
  at(g, west)
  return g
}
test('Paris · la première caisse est prise par le deuxième joueur et reste vide à la reprise', () => {
  const g = start()
  assert.ok(g.paris.recording)
  const c = g.crates.find((c) => c.kind === 'medical')
  const p = g.squad[1]
  Object.assign(p, { x: c.x, z: c.z })
  const cash = p.loot,
    initial = g.squad[0].loot
  teamStep(g, [{}, { use: true }])
  assert.ok(p.loot > cash)
  assert.equal(g.squad[0].loot, initial)
  const h = copy(g)
  teamStep(h, [{}, { use: true }])
  assert.equal(h.squad[1].loot, p.loot)
})

test('Paris · relais de serveur pendant la copie, pont coupé et embarquement à quatre', () => {
  let g = start()
  play(g, {}, 158)
  g = copy(g)
  play(g, {}, 145)
  assert.ok(g.paris.west)
  Object.assign(g.squad[0], access[0])
  play(g, { use: true })
  assert.equal(g.paris.river, false)
  at(g, access[0])
  assert.ok(g.paris.river)
  assert.ok(clear({ x: -41, z: 42 }, { x: -41, z: 36 }, 0, 0, 0.4, g))
  play(g, {}, 1300)
  assert.ok(g.paris.closed)
  g = copy(g)
  assert.ok(!clear({ x: -41, z: 42 }, { x: -41, z: 36 }, 0, 0, 0.4, g))
  const frame = {}
  const state = JSON.parse(JSON.stringify(snapshot(g, 2)))
  assert.equal(state.paris.riverHidden, undefined)
  applyFrame(frame, state)
  assert.ok(frame.paris.river)
  assert.ok(!clear({ x: -41, z: 42 }, { x: -41, z: 36 }, 0, 0, 0.4, frame))
  at(g, pier)
  assert.ok(!g.extraction)
  at(g, relay)
  at(g, pier)
  g.squad[3].x -= 13
  play(g, {}, 90)
  assert.equal(g.extraction.progress, 0)
  assert.equal(g.extraction.ready, 3)
  g.squad[3].x += 13
  play(g, {}, 240)
  g = copy(g)
  play(g, {}, 241)
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.extraction.exit.id, 'nord')
  assert.equal(
    g.squad.reduce((v, p) => v + p.loot, 0),
    440,
  )
  const p = profile()
  record(p, g)
  assert.equal(p.riverTeam, 1)
  assert.equal(p.northBank, 1)
})
test('Paris · changement collectif de niveau, sécurisation et repli rive gauche', () => {
  let g = start()
  play(g, {}, 310)
  at(g, hatches[0])
  play(g, {}, 80)
  at(g, line)
  play(g, {}, 192)
  assert.ok(g.paris.secure)
  at(g, hatches[2])
  play(g, {}, 80)
  at(g, access[1])
  play(g, {}, 1500)
  assert.ok(!g.paris.closed)
  assert.ok(g.paris.river)
  at(g, relay)
  g = copy(g)
  at(g, entries[0])
  play(g, {}, 80)
  assert.ok(!g.paris.river)
  at(g, slip)
  play(g, {}, 490)
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.extraction.exit.id, 'seine')
})
for (const i of [0, 1])
  test('Paris · traversée complète et sortie à pied ' + access[i].name, (t) => {
    const g = createGame({ mode: 'paris', seed: 42 })
    deploy(g)
    land(g)
    const p = g.player
    let length = 0
    for (const target of [clock, west, access[i], relay, pier]) {
      const nav = navigator(g)
      let n = 9000
      while (distance(p, target) > 1.5 && n-- > 0) {
        const next = nav(p, target, g.time)
        const { x, z } = p
        p.yaw = Math.atan2(p.x - next.x, p.z - next.z)
        play(g, { forward: 1, sprint: true })
        length += Math.hypot(p.x - x, p.z - z)
      }
      assert.ok(n > 0, JSON.stringify({ name: target.name, x: p.x, z: p.z }))
      play(g, { use: true })
      if (target === west) play(g, {}, 305)
    }
    play(g, {}, 485)
    assert.equal(g.outcome, 'extracted')
    t.diagnostic(length.toFixed(1) + ' m · ' + g.time.toFixed(2) + ' s hors combat')
  })
