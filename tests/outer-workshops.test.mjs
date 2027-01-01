import test from 'node:test'
import assert from 'node:assert/strict'
import { decode, encode } from '../scripts/relay.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { largePacket } from '../scripts/large-packet.mjs'
import { unpackFormation } from '../src/team-patch.mjs'
import { createGame, land, deploy, interact } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { applyFrame } from '../src/online.mjs'
import {
  circuit,
  connected,
  stations,
  pad,
  workshops,
  workshopAt,
  infirmary,
  treatedAt,
} from '../src/outer-port.mjs'
import { watchYards } from '../src/outer-port-action.mjs'
import { obstacles } from '../src/world-layout.mjs'
import { approachPort } from '../src/glide.mjs'
import { concealment } from '../src/survival.mjs'
import { canExtract } from '../src/mission.mjs'
import { frequencies } from '../src/field-report.mjs'
import { clear, distance } from '../src/sim-space.mjs'

const solo = () => {
  const g = createGame({ seed: 82 })
  deploy(g)
  land(g)
  g.actors = []
  return g
}
function team(n) {
  const g = createTeam(Array(n).fill('rifle'), 71)
  g.squad[0].z = -5
  teamStep(g, [{ jump: true }])
  for (let i = 0; i < 365; i++) teamStep(g)
  assert.equal(g.phase, 'ground')
  Object.assign(g, { actors: [], horde: 0, events: [], nextPack: 1e6, postsSeen: 7 })
  return g
}
function tick(g, n, inputs = []) {
  for (let i = 0; i < n && !g.outcome; i++) teamStep(g, inputs)
}
const at = (p, point, dz = 0) => Object.assign(p, { x: point.x, z: point.z + dz, yaw: 0 })

test('Ateliers · 52 passages, murs et volumes meublés sans obstacle parasite, vue et civière', () => {
  const g = solo()
  const doors = g.destructibles.filter((a) => a.kind === 'garage')
  assert.equal(doors.length, 52)
  for (const room of workshops) {
    const tag = String(room.id)
    assert.ok(
      !obstacles.some(
        (o) =>
          !['bayWall', 'worktop'].includes(o.kind) &&
          Math.abs(o.x - room.x) < (o.w + room.w) * 0.5 &&
          Math.abs(o.z - room.z) < (o.d + room.d) * 0.5,
      ),
      tag,
    )
    const [n, s] = room.doors
    const a = { x: n.x, z: n.z - 1.42 },
      b = { x: s.x, z: s.z + 1.42 }
    const door = doors.find((c) => distance(c, n) < 0.01)
    assert.ok(!clear(a, b, 1.58, 1.58, 0, g), tag)
    assert.ok(!clear(a, b, 0, 0, 0.91, g), tag)
    at(g.player, a)
    interact(g, { use: true })
    assert.equal(door.open, true, tag)
    assert.ok(clear(a, b, 1.58, 1.58, 0, g), tag)
    assert.ok(clear(a, b, 0, 0, 0.91, g), tag)
    g.time += 1
    at(g.player, n)
    interact(g, { use: true })
    assert.equal(door.open, true, tag)
    at(g.player, b)
    interact(g, { use: true })
    assert.ok(!clear(a, b, 1.58, 1.58, 0, g), tag)
    for (const block of [...room.worktops, ...room.walls]) assert.ok(!clear(block, block, 0, 0, 0.34, g))
    // Touchdown over the open aisle must discover the roof.
    at(g.player, room)
    g.flared = false
    const d = { altitude: 23.7 }
    approachPort(g, g.player, d, 0, 0, 24.3)
    assert.ok(!workshopAt(g.player.x, g.player.z, 0.34), tag)
  }
})
test('Ateliers · un seul ravitaillement par bâtiment même en revenant après plusieurs minutes', () => {
  const g = solo()
  g.postsSeen = 7
  const count = g.crates.length
  for (let run = 0; run < 2; run++)
    for (const room of workshops) {
      g.time += 3
      at(g.player, room)
      watchYards(g, () => null)
    }
  assert.equal(g.crates.length - count, workshops.length)
  for (const room of workshops) {
    const boxes = g.crates.slice(count).filter((c) => workshopAt(c.x, c.z) === room)
    assert.equal(boxes.length, 1, String(room.id))
    assert.ok(clear(boxes[0], boxes[0], 0, 0, 0.32, g))
  }
})
test('Civière · de la rue sud à la rue nord avec les deux porteurs, arrêt et ouverture manuelle', (t) => {
  const g = team(3)
  const room = workshops.find((r) => distance(r, infirmary(stations[0])) < 0.01)
  const [a, b, c] = g.squad
  const [n, s] = room.doors
  at(a, s, 1.72)
  at(b, s, 2.52)
  at(c, s, 3.39)
  Object.assign(b, { hp: 0, down: 18 })
  tick(g, 1, [{ carry: true }, {}, { carry: true }])
  assert.equal(b.carryPose, 'stretcher')
  const start = g.time,
    z = a.z
  tick(g, 460, [{ forward: 1 }])
  assert.equal(b.carryPose, 'stretcher')
  assert.ok(a.z > n.z && a.z < n.z + 1.4, JSON.stringify([a.z, n.z]))
  tick(g, 1, [{ use: true }])
  assert.ok(g.destructibles.find((d) => d.kind === 'garage' && distance(n, d) < 0.01).open)
  tick(g, 87, [{ forward: 1 }])
  assert.ok(c.z < n.z - 0.48)
  assert.equal(b.carryPose, 'stretcher')
  assert.ok(Math.abs(distance(c, a) - 2.3) < 1e-5)
  t.diagnostic(
    'Trajet du chef de brancard ' +
      (z - a.z).toFixed(1) +
      ' m en ' +
      (g.time - start).toFixed(2) +
      ' s, arrêt compris',
  )
})
test('Réseau · anti-rebond du poste, éclairage, soins individuels et reprise par un état complet', () => {
  const g = team(2)
  const [a, b] = g.squad,
    s = stations[0],
    east = stations[1],
    clinic = infirmary(s)
  at(a, s)
  at(b, s, 0.89)
  tick(g, 2)
  const count = g.crates.length
  tick(g, 1, [{ use: true }, { use: true }])
  assert.equal(circuit(g, s.mark), 'depot')
  assert.equal(g.crates.length, count + 1)
  at(b, east)
  tick(g, 1, [{}, { use: true }])
  assert.ok(connected(g))
  assert.ok(canExtract(g, pad))
  const stocks = () => g.crates.filter((c) => [s, east].some((point) => distance(c, point) < 4)).length
  const chest = stocks()
  assert.equal(chest, 2)
  tick(g, 35)
  a.survival = { ...a.survival, camouflage: 0.42 }
  assert.ok(concealment(g, a) > 0)
  tick(g, 1, [{ use: true }])
  assert.equal(circuit(g, s.mark), 'lights')
  assert.equal(concealment(g, a), 0)
  assert.ok(!canExtract(g, pad))
  tick(g, 36)
  tick(g, 1, [{ use: true }])
  assert.equal(circuit(g, s.mark), 'clinic')
  assert.equal(stocks(), chest)
  assert.ok(frequencies(g).some((f) => f.id === 'cliniqueO'))
  at(a, clinic)
  at(b, clinic, 0.91)
  a.hp = 28
  b.hp = 35
  tick(g, 1, [{ use: true }])
  assert.equal(a.hp, 68)
  assert.equal(treatedAt(g, s, a), true)
  assert.equal(treatedAt(g, s, b), false)
  function replay(slot) {
    const output = {}
    const packet = JSON.parse(largePacket(snapshot(g, slot), new Map(), { version: 2 }))
    applyFrame(output, unpackFormation(packet.state, {}))
    return output
  }
  a.disconnected = true
  tick(g, 13)
  a.disconnected = false
  for (const [slot, used] of [
    [0, true],
    [1, false],
  ]) {
    const copy = replay(slot)
    assert.equal(circuit(copy, s.mark), 'clinic')
    assert.equal(circuit(copy, east.mark), 'depot')
    assert.equal(treatedAt(copy, s), used)
    assert.equal(copy.destructibles.filter((o) => o.kind === 'garage').length, 52)
  }
  tick(g, 1, [{ use: true }, { use: true }])
  assert.equal(a.hp, 68)
  assert.equal(b.hp, 75)
  tick(g, 36)
  at(b, s)
  tick(g, 1, [{}, { use: true }])
  assert.equal(circuit(g, s.mark), 'depot')
  assert.ok(canExtract(g, pad))
  assert.equal(stocks(), chest)
})
test('Dépôt · ancien réseau lisible, une ligne détournée pendant le regroupement annule le décollage', () => {
  const g = team(2)
  g.mission.feeds = ['O', 'E']
  assert.ok(connected(g))
  at(g.squad[0], pad)
  at(g.squad[1], stations[1])
  tick(g, 1, [{ use: true }])
  assert.equal(g.extraction?.exit.kind, 'yard')
  tick(g, 1, [{}, { use: true }])
  assert.equal(g.extraction, null)
  assert.ok(!connected(g))
})

