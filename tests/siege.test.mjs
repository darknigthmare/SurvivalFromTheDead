import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step, EXTRACTION_TIME } from '../src/simulation.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { canExtract } from '../src/mission.mjs'
import { total } from '../src/horde-aggregate.mjs'

function checkPopulation(g) {
  const s = g.siege
  assert.equal(s.active, g.horde)
  assert.equal(s.active, g.actors.filter((a) => a.hp).length)
  assert.equal(total(s), s.population)
  assert.equal(
    s.reserve,
    s.groups.reduce((n, b) => n + b.count, 0),
  )
  assert.ok(g.actors.length <= g.actorBudget)
}

test('siège, trois vagues physiques sous budget puis huit secondes d’évacuation', () => {
  const g = createGame({ mode: 'siege', seed: 2, actorBudget: 32 })
  assert.equal(g.rivals, 0)
  deploy(g)
  land(g)
  const p = g.player
  const waves = new Set()
  const seen = new Set(g.actors.map((a) => a.id))
  const initial = g.siege.groups.map((b) => ({ ...b }))
  assert.equal(canExtract(g), false)
  let called
  for (let i = 0; i < 80 * 60 && !g.outcome; i++) {
    waves.add(g.wave)
    const nearest = g.actors
      .filter((a) => a.hp && clear(p, a, 1.6, a.y + a.height * 0.88, 0, g))
      .sort((a, b) => distance(a, p) - distance(b, p))[0]
    const input = {
      heal: p.hp < 55,
      use: Boolean(g.prompt),
      reload: p.ammo < 7 && (!nearest || distance(p, nearest) > 10),
    }
    const move = (i / 60 > 54 && p.z > -33) || p.z > -17
    if (nearest && distance(nearest, p) < 11) {
      p.yaw = Math.atan2(p.x - nearest.x, p.z - nearest.z)
      p.pitch = Math.atan2(nearest.y + nearest.height * 0.88 - 1.6, distance(nearest, p))
      input.fire = true
      if (move && !g.extraction) {
        input.forward = Math.cos(p.yaw)
        input.right = Math.sin(p.yaw)
      }
    } else {
      p.yaw = p.pitch = 0
      if (move && !g.extraction) {
        input.forward = 1
        input.sprint = true
      }
    }
    step(g, input, 1 / 60)
    if (g.extraction) called ??= i / 60
    if (i < 3599) assert.ok(!canExtract(g))
    for (const a of g.actors) {
      if (seen.has(a.id)) continue
      seen.add(a.id)
      assert.ok(distance(a, p) >= 15)
      const forward = (p.x - a.x) * Math.sin(p.yaw) + (p.z - a.z) * Math.cos(p.yaw)
      assert.ok(forward < 0 || !clear(p, a, 1.6, 2.1, 0, g))
    }
    if (i % 30 === 0) checkPopulation(g)
  }
  assert.ok(initial.some((b, i) => distance(b, g.siege.groups[i]) > 5))
  assert.ok(called >= 60)
  assert.deepEqual([...waves], [1, 2, 3])
  assert.equal(g.outcome, 'extracted')
  assert.ok(g.time >= 60 + EXTRACTION_TIME)
  assert.ok(g.siege.eliminated > g.actorBudget)
  checkPopulation(g)
})

test('les groupes distants ne causent aucun dégât et les budgets restent indépendants', () => {
  for (const budget of [16, 72, 112]) {
    const g = createGame({ mode: 'siege', seed: 17, actorBudget: budget })
    deploy(g)
    land(g)
    checkPopulation(g)
    for (let i = 0; i < 60; i++) step(g, {}, 1 / 60)
    assert.equal(g.player.hp, 100)
    assert.equal(g.player.infection, 0)
    assert.equal(g.actorBudget, budget)
    checkPopulation(g)
  }
})
