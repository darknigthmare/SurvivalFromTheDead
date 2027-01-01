import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, step, deploy, traceShot, weapons } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { wound } from '../src/sim-damage.mjs'
import { distance } from '../src/sim-space.mjs'

const dt = 1 / 60
function tick(g, n, input = {}) {
  for (let i = 0; i < n; i++) step(g, input, dt)
}
const create = (flight, seed = 1) => createGame({ flight, seed, halo: true, cinema: false })
const crew = (g) => [...g.actors, ...(g.flight?.passengers ?? [])]

test('NEX-13 · aucune personne supplémentaire après l’embarquement, même avec évacuation et alarme', () => {
  for (const flight of ['cargo', 'civil', 'aid'])
    for (let seed = 0; seed < 6; seed++) {
      const g = create(flight, seed)
      assert.equal(g.actors.length, flight === 'cargo' ? 2 : 1)
      const roster = new Map(crew(g).map((a) => [a.id, { x: a.x, z: a.z }]))
      assert.ok(g.actors.every((a) => a.rest && a.rise === 0))
      let raised = 0
      const limit = flight === 'cargo' ? 830 : 1820
      for (let i = 0; i < limit; i++) {
        const before = new Map(crew(g).map((a) => [a.id, { ...a }]))
        tick(g, 1)
        const live = crew(g)
        assert.equal(live.length, new Set(live.map((a) => a.id)).size)
        for (const a of live) {
          const b = before.get(a.id)
          assert.ok(b && roster.has(a.id), 'Identité absente du manifeste ' + a.id)
          if (a.kind !== b.kind) {
            raised++
            assert.equal(b.kind, 'passenger')
            assert.equal(a.rest, flight === 'aid' ? 'floor' : 'seat')
            assert.equal(distance(a, b), 0)
            assert.equal(a.y, flight === 'aid' ? 0.724 : 0)
          }
          if (a.rest) {
            assert.equal(a.attack, 0)
            assert.ok(!a.windup)
            assert.ok(a.rise >= 0 && a.rise < 1)
            assert.ok(distance(a, b) < 0.079)
          }
        }
      }
      assert.equal(raised, flight === 'cargo' ? 0 : 2)
    }
})
test('NEX-13 · plans d’ouverture, bruit, proximité, réveil sans bond et décès au repos', () => {
  for (const flight of ['cargo', 'civil', 'aid']) {
    const g = create(flight)
    const a = g.actors[0]
    const before = { ...a }
    g.intro = 5.4
    tick(g, 152)
    assert.equal(a.rise, 0)
    assert.equal(distance(a, before), 0)
    g.intro = 0
    tick(g, 26)
    assert.equal(a.rise, 0)
    g.noise = { x: 0, z: a.z + 2, radius: 14, until: g.time + 0.16 }
    tick(g, 27)
    assert.equal(a.bunk.trigger, 'tir')
    assert.ok(a.rise > 0.12 && a.rise < 0.33)
    const maxHeight = a.bunk.top
    let prev = { ...a }
    for (let i = 0; i < 184 && a.rest; i++) {
      tick(g, 1)
      assert.ok(distance(prev, a) < 0.066)
      assert.ok(Math.abs(a.height - prev.height) < 0.043)
      prev = { ...a }
    }
    assert.ok(!a.rest)
    assert.equal(a.height, maxHeight)
    assert.ok(!a.windup && a.cooldown > 0)
    const h = create(flight)
    const sleeper = h.actors[0]
    Object.assign(h.player, { x: 0, z: sleeper.z + 1 })
    tick(h, 2)
    assert.equal(sleeper.bunk.trigger, 'présence')
    assert.ok(sleeper.rise > 0)
    wound(h, h.player, sleeper, 500)
    tick(h, 36)
    assert.equal(sleeper.hp, 0)
    assert.ok(!sleeper.attack)
    const q = create(flight, 1)
    const target = q.actors[0]
    Object.assign(q.player, { x: 0, z: target.z + 0.32 })
    const pitch = Math.atan2(target.y + target.height * 0.83 - 1.6, distance(q.player, target))
    const yaw = Math.atan2(q.player.x - target.x, q.player.z - target.z)
    assert.equal(traceShot(q, yaw, pitch, weapons.rifle)?.hit, target)
  }
})

test('NEX-13 · aucune relève furtive à 11 secondes, un tir réveille aussi le corps sur la rampe', () => {
  const g = create('cargo')
  const ids = g.actors.map((a) => a.id)
  tick(g, 632)
  assert.ok(!g.actors[0].rest)
  assert.equal(g.actors[1].rise, 0)
  tick(g, 55)
  assert.ok(g.actors[1].rise > 0 && g.actors[1].rise < 0.5)
  assert.deepEqual(
    g.actors.map((a) => a.id),
    ids,
  )
  const h = create('cargo')
  tick(h, 1, { fire: true })
  assert.equal(h.actors[1].bunk.trigger, 'tir')
  assert.equal(h.actors[1].rest, 'floor')
})

test('NEX-13 · trame et reprise serveur pendant le redressement', () => {
  for (const flight of ['cargo', 'aid', 'civil']) {
    const g = createTeam(['rifle', 'smg'], 36, flight)
    provision(g, newBase(), [])
    teamStep(g, [{ fire: true }])
    for (let i = 0; i < 40; i++) teamStep(g)
    const frame = snapshot(g, 0)
    assert.ok(frame.actors[0].rest && frame.actors[0].rise > 0)
    const copy = decode(encode({ id: 'soute', g })).g
    for (let i = 0; i < 120; i++) {
      teamStep(g)
      teamStep(copy)
    }
    assert.deepEqual(snapshot(g, 0).actors, snapshot(copy, 0).actors)
    deploy(g)
    assert.equal(g.actors.length, 0)
  }
})
