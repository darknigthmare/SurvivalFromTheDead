import test from 'node:test'
import assert from 'node:assert/strict'
import { cities, earthSpace, coordinates, tile } from '../src/earth-space.mjs'
import base from '../src/art/earth.json' with { type: 'json' }
import west from '../src/art/earth-west.json' with { type: 'json' }
import relief from '../src/art/earth-relief.json' with { type: 'json' }
import { survey, localFix, chartMark, ownMark } from '../src/earth-control.mjs'
import { frequencies } from '../src/field-report.mjs'
import { sdkRevision } from '../scripts/earth-sdk.mjs'
import { createGame, deploy, land } from '../src/simulation.mjs'
test('Terre · atlas, traversée et relief partagent la révision du SDK', () => {
  for (const item of [base, west, relief]) assert.equal(item.sdk, sdkRevision)
})
for (const [id, city] of Object.entries(cities)) {
  test('GPS · passages de tuiles, angles de la carte et retour de coordonnées à ' + city.city, () => {
    const map = earthSpace(id)
    const { r, west } = city.grid
    for (let i = 0; i < 41; i++)
      for (let j = 0; j <= 10; j++) {
        const x = west + ((r - west) * i) / 40,
          z = -r + (r * j) / 5
        const { lon, lat } = survey(city, x, z)
        const p = localFix(city, lat, lon)
        assert.ok(Math.hypot(p.x - x, p.z - z) < 0.001)
        assert.ok(tile(city, { x, z }))
      }
    for (const pair of [
      [null, city.lon],
      [NaN, NaN],
      [Infinity, 0],
      [0, 0],
      [-100, 45],
      [city.lat, 181],
    ])
      assert.equal(localFix(city, ...pair), null)
    const g = createGame({ mode: 'earth', sector: id, seed: 122 })
    deploy(g)
    land(g)
    const pin = chartMark(map, g.player, 0.4, 0.7)
    assert.ok(pin && !map.solid(pin.x, pin.z, 0.29, (map.ground?.(pin.x, pin.z) ?? 0) + 1.2))
    g.earth.mark = pin
    assert.equal(frequencies(g).find((p) => p.id === 'G').point, pin)
    g.net = true
    assert.equal(ownMark(g), undefined)
    g.net = false
    g.earth.mark = { x: 1e6, z: 0 }
    assert.equal(ownMark(g), undefined)
    const centre = coordinates(city, { x: 0, z: 0 })
    assert.ok(Math.abs(centre.lat - city.lat) < 1e-8 && Math.abs(centre.lon - city.lon) < 1e-8)
  })
}
