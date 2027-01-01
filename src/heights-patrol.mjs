import { recoverFooting, stumble } from './infected-injury.mjs'
import { floorMap, lineOfSight } from './heights-space.mjs'
import { location, rise, side, run } from './heights-layout.mjs'
import { distance, navigator, move, clamp } from './sim-space.mjs'
import { updateActors, wound } from './sim-actors.mjs'

// A reverse flood costs one grid per destination. Cache it outside saved
// games and snapshots. Changing floors must not invalidate another
// survivor's pursuit, and two games never share a moving destination.
const routes = new WeakMap()
function path(g, id) {
  let fields = routes.get(g.heights)
  if (!fields) routes.set(g.heights, (fields = new Map()))
  if (!fields.has(id)) fields.set(id, navigator(g))
  return fields.get(id)
}
function level(body) {
  return body.floor ? location(body)?.id + ':' + body.floor : 'road'
}

function strike(g, a, people) {
  if (a.cooldown > 0) return
  for (const p of people) {
    if (!p.hp || Math.abs(a.y - p.y) > 1 || distance(a, p) > a.radius + 1.31) continue
    if (!lineOfSight(a, p, a.y + 1.12, p.y + 1.12, 0, g.heights.damage)) continue
    a.attack = 1
    a.cooldown = 1.48
    wound(g, a, p, a.damage)
    g.events.push({ type: 'growl', x: a.x, y: a.y + 1.25, z: a.z })
    return
  }
}

// The landing extends 1.15 m past the stair nose. The start and end are
// both on flat ground, so a change of destination never teleports a body.
const landing = run / 2 + 1.15
function climb(g, a, people, dt) {
  const f = a.flight
  const forward = Math.sign(f.end - f.begin)
  const descent = f.to < f.from
  if (
    descent &&
    !f.tripped &&
    (a.limp || a.lost & 12) &&
    !a.crawling &&
    Math.abs(a.z - f.begin) > 1.15 + run * 0.34
  ) {
    f.tripped = true
    stumble(g, a, (a.injuries?.legL || 0) > (a.injuries?.legR || 0) ? -1 : 1, true)
  }
  if (a.stumble && recoverFooting(g, a)) return
  const speed = Math.min(a.pace, 3.8) * 0.89
  a.z += forward * Math.min(speed * dt, Math.abs(f.end - a.z))
  const t = clamp((Math.abs(a.z - f.begin) - 1.15) / run, 0, 1)
  a.x = f.x
  a.floor = Math.round(f.from + (f.to - f.from) * t) || 0
  a.y = (f.from + (f.to - f.from) * t) * rise
  a.yaw = forward > 0 ? Math.PI : 0
  a.speed = speed
  strike(g, a, people)
  if (a.z === f.end) {
    a.flight = null
    a.think = 0
    a.pushX = a.pushZ = 0
    a.floor = f.to
    a.y = f.to * rise
  }
}

function reach(g, a, p, dt) {
  const site = location(a.floor ? a : p)
  if (!site) return
  const heading = side(a.floor)
  const next = a.floor + Math.sign(p.floor - a.floor)
  if (site.id === 'estate' && g.heights.damage?.stairs && Math.min(next, a.floor) === 0) {
    a.speed = 0
    return
  }
  const goal = { x: site.x + heading * (next - a.floor) * 1.17, z: site.z + heading * landing }
  if (distance(a, goal) < 0.105) {
    a.flight = { x: goal.x, begin: goal.z, end: site.z - heading * landing, from: a.floor, to: next }
    a.target = a.waypoint = null
    return
  }
  const h = g.heights
  h.floor = a.floor
  h.space = floorMap(a.floor, site, true, h.damage)
  const key = site.id + '-' + a.floor + '>' + next
  const waypoint = path(g, key)(a, goal, g.time)
  const d = distance(waypoint, a)
  if (d < 1e-5) return
  const progress = Math.min(a.pace * dt, d) / d
  a.yaw = Math.atan2(a.x - waypoint.x, a.z - waypoint.z)
  a.speed = a.pace
  move(a, (waypoint.x - a.x) * progress, (waypoint.z - a.z) * progress, false, g)
}

