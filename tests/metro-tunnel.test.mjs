import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { applyFrame } from '../src/online.mjs'
import { descend, metroGoal } from '../src/metro.mjs'
import { metroStops, platform, terminal, gangway, rearOffset } from '../src/metro-layout.mjs'
import { tunnelMap, ladder, emergency, doorsAt } from '../src/metro-tunnel.mjs'
import { distance, clear, street } from '../src/sim-space.mjs'

const dt = 1 / 60,
  use = { use: true },
  aim = { aim: true },
  x = terminal.x,
  z = platform.rail
function tick(g, n = 1, input = {}) {
  for (let i = 0; i < n && !g.outcome; i++)
    g.squad ? teamStep(g, Array.isArray(input) ? input : [input]) : step(g, input, dt)
}
function quiet(g) {
  g.horde = 0
  g.actors = []
}
function train(n = 1) {
  const g = n === 1 ? createGame({ seed: 27 }) : createTeam(Array(n).fill('rifle'), 27)
  deploy(g)
  land(g)
  if (n > 1) provision(g, newBase(), [])
  descend(g, metroStops[0])
  for (const p of g.squad ?? [g.player]) Object.assign(p, { x: terminal.x, z: terminal.z, y: 0 })
  g.metro.power = true
  g.metro.clock = 12
  tick(g, 1, use)
  assert.ok(g.metro.aboard)
  quiet(g)
  return g
}
function walk(g, x, z, sprint = false) {
  const p = g.player
  for (let i = 0; i < 800; i++) {
    if (distance(p, { x, z }) < 0.091) return
    if (g.outcome) break
    p.yaw = Math.atan2(p.x - x, p.z - z)
    tick(g, 1, { forward: 1, sprint })
  }
  assert.fail('Obstacle en ' + [p.x, p.z] + ' vers ' + [x, z])
}
function stop(g, brace = true) {
  walk(g, emergency.x, z)
  assert.match(g.prompt.text, /Frein/)
  tick(g, 1, { use: true, aim: brace })
  assert.equal(g.extraction.progress, 0)
  assert.match(metroGoal(g), /Freinage/)
  assert.ok(!clear({ x, z }, { x, z: -2 }, 1.42, 1.42, 0.34, g))
  tick(g, doorsAt * 60 - 1, brace ? aim : {})
  assert.equal(g.metro.brake.open, false)
  tick(g)
  assert.equal(g.metro.brake.open, true)
  assert.ok(clear({ x, z }, { x, z: -2 }, 1.42, 1.42, 0.34, g))
  for (const o of [...g.actors, ...g.crates]) {
    assert.ok(clear(o, o, 0, 0, o.radius ?? 0.33, g), JSON.stringify(o))
    assert.ok(distance(street(o.x, o.z, g), o) < 1.32, 'Grille isolée ' + [o.x, o.z])
  }
  quiet(g)
}
test('Freinage · impulsion, visée, choc unique, réarmement et coût du retard', (t) => {
  const normal = train(),
    start = normal.time
  tick(normal, 520)
  assert.equal(normal.outcome, 'extracted')
  for (const brace of [false, true]) {
    const g = train()
    g.player.armor = 0
    stop(g, brace)
    if (brace) assert.equal(g.player.hp, 100)
    else assert.equal(g.player.hp, 91)
    assert.ok(g.player.x < terminal.x + 7.61)
    tick(g, 1, use)
    assert.ok(g.metro.brake)
    for (let i = 0; i < 240 && !g.metro.restarted; i++) tick(g, 1, use)
    assert.ok(g.metro.restarted)
    assert.equal(g.extraction.progress, 0)
    assert.ok(!clear({ x, z }, { x, z: -2 }, 1, 1, 0.34, g))
    tick(g, 479)
    assert.ok(!g.outcome)
    tick(g)
    assert.equal(g.outcome, 'extracted')
    assert.ok(g.time - normal.time >= 6.3)
    t.diagnostic(
      'Référence ' +
        (normal.time - start).toFixed(2) +
        ' s · Freinage ' +
        (brace ? 'en visée' : 'libre') +
        ' ' +
        (g.time - start).toFixed(2) +
        ' s · +' +
        (g.time - normal.time).toFixed(2) +
        ' s',
    )
  }
})
test('Coursive M2 · porte 01, détour par le local, retour au train, coffre et reprise du départ', (t) => {
  const g = train()
  const start = g.time
  stop(g)
  walk(g, x, z)
  walk(g, x, -2.61)
  walk(g, 46.6, -2.61)
  walk(g, 43.53, -2.61)
  walk(g, 41.76, -1.7)
  walk(g, 41.76, 3.98)
  walk(g, 39.12, 4.52)
  tick(g, 1, use)
  assert.ok(g.player.loot > 0)
  walk(g, 38.16, 4.52)
  walk(g, 38.16, 1.25)
  walk(g, 27.35, 1.25)
  walk(g, 27.35, -1.74)
  walk(g, 42.56, -1.74)
  walk(g, 43.37, -2.64)
  walk(g, x, -2.64)
  walk(g, x, z)
  walk(g, emergency.x, z)
  tick(g, 1, use)
  assert.ok(g.metro.restarted)
  tick(g, 480)
  assert.equal(g.outcome, 'extracted')
  t.diagnostic('Départ après détour · ' + (g.time - start).toFixed(2) + ' s')
})
test('Sortie de secours · le train est annulé, les ressources du métro survivent à la remontée', () => {
  const g = train()
  const stores = g.metro.station.crates
  stop(g)
  walk(g, x, z)
  walk(g, x, -2.71)
  walk(g, 43.22, -2.71)
  walk(g, 42.14, -1.83)
  walk(g, ladder.x, ladder.z)
  tick(g, 1, use)
  assert.equal(g.phase, 'ground')
  assert.equal(g.extraction, null)
  assert.equal(g.subway.crates, stores)
  assert.equal(g.subway.aboard, false)
  assert.ok(distance(g.player, metroStops[1]) < 2.45)
  tick(g, 1, use)
  assert.equal(g.phase, 'metro')
  assert.ok(g.metro.emergencyUsed)
  assert.equal(g.crates, stores)
  assert.ok(g.metro.power)
})
test('À quatre · reprise pendant le freinage, deux portes, refus du départ à distance, sortie avec blessé', () => {
  let g = train(4)
  tick(g, 70)
  Object.assign(g.squad[0], emergency)
  Object.assign(g.squad[1], gangway, { x: gangway.x + 0.84 })
  teamStep(g, [use, use])
  assert.ok(g.metro.linked && g.metro.brake)
  quiet(g)
  tick(g, 71)
  g = decode(encode({ id: 'm2', g })).g
  tick(g, 73)
  assert.ok(g.metro.brake.open)
  quiet(g)
  assert.equal(g.metro.space, tunnelMap(true))
  assert.ok(clear({ x, z }, { x: x + rearOffset, z }, 1.41, 1.4, 0.33, g))
  const view = {}
  applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, 2))))
  assert.equal(view.metro.space, tunnelMap(true))
  assert.ok(!view.metro.station)
  tick(g, 180)
  Object.assign(g.squad[0], emergency)
  Object.assign(g.squad[2], ladder)
  teamStep(g, [use, {}, use])
  assert.ok(g.metro.brake)
  assert.match(g.squad[0].prompt.text, /3\/4/)
  assert.match(g.squad[2].prompt.text, /1\/4/)
  g = decode(encode({ id: 'm2', g })).g
  for (const p of g.squad) Object.assign(p, ladder, { x: ladder.x + p.slot * 0.6 })
  g.squad[3].hp = 0
  tick(g)
  teamStep(g, [{}, {}, { carry: true }])
  assert.equal(g.squad[3].carriedBy, 2)
  tick(g, 1, use)
  assert.equal(g.phase, 'ground')
  assert.ok(g.squad[3].down)
  for (const p of g.squad) assert.ok(clear(p, p, 0, 0, p.radius, g))
})

