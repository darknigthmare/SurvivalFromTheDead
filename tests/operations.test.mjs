import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { deploy, land, step, createGame } from '../src/simulation.mjs'
import { applyFrame } from '../src/online.mjs'
import { gather } from '../src/team-refuge.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { doorway, pallets } from '../src/flight-layout.mjs'
import { clear, navigator, distance } from '../src/sim-space.mjs'
import { scorePost } from '../src/versus.mjs'
import { routeVoice, voiceBytes } from '../src/voice-route.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { portals } from '../src/heights-layout.mjs'
import { roadGate } from '../src/heights-transit.mjs'
import { advanceFront } from '../src/sim-front.mjs'
import { total } from '../src/horde-aggregate.mjs'
import { roadPulse } from '../src/pursuit.mjs'
import { profile, record } from '../src/profile.mjs'
function team(flight, n = 4, duel = false) {
  const g = createTeam(Array(n).fill('rifle'), 113, flight, duel)
  provision(g, newBase(), [])
  return g
}
const tick = (g, n) => {
  for (let i = 0; i < n && !g.outcome; i++) teamStep(g)
}
const relay = (g) => decode(encode({ id: 'vol1', g })).g
test('ML 218 · refuge, quatre rescapés, double commande de porte, propagation, saut depuis la porte 2', () => {
  const g = team('civil')
  gather(g)
  for (const p of g.squad) p.ready = true
  teamStep(g)
  assert.equal(g.phase, 'plane')
  assert.ok(g.squad.every((p) => p.z > 8))
  g.actors = []
  const s = {}
  applyFrame(s, JSON.parse(JSON.stringify(snapshot(g, 1))))
  assert.equal(s.flight.passengers.length, 4)
  assert.ok(s.flight.space)
  for (const [i, p] of g.squad.entries()) Object.assign(p, { x: 0, z: g.flight.passengers[i].z })
  teamStep(
    g,
    g.squad.map(() => ({ use: true })),
  )
  tick(g, 370)
  assert.equal(g.flight.saved, 4)
  for (const p of g.squad) {
    assert.equal(p.loot, 140)
    Object.assign(p, { x: g.flight.side * 1.72, z: 1.32 })
  }
  teamStep(
    g,
    g.squad.map(() => ({ use: true })),
  )
  tick(g, 55)
  assert.ok(!g.flight.opened)
  tick(g, 46)
  assert.ok(g.flight.opened)
  teamStep(g, [{}, {}, {}, { jump: true }])
  assert.equal(g.phase, 'drop')
  assert.equal(g.flightReport.exit, '2')
  assert.equal(snapshot(g, 0).flightReport.saved, 4)
  applyFrame(s, snapshot(g, 1))
  assert.equal(s.flight, null)
})
test('Aster 07 · soins concurrents et colis uniques y compris après un changement de serveur', () => {
  let g = team('aid')
  g.actors = []
  for (const [i, p] of g.squad.entries())
    Object.assign(p, { x: i === 3 ? -0.15 : 0.1, z: i === 3 ? 6.42 : pallets[i].z })
  teamStep(
    g,
    g.squad.map(() => ({ use: true })),
  )
  tick(g, 21)
  g = relay(g)
  assert.ok(g.flight.space)
  tick(g, 62)
  assert.equal(g.flight.supplies.length, 3)
  assert.ok(g.flight.passengers[0].rescued)
  tick(g, 415)
  assert.equal(g.flight.saved, 1)
  Object.assign(g.squad[2], { x: -1.6 * g.flight.side, z: doorway(g.flight, 1).z })
  teamStep(g, [{}, {}, { jump: true }])
  tick(g, 365)
  assert.equal(g.phase, 'ground')
  assert.equal(g.flightReport.delivered, 3)
  assert.equal(snapshot(g, 3).crates.filter((c) => c.flight).length, 3)
})
test('Aster 07 · deux mains sur la même caisse ne doublent ni le débit ni la récompense', () => {
  const g = team('aid', 2)
  for (const p of g.squad) Object.assign(p, { x: 0, z: pallets[0].z })
  teamStep(g, [{ use: true }, { use: true }])
  tick(g, 32)
  assert.equal(g.flight.supplies.length, 0)
  tick(g, 20)
  assert.equal(g.flight.supplies.length, 1)
})
function carrefour(n) {
  const g = team('cargo', n, true)
  g.player.z = -5
  teamStep(g, [{ jump: true }])
  tick(g, 362)
  assert.equal(g.phase, 'ground')
  return g
}
test('Carrefour · 4 contre 4, seize lignes de tir coupées, trajets mesurés depuis les huit arrivées', (t) => {
  const g = carrefour(8)
  const means = [0, 0]
  for (const p of g.squad) {
    for (const a of g.squad)
      if (p.side !== a.side)
        assert.ok(!clear(p, a, 1.58, 1.58, 0, g), 'départ exposé ' + p.slot + ' ' + a.slot)
    const frame = snapshot(g, p.slot)
    assert.equal(frame.mates.length, 3)
    assert.equal(frame.actors.filter((a) => a.kind === 'rival').length, 4)
    const copy = relay(g)
    const a = copy.squad[p.slot]
    copy.player = a
    copy.actors = []
    const goal = g.duel.position,
      route = navigator(copy)
    let i = 0
    for (; i < 1200 && distance(a, goal) > 5.8; i++) {
      const target = route(a, goal, i / 60)
      a.yaw = Math.atan2(a.x - target.x, a.z - target.z)
      march(copy, { forward: 1, sprint: true }, 1 / 60)
    }
    assert.ok(i < 1200, 'inaccessible depuis ' + p.slot + ' à ' + a.x + ',' + a.z)
    means[p.side - 1] += i / 240
    t.diagnostic('J' + (p.slot + 1) + ' · ' + (i / 60).toFixed(2) + ' s')
  }
  t.diagnostic(JSON.stringify(means))
  assert.ok(Math.abs(means[0] - means[1]) < 0.5)
})
import { movement as march } from '../src/simulation.mjs'
test('Carrefour · protection initiale, tirs hostiles, réanimation et attribution propre à chaque camp', () => {
  const g = carrefour(4)
  g.actors = []
  const [p, q, friend, medic] = g.squad
  Object.assign(p, { x: 0, z: -3, yaw: 0, pitch: -0.07 })
  Object.assign(friend, { x: 0, z: -4 })
  Object.assign(q, { x: 0, z: -6 })
  Object.assign(medic, { x: 1, z: -6 })
  teamStep(g, [{ fire: true }])
  assert.equal(q.hp, 100)
  tick(g, 155)
  for (let i = 0; i < 60 && q.hp; i++) teamStep(g, [{ fire: true }])
  assert.equal(friend.hp, 100)
  assert.ok(q.down)
  assert.equal(p.rivalKills, 1)
  assert.equal(g.duel.points[0], 3)
  teamStep(g, [{}, {}, {}, { use: true }])
  tick(g, 125)
  assert.equal(q.hp, 55)
  assert.equal(g.rescues, 1)
  q.x = medic.x = 23
  scorePost(g, 32.01)
  assert.equal(snapshot(g, 0).outcome, 'victory')
  assert.equal(snapshot(g, 1).outcome, 'dead')
  const prof = profile()
  record(prof, snapshot(g, 0))
  assert.equal(prof.duels, 1)
})
test('Carrefour · les canaux vocaux de proximité et radio excluent le camp adverse', () => {
  const g = carrefour(4),
    heard = []
  const seats = g.squad.map((p) => ({
    voice: true,
    slot: p.slot,
    peer: { readyState: 1, bufferedAmount: 0, send: () => heard.push(p.slot) },
  }))
  const room = { invited: true, g, seats }
  for (const radio of [0, 1]) {
    const data = Buffer.alloc(voiceBytes)
    data[0] = radio
    routeVoice({ room, seat: seats[0] }, data, 1001)
  }
  assert.deepEqual(heard, [2, 2])
})
test('A7 · mouvements entre deux secteurs, sans clone, avec les mêmes blessures et une réserve finie', () => {
  const g = createGame({ seed: 109 })
  deploy(g)
  land(g)
  g.actors = []
  g.horde = 0
  const gate = portals[0]
  Object.assign(g.player, { x: gate.x, z: gate.z - 2 })
  const a = spawn(g, 'walker', { x: gate.x, z: gate.z - 6 })
  a.hp = 27
  g.wave = 3
  advanceFront(g)
  const count = total(g.front)
  assert.ok(roadGate(g, { use: true }))
  assert.equal(g.phase, 'heights')
  assert.ok(!g.heights.city.actors.some((b) => b.id === a.id))
  assert.ok(g.pursuit.queue.length >= 3)
  Object.assign(g.player, { x: 0, z: 68 })
  for (let i = 0; i < 125; i++) {
    g.time += 1
    roadPulse(g)
  }
  assert.ok(g.actors.length <= g.actorBudget)
  if (g.pursuit.queue.length) {
    assert.equal(g.actors.length, g.actorBudget)
    g.actors.splice(0, 1)
    g.horde--
    g.time++
    roadPulse(g)
  }
  const arrivals = g.actors.filter((b) => b.id === a.id)
  assert.equal(arrivals.length, 1)
  assert.equal(arrivals[0].hp, 27)
  assert.equal(total(g.front), count)
  assert.equal(g.pursuit.arrivals, 3)
})

