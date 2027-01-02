import { parkStreets, rejoinRoad } from './earth-parking.mjs'
import { programs } from './earth-program.mjs'
import { carveRoom, makeRoom } from './earth-rooms.mjs'
import { rearPlan } from './earth-shops.mjs'
import { streetContext } from './street-context.mjs'
// The archive is bundled for offline play. Each SDK column keeps its own
// encoded geometry and 50 cm collision raster, unpacked as the player moves.
const water = 255
function unpack(rows) {
  return rows.map(([n, i, ...rest]) => {
    let x = 0,
      z = 0
    const points = []
    for (let k = 0; k < rest.length; k += 2) {
      x += rest[k]
      z += rest[k + 1]
      points.push([x / 100, z / 100])
    }
    return [n, points, i]
  })
}

// Une ligne d'archive redevient une pièce meublée par les règles communes.
export const readRooms = (archive) =>
  (archive.rooms ?? []).map(([column, i, j, x, z, tx, tz, len, off, width, depth, id, back]) => {
    const room = { ...makeRoom({ i, j, x, z, tx, tz, len, off }, programs[id], width, depth), column }
    if (back) room.rear = rearPlan(room, { j: back[0], turn: false, u: 0, d: back[1], end: back[2], left: -2.95, right: 2.95, offset: back[3] })
    return room
  })

function decode(chunk, r, rooms = []) {
  const { left, right } = chunk
  const w = (right - left) * 2 + 1
  const mask = new Uint8Array((4 * r + 1) * w)
  const wet = new Set()
  const key = (x, z) => Math.floor(x / 16) * 64 + Math.floor(z / 16)
  const cell = (x, z) => Math.round((z + r) * 2) * w + Math.round((x - left) * 2)
  function raster(pts, h) {
    const zz = pts.map((p) => p[1])
    const last = Math.min(2 * r, Math.floor(Math.max(...zz) * 2))
    for (let row = Math.max(-2 * r, Math.ceil(Math.min(...zz) * 2)); row <= last; row++) {
      const z = row / 2,
        ends = []
      for (let j = 1; j < pts.length; j++) {
        const [u, v] = pts[j - 1],
          [x, y] = pts[j]
        if (v > z !== y > z) ends.push(u + ((z - v) * (x - u)) / (y - v))
      }
      ends.sort((a, b) => a - b)
      for (let k = 1; k < ends.length; k += 2) {
        const l = Math.max(left, ends[k - 1]),
          u = Math.min(right, ends[k])
        if (l > u) continue
        const hi = cell(u, z)
        if (h === water) {
          for (let x = Math.floor(l / 16); x <= Math.floor(u / 16); x++) wet.add(key(x * 16, z))
        }
        for (let i = cell(l, z); i <= hi; i++) mask[i] = Math.max(mask[i], h)
      }
    }
  }
  // The collision copy of a polygon crosses the seam. Its render copy
  // belongs to exactly one column. Negative indices identify duplicates.
  const data = JSON.parse(chunk.geometry)
  const out = {}
  for (const name of ['houses', 'water', 'green', 'roads', 'bridges']) {
    const rows = unpack(data[name])
    if (name === 'houses') for (const [h, ring] of rows) raster(ring, h)
    if (name === 'water') for (const [, ring] of rows) raster(ring, water)
    if (name === 'bridges' || name === 'roads')
      for (const [width, pts] of rows) {
        for (let i = 1; i < pts.length; i++) {
          const [x, z] = pts[i - 1],
            [u, v] = pts[i]
          // Most roads have no water nearby. Probe 16 m cells before the
          // narrow-phase test that cuts a deck across a water polygon.
          let touches = false
          const reach = width * 0.5 + 3
          for (
            let a = Math.floor((Math.min(x, u) - reach) / 16);
            !touches && a <= Math.floor((Math.max(x, u) + reach) / 16);
            a++
          )
            for (
              let c = Math.floor((Math.min(z, v) - reach) / 16);
              !touches && c <= Math.floor((Math.max(z, v) + reach) / 16);
              c++
            )
              touches = wet.has(key(a * 16, c * 16))
          if (!touches) continue
          const d = Math.hypot(u - x, v - z)
          const a = (u - x) / d,
            b = (v - z) / d
          for (let k = -2; k < d + 2; k += 0.2)
            for (let y = -width / 2; y <= width / 2; y += 0.2) {
              const xx = x + k * a - b * y,
                zz = z + k * b + a * y
              if (xx < left || xx > right || Math.abs(zz) > r) continue
              const c = cell(xx, zz)
              if (mask[c] === water) mask[c] = 0
            }
        }
      }
    out[name] = name === 'water' || name === 'green' ? rows : rows.filter(([, , i]) => i >= 0)
  }
  const covers = (x, z) => x >= left && x <= right && Math.abs(z) <= r
  const roofs = new Map()
  for (const room of rooms) for (const [k, h] of carveRoom(room, { mask, cell, covers })) roofs.set(k, h)
  return {
    ...out,
    left,
    right,
    rooms,
    at(x, z) {
      return mask[cell(x, z)]
    },
    roof: (x, z) => roofs.get(cell(x, z)) ?? 0,
  }
}

