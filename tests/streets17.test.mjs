import { tile } from '../src/earth-space.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { decode, encode } from '../scripts/relay.mjs'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { readBeacon, rendezvous } from '../src/earth-beacon.mjs'
import { survey, ownMark } from '../src/earth-control.mjs'
import { shopAt } from '../src/earth-shops.mjs'
import { ambience, aperture, streetWater, soak } from '../src/microclimate.mjs'
import { workshops } from '../src/outer-port.mjs'
import { suspend, swing } from '../src/service-cable.mjs'
import { record, profile } from '../src/profile.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { legacyDoors } from '../src/yard-memory.mjs'
import { caption, acousticPath, reverbSend } from '../src/acoustics.mjs'
import { readIdentity, lastBag } from '../src/identity.mjs'

test('New York · douze commerces franchissables, rayonnages, plafonds et caisses physiques', () => {
  const g = createGame({ mode: 'earth', sector: 'nyc', seed: 543 })
  deploy(g)
  land(g)
  const m = g.baseSpace
  const original = m.shops.filter((s) => !s.drawn)
  assert.equal(original.length, 12)
  for (const shop of original) {
    const at = shop.local(0, -2.5),
      inside = shop.local(0, 2.4)
    assert.ok(m.visible(at, shop.cache, 1, 1, 0.34), shop.i + ' seuil')
    assert.ok(m.solid(inside.x, inside.z, 0, 3.8))
    const shelf = shop.local(...shop.fixtures[0])
    assert.ok(m.solid(shelf.x, shelf.z, 0.1, 1))
    assert.ok(
      g.crates.some((c) => Math.hypot(c.x - shop.cache.x, c.z - shop.cache.z) < 1.02),
      shop.i + ' caisse',
    )
    Object.assign(g.player, at, { yaw: Math.atan2(-shop.tz, shop.tx), pitch: 0 })
    g.actors = []
    for (let i = 0; i < 72; i++) step(g, { forward: 1 }, 1 / 60)
    assert.equal(shopAt(g)?.i, shop.i)
    assert.equal(ambience(g).surface, 'tile')
  }
})
test('Escouade · G reste facultatif, horodaté, autorisé et répliqué après relève', () => {
  let g = createTeam(['rifle', 'smg', 'rifle', 'smg'], 79, 'cargo', false, 'nyc')
  provision(g, newBase(), [])
  g.player.z = -6
  teamStep(g, [{ jump: true }])
  for (let k = 0; k < 2000 && g.phase === 'drop'; k++) teamStep(g)
  g.actors = []
  assert.equal(g.phase, 'earth')
  const original = g.baseSpace.shops.filter((s) => !s.drawn)
  assert.equal(original.length, 12)
  for (const s of original)
    assert.ok(g.crates.some((c) => Math.hypot(c.x - s.cache.x, c.z - s.cache.z) < 1.02))
  assert.equal(readBeacon({ act: 'pin', seq: 0, lat: Infinity, lon: 2 }), undefined)
  const cmd = { act: 'pin', seq: 0, ...survey(g.baseSpace.city, 50, -40) }
  assert.ok(!rendezvous(g, g.player, { ...cmd, lat: 1 }))
  teamStep(g, [{ beacon: cmd }])
  assert.equal(g.earth.seq, 1)
  assert.equal(ownMark({ ...g, player: g.squad[1] }), undefined)
  assert.equal(rendezvous(g, g.squad[1], { act: 'clear', seq: 1 }), false)
  assert.equal(rendezvous(g, g.squad[1], { act: 'accept', seq: 0 }), false)
  teamStep(g, [{}, { beacon: { act: 'accept', seq: 1 } }])
  assert.deepEqual(snapshot(g, 1).earth.mark.accepted, [0, 1])
  const agree = { beacon: { act: 'accept', seq: 1 } }
  teamStep(g, [{}, {}, agree, agree])
  assert.deepEqual(snapshot(g, 2).earth.mark.accepted, [0, 1, 2, 3])
  g = decode(encode({ id: 'm17', g })).g
  assert.equal(ownMark({ ...g, player: g.squad[1] }).x, g.earth.mark.x)
  assert.equal(rendezvous(g, g.squad[1], { act: 'leave', seq: 1 }), false)
  g.time += 1
  assert.equal(rendezvous(g, g.squad[1], { act: 'leave', seq: 1 }), true)
  assert.deepEqual(g.earth.mark.accepted, [0, 2, 3])
  // Locate a walkable XYZ boundary without relying on fixed building IDs.
  const map = g.baseSpace
  let pair
  for (let z = -220; z < 220 && !pair; z += 6)
    for (let x = -220; x < 218; x += 4) {
      const a = { x, z },
        b = { x: x + 4, z }
      if (
        tile(map.city, a) !== tile(map.city, b) &&
        map.visible(a, b, 0, 0, 0.58) &&
        Math.hypot(map.street(x, z).x - x, map.street(x, z).z - z) < 1
      ) {
        pair = [a, b]
        break
      }
    }
  assert.ok(pair)
  const member = g.squad[2],
    goal = ownMark({ ...g, player: member })
  Object.assign(member, pair[0], { yaw: -Math.PI / 2 })
  for (let i = 0; i < 100 && tile(map.city, member) === tile(map.city, pair[0]); i++)
    teamStep(g, [{}, {}, { forward: 1, yaw: -Math.PI / 2 }])
  assert.equal(tile(map.city, member), tile(map.city, pair[1]))
  assert.deepEqual(ownMark({ ...g, player: member }), goal)
  assert.equal(ownMark({ ...g, player: g.squad[1] }), undefined)
  assert.ok(rendezvous(g, g.squad[0], { act: 'clear', seq: 1 }))
  assert.equal(g.earth.mark, undefined)
  assert.equal(g.earth.seq, 2)
})
test('Film d’eau · saturation et drainage indépendants de la cadence', () => {
  const water = (hz) => {
    const w = { rain: 1 }
    for (let i = 0; i < hz * 15; i++) soak(w, 1 / hz)
    assert.ok(w.film > 0.8 && w.film < 1)
    w.rain = 0
    soak(w, 1)
    assert.ok(streetWater(w) > 0.7)
    soak(w, 120)
    assert.ok(streetWater(w) < 0.02)
    return w.film
  }
  assert.ok(Math.abs(water(30) - water(120)) < 1e-8)
})
test('Rideaux · lumière, réflexion du son, mémoire locale et séparation des modes', () => {
  const p = profile(),
    g = createGame({ hooks: fieldHooks(p.base), seed: 6 })
  deploy(g)
  land(g)
  const b = workshops[0]
  Object.assign(g.player, { x: b.x, z: b.z, y: 0 })
  const north = g.destructibles.find((c) => c.kind === 'garage' && c.x === b.x && c.z === b.doors[0].z)
  const echo = reverbSend(g)
  assert.equal(aperture(g, b, -1), 0)
  north.changed = g.time
  north.open = true
  g.time += 0.275
  assert.ok(Math.abs(aperture(g, b, -1) - 0.5) < 0.001)
  g.time += 0.275
  assert.ok(reverbSend(g) < echo)
  const src = { type: 'enemyShot', x: b.x, z: b.z - 1, y: 6 }
  assert.match(caption(g, src), /au-dessus/)
  assert.ok(acousticPath(g, src).reflection > 0)
  g.outcome = 'extracted'
  record(p, g)
  const base = profile(JSON.parse(JSON.stringify(p))).base
  assert.deepEqual(legacyDoors({ arbitrary: true }), {})
  for (const mode of ['classic', 'hardcore', 'coop']) {
    const next = createGame({ mode, hooks: fieldHooks(base) })
    assert.equal(aperture(next, b, -1), Number(mode === 'classic'))
  }
})
test('Cordon · ancrage, contact et amortissement à 60 Hz', () => {
  const c = suspend(0, 3.04, 0)
  const anchor = c[0].now.clone()
  for (let i = 0; i < 30; i++) swing(c, 0, [{ x: 0.08, z: 0.05 }])
  assert.ok(c.at(-1).now.x < -0.2)
  for (let i = 0; i < 960; i++) swing(c, 0, [])
  assert.deepEqual(c[0].now, anchor)
  assert.ok(Math.abs(c.at(-1).now.x) < 0.02)
  for (let i = 1; i < c.length; i++) assert.ok(Math.abs(c[i].now.distanceTo(c[i - 1].now) - 0.185) < 0.008)
})
test('Dead Identity · itinéraire borné aux derniers mètres et entrées falsifiées ignorées', () => {
  const g = createGame({ seed: 5 })
  deploy(g)
  land(g)
  g.actors = []
  for (let i = 0; i < 17; i++) {
    Object.assign(g.player, { x: -28 + i * 3.2, z: 0 })
    step(g, {}, 1 / 60)
  }
  g.player.loot = 64
  g.player.armor = 0
  g.player.hp = 0
  step(g, {}, 1 / 60)
  const saved = lastBag(g)
  assert.equal(saved.spent, true)
  assert.equal(saved.route.length, 12)
  assert.deepEqual(
    readIdentity({
      ...saved,
      route: [
        [NaN, 0],
        [110, 0],
      ],
    }).route,
    [],
  )
})

