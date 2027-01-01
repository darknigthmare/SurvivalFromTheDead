// Run after earth-corridor.py. The input folder holds the pinned SDK and
// public OSM + radar archives. No SDK or request credential ships in-game.
import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { compileRoad, corridorSpace } from '../src/earth-stream.mjs'
import base from '../src/art/earth.json' with { type: 'json' }
const dir = resolve(process.argv[2] || '.')
const checkout = resolve(dir, 'earth')
if (execFileSync('git', ['rev-parse', 'HEAD'], { cwd: checkout, encoding: 'utf8' }).trim() !== base.sdk)
  throw Error('SDK Earth requis · ' + base.sdk)
const S = await import(pathToFileURL(resolve(checkout, 'sdk/index.mjs')))
const file = (name) => readFileSync(resolve(dir, name))
const geometry = JSON.parse(file('corridor.json'))
const slopes = JSON.parse(file('slopes.json'))
const centre = (c) => ({ lon: c.lon, lat: c.lat, height: 0 })
const origin = centre(base.cities.utrecht)
const coordinate = (x, z) => S.localToWGS84({ x, z }, origin)
const frame = new S.FloatingOrigin(origin)
const round = (t) => Math.round(t * 100) / 100
const west = -5380,
  r = 246
const archive = { sdk: base.sdk, source: base.source, west, r, columns: [], tiles: {}, anchors: [] }
for (let x = west; x < r + 135; x += 135) {
  archive.anchors.push([
    x,
    coordinate(x, 0).lon,
    coordinate(x, 0).lat,
    coordinate(x, 1).lon - coordinate(x, 0).lon,
  ])
  for (let z = -r; z < r + 35; z += 35) {
    const p = coordinate(x, z)
    const t = S.tileAt(p.lat, p.lon, 16)
    archive.tiles[t.x + '/' + t.y] = S.bounds(t)
  }
}
let left = west
for (let x = west; x <= r; x++) {
  const p = coordinate(x, 0),
    t = S.tileAt(p.lat, p.lon, 16),
    prev = archive.columns.at(-1)
  if (!prev || prev.x !== t.x) {
    if (prev) prev.right = left = x
    archive.columns.push({
      x: t.x,
      left,
      right: r,
      geometry: { houses: [], roads: [], water: [], green: [], bridges: [] },
    })
  }
}
function project(points, f = frame) {
  const out = []
  for (const [lon, lat] of points) {
    const p = f.project({ lat, lon })
    const x = round(p.x),
      z = round(p.z)
    if (x !== out.at(-1)?.[0] || z !== out.at(-1)?.[1]) out.push([x, z])
  }
  return out
}
function include(name, value, points, i) {
  if (points.length < 2) return
  const xs = points.map((p) => p[0]),
    zs = points.map((p) => p[1])
  const a = Math.min(...xs),
    b = Math.max(...xs),
    mid = Math.max(west + 0.01, Math.min(r - 0.01, (a + b) * 0.5))
  if (a > r + 94 || b < west - 94 || Math.min(...zs) > r + 98 || Math.max(...zs) < -r - 98) return
  let prevX = 0,
    prevZ = 0
  const packed = []
  for (const [x, z] of points) {
    const xx = Math.round(x * 100),
      zz = Math.round(z * 100)
    packed.push(xx - prevX, zz - prevZ)
    prevX = xx
    prevZ = zz
  }
  for (const c of archive.columns) {
    const owned = mid >= c.left && mid < c.right
    if (owned || (name !== 'green' && a < c.right + 8 && b > c.left - 8))
      c.geometry[name].push([value, owned ? i : -1, ...packed])
  }
}
for (const [name, rows] of Object.entries(geometry)) {
  let id = 0
  for (const [n, pts] of rows) {
    const line = project(pts)
    if (name === 'roads' || name === 'bridges') {
      for (let j = 1; j < line.length; j++) include(name, n, [line[j - 1], line[j]], id++)
    } else if (line.length >= 4) {
      const h = name === 'houses' ? Math.min(74, n > 0 ? n * 3.1 + 1 : 8 + ((id * 17) % 6) * 3) : 0
      include(name, Math.ceil(h), line, id++)
    }
  }
}
for (const c of archive.columns) c.geometry = JSON.stringify(c.geometry)
const { bytes, best } = compileRoad(archive)
archive.mask = Buffer.from(bytes).toString('base64')
const map = corridorSpace(base.cities.utrecht, archive)
console.log(
  'Terre',
  archive.columns.length,
  'colonnes SDK,',
  Object.keys(archive.tiles).length,
  'tuiles,',
  best,
  'm² reliés',
)
const path = [map.street(0, 69)]
const nav = map.navigate()
const goal = map.street(-5200, 18)
if (goal.x > -5120 || path[0].x < -170) throw Error('Trajet incomplet')
for (let i = 0; i < 18000; i++) {
  const last = path.at(-1)
  if (Math.hypot(last.x - goal.x, last.z - goal.z) < 1) break
  const next = nav(last, goal, i)
  if (next.x === last.x && next.z === last.z) throw Error(JSON.stringify(last))
  path.push(next)
}
if (path.length >= 18000) throw Error('Pas de traversée')
archive.path = path.map(({ x, z }) => [x, z])
const metres = path.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - path[i].x, p.z - path[i].z), 0)
console.log(path[0], goal, metres, 'm', path.length, 'points')
writeFileSync('src/art/earth-west.json', JSON.stringify(archive))

const hgt = file('N43E007.hgt')
if (
  createHash('sha256').update(hgt).digest('hex') !==
  '10266c1825e5961f68ac06887276694c95627dcca38793547889691a6acf658c'
)
  throw Error('N43E007')
const relief = {
  sdk: base.sdk,
  source: 'SRTM 3″ · NASA/NGA · N43E007 · EGM96',
  west: 7 + 498 / 1200,
  north: 44 - 302 / 1200,
  step: 1 / 1200,
  samples: Array.from({ length: 19 }, (_, j) =>
    Array.from({ length: 21 }, (_, i) => hgt.readInt16BE(2 * ((302 + j) * 1201 + 498 + i))),
  ),
}
const monaco = new S.FloatingOrigin(centre(base.cities.monaco))
for (const [name, lines] of Object.entries(slopes))
  relief[name] = lines.map(([w, pts]) => [w, project(pts, monaco)])
writeFileSync('src/art/earth-relief.json', JSON.stringify(relief))