import { portAction, stepRoutes, stranded } from '../src/evac-routes.mjs'
test('Fourgon F · alarme, interruption, deux joueurs concurrents et une seule livraison', () => {
  const g = team('cargo', 2)
  deploy(g)
  land(g)
  const [p, q] = g.squad
  for (const a of g.squad) Object.assign(a, { x: stranded.x, z: stranded.z, y: 0 })
  g.player = p
  const count = g.crates.length
  assert.ok(portAction(g, { use: true }))
  assert.ok(g.noise)
  for (let i = 0; i < 94; i++) stepRoutes(g, 1 / 60)
  p.z += 4
  stepRoutes(g, 1 / 60)
  assert.equal(g.transport.searcher, null)
  g.player = q
  assert.ok(portAction(g, { use: true }))
  p.z -= 4
  g.player = p
  assert.ok(portAction(g, { use: true }))
  assert.equal(g.transport.searcher, 1)
  for (let i = 0; i < 299; i++) stepRoutes(g, 1 / 60)
  assert.equal(g.crates.length, count)
  for (let i = 0; i < 100; i++) stepRoutes(g, 1 / 60)
  assert.equal(g.crates.length, count + 2)
  assert.equal(g.transport.salvaged, true)
  assert.equal(portAction(g, { use: true }), false)
})