function animate(a, dt) {
  a.hit = Math.max(0, a.hit - dt * 5)
  a.attack = Math.max(0, a.attack - dt * 3)
  a.cooldown -= dt
}

function pursuit(g, a, people) {
  if (a.sleep || a.vault) return
  let chosen,
    range = 41
  for (const p of people) {
    if (a.floor === p.floor || !p.hp) continue
    const site = location(a.floor ? a : p)
    if (!site || (p.floor && a.floor && site !== location(p))) continue
    const d = distance(p, a)
    if (d >= range) continue
    // A stationary survivor on another floor stays hidden. A shot, an
    // active pursuit, footfalls and radio traffic can reveal the staircase.
    const disturbed =
      a.hit ||
      p.stairs ||
      a.trail > g.time ||
      a.target === p ||
      (g.noise?.until > g.time && distance(g.noise, a) < 35 * (g.noise.radius ?? 1)) ||
      (p.speed > 1 && d < (p.speed > 5 ? 21 : 13))
    if (disturbed) {
      range = d
      chosen = p
    }
  }
  return chosen
}

export function patrol(g, dt) {
  const h = g.heights
  const { squad, player, actors, raid, navigate, decoy } = g
  const { floor, space } = h
  const people = (squad ?? [player]).filter((p) => !p.left && p.hp)
  if (!people.length) return
  const levels = new Map()
  for (const p of people) {
    const key = level(p)
    if (!levels.has(key)) levels.set(key, { people: [], actors: [] })
    levels.get(key).people.push(p)
  }
  h.local = true
  for (let i = actors.length - 1; i >= 0; i--) {
    const a = actors[i]
    if (a.dead) {
      animate(a, dt)
      a.dead = Math.min(1, a.dead + dt * 0.86)
      a.sinceDeath = (a.sinceDeath ?? 0) + dt
      if (a.sinceDeath > 2.6) actors.splice(i, 1)
      continue
    }
    if (a.flight) {
      animate(a, dt)
      climb(g, a, people, dt)
      continue
    }
    const group = levels.get(level(a))
    const nearest = group?.people.some((p) => distance(a, p) < (a.floor ? 31 : 47))
    if (a.target && !group?.people.includes(a.target)) {
      a.trail = g.time + 18
      a.target = a.waypoint = null
      a.think = 0
    }
    if (nearest) {
      group.actors.push(a)
      continue
    }
    const target = pursuit(g, a, people)
    if (target) {
      if (!(a.trail > g.time)) a.trail = g.time + 22
      animate(a, dt)
      reach(g, a, target, dt)
    } else a.speed = 0
  }

  // Existing combat, sleeper, vehicle, decoy and vault behaviour uses a
  // local floor origin. Restore scene coordinates before taking any frame.
  for (const [key, group] of levels) {
    if (!group.actors.length) continue
    const party = group.people
    const p = party[0]
    const floor = p.floor ?? 0
    const offset = floor * rise
    h.floor = floor
    h.space = floorMap(floor, location(p), true, h.damage)
    g.actors = group.actors
    if (squad) g.squad = party
    g.player = p
    g.raid = p.raid ?? raid
    g.navigate = path(g, key)
    g.decoy = decoy && level(decoy) === key ? decoy : null
    const initial = party.map((p) => p.y)
    for (const p of party) p.y -= offset
    for (const a of group.actors) a.y -= offset
    updateActors(g, dt)
    for (const a of group.actors) a.y += offset
    for (const [i, p] of party.entries()) p.y = initial[i]
  }
  Object.assign(g, { player, actors, raid, navigate, decoy })
  if (squad) g.squad = squad
  h.local = false
  h.floor = floor
  h.space = space
}