export function corridorCache(archive) {
  const { columns, r, west } = archive
  const rooms = archive.list ?? readRooms(archive)
  const cache = new Map()
  const capacity = 6
  let last
  function at(i) {
    const hit = cache.get(i)
    if (hit) {
      cache.delete(i)
      cache.set(i, hit)
      return hit
    }
    const result = decode(columns[i], r, rooms.filter((s) => s.column === i))
    cache.set(i, result)
    if (cache.size > capacity) cache.delete(cache.keys().next().value)
    return result
  }
  function column(x) {
    return columns.findIndex((c) => x <= c.right)
  }
  function height(x, z) {
    if (!last || x < last.left || x > last.right) last = at(column(x))
    return last.at(x, z)
  }
  function solid(x, z, pad = 0, h = 0) {
    if (x - pad <= west || x + pad >= r || Math.abs(z) + pad >= r) return true
    if (!pad) {
      const value = height(x, z)
      return value === water ? h <= 0 : value > h || (h >= 3.2 && last.roof(x, z) > h)
    }
    for (const dx of [-pad, 0, pad])
      for (const dz of [-pad, 0, pad]) {
        const v = height(x + dx, z + dz)
        if (v === water ? h <= 0 : v > h || (h >= 3.2 && last.roof(x + dx, z + dz) > h)) return true
      }
    return false
  }
  function nearby(x, radius = 326) {
    const ids = []
    for (let i = 0; i < columns.length; i++) {
      const c = columns[i]
      if (x - radius < c.right && x + radius > c.left) ids.push(i)
    }
    return ids
  }
  return { at, nearby, solid, column, resident: () => Array.from(cache.keys()), capacity }
}

// One bit per walkable metre, shared across every leg. It is the only
// coast-to-coast layer needed before the first scene has been decoded.
export const gridOf = (archive) => grid(archive)
function grid(archive) {
  const { west, r } = archive,
    w = r - west + 1,
    n = (2 * r + 1) * w
  const point = (i) => ({ x: (i % w) + west, z: Math.floor(i / w) - r })
  const index = (x, z) => Math.round(x - west) + w * Math.round(z + r)
  return { point, index, w, n }
}

export function compileRoad(archive) {
  const { west, r } = archive
  const { w, n, index } = grid(archive)
  const stream = corridorCache(archive)
  const valid = new Uint8Array(n)
  for (let x = west + 1; x < r; x++)
    for (let z = 1 - r; z < r; z++) {
      if (!stream.solid(x, z, 0.58)) valid[index(x, z)] = 1
    }
  const offsets = [1, -1, w, -w]
  const queue = new Int32Array(n)
  let count = 0,
    best = 0
  const road = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    if (!valid[i]) continue
    count = 1
    queue[0] = i
    valid[i] = 0
    for (let j = 0; j < count; j++) {
      const u = queue[j]
      for (const d of offsets)
        if (valid[u + d]) {
          valid[u + d] = 0
          queue[count++] = u + d
        }
    }
    if (count > best) {
      best = count
      road.fill(0)
      for (let k = 0; k < count; k++) road[queue[k]] = 1
    }
  }
  const bytes = new Uint8Array(Math.ceil(n / 8))
  for (let k = 0; k < n; k++) bytes[k >> 3] |= road[k] << (k & 7)
  return { bytes, best }
}

