import test from 'node:test'
import assert from 'node:assert/strict'
import { createWeapon } from '../src/models-weapons.mjs'
import { flightGrip } from '../src/models-gloves.mjs'
import { Vector3 } from 'three'

test('La détente bouge à la visée et au tir, puis l’index s’allonge au repos', () => {
  for (const id of ['rifle', 'silex', 'narval']) {
    const gun = createWeapon(id)
    const hand = gun.getObjectByName('firing-hand')
    const flex = (t, ammo, opts = {}) => {
      gun.userData.animate({ time: t, ammo, ...opts })
      return hand.morphTargetInfluences[0]
    }
    assert.equal(flex(0, 5), 0)
    assert.ok(flex(0.1, 5, { aim: 1 }) > 0.7)
    assert.equal(flex(0.15, 4), 1)
    assert.equal(flex(0.25, 4, { sprint: 1 }), 0)
    assert.equal(flex(0.35, 4), 0)
    const delta = hand.geometry.morphAttributes.position[0]
    assert.ok(Math.min(...delta.array) < -0.03)
    assert.ok(delta.array.every(Number.isFinite))
    gun.userData.dispose()
  }
})

test('Aux deux mains HALO, les doigts passent derrière la commande et la relâchent sans dériver', () => {
  const v = new Vector3()
  for (const sign of [-1, 1]) {
    const rig = flightGrip(sign)
    const fingers = rig.getObjectByName('Doigts HALO')
    const brake = rig.getObjectByName('Commande de frein')
    const pose = (q) => {
      rig.userData.hold(q)
      let lowest = 0,
        front = 0
      for (let i = 0; i < fingers.geometry.attributes.position.count; i++) {
        fingers.getVertexPosition(i, v)
        lowest = Math.min(lowest, v.y)
        front = Math.min(front, v.z)
      }
      return { lowest, front }
    }
    const open = pose(0)
    assert.ok(!brake.visible && open.front < -0.13)
    for (const fps of [30, 60, 120]) {
      let prior = 0
      for (let i = 0; i <= fps; i++) {
        rig.userData.hold(i / fps)
        const flex = fingers.morphTargetInfluences[0]
        assert.ok(flex >= prior && flex <= 1)
        prior = flex
      }
      const closed = pose(1)
      assert.ok(brake.visible && closed.lowest < -0.05 && closed.front > -0.11, JSON.stringify(closed))
      assert.deepEqual(pose(0), open)
    }
  }
})
