import { carryingAster, dutyVolunteers, validPassenger } from './crossing-medic.mjs'
import { clear, distance, street } from './sim-space.mjs'
import { divideReward } from './operations.mjs'

const crew = (g) => g.squad.filter((p) => !p.left)
const say = (g, text, slot) => g.events.push({ type: 'radio', text, slot })
const roleName = ['Pilote', 'Mécanicien', 'Vigie bâbord', 'Vigie tribord']
export const postName = (index) => roleName[index] ?? 'Passager'
const ready = (g, p, pilot) =>
  p.hp > 0 &&
  !p.left &&
  !p.disconnected &&
  p.vehicleId == null &&
  (!p.carryPose || carryingAster(g, p)) &&
  !p.haul &&
  !p.treatment &&
  !p.assist &&
  !p.reviving &&
  !p.jumpHeight &&
  !p.parkour?.busy &&
  distance(p, pilot) <= 3.4 &&
  clear(p, pilot, 1, 1, 0.08, g)

export function bookSeat(g, pilot, input) {
  const p = g.player
  if (!ready(g, p, pilot)) {
    g.prompt = { action: 'use', text: 'V · Rejoignez la borne à pied, mains libres' }
    return
  }
  const list = g.muster ?? []
  const i = list.indexOf(p.slot)
  const count = crew(g).length
  if (input.use) {
    if (i < 0) {
      list.push(p.slot)
      if (carryingAster(g, p)) (g.musterCarry ??= []).push(p.slot)
      say(g, 'V · J' + (p.slot + 1) + ' · ' + postName(list.length - 1) + ' · ' + list.length + '/' + count)
    } else {
      list.splice(i, 1)
      if (g.musterCarry) g.musterCarry = g.musterCarry.filter((slot) => slot !== p.slot)
      say(g, 'V · J' + (p.slot + 1) + ' quitte la file')
    }
    g.muster = list.length ? list : null
  }
  const index = list.indexOf(p.slot)
  const role = index < 0 ? postName(list.length) : postName(index)
  g.prompt = {
    action: 'use',
    text:
      (carryingAster(g, p) ? 'Brancard V · ' : 'V · ') +
      role +
      ' · ' +
      list.length +
      '/' +
      count +
      (index < 0 ? ' · Embarquer' : ' · Se retirer'),
  }
}

// Même si deux clients appuient en même temps, un seul départ peut être
// validé et il attend les dégâts et déplacements de tous pour ce pas.
export function assemble(g, pilot, eligible, start) {
  if (!g.muster) return
  if (!eligible) {
    g.muster = null
    delete g.musterCarry
    return
  }
  // Une perte de prise invalide la confirmation donnée avec le brancard.
  const list = g.muster.filter((slot) => {
    const p = g.squad[slot]
    return ready(g, p, pilot) && !!g.musterCarry?.includes(slot) === !!carryingAster(g, p)
  })
  if (g.musterCarry) g.musterCarry = g.musterCarry.filter((slot) => list.includes(slot))
  const team = crew(g)
  if (list.length !== g.muster.length) say(g, 'V · File modifiée, vérifiez votre poste')
  g.muster = list.length ? list : null
  if (!list.length) return
  const missing = team.find((p) => !list.includes(p.slot))
  if (missing) {
    for (const p of team)
      if (list.includes(p.slot))
        p.prompt = {
          action: 'use',
          text: 'V · ' + postName(list.indexOf(p.slot)) + ' · Attente J' + (missing.slot + 1) + ' · Annuler',
        }
    return
  }
  delete g.musterCarry
  start(g)
  const q = g.crossing
  Object.assign(q, {
    manifest: list,
    stations: [...list],
    online: team.map(() => true),
    flares: list.map(() => 1),
    quiet: false,
    sos: null,
  })
  for (const p of team) {
    Object.assign(p, {
      x: q.x,
      z: q.z,
      y: 0,
      yaw: q.yaw,
      pitch: 0,
      sprint: 0,
      speed: 0,
      aim: 0,
      lean: 0,
      crouch: 0,
      vy: 0,
      reload: 0,
      melee: 0,
      prompt: null,
    })
  }
  g.muster = null
  say(
    g,
    'V · Pilote J' +
      (list[0] + 1) +
      (list.length > 1 ? ' · Mécanicien J' + (list[1] + 1) : ' · Pilotage solo'),
  )
}

export function assignCrews(g, q) {
  const current = q.manifest.filter((n) => !g.squad[n].left)
  const stations = current.filter((n) => g.squad[n].hp)
  // Un siège manquant reste réservé pendant la reprise. Un départ définitif
  // ou une mise à terre passe la barre au suivant dans le manifeste.
  if (q.stations[0] !== stations[0] && stations.length) {
    q.warning = 0
    q.sos = null
    say(g, 'V · J' + (stations[0] + 1) + ' prend la barre')
  }
  if (q.stations[1] !== stations[1] && q.engine === 'repair') q.interrupted = true
  q.stations = stations
  q.online = stations.map((n) => !g.squad[n].disconnected)
  q.wounded = current.filter((n) => !g.squad[n].hp)
}

