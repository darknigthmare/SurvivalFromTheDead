import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step, movement } from '../src/simulation.mjs'
import { createTeam, teamStep } from '../src/team.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import {
  benches,
  stationsByTrade,
  status,
  localTasks,
  tradeStock,
  taskPoint,
  restoreMotor,
} from '../src/work-orders.mjs'
import { workshops, circuit, depotLines } from '../src/outer-port.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { add } from '../src/scavenger-inventory.mjs'
import { decode, encode } from '../scripts/relay.mjs'
import { provision, newBase } from '../src/outpost.mjs'

const reset = (g) =>
  Object.assign(g, { actors: [], nextPack: 1e6, postsSeen: 7, horde: 0, crates: [], events: [] })
function solo() {
  const g = createGame({ hooks: fieldHooks(), seed: 82 })
  deploy(g)
  land(g)
  return reset(g)
}
const tick = (g, n, input = {}) => {
  for (let i = 0; i < n; i++) step(g, i ? {} : input, 1 / 60)
}
const here = (p, q) => Object.assign(p, { x: q.x, z: q.z, yaw: 0 })
const use = (g, n = 1) => tick(g, n, { use: true })
const bench = (code) => benches.find((b) => b.code === code && workshops[b.id].w < 7)
function walk(g, x, z) {
  const p = g.player
  for (let i = 0; i < 530; i++) {
    if (distance(p, { x, z }) < 0.1) return
    p.yaw = Math.atan2(p.x - x, p.z - z)
    movement(g, { forward: 1 }, 1 / 60)
    g.time += 1 / 60
  }
  assert.fail('Trajet bloqué en ' + [p.x, p.z] + ' vers ' + [x, z])
}
test('Ateliers · les 26 postes sont accessibles et approvisionnés, aucun en Royale', () => {
  const g = solo()
  assert.equal(benches.length, 26)
  for (const b of benches) {
    assert.ok(clear(b, b, 0, 0, 0.34, g), b.code + ' ' + b.id)
    const stock = tradeStock(workshops[b.id])
    assert.ok(stock.items.parts >= 2 && stock.trade.name.endsWith(b.code))
  }
  for (const s of stationsByTrade) {
    assert.ok(clear(s.point, s.point, 0, 0, 0.34, g))
    assert.ok(bench(s.mark + '1') && bench(s.mark + '2'))
  }
  g.mode = 'royale'
  assert.deepEqual(localTasks(g), [])
})
test('Madrague · parcours O1 → caisse → O2 → secours définitif sans doubler une ligne', (t) => {
  const g = solo(),
    p = g.player,
    a = bench('O1'),
    b = bench('O2'),
    s = stationsByTrade[0]
  here(p, a)
  const start = g.time
  use(g, 122)
  assert.equal(status(g, 'O'), 'repair')
  assert.equal(taskPoint(g, s).code, 'O2')
  const c = g.crates.find((c) => c.trade?.name.endsWith('O1') && distance(a, c) < 5)
  assert.ok(c)
  walk(g, c.x - 0.7, c.z)
  tick(g, 1, { salvage: { id: c.id, rev: 0, cash: false, counts: [0, 0, 0, 0, 0, 2] } })
  assert.equal(g.raid.bag.items.parts, 2)
  assert.equal(c.bag.items.medkit, 1)
  walk(g, workshops[a.id].x, a.z)
  walk(g, workshops[a.id].x, 31)
  walk(g, workshops[b.id].x, 31)
  walk(g, workshops[b.id].x, b.z)
  walk(g, b.x, b.z)
  use(g, 182)
  assert.equal(status(g, 'O'), 'ready')
  assert.equal(g.raid.bag.items.parts, undefined)
  t.diagnostic(
    'O1 → caisse → O2, interventions incluses, marche à 60 Hz en ' + (g.time - start).toFixed(2) + ' s',
  )
  here(p, s.point)
  use(g)
  assert.equal(status(g, 'O'), 'ready')
  here(p, s)
  use(g, 32)
  use(g)
  assert.equal(circuit(g, 'O'), 'lights')
  assert.equal(depotLines(g), 0)
  here(p, s.point)
  use(g)
  assert.equal(status(g, 'O'), 'panel')
  assert.equal(depotLines(g), 1)
  here(p, s)
  tick(g, 30)
  use(g, 32)
  use(g)
  assert.equal(circuit(g, 'O'), 'depot')
  assert.equal(depotLines(g), 1)
  assert.equal(restoreMotor(g, g.vehicles[0]), false)
})
test('Radoub · interruption sans perte, installation moteur à l’arrêt et carburant conservé', () => {
  const g = solo(),
    p = g.player,
    a = bench('E1'),
    b = bench('E2')
  here(p, b)
  use(g)
  assert.equal(status(g, 'E'), 'test')
  here(p, a)
  use(g, 123)
  here(p, b)
  use(g)
  assert.equal(g.mission.jobs.E.doing, undefined)
  add(g.raid.bag, 'parts', 2)
  use(g, 30)
  here(p, a)
  tick(g, 181)
  assert.equal(g.raid.bag.items.parts, 2)
  assert.equal(status(g, 'E'), 'repair')
  here(p, b)
  use(g, 183)
  assert.equal(status(g, 'E'), 'ready')
  const v = g.vehicles.find((v) => v.kind === 'car')
  here(p, { x: v.x + Math.cos(v.yaw) * (v.radius + 0.6), z: v.z - Math.sin(v.yaw) * (v.radius + 0.6) })
  use(g)
  assert.equal(g.vehicle, v)
  assert.equal(restoreMotor(g, v), false)
  Object.assign(v, { hp: 23, engine: 0, tank: 54, v: 3 })
  v.wheels[1] = 0
  assert.equal(restoreMotor(g, v), false)
  const fuel = v.fuel
  v.v = 0
  tick(g, 1, { reload: true })
  assert.equal(v.hp, 100)
  assert.equal(v.engine, 100)
  assert.equal(v.tank, 100)
  assert.equal(v.wheels[1], 100)
  assert.equal(v.fuel, fuel)
  assert.equal(status(g, 'E'), 'vehicle')
  v.hp = 10
  assert.equal(restoreMotor(g, v), false)
})
test('Arnavaux · diagnostic partagé, assemblage après reprise et débit d’un seul sac', () => {
  const g = createTeam(['rifle', 'rifle'], 71)
  provision(g, newBase(), ['gate', 'gate'])
  g.squad[0].z = -5
  teamStep(g, [{ jump: true }])
  for (let i = 0; i < 365; i++) teamStep(g)
  reset(g)
  here(g.squad[0], bench('S1'))
  teamStep(g, [{ use: true }])
  for (let i = 0; i < 122; i++) teamStep(g)
  assert.equal(status(g, 'S'), 'repair')
  for (const [i, p] of g.squad.entries()) {
    here(p, bench('S2'))
    p.z += i * 0.85
    add(p.raid.bag, 'parts', 2)
  }
  const parts = (team) => team.squad.reduce((n, p) => n + (p.raid.bag.items.parts ?? 0), 0)
  const stock = parts(g)
  teamStep(g, [{ use: true }, { use: true }])
  const restored = decode(encode({ id: 'job', g })).g
  for (let i = 0; i < 182; i++) teamStep(restored)
  assert.equal(status(restored, 'S'), 'ready')
  assert.equal(parts(restored), stock - 2)
})
