import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step, deploy, land } from '../src/simulation.mjs'
import { cities, site, tile, coordinates, earthSpace } from '../src/earth-space.mjs'
import { distance, navigator, clear } from '../src/sim-space.mjs'
import { profile, record } from '../src/profile.mjs'
const dt = 1 / 60
for (const [sector, c] of Object.entries(cities)) {
  test('Terre · projection, quartiers et vol · ' + sector, () => {
    const m = earthSpace(sector)
    assert.ok(c.houses.length && c.roads.length)
    const tiles = new Set()
    for (let x = -m.r; x < m.r; x += 7) for (let z = -m.r; z < m.r; z += 7) tiles.add(tile(c, { x, z }))
    assert.ok(!tiles.has(undefined))
    assert.ok(tiles.size >= 2)
    assert.ok(coordinates(c, { x: 1, z: 1 }).lat < c.lat && coordinates(c, { x: 1, z: 1 }).lon > c.lon)
    const g = createGame({ mode: 'earth', sector, seed: 42, halo: true, cinema: false })
    g.player.z = -6
    step(g, { jump: true }, dt)
    assert.equal(g.phase, 'drop')
    for (let i = 0; i < 2400 && g.phase === 'drop'; i++) step(g, { jump: i === 270 }, dt)
    assert.equal(g.phase, 'earth')
    assert.ok(!m.solid(g.player.x, g.player.z, 0.3))
    assert.ok(g.actors.length >= 14)
    assert.equal(g.rivals, 0)
    for (const a of g.actors) assert.ok(!m.solid(a.x, a.z))
  })
  test('Terre · itinéraires et extraction · ' + sector, (t) => {
    for (const order of ['ABX', 'BCX', 'ACBX']) {
      const g = createGame({ mode: 'earth', sector, seed: 42 })
      deploy(g)
      land(g)
      const p = g.player
      const go = (input) => {
        g.actors = []
        step(g, input, dt)
      }
      let metres = 0
      for (const id of order) {
        const target = g.earth.posts.find((v) => v.code === id)
        const route = navigator(g)
        let budget = 60 * 220
        while (distance(p, target) > 1.3 && budget-- > 0) {
          const { x, z } = p,
            v = route(p, target, g.time)
          p.yaw = Math.atan2(p.x - v.x, p.z - v.z)
          go({ forward: 1, sprint: true })
          metres += Math.hypot(p.x - x, p.z - z)
        }
        assert.ok(budget > 0, JSON.stringify({ id, x: p.x, z: p.z, target }))
        assert.ok(clear(p, target, 0, 0, 0, g))
        go({ use: true })
      }
      assert.equal(g.earth.recovered.join(''), order.slice(0, -1))
      for (let j = 0; j < 485 && !g.outcome; j++) go({})
      assert.equal(g.outcome, 'extracted')
      const data = profile()
      record(data, g)
      record(data, g)
      assert.deepEqual(profile(data).uplinks, [sector])
      t.diagnostic(order + ' · ' + Math.round(metres) + ' m, ' + g.time.toFixed(2) + ' s hors combat')
    }
  })
}
test('Terre · registre de cartes filtré, repli sur New York', () => {
  const p = profile({ sector: 'secret', uplinks: ['nyc', 'nyc', 'invalid'] })
  assert.equal(p.network, 1)
  assert.equal(site('__proto__'), 'nyc')
  assert.equal(p.sector, 'nyc')
})
