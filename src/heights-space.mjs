import { part, debris } from './heights-weakpoints.mjs'
import { createSpace } from './sim-space.mjs'
import { objects, slabs, sites, run, side, location, rise } from './heights-layout.mjs'

// Foot traffic and local AI have distinct navigation maps. Stairs are
// traversable by the player and reserve a landing for local patrols.
// The outdoor floor is shared by all four ground floors.
const cache = new Map()
export function floorMap(floor, site, ai = false, damage) {
  const key =
    (floor === 0 ? 'road' : site.id + floor) +
    (ai ? ':patrol' : '') +
    (damage?.wall ? 'W' : '') +
    (damage?.stairs ? 'S' : '')
  if (cache.has(key)) return cache.get(key)
  const solids = objects.filter((o) => o.floor === floor && (!floor || o.site === site) && !damage?.[part(o)])
  if (damage?.stairs && (!floor || site?.id === 'estate'))
    solids.push(...debris.filter((o) => o.floor === floor))
  if (ai) {
    for (const a of floor ? [site] : sites)
      solids.push({ x: a.x, z: a.z, w: 4.744, d: run + 0.015, h: 1.324 })
  }
  const created = createSpace(solids, floor ? site.x : 0, floor ? site.z + 6 : 0)
  cache.set(key, created)
  return created
}

// Split the AABBs into strips. Few rays see beyond the first two strips.
// Slabs, the undersides of stair flights and lintels block rounds even
// between storeys. Doorways and window openings remain genuine apertures.
const strips = Array.from({ length: 29 }, () => [])
const strip = (x) => Math.max(0, Math.min(28, Math.floor((x + 112) / 8)))
for (const o of [...objects, ...slabs, ...debris]) {
  const box = {
    left: o.x - o.w / 2,
    right: o.x + o.w / 2,
    back: o.z - o.d / 2,
    front: o.z + o.d / 2,
    part: part(o),
    base: o.y,
    top: o.y + o.h,
  }
  for (let i = strip(box.left); i <= strip(box.right); i++) strips[i].push(box)
}
export function lineOfSight(a, b, from, to, pad = 0, damage) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    dy = to - from
  const x0 = Math.min(a.x, b.x) - pad,
    x1 = Math.max(a.x, b.x) + pad
  const z0 = Math.min(a.z, b.z) - pad,
    z1 = Math.max(a.z, b.z) + pad
  const y0 = Math.min(from, to),
    y1 = Math.max(from, to)
  const last = strip(x1)
  for (let i = strip(x0); i <= last; i++)
    for (const o of strips[i]) {
      if (o.part === 'ruin' ? !damage?.stairs : damage?.[o.part]) continue
      if (o.top <= y0 || o.base >= y1 || o.front <= z0 || o.back >= z1 || o.left >= x1 || o.right <= x0)
        continue
      const ax = dx ? (o.left - pad - a.x) / dx : 0,
        bx = dx ? (o.right + pad - a.x) / dx : 1
      const az = dz ? (o.back - pad - a.z) / dz : 0,
        bz = dz ? (o.front + pad - a.z) / dz : 1
      const ay = dy ? (o.base - from) / dy : 0,
        by = dy ? (o.top - from) / dy : 1
      const enter = Math.max(0, Math.min(ax, bx), Math.min(az, bz), Math.min(ay, by))
      if (enter < Math.min(1, Math.max(ax, bx), Math.max(az, bz), Math.max(ay, by))) return false
    }
  return true
}

// The network carries only the floor number and objective. Reconstruct the
// immutable level map locally, never serialize its grids inside a snapshot.
export function restoreHeights(h, p) {
  if (p) h.site = location(p)
  if (h.floor && !h.site) h.floor = 0
  Object.defineProperties(h, {
    space: { value: floorMap(h.floor, h.site, false, h.damage), writable: true, configurable: true },
    sight: { value: (a, b, from, to, pad) => lineOfSight(a, b, from, to, pad, h.damage), configurable: true },
  })
  return h
}

export function heightsSnapshot(g, p) {
  if (g.phase !== 'heights') return null
  return {
    floor: p.floor ?? 0,
    stairs: p.stairs ?? false,
    radio: g.heights.radio,
    station: g.heights.station,
    damage: g.heights.damage,
  }
}

// Only the currently simulated survivor owns the projection for movement.
// Store each member's altitude, stamina and jump separately between turns.
export function selectHeight(g, p) {
  if (g.phase !== 'heights') return
  const h = g.heights
  h.site = location(p)
  h.floor = h.site ? (p.floor ?? 0) : 0
  h.stairs = !!p.stairs
  h.jump = p.jumpHeight ?? 0
  h.space = floorMap(h.floor, h.site, false, h.damage)
}

export function followStairs(g, input, dt) {
  const h = g.heights,
    p = g.player
  const surface = atSurface(p, h.floor)
  const ground = surface.y
  h.stairs = surface.stairs
  h.site = surface.site
  h.floor = surface.floor
  h.space = floorMap(h.floor, h.site, false, h.damage)
  if (input.jump && !h.jump && !h.stairs && p.stamina >= 10) {
    p.vy = 5.2
    p.stamina -= 10
    g.events.push({ type: 'jump' })
  }
  p.vy -= 14 * dt
  h.jump = h.stairs ? 0 : Math.max(0, h.jump + p.vy * dt)
  if (!h.jump) p.vy = 0
  p.y = ground + h.jump
  p.floor = h.floor
  p.stairs = h.stairs
  p.jumpHeight = h.jump
}

export function atSurface(p, floor) {
  const h = { site: location(p), floor, stairs: false }
  let ground = h.floor * rise
  if (h.site) {
    const u = p.x - h.site.x,
      v = p.z - h.site.z
    if (Math.abs(u) < 2.35 && Math.abs(v) < run / 2) {
      const f = Math.sign(u)
      const lower = side(h.floor) === f ? h.floor : h.floor - 1
      if (lower >= -1 && lower < h.site.top) {
        // Walk on a smooth ramp over the actual treads. A change of local
        // navigation at half height lets the same flight work in reverse.
        const level = lower + 0.5 - (v * f) / run
        ground = level * rise
        h.floor = Math.round(level) || 0
        h.stairs = true
      }
    }
  }

  return { site: h.site, floor: h.floor, stairs: h.stairs, y: ground }
}
