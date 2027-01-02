import test from 'node:test'
import assert from 'node:assert/strict'
import { play, summary } from '../scripts/balance.mjs'
import { createGame, deploy, land, step } from '../src/simulation.mjs'

test('Banc · une même partie robot se rejoue à l’identique', () => {
  assert.deepEqual(play(1000, 'west'), play(1000, 'west'))
})

test('Banc · le Quai Nord est court et peu payé, une piste paie davantage', () => {
  const quay = play(1000, 'quay')
  assert.equal(quay.outcome, 'extracted')
  assert.ok(quay.seconds < 40)
  const all = [1000, 8919, 16838, 24757].map((seed) => play(seed, 'east'))
  const { east } = summary([quay, ...all])
  assert.ok(east.gain_sorti > quay.gain * 3)
  assert.equal(east.parties, 4)
})

test('Banc · un joueur immobile ne gagne plus parce que les rivaux meurent seuls', () => {
  for (const seed of [1000, 8919]) {
    const g = createGame({ mode: 'classic', seed })
    deploy(g)
    land(g)
    for (let i = 0; i < 60 * 100 && g.phase === 'ground'; i++) {
      g.player.hp = g.player.armor = 100
      g.player.infection = 0
      step(g, { forward: 0, right: 0 }, 1 / 60)
    }
    assert.notEqual(g.outcome, 'victory')
  }
})
