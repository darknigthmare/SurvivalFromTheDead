import { hold } from './cargo-layout.mjs'
import { bounds, obstacles } from './world-layout.mjs'

export const clamp = (n, low, high) => Math.min(high, Math.max(low, n))
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

function footprint({ x, z, w, d, h }) {
  return {
    left: x - w / 2,
    right: x + w / 2,
    back: z - d / 2,
    front: z + d / 2,
    // Quay edges stop walkers while keeping a clear line of fire above water.
    height: Math.max(0.001, h),
  }
}
const width = bounds * 2 + 1
const size = width * width
const offsets = [-1, 1, -width, width]
const index = (x, z) => x + bounds + (z + bounds) * width
const at = (i) => ({ x: (i % width) - bounds, z: Math.floor(i / width) - bounds })

// Grid broad phase: pad buckets by more than the maximum actor radius plus
// one substep. Keep the immutable street layout shared between all matches.
const stride = Math.ceil(width / 8)
const bucket = (x) => Math.floor((x + bounds) / 8)
function partition(solids) {
  const cells = Array.from({ length: stride * stride }, () => [])
  for (const b of solids) {
    for (let i = Math.max(0, bucket(b.left - 2)); i <= Math.min(stride - 1, bucket(b.right + 2)); i++)
      for (let j = Math.max(0, bucket(b.back - 2)); j <= Math.min(stride - 1, bucket(b.front + 2)); j++)
        cells[i + j * stride].push(b)
  }
  return cells
}
function block(road, solids) {
  for (const b of solids) {
    for (let z = Math.ceil(b.back - 0.54); z <= b.front + 0.54; z++) {
      for (let x = Math.ceil(b.left - 0.54); x <= b.right + 0.54; x++)
        if (Math.abs(x) < bounds && Math.abs(z) < bounds) road[index(x, z)] = 0
    }
  }
}

function flood(road, origin, next, queue) {
  next.fill(-1)
  next[origin] = origin
  queue[0] = origin
  let count = 1
  for (let i = 0; i < count; ++i) {
    const cell = queue[i]
    for (const offset of offsets) {
      const neighbor = cell + offset
      if (!road[neighbor] || next[neighbor] !== -1) continue
      next[neighbor] = cell
      queue[count++] = neighbor
    }
  }
}
// A floor owns one immutable collision/grid pair. Flood from a traversable
// cell so the inaccessible side of perimeter walls cannot become a spawn.
export function createSpace(obstacles, x0 = 0, z0 = 0) {
  const boxes = obstacles.map(footprint)
  const road = new Uint8Array(size)
  for (let z = 1 - bounds; z < bounds; ++z) for (let x = 1 - bounds; x < bounds; ++x) road[index(x, z)] = 1
  block(road, boxes)
  const reachable = new Int32Array(size)
  flood(road, index(x0, z0), reachable, new Int32Array(size))
  for (let i = 0; i < size; i++) road[i] = Number(reachable[i] !== -1)
  return { boxes, cells: partition(boxes), road }
}
const base = createSpace(obstacles)
const cargoMap = createSpace(hold)

// No mutable map state is shared by two matches. The local cache isn't part
// of snapshots, and is rebuilt only on construction or destruction.
function space(g) {
  if (g?.flight?.space) return g.flight.space
  if (g?.phase === 'heights') return g.heights.space
  if (g?.phase === 'metro' && g.metro?.space) return g.metro.space
  if (!g?.destructibles?.length) return g?.baseSpace ?? base
  if (g._space && g._space.version === g.coverVersion) return g._space
  const extra = g.destructibles.filter((b) => b.hp > 0 && !b.open).map((b) => ({ ...footprint(b), panel: b }))
  const origin = g.baseSpace ?? base
  const road = origin.road.slice()
  block(road, extra)
  const solids = origin.boxes.concat(extra)
  const current = { version: g.coverVersion, road, boxes: solids, cells: partition(solids) }
  Object.defineProperty(g, '_space', { value: current, configurable: true })
  return current
}

