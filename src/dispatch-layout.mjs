import { circuit } from './outer-port.mjs'
import { distance } from './sim-space.mjs'
import { stationsByTrade, taskPoint, status } from './work-orders.mjs'
export const callBox = { x: 106, z: 69, name: '13 · Radio du convoi' }
export const cabinet = { x: 110, z: 94, name: 'B · Treuil de secours' }
export const battery = { x: 119, z: 17, name: 'D · Aiguillage Est' }
export const pump = { x: 118, z: 28, name: 'P · Pompe de voirie' }
export const busStop = { x: 110.4, z: 76, name: 'Porte du camion' }
export const routes13 = [
  { kind: 'column', code: 'N', x: 109, z: -2, name: 'Convoi · Bassin Nord', capacity: 4 },
  { kind: 'column', code: 'S', x: 109, z: 115, name: 'Convoi · Arnavaux', capacity: 4 },
]
export const site13 = (g) => g?.transport?.dispatch
export const active13 = (g) =>
  g?.phase === 'ground' &&
  !g.crossing &&
  !g.duel &&
  !g.assault &&
  !g.war &&
  !g.siege &&
  !g.sos &&
  ['classic', 'zero', 'hardcore', 'coop', 'horde'].includes(g.mode) &&
  (!g.operation || g.operation === 'port') &&
  !!g.transport
export const powered13 = (g) => !!site13(g)?.powered
export const finish13 = (s) => routes13.find((p) => p.code === s?.route)
export const living = (p) => p.hp > 0 && !p.lost && !p.boarded
export const blocked13 = (s) => s && s.stage !== 'lost' && s.stage !== 'saved'
export function gridGoal(g) {
  const job = stationsByTrade[1]
  if (!circuit(g, 'E')) return job
  if (['ready', 'panel'].includes(status(g, 'E'))) return battery
  return taskPoint(g, job)
}
export function lineGoal(g) {
  const s = site13(g)
  if (!active13(g)) return
  if (!s) return callBox
  if (s.stage === 'lost' || s.stage === 'saved') return
  if (s.stage === 'run' || s.stage === 'hold') return finish13(s)
  if (s.task) return s.task.kind === 'winch' ? cabinet : s.people[s.task.index]
  const p = s.people.find((p) => living(p) && !p.agreed)
  if (p) return p
  if (s.route) return busStop
  if (status(g, 'E') === 'vehicle') return cabinet
  return gridGoal(g)
}
export function bulletin(g) {
  const s = site13(g)
  if (!active13(g) || !s || g.extraction) return
  if (s.stage === 'lost')
    return s.end + 6 > g.phaseTime ? 'SEC-13 · Liaison perdue · Sortie H disponible' : null
  const target = lineGoal(g)
  if (!target) return
  const metres = ' · ' + Math.ceil(distance(g.player, target)) + ' m'
  if (s.task) return 'SEC-13 · ' + s.task.name + ' · ' + Math.ceil(s.task.left) + ' s'
  if (s.stage === 'hold') return target.name + metres + ' · ' + Math.ceil(s.left) + ' s'
  if (s.stage === 'run') return 'Suivez le convoi · ' + s.route + metres
  if (target.name && target.trust != null)
    return (
      target.name +
      metres +
      ' · Stress ' +
      Math.round(target.stress) +
      ' · Confiance ' +
      Math.round(target.trust)
    )
  if (s.route) return 'Escortez les rescapés au camion' + metres
  return 'E · ' + target.name + metres + ' / Brèche au treuil B'
}
export function alternate13(g) {
  const s = site13(g)
  return active13(g) && s?.stage === 'aid' && !s.route
}
export function boardPoint(index) {
  return { x: busStop.x, z: busStop.z + index * 1.25 }
}
export const selfCrew = (g) => g.squad ?? [g.player]
export const awake = (p) => p && !p.left && p.hp > 0 && !p.disconnected
export const drainage = (g) => powered13(g) && g.phase === 'ground'
export function readWitness(v) {
  if (!v || typeof v !== 'object') return null
  const mask = (n) => (Number.isSafeInteger(n) && n >= 0 && n <= 3 ? n : 0)
  const rescued = mask(v.rescued) & ~mask(v.lost)
  const spent = mask(v.spent) & rescued
  return {
    rescued,
    spent,
    prepared: mask(v.prepared) & rescued & ~spent,
    lost: mask(v.lost),
    injured: mask(v.injured),
    route: v.route === 'N' ? 'N' : v.route === 'S' ? 'S' : null,
  }
}
export function recordWitness(profile, g) {
  const s = site13(g)
  if (!s) return
  const mask = (fn) => s.people.reduce((sum, p, i) => sum + (fn(p) ? 1 << i : 0), 0)
  const delivered = s.stage === 'saved' && g.outcome === 'extracted'
  profile.witness = readWitness({
    rescued: delivered ? mask((p) => p.boarded && !p.lost) : 0,
    lost: mask((p) => p.lost || !p.boarded || !delivered),
    injured: mask((p) => p.scars > 0),
    route: s.route,
  })
  if (delivered) profile.escorts13 = (profile.escorts13 ?? 0) + s.people.filter((p) => p.boarded && !p.lost).length
}
