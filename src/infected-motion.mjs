import { clear, walkingSpace, distance } from './sim-space.mjs'

// A rear contact needs close footsteps, an earlier cue, or a head turn.
// Supersensory hunters and the very close melee zone retain their advantage.
export function notices(g, a, p, d) {
  if (
    d < 8.5 ||
    g.weather?.flash > 0 ||
    a.kind === 'nocturnal' ||
    a.kind === 'screamer' ||
    a.enlisted ||
    a.sector ||
    a.raider ||
    a.alert > 0.2 ||
    a.lastSeen?.until > g.time
  )
    return true
  const loud = p.speed > 5 ? 13 : p.speed > 2 ? 8 : 0
  if (d < loud) return true
  const towards = (a.x - p.x) * Math.sin(a.yaw) + (a.z - p.z) * Math.cos(a.yaw)
  return towards >= -d * 0.22
}

// Seek a clear shoulder, or queue behind a walking body if a two-abreast
// passage does not exist. Re-evaluate only on perception ticks.
export function sidestep(g, a, target, range) {
  a.queue = false
  if (range < 1.6 || range > 8 || !a.waypoint || a.windup || a.vault || a.dash) return
  const x = (target.x - a.x) / range,
    z = (target.z - a.z) / range
  let nearest = 2.65,
    blocker,
    offset
  for (const other of g.actors) {
    if (other === a || !other.hp || other.kind === 'rival' || other.rest || Math.abs(a.y - other.y) > 0.65)
      continue
    const u = other.x - a.x,
      v = other.z - a.z
    const ahead = u * x + v * z
    if (ahead < 0.08 || ahead > nearest || ahead >= range) continue
    const gap = u * z - v * x
    if (Math.abs(gap) > a.radius + other.radius + 0.045) continue
    nearest = ahead
    blocker = other
    offset = gap
  }
  if (!blocker) return
  const space = walkingSpace(g)
  const prefer = Math.abs(offset) > 0.08 ? -Math.sign(offset) : a.lane || (a.id % 2 === 0 ? 1 : -1)
  for (const side of [prefer, -prefer]) {
    const across = side * (blocker.radius + a.radius + 0.16)
    const lane = { x: blocker.x + across * z, z: blocker.z - across * x }
    const shoulder = {
      x: a.x + z * (across + offset) + x * Math.min(0.44, nearest * 0.32),
      z: a.z - x * (across + offset) + z * Math.min(0.44, nearest * 0.32),
    }
    if (
      !clear(a, shoulder, 0, 0, a.radius + 0.02, space) ||
      !clear(shoulder, lane, 0, 0, a.radius + 0.02, space) ||
      !clear(lane, target, 0, 0, a.radius, space)
    )
      continue
    a.lane = side
    a.waypoint = shoulder
    return
  }
  a.queue = nearest < blocker.radius + a.radius + 0.45
}

export function settle(g, a, dt, locked, cabin) {
  const active = !!(
    a.target ||
    a.waypoint ||
    a.call ||
    a.rally ||
    a.vault ||
    a.obstruction ||
    locked ||
    a.hit ||
    cabin
  )
  if (active) a.aroused = g.time + 1.6
  const alert = active || a.aroused > g.time
  const quick =
    locked ||
    cabin ||
    a.dash ||
    a.kind === 'sleeper' ||
    a.call ||
    a.vault ||
    (a.target && distance(a, a.target) < 2.6)
  a.alert = alert
    ? Math.min(1, (a.alert || 0) + dt * (quick ? 18 : 4.1))
    : Math.max(0, (a.alert || 0) - dt * 0.63)
  a.latent = quick ? 0 : 1 - a.alert
  if (a.crawling) {
    a.crawl = Math.min(1, a.crawl + dt * 1.95)
    a.height = a.kneeHeight * (1 - 0.59 * a.crawl * a.crawl * (3 - 2 * a.crawl))
    if (!(a.probe > g.time)) {
      a.probe = g.time + 0.13
      a.brace = 0
      const world = walkingSpace(g)
      for (const s of [-1, 1]) {
        if (a.lost & (s < 0 ? 1 : 2)) continue
        const reach = {
          x: a.x + Math.cos(a.yaw) * s * 0.66 - Math.sin(a.yaw) * 0.25,
          z: a.z - Math.sin(a.yaw) * s * 0.66 - Math.cos(a.yaw) * 0.25,
        }
        if (!clear(a, reach, 0.19, 0.31, 0.035, world)) {
          a.brace = s
          break
        }
      }
    }
  }
}

export function approachSpeed(a, time) {
  const k = a.alert ?? 1
  const thrust = a.crawl ? 0.62 + 0.24 * Math.cos(5.2 * time) + (a.brace ? 0.14 : 0) : 1
  return (a.queue ? 0.04 : 1) * thrust * k * k * (3 - 2 * k)
}