test('Relève de l’hôte · le nouveau serveur reprend le sélecteur, les soins, les stocks et les deux rideaux', () => {
  const g = team(2)
  provision(g, newBase(), ['gate', 'gate'])
  const [a, b] = g.squad,
    s = stations[0],
    clinic = infirmary(s)
  at(a, s)
  at(b, stations[1])
  tick(g, 1, [{ use: true }, { use: true }])
  for (let i = 0; i < 2; i++) {
    tick(g, 36)
    tick(g, 1, [{ use: true }])
  }
  const room = workshopAt(clinic.x, clinic.z)
  at(b, room.doors[0], 1.27)
  at(a, clinic)
  a.hp = 35
  tick(g, 1, [{ use: true }, { use: true }])
  const count = g.crates.length
  const { g: loaded } = decode(encode({ id: 'rocade', g }))
  tick(loaded, 60)
  assert.equal(loaded.squad[0].hp, 75)
  assert.equal(treatedAt(loaded, s, loaded.squad[0]), true)
  assert.equal(treatedAt(loaded, s, loaded.squad[1]), false)
  assert.equal(circuit(loaded, s.mark), 'clinic')
  assert.equal(circuit(loaded, stations[1].mark), 'depot')
  assert.equal(loaded.crates.length, count)
  assert.ok(clear(...room.doors, 1.56, 1.56, 0, loaded))
  at(loaded.squad[0], s)
  tick(loaded, 1, [{ use: true }])
  assert.ok(canExtract(loaded, pad))
  assert.equal(loaded.crates.length, count)
  const old = JSON.parse(encode({ id: 'rocade', g: loaded }))
  old.game.destructibles = old.game.destructibles.filter((o) => o.kind !== 'garage')
  delete old.game.garagesInstalled
  delete old.game.mission.routing
  const restored = decode(JSON.stringify(old)).g
  tick(restored, 3)
  assert.ok(canExtract(restored, pad))
  assert.equal(restored.destructibles.filter((o) => o.kind === 'garage').length, 52)
})
