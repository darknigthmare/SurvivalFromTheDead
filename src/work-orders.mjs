import { stations, circuit, workshops, switchable, connected } from './outer-port.mjs'
import { distance, clear } from './sim-space.mjs'
import { consume } from './scavenger-raid.mjs'

// A shared repair order per district. Remote sheds carry the same tooling
// as their home pair, so an expedition may start at any workbench.
export const trades = {
  O: {
    title: 'Électricité',
    fault: 'Contacteur brûlé',
    test: 'Tester la bobine',
    repair: 'Rebobiner le relais',
    product: 'Relais',
    color: 0xe9a553,
  },
  E: {
    title: 'Mécanique',
    fault: 'Roulement grippé',
    test: 'Contrôler le moyeu',
    repair: 'Presser la bague',
    product: 'Roulement',
    color: 0x72b5c3,
  },
  S: {
    title: 'Hydraulique',
    fault: 'Flexible percé',
    test: 'Mettre en pression',
    repair: 'Sertir le flexible',
    product: 'Flexible',
    color: 0x73c792,
  },
}
const nearest = (p, list) =>
  list.reduce((best, q) => (!best || distance(p, q) < distance(p, best) ? q : best), null)
export const stationsByTrade = stations.map((s) => ({
  ...s,
  point: { x: s.x + 2.37, z: s.z - 3.45, name: 'Secours électrique ' + s.mark },
}))
export const benches = workshops.map((shop) => {
  const station = nearest(shop, stationsByTrade),
    mark = station.mark
  const service = shop.w < 7
  const stage = service ? (shop.x < station.x ? 'test' : 'repair') : shop.id % 2 ? 'test' : 'repair'
  const bench = shop.worktops[0],
    job = trades[mark]
  const code = mark + (stage === 'test' ? 1 : 2)
  return { x: bench.x + 1.06, z: bench.z, id: shop.id, mark, stage, code, name: code + ' · ' + job[stage] }
})
export const trained = (g) => switchable(g) && !g.siege && !g.crossing && !!g.mission
export const status = (g, mark) => g.mission?.jobs?.[mark]?.stage ?? 'test'
export function taskPoint(g, s, p = g.player) {
  const state = g.mission?.jobs?.[s.mark]
  if (state?.doing) return benches[state.doing.id]
  const stage = state?.stage ?? 'test'
  if (stage === 'ready') return s.point
  return nearest(
    p,
    benches.filter((b) => b.mark === s.mark && b.stage === stage),
  )
}
export function localTasks(g, p = g.player) {
  if (!trained(g) || !p) return []
  return stationsByTrade
    .map((s) => ({ point: taskPoint(g, s, p), stage: status(g, s.mark), mark: s.mark }))
    .filter((t) => t.point)
    .sort((a, b) => distance(a.point, p) - distance(b.point, p))
}
export function repairStock(g) {
  const jobs = g.mission?.jobs
  if (!jobs) return
  return stationsByTrade.find((s) => jobs[s.mark]?.stage === 'ready')
}
export function restoreMotor(g, v) {
  const source = repairStock(g)
  if (!source || Math.abs(v.v) > 0.2) return false
  if ([v.hp, v.engine, v.tank, ...v.wheels].every((n) => n === 100)) return false
  g.mission.jobs[source.mark] = { stage: 'vehicle', vehicle: v.id }
  v.hp = v.engine = v.tank = v.tires = 100
  v.puncture=v.panes=0
  v.burn=v.leak=v.wreck=v.glassHit=null
  v.wheels.fill(100)
  v.contact = null
  g.events.push({
    type: 'build',
    text: trades[source.mark].product + ' installé · Véhicule remis à neuf',
    x: v.x,
    z: v.z,
  })
  return true
}
function tell(g, text, slot) {
  g.events.push({ type: 'message', text, slot })
}
const handsFree = (p) =>
  p?.hp > 0 &&
  !p.left &&
  !p.disconnected &&
  p.vehicleId == null &&
  !p.down &&
  !p.carryPose &&
  !p.parkour?.busy &&
  !p.assist &&
  !p.treatment
