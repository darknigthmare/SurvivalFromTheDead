import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createTeam, dispatchFerry, teamStep, snapshot } from '../src/team.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { wound } from '../src/sim-damage.mjs'
import { treatyStations, pactLabel, underPact } from '../src/team-pact.mjs'
import { boardingAction, finishFerry } from '../src/team-ferry.mjs'
import { rescueBoat } from '../src/rescue-boat.mjs'
import { departureCamera, playDeparture, sailing } from '../src/ferry-departure.mjs'
import { encode, decode } from '../scripts/relay.mjs'

const use = { use: true }
const radio = (g, i, station = i % 2) =>
  Object.assign(g.squad[i], { x: treatyStations[station].x, z: -78.8, y: 0, yaw: 0 })
const tick = (g, n) => {
  for (let i = 0; i < n; i++) teamStep(g)
}
function start() {
  const g = createTeam(['rifle', 'rifle', 'rifle', 'rifle'], 505, 'cargo', true)
  provision(g, newBase(), [])
  dispatchFerry(g)
  g.squad[0].z = g.squad[1].z = -5
  teamStep(g, [{ jump: true }, { jump: true }])
  tick(g, 370)
  g.actors = []
  g.nextPack = 1e5
  g.horde = 0
  radio(g, 0)
  radio(g, 1)
  for (const p of g.squad) p.protection = 0
  return g
}
function agree(g) {
  teamStep(g, [use])
  assert.equal(g.duel.pact.state, 'offer')
  assert.deepEqual(g.duel.pact.signers, [0, null])
  teamStep(g, [{}, use])
  assert.equal(g.duel.pact.state, 'live')
  assert.deepEqual(g.duel.pact.signers, [0, 1])
}
test('Ponton · borne adverse, offre expirée, perte du proposant et retrait volontaire', () => {
  const g = start()
  radio(g, 1, 0)
  teamStep(g, [{}, use])
  assert.equal(g.duel.pact.state, 'idle')
  assert.match(g.squad[1].prompt.text, /adverse/)
  radio(g, 1)
  teamStep(g, [use])
  const offered = snapshot(g, 1)
  assert.equal(offered.duel.pact.state, 'offer')
  assert.match(pactLabel(offered), /12 s/)
  tick(g, 720)
  assert.equal(g.duel.pact.state, 'cooldown')
  tick(g, 180)
  teamStep(g, [use])
  assert.equal(g.duel.pact.state, 'offer')
  g.squad[0].disconnected = true
  teamStep(g)
  assert.equal(g.duel.pact.state, 'cooldown')
  g.squad[0].disconnected = false
  tick(g, 180)
  teamStep(g, [use])
  tick(g, 30)
  teamStep(g, [use])
  assert.equal(g.duel.pact.state, 'cooldown')
  assert.equal(g.extraction, null)
})
test('Ponton · deux signatures, protection réciproque, maintien de la menace infectée puis expiration', () => {
  const g = start()
  agree(g)
  const [a, b] = g.squad
  const health = b.hp + b.armor
  wound(g, a, b, 40)
  assert.equal(b.hp + b.armor, health)
  wound(g, { kind: 'runner', x: 0, z: -77 }, b, 10)
  assert.equal(b.hp + b.armor, health - 10)
  tick(g, 1319)
  assert.ok(underPact(g.duel.pact))
  tick(g, 1)
  assert.equal(g.duel.pact.state, 'cooldown')
  wound(g, a, b, 31)
  assert.equal(b.hp + b.armor, health - 41)
})
test('Ponton · double confirmation, sauvegarde sous préavis, alarme, exclusion temporaire et places intactes', () => {
  let g = start()
  agree(g)
  teamStep(g, [use])
  teamStep(g, [use])
  assert.equal(g.duel.pact.state, 'live')
  Object.assign(g.squad[0], { x: 0, z: -75 })
  teamStep(g)
  assert.equal(g.duel.pact.confirmBy, null)
  radio(g, 0)
  teamStep(g, [use])
  tick(g, 25)
  teamStep(g, [use])
  assert.equal(g.duel.pact.state, 'warning')
  g = decode(encode({ id: 'trêve', g })).g
  const [a, b] = g.squad
  const health = a.hp + a.armor
  wound(g, b, a, 40)
  assert.equal(a.hp + a.armor, health)
  tick(g, 180)
  assert.equal(g.duel.pact.brokenBy, 0)
  assert.ok(g.events.some((e) => e.type === 'siren'))
  assert.ok(g.actors.length > 0)
  g.actors = []
  Object.assign(a, { x: 0, z: -74 })
  Object.assign(b, { x: 1, z: -74 })
  teamStep(g, [use, use])
  assert.deepEqual(g.duel.queue, [1])
  assert.match(a.prompt.text, /bloquée/)
  tick(g, 360)
  teamStep(g, [use])
  assert.deepEqual(g.duel.queue, [1, 0])
  finishFerry(g, 16)
  assert.deepEqual(g.duel.departed, [1, 0])
  assert.equal(boardingAction(g, a, use), false)
  assert.equal(snapshot(g, 0).outcome, 'extracted')
  assert.equal(snapshot(g, 1).outcome, 'extracted')
})
test('Vedette · la séquence de départ ne peut changer ni manifeste ni reçu même si elle est interrompue', (t) => {
  const g = start()
  agree(g)
  for (const p of g.squad) Object.assign(p, { x: 0, z: -75 })
  teamStep(g, [use, use, use, use])
  finishFerry(g, 16)
  const winner = g.duel.departed[0]
  const view = JSON.parse(JSON.stringify(snapshot(g, winner)))
  view.receipt = 'lot-' + winner
  let run
  const save = { request: globalThis.requestAnimationFrame, cancel: globalThis.cancelAnimationFrame }
  globalThis.requestAnimationFrame = (cb) => {
    run = cb
    return 1
  }
  globalThis.cancelAnimationFrame = () => {}
  t.after(() => {
    globalThis.requestAnimationFrame = save.request
    globalThis.cancelAnimationFrame = save.cancel
  })
  const time = view.time
  let done = 0
  const cut = playDeparture(view, () => done++)
  assert.equal(view.outcome, null)
  assert.ok(view.ferryFilm.aboard)
  assert.throws(() => view.ferryFilm.seats.push(999))
  run(performance.now() + 2200)
  assert.ok(view.time > time + 2)
  cut()
  assert.equal(view.time, time)
  assert.equal(view.outcome, 'extracted')
  assert.equal(done, 0)
  assert.equal(view.receipt, 'lot-' + winner)
  const other = JSON.parse(JSON.stringify(snapshot(g, g.duel.queue[2])))
  playDeparture(other, () => done++)
  assert.equal(other.ferryFilm.aboard, false)
  run(performance.now() + 6000)
  assert.equal(other.outcome, 'dead')
  assert.equal(done, 1)
  assert.deepEqual(other.duel.departed, view.duel.departed)
})
test('Flottille · 38 équipiers visibles, cap, tangente, cadrage et plan fixe de confort', () => {
  const city = new T.Group()
  const exit = { x: 0, z: -76, kind: 'boat' }
  const update = rescueBoat(city, {}, exit)
  const film = { seats: Array.from({ length: 38 }, (_, i) => i), elapsed: 0 }
  const camera = new T.PerspectiveCamera(60, 16 / 9, 0.1, 500)
  const g = { duel: { position: exit, ferry: true }, ferryFilm: film }
  const pos = sailing(exit, film)
  assert.equal(pos.yaw, -Math.PI / 2)
  for (const elapsed of [0, 2.1, 5.3]) {
    film.elapsed = elapsed
    update(70 + elapsed, { exit, progress: 1 }, g)
    city.updateMatrixWorld()
    assert.ok(departureCamera(g, camera, { motion: true }))
    camera.updateMatrixWorld()
    const seats = new Set()
    city.traverseVisible((obj) => {
      if (obj.userData.seat == null) return
      seats.add(obj.userData.seat)
      const point = obj.localToWorld(new T.Vector3(0, 1.5, 0)).project(camera)
      if (obj.userData.seat < 6) assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1)
    })
    assert.equal(seats.size, 38)
  }
  assert.ok(sailing(exit, film).z < pos.z - 10)
  departureCamera(g, camera, { motion: false })
  camera.updateMatrixWorld()
  const fixed = camera.matrix.clone()
  film.elapsed = 0
  departureCamera(g, camera, { motion: false })
  camera.updateMatrixWorld()
  assert.deepEqual(camera.matrix, fixed)
  update(90, null, {})
  g.ferryFilm = { seats: [5], elapsed: 1 }
  update(91, { exit, progress: 1 }, g)
  const encore = []
  city.traverseVisible((o) => {
    if (o.userData.seat != null) encore.push(o.userData.seat)
  })
  assert.deepEqual(encore, [5])
})
