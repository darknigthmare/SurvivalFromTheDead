import test from 'node:test'
import assert from 'node:assert/strict'
import { compareCrowds } from '../scripts/compare-crowds.mjs'

test('Le rapport de foule rejette une machine manquante, dupliquée ou logicielle et les séries incompatibles', () => {
  const mock = (name, patch) => ({
    renderer: 'fixture-' + name,
    software: false,
    quality: 'low',
    resolution: [528, 297],
    scene: 'port-112-v15',
    actors: 112,
    browser: 'test',
    webgl: 'test',
    runs: [26, 30, 39].map((p95) => ({ fenceMs: { n: 15, p95 } })),
    ...patch,
  })
  const pair = [mock(1), mock(2)]
  assert.throws(() => compareCrowds(pair))
  for (const patch of [
    { renderer: 'fixture-1' },
    { renderer: 'SwiftShader' },
    { software: true },
    { browser: 'other' },
    { quality: 'high' },
    { runs: [] },
  ]) {
    assert.throws(() => compareCrowds([...pair, mock(3, patch)]))
  }
  const [row] = compareCrowds([...pair, mock(3)])
  assert.equal(row.medianOfP95, 30)
  assert.equal(row.within33ms, false)
  assert.equal(row.gpuP95, null)
})

import { summarize, population } from '../scripts/port-meter.mjs'
test('Foule 0.17 · placement et conservation des échantillons externes', () => {
  const g = { player: {}, actors: [] }
  population(g, (_, kind, pos) => {
    const actor = { kind, ...pos }
    g.actors.push(actor)
    return actor
  })
  assert.equal(g.actors.length, 112)
  assert.equal(new Set(g.actors.map((x) => x.kind)).size, 8)
  const series = (name, walk = false, missing = 0) => {
    const frames = walk ? 30 : 15
    return summarize(
      {
        quality: 'low',
        renderer: name,
        webgl: 'WebGL 2',
        browser: 'test',
        resolution: [528, 297],
        actors: walk ? 0 : g.actors.length,
        timer: Array(frames * 3 - missing).fill(3.2),
        runs: [1, 2, 3].map(() => Array.from({ length: frames }, (_, i) => [1, i + 1, 60, 78000])),
      },
      walk,
    )
  }
  const fixed = series('periph-0'),
    trip = series('periph-1', true)
  assert.equal(fixed.scene, 'port-112-v17')
  assert.equal(trip.scene, 'port-track-v17')
  assert.equal(fixed.runs[1].fenceMs.n, 15)
  assert.equal(trip.runs[2].fenceMs.p95, 29)
  assert.equal(trip.gpuMs.n, 90)
  assert.equal(series('SwiftShader').gpuMs, null)
  assert.equal(series('periph-1', true, 1).gpuMs, null)
  assert.throws(() => compareCrowds([fixed, trip, series('periph-2')]))
  const table = compareCrowds([fixed, series('periph-2'), series('periph-1')])
  assert.equal(table[2].gpuP95, 3.2)
  assert.equal(table[0].within33ms, true)
})
