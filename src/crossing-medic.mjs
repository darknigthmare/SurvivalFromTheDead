import { clear, distance, street } from './sim-space.mjs'
import { carryFromDeck, clearCarry } from './team-carry.mjs'
import { who } from './aster-ambulance.mjs'

const announce = (g, text) => g.events.push({ type: 'radio', text })
export const carryingAster = (g, p) =>
  p.carrySlot === -1 &&
  !!p.carryPose &&
  g.sos?.team &&
  g.sos.phase === 'escort' &&
  [g.sos.ally.carriedBy, g.sos.ally.rearSlot].includes(p.slot)

export function escorted(g) {
  const s = g.sos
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
// soin utilisé restent sur le patient unique et sur l'ambulance concernée.
export function boardPatient(g) {
  const porters = escorted(g)
  if (!porters) return
  const s = g.sos,
    a = s.ally,
    q = g.crossing
  q.patient = { id: a.id, litter: s.transfer.litter, porters }
  for (const slot of porters) clearCarry(g.squad[slot])
  clearCarry(a)
  Object.assign(a, { aboard: true, x: q.x, z: q.z, speed: 0, seated: 1 })
  s.time = 0
  announce(g, who(g, a) + ' · Brancard arrimé sur le pont avant')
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

export function ashore(g, dock) {
  const q = g.crossing,
    s = g.sos
  const a = q.patient ? s.ally : g.squad?.[q.wounded?.[0]]
  if (!a) return
  if (q.patient) {
    // Libérer la place du pilote si l'équipe de brancardiers a réservé
    // d'autres postes. Le blessé reprend la place du premier porteur.
    const front = g.squad?.[q.patient.porters[0]]
    const spot =
      front && !front.left
        ? { x: front.x, z: front.z }
        : street(dock.land.x + (g.squad ? 0 : 1.15), dock.land.z, g)
    Object.assign(a, spot, { aboard: false, y: 0, vy: 0, speed: 0, yaw: Math.PI, seated: g.squad ? 1 : 0 })
    if (!g.squad) {
      announce(g, who(g, a) + ' reprend la marche vers Saint-Roch')
      return a
    }
  }
  const porters = q.patient?.porters ?? q.porters
  if (porters?.length) {
    const ok = carryFromDeck(g, a, porters)
    if (!ok && q.patient) {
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
  const q = g.crossing,
    s = g.sos
  if (!q?.patient && s?.ally?.aboard) return false
  if (!q) return true
  const valid = (list) =>
    Array.isArray(list) &&
    list.length <= 2 &&
    new Set(list).size === list.length &&
    list.every((n) => q.manifest.includes(n))
  if (q.porters && (!valid(q.porters) || q.patient)) return false
  if (!q.patient) return true
  const a = s?.ally
  return !!(
    s?.team &&
    s.phase === 'escort' &&
    a?.aboard &&
    a.car == null &&
    !a.carryPose &&
    a.id === q.patient.id &&
    s.transfer?.litter === q.patient.litter &&
    !g.vehicles.some((v) => v.clinic?.evacuee) &&
    valid(q.patient.porters) &&
    q.patient.porters.length > 0
  )
}
