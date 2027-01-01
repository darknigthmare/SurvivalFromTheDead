import assert from 'node:assert/strict'
import { test } from 'node:test'
import { linkPose, displayPose } from '../src/infected-view.mjs'

test('Le pas et le réveil en ligne partagent leur horloge sans prédiction', () => {
  const body = { kind: 'walker', x: 0, y: 0, z: -2, rise: 0.2, rest: 'seat' }
  const next = { ...body, x: 0.12, y: 0.032, rise: 0.3 }
  linkPose(body, next, 1, 1.08, 500)
  Object.assign(body, next)
  const half = displayPose(body, 540)
  assert.equal(half.x, 0.06)
  assert.equal(half.time, 1.04)
  assert.equal(half.rise, 0.25)
  assert.equal(half.y, 0.016)
  assert.deepEqual(body, next)
  linkPose(body, { ...next, x: 0.16 }, 1.08, 1.14, 540)
  body.x = 0.16
  assert.equal(displayPose(body, 540).x, 0.06)
  assert.equal(displayPose(body, 2400).x, 0.16)
  assert.equal(displayPose(body, 2400).time, 1.14)
  for (const skip of [{ hit: 1 }, { dead: 1 }, { rest: null }, { x: 8 }, { attack: 1 }]) {
    linkPose(body, { ...body, ...skip }, 1.14, 1.2, 2500)
    assert.equal(displayPose(body, 2530), null)
  }
})

test('Un coureur ne prend pas plus de 24 cm de retard et un retour en arrière coupe le lissage', () => {
  const a = { kind: 'runner', x: 0, y: 0, z: 0 }
  linkPose(a, { ...a, x: 0.56 }, 1, 1.12, 0)
  a.x = 0.56
  assert.ok(a.x - displayPose(a, 0).x <= 0.24)
  linkPose(a, a, 1.12, 0, 20)
  assert.equal(displayPose(a, 20), null)
})
