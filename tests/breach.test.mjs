import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { createTeam, teamStep } from '../src/team.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { clear, distance } from '../src/sim-space.mjs'

const tick = (g, n) => {
  for (let i = 0; i < n && !g.outcome; i++) step(g, {}, 1 / 60)
}
function field() {
  const g = createGame({ mode: 'horde', seed: 123 })
  deploy(g)
  land(g)
  g.actors = []
  g.horde = 0
  g.events = []
  g.nextPack = 1e6
  return g
}

test('quatre accès, une brute centrale et deux appuis, puis franchissement de la brèche', (t) => {
  for (let i = 0; i < 4; i++) {
    const g = field()
    const c = g.destructibles.filter((c) => c.kind === 'shutter')[i]
    const axis = c.w > c.d ? 'z' : 'x',
      tangent = axis === 'z' ? 'x' : 'z'
    const s = Math.sign(c[axis])
    const point = (d, n = 0) => ({ [axis]: c[axis] + s * d, [tangent]: c[tangent] + n })
    Object.assign(g.player, point(-3.5))
    for (const [j, kind] of ['brute', 'walker', 'walker'].entries()) {
      const a = spawn(g, kind, point(4.5, j - 1))
      a.cooldown = 0.2
    }
    tick(g, 20)
    assert(g.actors.every((a) => a.obstruction === c))
    assert.equal(g.actors[0].waypoint[tangent], c[tangent])
    assert.equal(new Set(g.actors.map((a) => a.waypoint[tangent])).size, 3)
    assert(!clear(g.player, g.actors[0], 0, 0, 0.3, g))
    while (c.hp && g.time < 7) {
      assert.equal(g.player.hp, 100)
      assert(g.actors.every((a) => s * (a[axis] - c[axis]) > 0))
      tick(g, 1)
    }
    assert.equal(c.hp, 0)
    assert.equal(g.events.filter((e) => e.type === 'break').length, 1)
    assert(g.events.filter((e) => e.type === 'breach').length >= 3)
    assert(clear(g.player, g.actors[0], 0, 0, 0.3, g))
    t.diagnostic('Rideau ' + (i + 1) + ' forcé après ' + g.time.toFixed(2) + ' s')
    tick(g, 200)
    assert(g.actors.some((a) => s * (a[axis] - c[axis]) < 0))
    assert(g.player.hp < 100)
  }
})

test('le coureur contourne le flanc pendant que les deux marcheurs frappent', () => {
  const g = field()
  const c = g.destructibles.find((c) => c.kind === 'barricade' && c.x === -6)
  Object.assign(g.player, { x: -6, z: 12.5 })
  spawn(g, 'walker', { x: -6.6, z: 19 })
  spawn(g, 'walker', { x: -5.5, z: 19 })
  const runner = spawn(g, 'runner', { x: -4.8, z: 21.5 })
  tick(g, 18)
  assert(g.actors[0].obstruction === c)
  assert(g.actors[1].obstruction === c)
  assert(!runner.obstruction)
  tick(g, 100)
  assert(c.hp > 0 && c.hp < c.maxHp)
  assert(runner.z < c.z)
  assert(distance(runner, g.player) < 2)
})

test('les infectés abandonnent immédiatement le rideau relevé pour attaquer les survivants', () => {
  const g = field()
  const c = g.destructibles.find((c) => c.kind === 'shutter')
  Object.assign(g.player, { x: c.x, z: c.z - 1.6 })
  for (const k of [-0.5, 0.5]) spawn(g, 'walker', { x: c.x + k, z: c.z + 1 })
  tick(g, 20)
  assert(g.actors.every((a) => a.obstruction === c))
  step(g, { use: true }, 1 / 60)
  assert(c.open)
  tick(g, 150)
  assert.equal(c.hp, c.maxHp)
  assert(!g.events.some((e) => e.type === 'breach'))
  assert(g.player.hp < 100)
})

test('un leurre actif détourne une équipe déjà lancée à l’assaut', () => {
  const g = field()
  const c = g.destructibles.find((c) => c.kind === 'shutter')
  Object.assign(g.player, { x: c.x, z: c.z - 2.1 })
  const x = c.x,
    z = c.z + 3
  for (const k of [-0.5, 0.5]) spawn(g, 'walker', { x: x + k, z })
  tick(g, 22)
  assert(g.actors.every((a) => a.obstruction === c))
  g.decoy = { x: x + 6, z: z + 1, start: g.time - 0.65, until: g.time + 6, navigate: (_a, b) => b }
  tick(g, 105)
  assert(c.hp === c.maxHp)
  assert(g.actors.every((a) => !a.obstruction && a.x > x + 1))
})

test('une sortie ordinaire place deux dormeurs par rideau, alertés par une approche en escouade', () => {
  const g = createTeam(['rifle', 'rifle'], 188)
  g.squad[0].z = -5
  teamStep(g, [{ jump: true }])
  while (g.phase === 'drop') teamStep(g)
  for (const c of g.destructibles.filter((c) => c.kind === 'shutter')) {
    const ambush = g.actors.filter((a) => distance(c, a) < 3)
    assert.equal(ambush.length, 2)
    assert(ambush.every((a) => a.sleep === 1 && clear(a, a, 0, 0, a.radius, g)))
  }
  const c = g.destructibles.find((c) => c.kind === 'shutter')
  Object.assign(g.squad[1], { x: c.x, z: c.z - 1.9 })
  for (let i = 0; i < 450 && c.hp; i++) teamStep(g)
  assert.equal(c.hp, 0)
  assert(g.events.some((e) => e.type === 'breach'))
  assert(g.events.some((e) => e.slot === 1 && e.text?.includes('forcent')))
})