export function shipOrders(g, inputs) {
  const q = g.crossing
  assignCrews(g, q)
  dutyVolunteers(g, q, inputs)
  const slots = q.stations
  const [pilot, chief = pilot] = slots
  const helmsman = q.online[0] ? inputs[pilot] : {}
  const mechanic = q.online[slots.length > 1 ? 1 : 0] ? inputs[chief] : {}
  const actor = slots.find((n, i) => q.online[i] && inputs[n].jump)
  // Le SOS doit être confirmé par la même personne. En cas de perte du
  // pilote, n'importe quel survivant peut appeler le remorqueur.
  let jump = false
  if (
    actor != null &&
    (!q.warning || q.sos === actor || !slots.includes(q.sos) || g.squad[q.sos].disconnected)
  ) {
    if (q.sos !== actor) q.warning = 0
    q.sos = actor
    jump = true
  }
  const paused = !q.online[0] || q.wounded.length > 0
  const failed = ['failed', 'repair'].includes(q.engine)
  const handle = mechanic.use
  if (!failed && chief !== pilot && handle && !q.towing) {
    q.quiet = !q.quiet
    say(g, q.quiet ? 'V · Régime discret · 14 nd' : 'V · Plein régime')
  }
  for (const [index, n] of slots.entries()) {
    if (index < 2 || !q.online[index] || !inputs[n].use || q.towing) continue
    const seat = q.manifest.indexOf(n)
    if (!q.flares[seat] || q.flare?.until > q.clock) continue
    q.flares[seat] = 0
    q.signal = n
    break
  }
  const all = q.online.every(Boolean) && !q.wounded.length
  return {
    forward: paused ? 0 : helmsman.forward,
    right: paused ? 0 : helmsman.right,
    use: failed ? !!(handle && q.engine === 'failed') : !!(helmsman.use && all),
    interrupt: q.interrupted || !q.online[slots.length > 1 ? 1 : 0],
    emergency: !!q.wounded.length,
    jump,
  }
}

export function landCrew(g, dock, reward, amount) {
  const q = g.crossing
  const current = q.manifest.filter((n) => !g.squad[n].left)
  for (const [index, n] of current.entries()) {
    const p = g.squad[n]
    const slot = [0, 0.97, -0.97, 1.94][index]
    Object.assign(p, street(dock.land.x + slot, dock.land.z, g), {
      y: 0,
      yaw: Math.PI,
      pitch: 0,
      speed: 0,
      lean: 0,
      prompt: null,
    })
  }
  if (reward) {
    divideReward(g, amount)
    g.mission.sailed.manifest = [...q.manifest]
    g.mission.sailed.crew = current
  }
}

export function validCrossing(g) {
  const q = g.crossing
  if (!g.muster && !q) return validPassenger(g)
  if (
    g.operation !== 'port' ||
    g.phase !== 'ground' ||
    g.mission?.sailed ||
    !g.mission ||
    g.duel ||
    g.assault ||
    g.extraction ||
    g.squad.length > 4
  )
    return false
  const valid = (list) =>
    Array.isArray(list) &&
    new Set(list).size === list.length &&
    list.every((slot) => Number.isInteger(slot) && g.squad[slot])
  if (g.musterCarry && (!valid(g.musterCarry) || g.musterCarry.some((n) => !g.muster?.includes(n))))
    return false
  if (g.muster) return !q && valid(g.muster) && validPassenger(g)
  if (
    !valid(q.manifest) ||
    !q.manifest.length ||
    !validPassenger(g) ||
    !valid(q.stations) ||
    q.stations.some(
      (slot, i) =>
        !q.manifest.includes(slot) ||
        (i > 0 && q.manifest.indexOf(q.stations[i - 1]) >= q.manifest.indexOf(slot)),
    ) ||
    !g.squad.every((p) => p.left || q.manifest.includes(p.slot))
  )
    return false
  if (
    !Array.isArray(q.online) ||
    q.online.length !== q.stations.length ||
    q.online.some((value) => typeof value !== 'boolean') ||
    typeof q.quiet !== 'boolean' ||
    !Array.isArray(q.flares) ||
    q.flares.length !== q.manifest.length ||
    q.flares.some((v) => ![0, 1].includes(v))
  )
    return false
  if (
    !['ok', 'failed', 'repair', 'fixed'].includes(q.engine) ||
    !['in', 'out'].includes(q.stage) ||
    (q.stage === 'in' && q.engine !== 'fixed')
  )
    return false
  if (
    ![q.x, q.z, q.speed, q.yaw, q.turn, q.clock, q.odometer, q.repair, q.warning, q.towing, q.wall].every(
      Number.isFinite,
    )
  )
    return false
  if (q.towing > 0 && ![q.tow?.x, q.tow?.z].every(Number.isFinite)) return false
  if (q.flare) {
    const f = q.flare
    if (
      ![0, 1].includes(f.dock) ||
      !q.manifest.includes(f.slot) ||
      q.flares[q.manifest.indexOf(f.slot)] !== 0 ||
      ![f.x, f.z, f.x0, f.z0, f.start, f.until].every(Number.isFinite) ||
      f.start > q.clock ||
      f.until !== f.start + 10
    )
      return false
  }
  return (
    q.x >= -6 &&
    q.x <= 190 &&
    q.z >= -194 &&
    q.z <= -98 &&
    q.clock >= 0 &&
    q.odometer >= 0 &&
    q.towing >= 0 &&
    q.towing <= 6 &&
    q.repair >= 0 &&
    q.repair <= 4 &&
    Math.abs(q.speed) <= 14.01
  )
}
