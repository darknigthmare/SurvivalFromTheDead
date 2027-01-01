import { approachPatient, stepPatient, transferToCar, wardCases, wardPatient, who } from './team-aster.mjs'
import { grade } from './alps-layout.mjs'
import { atSurface, floorMap } from './heights-space.mjs'
import { loadingBay } from './ambulance.mjs'
import { admit } from './vehicle-seats.mjs'
import { bandage } from './medical.mjs'
import { clear, clamp, distance, move, walkingSpace } from './sim-space.mjs'
import { floodAt } from './hazards.mjs'

const span = 2.3
const message = (g, text, slot) => g.events.push({ type: 'message', text, slot })

export function clearCarry(p) {
  p.carryPose = null
  p.carrySlot = p.carriedBy = p.rearSlot = null
}

const patient = (p) => p.carryPose === 'stretcher' || p.carryPose === 'shouldered'
export const readyForTransit = (p) =>
  !p.haul && !p.disconnected && p.vehicleId == null && (p.hp > 0 || patient(p))

function resting(p, g) {
  return (
    !p.parkour &&
    p.vehicleId == null &&
    (g.phase === 'heights' || p.y < (g.phase === 'alps' ? grade(p.z) : (g.baseSpace?.ground?.(p.x, p.z) ?? 0)) + 0.1) &&
    !p.vy
  )
}

function carrySpace(g, p) {
  if (g.phase !== 'heights' || !p.floor) return walkingSpace(g)
  const at = atSurface(p, p.floor)
  return {
    phase: 'heights',
    heights: { local: true, space: floorMap(p.floor, at.site, false, g.heights.damage) },
  }
}
function align(g, p, leader) {
  if (g.phase === 'earth' && g.baseSpace.ground) {
    p.y = g.baseSpace.ground(p.x, p.z)
    p.vy = 0
    return
  }
  if (leader.thermal) {
    p.y = grade(p.z)
    p.vy = 0
    if (p.thermal) p.thermal.lift = 0
    return
  }
  if (leader.floor == null) return
  const at = atSurface(p, leader.floor)
  Object.assign(p, { y: at.y, floor: at.floor, stairs: at.stairs, jumpHeight: 0, vy: 0 })
}
function clinic(g, p) {
  if (g.phase === 'heights' && (p.floor || p.stairs)) return
  return loadingBay(g, p)
}

function near(g, p, target) {
  return (
    distance(p, target) < 2.5 &&
    Math.abs(p.y - target.y) < 1.2 &&
    clear(p, target, p.y + 1.2, target.y + 0.6, 0, g)
  )
}

function start(p, pose, slot) {
  Object.assign(p, {
    carryPose: pose,
    carrySlot: slot,
    reviving: 0,
    prompt: null,
    sprint: 0,
    aim: 0,
    speed: 0,
    reload: 0,
    melee: 0,
    recoil: 0,
  })
}

function setDown(g, q, quiet = false) {
  const front = g.squad[q.carriedBy],
    rear = g.squad[q.rearSlot]
  if (front) {
    if (!rear) {
      // Déposer à côté du porteur, du côté libre, y compris dans le passage étroit de la rame.
      for (const turn of [Math.PI / 2, -Math.PI / 2, 0, Math.PI]) {
        const spot = {
          x: front.x - Math.sin(front.yaw + turn) * 0.86,
          z: front.z - Math.cos(front.yaw + turn) * 0.86,
        }
        if (!clear(front, spot, 0, 0, q.radius, carrySpace(g, front))) continue
        if (g.squad.some((a) => a !== q && a !== front && !a.left && distance(a, spot) < 0.72)) continue
        Object.assign(q, spot)
        align(g, q, front)
        break
      }
    }
    clearCarry(front)
  }
  if (rear) clearCarry(rear)
  clearCarry(q)
  if (!quiet && !q.left)
    message(g, who(g, q) + (q.slot < 0 ? ' · Au sol' : ' déposé · Réanimation possible'))
}

export function releasePatients(g) {
  for (const s of wardCases(g)) {
    if (s.ally.carryPose) setDown(g, s.ally)
    s.time = 0
  }
  for (const p of g.squad) if (patient(p)) setDown(g, p)
}

function backPoint(front) {
  return { x: front.x + Math.sin(front.yaw) * span, z: front.z + Math.cos(front.yaw) * span }
}

function attach(g, q, front, rear) {
  if (rear) {
    Object.assign(rear, backPoint(front), { yaw: front.yaw, speed: front.speed })
    align(g, rear, front)
    q.x = (front.x + rear.x) * 0.5
    q.z = (front.z + rear.z) * 0.5
  } else {
    q.x = front.x
    q.z = front.z
  }
  q.yaw = front.yaw
  q.y = front.y
  q.vy = 0
  align(g, q, front)
}

