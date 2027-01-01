import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { createTeam, snapshot, teamStep } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { applyFrame } from '../src/online.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { berths, pilot } from '../src/crossing.mjs'
import { landingCamera, landingWalker } from '../src/crossing-art.mjs'
import { crewDeck } from '../src/crossing-crew-art.mjs'
import { distance } from '../src/sim-space.mjs'
import { doorway } from '../src/flight-layout.mjs'
import { hospitalTransfer } from '../src/channels.mjs'

const dt = 1 / 60,
  use = { use: true },
  carry = { carry: true }
const transfer = (g) => decode(encode({ id: 'aster18', g })).g
function tick(g, cmd = [], n = 1) {
  while (n-- && !g.outcome) teamStep(g, cmd)
}
function board(n = 2) {
  const g = createTeam(Array(n).fill('rifle'), 113, 'aid')
  provision(g, newBase(), [])
  g.actors = []
  const [pilot] = g.squad
  const a = g.flight.passengers[0]
  Object.assign(pilot, { x: 0, z: a.z })
  tick(g, [use])
  tick(g, [], 590)
  Object.assign(pilot, { x: -1.6 * g.flight.side, z: doorway(g.flight, 1).z })
  tick(g, [{ jump: true }])
  tick(g, [], 368)
  assert.equal(
    g.sos?.ally?.id,
    a.id,
    JSON.stringify([g.phase, g.outcome, g.flight?.saved, g.flightReport?.transfer]),
  )
  g.actors = []
  g.horde = 0
  g.nextPack = 1e5
  g.events = []
  return g
}
function lineUp(g) {
  g.squad.forEach((p, i) => Object.assign(p, { x: pilot.x + i * 0.66, z: pilot.z, yaw: 0 }))
}
function dock(g, destination) {
  Object.assign(g.crossing, {
    x: destination.x,
    z: destination.z,
    yaw: Math.PI,
    speed: 0,
    turn: 0,
    stage: 'in',
    engine: 'fixed',
  })
  if (g.squad) {
    const commands = []
    commands[g.crossing.stations[0]] = use
    tick(g, commands)
  } else step(g, use, dt)
}
function loadAtQuay(g, interrupt = false) {
  const [front, rear] = g.squad
  const v = g.vehicles.find((v) => v.clinic)
  Object.assign(front, { x: -5.1, z: 7.9, yaw: 0 })
  Object.assign(rear, { x: -5.1, z: 10.1, yaw: 0 })
  tick(g, [carry, carry])
  assert.equal(g.sos.ally.carryPose, 'stretcher')
  tick(g, [carry, carry])
  assert.equal(v.clinic.kits, 2)
  assert.equal(v.clinic.evacuee, 1)
  Object.assign(v, { x: 6.5, z: -71.5, yaw: Math.PI / 2 })
  Object.assign(front, { x: 10, z: -71.5, yaw: 0 })
  Object.assign(rear, { x: 10, z: -69.2, yaw: 0 })
  tick(g, [carry, carry])
  assert.equal(g.sos.ally.car, null)
  assert.equal(v.clinic.evacuee, undefined)
  assert.equal(g.sos.ally.carryPose, 'stretcher')
  tick(g, [{ forward: 1 }], 48)
  if (interrupt) {
    const patient = g.sos.ally
    assert.ok(distance(front, pilot) > 3 && distance(front, pilot) < 4)
    rear.disconnected = true
    tick(g)
    assert.ok(!patient.carryPose && !front.carryPose && !rear.carryPose)
    tick(g, [carry])
    assert.equal(patient.carryPose, 'shouldered')
    rear.disconnected = false
    tick(g, [{}, carry])
    assert.equal(patient.carryPose, 'stretcher')
    assert.equal(v.clinic.kits, 2)
    assert.equal(g.sos.ally, patient)
  }
  tick(g, [{ forward: 1 }], 48)
  assert.ok(distance(front, pilot) < 1, JSON.stringify({ x: front.x, z: front.z }))
}

