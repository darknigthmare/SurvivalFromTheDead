import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { decode, encode } from '../scripts/relay.mjs'
import { applyFrame } from '../src/online.mjs'
import { operationVote } from '../src/operations.mjs'
import { clear, distance, navigator } from '../src/sim-space.mjs'
import { backStreets, nySpace, stationsOf } from '../src/manhattan-layout.mjs'
import { manhattanTarget } from '../src/manhattan.mjs'

const drivers = new WeakSet()
const tick = (g, n, commands = []) => {
  for (let i = 0; i < n; ++i) engage(g, commands)
}
const use = (g) =>
  engage(
    g,
    g.squad.map(() => ({ use: true })),
  )
const resume = (g) => decode(encode({ id: 'm12', g })).g
const point = (g, code) => stationsOf(g).find((v) => v.code === code)
function launch(halo = false, n = 4) {
  const g = createTeam(['rifle', 'smg', 'rifle', 'smg'].slice(0, n), 79, 'cargo', false, 'nyc')
  provision(g, newBase(), [])
  g.halo = halo
  g.player.z = -6
  engage(g, [{ jump: true }])
  assert.equal(g.phase, 'drop')
  for (let k = 0; k < 2000 && g.phase === 'drop'; k++) teamStep(g)
  assert.equal(g.phase, 'earth')
  assert.equal(g.earth.id, 'nyc')
  assert.equal(g.actors.length, 25)
  assert.equal(g.manhattan.room, 'street')
  assert.ok(g.squad.every((p) => clear(p, p, 0, 0, p.radius, g)))
  return g
}
function pose(g, code) {
  const pos = point(g, code)
  for (const p of g.squad) Object.assign(p, { x: pos.x, z: pos.z })
}
function walk(g, code) {
  const dest = point(g, code)
  const route = navigator(g)
  let last = Infinity,
    idle = 0
  for (let n = 0; n < 11000; n++) {
    if (g.squad.every((p) => distance(p, dest) < 1.17 && clear(p, dest, 0, 0, 0, g))) return
    const to = g.squad.map((p) => {
      if (distance(p, dest) < 1.17 && clear(p, dest, 0, 0, 0, g)) return {}
      const goal = route(p, dest, g.time)
      return { yaw: Math.atan2(p.x - goal.x, p.z - goal.z), forward: 1, sprint: true }
    })
    engage(g, to)
    const gap = g.squad.reduce((v, p) => v + distance(p, dest), 0)
    if (Math.abs(gap - last) < 0.0001) idle++
    else idle = 0
    last = gap
    if (idle > 400 || g.outcome) break
  }
  assert.fail(
    'Arrêt avant ' +
      code +
      ' · ' +
      g.manhattan.room +
      ' · ' +
      JSON.stringify(g.squad.map((p) => [p.x, p.z, p.hp])),
  )
}
function cross(g, code) {
  walk(g, code)
  use(g)
  assert.equal(g.manhattan.passage?.exit.code, code)
  tick(g, 85)
  assert.ok(!g.manhattan.passage)
  assert.ok(g.squad.every((p) => clear(p, p, 0, 0, p.radius, g)))
  assert.equal(g.squad.filter((p) => p.hp).length, 4)
}
test('New York · vote, HALO, attente du quatrième et retour par les replis distincts', () => {
  assert.equal(operationVote([{ operation: 'nyc' }, { operation: 'nyc' }, { operation: 'paris' }]), 'nyc')
  assert.equal(operationVote([{ operation: 'nyc' }], true), 'port')
  const g = launch(true)
  for (const post of g.earth.posts.slice(0, 3)) {
    const [main, left, right] = backStreets(post)
    assert.ok(distance(main, left) > 14 && distance(main, right) > 14 && distance(left, right) > 16)
    for (const v of [main, left, right]) assert.ok(clear(v, v, 0, 0, 0.38, g))
  }
  pose(g, 'A')
  g.squad[3].disconnected = true
  use(g)
  tick(g, 68)
  assert.equal(g.manhattan.passage.ready, 3)
  assert.equal(g.manhattan.room, 'street')
  g.squad[3].disconnected = false
  tick(g, 61)
  assert.equal(g.manhattan.room, 'clinic')
  assert.equal(g.actors.length, 5)
  const state = snapshot(g, 0)
  assert.equal(state.manhattan.hidden, undefined)
  const client = {}
  applyFrame(client, JSON.parse(JSON.stringify(state)))
  assert.equal(client.baseSpace, nySpace('clinic'))
  assert.equal(manhattanTarget(client).code, 'A')
})
for (const [exit, route] of [
  ['X', '1'],
  ['Y', '2'],
])
  test('Manhattan · départ à quatre à pied par ' + exit + ' et sortie de service ' + route, (t) => {
    let g = launch()
    drivers.add(g)

    for (const code of ['A', 'B', ...(exit === 'Y' ? ['C'] : [])]) {
      cross(g, code)
      walk(g, code)
      use(g)
      tick(g, 42)
      if (code === 'B') {
        g = resume(g)
        drivers.add(g)
      }
      tick(g, 97)
      assert.equal(g.earth.recovered.filter((s) => s === code).length, 1)
      if (code === 'C') break
      assert.ok(g.manhattan.alarm > g.time)

      cross(g, route)
      assert.equal(g.manhattan.room, 'street')
      assert.ok(g.time < g.manhattan.alarm)
    }
    walk(g, exit)
    use(g)
    assert.equal(g.extraction?.exit.code, exit)

    tick(g, 108)
    const progress = g.extraction.progress
    g = resume(g)
    drivers.add(g)
    assert.equal(g.extraction.progress, progress)
    const client = {}
    applyFrame(client, JSON.parse(JSON.stringify(snapshot(g, 2))))
    assert.equal(client.extraction.exit.code, exit)
    tick(g, 372)
    assert.equal(g.outcome, 'extracted')
    assert.deepEqual(
      g.squad.map((p) => p.loot),
      Array(4).fill(exit === 'X' ? 100 : 125),
    )
    const kills = g.squad.reduce((total, p) => total + p.infectedKills, 0)
    assert.ok(kills > 20)
    t.diagnostic(kills + ' infectés éliminés')
    assert.equal(g.extraction.ready, 4)
    t.diagnostic(
      exit + ' · ' + g.time.toFixed(2) + ' s · 4 équipiers, deux relèves et ' + g.earth.recovered.join('/'),
    )
  })