export function move(body, dx, dz, cabin, g) {
  const map = cabin && !g?.flight ? cargoMap : space(g)
  const r = body.radius
  if (map.solid) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.19))
    // Une pièce de biais : glisser le long de ses murs, pas des axes du monde.
    if (map.room) {
      const { tx, tz } = map.room
      const s = (dx * tx + dz * tz) / n, t = (dx * tz - dz * tx) / n
      const go = (x, z) => {
        if (map.solid(body.x + x, body.z + z, r)) return
        body.x += x
        body.z += z
      }
      for (let i = 0; i < n; i++) {
        go(s * tx, s * tz)
        go(t * tz, -t * tx)
      }
      return
    }
    for (let i = 0; i < n; i++) {
      if (!map.solid(body.x + dx / n, body.z, r)) body.x += dx / n
      if (!map.solid(body.x, body.z + dz / n, r)) body.z += dz / n
    }
    return
  }
  const limit = bounds - r
  // Blast impulses and vehicles must not tunnel through glass.
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.24))
  for (let n = 0; n < steps; n++) {
    let x = clamp(body.x + dx / steps, -limit, limit)
    let z = clamp(body.z + dz / steps, -limit, limit)
    const nearby = r <= 1.7 ? (map.cells[bucket(body.x) + bucket(body.z) * stride] ?? map.boxes) : map.boxes
    for (const b of nearby) {
      if (x <= b.left - r || x >= b.right + r || body.z <= b.back - r || body.z >= b.front + r) continue
      x = dx > 0 ? b.left - r : b.right + r
    }
    for (const b of nearby) {
      if (x <= b.left - r || x >= b.right + r || z <= b.back - r || z >= b.front + r) continue
      z = dz > 0 ? b.back - r : b.front + r
    }
    body.x = x
    body.z = z
  }
}

// Segment against a padded XZ footprint. Interpolate height over the clipped
// interval so a downward shot may strike the top instead of its front face.
function entry(a, dx, dz, from, to, p, left, right, back, front, height) {
  const tx1 = dx ? (left - p - a.x) / dx : 0
  const tx2 = dx ? (right + p - a.x) / dx : 1
  const tz1 = dz ? (back - p - a.z) / dz : 0
  const tz2 = dz ? (front + p - a.z) / dz : 1
  let enter = Math.max(0, Math.min(tx1, tx2), Math.min(tz1, tz2))
  const leave = Math.min(1, Math.max(tx1, tx2), Math.max(tz1, tz2))
  if (from >= height && to < from) enter = Math.max(enter, (height - from) / (to - from))
  if (enter > leave || (to >= from && from + (to - from) * enter >= height)) return Infinity
  return enter
}

export function clear(a, b, startHeight, endHeight, padding = 0, g, occupant) {
  if (g?.phase === 'heights' && !g.heights.local && (startHeight || endHeight))
    return g.heights.sight(a, b, startHeight, endHeight, padding)
  const dx = b.x - a.x,
    dz = b.z - a.z
  const minX = Math.min(a.x, b.x) - padding,
    maxX = Math.max(a.x, b.x) + padding
  const minZ = Math.min(a.z, b.z) - padding,
    maxZ = Math.max(a.z, b.z) + padding
  const map = g?.phase === 'plane' && !g.flight ? cargoMap : space(g)
  if (map.visible) return map.visible(a, b, startHeight, endHeight, padding)
  const nearby =
    Math.max(Math.abs(dx), Math.abs(dz)) + padding < 2
      ? (map.cells[bucket(a.x) + bucket(a.z) * stride] ?? map.boxes)
      : map.boxes
  for (const box of nearby) {
    // The target's own seat is represented by a full rectangular prism.
    // Keep every other backrest, wall and stretcher in the sight test.
    if (
      occupant &&
      box.height <= 1.55 &&
      occupant.x > box.left &&
      occupant.x < box.right &&
      occupant.z > box.back &&
      occupant.z < box.front
    )
      continue
    if (
      box.left >= maxX ||
      box.right <= minX ||
      box.back >= maxZ ||
      box.front <= minZ ||
      box.height <= Math.min(startHeight, endHeight)
    )
      continue
    if (
      entry(
        a,
        dx,
        dz,
        startHeight,
        endHeight,
        padding,
        box.left,
        box.right,
        box.back,
        box.front,
        box.height,
      ) !== Infinity
    )
      return false
  }
  return true
}

export function traceCover(g, a, b, from, to, padding = 0) {
  let nearest = Infinity,
    cover
  for (const c of g.destructibles ?? []) {
    if (!c.hp || c.open || Math.min(from, to) >= c.h) continue
    const l = c.x - c.w / 2,
      r = c.x + c.w / 2,
      k = c.z - c.d / 2,
      f = c.z + c.d / 2
    if (
      l >= Math.max(a.x, b.x) + padding ||
      r <= Math.min(a.x, b.x) - padding ||
      k >= Math.max(a.z, b.z) + padding ||
      f <= Math.min(a.z, b.z) - padding
    )
      continue
    const d = entry(a, b.x - a.x, b.z - a.z, from, to, padding, l, r, k, f, c.h)
    if (d < nearest && from + d * (to - from) >= 0) {
      nearest = d
      cover = c
    }
  }
  if (!cover) return
  const impact = {
    x: a.x + (b.x - a.x) * nearest,
    y: from + (to - from) * nearest,
    z: a.z + (b.z - a.z) * nearest,
  }
  // Vérifier la paroi fixe du secteur traversé, sans tester de nouveau le
  // panneau dynamique qu’on vient justement de toucher.
  const walls = g.baseSpace ? { baseSpace: g.baseSpace } : undefined
  if (clear(a, impact, from, impact.y, padding, walls)) return { cover, impact }
}

