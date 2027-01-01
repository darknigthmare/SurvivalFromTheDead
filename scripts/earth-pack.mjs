// Compilation hors ligne. Les fichiers d’entrée et les programmes du SDK restent hors du client.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { sdkRevision as sdk, sdkAt, unprojector, controlGrid } from './earth-sdk.mjs'
const dir = resolve(process.argv[2] || '.')
const S = await sdkAt(dir)
const world = S.worldProfile({
  id: 'earth',
  kind: 'earth',
  referenceSystem: 'EPSG:4326',
  radiusMeters: 6378137,
})
const cities = JSON.parse(readFileSync(resolve(dir, 'geometry.json')))
const round = (v) => Math.round(v * 100) / 100
for (const [site, c] of Object.entries(cities)) {
  const centre = { lat: c.lat, lon: c.lon, height: 0 }
  const frame = new S.FloatingOrigin(centre)
  const inverse = unprojector(frame, centre)
  c.grid = controlGrid(inverse, site === 'utrecht' ? -5380 : -c.extent, c.extent)
  c.ecef = S.toECEF(centre)
  c.scale = ['x', 'z'].map((k) => {
    const d = inverse(k === 'x' ? 1 : 0, k === 'z' ? 1 : 0)
    return k === 'x' ? d.lon - c.lon : d.lat - c.lat
  })
  const tiles = new Map()
  for (let x = -c.extent; x <= c.extent + 40; x += 40)
    for (let z = -c.extent; z <= c.extent + 40; z += 40) {
      const p = inverse(x, z),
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
  if (c.sea) {
    c.water = clip([[0, c.sea]], true)
    delete c.sea
    if (c.water[0]?.[1].length < 150 || !c.water.length) throw Error('Côte de Monaco tronquée')
  }
  // Visual-only outer blocks, projected in the same frame and quantised to metres.
  // Align each envelope to the longest wall instead of a world-aligned grid.
  if (site === 'monaco' || site === 'nyc') {
    c.skyline = []
    for (const [levels, pts] of c.houses) {
      const row = pts.map(([lon, lat]) => frame.project({ lat, lon }))
      const dist = Math.min(...row.map(({ x, z }) => Math.max(Math.abs(x), Math.abs(z))))
      if (dist <= c.extent + 64 || dist > c.extent + 365) continue
      let length = 0,
        co = 1,
        si = 0
      for (let j = 1; j < row.length; j++) {
        const dx = row[j].x - row[j - 1].x,
          dz = row[j].z - row[j - 1].z,
          d = Math.hypot(dx, dz)
        if (d > length) {
          length = d
          co = dx / d
          si = dz / d
        }
      }
      const xs = row.map((p) => p.x * co + p.z * si),
        zs = row.map((p) => p.z * co - p.x * si)
      const w = Math.max(...xs) - Math.min(...xs),
        d = Math.max(...zs) - Math.min(...zs)
      if (Math.min(w, d) < 3 || Math.max(w, d) > 130) continue
      const x = Math.min(...xs) + w / 2,
        z = Math.min(...zs) + d / 2
      c.skyline.push(
        [x * co - z * si, x * si + z * co, w * 0.93, d * 0.93, Math.atan2(-si, co) * 100, levels].map(
          Math.round,
        ),
      )
    }
  }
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
