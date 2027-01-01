import { activeCases } from './aster-record.mjs'
import { rescuePoint } from './channels.mjs'
import { behind, unload, who, rideWithPatient } from './aster-ambulance.mjs'
export { who, transferToCar } from './aster-ambulance.mjs'
import { clear, distance } from './sim-space.mjs'
import { spawnPack } from './sim-actors.mjs'

// Les bracelets -1 et -2 ne créent ni place réseau ni compte.
export const wardCases = (g) => (g.phase === 'ground' && g.sos?.team ? activeCases(g) : [])
export const wardPatient = (g, slot = -1) => wardCases(g).find((s) => s.ally.slot === slot)?.ally ?? null
export function approachPatient(g, p, use = false) {
  if (p.vehicleId != null || p.carryPose || p.parkour?.busy) return
  const queue = wardCases(g).sort((a, b) => distance(p, a.ally) - distance(p, b.ally))
  for (const s of queue) {
    const picked = approachOne(g, p, use, s)
    if (picked) return picked
  }
}
function approachOne(g, p, use, s) {
  const a = s.ally
  if (a.aboard) return
  const name = who(g, a)
  if (a.car != null) {
    const v = g.vehicles.find((v) => v.id === a.car)
    if (!v || !behind(v, p, g)) return
    if (!use) return 'Décharger ' + name + ' · Interagir pour monter'
    unload(g, a, v, { x: p.x, z: p.z })
    g.events.push({ type: 'door', text: name + ' déchargé · Portez-le aux urgences' })
  } else if (a.carryPose === 'stretcher' || distance(p, a) >= 2.5 || !clear(p, a, p.y + 1.2, 0.6, 0, g))
    return
  if (!use)
    return a.carryPose ? 'Aider J' + (a.carriedBy + 1) + ' · Brancard' : 'Porter ' + name + ' · Aster 07'
  if (s.phase !== 'escort') {
    s.phase = 'escort'
    g.events.push({ type: 'radio', text: 'Saint-Roch · Couvrez les porteurs jusqu’au hall' })
  }
  a.seated = 0
  return a
}
export function stepPatient(g, dt, release) {
  for (const s of wardCases(g)) stepCase(g, dt, release, s)
}
function stepCase(g, dt, release, s) {
  const a = s.ally
  if (a.aboard) return
  if (rideWithPatient(g, a)) return
  if (!a.carryPose) a.seated = 1
  const end = rescuePoint(g, s)
  if (s.phase !== 'escort' || distance(a, end) > 5 || !clear(a, end, 1, 1, 0, g)) {
    s.time = 0
    return
  }
  const attendant = [g.squad[a.carriedBy], ...g.squad].find(
    (q) =>
      q &&
      !q.left &&
      q.hp &&
      !q.disconnected &&
      q.vehicleId == null &&
      distance(q, end) < 5 &&
      clear(q, end, 1, 1, 0, g),
  )
  if (!attendant) {
    s.time = 0
    return
  }
  if (!s.called) {
    s.called = true
    g.noise = { x: end.x, z: end.z, until: g.time + 6 }
    spawnPack(g, 5, end, 14)
    g.events.push({ type: 'radio', text: 'Admission · Tenez le hall pendant 5 secondes' })
  }
  s.time += dt
  if (s.time < 5 - 1e-8) return
  if (a.carryPose) release(g, a, true)
  s.phase = 'saved'
  s.by = attendant.slot
  if (s.ridden) g.medevac = true
  ++g.rescues
  attendant.loot += 95
  ++attendant.medkits
  g.events.push({ type: 'heal', text: who(g, a) + ' admis · J' + (s.by + 1) + ' reçoit 95 CR et 1 soin' })
}
