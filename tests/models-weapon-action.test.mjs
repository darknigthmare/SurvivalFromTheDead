import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { tuned } from '../src/armory.mjs'
import { gunIds } from '../src/weapon-catalog.mjs'
import { createWeapon } from '../src/models-weapons.mjs'
import { createActor } from '../src/models-actors.mjs'
import { feedCurve } from '../src/models-motion.mjs'
import { gripAnchor, tubeEnd } from '../src/models-forge.mjs'

const socket = (o, x, y, z) => o.localToWorld(new Vector3(x, y, z))

test('Les 24 mains FPS relâchent la prise avant le rechargement et retrouvent la pose initiale', () => {
  for (const id of gunIds) {
    const s = tuned(id, { [id]: '000005100' })
    const g = createWeapon(id, s)
    const glove = g.getObjectByName('support-hand')
    const before = glove.position.clone()
    const delta = glove.geometry.morphAttributes.position[0]
    assert.equal(delta.count, glove.geometry.attributes.position.count)
    assert.ok(delta.array.every(Number.isFinite))
    assert.ok(
      delta.array.some((v) => Math.abs(v) > 0.02),
      id,
    )
    let peak = 0
    for (let i = 0; i <= 45; i++) {
      const t = i / 45
      g.userData.animate({ time: t * s.reload, ammo: 1, reload: t })
      g.updateMatrixWorld(true)
      assert.ok(glove.matrixWorld.elements.every(Number.isFinite))
      const weight = glove.morphTargetInfluences[0]
      peak = Math.max(peak, weight)
      assert.ok(weight >= 0 && weight <= 1)
    }
    assert.ok(peak >= 0.95, id)
    assert.equal(glove.morphTargetInfluences[0], 0)
    assert.ok(glove.position.distanceTo(before) < 1e-6)
    g.userData.dispose()
  }
})

test('Verticale, inclinée et butée gardent la paume sur leur axe au repos et libèrent le chargeur', () => {
  for (const k of [1, 2, 3]) {
    const spec = tuned('rifle', { rifle: `00000${k}000` })
    const gun = createWeapon('rifle', spec)
    const hand = gun.getObjectByName('support-hand')
    const palm = () => socket(hand, -0.046, -0.061, -0.211)
    const z = gripAnchor(spec, tubeEnd(spec)) + [0, 0, 0.031, 0.012][k]
    assert.ok(palm().distanceTo(socket(gun, -0.046, [-1, -0.095, -0.073, -0.073][k], z)) < 1e-6)
    gun.userData.animate({ time: 1, reload: 0.38, ammo: 1 })
    assert.ok(palm().distanceTo(socket(gun.getObjectByName('magazine'), -0.043, -0.119, -0.012)) < 1e-6)
    gun.userData.dispose()
  }
})

test('Bipied · ouverture à la visée stable, repli en marche et visée centrée à 30, 60 et 120 Hz', () => {
  const values = []
  for (const hz of [30, 60, 120]) {
    const g = createWeapon('cairn', tuned('cairn', { cairn: '000004100' }))
    const legs = g.getObjectByName('bipod')
    assert.equal(legs.rotation.x, 0)
    for (let i = 1; i <= hz; ++i) {
      g.userData.animate({ time: i / hz, aim: 1 })
      if (i === hz / 10) values.push(legs.rotation.x)
    }
    assert.ok(legs.rotation.x > 1.18)
    const aim = g.getObjectByName('reticle').getWorldPosition(new Vector3())
    assert.ok(Math.hypot(aim.x, aim.y) < 1e-6)
    for (let i = 1; i <= hz; ++i) g.userData.animate({ time: 1 + i / hz, speed: 3, aim: 1 })
    assert.ok(legs.rotation.x < 1e-5)
    g.userData.dispose()
  }
  assert.ok(Math.max(...values) - Math.min(...values) < 1e-6)
})

test('Rythmes de changement de chargeur et insertion de une à trois cartouches au fusil', () => {
  for (const [id, at] of [
    ['silex', 0.608],
    ['vigie', 0.635],
    ['cairn', 0.641],
    ['belvedere', 0.592],
    ['caire', 0.704],
  ]) {
    assert.ok(feedCurve(at, {}, tuned(id)).seat > 0.999)
  }
  const gun = tuned('shotgun')
  for (const missing of [1, 2, 3, 5]) {
    let count = 0,
      prior = 0
    for (let i = 0; i < 200; i++) {
      const { push } = feedCurve(i / 200, {}, gun, gun.mag - missing)
      if (push > 0.6 && prior <= 0.6) ++count
      prior = push
    }
    assert.equal(count, Math.min(3, missing))
  }
})

test('Portage en marche · le transfert de poids conserve les mains sur les deux poignées', () => {
  for (const carryPose of ['front', 'rear']) {
    const actor = createActor('player', 7)
    for (let frame = 0; frame < 100; ++frame) {
      const time = frame / 30
      actor.userData.animate({ carryPose, time, speed: 2.7 })
      for (const side of [-1, 1]) {
        const hand = actor.getObjectByName('hand' + side).getWorldPosition(new Vector3())
        const grip = new Vector3(
          side * 0.327,
          0.836 + 0.016 * Math.sin(time * 8.46),
          carryPose === 'front' ? 0.038 : -0.035,
        )
        assert.ok(hand.distanceTo(grip) < 0.035, [time, side, hand.toArray()].join(' / '))
      }
    }
    actor.userData.dispose()
  }
})