import { battleJournal, patrolTarget, readBattle } from '../src/relay-aftermath.mjs'
for (const victory of [true, false])
  test(
    'Poste central · ' + (victory ? 'tenir le fret' : 'copier en silence') + ', récompense après extraction',
    () => {
      const p = profile(),
        g = createGame({ mode: 'factions' })
      deploy(g)
      land(g)
      const ally = g.actors.find((a) => a.side === 1)
      ally.hp = 0
      g.outcome = victory ? 'victory' : 'dead'
      record(p, g)
      const data = profile(JSON.parse(JSON.stringify(p)))
      assert.equal(data.battle.alive, 2)
      assert.match(battleJournal(data.battle), /R7/)
      assert.equal(readBattle({ result: 'bad' }), null)
      const follow = createGame({ mode: 'classic', seed: 543, hooks: fieldHooks(data.base, data.battle) })
      deploy(follow)
      land(follow)
      const q = follow.followup
      const tick = (use = false) => {
        follow.actors = []
        step(follow, { use }, 1 / 60)
      }
      const use = () => {
        Object.assign(follow.player, patrolTarget(follow))
        tick(true)
      }
      use()
      assert.equal(q.stage, 1)
      use()
      assert.ok(q.running)
      for (let i = 0; i < 60; i++) tick()
      if (victory) {
        follow.player.z += 7
        tick()
        assert.equal(q.running, false)
        use()
        assert.ok(follow.noise)
      } else {
        follow.noise = { ...patrolTarget(follow), until: follow.time + 0.5 }
        tick()
        assert.equal(q.progress, 0)
      }
      for (let i = 0; i < 520; i++) tick()
      assert.equal(q.stage, 2)
      assert.equal(patrolTarget(follow), undefined)
      assert.equal(data.battle.done, false)
      follow.outcome = 'extracted'
      record(data, follow)
      assert.equal(data.battle.done, true)
      const final = data.credits
      record(data, follow)
      assert.equal(data.credits, final)
      assert.match(battleJournal(data.battle), /75 CR versés/)
    },
  )