// À quai, reprendre uniquement une prise consentie, avec les mêmes
// contraintes de passage que pendant la marche en binôme.
export function carryFromDeck(g, q, porters) {
  const [front, rear] = porters.map((slot) => g.squad[slot])
  const available = (p) =>
    p?.hp &&
    !p.left &&
    !p.disconnected &&
    !p.carryPose &&
    !p.haul &&
    p.vehicleId == null &&
    !p.treatment &&
    !p.assist &&
    !p.parkour?.busy
  if (!q?.down || q.left || q.carryPose || !available(front) || (porters.length === 2 && !available(rear)))
    return false
  const map = carrySpace(g, front)
  const point = { x: q.x, z: q.z + (rear ? span / 2 : 0), yaw: Math.PI }
  if (
    !clear(front, point, 0, 0, 0.36, map) ||
    (rear &&
      (!clear(point, backPoint(point), 0, 0, 0.36, map) || !clear(rear, backPoint(point), 0, 0, 0.36, map)))
  )
    return false
  Object.assign(front, point)
  start(front, rear ? 'front' : 'shoulder', q.slot)
  if (rear) start(rear, 'rear', q.slot)
  Object.assign(q, {
    carriedBy: front.slot,
    rearSlot: rear?.slot ?? null,
    carryPose: rear ? 'stretcher' : 'shouldered',
    seated: 0,
  })
  attach(g, q, front, rear)
  return true
}

export function checkCarriers(g) {
  const patients = wardCases(g).map(s => s.ally)
  for (const q of patients.length ? [...g.squad, ...patients] : g.squad) {
    if (!patient(q)) continue
    const front = g.squad[q.carriedBy],
      rear = g.squad[q.rearSlot]
    const unavailable = (p) => !p?.hp || p.left || p.disconnected
    if (
      q.left ||
      !q.down ||
      (q.hp && q.slot >= 0) ||
      unavailable(front) ||
      (rear && (unavailable(rear) || !clear(front, backPoint(front), 0, 0, 0.32, carrySpace(g, front))))
    )
      setDown(g, q)
    else attach(g, q, front, rear)
  }
}

// Chaque commande ne peut participer qu'à une opération. Les deux soigneurs
// libèrent la civière ensemble même si leurs commandes arrivent au même pas.
export function handleCarries(g, inputs) {
  checkCarriers(g)
  const used = new Set()
  for (const p of g.squad) {
    if (!p.hp || p.left || !p.carryPose || !inputs[p.slot].carry) continue
    const q = p.carrySlot < 0 ? wardPatient(g,p.carrySlot) : g.squad[p.carrySlot]
    used.add(q.carriedBy)
    used.add(q.rearSlot)
    const v = clinic(g, g.squad[q.carriedBy])
    if (v && (q.slot < 0 ? transferToCar(g, v, q) : admit(g, v, q))) {
      clearCarry(g.squad[q.carriedBy])
      if (q.rearSlot != null) clearCarry(g.squad[q.rearSlot])
      clearCarry(q)
    } else setDown(g, q)
  }
  for (const p of g.squad) {
    if (!p.hp || p.left || p.carryPose || !resting(p, g) || used.has(p.slot) || !inputs[p.slot].carry)
      continue
    const q = casualty(g, p) ?? approachPatient(g, p, true)
    if (!q) {
      message(g, 'Approchez un équipier à terre', p.slot)
      continue
    }
    if (!resting(q, g)) {
      message(g, 'Relevez le blessé sur place', p.slot)
      continue
    }
    if (q.carryPose === 'shouldered') {
      const front = g.squad[q.carriedBy]
      const end = backPoint(front)
      if (
        !clear(front, end, 0, 0, 0.36, carrySpace(g, front)) ||
        !clear(p, end, 0, 0, p.radius, carrySpace(g, p)) ||
        distance(p, end) > 3.6
      ) {
        message(g, 'Placez-vous derrière le porteur · Dégagez le passage', p.slot)
        continue
      }
      start(p, 'rear', q.slot)
      front.carryPose = 'front'
      q.carryPose = 'stretcher'
      q.rearSlot = p.slot
      attach(g, q, front, p)
      message(g, 'Brancard déployé · J' + (front.slot + 1) + ' guide le duo')
    } else {
      start(p, 'shoulder', q.slot)
      q.carryPose = 'shouldered'
      q.carriedBy = p.slot
      attach(g, q, p)
      message(g, who(g, q) + ' sur l’épaule de J' + (p.slot + 1))
    }
    for (const ally of g.squad) if (ally.rescue === q.slot) ally.reviving = 0
  }
}

