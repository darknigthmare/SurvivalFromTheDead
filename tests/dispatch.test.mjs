import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { loot, survivors } from '../src/match.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { applyFrame } from '../src/online.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { metroStops } from '../src/metro-layout.mjs'
import { descend, ascend } from '../src/metro.mjs'
import { battery, cabinet, callBox, finish13, site13, lineGoal, pump } from '../src/dispatch-layout.mjs'
import { damageCover } from '../src/sim-cover.mjs'
import { floodAt } from '../src/hazards.mjs'
import { benches, stationsByTrade } from '../src/work-orders.mjs'
import { workshops } from '../src/outer-port.mjs'
import { profile, record, loadout } from '../src/profile.mjs'
import { createVisit } from '../src/refuge.mjs'
import { roster } from '../src/watch.mjs'
const dt = 1 / 60,
  use = { use: true }
const tick = (g, n = 1, commands = []) => {
  for (let i = 0; i < n && !g.outcome; i++)
    if (g.squad) teamStep(g, commands)
    else step(g, commands[0] ?? {}, dt)
}
const frame = (g, i = 0) => {
  const game = {}
  applyFrame(game, JSON.parse(JSON.stringify(snapshot(g, i))))
  return game
}
function at(p, { x, z }, dx = 0, dz = 0) {
  Object.assign(p, { x: x + dx, z: z + dz, y: 0, vy: 0 })
}
function port(start = callBox, count = 1) {
  const g =
    count === 1 ? createGame({ seed: 113, hooks: fieldHooks() }) : createTeam(Array(count).fill('rifle'), 113)
  if (count === 1) {
    deploy(g)
    land(g)
  } else {
    provision(g, newBase(), ['gate'])
    g.squad[0].z = -6
    tick(g, 1, [{ jump: true }])
    tick(g, 365)
  }
  assert.equal(g.phase, 'ground')
  Object.assign(g, { actors: [], horde: 0, actorBudget: 0, nextPack: 1e6, phaseTime: 12 })
  for (const [i, p] of (g.squad ?? [g.player]).entries()) {
    at(p, start, i - (count - 1) * 0.5)
    assert(clear(p, p, 0, 0, p.radius, g))
  }
  return g
}

function press(g, there, slot = 0) {
  const p = g.squad ? g.squad[slot] : g.player
  at(p, there)
  const cmd = []
  cmd[slot] = use
  tick(g, 1, cmd)
}
const copy = (g) => decode(encode({ id: 's13', g })).g
function start(n = 1) {
  const g = port(callBox, n)
  press(g, callBox)
  assert.ok(site13(g), JSON.stringify(g.prompt))
  return g
}
function escort(g) {
  const s = site13(g)
  press(g, s.people[0])
  assert.equal(s.task?.kind, 'aid', g.prompt?.text)
  tick(g, 185)
  press(g, s.people[1], g.squad ? 1 : 0)
  tick(g, 430)
  assert.ok(
    s.people.every((p) => p.boarded),
    JSON.stringify(s),
  )
}
function run(g) {
  const s = site13(g)
  tick(g, 830)
  assert.equal(s.stage, 'hold', JSON.stringify(s))
  const point = finish13(s)
  for (const p of g.squad ?? [g.player]) at(p, point)
  press(g, point)
  assert.ok(g.extraction, JSON.stringify(g.prompt))
  tick(g, 110)
}
function restore(g) {
  const p = g.player
  p.raid ??= g.raid
  p.raid.bag.items.parts = 9
  const desk = (code) => benches.find((b) => b.code === code && workshops[b.id].w < 7)
  press(g, stationsByTrade[1])
  press(g, desk('E1'))
  tick(g, 132)
  assert.equal(g.mission.jobs?.E?.stage, 'repair', g.prompt?.text)
  press(g, desk('E2'))
  tick(g, 190)
  assert.equal(g.mission.jobs.E.stage, 'ready', g.prompt?.text)
  press(g, battery)
  tick(g, 190)
  assert.equal(site13(g).route, 'N', JSON.stringify(g.prompt))
}
test('SEC-13 · appel, dialogue, escorte, treuil, secours par le sud et reconnaissance', () => {
  const g = start()
  escort(g)
  press(g, cabinet)
  tick(g, 306)
  assert.equal(site13(g).route, 'S')
  assert.ok(floodAt(g, 114, 100) > 0.4)
  run(g)
  tick(g, 390)
  assert.equal(g.outcome, 'extracted')
  assert.equal(g.player.loot, 130)
  const p = profile()
  record(p, g)
  record(p, g)
  assert.equal(p.escorts13, 2)
  const next = loadout(profile(p))
  assert.equal(next.witness.rescued, 3)
  const another = port()
  another.witness = next.witness
  press(another, callBox)
  assert.ok(site13(another).people.every((p) => p.known))
})
test('SEC-13 · restauration intégrale au radoub, passage par M2, reprise et partage', () => {
  let g = start(2)
  escort(g)
  restore(g)
  assert.equal(floodAt(g, 114, 99), 0)
  const ids = site13(g).people.map((p) => p.id)
  descend(g, metroStops[0])
  assert.ok(g.metro.power)
  g = copy(g)
  ascend(g, metroStops[0])
  assert.deepEqual(
    site13(g).people.map((p) => p.id),
    ids,
  )
  run(g)
  g = copy(g)
  assert.equal(frame(g, 1).extraction.exit.code, 'N')
  tick(g, 380)
  assert.equal(g.outcome, 'extracted')
  assert.deepEqual(
    g.squad.map((p) => p.loot),
    [65, 65],
  )
})
test('SEC-13 · rupture du porteur, effondrement différé, brèche et absence de doublon', () => {
  const g = start(3)
  const post = g.destructibles.find((c) => c.section === 'post')
  assert.ok(post)
  damageCover(g, post, 99)
  tick(g, 20)
  assert.equal(site13(g).route, null)
  tick(g, 36)
  assert.equal(site13(g).route, 'S')
  assert.ok(g.destructibles.every((c) => !c.section || !c.hp))
  const parsed = JSON.parse(encode({ id: 'bloc', g }))
  parsed.game.transport.dispatch.people[0].id = -9702
  assert.throws(() => decode(JSON.stringify(parsed)), /invalide/)
})

