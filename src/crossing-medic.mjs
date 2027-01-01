import { casesOf, byBracelet } from './aster-record.mjs'
import { clear, distance, street } from './sim-space.mjs'
import { carryFromDeck, clearCarry } from './team-carry.mjs'
import { who } from './aster-ambulance.mjs'

const announce = (g, text) => g.events.push({ type: 'radio', text })
export const carryingAster = (g, p) =>
  p.carrySlot < 0 &&
  !!p.carryPose &&
  casesOf(g).some(
    (s) =>
      s.team &&
      s.phase === 'escort' &&
      p.carrySlot === s.ally.slot &&
      [s.ally.carriedBy, s.ally.rearSlot].includes(p.slot),
  )

export function escorted(g, s = g.sos) {
  if (s?.phase !== 'escort' || !s.transfer) return
  const a = s.ally
  if (!a.hp || a.car != null || a.aboard) return
  if (g.squad) {
    if (!a.carryPose || a.carriedBy == null) return
    const porters = a.rearSlot != null ? [a.carriedBy, a.rearSlot] : [a.carriedBy]
    if (porters.every((slot) => carryingAster(g, g.squad[slot]))) return porters
  } else if (distance(g.player, a) <= 3.4 && clear(g.player, a, 1, 1, 0, g)) return []
}

// Le manifeste garde seulement des identifiants. Le bracelet, les PV et le
// soin utilisé restent sur chaque patient et sur l'ambulance concernée.
export function boardPatient(g) {
  for (const s of casesOf(g)) {
    const porters = escorted(g, s)
    if (!porters) continue
    const a = s.ally,
      q = g.crossing
    q[q.patient ? 'secondPatient' : 'patient'] = { id: a.id, litter: s.transfer.litter, porters }
    for (const slot of porters) clearCarry(g.squad[slot])
    clearCarry(a)
    Object.assign(a, { aboard: true, x: q.x, z: q.z, speed: 0, seated: 1 })
    s.time = 0
    announce(g, who(g, a) + ' · Brancard arrimé sur le pont avant')
  }
}

export function dutyVolunteers(g, q, inputs) {
  if (q.patient || !q.wounded.length) {
    delete q.porters
    return
  }
  const free = (n) => q.stations.includes(n) && !g.squad[n].disconnected
  const list = (q.porters = (q.porters ?? []).filter(free))
  for (const slot of q.stations) {
    if (!free(slot) || !inputs[slot].carry) continue
    const i = list.indexOf(slot)
    if (i !== -1) list.splice(i, 1)
    else if (list.length < 2) list.push(slot)
    else continue
    announce(g, 'Portage à quai · ' + list.length + ' / 2 volontaires')
  }
}

export function ashore(g, dock, passenger = g.crossing.patient) {
  const q = g.crossing
  const a = passenger ? byBracelet(g, passenger.id)?.ally : g.squad?.[q.wounded?.[0]]
  if (!a) return
  if (passenger) {
    // Libérer la place du pilote si l'équipe de brancardiers a réservé
    // d'autres postes. Le blessé reprend la place du premier porteur.
    const front = g.squad?.[passenger.porters[0]]
    const spot =
      front && !front.left
        ? { x: front.x, z: front.z }
        : street(dock.land.x + (g.squad ? 0 : passenger === q.secondPatient ? -1.15 : 1.15), dock.land.z, g)
    Object.assign(a, spot, { aboard: false, y: 0, vy: 0, speed: 0, yaw: Math.PI, seated: g.squad ? 1 : 0 })
    if (!g.squad) {
      announce(g, who(g, a) + ' reprend la marche vers Saint-Roch')
      return a
    }
  }
  const porters = passenger?.porters ?? q.porters
  if (porters?.length) {
    const ok = carryFromDeck(g, a, porters)
    if (!ok && passenger) {
      for (const [dx, dz] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ]) {
        const spot = street(a.x + dx, a.z + dz, g)
        if (g.squad.some((p) => !p.left && distance(p, spot) < 0.72)) continue
        if (distance(a, spot) >= 2.45 || !clear(a, spot, 1, 1, 0.32, g)) continue
        Object.assign(a, spot)
        break
      }
    }
    announce(g, who(g, a) + (ok ? ' · Portage repris à quai' : ' · Au sol, reprenez le portage'))
  }
  return a
}

export function validPassenger(g) {
  const q = g.crossing
  const travellers = [q?.patient, q?.secondPatient].filter(Boolean)
  const count = casesOf(g).filter((s) => s.ally.aboard).length
  if (travellers.length !== count || (!q?.patient && q?.secondPatient)) return false
  if (!q) return true
  const valid = (list) =>
    Array.isArray(list) &&
    list.length <= 2 &&
    new Set(list).size === list.length &&
    list.every((n) => q.manifest.includes(n))
  if (q.porters && (!valid(q.porters) || q.patient)) return false
  const porters = new Set(),
    ids = new Set(),
    beds = new Set()
  for (const seat of travellers) {
    const s = byBracelet(g, seat.id),
      a = s?.ally
    if (
      !s?.team ||
      s.phase !== 'escort' ||
      !a.aboard ||
      a.car != null ||
      a.carryPose ||
      s.transfer.litter !== seat.litter ||
      ids.has(seat.id) ||
      beds.has(seat.litter) ||
      g.vehicles.some((v) => v.clinic?.evacuee === seat.litter) ||
      !valid(seat.porters) ||
      !seat.porters.length
    )
      return false
    ids.add(seat.id)
    beds.add(seat.litter)
    for (const slot of seat.porters) {
      if (porters.has(slot)) return false
      porters.add(slot)
    }
  }
  return true
}
