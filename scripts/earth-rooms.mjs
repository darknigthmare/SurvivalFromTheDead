// Intérieurs et stationnement du corridor d'Utrecht, calculés hors ligne par
// les règles du jeu : node scripts/earth-rooms.mjs. Le fichier produit ne
// contient que des emplacements ; les mêmes règles les meublent en jeu.
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { compileRoad, corridorCache, corridorSpace, gridOf } from '../src/earth-stream.mjs'
import { fitRooms } from '../src/earth-rooms.mjs'
import { spot } from '../src/earth-program.mjs'
import { bridges } from '../src/earth-cycle.mjs'

const round = (v, k = 1e4) => Math.round(v * k) / k
export function furnishCorridor(source, city) {
  const archive = { ...source, rooms: [], lots: [] }
  archive.mask = Buffer.from(compileRoad(archive).bytes).toString('base64')
  const map = corridorSpace(city, archive)
  const { index } = gridOf(archive)
  const stream = corridorCache(archive)
  const { r, west } = archive
  const posts = [[0, 69], [0, 0], [-0.72 * r, 0.29 * r], [0.74 * r, -0.08 * r], [-0.12 * r, -0.79 * r], [0.6 * r, 0.81 * r]]
  const avoid = [
    ...posts.map(([x, z]) => ({ x, z, r: 15 })),
    ...bridges.map((b) => ({ x: b.x, z: b.z, r: b.half + 12 })),
    ...[0, -1000, -2000, -3000, -4000, -5200].map((x) => ({ ...map.street(x, 18), r: 24 })),
  ]
  const rows = []
  const all = []
  archive.columns.forEach((c, i) => {
    const column = stream.at(i)
    const rooms = fitRooms({
      region: 'utrecht',
      roads: column.roads,
      houses: column.houses,
      heightOf: (h) => h,
      inspect: (x, z) => column.at(x, z),
      road: (x, z) => !!map.road[index(x, z)],
      inside: (x, z) => x > c.left + 15 && x < c.right - 15 && Math.abs(z) < r - 18,
      limit: 6,
      taken: [],
      avoid,
      first: archive.path.filter(([x], k) => k % 9 === 0 && x > c.left && x < c.right).map(([x, z]) => ({ x, z })),
      rural: c.right < -2600,
      clearOf: (p) => map.parking.carAt(p.x, p.z, 3),
    })
    for (const room of rooms) {
      const { x, z, tx, tz, len, off, width, depth, program, rear } = room
      rows.push([i, room.i, room.j, round(x, 1e3), round(z, 1e3), round(tx, 1e6), round(tz, 1e6), round(len, 1e3), round(off, 1e3), width, depth, program,
        ...(rear ? [[rear.j, round(rear.d, 1e3), round(rear.end, 1e3), round(rear.offset, 1e3)]] : [])])
      all.push(room)
    }
  })
  archive.rooms = rows
  // Une pièce dont le fond ne rejoint pas la rue n'existe pas.
  const { bytes } = compileRoad(archive)
  const open = ({ x, z }) => [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => {
    const k = index(x + a, z + b)
    return (bytes[k >> 3] >> (k & 7)) & 1
  }))
  archive.rooms = rows.filter((_, k) => open(all[k].cache))
  archive.mask = Buffer.from(compileRoad(archive).bytes).toString('base64')
  // Véhicules à l'ouest : sur la chaussée, hors du tracé cyclable.
  const space = corridorSpace(city, archive)
  const walkable = (x, z) => {
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (!space.road[index(x + i, z + j)]) return false
    return true
  }
  const lots = []
  const doors = archive.rooms.map((row) => ({ x: row[3], z: row[4] }))
  archive.columns.forEach((c, i) => {
    const spots = []
    for (const [width, line] of stream.at(i).roads) {
      if (width < 5) continue
      for (let k = 1; k < line.length; k++) {
        const [x, z] = line[k - 1], [u, v] = line[k]
        const len = Math.hypot(u - x, v - z)
        if (len < 10) continue
        const dx = (u - x) / len, dz = (v - z) / len
        for (let d = 5; d < len - 4; d += 13) {
          const n = spot(x + d, z + d, k)
          const side = n & 1 ? 1 : -1, off = side * (width / 2 - 1.25)
          const a = x + dx * d - dz * off, b = z + dz * d + dx * off
          if (a < Math.max(west, c.left) + 8 || a > c.right - 8 || Math.abs(b) > r - 8) continue
          spots.push([n, round(a, 100), round(b, 100), round(Math.atan2(dz, dx) + (side > 0 ? Math.PI : 0) + ((n >>> 6) % 20) * 0.01 - 0.1, 1e3)])
        }
      }
    }
    spots.sort((a, b) => a[0] - b[0])
    let count = 0
    for (const [, x, z, angle] of spots) {
      if (count >= 7 || x > -260) break
      if (!walkable(x, z) || lots.some((q) => Math.hypot(q[0] - x, q[1] - z) < 16)) continue
      if (archive.path.some(([u, v]) => Math.hypot(u - x, v - z) < 7.5)) continue
      if (avoid.some((p) => Math.hypot(p.x - x, p.z - z) < p.r) || doors.some((p) => Math.hypot(p.x - x, p.z - z) < 7)) continue
      lots.push([x, z, angle])
      count++
    }
  })
  archive.lots = lots
  return archive
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const read = (p) => JSON.parse(readFileSync(new URL('../src/art/' + p, import.meta.url)))
  const archive = furnishCorridor(read('earth-west.json'), read('earth.json').cities.utrecht)
  writeFileSync(new URL('../src/art/earth-west.json', import.meta.url), JSON.stringify(archive))
  const count = {}
  for (const row of archive.rooms) count[row[11]] = (count[row[11]] ?? 0) + 1
  console.log(archive.rooms.length, 'pièces', archive.rooms.filter((r) => r[12]).length, 'traversantes', archive.lots.length, 'véhicules', count)
}