test('SEC-13 · fuite, eau partagée, traumatisme et soin interrompu au départ d’un membre', () => {
  const g = start(2),
    s = site13(g)
  const [ines, malik] = s.people
  assert.equal(s.water, 1)
  tick(g, 284)
  assert.equal(s.water, 0)
  assert.ok(ines.hp > 46)
  press(g, ines, 1)
  tick(g, 42)
  g.squad[1].disconnected = true
  tick(g)
  assert.equal(s.task, null)
  assert.ok(ines.hurt)
  g.squad[1].disconnected = false
  for (const p of g.squad) at(p, { x: 79, z: 64 })
  g.actorBudget = 10
  malik.stress = 95
  malik.trust = 8
  const enemy = spawn(g, 'walker', { x: 106, z: 70 })
  enemy.pace = 0
  tick(g, 88)
  assert.ok(malik.state === 'à couvert' || malik.lost, malik.state)
  enemy.hp = 0
  g.actors = []
  at(g.player, malik)
  g.player.raid.bag.items.water = 1
  press(g, malik)
  assert.equal(s.task?.kind, 'calm')
  tick(g, 71)
  assert.equal(g.player.raid.bag.items.water, undefined)
  assert.ok(malik.trust > 40 && malik.stress < 40)
})
test('SEC-13 · vraie crue, radio automatique, prise de carburant finie et transfert par coffre', () => {
  const g = port()
  g.phaseTime = 39
  g.flood = 0.8
  tick(g, 2)
  const s = site13(g)
  assert.equal(s?.trigger, 'eau')
  restore(g)
  const car = g.vehicles.find((v) => v.kind === 'car')
  Object.assign(car, { x: pump.x, z: pump.z, yaw: 0, fuel: 8 })
  const rear = { x: car.x, z: car.z + car.length / 2 + 0.92 }
  const initial = g.raid.bag.items.parts
  press(g, rear)
  assert.equal(car.box?.opened, true)
  press(g, rear)
  assert.equal(g.raid.bag.items.parts, initial + 2)
  press(g, rear)
  press(g, rear)
  assert.equal(g.raid.bag.items.parts, initial)
  assert.equal(car.box.parts, 2)
  press(g, { x: car.x - 1.6, z: car.z })
  assert.equal(g.player.role, 'driver')
  tick(g, 1, [{ melee: true }])
  assert.equal(car.fuel, 73)
  assert.equal(s.fuel, 0)
  assert.equal(g.raid.bag.items.parts, initial)
})
test('SEC-13 · dernière place manquée, aucune prime ni deuxième activation', () => {
  const g = start()
  escort(g)
  press(g, cabinet)
  tick(g, 820)
  const s = site13(g)
  assert.equal(s.stage, 'hold')
  s.left = 0.12
  tick(g, 10)
  assert.equal(s.stage, 'lost')
  press(g, callBox)
  assert.equal(site13(g), s)
  assert.equal(g.player.loot, 0)
})
test('Relève SEC-13 · seuls les sièges sauvés réapparaissent dans les deux refuges personnels', () => {
  for (const mask of [1, 2, 3]) {
    let g = start(2)
    const s = site13(g)
    for (const [i, a] of s.people.entries()) {
      if (!(mask & (1 << i))) {
        Object.assign(a, { lost: true, hp: 0 })
        continue
      }
      press(g, a, i)
      tick(g, i ? 110 : 185)
    }
    tick(g, 440)
    assert.ok(s.people.every((a) => a.boarded || a.lost))
    press(g, cabinet)
    tick(g, 380)
    assert.equal(s.stage, 'run')
    g = copy(g)
    run(g)
    g = copy(g)
    tick(g, 390)
    assert.equal(g.outcome, 'extracted')
    for (const slot of [0, 1]) {
      const state = frame(g, slot)
      const p = profile()
      record(p, state)
      record(p, state)
      assert.equal(p.witness.rescued, mask)
      assert.equal(p.escorts13, mask === 3 ? 2 : 1)
      const hub = createVisit(profile(p))
      roster(hub)
      assert.deepEqual(hub.actors.map((a) => a.id), s.people.filter((a) => a.boarded).map((a) => a.id))
    }
  }
})
