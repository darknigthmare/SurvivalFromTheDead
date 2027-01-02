import test from 'node:test'
import assert from 'node:assert/strict'
import { kits, play, summary } from '../scripts/balance.mjs'
import { weapons } from '../src/weapon-catalog.mjs'

test('Banc · chaque arme du catalogue appartient à un seul lot', () => {
  const guns = kits.filter((k) => !k.throws && !k.blades).flatMap((k) => k.guns)
  assert.deepEqual([...guns].sort(), Object.keys(weapons).sort())
})
test('Banc · un lot change le résultat, et la même partie se rejoue', () => {
  const kit = { name: 'Doubles canons', gun: 'tromblon' }
  const one = play(1000, 'east', 'regular', kit)
  assert.deepEqual(one, play(1000, 'east', 'regular', kit))
  assert.equal(one.plan, 'Doubles canons')
  const bare = play(1000, 'east', 'regular', { name: 'Contact seul', gun: 'rifle', blade: 'hachette' })
  assert.notDeepEqual(bare, { ...one, plan: bare.plan })
  assert.equal(summary([one], ['Doubles canons'])['Doubles canons'].parties, 1)
})
