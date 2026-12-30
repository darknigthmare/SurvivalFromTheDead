import assert from 'node:assert/strict'
import test from 'node:test'
import { createActor, createWeapon, createCrate } from '../src/models.mjs'

function checkPose(object, pose) {
  object.userData.animate(pose)
  object.updateMatrixWorld(true)
  object.traverse((part) => {
    assert.ok(part.matrixWorld.elements.every(Number.isFinite), part.name)
  })
}

function checkMesh(object) {
  let vertices = 0
  object.traverse((part) => {
    if (!part.isMesh) return
    const attributes = part.geometry.attributes
    vertices += attributes.position.count
    for (const [key, attr] of Object.entries(attributes)) {
      assert.equal(attr.count, attributes.position.count, key)
      assert.ok(attr.array.every(Number.isFinite), key)
    }
  })
  assert.ok(vertices > 0)
}

test('les acteurs proches et lointains partagent une pose et des coordonnées de texture valides', () => {
  for (const kind of ['player', 'rival', 'walker', 'runner', 'brute']) {
    const actor = createActor(kind, 3)
    checkMesh(actor)
    const lod = actor.children.find((part) => part.isLOD)
    const near = lod.getObjectForDistance(1)
    const far = lod.getObjectForDistance(50)
    assert.equal(far.skeleton, near.skeleton)
    assert.ok(far.geometry.attributes.position.count < near.geometry.attributes.position.count)
    for (const mesh of [near, far]) {
      const { uv, skinIndex } = mesh.geometry.attributes
      assert.ok(uv.array.every((value) => value >= 0 && value <= 1))
      assert.ok(skinIndex.array.every((index) => index < mesh.skeleton.bones.length))
    }
    checkPose(actor, { time: 12, speed: 4, attack: 0.9, hit: 0.4 })
    checkPose(actor, { time: 14, dead: 1 })
    actor.userData.dispose()
  }
})

test('armes et caisses restent valides au changement de pose et de format d’écran', () => {
  for (const id of ['rifle', 'smg', 'shotgun']) {
    const weapon = createWeapon(id)
    checkMesh(weapon)
    checkPose(weapon, { time: 0.5, aim: 1, recoil: 0.8, aspect: 16 / 9, ammo: 3 })
    checkPose(weapon, { time: 3, reload: 0.5, aspect: 9 / 16, ammo: 0 })
  }
  for (const kind of ['medical', 'treasure', 'supply', 'ammo']) checkMesh(createCrate(kind))
})
