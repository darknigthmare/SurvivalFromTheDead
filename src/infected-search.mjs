import { clear, distance, walkingSpace } from './sim-space.mjs'
import { audible } from './survival.mjs'
import { workshopAt } from './outer-port.mjs'
import { cockpitPath } from './cockpit.mjs'
import { low } from './stance.mjs'
import { hidden } from './senses.mjs'
import { bladeOf } from './blade-catalog.mjs'

const clamp = (v, n) => Math.max(-n, Math.min(n, v))
const angle = (a, p) => Math.atan2(a.x - p.x, a.z - p.z)
const arc = (a) => Math.atan2(Math.sin(a), Math.cos(a))

// Keep the hit on the correct side of the panel. A sound is a remembered
// point and a time, never a reference to a player or to a mesh.
export function knock(g, hit, p) {
  const c = hit.cover
  if (g.phase !== 'ground' || !c.hp || !['garage', 'shutter', 'barricade', 'bench', 'stall'].includes(c.kind))
    return
  const side = c.w > c.d ? 'z' : 'x'
  const point = { x: hit.impact.x, z: hit.impact.z }
  point[side] = c[side] + (Math.sign(p[side] - c[side]) || 1) * (0.78 + Math.min(c.d, c.w) / 2)
  g.noise = { ...point, source: 'impact', until: g.time + 1.23, radius: 0.58 }
  g.events.push({ type: 'panelKnock', x: c.x, z: c.z, text: 'Choc sur la cloison' })
}

function remember(g, a, point, source, radius, force, throughWall) {
  const d = distance(a, point)
  if (d < 0.58 || d > radius) return
  const energy = force * (1 - (0.63 * d) / radius)
  const previous = a.inquiry
  if (previous && g.time < previous.at + 0.82 && previous.energy > energy * 1.23) return
  const same = previous && g.time < previous.at + 1.45 && distance(previous, point) < 2.1
  const room = g.phase === 'ground' ? workshopAt(point.x, point.z) || workshopAt(a.x, a.z) : null
  const detour = room ? (room.w + room.d * 2) / Math.max(1, a.pace) : 0
  const at = same ? previous.at : g.time + d / 343
  a.inquiry = {
    x: point.x,
    z: point.z,
    source,
    energy,
    at,
    until: g.time + Math.min(35, 3.8 + detour + d / Math.max(0.98, a.pace || 1)),
    moveAt: at + (throughWall ? 0.315 : 0.207),
    phase: g.phase,
  }
  a.think = 0
  a.aroused = g.time + 1.6
}

export function hearAisle(g, a, sounds) {
  if (!a.hp || (a.rest && !a.bunk?.trigger)) return
  for (const s of sounds) {
    const force =
      s.source === 'bagage' ? 1.4 : s.source === 'course' ? 0.95 : s.source === 'pas' ? 0.68 : 0.15
    remember(g, a, s, s.source, s.r, force, false)
  }
}

export function listen(g, a, dt) {
  if (a.kind === 'rival' || a.side === 1) return
  const cabin = g.phase === 'plane'
  const n = g.noise
  if ((cabin || g.phase === 'ground') && n?.until > g.time && n.until !== a.heardAt) {
    a.heardAt = n.until
    const radius = (cabin ? 30 : audible(g, 52)) * (n.radius ?? 1)
    if (distance(a, n) < radius) {
      const covered = !clear(a, n, 1.15, 1.15, 0, g)
      const reach = radius * (covered && !cabin ? 0.68 : 1)
      // Exposed gunfire already reveals the shooter. The existing combat
      // logic also ranks rival shooters during a firefight.
      if (n.source || n.cockpit || (covered && !g.rivals))
        remember(g, a, n, n.source ?? (n.cockpit ? 'radio' : 'alerte'), reach, 1.6, covered)
    }
  }
  const cue = a.inquiry
  if (!cue && !a.listen) return
  let turn = 0
  if (cue && (g.time >= cue.until || g.phase !== cue.phase)) delete a.inquiry
  else if (cue && !a.windup && !a.attack && !a.recover && g.time >= cue.at) {
    const age = g.time - cue.at
    const pending = cue.arrived != null
    const direction = pending ? 0.78 * Math.sin((g.time - cue.arrived) * 4.37) : arc(angle(a, cue) - a.yaw)
    const weight = pending ? 1 : age < 0.52 ? 1 : Math.max(0.22, 1 - (age - 0.52) * 1.8)
    turn = clamp(direction, 1.19) * weight * (a.rest ? Math.min(1, a.rise * 7) : 1)
  }
  a.listen = (a.listen || 0) + (turn - (a.listen || 0)) * (1 - Math.exp(-dt * 13))
  if (!turn && Math.abs(a.listen) < 0.005) delete a.listen
}

