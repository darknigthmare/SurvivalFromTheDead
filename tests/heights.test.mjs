import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step, traceShot, weapons } from '../src/simulation.mjs'
import {
  portals,
  sites,
  landings,
  side,
  rise,
  hostiles,
  cacheSpots,
  uplinks,
  location,
} from '../src/heights-layout.mjs'
import { floorMap, lineOfSight, followStairs } from '../src/heights-space.mjs'
import { clear, distance, street } from '../src/sim-space.mjs'

const dt = 1 / 60
function port(i = 0, mode = 'classic') {
  const g = createGame({ seed: 1144, mode })
  deploy(g)
  land(g)
  const e = portals[i]
  Object.assign(g.player, { x: e.x + 2 * Math.sin(e.yaw), z: e.z + 2 * Math.cos(e.yaw) })
  step(g, {}, dt)
  return g
}
function descend(g = port(), neutral = true) {
  step(g, { use: true }, dt)
  assert.equal(g.phase, 'heights')
  if (neutral) {
    g.actors = []
    g.horde = 0
  }
  return g
}
function walk(g, x, z, sprint = false) {
  const p = g.player
  for (let i = 0; i < 2400; i++) {
    if (Math.hypot(p.x - x, p.z - z) < 0.1) return
    p.yaw = Math.atan2(p.x - x, p.z - z)
    const prev = p.y
    step(g, { forward: 1, sprint }, dt)
    assert.equal(g.phase, 'heights')
    assert(Math.abs(p.y - prev) < 0.07, 'rupture de pente')
  }
  assert.fail('Trajet bloqué vers ' + [x, z] + ' depuis ' + [p.x, p.z, p.y])
}
function climb(g, site, sign = 1, fast = false) {
  const level = g.heights.floor
  const x = site.x + side(level) * sign * 1.17
  const z = site.z + side(level) * 5.78
  walk(g, x, z, fast)
  walk(g, x, 2 * site.z - z, fast)
  assert.equal(g.heights.floor, level + sign)
  assert.equal(g.player.y, (level + sign) * rise)
}
function at(g, x, z, floor) {
  Object.assign(g.player, { x, y: floor * rise, z })
  g.heights.floor = floor
  followStairs(g, {}, dt)
}
test('A7 · accès solo par les deux portes, retour au port et conservation des deux secteurs', () => {
  for (const [i, e] of portals.entries()) {
    const g = port(i),
      { actors, crates, mission, vehicles, raid } = g
    assert.match(g.prompt.text, /Hautes-Terres/)
    descend(g, false)
    const field = g.actors
    assert.equal(field.length, hostiles.length)
    assert.equal(g.crates.length, cacheSpots.length)
    assert(Math.min(...field.map((a) => distance(g.player, a))) > 22)
    walk(g, e.entry.x, e.entry.z)
    step(g, { use: true }, dt)
    assert.equal(g.phase, 'ground')
    assert.equal(g.actors, actors)
    assert.equal(g.crates, crates)
    assert.equal(g.vehicles, vehicles)
    assert.equal(g.mission, mission)
    assert.equal(g.raid, raid)
    assert(distance(g.player, e) < 3.5)
    descend(g, false)
    assert.equal(g.actors, field)
  }
  for (const mode of ['coop', 'siege']) {
    const g = port(0, mode)
    step(g, { use: true }, dt)
    assert.equal(g.phase, 'ground')
  }
})
test('Hauteurs · positions libres et navigation connectée pour les caches, radios et infectés', () => {
  const g = descend()
  g.heights.local = true
  for (const p of [...hostiles, ...cacheSpots, ...uplinks, ...landings]) {
    g.heights.space = floorMap(p.floor, location(p))
    const where = p.kind + ' ' + [p.x, p.z, p.floor]
    assert(clear(p, p, 0, 0, 0.49, g), where)
    assert(distance(street(p.x, p.z, g), p) < 1.02, where)
  }
})
test('Hauteurs · du sous-sol à la terrasse sur les 12 volées, dans les deux sens, sans téléportation', () => {
  const g = descend()
  for (const s of sites) {
    at(g, s.x + 1, s.z + 13, 0)
    walk(g, s.x + 1, s.z + 5.78)
    climb(g, s, -1)
    for (let floor = -1; floor <= s.top; floor++) {
      const v = s.z + side(floor) * 5.78
      for (const d of [-1, 1]) {
        walk(g, s.x + d * 6.23, v)
        if (floor !== s.top) {
          walk(g, s.x + d * 6.23, 2 * s.z - v)
          walk(g, s.x + d * 6.23, v)
        }
      }
      if (floor !== s.top) climb(g, s)
    }
    for (let i = s.top; i > 0; i--) climb(g, s, -1)
    walk(g, s.x + 1, s.z + 14)
  }
})
test('Hauteurs · trajet à pied ou au sprint avec radio, annulation et maintien continu sur le toit', (t) => {
  for (const fast of [false, true]) {
    const g = descend(),
      s = sites[0]
    const run = (x, z) => walk(g, x, z, fast)
    run(-6, 65)
    run(-35.85, 65)
    run(-35.85, 54.78)
    climb(g, s, 1, fast)
    climb(g, s, 1, fast)
    run(-43.13, 54.78)
    run(-43.13, 43.04)
    run(-45, 43)
    step(g, { use: true }, dt)
    assert(g.heights.radio)
    run(-43.14, 43)
    run(-43.14, 54.78)
    climb(g, s, 1, fast)
    run(-44.5, 43)
    run(-44.5, 49)
    t.diagnostic(
      'A7 → radio R+2 → toit de Bellevue, ' +
        (fast ? 'course' : 'marche') +
        ' sans combat en ' +
        g.phaseTime.toFixed(2) +
        ' s',
    )
    step(g, { use: true }, dt)
    assert(g.extraction)
    run(-44.5, 54)
    assert(!g.extraction)
    run(-44.5, 49)
    step(g, { use: true }, dt)
    for (let i = 0; i < 478; i++) step(g, {}, dt)
    assert.equal(g.phase, 'heights')
    step(g, {}, dt)
    assert.equal(g.outcome, 'extracted')
  }
})
test('Hauteurs · une fenêtre laisse passer le tir, dalle et cloison le bloquent', () => {
  const g = descend(),
    s = sites[0]
  at(g, s.x - 8, s.z - 7, 1)
  const p = g.player,
    y = p.y + 1.6,
    target = { x: p.x, z: s.z - 22 }
  assert(lineOfSight(p, target, y, y))
  assert(!lineOfSight(p, target, y - 1, y - 1))
  assert(!lineOfSight(p, p, y, y - rise))
  assert(!lineOfSight(p, { x: p.x, z: s.z + 1 }, y, y))
  const a = { ...target, hp: 70, y: p.y, height: 1.8, radius: 0.35 }
  g.actors.push(a)
  assert.equal(traceShot(g, 0, 0, weapons.rifle)?.hit, a)
  a.y = 0
  assert(!traceShot(g, 0, -0.243, weapons.rifle))
})
test('Hauteurs · les deux pistes suivent le mode et le code radio, le butin est crédité', () => {
  for (const mode of ['signal', 'horde', 'royale', 'hardcore']) {
    const g = descend(port(1, mode))
    const e = landings[1]
    at(g, e.x, e.z, e.floor)
    step(g, { use: true }, dt)
    assert(!g.extraction)
    const c = g.crates.find((c) => c.floor === -1 && c.kind === 'treasure')
    at(g, c.x, c.z, c.floor)
    step(g, { use: true }, dt)
    assert.equal(g.player.loot, 80)
    const r = uplinks[1]
    at(g, r.x, r.z, r.floor)
    step(g, { use: true }, dt)
    assert(g.heights.radio)
    at(g, e.x, e.z, 0)
    if (mode !== 'hardcore') {
      step(g, { use: true }, dt)
      assert(!g.extraction)
      if (mode === 'royale') continue
      if (mode === 'signal') g.mission.transmitted = true
      if (mode === 'horde') g.player.infectedKills = g.quota
    }
    step(g, { use: true }, dt)
    for (let i = 0; i < 480; i++) step(g, {}, dt)
    assert.equal(g.outcome, 'extracted')
    assert.equal(g.match.stash.local, 80)
  }
})