export function admitPatient(g, dt) {
  stepPatient(g, dt, setDown)
}
export function moveCarriers(g, p, input, dt, previousYaw) {
  const q = p.carrySlot < 0 ? wardPatient(g,p.carrySlot) : g.squad[p.carrySlot]
  g.prompt = {
    action: 'carry',
    text: 'Déposer ' + who(g, q) + (p.carryPose === 'rear' ? ' · Suivi automatique' : ''),
  }
  const ambulance = clinic(g, g.squad[q.carriedBy])
  if (ambulance) g.prompt.text = 'Charger ' + who(g, q) + ' · Ambulance'
  if (p.carryPose === 'rear') {
    p.yaw = previousYaw
    return
  }
  const rear = g.squad[q.rearSlot]
  const { x, z } = p
  const travel = Math.hypot(input.right, input.forward)
  const fatigue = p.stamina <= 0 || p.exhausted
  const speed =
    (rear ? 4.05 : 2.55) *
    (fatigue ? 0.68 : 1) *
    (p.trauma?.fracture ? 0.72 : 1) *
    (1 - 0.38 * floodAt(g, x, z))
  const step = (dt * speed) / Math.max(1, travel)
  const c = Math.cos(p.yaw),
    s = Math.sin(p.yaw)
  const map = walkingSpace(g)
  move(
    p,
    (c * input.right - s * input.forward) * step,
    (-c * input.forward - s * input.right) * step,
    false,
    map,
  )
  if (rear) {
    // Limiter la vitesse angulaire de l'arrière et contrôler tout le segment,
    // pas seulement les poignées, avant d'autoriser le pivot.
    const delta = p.yaw - previousYaw
    p.yaw = previousYaw + clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -dt * 2.9, dt * 2.9)
    const end = backPoint(p)
    if (!clear(p, end, 0, 0, 0.34, map) || !clear(rear, end, 0, 0, 0.34, map)) {
      p.yaw = previousYaw
      if (!clear(p, backPoint(p), 0, 0, 0.34, map)) Object.assign(p, { x, z })
      g.prompt = { action: 'carry', text: 'Brancard bloqué · Déposer' }
    }
  }
  if (g.phase === 'earth' && g.baseSpace.ground) p.y = g.baseSpace.ground(p.x, p.z)
  p.speed = Math.hypot(p.x - x, p.z - z) / dt
  if (!p.speed) p.stamina = Math.min(100, p.stamina + dt * 9)
  else p.stamina = Math.max(0, p.stamina - dt * (rear ? 1.8 : 5.5))
  if (p.stamina <= 0 || p.stamina > 25) p.exhausted = p.stamina <= 0
  p.cooldown = Math.max(0, p.cooldown - dt)
  attach(g, q, p, rear)
}

function casualty(g, p, healing = false) {
  let nearest
  for (const q of g.squad) {
    if (
      q === p ||
      (g.duel && q.side !== p.side) ||
      q.left ||
      q.hp ||
      q.vehicleId != null ||
      !q.down ||
      q.carryPose === 'stretcher' ||
      !near(g, p, q)
    )
      continue
    if (healing) {
      // Ne pas abandonner un soin commencé parce qu'un porteur approche.
      if (p.reviving && q.slot === p.rescue && !q.carryPose) return q
      if (nearest && Boolean(nearest.carryPose) !== Boolean(q.carryPose)) {
        if (!q.carryPose) nearest = q
        continue
      }
    }
    if (!nearest || distance(p, q) < distance(p, nearest)) nearest = q
  }
  return nearest
}

export function revive(g, p, input, dt) {
  const friend = casualty(g, p, true)
  if (p.rescue !== friend?.slot) p.reviving = 0
  p.rescue = friend?.slot
  if (!friend) {
    const hint = approachPatient(g, p)
    if (hint && !input.use) g.prompt = { action: 'carry', text: hint }
    return false
  }
  if (friend.carryPose === 'shouldered') {
    p.reviving = 0
    if (!input.use) g.prompt = { action: 'carry', text: 'Aider J' + (friend.carriedBy + 1) + ' · Brancard' }
    return false
  }
  const canCarry = g.phase !== 'plane' && resting(friend, g) && resting(p, g)
  g.prompt = { action: 'use', text: 'Relever J' + (friend.slot + 1), carry: canCarry }
  if (!input.use && !p.reviving) return false
  if (input.use && p.reviving) {
    p.reviving = 0
    return true
  }
  p.reviving += dt
  if (p.reviving >= 2 - 1e-8) {
    bandage(friend)
    Object.assign(friend, { hp: 55, infection: 0, down: 0 })
    p.reviving = 0
    ++g.rescues
    g.prompt = null
    g.events.push({ type: 'heal', text: 'Équipier relevé' })
  } else g.prompt = { action: 'use', text: 'Réanimation · ' + Math.ceil(2 - p.reviving) + ' s' }
  return true
}
