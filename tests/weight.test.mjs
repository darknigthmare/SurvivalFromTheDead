import test from 'node:test'
import assert from 'node:assert/strict'
import { weigh } from '../scripts/weight.mjs'

test('Poids · le budget signale chaque plafond dépassé, sans marge cachée', () => {
  const bytes = Buffer.alloc(1000, 'a')
  assert.deepEqual(weigh(bytes, { raw: 1000, gzip: 1000 }).over, [])
  assert.deepEqual(weigh(bytes, { raw: 999, gzip: 1 }).over, ['raw', 'gzip'])
})
