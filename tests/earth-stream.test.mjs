import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { clear, navigator, distance } from '../src/sim-space.mjs'
import { earthSpace, coordinates, tile } from '../src/earth-space.mjs'
import { stops, route, panel } from '../src/earth-trail.mjs'
import { saveTrail, resumeTrails, trailSummary, clearTrail } from '../src/earth-save.mjs'
import archive from '../src/art/earth-west.json' with { type: 'json' }

function storage() {
  const m = new Map()
  return { getItem: (k) => m.get(k), setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }
}
function start(seed = 31) {
  const g = createGame({ mode: 'earth', sector: 'utrecht', seed })
  deploy(g)
  land(g)
  return g
}
test('Terre · chaque colonne est projetée, franchissable et déchargée après éloignement', () => {
  const map = earthSpace('utrecht')
  const seen = new Set()
  for (const [i, p] of route.entries()) {
    if (i) assert.ok(map.visible(route[i - 1], p, 0, 0, 0.36))
    const id = tile(map.city, p)
    assert.ok(id)
    seen.add(id.split('/')[0])
    assert.ok(!map.solid(p.x, p.z, 0.34))
    assert.ok(map.stream.resident().length <= map.stream.capacity)
  }
  for (let i = 0; i < stops.length; i++) assert.ok(!map.solid(panel(i).x, panel(i).z, 0.34))
  assert.ok(seen.size >= 14)
  assert.ok(!map.stream.resident().includes(map.stream.column(0)))
  for (const [x, lon, lat] of archive.anchors) {
    const fix = coordinates(map.city, { x, z: 0 })
    assert.ok(Math.abs(fix.lon - lon) < 1e-8 && Math.abs(fix.lat - lat) < 1e-8)
  }
  const span = distance(route[0], route.at(-1))
  assert.ok(span > 5200)
  for (const i of [1, 3, 7, 10, 14]) {
    const cell = map.stream.at(i)
    let count = 0
    for (const [h, ring] of cell.houses) {
      const x = ring.reduce((s, p) => s + p[0], 0) / ring.length
      const z = ring.reduce((s, p) => s + p[1], 0) / ring.length
      if (x < map.west || x > map.r || Math.abs(z) >= map.r || !map.solid(x, z, 0, 1.6)) continue
      assert.equal(map.visible({ x, z }, { x: x + 2, z }, 1.6, 1.6), false)
      count++
    }
    assert.ok(count > 0)
  }
})

test('Terre · sauvegarde, refus des données corrompues, reprise sans doublon et fin', () => {
  const save = storage()
  const g = start()
  assert.equal(saveTrail(g, save), false)
  step(g, { use: true }, 1 / 60)
  assert.equal(g.earth.trail.index, 1)
  g.player.hp = 73
  assert.ok(saveTrail(g, save))
  assert.equal(trailSummary(save), 0)
  const fresh = createGame({ mode: 'earth', sector: 'utrecht', seed: 300 })
  assert.ok(resumeTrails(fresh, save))
  assert.equal(fresh.player.hp, 73)
  assert.deepEqual(fresh.raid, g.raid)
  assert.deepEqual(fresh.crates, g.crates)
  assert.equal(fresh.actors.length, g.actors.length)
  assert.ok(saveTrail(fresh, save))
  assert.equal(saveTrail(g, save), false)
  clearTrail(g, save)
  assert.equal(trailSummary(save), 0)
  clearTrail(fresh, save)
  assert.equal(trailSummary(save), undefined)
  assert.equal(resumeTrails(g, { getItem: () => '{' }), false)
  assert.equal(resumeTrails(g, { getItem: () => '{}' }), false)
  assert.equal(
    saveTrail(fresh, {
      getItem() {
        throw Error('offline')
      },
    }),
    false,
  )
})

test('Terre · ouest sur cinq kilomètres, reprise à T3, retour et extraction depuis Utrecht', (t) => {
  let g = start()
  const save = storage()
  const dt = 1 / 30
  const tick = (input) => {
    g.actors = []
    step(g, input, dt)
    assert.ok(!g.baseSpace.solid(g.player.x, g.player.z, 0.32))
  }
  let walked = 0
  function go(target) {
    const nav = navigator(g),
      p = g.player
    let frames = 30 * 1900
    while (distance(p, target) > 1.3 && frames-- > 0) {
      const v = nav(p, target, g.time)
      const { x, z } = p
      p.yaw = Math.atan2(p.x - v.x, p.z - v.z)
      tick({ forward: 1, sprint: true })
      walked += Math.hypot(x - p.x, z - p.z)
    }
    assert.ok(frames > 0, JSON.stringify({ x: p.x, z: p.z, target }))
    assert.ok(clear(p, target, 0, 0, 0, g))
    tick({ use: true })
  }
  for (const [i, p] of stops.entries()) {
    go(p)
    assert.equal(g.earth.trail.index, i < 5 ? i + 1 : 0)
    if (i === 3) {
      const old = g
      assert.ok(saveTrail(old, save))
      g = createGame({ mode: 'earth', sector: 'utrecht', seed: 2 })
      assert.ok(resumeTrails(g, save))
      assert.equal(g.player.x, old.player.x)
      assert.equal(g.player.z, old.player.z)
    }
  }
  assert.equal(g.earth.trail.leg, 'retour')
  assert.ok(g.earth.trail.furthest > 5100)
  t.diagnostic('Aller ' + Math.round(walked) + ' m')
  go(stops[0])
  assert.ok(g.earth.trail.done)
  assert.ok(g.earth.trail.distance >= 10400)
  assert.ok(distance(g.player, route[0]) < 1.5)
  t.diagnostic('Aller-retour ' + Math.round(walked) + ' m')
  for (const i of [0, 1, 3]) go(g.earth.posts[i])
  for (let i = 0; i < 242 && !g.outcome; i++) tick({})
  assert.equal(g.outcome, 'extracted')
})

test('Utrecht · départ automatique, relais rencontré une seule fois après reprise, passage du canal', () => {
  let g = start()
  const save = storage()
  Object.assign(
    g.player,
    route.find((v) => v.x <= -249),
  )
  step(g, {}, 1 / 60)
  assert.equal(g.earth.trail.index, 1)
  assert.equal(g.earth.trail.leg, 'aller')
  const crates = g.crates.length
  Object.assign(g.player, route[stops[1].at - 2])
  step(g, {}, 1 / 60)
  const actors = g.actors.length
  assert.ok(g.earth.trail.seen & (1 << 1))
  assert.equal(g.crates.length, crates + 1)
  assert.ok(saveTrail(g, save))
  g = createGame({ mode: 'earth', sector: 'utrecht', seed: 25 })
  assert.ok(resumeTrails(g, save))
  step(g, {}, 1 / 60)
  assert.equal(g.actors.length, actors)
  assert.equal(g.crates.length, crates + 1)
  const map = g.baseSpace
  const { x, z } = stops[4]
  assert.equal(map.solid(x, z, 0.34), false)
  assert.equal(map.solid(x, z - 8, 0.34), true)
  assert.equal(map.solid(x, z - 8, 0.34, 1.5), false)
  assert.equal(map.visible({ x, z }, { x, z: z - 8 }, 0, 0, 0.34), false)
  assert.equal(map.visible({ x, z }, { x, z: z - 8 }, 1.6, 1.6), true)
})
