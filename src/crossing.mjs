import { casesOf, byBracelet, caseSlot } from './aster-record.mjs'
import { boardPatient, escorted, ashore } from './crossing-medic.mjs'
import { bookSeat, assemble, landCrew, postName } from './crossing-team.mjs'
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
  ((['classic', 'zero', 'signal', 'hardcore', 'horde'].includes(g.mode) && !g.net && !g.squad) ||
    (g.mode === 'coop' &&
      g.operation === 'port' &&
      !g.assault &&
      ((g.squad?.length > 0 && g.squad.length <= 4) || (g.net && g.mates?.length < 4)))) &&
  !!g.mission &&
  !g.mission.sailed &&
  !g.duel &&
  !g.war &&
  !g.turned &&
  !atCustoms(g) &&
  !g.extraction &&
  !g.crossing

export function pierAction(g, input) {
  const p = g.player
  if (
    !canSail(g) ||
    p.vehicleId != null ||
    distance(p, pilot) > (g.squad ? 3.4 : 2.6) ||
    !clear(p, pilot, 1, 1, 0, g)
  )
    return false
  if (g.squad) {
    bookSeat(g, pilot, input)
    return true
  }
  if (g.sos?.transfer && input.carry) return false
  const rider = casesOf(g).filter(s => escorted(g,s)).map(s=>s.transfer.name).join(" et ")
  g.prompt = {
    action: 'use',
    text: rider
      ? 'Embarquer avec ' + rider + ' · Balise +' + cargoValue
      : 'Piloter la vedette · Rapportez la balise · +' + cargoValue + ' au sac',
  }
  if (input.use) start(g)
  return true
}
export function readyToLaunch(g) {
  if (g.muster) assemble(g, pilot, !!canSail(g), start)
}
function start(g) {
  delete g.mission.landing
  const p = g.player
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
  boardPatient(g)
  Object.assign(p, { x: 0, y: 0, z: -98, yaw: 0, pitch: 0, sprint: 0, speed: 0, aim: 0, lean: 0 })
  g.prompt = null
  g.events.push({ type: 'radio', text: 'Canal 16 · Balise à récupérer au large' })
}