test('Coursive M2 · les rails défilent sans déplacement de la porte ouverte', async () => {
  const { Group } = await import('three')
  const { runArt } = await import('../src/metro-tunnel-art.mjs')
  const root = new Group()
  const displayed = []
  const render = runArt(root, {}, (b, x, y, z, w, angle, i) => displayed.push(i))
  const m = { clock: 0, aboard: false }
  render(m)
  const [track, gallery] = root.children
  assert.equal(track.visible, false)
  Object.assign(m, { aboard: true, boardedAt: 0, clock: 1.21 })
  render(m)
  assert.equal(track.visible, true)
  assert.equal(gallery.visible, false)
  const at = track.position.x
  m.clock += 0.23
  m.brake = { at: m.clock }
  render(m)
  assert.notEqual(track.position.x, at)
  assert.ok(gallery.position.x > 9)
  m.clock += doorsAt
  render(m)
  assert.ok(gallery.visible)
  assert.equal(gallery.position.x, 0)
  const stopped = track.position.x
  m.clock += 15
  render(m)
  assert.equal(track.position.x, stopped)
  assert.deepEqual([...new Set(displayed)].sort(), [24, 25, 26, 27])
  root.traverse((o) => {
    if (o.instanceMatrix) assert.ok(o.instanceMatrix.array.every(Number.isFinite))
  })
})

test('Relance commune · aucun équipier déconnecté ne part et les portes se referment', () => {
  const g = train(3)
  tick(g, 80)
  for (const p of g.squad) Object.assign(p, emergency)
  teamStep(g, [use, use, use])
  tick(g, doorsAt * 60)
  quiet(g)
  tick(g, 180)
  g.squad[2].disconnected = true
  teamStep(g, [use, use, use])
  assert.ok(g.metro.brake)
  g.squad[2].disconnected = false
  teamStep(g, [use, use, use])
  assert.ok(g.metro.restarted)
  assert.equal(g.extraction.progress, 0)
  assert.ok(!clear({ x, z }, { x, z: -2.61 }, 1, 1, 0.34, g))
  tick(g, 480)
  assert.equal(g.outcome, 'extracted')
})
