import { sdkAt, sdkRevision } from './earth-sdk.mjs'
import { survey, localFix } from '../src/earth-control.mjs'
import { cities, tile } from '../src/earth-space.mjs'
import base from '../src/art/earth.json' with { type: 'json' }
import west from '../src/art/earth-west.json' with { type: 'json' }
import relief from '../src/art/earth-relief.json' with { type: 'json' }
import assert from 'node:assert/strict'
for (const item of [base, west, relief]) assert.equal(item.sdk, sdkRevision)
const sdk = await sdkAt(process.argv[2] || '.')
for (const [id, city] of Object.entries(cities)) {
  const { r, west } = city.grid
  const frame = new sdk.FloatingOrigin({ lat: city.lat, lon: city.lon, height: 0 })
  let worst = 0,
    local = 0,
    count = 0
  for (let i = 0; i <= 120; i++)
    for (let j = 0; j <= 32; j++) {
      const x = west + ((r - west) * i) / 120,
        z = -r + (2 * r * j) / 32
      const c = survey(city, x, z)
      const p = frame.project(c)
      const q = localFix(city, c.lat, c.lon)
      worst = Math.max(worst, Math.hypot(p.x - x, p.y, p.z - z))
      local = Math.max(local, Math.hypot(q.x - x, q.z - z))
      const t = sdk.tileAt(c.lat, c.lon, 16)
      assert.equal(tile(city, { x, z }), t.x + '/' + t.y)
      count++
    }
  console.log(id, count, 'points · erreur SDK', worst, 'm · retour carte', local, 'm')
  assert.ok(worst < 0.001 && local < 0.001)
}
