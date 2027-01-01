// Compilation hors ligne. Les fichiers d’entrée et les programmes du SDK restent hors du client.
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
const sdk = 'dc3b0cd0be423f4d9e5c48d24197bb3e2452404c'
const dir = resolve(process.argv[2] || '.')
const checkout = resolve(dir, 'earth')
if (execFileSync('git', ['rev-parse', 'HEAD'], { cwd: checkout, encoding: 'utf8' }).trim() !== sdk)
  throw new Error('Révision Earth requise · ' + sdk)
const S = await import(pathToFileURL(resolve(checkout, 'sdk/index.mjs')))
const world = S.worldProfile({
  id: 'earth',
  kind: 'earth',
  referenceSystem: 'EPSG:4326',
  radiusMeters: 6378137,
})
const cities = JSON.parse(readFileSync(resolve(dir, 'geometry.json')))
const round = (v) => Math.round(v * 100) / 100
for (const c of Object.values(cities)) {
  const centre = { lat: c.lat, lon: c.lon, height: 0 }
  const frame = new S.FloatingOrigin(centre)
  c.ecef = S.toECEF(centre)
  c.scale = ['x', 'z'].map((k) => {
    const d = S.localToWGS84({ x: 0, z: 0, [k]: 1 }, centre)
    return k === 'x' ? d.lon - c.lon : d.lat - c.lat
  })
  const tiles = new Map()
  for (let x = -c.extent; x <= c.extent + 40; x += 40)
    for (let z = -c.extent; z <= c.extent + 40; z += 40) {
      const p = S.localToWGS84({ x, z }, centre),
        tile = S.tileAt(p.lat, p.lon, 16)
      const key = tile.x + '/' + tile.y
      if (!tiles.has(key)) tiles.set(key, S.bounds(tile))
    }
  c.tiles = Object.fromEntries(tiles)
  const clip = (rows, closed) =>
    rows.flatMap(([n, pts]) => {
      const segments = []
      let segment = []
      function flush() {
        if (segment.length >= (closed ? 4 : 2)) segments.push([n, segment])
        segment = []
      }
      for (const [lon, lat] of pts) {
        const { x, z } = frame.project({ lat, lon })
        if (!closed && Math.max(Math.abs(x), Math.abs(z)) > c.extent + 140) {
          flush()
          continue
        }
        const q = [round(x), round(z)]
        if (q[0] !== segment.at(-1)?.[0] || q[1] !== segment.at(-1)?.[1]) segment.push(q)
      }
      if (!closed || segment.some(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) <= c.extent + 64)) flush()
      return segments
    })
  c.houses = clip(c.houses, true)
  c.roads = clip(c.roads, false)
  c.links = Object.fromEntries(
    Object.entries(cities).map(([k, other]) => [k, Math.round(S.approximateDistance(c, other))]),
  )
  console.log(c.city, c.houses.length, c.roads.length, tiles.size)
}
const land = readFileSync(resolve(dir, 'land.geojson'))
if (
  createHash('sha256').update(land).digest('hex') !==
  '9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9'
)
  throw Error('Natural Earth')
const polygons = JSON.parse(land).features.map((f) =>
  f.geometry.coordinates[0].map(([x, y]) => [round(x), round(y)]),
)
writeFileSync(
  'src/art/earth.json',
  JSON.stringify({
    sdk,
    world,
    cities,
    source: '© OpenStreetMap contributors · ODbL 1.0 · https://www.openstreetmap.org/copyright',
  }),
)
writeFileSync('src/art/land.json', JSON.stringify(polygons))