export function corridorSpace(city, archive) {
  const shops = readRooms(archive)
  const stream = corridorCache({ ...archive, list: shops })
  const { n } = grid(archive)
  const bits = atob(archive.mask)
  const road = new Uint8Array(n)
  for (let i = 0; i < n; i++) road[i] = (bits.charCodeAt(i >> 3) >> (i & 7)) & 1
  const parking = parkStreets(city, road, grid(archive).index, null, archive.path, [], 'eu', streetContext(city.roads, shops))
  const away = streetContext([[6, [[-9999, 0], [-9998, 0]]]], shops, { rural: true }), town = streetContext([], shops)
  parking.add(archive.lots ?? [], (x, z) => ({ ...(x < -2600 ? away : town)(x, z), width: 6 }))
  const solid = (x, z, pad = 0, h = 0) => !!parking.carAt(x, z, pad, h) || stream.solid(x, z, pad, h)
  return { ...metricSpace(archive, road, solid), city, stream, parking, shops, context: streetContext(city.roads, shops) }
}

export function metricSpace({ r, west }, road, solid) {
  const { index, point, w, n } = grid({ r, west })
  const street = (x, z) => {
    const X = Math.max(west + 1, Math.min(r - 1, Math.round(x)))
    const Z = Math.max(1 - r, Math.min(r - 1, Math.round(z)))
    if (road[index(X, Z)]) return { x: X, z: Z }
    for (let d = 1; d < w; d++) {
      for (let k = -d; k <= d; k++) {
        for (const [a, b] of [
          [X + k, Z - d],
          [X + k, Z + d],
          [X + d, Z + k],
          [X - d, Z + k],
        ]) {
          if (a > west && a < r && Math.abs(b) < r && road[index(a, b)]) return { x: a, z: b }
        }
      }
    }
    throw Error('Aucun accès')
  }
  function visible(a, b, h, k, pad = 0) {
    const dx = b.x - a.x,
      dz = b.z - a.z
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) * 3))
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      if (solid(a.x + t * dx, a.z + t * dz, pad, h + (k - h) * t)) return false
    }
    return true
  }
  // Lazily expand from the destination only as far as the furthest
  // pursuing actor. One reverse wave is shared by the pursuing group.
  function navigate() {
    const offsets = [1, -1, w, -w]
    let queue,
      next,
      used = 0,
      expanded = 0,
      goal = -1,
      refresh = 0
    return (a, b, t) => {
      const pad = a.radius ?? 0.36
      if (Math.abs(a.x - b.x) < 90 && visible(a, b, 0, 0, pad)) return b
      if (t >= refresh || goal < 0) {
        const to = street(b.x, b.z),
          id = index(to.x, to.z)
        if (id !== goal) {
          next ??= new Int8Array(n)
          queue ??= new Int32Array(n)
          for (let k = 0; k < used; k++) next[queue[k]] = 0
          used = 1
          expanded = 0
          next[id] = 5
          queue[0] = goal = id
        }
        refresh = t + 0.3
      }
      let dest = rejoinRoad(a, street, visible),
        i = index(dest.x, dest.z)
      while (!next[i] && expanded < used) {
        const u = queue[expanded++]
        for (let j = 0; j < 4; j++) {
          const v = u + offsets[j]
          if (road[v] && !next[v]) {
            next[v] = j + 1
            queue[used++] = v
          }
        }
      }
      for (let j = 0; j < 8 && next[i] && i !== goal; j++) {
        const candidate = point((i -= offsets[next[i] - 1]))
        if (!visible(a, candidate, 0, 0, pad)) break
        dest = candidate
      }
      return dest
    }
  }
  return { street, visible, navigate, solid, road, r, west, boxes: [], cells: [] }
}
