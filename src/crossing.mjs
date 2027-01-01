import { clamp, distance, clear, street } from './sim-space.mjs'
import { loot } from './match.mjs'
import { atCustoms } from './operations.mjs'

// The blue evacuation ring remains independent. V is a round trip, never an
// extraction. Both berths deliver the same single manifest to the backpack.
export const pilot = { x: 10, z: -78, name: 'V · Piloter la vedette' }
export const blackBox = { x: 120, z: -156, name: 'Balise orange' }
export const berths = [
  { x: 0, z: -98, name: 'Ponton', land: pilot },
  { x: 155, z: -98, name: 'Quai est', land: { x: 155, z: -76 } },
]
export const waters = { minX: -6, maxX: 190, minZ: -194, maxZ: -98 }
export const berthSpeed = 2.2,
  sailSpeed = 14,
  cargoValue = 95
export const canSail = (g) =>
  g?.phase === 'ground' &&
  ['classic', 'zero', 'signal', 'hardcore', 'horde'].includes(g.mode) &&
  !!g.mission &&
  !g.mission.sailed &&
  !g.duel &&
  !g.squad &&
  !g.net &&
  !g.war &&
  !g.turned &&
  !atCustoms(g) &&
  !g.extraction &&
  !g.crossing

export function pierAction(g, input) {
  const p = g.player
  if (!canSail(g) || p.vehicleId != null || distance(p, pilot) > 2.6 || !clear(p, pilot, 1, 1, 0, g))
    return false
  g.prompt = { action: 'use', text: 'Piloter la vedette · Rapportez la balise · +' + cargoValue + ' au sac' }
  if (input.use) {
    g.crossing = {
      x: 0,
      z: -98,
      yaw: 0,
      speed: 0,
      turn: 0,
      stage: 'out',
      engine: 'ok',
      odometer: 0,
      clock: 0,
      repair: 0,
      warning: 0,
      towing: 0,
      wall: 0,
    }
    Object.assign(p, { x: 0, y: 0, z: -98, yaw: 0, pitch: 0, sprint: 0, speed: 0, aim: 0, lean: 0 })
    g.prompt = null
    g.events.push({ type: 'radio', text: 'Canal 16 · Balise à récupérer au large' })
  }
  return true
}

export function approach(q) {
  const home = berths[0],
    east = berths[1]
  const nearest = distance(q, east) < distance(q, home) ? east : home
  return q.stage === 'in' || q.towing ? nearest : blackBox
}
export function steering(q, target = approach(q)) {
  const heading = Math.atan2(q.x - target.x, q.z - target.z)
  return Math.atan2(Math.sin(heading - q.yaw), Math.cos(heading - q.yaw))
}
export function order(q) {
  if (q.towing) return 'Remorquage · ' + Math.ceil(q.towing) + ' s · Fret abandonné'
  if (q.warning > 0) return 'Confirmez le SOS · Le fret sera perdu'
  if (q.engine === 'failed')
    return Math.abs(q.speed) > berthSpeed
      ? 'Panne · Laissez la vedette ralentir'
      : 'Panne · Réamorcer le moteur'
  if (q.engine === 'repair') return 'Réamorçage · ' + Math.ceil(q.repair) + ' s'
  const point = approach(q)
  if (distance(point, q) > 10 && q.wall > 0) return 'Limite de navigation · Changez de cap'
  if (
    distance(point, q) > 10 &&
    distance(point, q) < (q.speed * q.speed) / 12.4 + 12 &&
    Math.abs(q.speed) > berthSpeed
  )
    return 'Coupez les gaz · Laissez-vous glisser'
  if (distance(point, q) <= 10) {
    return Math.abs(q.speed) > berthSpeed
      ? 'Au point mort · Ralentissez sous 4 nd'
      : q.stage === 'out'
        ? 'Récupérer la balise'
        : 'Accoster · ' + point.name
  }
  if (q.stage === 'out') return 'Récupérez la balise orange'
  return 'Retour · Ponton ou quai est'
}

