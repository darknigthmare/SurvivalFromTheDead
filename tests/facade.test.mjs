import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { building } from '../src/city-blocks.mjs'
import { depth, opening } from '../src/city-facade.mjs'
import { detail } from '../src/smoothing.mjs'
import { batch } from '../src/world-batch.mjs'

const house = { x: 0, z: 0, w: 12, d: 9, h: 12, style: 1 }
function raise(fine) {
  const before = detail.fine
  detail.fine = fine
  try {
    const group = new Group(),
      b = batch(group, {})
    building(b, house, () => 0.5)
    b.flush()
    return group
  } finally {
    detail.fine = before
  }
}

test('Le relief des façades ne coûte aucun appel de rendu', () => {
  const calls = (g) => new Set(g.children.filter((m) => !m.isInstancedMesh).map((m) => m.geometry)).size
  assert.equal(calls(raise(true)), calls(raise(false)))
})

test('La vitre recule, le mur reste plein et rien ne dépasse du trottoir', () => {
  const group = raise(true)
  let glass = 0,
    wall = 0
  for (const mesh of group.children.filter((m) => !m.isInstancedMesh)) {
    const p = mesh.geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      assert.ok(Math.abs(p.getX(i)) < 6 + 1.7 && Math.abs(p.getZ(i)) < 4.5 + 1.7)
      if (p.getY(i) < 3.3 || Math.abs(p.getX(i)) > 5.9) continue
      if (Math.abs(p.getZ(i) - 4.5 - depth.glass) < 1e-4) glass++
      if (Math.abs(p.getZ(i) - 4.5 - depth.wall) < 1e-4) wall++
    }
  }
  assert.ok(glass >= 4 * 4 * 3 && wall > glass)
  assert.ok(depth.glass < depth.wall && opening.left < opening.right)
})
