import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step, deploy, land } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { point, overlaps, traceVehicle } from '../src/vehicle-impact.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { provision, newBase } from '../src/outpost.mjs'

const dt = 1 / 60
const tick = (g, n, inputs) => {
  for (let i = 0; i < n; ++i) teamStep(g, inputs)
}
const find = (g) => g.vehicles.find((v) => v.clinic)
function sortie(n = 2) {
  const g = createTeam(Array(n).fill('rifle'), 75)
  g.player.z = -5
  teamStep(g, [{ jump: true }])
  while (g.phase === 'drop') teamStep(g)
  g.actors = []
  g.horde = 0
  g.nextPack = 9999
  provision(g, newBase(), [])
  const v = find(g)
  for (const p of g.squad) Object.assign(p, point(v, 1.87, 0.41 + p.slot * 0.77))
  return g
}
function carry(g, n = 1) {
  const [p, q] = g.squad
  Object.assign(q, { hp: 0, down: 4, infection: 91 })
  q.trauma.bleed = 9
  teamStep(g, [{ carry: true }])
  assert.equal(q.carriedBy, p.slot)
  if (n === 2) {
    p.yaw = 0
    teamStep(g, [{}, {}, { carry: true }])
    assert.equal(q.rearSlot, 2)
  }
  assert.match(p.prompt.text, /Charger/)
  teamStep(g, [{ carry: true }, {}, { carry: true }])
  assert.equal(q.role, 'patient')
  assert(g.squad.every((a) => !a.carryPose))
}
test('fourgons dégagés, blindage du toit et H soigne en roulant sans consommer le sac', () => {
  const g = createGame({ hooks: fieldHooks(), seed: 33 })
  deploy(g)
  land(g)
  g.actors = []
  g.horde = 0
  const p = g.player
  for (const v of g.vehicles.filter((v) => v.clinic)) {
    assert(clear(point(v, 0, -1.85), point(v, 0, 1.85), 0, 0, v.radius, g))
    assert.equal(traceVehicle(g, point(v, -3, 1.6), point(v, 3, 1.6), 2.45, 2.45)?.vehicle, v)
  }
  const v = find(g)
  Object.assign(p, point(v, 1.84, 0))
  step(g, { use: true }, dt)
  assert.equal(g.vehicle, v)
  const personal = p.medkits
  for (let i = 0; i < 50; i++) step(g, { forward: 1 }, dt)
  assert(v.v > 3)
  Object.assign(p, { hp: 29, infection: 52 })
  p.trauma.fracture = 4
  step(g, { heal: true }, dt)
  assert.equal(p.hp, 100)
  assert.equal(p.trauma.fracture + p.infection, 0)
  assert.equal(v.clinic.kits, 2)
  assert.equal(p.medkits, personal)
  step(g, { heal: true }, dt)
  assert.equal(v.clinic.kits, 2)
  v.clinic.kits = 0
  p.hp = 42
  step(g, { heal: true }, dt)
  assert.equal(p.medkits, personal - 1)
})
test('chargement épaule, soin en mouvement, relais à mi-parcours et sortie du passager', () => {
  let g = sortie()
  carry(g)
  const [a, b] = g.squad
  const v = find(g)
  const down = b.down
  teamStep(g, [{ use: true }])
  assert.equal(a.role, 'driver')
  tick(g, 65, [{ forward: 1 }])
  assert(distance(a, b) < 0.1)
  assert(v.v > 4)
  tick(g, 64, [{ aim: true }])
  assert.equal(b.down, down)
  const frame = snapshot(g, 1)
  assert.equal(frame.player.role, 'patient')
  assert.equal(frame.vehicles.find((v) => v.clinic).clinic.patient, 1)
  g = decode(encode({ id: 'ambulance', g })).g
  const van = find(g)
  const q = g.squad[1]
  assert.equal(van.clinic.progress, v.clinic.progress)
  tick(g, 228)
  assert.equal(q.hp, 0)
  teamStep(g)
  assert.equal(q.hp, 80)
  assert.equal(q.down + q.trauma.bleed + q.infection, 0)
  assert.equal(q.role, 'passenger')
  assert.equal(van.clinic.kits, 2)
  assert.equal(g.rescues, 1)
  teamStep(g, [{}, { use: true }])
  assert.equal(q.role, null)
  assert(!overlaps(van, q, q.radius))
})
test('le brancard libère les deux porteurs, un accompagnant accélère le soin', () => {
  const g = sortie(3)
  carry(g, 2)
  teamStep(g, [{ use: true }, {}, { use: true }])
  assert.equal(g.squad[2].role, 'passenger')
  assert.equal(find(g).clinic.kits, 2)
  tick(g, 238)
  assert.equal(g.rescues, 0)
  teamStep(g)
  assert.equal(g.rescues, 1)
  tick(g, 150)
  assert.equal(g.rescues, 1)
})
test('KO du pilote, relève, déconnexion du patient, éjection en cas de destruction', () => {
  const g = sortie(3)
  const [p, q] = g.squad
  const v = find(g)
  teamStep(g, [{ use: true }, { use: true }])
  p.hp = 0
  teamStep(g)
  assert.equal(q.role, 'driver')
  assert.equal(p.role, 'patient')
  assert.equal(v.clinic.patient, 0)
  p.disconnected = true
  tick(g, 10)
  p.disconnected = false
  assert.equal(v.seats[p.seat], 0)
  assert.equal(v.clinic.kits, 2)
  v.hp = 0
  teamStep(g)
  assert.equal(v.clinic.patient, null)
  assert.equal(p.vehicleId, null)
  assert(p.down > 0)
  assert(!overlaps(v, p, p.radius))
  assert(!g.outcome)
})
test('une clinique vide ne charge pas, un départ définitif libère la civière', () => {
  const g = sortie(3)
  carry(g)
  const v = find(g)
  g.squad[1].left = true
  teamStep(g)
  assert.equal(v.clinic.patient, null)
  assert(!v.seats.includes(1))
  v.clinic.kits = 0
  Object.assign(g.squad[2], { hp: 0, down: 8 })
  teamStep(g, [{ carry: true }])
  teamStep(g, [{ carry: true }])
  assert.equal(g.squad[2].vehicleId, null)
  assert(!g.squad[2].carryPose)
})

test('les deux battants s’ouvrent à l’arrêt puis se verrouillent en roulant, sans modifier l’autre véhicule', async () => {
  const { PerspectiveCamera } = await import('three')
  const { instantiateVehicle } = await import('../src/fleet-art.mjs')
  const g = sortie()
  const vans = g.vehicles.filter((v) => v.clinic)
  const models = vans.map((v) => instantiateVehicle(v, false))
  const p = g.player,
    camera = new PerspectiveCamera()
  Object.assign(p, point(vans[0], 0, 3.8), { carrySlot: 1 })
  function pose() {
    return models.map((m) => {
      m.userData.update(g, { motion: false, flashes: false }, camera)
      m.updateMatrixWorld(true)
      m.traverse((o) => assert(o.matrixWorld.elements.every(Number.isFinite)))
      return m.children[0].children.slice(-2).map((o) => Math.abs(o.rotation.y))
    })
  }
  const [boarding, closed] = pose()
  assert(boarding.every((a) => a > 1.5))
  assert.deepEqual(closed, [0, 0])
  vans[0].v = 4
  g.time += 1
  assert.deepEqual(pose()[0], [0, 0])
  for (const obj of models) obj.userData.dispose()
})
