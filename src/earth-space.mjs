import { parkStreets, rejoinRoad } from './earth-parking.mjs'
import { regions } from './street-fleet.mjs'
import { fitShops } from './earth-shops.mjs'
import { carveRoom, fitRooms, openRoad } from './earth-rooms.mjs'
import { streetContext } from './street-context.mjs'
import data from './art/earth.json' with { type: 'json' }
import west from './art/earth-west.json' with { type: 'json' }
import { corridorSpace } from './earth-stream.mjs'
import { terrain, ground, barriers, hitsCeiling, stairBlock } from './earth-altitude.mjs'
export const { cities, world } = data
Object.assign(cities.utrecht.tiles, west.tiles)
export const site = (key) => (Object.hasOwn(cities, key) ? key : 'nyc')
import { survey } from './earth-control.mjs'
export function coordinates(city, p) {
  const { lat, lon } = survey(city, p.x, p.z)
  return { lat, lon }
}
export function tile(city, p) {
  const { lat, lon } = coordinates(city, p)
  return Object.keys(city.tiles).find((key) => {
    const b = city.tiles[key]
    return lon >= b.west && lon < b.east && lat > b.south && lat <= b.north
  })
}
export const heightOf = (levels, i) => Math.min(74, levels > 0 ? levels * 3.1 + 1 : 8 + ((i * 17) % 6) * 3)
const cache = new Map()
const limits = { nyc: 16, monaco: 46, berlin: 4 }
// Les quatre postes, en part du rayon de la ville (voir earthPosts).
const spread = [[-0.72, 0.29], [0.74, -0.08], [-0.12, -0.79], [0.6, 0.81]]
// À Monaco, une pièce n'existe que si sa dalle couvre la pente sans former
// plus d'une marche devant la porte. Jamais contre un escalier public.
function slab({ width, depth, local }) {
  let top = -Infinity
  for (let d = 0; d <= depth; d += 0.5)
    for (let u = -width / 2; u <= width / 2; u += 0.5) {
      const p = local(u, d)
      top = Math.max(top, terrain(p.x, p.z))
    }
  for (const d of [-0.5, -1.2, -2.2])
    for (const u of [-1.3, 0, 1.3]) {
      const p = local(u, d)
      if (Math.abs(ground(p.x, p.z) - terrain(p.x, p.z)) > 0.02) return
    }
  const door = [-1.3, 0, 1.3].map((u) => local(u, -0.6)).map((p) => terrain(p.x, p.z))
  const y = Math.max(top, ...door) + 0.05
  if (y - Math.min(...door) > 0.36) return
  return Math.round(y * 1000) / 1000
}
// La grille de collision suit les anneaux OSM par balayage de 50 cm. Le champ
// de navigation est calculé à 1 m et garde la plus grande composante praticable.
export function earthSpace(key) {
  key = site(key)
  if (cache.has(key)) return cache.get(key)
  if (key === 'utrecht') {
    const map = corridorSpace(cities.utrecht, west)
    cache.set(key, map)
    return map
  }
  const monaco = key === 'monaco'
  const city = cities[key],
    r = city.extent,
    w = 2 * r + 1,
    n = w * w,
    s = 4 * r + 1,
    mask = monaco ? new Uint16Array(s * s) : new Uint8Array(s * s)
  const cell = (x, z) => Math.round((z + r) * 2) * s + Math.round((x + r) * 2)
  function raster(pts, h) {
    const zz = pts.map((p) => p[1])
    for (
      let row = Math.max(-2 * r, Math.ceil(Math.min(...zz) * 2));
      row <= Math.min(2 * r, Math.max(...zz) * 2);
      row++
    ) {
      const z = row / 2,
        ends = []
      for (let j = 1; j < pts.length; j++) {
        const [u, v] = pts[j - 1],
          [x, y] = pts[j]
        if (v > z !== y > z) ends.push(u + ((z - v) * (x - u)) / (y - v))
      }
      ends.sort((a, b) => a - b)
      for (let j = 1; j < ends.length; j += 2) {
        const left = Math.max(-r, ends[j - 1]),
          right = Math.min(r, ends[j])
        if (left > right) continue
        for (let k = cell(left, z); k <= cell(right, z); k++) mask[k] = Math.max(mask[k], h)
      }
    }
  }
  // Water stops navigation but never a shot above the waterline.
  if (monaco) for (const [, ring] of city.water) raster(ring, 128 - 90)
  city.houses.forEach(([l, p], i) => {
    const roof = monaco ? Math.max(...p.map((v) => terrain(...v))) : 0
    raster(p, Math.ceil(heightOf(l, i) + roof + (monaco ? 128 : 0)))
  })
  if (monaco)
    for (const [h, ring] of barriers) {
      raster(ring, Math.ceil(Math.max(...ring.map((v) => ground(...v))) + 128 + h))
    }
  const shops = [],
    ceiling = new Map()
  let parking
  const blocked = (id, h) => {
    if (mask[id] > h) return true
    const c = h >= 3.2 && ceiling.get(id)
    return !!c && c[0] > h && h >= c[1]
  }
  // Un intérieur a son propre niveau ; dehors, le relief mesuré fait foi.
  const floors = new Map()
  const level = (x, z) => floors.get(cell(x, z)) ?? ground(x, z)
  const solid = (x, z, pad = 0, h = 0) => {
    if (Math.max(Math.abs(x), Math.abs(z)) + pad >= r) return true
    if (monaco && stairBlock(x, z, pad, h)) return true
    if (parking?.carAt(x, z, pad, h)) return true
    if (!pad) return blocked(cell(x, z), h)
    for (const dx of [-pad, 0, pad])
      for (const dz of [-pad, 0, pad]) if (blocked(cell(x + dx, z + dz), h)) return true
    return false
  }
  const index = (x, z) => Math.round(z + r) * w + Math.round(x + r)
  const point = (i) => ({ x: (i % w) - r, z: Math.floor(i / w) - r })
  const road = new Uint8Array(n),
    queue = new Int32Array(n),
    colors = new Int32Array(n)
  const steps = [1, -1, w, -w]
  function reachable() {
    colors.fill(0)
    road.fill(0)
    for (let i = 0; i < n; i++) {
      const { x, z } = point(i)
      if (!solid(x, z, 0.58)) road[i] = 1
    }
    let best = 0,
      group = 0
    for (let k = 0; k < n; k++) {
      if (!road[k] || colors[k]) continue
      let count = 1
      colors[k] = k + 1
      queue[0] = k
      for (let j = 0; j < count; j++) {
        const i = queue[j]
        for (const d of steps)
          if (road[i + d] && !colors[i + d]) {
            colors[i + d] = k + 1
            queue[count++] = i + d
          }
      }
      if (count > best) {
        best = count
        group = k + 1
      }
    }
    if (best < n * 0.07) throw Error('Secteur impraticable')
    for (let i = 0; i < n; i++) road[i] = Number(colors[i] === group)
  }
  reachable()
  if (key === 'nyc') {
    shops.push(...fitShops(city, mask, cell, r, (x, z) => road[index(x, z)]))
    for (const shop of shops) for (const [k, h] of shop.ceilings) ceiling.set(k, [h, 3.2])
    reachable()
  }
  // Le reste de la ville : des rez-de-chaussée déduits des rues et du bâti.
  const marks = [[0, 69], [0, 0], ...spread.map(([a, b]) => [a * (monaco ? 400 : r), b * (monaco ? 400 : r)]), ...(monaco ? [[334, 553]] : [])]
  const fitted = fitRooms({
    region: key,
    roads: city.roads,
    houses: city.houses,
    heightOf,
    inspect: (x, z) => mask[cell(x, z)],
    road: (x, z) => !!road[index(x, z)],
    inside: (x, z) => Math.max(Math.abs(x), Math.abs(z)) < r - 16,
    limit: limits[key],
    taken: shops.slice(),
    avoid: marks.map(([x, z]) => ({ x, z, r: 15 })),
    first: marks.map(([x, z]) => ({ x, z })),
    rear: key !== 'nyc' && !monaco,
    level: monaco ? slab : undefined,
  })
  for (const room of fitted) {
    const base = monaco ? 128 + room.y : 0
    const carved = carveRoom(room, { mask, cell, covers: () => true, base })
    const opened = openRoad(room, road, index, solid)
    if (!opened) {
      for (const [k, h] of carved) mask[k] = h
      continue
    }
    for (const k of opened) road[k] = 1
    for (const [k, h] of carved) {
      ceiling.set(k, [h, base + 3.2])
      if (monaco) floors.set(k, room.y)
    }
    shops.push(room)
  }
  const context = streetContext(city.roads, shops, monaco ? { ground } : { park: key === 'berlin' })
  parking = parkStreets(
    city,
    road,
    index,
    monaco ? ground : null,
    monaco
      ? [
          [-288, 116],
          [296, -32],
          [-48, -316],
          [334, 553],
        ]
      : [],
    shops,
    regions[key],
    context,
  )
  const street = (x, z) => {
    const bounded = (v) => Math.max(1 - r, Math.min(r - 1, Math.round(v)))
    const X = bounded(x),
      Z = bounded(z)
    if (road[index(X, Z)]) return { x: X, z: Z }
    for (let ring = 1; ring < w; ring++)
      for (let d = -ring; d <= ring; d++)
        for (const [u, v] of [
          [d, -ring],
          [d, ring],
          [ring, d],
          [-ring, d],
        ]) {
          const a = X + u,
            b = Z + v
          if (Math.max(Math.abs(a), Math.abs(b)) < r && road[index(a, b)]) return { x: a, z: b }
        }
    throw Error('Aucun accès')
  }
  function visible(a, b, h, k, pad = 0) {
    const dx = b.x - a.x,
      dz = b.z - a.z
    const steps = Math.max(
      1,
      Math.ceil(Math.max(Math.abs(dx), Math.abs(dz), monaco ? Math.abs(k - h) : 0) * 3),
    )
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      const x = a.x + t * dx,
        z = a.z + t * dz
      let y = h + (k - h) * t
      if (monaco && (h || k)) {
        if (y < level(x, z) - 0.06 || hitsCeiling(x, z, y)) return false
        y += 128
      }
      if (solid(x, z, pad, y)) return false
    }
    return true
  }
  function navigate() {
    const next = new Int32Array(n)
    let goal = -1,
      refresh = 0
    return (a, b, t) => {
      if (visible(a, b, 0, 0, a.radius)) return b
      if (t >= refresh || goal < 0) {
        const to = street(b.x, b.z),
          id = index(to.x, to.z)
        if (id !== goal) {
          next.fill(-1)
          goal = id
          next[id] = id
          queue[0] = id
          let count = 1
          for (let j = 0; j < count; j++) {
            const i = queue[j]
            for (const d of steps)
              if (road[i + d] && next[i + d] === -1) {
                next[i + d] = i
                queue[count++] = i + d
              }
          }
        }
        refresh = t + 0.3
      }
      let dest = rejoinRoad(a, street, visible),
        i = index(dest.x, dest.z)
      for (let j = 0; j < 7 && i !== goal; j++) {
        const candidate = point(next[i])
        if (!visible(a, candidate, 0, 0, a.radius)) break
        dest = candidate
        i = next[i]
      }
      return dest
    }
  }
  const map = { city, parking, context, shops, street, visible, navigate, solid, road, r, boxes: [], cells: [] }
  if (monaco) {
    // Public coordinates are in local metres. Only the internal height mask
    // encodes elevations below the datum with a +128 offset.
    map.ground = level
    map.solid = (x, z, pad = 0, h = 0) => solid(x, z, pad, h ? h + 128 : 0)
  }
  cache.set(key, map)
  return map
}