export function approach(q) {
  if (q.towing) return berths[0]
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

export function crewOrder(q, slot) {
  if (!q.manifest || q.towing) return order(q)
  const i = q.stations.indexOf(slot)
  if (q.warning > 0) return q.sos === slot ? order(q) : 'SOS demandé par J' + (q.sos + 1)
  const absent = q.online.indexOf(false)
  if (absent >= 0) return 'Attente de J' + (q.stations[absent] + 1) + ' · ' + postName(absent)
  if (q.engine === 'repair') return order(q)
  if (q.engine === 'failed' && q.stations.length > 1 && i !== 1)
    return 'Panne · Moteur pour J' + (q.stations[1] + 1)
  if (i <= 0 || q.engine === 'failed') return order(q)
  if (i === 1) return q.quiet ? 'Repasser à plein régime' : 'Passer en régime discret'
  if (q.flare?.until > q.clock)
    return 'Diversion · ' + berths[q.flare.dock].name + ' · ' + Math.ceil(q.flare.until - q.clock) + ' s'
  if (!q.flares[q.manifest.indexOf(slot)]) return 'Fusée dépensée · Surveillez la rive'
  return 'Diversion · ' + berths[q.nearest ?? 0].name + ' · 1 fusée'
}
function disembark(g, dock, complete) {
  const m = g.mission,
    q = g.crossing,
    p = g.player
  const at = street(dock.land.x, dock.land.z, g)
  Object.assign(p, { ...at, y: 0, yaw: Math.PI, pitch: 0, speed: 0 })
  const reward = complete && !m.sailed && q.stage === 'in'
  if (reward) {
    if (!g.squad) {
      loot(g.match, 'local', cargoValue)
      p.loot += cargoValue
    }
    m.sailed = {
      dock: dock.name,
      metres: Math.round(q.odometer),
      seconds: Math.round(q.clock),
      value: cargoValue,
    }
  }
  if (g.squad) landCrew(g, dock, reward, cargoValue)
  const patient = ashore(g, dock)
  // Trace d’arrivée répliquée, jamais utilisée pour décider des interactions.
  const crew = g.squad ? q.manifest.map((n) => g.squad[n]).filter((a) => !a.left) : [p]
  if (q.patient) crew.push(patient)
  if (q.secondPatient) crew.push(ashore(g,dock,q.secondPatient))
  m.landing = {
    time: g.time,
    berth: berths.indexOf(dock),
    x: q.x,
    z: q.z,
    yaw: q.yaw,
    speed: q.speed,
    turn: q.turn,
    stations: q.stations?.slice(),
    towing: !complete,
    engine: q.engine,
    crew: crew.map((a) => ({
      slot: caseSlot(g,a),
      x: a.x,
      z: a.z,
      down: !!a.down,
      ...(a.carryPose ? { carry: a.carryPose } : {}),
    })),
  }
  // Les poursuivants conservent leur position réelle et reprennent
  // l'acquisition normale après l'accostage.
  for (const a of g.actors)
    if (a.rally?.marine) {
      a.rally = null
      a.think = 0
    }
  if (g.noise?.motor) g.noise = null
  g.crossing = null
  g.prompt = null
  g.events.push({
    type: 'radio',
    text: reward
      ? dock.name + ' · Balise +' + cargoValue + (g.squad ? ' répartis · Évacuez' : ' au sac · Évacuez')
      : 'Retour au ponton · Fret abandonné',
  })
}

function aboard(g, q) {
  if (q.patient) for (const seat of [q.patient,q.secondPatient]) {
    if (seat) Object.assign(byBracelet(g,seat.id).ally, { x: q.x, z: q.z, yaw: q.yaw })
  }
  for (const p of g.squad ?? [g.player]) {
    if (p.left) continue
    Object.assign(p, { x: q.x, z: q.z, yaw: q.yaw, pitch: 0, y: 0, speed: 0 })
  }
}

function tow(g, q, emergency) {
  q.towing = 6
  q.tow = { x: q.x, z: q.z }
  q.turn = q.speed = q.warning = q.repair = 0
  if (q.engine === 'repair') q.engine = 'failed'
  g.events.push({
    type: 'radio',
    text: emergency ? 'Blessé à bord · Retour de secours immédiat' : 'SOS reçu · Retour au ponton',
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
    // Dégager l'hydravion par le large avant d'aborder le ponton.
    const u = 1 - q.towing / 6
    const t = u * u * (3 - 2 * u)
    const prev = { x: q.x, z: q.z }
    q.x = q.tow.x * (1 - t)
    q.z =
      q.tow.z * (1 - t) +
      berths[0].z * t -
      (q.tow.x > 19 ? Math.sin(t * Math.PI) * Math.min(32, q.tow.z + 194) : 0)
    if (q.x > 19 && q.x < 69) q.z = Math.min(q.z, -106)
    if (distance(prev, q) > 0.0001) q.yaw = Math.atan2(prev.x - q.x, prev.z - q.z)
    aboard(g, q)
    return
  }
  if (input.emergency) return tow(g, q, true)
  if (input.jump) {
    if (q.warning > 0) return tow(g, q, false)
    q.warning = 3.5
  }
  if (q.engine === 'repair' && input.interrupt) {
    q.engine = 'failed'
    q.repair = 0
    q.interrupted = false
    g.events.push({ type: 'radio', text: 'Réamorçage interrompu · Reprenez au moteur' })
  }
  if (q.engine === 'failed' && input.use && !input.interrupt && Math.abs(q.speed) <= berthSpeed) {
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
  const speed = forward * (forward > 0 ? (q.quiet ? 7.2 : sailSpeed) : 5)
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
  aboard(g, q)
  if (q.engine === 'ok' && distance(q, berths[0]) >= 62) {
    q.engine = 'failed'
    g.events.push({ type: 'door', x, z })
  }
}
