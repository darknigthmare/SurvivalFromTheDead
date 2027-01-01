import test from 'node:test'
import assert from 'node:assert/strict'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { createActor } from '../src/models-actors.mjs'
import { applyFrame } from '../src/online.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { doorway } from '../src/flight-layout.mjs'
import { clinicReady } from '../src/ambulance.mjs'
import { rescuePoint } from '../src/channels.mjs'
import { distance, navigator } from '../src/sim-space.mjs'

const tick = (g, n, commands = []) => {
  for (let i = 0; i < n; ++i) teamStep(g, commands)
}
const relay = (g) => decode(encode({ id: 'aster', g })).g
const carry = { carry: true }
function aster(nearAmbulance = true) {
  const g = createTeam(['rifle', 'smg'], 113, 'aid')
  provision(g, newBase(), [])
  g.actors = []
  const [pilot, rear] = g.squad
  const a = g.flight.passengers[0]
  Object.assign(pilot, { x: 0, z: a.z })
  teamStep(g, [{ use: true }])
  tick(g, 590)
  assert.equal(g.flight.saved, 1)
  Object.assign(pilot, { x: -1.6 * g.flight.side, z: doorway(g.flight, 1).z })
  teamStep(g, [{ jump: true }])
  tick(g, 368)
  assert.equal(g.sos.ally.id, a.id)
  assert.equal(g.sos.transfer.litter, a.litter)
  g.actors = []
  g.nextPack = 1e5
  g.events = []
  if (!nearAmbulance) return g
  Object.assign(pilot, { x: -5.1, z: 7.9, yaw: 0 })
  Object.assign(rear, { x: -5.1, z: 10.1, yaw: 0 })
  assert.ok(distance(pilot, g.sos.ally) < 2.5)
  return g
}

test('Aster · même bracelet du lit à la civière puis à bord, relève et admission unique', () => {
  let g = aster()
  teamStep(g, [carry])
  assert.equal(g.sos.ally.carryPose, 'shouldered')
  teamStep(g, [{}, carry])
  assert.equal(g.sos.ally.carryPose, 'stretcher')
  const client = {}
  applyFrame(client, JSON.parse(JSON.stringify(snapshot(g, 0))))
  const model = createActor('passenger', client.sos.ally.id)
  model.userData.animate({ ...client.sos.ally, time: 1 })
  assert.equal(model.getObjectByName('brancard').visible, true)
  assert.equal(client.mates.length, 1)
  const patient = client.sos.ally
  g = relay(g)
  teamStep(g, [carry, carry])
  assert.ok(g.squad.every((p) => p.carrySlot === null))
  const id = g.sos.ally.car
  assert.ok(id != null)
  let v = g.vehicles.find((v) => v.id === id)
  assert.equal(v.clinic.kits, 2)
  assert.equal(v.clinic.evacuee, 1)
  assert.equal(clinicReady(v), false)
  applyFrame(client, JSON.parse(JSON.stringify(snapshot(g, 0))))
  assert.equal(client.sos.ally, patient)
  assert.equal(client.sos.ally.car, id)
  teamStep(g, [{ use: true }])
  assert.equal(g.squad[0].role, 'driver')
  tick(g, 63, [{ forward: -1 }])
  assert.ok(v.z > 5)
  assert.equal(distance(v, g.sos.ally), 0)
  g = relay(g)
  v = g.vehicles.find((v) => v.id === id)
  assert.equal(v.clinic.evacuee, 1)
  v.v = 0
  teamStep(g, [{ use: true }])
  const p = g.squad[0]
  assert.equal(p.vehicleId, null)
  Object.assign(p, { x: v.x - 0.6, z: v.z + 3.5 })
  teamStep(g, [carry])
  assert.equal(g.sos.ally.car, null)
  assert.equal(g.sos.ally.carryPose, 'shouldered')
  assert.equal(clinicReady(v), true)
  const ward = rescuePoint(g)
  assert.equal(ward.name, 'Saint-Roch')
  Object.assign(p, ward)
  tick(g, 75)
  assert.ok(g.sos.time >= 1)
  p.z -= 10
  teamStep(g)
  assert.equal(g.sos.time, 0)
  Object.assign(p, ward)
  g.actors = []
  tick(g, 198)
  g = relay(g)
  const before = g.squad[0].loot
  tick(g, 103)
  assert.equal(g.sos.phase, 'saved')
  assert.equal(g.sos.ally.id, patient.id)
  assert.equal(g.sos.by, 0)
  assert.equal(g.squad[0].carryPose, null)
  assert.equal(g.medevac, true)
  assert.equal(g.rescues, 1)
  g = relay(g)
  tick(g, 305)
  assert.equal(g.squad[0].loot, before + 95)
  assert.equal(g.rescues, 1)
})

test('Aster · perte de porteur et destruction de la cellule laissent le patient récupérable', () => {
  const g = aster()
  teamStep(g, [carry])
  teamStep(g, [{}, carry])
  g.squad[1].disconnected = true
  teamStep(g)
  assert.equal(g.sos.ally.carryPose, null)
  assert.equal(g.squad[0].carryPose, null)
  g.squad[1].disconnected = false
  teamStep(g, [carry])
  teamStep(g, [carry])
  const v = g.vehicles.find((v) => v.id === g.sos.ally.car)
  assert.ok(v)
  v.hp = 0
  teamStep(g)
  assert.equal(g.sos.ally.car, null)
  assert.equal(v.clinic.evacuee, undefined)
  Object.assign(g.squad[0], { x: g.sos.ally.x, z: g.sos.ally.z })
  teamStep(g, [carry])
  assert.equal(g.sos.ally.carriedBy, 0)
})

test('Aster · parcours de repli à pied depuis le contact au port sans téléportation ni combat', (t) => {
  const g = aster(false)
  const p = g.squad[0]
  const move = navigator(g)
  const start = g.time
  for (let i = 0; i < 5400 && g.sos.phase !== 'saved'; ++i) {
    g.actors.length = 0
    const a = g.sos.ally
    const end = rescuePoint(g)
    const next = move(p, end, g.time)
    let input = { yaw: Math.atan2(p.x - next.x, p.z - next.z), forward: 1, sprint: true }
    if (!p.carryPose && distance(a, p) < 2.1) input = carry
    if (p.carryPose && distance(p, end) < 1.9) input = {}
    teamStep(g, [input])
  }
  assert.equal(g.sos.phase, 'saved')
  assert.equal(g.sos.ridden, undefined)
  assert.equal(g.rescues, 1)
  t.diagnostic('Aster à pied, admission incluse · ' + (g.time - start).toFixed(2) + ' s')
})