for (const berth of berths)
  test('Aster · ambulance, ponton, relève et brancard conservé au ' + berth.name, () => {
    let g = board()
    const id = g.sos.ally.id
    loadAtQuay(g)
    const before = g.squad.map((p) => p.loot)
    tick(g, [{}, use])
    assert.deepEqual(g.muster, [1])
    g = transfer(g)
    tick(g, [use])
    assert.equal(g.crossing.patient.id, id)
    assert.deepEqual(g.crossing.patient.porters, [0, 1])
    assert.ok(g.sos.ally.aboard)
    assert.ok(g.squad.every((p) => !p.carryPose))
    assert.equal(g.crossing.stations[0], 1)
    tick(g, [{}, { forward: 1 }], 35)
    assert.equal(distance(g.sos.ally, g.crossing), 0)
    const view = {}
    applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, 0))))
    const model = view.sos.ally
    const corrupt = JSON.parse(encode({ id: 'lost', g }))
    corrupt.game.crossing.patient.porters = [1, 1]
    assert.throws(() => decode(JSON.stringify(corrupt)), /invalide/)
    g = transfer(g)
    dock(g, berth)
    assert.equal(g.crossing, null)
    assert.equal(g.sos.ally.id, id)
    assert.ok(!g.sos.ally.aboard)
    assert.equal(g.sos.ally.carryPose, 'stretcher')
    assert.deepEqual(
      g.squad.map((p) => p.carryPose),
      ['front', 'rear'],
    )
    assert.ok(Math.abs(distance(...g.squad) - 2.3) < 1e-6)
    assert.equal(g.vehicles.find((v) => v.clinic).clinic.kits, 2)
    assert.deepEqual(
      g.squad.map((p, i) => p.loot - before[i]),
      [48, 47],
    )
    applyFrame(view, JSON.parse(JSON.stringify(snapshot(g, 0))))
    assert.equal(view.sos.ally, model)
    const camera = new T.PerspectiveCamera()
    if (berth === berths[0]) {
      for (let i = 60; i <= 228; i++) {
        view.time = g.mission.landing.time + i / 60
        for (const actor of [view.player, view.mates[0], view.sos.ally]) {
          const pos = landingWalker(view, actor)
          if (pos.z < -81.15) assert.ok(Math.abs(pos.x) < 1.4, 'Sortie avant la fin de la passerelle')
          if (i === 228) assert.ok(distance(pos, actor) < 0.01)
        }
      }
    }
    for (const t of [0.2, 1.3, 2.1, 3.7]) {
      view.time = g.mission.landing.time + t
      assert.ok(landingCamera(view, camera, { motion: true }))
      const [front, rear, patient] = [view.player, view.mates[0], view.sos.ally].map((p) =>
        landingWalker(view, p),
      )
      assert.deepEqual([front.carry, rear.carry, patient.carry], ['front', 'rear', 'stretcher'])
      for (const p of [front, rear]) assert.ok(Math.abs(distance(p, patient) - 1.15) < 1e-5)
    }
    g.squad[1].disconnected = true
    tick(g)
    assert.ok(!g.sos.ally.carryPose)
    assert.ok(!g.squad[0].carryPose)
    g.squad[1].disconnected = false
    tick(g, [carry, carry])
    assert.equal(g.sos.ally.carryPose, 'stretcher')
    assert.equal(g.sos.ally.id, id)
    assert.equal(
      g.squad.reduce((n, p, i) => n + p.loot - before[i], 0),
      95,
    )
  })
