import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { clear, distance, move } from '../src/sim-space.mjs'
import { readField } from '../src/field-report.mjs'
import { wardLayout, extent, wardWater } from '../src/tokyo-layout.mjs'
import { enterWard, wardChoices } from '../src/tokyo-ward.mjs'

function arrive(route) {
  const g = createGame({ mode: 'tokyo', seed: 42 })
  deploy(g)
  land(g)
  Object.assign(g.tokyo, {
    radio: true,
    power: 'B',
    called: 0,
    signal: true,
    journey: { stage: 'arrival', route },
  })
  const { player, match, raid } = g
  Object.assign(player, { hp: 74, reserve: 2, ammo: 5, medkits: 0, loot: 470, armor: 14 })
  enterWard(g)
  assert.equal(g.player, player)
  assert.equal(g.raid, raid)
  assert.equal(g.match, match)
  assert.deepEqual(
    [player.hp, player.reserve, player.ammo, player.medkits, player.loot, player.armor],
    [74, 2, 5, 0, 470, 14],
  )
  return g
}
function frames(g, n) {
  for (let i = 0; i < n; ++i) {
    g.actors = []
    step(g, {}, 1 / 60)
  }
}
function use(g, post) {
  Object.assign(g.player, { x: post.x, z: post.z })
  g.actors = []
  step(g, { use: true }, 1 / 60)
}
for (const route of ['R', 'S']) {
  const { posts, port, crossings } = wardLayout(route)
  const first = port ? 'J' : 'H'
  test('Tokyo ' + route + ' · limites, taille réelle, trois traversées et tir par-dessus le parapet', () => {
    const g = arrive(route)
    assert.ok(distance(posts.Y, posts.Z) > 980)
    const pos = (u, v) => (port ? { x: v, z: u } : { x: u, z: v })
    for (const bridge of crossings) {
      const x = bridge + 4
      assert.ok(clear(pos(x, -24), pos(x, 24), 0, 0, 0.4, g))
    }
    assert.ok(!clear(pos(70, -21), pos(70, 21), 0, 0, 0.36, g))
    assert.ok(clear(pos(70, -21), pos(70, 21), 1.6, 1.6, 0.02, g))
    const body = { ...pos(70, -21), radius: 0.33 }
    move(body, port ? 46 : 0, port ? 0 : 46, false, g)
    assert.ok((port ? body.x : body.z) < -17)
    assert.ok(g.baseSpace.solid(-extent - 0.01, 0))
    assert.ok(g.baseSpace.solid(0, extent + 0.01))
    for (const p of [...Object.values(posts), ...g.crates]) assert.ok(!g.baseSpace.solid(p.x, p.z, 0.4))
    if (port) assert.equal(g.actors.length, 3)
    else assert.equal(g.actors.length, 0)
  })
  test(
    'Tokyo ' + route + ' · canaux, détours consommables, embranchement irréversible et reprise en Z',
    () => {
      const g = arrive(route)
      const q = g.tokyo.ward,
        p = g.player
      const gps = (code) => readField(g, { diegetic: true }, 'ward' + code)
      assert.deepEqual(
        wardChoices(g).map((o) => o.code),
        [first, 'M', 'C'],
      )
      for (const id of ['M', 'C', first]) {
        assert.equal(gps(id).channel, 'ward' + id)
        assert.equal(gps(id).pointer.metres, Math.ceil(distance(p, posts[id])))
      }
      for (const id of ['Z', 'T', 'V', 'N']) use(g, posts[id])
      assert.equal(g.extraction, null)
      assert.equal(q.pass, null)
      assert.equal(p.loot, 470)
      for (const id of 'MCMC') use(g, posts[id])
      assert.equal(p.reserve, 50)
      assert.equal(p.medkits, 2)
      assert.equal(gps('M').channel, 'auto')
      use(g, posts[first])
      assert.equal(p.reserve, port ? 74 : 50)
      assert.equal(p.medkits, port ? 2 : 3)
      assert.deepEqual(
        wardChoices(g).map((o) => o.code),
        ['V', 'N'],
      )
      const loud = port
      const before = g.wave
      use(g, posts[loud ? 'V' : 'N'])
      assert.equal(g.wave, before + Number(loud))
      assert.equal(
        g.actors.some((a) => a.rally),
        loud,
      )
      use(g, posts[loud ? 'N' : 'V'])
      assert.equal(q.pass, loud ? 'V' : 'N')
      assert.equal(p.loot, 560 + (loud ? 0 : 90))
      assert.deepEqual(
        wardChoices(g).map((o) => o.code),
        ['T'],
      )
      use(g, posts.T)
      assert.equal(g.wave, before + Number(loud) * 2)
      use(g, posts.Z)
      const wave = g.wave
      assert.equal(g.actors.filter((a) => a.rally).length, port ? 6 : 4)
      frames(g, 301)
      assert.ok(g.extraction.progress > 0.6)
      p.x += 7
      frames(g, 1)
      assert.equal(g.extraction, null)
      use(g, posts.Z)
      assert.equal(g.wave, wave)
      frames(g, 479)
      assert.equal(g.outcome, null)
      frames(g, 1)
      assert.equal(g.outcome, 'extracted')
    },
  )
}

test('Tokyo · taches exclues du canal et du bassin, autorisées sur les ponts et les quais', () => {
  assert.equal(wardWater('R', 120, 5), true)
  assert.equal(wardWater('R', 0, 0), false)
  assert.equal(wardWater('R', 350, 0), false)
  assert.equal(wardWater('S', 0, 120), false)
  assert.equal(wardWater('S', -490, -521), true)
  assert.equal(wardWater('S', -490, -490), false)
  assert.equal(wardWater(undefined, 120, 5), false)
})
