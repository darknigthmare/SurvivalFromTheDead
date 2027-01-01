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
