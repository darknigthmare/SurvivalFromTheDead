import test from 'node:test'
import assert from 'node:assert/strict'
import { RenderBudget } from '../src/render-budget.mjs'
import { medium } from '../src/airlight.mjs'
import { profile } from '../src/profile.mjs'
import { compareCrowds } from '../scripts/compare-crowds.mjs'

test('Le budget tolère les à-coups isolés et remonte avec deux fenêtres fluides', () => {
  const b = new RenderBudget()
  let scale = 1
  const batch = (dt, n = 60, q = 'auto') => {
    for (let i = 0; i < n; i++) scale = b.sample(scale, dt, q)
    return scale
  }
  batch(0.2, 4)
  assert.equal(batch(0.016, 56), 1)
  batch(0.042, 9)
  assert.equal(batch(0.016, 51), 0.9)
  assert.equal(batch(0.016), 0.9)
  assert.equal(batch(0.016), 0.96)
  assert.equal(batch(0.06, 300, 'high'), 0.96)
  assert.equal(batch(0.06, 300), 0.5)
  assert.equal(batch(0.016, 600, 'low'), 0.5)
  assert.equal(batch(0.016, 1200), 1)
})

test('Un espace couvert coupe la brume et le choix volumétrique survit à la sauvegarde', () => {
  assert.ok(profile().settings.volumetric)
  assert.equal(profile({ settings: { volumetric: false } }).settings.volumetric, false)
  for (const scene of [
    { phase: 'ground', vault: {} },
    { phase: 'plane', intro: 3 },
    { phase: 'paris', paris: { below: true } },
    { phase: 'tokyo', tokyo: { journey: 1 } },
    { phase: 'earth', manhattan: { room: 'lab' } },
    { phase: 'metro' },
  ])
    assert.equal(medium(scene), null)
  for (const phase of ['plane', 'tokyo', 'paris', 'earth', 'ground', 'alps'])
    assert.ok(medium({ time: 7, phase }).every(Number.isFinite))
  assert.ok(medium({ phase: 'ground', weather: { rain: 1 } })[0] > medium({ phase: 'ground' })[0])
})

test('Le travelling exige 3 × 30 rendus par carte et refuse une foule ou un autre millésime', () => {
  const input = [1, 2, 3].map((i) => ({
    renderer: 'fixture-' + i,
    software: false,
    quality: 'low',
    resolution: [528, 297],
    scene: 'port-track-v16',
    actors: 0,
    browser: 'test',
    webgl: 'test',
    runs: [1, 2, 3].map((p95) => ({ fenceMs: { n: 30, p95 } })),
  }))
  assert.equal(compareCrowds(input)[0].medianOfP95, 2)
  input[1].actors = 112
  assert.throws(() => compareCrowds(input))
  input[1].scene = 'port-112-v15'
  assert.throws(() => compareCrowds(input))
  input[1].scene = 'port-track-v16'
  input[1].actors = 0
  input[1].runs[2].fenceMs.n = 29
  assert.throws(() => compareCrowds(input))
})

test('un écran dense gagne en netteté sans dépasser son plafond, puis redescend sous la charge', () => {
  const b = new RenderBudget()
  let scale = 1
  for (let i = 0; i < 60 * 40; i++) scale = b.sample(scale, 1 / 60, 'auto', 1.5)
  assert.equal(scale, 1.5)
  for (let i = 0; i < 60; i++) scale = b.sample(scale, 1 / 20, 'auto', 1.5)
  assert.ok(scale < 1.4)
  let standard = 1
  for (let i = 0; i < 60 * 10; i++) standard = b.sample(standard, 1 / 60, 'auto')
  assert.equal(standard, 1)
})
