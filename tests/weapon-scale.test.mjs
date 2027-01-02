import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { createActor } from '../src/models-actors.mjs'
import { createWeapon } from '../src/models-weapons.mjs'
import { gunIds, isHandgun, isStockless, tuned } from '../src/armory.mjs'
import { factoryLength, lengthLabel } from '../src/weapon-scale.mjs'

const mm = (v) => Math.round(v * 1000)
const overall = (gun) => new Box3().setFromObject(gun, true).getSize(new Vector3()).z

// Only measure metal. In first person the firing glove shares the receiver's
// draw call, and effects, sleeves or a watch must not count as gun length.
function limits(gun) {
  const part = gun.getObjectByName('receiver')
  const { index, attributes } = part.geometry
  let front = Infinity,
    rear = -Infinity
  for (let i = 0; i < gun.userData.receiverIndices; i++) {
    const z = attributes.position.getZ(index.getX(i))
    front = Math.min(front, z)
    rear = Math.max(rear, z)
  }
  // Les canons d'un juxtaposé basculent : ils forment une pièce séparée.
  if (gun.userData.hinged) {
    const { array } = gun.getObjectByName('pump').geometry.attributes.position
    for (let i = 2; i < array.length; i += 3) front = Math.min(front, array[i])
  }
  return { front, rear }
}

test('Les 36 fiches mesurent les maillages de série au millimètre, en atelier, FPS et TPS', () => {
  assert.deepEqual(Object.keys(factoryLength).sort(), [...gunIds].sort())
  for (const id of gunIds) {
    const spec = tuned(id)
    const preview = createWeapon(id, spec, true)
    const fps = createWeapon(id, spec)
    const player = createActor('player', 0, spec)
    player.userData.animate({ time: 1 })
    const tps = player.getObjectByName('field-weapon')
    const length = factoryLength[id]
    assert.equal(mm(overall(preview)), length, id)
    for (const gun of [preview, fps, tps]) {
      const { front, rear } = limits(gun)
      const z = gun.getWorldScale(new Vector3()).z
      assert.equal(mm((rear - front) * z), length, id)
      assert.ok(Math.abs(gun.userData.tip - front) < 0.00001, id)
    }
    const wrist = player.getObjectByName('hand1').getWorldPosition(new Vector3())
    const handle = tps.localToWorld(new Vector3(0, -0.11, 0.109))
    assert.ok(wrist.distanceTo(handle) < 0.002, id)
    if (!isHandgun(spec) && !isStockless(spec))
      assert.ok(Math.abs(tps.parent.position.z + tps.position.z + limits(tps).rear + 0.046) < 0.001, id)
    preview.userData.dispose()
    fps.userData.dispose()
    player.userData.dispose()
  }
  assert.equal(lengthLabel(factoryLength.fario), '0,171 m')
})

test('Un montage équipé conserve ses proportions, la visée, le laser et la flamme dans les trois vues', () => {
  for (const [id, expected] of [
    ['silex', 332],
    ['fario', 304],
    ['maures', 416],
    ['rifle', 1208],
    ['nacre', 984],
  ]) {
    const spec = tuned(id, { [id]: '210005502' })
    const bench = createWeapon(id, spec, true)
    const gun = createWeapon(id, spec)
    const rival = createActor('rival', 1, spec)
    rival.userData.animate({ time: 1 })
    const tps = rival.getObjectByName('field-weapon')
    assert.equal(mm(overall(bench)), expected, id)
    assert.deepEqual(limits(gun), limits(bench))
    assert.deepEqual(limits(tps), limits(bench))
    assert.deepEqual(gun.userData.laserSocket, bench.userData.laserSocket)
    const socket = new Vector3(...gun.userData.laserSocket)
    assert.ok(new Box3().setFromObject(bench, true).containsPoint(socket))
    assert.deepEqual(tps.userData.laserSocket, bench.userData.laserSocket)
    gun.userData.animate({ time: 1, aim: 1 })
    const dot = gun.getObjectByName('reticle').getWorldPosition(new Vector3())
    assert.ok(Math.hypot(dot.x, dot.y) < 1e-6, id)
    const flash = gun.getObjectByName('muzzle-flash')
    assert.ok(Math.abs(limits(gun).front - flash.position.z) < 1e-6, id)
    assert.equal(flash.position.y, gun.userData.bore)
    gun.userData.animate({ time: 1.04, recoil: 1, ammo: 2 })
    const shell = gun.getObjectByName('spent-case')
    assert.ok(shell.visible, id)
    if (spec.family === 'pistol') {
      assert.ok(Math.abs(shell.position.y - gun.userData.bore) < 0.007, id)
      assert.ok(shell.position.z > 0.05 && shell.position.z < 0.06, id)
      assert.equal(mm(new Box3().setFromObject(shell, true).getSize(new Vector3()).y), 23, id)
    }
    gun.userData.animate({ time: 1.25, ammo: 2 })
    assert.equal(shell.visible, false, id)
    gun.userData.dispose()
    bench.userData.dispose()
    rival.userData.dispose()
  }
})

test('Une crosse ou un accessoire placé devant la bouche peut changer la longueur totale', () => {
  const length = (id, code) => {
    const gun = createWeapon(id, tuned(id, { [id]: code }), true)
    const result = mm(overall(gun))
    gun.userData.dispose()
    return result
  }
  assert.equal(length('rifle', '00020'), 900)
  assert.equal(length('rifle', '01000'), 1113)
  assert.equal(length('fario', '000000500'), 192)
  assert.equal(length('rifle', '000000500'), 959)
})