test('Station · entrée initiale ne donne pas les accès X et Y, conservation des blessures à la relève', () => {
  let g = launch()
  pose(g, 'X')
  use(g)
  assert.equal(g.extraction, null)
  for (const p of g.squad) assert.match(p.prompt.text, /A et B/)
  pose(g, 'C')
  use(g)
  tick(g, 84)
  assert.equal(g.manhattan.room, 'station')
  pose(g, 'Y')
  use(g)
  assert.equal(g.extraction, null)
  pose(g, 'C')
  use(g)
  tick(g, 24)
  pose(g, '0')
  tick(g, 1)
  assert.equal(g.manhattan.task, null)
  const target = g.actors[0]
  target.hp -= 4
  use(g)
  tick(g, 86)
  assert.equal(g.manhattan.room, 'street')
  g = resume(g)
  pose(g, 'C')
  use(g)
  tick(g, 71)
  assert.equal(g.actors.find((a) => a.id === target.id).hp, target.hp)
})

// Un script d’essai lit le champ de tir et envoie uniquement des commandes normales.
function engage(g, commands = []) {
  if (g.phase !== 'earth' || !drivers.has(g)) return teamStep(g, commands)
  const orders = g.squad.map((p, i) => {
    const go = commands[i] ?? {}
    const hostiles = g.actors
      .filter((a) => a.hp && distance(p, a) < 22 && clear(p, a, 1.5, 1.34, 0.04, g))
      .sort((a, b) => distance(p, a) - distance(p, b))
    const a = hostiles[0]
    if (!a) return { ...go, heal: p.hp < 60, reload: p.ammo < 9 }
    return {
      yaw: Math.atan2(p.x - a.x, p.z - a.z),
      pitch: Math.atan2(-0.34, distance(a, p)),
      aim: true,
      fire: true,
      use: go.use,
      heal: p.hp < 60,
    }
  })
  return teamStep(g, orders)
}
