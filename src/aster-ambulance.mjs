import { caseFor } from './aster-record.mjs'
import { clinicReady, loadingBay } from './ambulance.mjs'
import { overlaps, local, point } from './vehicle-impact.mjs'
import { clear, distance, street, walkingSpace } from './sim-space.mjs'

export const who = (g, a) => caseFor(g, a)?.transfer?.name ?? 'J' + (a.slot + 1)
export function transferToCar(g, v, a) {
  const s = caseFor(g, a)
  if (!s?.transfer || s.phase === 'saved' || !clinicReady(v) || a.car != null || a.aboard) return false
  v.clinic.evacuee = s.transfer.litter
  --v.clinic.kits
  a.car = v.id
  s.phase = 'escort'
  s.ridden = true
  g.events.push({ type: 'door', text: who(g, a) + ' à bord · Décharger à l’arrêt derrière l’ambulance' })
  return true
}
export function behind(v, p, g) {
  return (
    Math.abs(v.v) <= 0.2 &&
    overlaps(v, p, 1.65) &&
    local(v, p).z >= -0.75 &&
    distance(p, v) < v.length / 2 + 1.7 &&
    clear(p, v, 0.92, 0.92, 0, g)
  )
}
export function unload(g, a, v, destination) {
  if (v?.clinic) delete v.clinic.evacuee
  Object.assign(a, destination, { car: null, seated: g.sos.team ? 1 : 0, y: 0, vy: 0 })
}

export function rideWithPatient(g, a) {
  const s = caseFor(g, a)
  if (a.car != null) {
    const v = g.vehicles.find((v) => v.id === a.car)
    if (!v?.hp) {
      const dropped = v ? point(v, 0, v.length / 2 + 0.78) : a
      unload(g, a, v, street(dropped.x, dropped.z, walkingSpace(g)))
      g.events.push({ type: 'radio', text: 'Cellule perdue · Reprenez ' + who(g, a) + ' au sol' })
    } else {
      a.x = v.x
      a.z = v.z
    }
    s.time = 0
    return true
  }
  return false
}

// En solo, le rescapé d'Aster se déplace à pied entre les transports.
// L'interaction normale reste disponible pour monter dans le véhicule.
export function soloClinic(g, input, s = g.sos) {
  const p = g.player,
    a = s.ally
  if (
    !g.vehicles?.length ||
    s.phase !== 'escort' ||
    !s.transfer ||
    !a.hp ||
    a.aboard ||
    p.haul ||
    p.treatment ||
    input.use
  )
    return false
  const loaded = a.car != null
  const v = loaded ? g.vehicles.find((v) => v.id === a.car) : loadingBay(g, p)
  if (!v || !behind(v, p, g)) return false
  if (!loaded && (distance(a, p) > 2.45 || !clear(p, a, 1, 1, 0, g))) return false
  if (!input.carry) {
    g.prompt = {
      action: 'carry',
      text: (loaded ? 'Décharger ' : 'Charger ') + s.transfer.name + ' · Ambulance',
    }
  } else if (loaded) {
    unload(g, a, v, street(p.x, p.z, walkingSpace(g)))
    g.events.push({ type: 'door', text: s.transfer.name + ' vous suit à pied' })
  } else transferToCar(g, v, a)
  return true
}
