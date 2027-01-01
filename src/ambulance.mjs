import { bandage } from './medical.mjs'
import { clear, distance } from './sim-space.mjs'
import { overlaps, local } from './vehicle-impact.mjs'

// Une civière par véhicule. Le numéro de place et l'horloge de soin sont
// dans l'état partagé, y compris si l'hôte migre en cours de réanimation.
export function clinicReady(v) {
  return v.hp > 0 && v.clinic?.kits > 0 && v.clinic.patient == null && !v.clinic.evacuee
}
export function loadingBay(g, p) {
  return g.vehicles.find(
    (v) =>
      clinicReady(v) &&
      Math.abs(v.v) <= 0.2 &&
      v.seats.slice(1).includes(null) &&
      overlaps(v, p, 1.65) &&
      local(v, p).z >= -0.75 &&
      distance(p, v) < v.length / 2 + 1.7 &&
      clear(p, v, 0.92, 0.92, 0, g),
  )
}
export function beginCare(g, v, p) {
  --v.clinic.kits
  v.clinic.patient = p.slot
  v.clinic.progress = 0
  v.request = null
  p.role = 'patient'
  p.down ||= 25
  g.events.push({ type: 'door', text: 'J' + (p.slot + 1) + ' stabilisé · Réanimation en cours' })
}
export function stopCare(v) {
  v.clinic.patient = null
  v.clinic.progress = 0
}
export function advanceCare(g, v, dt) {
  const c = v.clinic
  const p = g.squad[c.patient]
  if (!v.hp || p.left || p.role !== 'patient' || p.vehicleId !== v.id) return
  // Le moniteur fonctionne sur batterie, même sans pilote. Un accompagnant
  // disponible dans la cellule peut assister la ventilation.
  const assisted = v.seats.some(
    (s, seat) => seat > 0 && s != null && g.squad[s].hp && !g.squad[s].left && !g.squad[s].disconnected,
  )
  c.progress += dt / (assisted ? 4 : 6)
  if (c.progress < 1 - 1e-8) return
  stopCare(v)
  bandage(p)
  Object.assign(p, { role: 'passenger', hp: 80, down: 0, infection: 0 })
  ++g.rescues
  g.medevac = true
  g.events.push({ type: 'heal', text: 'Ambulance · J' + (p.slot + 1) + ' réanimé' })
}
