import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land } from '../src/simulation.mjs'
import { advanceFront, callFront } from '../src/sim-front.mjs'
import { wound } from '../src/sim-actors.mjs'
import { roadGate } from '../src/heights-transit.mjs'
import { portals } from '../src/heights-layout.mjs'
import { metroStops } from '../src/metro-layout.mjs'
import { ascend, descend } from '../src/metro.mjs'
import { roadPulse } from '../src/pursuit.mjs'
import { census } from '../src/distant-horde.mjs'

test('30 minutes de patrouilles dans les trois secteurs · aucune création ni perte dans les six colonnes', (t) => {
  const g = createGame({ mode: 'horde', seed: 1234 })
  deploy(g)
  land(g)
  g.wave = 3
  advanceFront(g)
  const audit = () => {
    const q = census(g)
    assert.equal(q.reserve, g.front.reserve)
    assert.equal(q.active, g.front.active)
    assert.equal(q.duplicates, 0)
    assert.equal(q.reserve + q.active + q.dead, 324)
    assert.ok(q.transit <= 8)
  }
  const player = g.player
  let transitions = 0,
    peak = 0,
    queue = 0
  const positions = (level) => JSON.stringify(level.actors.map((a) => [a.x, a.z]))
  for (let block = 0; block < 60; block++) {
    const way = portals[Math.floor(block / 4) % 2]
    const stop = metroStops[Math.floor(block / 4) % 2]
    switch (block % 4) {
      case 0:
        assert.equal(g.phase, 'ground')
        g.wave = 3
        callFront(g, 7)
        break
      case 1:
        Object.assign(player, { x: way.x, z: way.z })
        roadGate(g, { use: true })
        assert.equal(g.phase, 'heights')
        Object.assign(player, { x: 0, z: 0 })
        transitions++
        break
      case 2:
        Object.assign(player, { x: way.entry.x, z: way.entry.z })
        roadGate(g, { use: true })
        assert.equal(g.phase, 'ground')
        transitions++
        audit()
        descend(g, stop)
        transitions++
        break
      case 3:
        ascend(g, stop)
        transitions++
    }
    audit()
    const others = [g.subway, g.uplands, g.heights?.city, g.metro?.surface].filter(Boolean)
    const before = others.map(positions)
    for (let i = 0; i < 1800; i++) {
      g.time += 1 / 60
      g.phaseTime += 1 / 60
      roadPulse(g)
      if (g.phase === 'ground') advanceFront(g)
      if (i % 60 === 0) {
        peak = Math.max(peak, g.front.active)
        queue = Math.max(queue, g.pursuit?.queue.length ?? 0)
        audit()
      }
      if (i % 300 === 285) {
        const victim = g.actors.find((a) => a.hp && a.sector)
        if (victim) wound(g, g.player, victim, 5000)
        g.actors = g.actors.filter((a) => a.hp)
        audit()
      }
    }
    for (const [i, level] of others.entries())
      assert.notEqual(positions(level), before[i], g.phase + ' ' + block)
  }
  assert.equal(transitions, 60)
  assert.ok(g.front.eliminated > 30 && queue > 0)
  assert.equal(player.hp, 100)
  t.diagnostic(
    'A7 / M2 · ' +
      transitions +
      ' transitions, pic actif ' +
      peak +
      ', file ' +
      queue +
      ', bilan ' +
      JSON.stringify(census(g)),
  )
})