// Search expanding square rings, retaining the nearest Euclidean cell. This
// avoids rescanning every street when a spawn happens to lie inside a building.
export function street(x, z, g) {
  const map = space(g)
  if (map.street) return map.street(x, z)
  const road = map.road
  const cx = Math.round(clamp(x, -bounds, bounds)),
    cz = Math.round(clamp(z, -bounds, bounds))
  if (road[index(cx, cz)]) return { x: cx, z: cz }
  let best = -1,
    nearest = Infinity
  function visit(i, j) {
    if (Math.abs(i) >= bounds || Math.abs(j) >= bounds || !road[index(i, j)]) return
    const squared = (i - x) ** 2 + (j - z) ** 2
    const n = index(i, j)
    if (squared < nearest || (squared === nearest && n < best)) {
      best = n
      nearest = squared
    }
  }
  for (let ring = 1; ring < width; ring++) {
    for (let i = -ring; i <= ring; i++) {
      visit(cx + i, cz - ring)
      visit(cx + i, cz + ring)
      if (Math.abs(i) !== ring) {
        visit(cx - ring, cz + i)
        visit(cx + ring, cz + i)
      }
    }
    if (nearest < (ring + 0.5) ** 2) return at(best)
  }
  return best === -1 ? { x: 0, z: 0 } : at(best)
}

// Parked vehicles block walking routes. Keep this overlay separate from the
// physical colliders so the active vehicle can drive and the driver can exit.
const walkingMaps = new WeakMap()
export function walkingSpace(g) {
  // Une ville réelle porte ses propres murs : jamais ceux du port.
  if (!g?.vehicles?.length || g.phase === 'earth' || (g.phase === 'heights' && g.heights.floor)) return g
  const baseSpace = g.phase === 'heights' ? g.heights.space : null
  const cached = walkingMaps.get(g)
  if (
    cached?.version === g.parkingVersion &&
    cached?.coverVersion === g.coverVersion &&
    cached?.baseSpace === baseSpace &&
    cached?.fleet === g.vehicles
  )
    return cached
  const parked = g.vehicles
    .filter((v) => v !== g.vehicle && !v.seats?.some((slot) => slot != null))
    .map((v) => {
      const c = Math.abs(Math.cos(v.yaw)),
        s = Math.abs(Math.sin(v.yaw))
      return {
        x: v.x,
        z: v.z,
        w: 2 * v.radius * c + v.length * s,
        d: v.length * c + 2 * v.radius * s,
        h: 1.25,
        hp: 1,
      }
    })
  const overlay = {
    baseSpace,
    destructibles: g.destructibles.concat(parked),
    coverVersion: g.coverVersion,
    version: g.parkingVersion,
    fleet: g.vehicles,
  }
  walkingMaps.set(g, overlay)
  return overlay
}

// One reverse flood per shared target. A broken or built barrier invalidates
// the field immediately, even for an otherwise stationary goal.
export function navigator(match) {
  if (match?.baseSpace?.navigate) return match.baseSpace.navigate()
  const next = new Int32Array(size),
    queue = new Int32Array(size)
  let goal = -1,
    refreshAt = 0,
    lastMap,
    fallback
  return (walker, target, time) => {
    const g = walkingSpace(match)
    if (clear(walker, target, 0, 0, walker.radius, g)) return target
    const map = space(g)
    if (time >= refreshAt || map !== lastMap) {
      const p = street(target.x, target.z, g)
      const destination = index(p.x, p.z)
      if (destination !== goal || map !== lastMap) {
        flood(map.road, destination, next, queue)
        goal = destination
        lastMap = map
      }
      refreshAt = time + 0.25
    }
    const cell = street(walker.x, walker.z, g)
    let node = index(cell.x, cell.z)
    // If a barricade seals every approach, guide the crowd to the blocked
    // doorway. Only the routing ignores cover. Movement still collides.
    if (g && next[node] < 0) {
      fallback ??= navigator()
      return fallback(walker, target, time)
    }
    let waypoint = cell
    for (let i = 0; i < 5 && node !== goal; i++) {
      node = next[node]
      if (node < 0) break
      const candidate = at(node)
      if (!clear(walker, candidate, 0, 0, walker.radius, g)) break
      waypoint = candidate
    }
    return waypoint
  }
}

// Short parabolic effects only need the collision buckets intersecting
// their flight. Keep a reference to movable panels, never cache a player.
export function nearbySurfaces(g, x, z, range) {
  const map = g.phase === 'plane' && !g.flight ? cargoMap : space(g)
  if (!map.cells) return []
  const set = new Set()
  for (let j = Math.max(0, bucket(z - range)); j <= Math.min(stride - 1, bucket(z + range)); j++) {
    for (let i = Math.max(0, bucket(x - range)); i <= Math.min(stride - 1, bucket(x + range)); i++)
      for (const b of map.cells[j * stride + i] ?? []) set.add(b)
  }
  return [...set]
}
