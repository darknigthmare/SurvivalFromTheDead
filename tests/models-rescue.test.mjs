import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createRagdoll } from '../src/models-ragdoll.mjs'
import { rise, sites } from '../src/heights-layout.mjs'
import { createActor } from '../src/models.mjs'
import { contactHeight } from '../src/models-motion.mjs'

const time = 2.041
function rig(kind = 'walker') {
  const actor = createActor(kind, 1)
  const lod = actor.children.find((c) => c.isLOD)
  const [mesh, far] = lod.children
  const bones = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b]))
  function pose(state) {
    actor.userData.animate({ time, speed: 1.55, ...state })
    actor.updateMatrixWorld(true)
    for (const bone of mesh.skeleton.bones) assert.ok(bone.matrixWorld.elements.every(Number.isFinite))
  }
  return { actor, mesh, far, pose, at: (name) => bones[name].getWorldPosition(new Vector3()), bones }
}

test('la foule partage les détails de surface mais conserve des matériaux indépendants', () => {
  const a = rig().mesh.material,
    b = rig('player').mesh.material
  assert.notEqual(a, b)
  assert.equal(a.normalMap, b.normalMap)
  assert.ok(a.normalMap.generateMipmaps)
  assert.notEqual(a.aoMap, a.normalMap)
  assert.equal(a.aoMap, b.aoMap)
  assert.equal(a.roughnessMap, a.metalnessMap)
  assert.equal(a.roughnessMap, b.aoMap)
  assert.ok(a.aoMap.generateMipmaps)
  const { width, height, data } = a.aoMap.image
  assert.deepEqual([width, height], [576, 576])
  for (let i = 0; i < 3; i++) {
    const levels = new Set()
    for (let p = i; p < data.length; p += 4 * 43) levels.add(data[p])
    assert.ok(levels.size > 40)
  }
})

test('la découpe respecte les deux niveaux de détail et le second marcheur garde le maillage complet', () => {
  const a = rig(),
    other = rig()
  const impact = { x: 0.4, z: 0.7, side: -1, region: 'arm', force: 1 }
  const shot = { lost: 1, sever: 1, severAt: 2, impact }
  a.pose(shot)
  for (const key of ['mesh', 'far']) {
    const { geometry: g } = a[key],
      full = other[key].geometry
    assert.ok(g.index.count < full.index.count)
    assert.equal(g.attributes.position, full.attributes.position)
    const { joints } = g.userData
    const owners = new Set(Array.from(g.index.array, (i) => joints[g.attributes.skinIndex.getX(i)].name))
    assert.ok(!owners.has('elbow-1') && !owners.has('hand-1') && owners.has('elbow1'))
  }
  const part = a.actor.getObjectByName('fragment-elbow-1')
  assert.ok(part)
  assert.equal(part.geometry.index.count + a.mesh.geometry.index.count, other.mesh.geometry.index.count)
  const from = part.matrixWorld.clone()
  a.pose({ ...shot, time: 2.22 })
  assert.ok(!part.matrixWorld.equals(from))
  a.pose({ ...shot, time: 4.34 })
  assert.equal(a.actor.getObjectByName('fragment-elbow-1'), undefined)
  for (const lost of [1, 4, 8, 12, 16, 31]) {
    a.pose({ lost, time: 5 })
    for (const dead of [0.045, 0.65, 1]) {
      a.pose({ lost, dead, time: 5 + dead })
      assert.ok(Math.abs(contactHeight(a.mesh) - 0.001) < 0.00001)
    }
  }
  a.pose({})
  assert.equal(a.mesh.geometry, other.mesh.geometry)
  assert.equal(a.far.geometry, other.far.geometry)
})

test('les mains visent les deux poignées du brancard et la pose de combat revient après le dépôt', () => {
  const a = rig('player')
  const lift = 0.016 * Math.sin(time * 8.46)
  for (const [carryPose, z] of [
    ['front', -1.15],
    ['rear', 1.15],
  ]) {
    a.actor.position.z = z
    a.pose({ carryPose })
    for (const s of [-1, 1]) {
      const target = new Vector3(s * 0.327, 0.836 + lift, z + (z < 0 ? 0.038 : -0.035))
      const wrist = a.at('hand' + s)
      assert.ok(wrist.distanceTo(target) < 0.03, [wrist.toArray(), target.toArray()].join(' / '))
    }
  }
  a.actor.position.z = 0
  a.pose({ carryPose: 'stretcher' })
  const cot = a.actor.getObjectByName('brancard')
  assert.ok(cot.visible)
  assert.ok(Math.abs(a.at('hips').y - 0.965 - lift) < 0.001)
  assert.ok(a.at('head').z > 0.5 && a.at('ankle1').z < -0.5)
  a.pose({ carryPose: 'shouldered' })
  assert.ok(a.at('hips').y > 1.5 && a.at('hips').z > 0.18)
  assert.ok(!cot.visible)
  a.pose({ carryPose: 'shoulder' })
  assert.ok(a.at('hand1').y > 1.35 && a.at('hand-1').y > 1.35)
  assert.ok(a.bones.receiver.scale.x < 0.001)
  a.pose({})
  assert.equal(a.bones.receiver.scale.x, 1)
  assert.equal(a.bones.pack.scale.z, 1)
})

test('la réaction du thorax suit la direction du tir et le pied restant reprend la charge', () => {
  const a = rig()
  const hit = { hit: 1, lost: 4 }
  const impact = { x: 1, z: 0, region: 'torso', force: 1 }
  a.pose({ ...hit, impact })
  const first = a.bones.chest.rotation.z
  assert.ok(Math.abs(a.at('ankle1').y - 0.117) < 0.006)
  a.pose({ ...hit, impact: { ...impact, x: -1 } })
  assert.ok(a.bones.chest.rotation.z > first + 0.45)
  a.actor.rotation.y = Math.PI
  a.pose({ ...hit, impact })
  assert.ok(a.bones.chest.rotation.z > first + 0.45)
})

test('une chute rencontre la paroi du quai M2 ou le mur de la cave au bon niveau', () => {
  const estate = sites[0]
  for (const [phase, x, y, z] of [
    ['metro', 66.3, 0, 0],
    ['heights', estate.x + 11, -rise, estate.z],
  ]) {
    const { actor, mesh, bones } = rig()
    actor.position.set(x, y, z)
    const body = createRagdoll(mesh, bones, actor, {
      world: { phase },
      impact: { x: 1, z: 0, region: 'head' },
    })
    let reach = 0
    for (let frame = 1; frame <= 84; frame++) {
      body.pose(frame / 84)
      for (const point of Object.values(body.nodes)) reach = Math.max(reach, point.at.x + point.radius)
    }
    assert.ok(reach > 0.699 && reach < 0.70001, phase + ' ' + reach)
  }
})