function disembark(g, dock, complete) {
  const m = g.mission,
    q = g.crossing,
    p = g.player
  const at = street(dock.land.x, dock.land.z, g)
  Object.assign(p, { ...at, y: 0, yaw: Math.PI, pitch: 0, speed: 0 })
  const reward = complete && !m.sailed && q.stage === 'in'
  if (reward) {
    loot(g.match, 'local', cargoValue)
    p.loot += cargoValue
    m.sailed = {
      dock: dock.name,
      metres: Math.round(q.odometer),
      seconds: Math.round(q.clock),
      value: cargoValue,
    }
  }
  g.crossing = null
  g.prompt = null
  g.events.push({
    type: 'radio',
    text: reward
      ? dock.name + ' · Balise +' + cargoValue + ' au sac · Évacuez'
      : 'Retour au ponton · Fret abandonné',
  })
}

export function stepCrossing(g, input, dt) {
  const q = g.crossing
  if (!q) return
  q.clock += dt
  q.wall = Math.max(0, q.wall - dt)
  q.warning = Math.max(0, q.warning - dt)
  if (q.towing > 0) {
    q.towing -= dt
    if (q.towing < 1e-8) return disembark(g, berths[0], false)
    return
  }
  if (input.jump) {
    if (q.warning > 0) {
      q.towing = 6
      q.speed = 0
      q.turn = 0
      return
    }
    q.warning = 3.5
  }
  if (q.engine === 'failed' && input.use && Math.abs(q.speed) <= berthSpeed) {
    q.engine = 'repair'
    q.repair = 4
    g.events.push({ type: 'door', x: q.x, z: q.z })
  } else if (q.engine === 'repair') {
    q.repair = Math.max(0, q.repair - dt)
    if (q.repair < 1e-8) {
      q.repair = 0
      q.engine = 'fixed'
      g.events.push({ type: 'radio', text: 'Moteur prêt' })
    }
  } else if (q.engine === 'fixed' && input.use && Math.abs(q.speed) <= berthSpeed) {
    const target = approach(q)
    if (distance(q, target) <= 10) {
      if (q.stage === 'in') return disembark(g, target, true)
      q.stage = 'in'
      g.events.push({ type: 'radio', text: 'Balise arrimée · Retour aux quais' })
    }
  }
  const ready = q.engine === 'ok' || q.engine === 'fixed'
  const forward = ready ? clamp(input.forward || 0, -1, 1) : 0
  const speed = forward * (forward > 0 ? sailSpeed : 5)
  const drag = forward * q.speed < 0 ? 8 : forward ? 4.7 : ready ? 6.2 : 4.7
  q.speed += clamp(speed - q.speed, -drag * dt, drag * dt)
  const steer = ready ? -clamp(input.right || 0, -1, 1) : 0
  q.turn += (steer - q.turn) * (1 - Math.exp(-dt * 5.6))
  q.yaw += q.turn * (1.17 - (0.38 * Math.abs(q.speed)) / sailSpeed) * dt
  const dx = -Math.sin(q.yaw) * q.speed * dt,
    dz = -Math.cos(q.yaw) * q.speed * dt
  // Vessel-centre envelope includes the bow, engines, crane berth and floatplane.
  let x = clamp(q.x + dx, waters.minX, waters.maxX),
    z = clamp(q.z + dz, waters.minZ, waters.maxZ)
  if (z > -106 && x > 19 && x < 69) {
    if (q.z <= -106) z = -106
    else x = q.x < 44 ? 19 : 69
  }
  if (x !== q.x + dx || z !== q.z + dz) {
    if (!q.wall && Math.abs(q.speed) > 5) g.events.push({ type: 'door', x, z })
    q.wall = 1.28
    q.speed *= Math.exp(-dt * 6.8)
  }
  q.odometer += Math.hypot(x - q.x, z - q.z)
  q.x = x
  q.z = z
  Object.assign(g.player, { x, z, yaw: q.yaw, pitch: 0 })
  if (q.engine === 'ok' && distance(q, berths[0]) >= 62) {
    q.engine = 'failed'
    g.events.push({ type: 'door', x, z })
  }
}
