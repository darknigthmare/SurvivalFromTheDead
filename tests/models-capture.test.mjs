import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { walkCapture, jumpCapture } from '../src/models-capture.mjs'
import { createActor } from '../src/models-actors.mjs'

const trace = () => new Float32Array(10)
const maxDelta = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])))
test('Les quatre foulées ont des accents différents et se rejoignent sans rupture', () => {
  const poses = [0, 1, 2, 3].map((i) => walkCapture(i, trace()))
  for (let i = 1; i < 4; i++) assert.ok(maxDelta(poses[0], poses[i]) > 0.08)
  assert.deepEqual(walkCapture(4, trace()), poses[0])
  assert.ok(maxDelta(walkCapture(4 - 0.0001, trace()), poses[0]) < 0.008)
  const out = trace()
  for (let i = -1; i <= 128; i++) {
    const pose = walkCapture(i / 32, out)
    assert.equal(pose, out)
    assert.ok(pose.every((v) => Number.isFinite(v) && Math.abs(v) < 2.9))
  }
})

test('Un saut ramène les deux pieds de l’arrière vers l’avant et laisse le palier stable', () => {
  const rise = jumpCapture(3.2, trace())
  const fall = jumpCapture(-3.2, trace())
  for (const z of [5, 8]) {
    assert.ok(rise[z] > 0.19)
    assert.ok(fall[z] < -0.2)
  }
  assert.deepEqual(jumpCapture(99, trace()), jumpCapture(5.2, trace()))
  assert.deepEqual(jumpCapture(-99, trace()), jumpCapture(-5.2, trace()))
  const actor = createActor('player', 0)
  const place = (pose) => {
    actor.userData.animate({ time: 0.5, ...pose })
    return actor.getObjectByName('ankle1').getWorldPosition(new Vector3())
  }
  assert.ok(place({ y: 0.6, vy: 3.2 }).z - place({ y: 0.6, vy: -3.2 }).z > 0.4)
  assert.deepEqual(place({ y: 0, vy: 0 }), place({ y: 3, vy: 0, jumpHeight: 0 }))
  actor.userData.dispose()
})

test('La pose supérieure suit la cadence à plusieurs fréquences de rendu', () => {
  const sample = (hz) => {
    const actor = createActor('walker', 1)
    actor.userData.animate({ time: 1, speed: 1.75 })
    for (let i = 1; i <= hz; i++) actor.userData.animate({ time: 1 + i / hz, speed: 1.75 })
    const hand = actor.getObjectByName('hand1').getWorldPosition(new Vector3())
    actor.userData.dispose()
    return hand
  }
  const sixty = sample(60)
  assert.ok(sample(10).distanceTo(sixty) < 1e-5)
  assert.ok(sample(24).distanceTo(sixty) < 1e-5)
})

test('Les deux passages enregistrés ont le même appui de boucle avec des épaules distinctes', () => {
  let distance = 0
  for (let i = 0; i < 128; i++) {
    const a = walkCapture(i / 32, trace()),
      b = walkCapture(i / 32, trace(), 1),
      c = walkCapture(i / 32, trace(), 0.5)
    assert.ok(b.every((v) => Number.isFinite(v) && Math.abs(v) < 2.9))
    assert.ok(c.every((v, k) => Math.abs(v - (a[k] + b[k]) * 0.5) < 1e-6))
    distance += Math.abs(a[4] - b[4]) + Math.abs(a[7] - b[7])
  }
  assert.ok(distance > 28)
  for (const fraction of [0.25, 0.5, 0.75, 1])
    assert.ok(maxDelta(walkCapture(3.9999, trace(), fraction), walkCapture(0, trace(), fraction)) < 0.003)
})