test('Hauteurs · traversée du bois au fort avec détour par la maison forestière', (t) => {
  const g = descend(),
    run = (x, z) => walk(g, x, z)
  run(-6, 65)
  run(-59, 65)
  run(-59, -34)
  run(-57.83, -41.22)
  climb(g, sites[3])
  run(-67, -53)
  step(g, { use: true }, dt)
  assert(g.heights.radio)
  climb(g, sites[3], -1)
  run(-57.83, -34)
  run(-59, -34)
  run(-59, 0)
  run(52, 0)
  run(52, -23)
  run(66, -23)
  run(66, -65)
  run(77, -65)
  t.diagnostic('A7 → forêt → relais du toit → fort, marche sans combat en ' + g.phaseTime.toFixed(2) + ' s')
  step(g, { use: true }, dt)
  assert(g.extraction)
})
test('Hauteurs · l’infecté du premier étage attaque sans déplacer celui du deuxième', () => {
  const g = descend(port(), false)
  const a = g.actors.find((a) => a.floor === 1 && location(a) === sites[0])
  const b = g.actors.find((a) => a.floor === 2 && location(a) === sites[0])
  const pos = [b.x, b.y, b.z]
  at(g, a.x, a.z - 2.44, 1)
  for (let i = 0; i < 180; i++) step(g, {}, dt)
  assert(g.player.hp < 100 || g.player.armor < 25)
  assert.equal(a.y, rise)
  assert.deepEqual([b.x, b.y, b.z], pos)
})