test('Aster · interruption à mi-trajet, reprise de prise et pilote distinct des porteurs', () => {
  const g = board(3)
  loadAtQuay(g, true)
  Object.assign(g.squad[2], { x: pilot.x - 1.2, z: pilot.z })
  tick(g, [{}, {}, use])
  tick(g, [use, use])
  assert.deepEqual(g.crossing.manifest, [2, 0, 1])
  dock(g, berths[0])
  assert.equal(g.sos.ally.carryPose, 'stretcher')
  assert.ok(distance(g.squad[2], g.sos.ally) > 0.8)
  assert.equal(g.vehicles.find((v) => v.clinic).clinic.kits, 2)
})
test('Aster · la perte du porteur invalide son ancienne confirmation avant V', () => {
  const g = board()
  loadAtQuay(g)
  tick(g, [use])
  assert.deepEqual(g.muster, [0])
  g.squad[1].disconnected = true
  tick(g)
  assert.equal(g.muster, null)
  assert.ok(!g.sos.ally.carryPose)
  assert.ok(!g.crossing)
  g.squad[1].disconnected = false
  tick(g, [carry, carry])
  tick(g, [{}, use])
  assert.deepEqual(g.muster, [1])
  assert.ok(!g.crossing)
  tick(g, [use])
  assert.ok(g.crossing.patient)
  assert.equal(g.vehicles.find((v) => v.clinic).clinic.kits, 2)
})
test('Aster · rappel sur une seule épaule après perte du second porteur en mer', () => {
  const g = board()
  loadAtQuay(g)
  const id = g.sos.ally.id
  const p = g.squad[0]
  const before = p.loot
  tick(g, [use, use])
  g.squad[1].disconnected = true
  tick(g, [{ jump: true }], 2)
  assert.ok(g.crossing.towing)
  tick(g, [], 361)
  assert.ok(!g.crossing && !g.mission.sailed && !g.sos.ally.aboard)
  assert.ok(!g.sos.ally.carryPose && !p.carryPose)
  assert.ok(distance(p, g.sos.ally) > 0.7 && distance(p, g.sos.ally) < 2)
  tick(g, [carry])
  assert.equal(g.sos.ally.carryPose, 'shouldered')
  assert.equal(p.carryPose, 'shoulder')
  tick(g, [use])
  g.squad[1].disconnected = false
  tick(g, [{}, use])
  assert.deepEqual(g.crossing.patient.porters, [0])
  tick(g, [{ jump: true }], 2)
  tick(g, [], 361)
  assert.equal(g.sos.ally.id, id)
  assert.equal(g.sos.ally.carryPose, 'shouldered')
  assert.equal(p.carryPose, 'shoulder')
  assert.equal(p.loot, before)
  assert.equal(g.vehicles.find((v) => v.clinic).clinic.kits, 2)
})
test('SOS · volontaires K, identité du blessé et annulation pendant le retour', () => {
  let g = board(3)
  lineUp(g)
  tick(g, [use, use, use])
  g.squad[2].hp = 0
  tick(g)
  assert.ok(g.crossing.towing)
  tick(g, [carry, carry])
  assert.deepEqual(g.crossing.porters, [0, 1])
  tick(g, [{}, carry])
  assert.deepEqual(g.crossing.porters, [0])
  tick(g, [{}, carry])
  g = transfer(g)
  tick(g, [], 358)
  assert.equal(g.crossing, null)
  assert.ok(!g.mission.sailed)
  assert.deepEqual(
    g.squad.map((p) => p.carryPose),
    ['front', 'rear', 'stretcher'],
  )
  assert.ok(g.squad[2].down > 0 && !g.squad[2].hp)
})
test('Solo · même patient escorté à pied, en ambulance, en vedette et à la reprise à pied', () => {
  const g = createGame({ seed: 63, hooks: fieldHooks() })
  deploy(g)
  land(g)
  g.flightReport.transfer = { id: 164, litter: 2 }
  hospitalTransfer(g)
  g.actors = []
  g.nextPack = 1e6
  const p = g.player,
    a = g.sos.ally,
    v = g.vehicles.find((v) => v.clinic)
  Object.assign(p, { x: -5.1, z: 7.9 })
  Object.assign(a, { x: -5.1, z: 8.6 })
  step(g, use, dt)
  g.actors = []
  assert.equal(g.sos.phase, 'escort')
  step(g, carry, dt)
  assert.equal(a.car, v.id)
  assert.equal(v.clinic.evacuee, 2)
  Object.assign(v, { x: 6.5, z: -71.5, yaw: Math.PI / 2 })
  Object.assign(p, { x: 10, z: -71.5, yaw: 0 })
  step(g, carry, dt)
  assert.equal(a.car, null)
  assert.equal(v.clinic.evacuee, undefined)
  for (let i = 0; i < 86; i++) step(g, { forward: 1 }, dt)
  step(g, use, dt)
  assert.equal(g.crossing.patient.id, a.id)
  assert.ok(a.aboard)
  dock(g, berths[1])
  assert.equal(g.crossing, null)
  assert.ok(!a.aboard && distance(p, a) < 2)
  assert.equal(g.sos.ally, a)
  assert.equal(g.sos.phase, 'escort')
  assert.equal(v.clinic.kits, 2)
  assert.equal(p.loot, 95)
})
test('Vedette · la civière et son occupant suivent la proue et disparaissent à quai', () => {
  const boat = new T.Group(),
    marks = new T.Group()
  const draw = crewDeck(boat, marks, { flare: null })
  draw({ patient: { id: 42 }, speed: 0, turn: 0 }, 1)
  const cot = boat.getObjectByName('brancard')
  assert.ok(cot.visible)
  const actor = boat.children[0]
  assert.ok(actor.visible && actor.position.z > 2)
  draw(null, 2)
  assert.ok(!actor.visible)
})