export function quietRetreat(p) {
  return low(p) > 0.55 && p.speed < 2.6 && !(p.melee && bladeOf(p).wake > 2) && !(p.recoil > 0.01)
}

function visible(g, a, p, d) {
  if (!(d < 17)) return false
  if (!clear(a, p, 0, 0, Math.min(a.radius, p.radius) - 0.02, g.phase === 'plane' ? g : walkingSpace(g)))
    return false
  if (d < 2.05) return true
  if (hidden(g, a, p)) return false
  if (a.target === p || p.speed > 5) return true
  const sector = low(p) > 0.55 ? 0.67 : 1.04
  return Math.abs(arc(angle(a, p) - a.yaw - (a.listen || 0))) < sector
}

// A short visibility graph follows the outside corners of a workshop.
// Recheck both openings against current collision (shutters, parked cars,
// barricades). An entrance which just closed cannot remain in the path.
function doorwayRoute(g, a, cue, room) {
  const map = walkingSpace(g)
  const pad = a.radius - 0.012
  const nodes = [a]
  const x = room.w / 2 + pad + 0.35,
    z = room.d / 2 + pad + 0.35
  for (const s of [-1, 1]) for (const v of [-1, 1]) nodes.push({ x: room.x + s * x, z: room.z + v * z })
  let open = 0
  for (const door of room.doors) {
    const sign = Math.sign(door.z - room.z)
    const outside = { x: room.x, z: room.z + sign * z, entrance: sign }
    const inside = { x: room.x, z: door.z - sign * (0.55 + pad), entrance: sign }
    if (!clear(outside, inside, 0, 0, pad, map)) continue
    nodes.push(outside, inside)
    open++
  }
  if (!open) return null
  nodes.push(cue)
  const costs = nodes.map(() => Infinity),
    via = [],
    done = []
  costs[0] = 0
  for (let n = 0; n < nodes.length; n++) {
    let i = -1
    for (let k = 0; k < nodes.length; k++) if (!done[k] && costs[k] < (costs[i] ?? Infinity)) i = k
    if (i === -1) break
    if (i === nodes.length - 1) return nodes[via[i]]
    done[i] = true
    for (let k = 1; k < nodes.length; k++) {
      if (done[k]) continue
      const cost = costs[i] + distance(nodes[i], nodes[k])
      if (cost >= costs[k] || !clear(nodes[i], nodes[k], 0, 0, pad, map)) continue
      costs[k] = cost
      via[k] = via[i] ?? k
    }
  }
}

// Let a direct threat override memory. Otherwise turn the head, choose a
// passage, inspect the last audible position, then give up without homing.
export function investigate(g, a, p, d) {
  const cue = a.inquiry
  if (!cue || a.sleep || a.rally || a.vault || a.call || a.enlisted || a.raider || g.turned) return false
  if (g.decoy && g.time >= g.decoy.start + 0.6 && d > 2.25 && distance(a, g.decoy) < 32) return false
  // A freshly built barricade emits from inside the collider. Retain the
  // head turn but hand movement back to the siege logic to break a closed ring.
  if (cue.source === 'construction') return false
  const cabin = g.phase === 'plane'
  if (visible(g, a, p, d)) {
    delete a.inquiry
    return false
  }
  a.target = null
  a.think = 0.104
  a.waypoint = null
  if (g.time < cue.moveAt) return true
  if (cue.arrived || distance(a, cue) < 0.61) {
    cue.arrived ??= g.time
    cue.until = Math.min(cue.until, g.time + 1.82)
    return true
  }
  if (cabin) {
    const point = { x: cue.x, z: cue.z, radius: a.radius }
    if (clear(a, point, 0, 0, a.radius - 0.012, g)) a.waypoint = point
    else
      a.waypoint =
        cockpitPath(g, a, point) ?? (Math.abs(a.x) > 0.28 ? { x: 0, z: a.z } : { x: 0, z: point.z })
    return true
  }
  const room = workshopAt(cue.x, cue.z) || workshopAt(a.x, a.z)
  if (room && !clear(a, cue, 0, 0, a.radius, walkingSpace(g))) {
    const via = doorwayRoute(g, a, cue, room)
    if (via === null) return false // No open path. Normal siege rules apply.
    if (via) {
      a.waypoint = via
      return true
    }
  }
  a.waypoint = g.navigate(a, cue, g.time)
  return true
}

export function facePassage(a, target, dt) {
  const desired = angle(a, target)
  if (a.inquiry && !a.target) return a.yaw + clamp(arc(desired - a.yaw), dt * 4.5)
  return desired
}