function nearby(g, p, b) {
  return distance(p, b) < 1.49 && clear(p, b, 1.34, 1.12, 0, g)
}
export function updateOrders(g) {
  const jobs = g.mission?.jobs
  if (!jobs) return
  for (const [mark, state] of Object.entries(jobs)) {
    if (!state.doing) continue
    const { slot, id, end } = state.doing
    const p = g.squad ? g.squad[slot] : g.player,
      point = benches[id]
    if (!trained(g) || g.extraction || !handsFree(p) || !point || !nearby(g, p, point)) {
      delete state.doing
      tell(g, 'Travail interrompu · Pièces conservées', slot)
      continue
    }
    if (g.time + 1e-8 < end) continue
    delete state.doing
    const job = trades[mark]
    if (state.stage === 'test') {
      state.stage = 'repair'
      tell(g, job.fault + ' · ' + mark + '2 · ' + job.repair + ' avec 2 pièces')
    } else {
      const bag = (p.raid ?? g.raid).bag
      if (!consume(bag, 'parts', 2)) {
        tell(g, 'Il manque deux pièces au poste ' + mark + '2', slot)
        continue
      }
      state.stage = 'ready'
      tell(g, 'Kit ' + mark + ' prêt · Réparer au volant ou brancher le secours ' + mark)
    }
    g.events.push({ type: 'door', x: p.x, z: p.z })
  }
}
export function orderAction(g, input) {
  const p = g.player
  if (!trained(g) || !handsFree(p) || g.extraction) return false
  const jobs = g.mission.jobs
  for (const s of stationsByTrade) {
    if (!nearby(g, p, s.point)) continue
    const state = jobs?.[s.mark]
    const fixed = state?.stage === 'panel'
    const ready = state?.stage === 'ready' && circuit(g, s.mark)
    const blocked = fixed
      ? 'Secours actif · Ligne permanente au dépôt'
      : state?.stage === 'vehicle'
        ? 'Kit installé sur le véhicule'
        : !circuit(g, s.mark)
          ? 'Activez d’abord le coffret ' + s.mark
          : !ready
            ? 'Secours HS · Rejoignez ' + s.mark + (state?.stage === 'repair' ? '2' : '1')
            : null
    g.prompt = { action: 'use', text: blocked || 'Affecter le kit ' + s.mark + ' au dépôt · Définitif' }
    if (input.use && !blocked) {
      state.stage = 'panel'
      tell(
        g,
        'Ligne ' + s.mark + ' maintenue · ' + (connected(g) ? 'Dépôt alimenté' : 'Reliez un autre poste'),
      )
      g.events.push({ type: 'door', x: p.x, z: p.z })
    }
    return true
  }
  const b = benches.find((v) => nearby(g, p, v))
  if (!b) return false
  const { mark, code, stage } = b
  const state = jobs?.[mark] ?? { stage: 'test' },
    def = trades[mark]
  const busy = state.doing
  const missing = state.stage === 'repair' && (g.raid.bag.items.parts ?? 0) < 2
  const msg = busy
    ? busy.slot === (p.slot ?? 0)
      ? 'Restez ici · ' + Math.max(0.1, busy.end - g.time).toFixed(1) + ' s'
      : 'Poste occupé · J' + (busy.slot + 1)
    : state.stage === 'ready'
      ? 'Kit disponible · Tableau ' + mark + ' ou véhicule'
      : state.stage === 'panel'
        ? 'Ligne de secours restaurée'
        : state.stage === 'vehicle'
          ? 'Véhicule réparé'
          : state.stage !== stage
            ? stage === 'test'
              ? def.fault + ' · Rejoignez ' + mark + '2'
              : 'Diagnostic requis au poste ' + mark + '1'
            : missing
              ? 'Cherchez 2 pièces dans la caisse'
              : stage === 'test'
                ? def.test + ' · 2 s'
                : def.repair + ' · 2 pièces · 3 s'
  g.prompt = { action: 'use', text: code + ' · ' + msg }
  if (input.use && !busy && stage === state.stage && !missing) {
    g.mission.jobs ??= {}
    g.mission.jobs[mark] = state
    state.doing = { slot: p.slot ?? 0, id: b.id, end: g.time + (stage === 'test' ? 2 : 3) }
    g.noise = { x: b.x, z: b.z, source: 'atelier', until: g.time + 5, radius: 0.9 }
    g.events.push({ type: 'door', x: b.x, z: b.z })
  }
  return true
}

// One physical case, one wallet, the same six legal inventory types and
// prices as the rest of the game. Both benches can supply a single repair.
export function tradeStock(room) {
  const b = benches[room.id],
    job = trades[b.mark],
    primary = b.stage === 'test'
  const kind = primary ? (b.mark === 'O' ? 'medical' : b.mark === 'E' ? 'ammo' : 'supply') : 'treasure'
  const items = primary
    ? {
        parts: 2,
        ...(b.mark === 'O' ? { medkit: 1 } : b.mark === 'E' ? { ammo: 28 } : { food: 1, water: 1 }),
      }
    : { parts: 4 }
  return { kind, items, trade: { name: job.title + ' · ' + b.code } }
}
