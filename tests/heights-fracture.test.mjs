import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { portals, sites, side, rise } from '../src/heights-layout.mjs'
import { floorMap, lineOfSight } from '../src/heights-space.mjs'
import { anchors, opening } from '../src/heights-weakpoints.mjs'
import { clear, distance } from '../src/sim-space.mjs'

const use = { use: true }
const tick = (g, n, input = {}) => {
  for (let i = 0; i < n && !g.outcome; i++) g.squad ? teamStep(g, [input]) : step(g, input, 1 / 60)
}
function hills(team = false) {
  const g = team ? createTeam(Array(4).fill('rifle'), 113) : createGame({ seed: 113 })
  if (team) {
    provision(g, newBase(), ['gate'])
    g.squad[0].z = -6
    tick(g, 1, { jump: true })
    tick(g, 365)
  } else {
    deploy(g)
    land(g)
  }
  const e = portals[0]
  for (const [i, p] of (g.squad ?? [g.player]).entries()) Object.assign(p, { x: e.x + i - 1.5, z: e.z - 2 })
  tick(g, 1, use)
  assert.equal(g.phase, 'heights')
  g.actors = []
  g.horde = 0
  return g
}
function walk(g, x, z) {
  const p = g.player
  for (let i = 0; i < 340; i++) {
    if (Math.hypot(p.x - x, p.z - z) < 0.1) return
    p.yaw = Math.atan2(p.x - x, p.z - z)
    tick(g, 1, { forward: 1 })
  }
  assert.fail('Cible inaccessible ' + [x, z] + ' depuis ' + [p.x, p.z, p.y])
}
function climb(g, sign) {
  const f = g.heights.floor,
    s = sites[0]
  const x = s.x + side(f) * sign * 1.17,
    z = s.z + side(f) * 5.78
  walk(g, x, z)
  walk(g, x, 2 * s.z - z)
  assert.equal(g.heights.floor, f + sign)
  assert.equal(g.player.y, (f + sign) * rise)
}
function winch(g, from) {
  const a = anchors[from]
  walk(g, a.x, a.z)
  tick(g, 1, use)
  assert.equal(g.player.sling?.floor, from)
  tick(g, 149)
  assert.equal(g.player.floor, from)
  tick(g, 1)
  assert.equal(g.player.floor, 1 - from)
  assert.ok(distance(g.player, anchors[1 - from]) < 0.01)
}
test('Bellevue · rupture temporisée, nouvelle ligne de tir, marche et retour par la façade', () => {
  const g = hills(),
    safe = hills()
  const a = { ...opening, x: opening.x + 2 },
    b = { ...opening, x: opening.x - 2 }
  Object.assign(g.player, a, { armor: 0 })
  assert.ok(!clear(a, b, 1.52, 1.52, 0.3, g))
  tick(g, 1, use)
  assert.ok(g.heights.damage.wallAt)
  tick(g, 239)
  assert.ok(!clear(a, b, 1.52, 1.52, 0, g))
  tick(g, 1)
  assert.ok(g.heights.damage.wall)
  assert.equal(g.player.hp, 60)
  assert.ok(clear(a, b, 1.52, 1.52, 0.3, g))
  assert.ok(!clear(a, b, 1.52, 1.52, 0, safe))
  walk(g, b.x, b.z)
  walk(g, a.x, a.z)
  assert.ok(!lineOfSight(a, b, rise + 1, rise + 1, 0, g.heights.damage))
})
test('Escalier coupé · cotes et collisions entre cave, palier du treuil et toit, dans les deux sens', () => {
  const g = hills()
  Object.assign(g.player, anchors[0], { armor: 0, yaw: 0 })
  tick(g, 1, use)
  tick(g, 44, { forward: 1 })
  assert.ok(g.player.stairs)
  tick(g, 196)
  assert.ok(g.heights.damage.stairs)
  assert.equal(g.player.hp, 60)
  assert.equal(g.player.y, 0)
  assert.ok(distance(g.player, anchors[0]) < 0.01)
  tick(g, 75, { forward: 1 })
  assert.ok(!g.player.stairs && g.player.z > 52.48)
  tick(g, 1, use)
  assert.ok(g.player.sling)
  tick(g, 1, use)
  assert.ok(!g.player.sling)
  climb(g, -1)
  climb(g, 1)
  winch(g, 0)
  climb(g, 1)
  climb(g, 1)
  climb(g, -1)
  climb(g, -1)
  winch(g, 1)
})
test('Deux commandes simultanées à quatre · relève du serveur et remise du blessé au palier', () => {
  let g = hills(true)
  const [p, q, r, s] = g.squad
  Object.assign(p, anchors[0], { yaw: 0 })
  Object.assign(q, opening, { x: opening.x + 2, armor: 0 })
  Object.assign(r, anchors[0], { yaw: 0, hp: 12, armor: 0 })
  Object.assign(s, anchors[0], { yaw: 0, armor: 0 })
  teamStep(g, [use, use, use, {}])
  assert.ok(g.heights.damage.stairsAt)
  assert.ok(g.heights.damage.wallAt)
  for (let i = 0; i < 82; i++) teamStep(g, [{}, {}, { forward: 1 }, { forward: 1 }])
  assert.ok(r.stairs && s.stairs)
  assert.ok(s.y > rise / 2)
  g = decode(encode({ id: 'm10', g })).g
  tick(g, 158)
  assert.ok(g.heights.damage.stairs && g.heights.damage.wall)
  assert.ok(g.squad[2].down)
  assert.ok(distance(g.squad[2], anchors[1]) < 0.01)
  assert.equal(g.squad[3].hp, 60)
  teamStep(g, [{}, {}, {}, { carry: true }])
  assert.equal(g.squad[2].carriedBy, 3)
  teamStep(g, [{}, {}, {}, use])
  assert.ok(g.squad[3].sling)
  tick(g, 150)
  assert.equal(g.squad[3].floor, 0)
  assert.equal(g.squad[2].floor, 0)
  assert.equal(g.squad[2].carriedBy, 3)
  const view = {}
  applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, 1))))
  assert.ok(view.heights.damage.wall && view.heights.damage.stairs)
  assert.equal(view.heights.space, floorMap(0, sites[0], false, g.heights.damage))
})
