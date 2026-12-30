import test from 'node:test'
import assert from 'node:assert/strict'
import { teamStep, createTeam, snapshot } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { decode, encode } from '../scripts/relay.mjs'
import { gather } from '../src/team-refuge.mjs'
import { routeVoice, voiceBytes } from '../src/voice-route.mjs'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { descend } from '../src/metro.mjs'
import { metroStops } from '../src/metro-layout.mjs'
import { portals } from '../src/heights-layout.mjs'
import { selectHeight } from '../src/heights-space.mjs'
import { wound } from '../src/sim-damage.mjs'
import { tracker } from '../src/identity.mjs'
import { profile, loadout, record, commitEquipment } from '../src/profile.mjs'

test('Une visite collective du refuge ne consomme pas le temps de vol, conserve son lot et reprend en cas de panne', () => {
  let g = createTeam(['rifle', 'smg'])
  provision(g, newBase(), ['gate', 'gate'])
  gather(g)
  function action(slot, x, z) {
    Object.assign(g.squad[slot], { x, z })
    const commands = []
    commands[slot] = { use: true }
    teamStep(g, commands)
  }
  action(0, 0, 6.6)
  assert.ok(g.player.x > 30)
  action(0, 48, -1.52)
  action(0, 48, -1.52)
  assert.equal(g.player.kit, 'mechanic')
  action(1, 6, -3)
  const before = g.player.raid.bag.items.parts
  action(0, 40, 8.79)
  action(0, -5.9, -2.96)
  action(0, 6.6, 0.66)
  const state = snapshot(g, 0)
  assert.equal(state.gathering.ready, 1)
  assert.equal(state.gathering.weapon, 'Vesper 9')
  assert.equal(state.mates.length, 1)
  g = decode(encode({ id: 'squad', g })).g
  for (let i = 0; i < 1600; i++) teamStep(g)
  assert.equal(g.phase, 'refuge')
  action(1, 6.66, 0.71)
  assert.equal(g.phase, 'plane')
  assert.equal(g.phaseTime, 0)
  assert.equal(g.squad[1].trauma.doses, 1)
  assert.equal(g.squad[0].gun, 'smg')
  assert.equal(g.squad[0].ammo, 40)
  assert.equal(g.squad[0].raid.bag.items.parts, before + 3)
  assert.equal(g.actors[0].kind, 'walker')
  assert.equal(g.crates.length, 1)
})
test('Route vocale privée, opt-in, portée, atténuation réseau et attribution de l’émetteur', () => {
  const g = createTeam(['rifle', 'smg', 'shotgun', 'rifle'])
  const got = []
  const seats = g.squad.map((p, i) => ({
    slot: i,
    voice: i !== 1,
    peer: {
      readyState: 1,
      bufferedAmount: 0,
      send(frame) {
        got.push([i, frame[1]])
      },
    },
  }))
  const room = { g, seats, invited: false }
  const input = Buffer.alloc(voiceBytes)
  const send = () => routeVoice({ room, seat: seats[0] }, input, 600)
  input[1] = 215
  send()
  assert.equal(got.length, 0)
  room.invited = true
  g.squad[2].x = 39
  send()
  assert.deepEqual(got, [[3, 0]])
  input[0] = 1
  seats[3].peer.bufferedAmount = 100000
  send()
  assert.deepEqual(got, [
    [3, 0],
    [2, 0],
  ])
  for (let i = 0; i < 55; i++) send()
  assert.equal(got.length, 30)
  input[0] = 3
  routeVoice({ room, seat: seats[0] }, input, 2000)
  assert.equal(got.length, 30)
})

for (const sector of ['metro', 'heights'])
  test('Dead Identity · secteur ' + sector + ' et niveau de retour', () => {
    const p = profile()
    function start() {
      const g = createGame({ ...loadout(p), seed: 211 })
      commitEquipment(p, g)
      deploy(g)
      land(g)
      assert.equal(tracker(g), undefined)
      if (sector === 'metro') descend(g, metroStops[0])
      else {
        Object.assign(g.player, { x: portals[0].x, z: portals[0].z - 1.65 })
        step(g, { use: true }, 1 / 60)
      }
      assert.equal(g.phase, sector)
      return g
    }
    const lost = start()
    Object.assign(lost.player, sector === 'metro' ? { x: 19, z: 6 } : { x: -44, z: 45, floor: 2, y: 6.48 })
    lost.raid.bag.items.parts = 3
    lost.player.hp = 0
    step(lost, {}, 1 / 60)
    record(p, lost)
    assert.equal(p.memory.site, sector)
    const g = start()
    const infected = tracker(g)
    assert.ok(infected)
    if (sector === 'heights') assert.equal(infected.floor, 2)
    Object.assign(g.player, { x: infected.x, z: infected.z, y: infected.y, floor: infected.floor })
    if (sector === 'heights') selectHeight(g, g.player)
    wound(g, g.player, infected, 1000, true)
    const bag = tracker(g)
    assert.ok(bag?.identity)
    Object.assign(g.player, { x: bag.x, z: bag.z })
    step(g, { use: true }, 1 / 60)
    assert.ok(g.recoveredIdentity)
    assert.equal(g.raid.bag.items.parts, 3)
    assert.equal(tracker(g), undefined)
  })

import { accountsAt } from '../scripts/accounts.mjs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtempSync, rmSync } from 'node:fs'
test('Casier · retrait unique, rejet des anciens résultats et perte en cas de mort', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'massilia-casier-'))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  const client = () => accountsAt(folder).open('a'.repeat(64))
  const g = createTeam(['rifle', 'smg'])
  const [one, two] = g.squad
  const acc = client()
  acc.issue('A', 'deposit', one)
  one.raid.bag.items = { parts: 4, ammo: 52 }
  g.outcome = 'extracted'
  assert.deepEqual(acc.settle('A', g, one).items, one.raid.bag.items)
  assert.equal(client().issue('B', 'parts', two).n, 3)
  assert.equal(client().issue('B', 'parts', two), undefined)
  assert.equal(two.raid.bag.items.parts, 3)
  g.outcome = 'dead'
  assert.deepEqual(acc.settle('B', g, two).items, { parts: 1, ammo: 52 })
  g.outcome = 'extracted'
  const replay = client().settle('A', g, one)
  assert.equal(replay.games, 2)
  assert.equal(replay.items.parts, 1)
  assert.ok(!('receipts' in replay))
})
test('Les trames gardent les équipiers et retirent les objets éloignés hors de portée de tir', () => {
  const g = createTeam(['rifle', 'smg'])
  g.phase = 'ground'
  Object.assign(g.player, { x: 0, z: 90 })
  g.actors = [
    { id: 1, x: 0, z: -90 },
    { id: 2, x: 3, z: 1 },
  ]
  g.crates = [{ id: 3, x: 5, z: -90 }]
  const s = snapshot(g, 0)
  assert.deepEqual(
    s.actors.map((a) => a.id),
    [2],
  )
  assert.equal(s.crates.length, 0)
  assert.equal(s.mates.length, 1)
})
