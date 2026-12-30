import { bounds, obstacles } from './world-layout.mjs'

export const clamp = (n, low, high) => Math.min(high, Math.max(low, n))
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

const boxes = obstacles.map(({ x, z, w, d, h }) => ({
  left: x - w / 2,
  right: x + w / 2,
  back: z - d / 2,
  front: z + d / 2,
  height: h,
}))

// Axis separation preserves sliding along cover with the fixed 60 Hz simulation.
export function move(body, dx, dz, cabin) {
  if (cabin) {
    body.x = clamp(body.x + dx, -2.6, 2.6)
    body.z = clamp(body.z + dz, -8, 8)
    return
  }
  const r = body.radius
  const limit = bounds - r
  let x = clamp(body.x + dx, -limit, limit)
  let z = clamp(body.z + dz, -limit, limit)
  for (const b of boxes) {
    if (x <= b.left - r || x >= b.right + r || body.z <= b.back - r || body.z >= b.front + r) continue
    x = dx > 0 ? b.left - r : b.right + r
  }
  for (const b of boxes) {
    if (x <= b.left - r || x >= b.right + r || z <= b.back - r || z >= b.front + r) continue
    z = dz > 0 ? b.back - r : b.front + r
  }
  body.x = x
  body.z = z
}

// A segment is parametrised by f in [0,1]. Padding makes the same test useful
// for AI path smoothing as well as line of sight / gunfire over low cover.
export function clear(a, b, startHeight, endHeight, padding = 0) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  const minX = Math.min(a.x, b.x) - padding,
    maxX = Math.max(a.x, b.x) + padding
  const minZ = Math.min(a.z, b.z) - padding,
    maxZ = Math.max(a.z, b.z) + padding
  for (const box of boxes) {
    if (
      box.left >= maxX ||
      box.right <= minX ||
      box.back >= maxZ ||
      box.front <= minZ ||
      box.height <= Math.min(startHeight, endHeight)
    )
      continue
    const tx1 = dx ? (box.left - padding - a.x) / dx : 0
    const tx2 = dx ? (box.right + padding - a.x) / dx : 1
    const tz1 = dz ? (box.back - padding - a.z) / dz : 0
    const tz2 = dz ? (box.front + padding - a.z) / dz : 1
    const enter = Math.max(0, Math.min(tx1, tx2), Math.min(tz1, tz2))
    const leave = Math.min(1, Math.max(tx1, tx2), Math.max(tz1, tz2))
    if (enter > leave) continue
    const lowest = endHeight > startHeight ? enter : leave
    if (startHeight + (endHeight - startHeight) * lowest < box.height) return false
  }
  return true
}

// Metre grid, with an impassable border. Only keep cells reachable from
// the central avenue, both for safe parachute landings and horde spawns.
const width = bounds * 2 + 1
const size = width * width
const road = new Uint8Array(size)
const offsets = [-1, 1, -width, width]
const index = (x, z) => x + bounds + (z + bounds) * width
const at = (i) => ({ x: (i % width) - bounds, z: Math.floor(i / width) - bounds })
const open = []
for (let z = 1 - bounds; z < bounds; ++z) {
  for (let x = 1 - bounds; x < bounds; ++x) {
    if (boxes.some((b) => x > b.left - 0.54 && x < b.right + 0.54 && z > b.back - 0.54 && z < b.front + 0.54))
      continue
    road[index(x, z)] = 1
  }
}

// A single reverse breadth-first search supplies every member of the horde
// with a route. No individual path search is needed when more infected arrive.
function flood(origin, next, queue) {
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

const reachable = new Int32Array(size)
flood(index(0, 0), reachable, new Int32Array(size))
for (let i = 0; i < size; ++i) {
  road[i] = Number(reachable[i] !== -1)
  if (road[i]) open.push(at(i))
}

export function street(x, z) {
  const cell = index(Math.round(clamp(x, -bounds, bounds)), Math.round(clamp(z, -bounds, bounds)))
  if (road[cell]) return at(cell)
  let best,
    nearest = Infinity
  for (const p of open) {
    const d = (p.x - x) ** 2 + (p.z - z) ** 2
    if (d < nearest) {
      nearest = d
      best = p
    }
  }
  return { ...best }
}

export function navigator() {
  const next = new Int32Array(size),
    queue = new Int32Array(size)
  let goal = -1,
    refreshAt = 0
  return (walker, target, time) => {
    if (clear(walker, target, 0, 0, walker.radius)) return target
    if (time >= refreshAt) {
      const p = street(target.x, target.z)
      const destination = index(p.x, p.z)
      if (destination !== goal) {
        flood(destination, next, queue)
        goal = destination
      }
      refreshAt = time + 0.25
    }
    const cell = street(walker.x, walker.z)
    let node = index(cell.x, cell.z)
    let waypoint = cell
    // Cut corners only if there is actually room for the actor.
    for (let i = 0; i < 5 && node !== goal; ++i) {
      node = next[node]
      const candidate = at(node)
      if (!clear(walker, candidate, 0, 0, walker.radius)) break
      waypoint = candidate
    }
    return waypoint
  }
}
