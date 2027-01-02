import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { inflateSync } from 'three/examples/jsm/libs/fflate.module.js'
import archive from '../src/art/humans.mjs'
import { bones, kinds, pack, unpack } from '../src/humans.mjs'
import { bodyOf } from '../src/models-human.mjs'
import { createActor } from '../src/models.mjs'

const bodies = unpack(inflateSync(Uint8Array.from(atob(archive), (c) => c.charCodeAt(0))))

test('le format des corps restitue positions, poids et repères', () => {
  const mesh = {
    position: [0, 1.5, -0.25, 0.125, -2, 3, 1, 1, 1],
    normal: [0, 1, 0, 1, 0, 0, 0, 0, -1],
    uv: [0, 1, 0.5, 0.25, 1, 0],
    weights: [[[3, 0.75], [1, 0.25]], [[2, 1]], [[5, 0.5], [6, 0.3], [7, 0.2]]],
    kind: [1, 4, 8],
    shade: [1, 0.5, 0],
    index: [0, 1, 2, 2, 1, 0],
  }
  const { a } = unpack(pack({ a: { levels: [mesh], marks: { 1: 'repère' } } }))
  const [out] = a.levels
  assert.deepEqual([...out.position], mesh.position)
  assert.deepEqual([...out.index], mesh.index)
  assert.deepEqual([...out.kind], mesh.kind)
  assert.equal(out.owner[0], 3)
  assert.ok(Math.abs(out.weight[1] - 0.25) < 0.005)
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(out.weight.slice(4 * i, 4 * i + 4).reduce((x, y) => x + y) - 1) < 1e-6)
  assert.deepEqual(a.marks, { 1: 'repère' })
})

test('les corps cuits tiennent debout, à taille humaine, et chaque point a un os', () => {
  assert.ok(Object.keys(bodies).length >= 8)
  for (const [name, { levels }] of Object.entries(bodies)) {
    const [near, far] = levels
    assert.ok(near.index.length / 3 < 12500, name)
    assert.ok(far.index.length / 3 < 1900, name)
    for (const mesh of levels) {
      const heights = mesh.position.filter((_, i) => i % 3 === 1)
      assert.ok(Math.min(...heights) > -0.001 && Math.min(...heights) < 0.03, name)
      assert.ok(Math.max(...heights) > 1.7 && Math.max(...heights) < 1.82, name)
      assert.ok(mesh.index.every((i) => i < mesh.kind.length))
      assert.ok(mesh.owner.every((i) => i < bones.length))
      for (let i = 0; i < mesh.kind.length; i++) {
        const w = mesh.weight.slice(4 * i, 4 * i + 4)
        assert.ok(Math.abs(w[0] + w[1] + w[2] + w[3] - 1) < 1e-5)
        assert.ok(w[0] + 0.01 >= w[1] && w[1] + 0.01 >= w[2])
      }
    }
    // Les yeux restent là où le shader dessine l'iris.
    const eye = [0, 0, 0]
    let n = 0
    for (let i = 0; i < near.kind.length; i++)
      if (near.kind[i] === kinds.eye && near.position[3 * i] > 0) {
        for (let k = 0; k < 3; k++) eye[k] += near.position[3 * i + k]
        n++
      }
    assert.ok(Math.abs(eye[0] / n - 0.0329) < 0.004 && Math.abs(eye[1] / n - 1.638) < 0.004, name)
  }
})

test('la foule mélange les corps, un même identifiant garde le sien', () => {
  const seen = new Set(Array.from({ length: 30 }, (_, i) => bodyOf('walker', i)))
  assert.ok(seen.size >= 6)
  assert.equal(bodyOf('walker', 12), bodyOf('walker', 12))
  for (const kind of ['walker', 'brute', 'rival', 'passenger']) assert.ok(bodies[bodyOf(kind, 91)])
})

test('les mains du combattant se referment sur la poignée et sous le canon', () => {
  const actor = createActor('player')
  const mesh = actor.children.find((c) => c.isLOD).levels[0].object
  const { position, skinIndex, skinWeight } = mesh.geometry.attributes
  const { joints } = mesh.geometry.userData
  for (const s of [-1, 1]) {
    const id = joints.findIndex((j) => j.name === 'hand' + s)
    const centre = new Vector3()
    let n = 0
    for (let i = 0; i < position.count; i++)
      if (skinIndex.getX(i) === id && skinWeight.getX(i) > 0.9) {
        centre.add(new Vector3().fromBufferAttribute(position, i))
        n++
      }
    assert.ok(n > 60)
    assert.ok(centre.divideScalar(n).distanceTo(joints[id]) < 0.06, `${s} ${centre.distanceTo(joints[id])}`)
  }
  actor.userData.dispose()
})
