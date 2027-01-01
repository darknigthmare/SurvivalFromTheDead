import { clear, distance, walkingSpace } from './sim-space.mjs'
import { floorMap } from './heights-space.mjs'
import { portals } from './heights-layout.mjs'
import { metroStops } from './metro-layout.mjs'

// Les niveaux déjà visités gardent leurs propres tableaux d'acteurs.
// Hors présence humaine, un pas de dérive par seconde suffit. Les horloges
// des objectifs, les monstres endormis et les étages supérieurs restent en attente.
const entrances = {
  ground: [...portals, ...metroStops],
  metro: metroStops.map((s) => ({ x: s.lift.x, z: 5.74 })),
  heights: portals.map((s) => s.entry),
}
const terrain = new WeakMap()
function roads(level, zone) {
  if (zone === 'metro') return { baseSpace: level.space }
  if (zone === 'ground') return walkingSpace(level)
  let map = terrain.get(level)
  if (!map) {
    map = walkingSpace({
      phase: 'heights',
      heights: { floor: 0, space: floorMap(0, null, true, level.damage) },
      vehicles: level.vehicles,
    })
    terrain.set(level, map)
  }
  return map
}
function drift(g, level, zone) {
  if (!level || level.aboard || !level.actors?.length) return
  const map = roads(level, zone),
    at = entrances[zone]
  const source = level.decoy?.until > g.time ? level.decoy : level.noise?.until > g.time ? level.noise : null
  const columns = zone === 'ground' ? (g.front?.groups ?? []) : []
  for (const a of [...level.actors, ...columns]) {
    const column = a.count != null
    if (
      column
        ? !a.count
        : !a.hp ||
          a.dead ||
          a.sleep ||
          a.floor ||
          a.memory ||
          a.kind === 'rival' ||
          a.y > 0.15 ||
          a.parkour?.busy
    )
      continue
    const seed = typeof a.id === 'number' ? a.id : 1
    const hear = source && distance(a, source) < 43
    const angle = hear
      ? Math.atan2(source.x - a.x, source.z - a.z)
      : seed * 2.39 + Math.floor((g.time + (seed % 9)) / 9) * 1.79
    const step = column ? 0.47 : Math.min(0.78, (a.pace ?? 1.4) * (hear ? 0.52 : 0.19))
    if (hear && distance(a, source) < 1.9) continue
    for (const turn of [0, 1.32, -1.32]) {
      const dx = Math.sin(angle + turn) * step,
        dz = Math.cos(angle + turn) * step
      const next = { x: a.x + dx, z: a.z + dz }
      if (Math.max(Math.abs(next.x), Math.abs(next.z)) > 107) continue
      if (at.some((p) => distance(p, next) < 5.4 && distance(p, next) <= distance(p, a))) continue
      if (!clear(a, next, 0, 0, a.radius ?? 0.4, map)) continue
      if (!column && level.actors.some((b) => a !== b && b.hp && !b.floor && distance(next, b) < 0.96))
        continue
      Object.assign(a, next)
      if (!column) {
        a.yaw = Math.atan2(-dx, -dz)
        a.think = 0
        a.speed = 0
      } else {
        a.dx = dx
        a.dz = dz
      }
      break
    }
  }
}
export function distantPulse(g) {
  if (!['ground', 'metro', 'heights'].includes(g.phase) || g.time < (g.nextDistant ?? 1)) return
  g.nextDistant = Math.floor(g.time) + 1
  if (g.phase !== 'ground') drift(g, g.metro?.surface ?? g.heights?.city, 'ground')
  if (g.phase !== 'metro') drift(g, g.subway, 'metro')
  if (g.phase !== 'heights') drift(g, g.uplands, 'heights')
}

// Comptabilité de la réserve du port. Une entrée en transit appartient
// au front actif jusqu'à sa mort, même si elle change de région.
export function census(g) {
  const live = [g, g.metro?.surface, g.heights?.city, g.subway, g.uplands].flatMap((level) =>
    (level?.actors ?? []).filter((a) => a.hp && a.sector),
  )
  const moving = (g.pursuit?.queue ?? []).filter((q) => q.sector || q.body?.sector)
  const groups = g.front?.groups ?? []
  const ids = [...live, ...moving.map((q) => q.body ?? q.returning), ...groups.flatMap((b) => b.returning)]
    .filter(Boolean)
    .map((a) => a.id)
  return {
    reserve: groups.reduce((sum, b) => sum + b.count, 0),
    active: live.length + moving.length,
    transit: moving.length,
    dead: g.front?.eliminated ?? 0,
    duplicates: ids.length - new Set(ids).size,
  }
}
