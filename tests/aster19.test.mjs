import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { createTeam, snapshot, teamStep } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { applyFrame } from '../src/online.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { berths, pilot } from '../src/crossing.mjs'
import { doorway } from '../src/flight-layout.mjs'
import { hospitalTransfer, rescueGoal } from '../src/channels.mjs'
import { casesOf, wardBoard } from '../src/aster-record.mjs'
import { profile, record } from '../src/profile.mjs'

const use = { use: true },
  carry = { carry: true }
function tick(g, cmd = [], n = 1) {
  while (n-- && !g.outcome) teamStep(g, cmd)
}
function board() {
  const g = createTeam(['rifle', 'smg'], 113, 'aid')
  provision(g, newBase(), [])
  g.actors = []
  const p = g.squad[0]
  const [a, b] = g.flight.passengers
  const original = [a, b].map((x) => ({ ...x.bracelet }))
  for (const seat of [b, a]) {
    Object.assign(p, { x: 0, z: seat.z })
    tick(g, [use])
    tick(g, [], 93)
  }
  tick(g, [], 432)
  assert.equal(g.flight.saved, 2)
  Object.assign(p, { x: -1.6 * g.flight.side, z: doorway(g.flight, 1).z })
  tick(g, [{ jump: true }])
  tick(g, [], 368)
  assert.equal(g.phase, 'ground')
  g.actors = []
  g.horde = 0
  g.nextPack = 1e5
  g.events = []
  assert.deepEqual(
    casesOf(g)
      .map((s) => s.transfer)
      .sort((a, b) => a.id - b.id),
    original,
  )
  return g
}

test('Aster 07 · double admission après permutation des deux porteurs, ambulances, vedette et relève', () => {
  let g = board()
  const original = casesOf(g).map((s) => ({ ...s.transfer }))
  const [v, w] = g.vehicles.filter((v) => v.clinic)
  Object.assign(v, { x: 6.5, z: -71.5, yaw: Math.PI / 2 })
  Object.assign(w, { x: -5.1, z: 4.4, yaw: 0 })
  const [a, b] = casesOf(g).map((s) => s.ally)
  Object.assign(a, { x: -5.1, z: 7.9 })
  Object.assign(b, { x: 10, z: -71.5 })
  const [x, y] = g.squad
  Object.assign(x, { x: b.x, z: b.z, yaw: 0 })
  Object.assign(y, { x: a.x, z: a.z, yaw: 0 })
  tick(g, [carry, carry])
  assert.deepEqual(
    g.squad.map((p) => p.carrySlot),
    [-2, -1],
  )
  tick(g, [carry, carry])
  assert.equal(v.clinic.evacuee, original[1].litter)
  assert.equal(w.clinic.evacuee, original[0].litter)
  assert.deepEqual([v.clinic.kits, w.clinic.kits], [2, 2])
  // Changement de brancardiers puis d'ordre sur le pont.
  Object.assign(y, { x: b.x + 3.5, z: b.z })
  Object.assign(x, { x: -5.1, z: 7.9 })
  tick(g, [carry, carry])
  assert.deepEqual(
    g.squad.map((p) => p.carrySlot),
    [-1, -2],
  )
  for (const p of g.squad) Object.assign(p, { x: pilot.x + p.slot * 0.64, z: pilot.z, yaw: 0 })
  tick(g, [{}, use])
  tick(g, [use])
  const q = g.crossing
  assert.ok(q)
  assert.equal(q.stations[0], 1)
  assert.deepEqual(
    [q.patient.id, q.secondPatient.id],
    original.map((c) => c.id),
  )
  ;[q.patient, q.secondPatient] = [q.secondPatient, q.patient]
  const view = {}
  applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, 0))))
  const secondModel = view.sos.second.ally
  const packet = encode({ id: 'aster19', g })
  const invalidCard = JSON.parse(packet)
  invalidCard.game.sos.second.transfer.bag = invalidCard.game.sos.transfer.bag
  assert.throws(() => decode(JSON.stringify(invalidCard)), /invalide/)
  const broken = JSON.parse(packet)
  broken.game.crossing.secondPatient.porters = broken.game.crossing.patient.porters
  assert.throws(() => decode(JSON.stringify(broken)), /invalide/)
  g = decode(packet).g
  Object.assign(g.crossing, {
    x: berths[1].x,
    z: berths[1].z,
    yaw: Math.PI,
    speed: 0,
    turn: 0,
    stage: 'in',
    engine: 'fixed',
  })
  tick(g, [{}, use])
  assert.equal(g.crossing, null)
  assert.deepEqual(
    g.squad.map((p) => p.carrySlot),
    [-1, -2],
  )
  applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, 0))))
  assert.equal(view.sos.second.ally, secondModel)
  for (const p of g.squad) Object.assign(p, { x: -54 + p.slot, z: 91 })
  tick(g)
  g.actors = []
  tick(g, [], 310)
  assert.deepEqual(
    casesOf(g).map((s) => s.phase),
    ['saved', 'saved'],
  )
  assert.deepEqual(
    casesOf(g).map((s) => s.by),
    [0, 1],
  )
  assert.equal(g.rescues, 2)
  assert.equal(rescueGoal(g), '')
  const p = profile()
  g.outcome = 'extracted'
  record(p, g)
  record(p, g)
  assert.equal(p.admissions, 2)
  assert.equal(p.abandoned, 0)
  assert.deepEqual(profile(JSON.parse(JSON.stringify(p))).ward, original)
  for (const c of original) assert.ok(wardBoard(p).includes(c.injury) && wardBoard(p).includes(c.bag))
})

test('Aster · solo, le second blessé reste jouable à pied après le départ du premier', () => {
  const g = createGame({ seed: 63, hooks: fieldHooks() })
  deploy(g)
  land(g)
  Object.assign(g.flightReport, { transfer: { id: 164, litter: 2 }, secondTransfer: { id: 166, litter: 4 } })
  hospitalTransfer(g)
  g.actors = []
  g.nextPack = 1e5
  const [s, t] = casesOf(g)
  s.phase = 'saved'
  Object.assign(g.player, pilot)
  Object.assign(t.ally, { x: pilot.x, z: pilot.z + 0.62 })
  assert.match(rescueGoal(g), /Samir/)
  Object.assign(g.player, { x: -5.1, z: 7.9 })
  Object.assign(t.ally, { x: -5.1, z: 8.6 })
  step(g, use, 1 / 60)
  g.actors = []
  assert.equal(t.phase, 'escort')
  step(g, carry, 1 / 60)
  assert.ok(t.ally.car != null)
  step(g, carry, 1 / 60)
  assert.equal(t.ally.car, null)
  const p = profile()
  g.outcome = 'defeat'
  record(p, g)
  assert.deepEqual([p.admissions, p.abandoned], [1, 1])
  assert.deepEqual(p.ward, [s.transfer])
  assert.equal(wardBoard({ ward: [{ ...s.transfer, name: '<img>' }, s.transfer] }).includes('<img>'), false)
})
