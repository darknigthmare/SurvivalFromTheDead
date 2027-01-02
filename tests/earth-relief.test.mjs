import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { datum, elevation, flights, gallery, ground, span, terrain } from '../src/earth-altitude.mjs'
import { earthSpace } from '../src/earth-space.mjs'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`)
const start = () => {
  const g = createGame({ mode: 'earth', sector: 'monaco', seed: 22 })
  deploy(g)
  land(g)
  return g
}
test('Monaco · contrôle de dix échantillons indépendants du fichier NASA/NGA N43E007.hgt', () => {
  // Original SRTM3 indexes, counted from the north-west corner, starting at zero.
  const checks = [
    [309, 505, 145],
    [309, 509, 95],
    [310, 506, 120],
    [310, 508, 96],
    [311, 505, 118],
    [311, 510, 70],
    [312, 506, 100],
    [312, 508, 86],
    [313, 505, 92],
    [313, 510, 64],
  ]
  const city = earthSpace('monaco').city
  for (const [j, i, alt] of checks) {
    const lat = 44 - j / 1200,
      lon = 7 + i / 1200
    close(elevation(lat, lon), alt)
    close(terrain((lon - city.lon) / city.scale[0], (lat - city.lat) / city.scale[1]) + datum, alt)
  }
  close(elevation(44 - 311.5 / 1200, 7 + 510 / 1200), (70 + elevation(44 - 312 / 1200, 7 + 510 / 1200)) / 2)
  assert.equal(earthSpace('nyc').ground, undefined)
})

test('Monaco · montée et descente de cinq escaliers OSM, traversée du viaduc et de la galerie', () => {
  const g = start(),
    p = g.player,
    map = g.baseSpace
  g.actors = []
  for (const e of [flights[32], flights[53], flights[62], flights[79], flights[85], span, gallery]) {
    for (const direction of [1, -1]) {
      const [x, z] = e.pt(direction === 1 ? 0.4 : e.length - 0.4, 0)
      const [u, v] = e.pt(direction === 1 ? e.length - 0.4 : 0.4, 0)
      const prev = ground(x, z)
      Object.assign(p, { x, z, y: prev, yaw: Math.atan2(-e.dx * direction, -e.dz * direction), pitch: 0 })
      let i = 0
      while (i++ < 1000 && Math.hypot(u - p.x, v - p.z) > 0.4) {
        step(g, { forward: 1 }, 1 / 60)
        close(p.y, ground(p.x, p.z))
        close(g.earth.altitude, Math.round((p.y + datum) * 10) / 10)
      }
      assert.ok(i < 1000, JSON.stringify({ x, z, u, v, where: [p.x, p.z] }))
      if (e === flights[32] || e === flights[53]) assert.ok(Math.abs(p.y - prev) > 4)
    }
  }
  for (const e of [flights[32], flights[53], flights[62], span, gallery]) {
    const d = e.length / 2
    assert.ok(!map.solid(...e.pt(d, 0), 0.34))
    for (const side of [-1, 1]) assert.ok(map.solid(...e.pt(d, e.width * 0.5 * side), 0.34))
  }
  const [x, z] = gallery.pt(gallery.length / 2, 0),
    floor = terrain(x, z)
  assert.ok(map.visible({ x, z }, { x, z }, floor + 1, floor + 1))
  assert.ok(!map.visible({ x, z }, { x, z }, floor + 1, floor + 4))
  const pt = span.pt(span.length / 2, 0)
  close(ground(...pt) - terrain(...pt), 1.82)
})
test('Monaco · départ, saut et réception, caisses et infectés suivent le sol', () => {
  const g = start(),
    p = g.player
  // Une pièce ouverte a sa dalle de plain-pied dans la pente.
  const verify = (o) => close(o.y, g.baseSpace.ground(o.x, o.z))
  verify(p)
  assert.ok(g.crates.length > 5 && g.actors.length > 3)
  for (const o of [...g.crates, ...g.actors]) verify(o)
  const base = p.y
  let peak = 0
  for (let i = 0; i < 60; i++) {
    step(g, { jump: i === 0 }, 1 / 60)
    peak = Math.max(peak, p.y - base)
  }
  assert.ok(peak > 0.6 && peak < 1.1)
  verify(p)
  for (const o of g.actors) verify(o)
})
