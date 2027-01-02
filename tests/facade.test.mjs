import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { building } from '../src/city-blocks.mjs'
import { Forge, M } from '../src/forge.mjs'
import { depth, opening, relief } from '../src/city-facade.mjs'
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

const normal = ([a, b, c]) => {
  const [u, v] = [b, c].map((p) => p.map((n, i) => n - a[i]))
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const size = Math.hypot(...n)
  return n.map((k) => k / size)
}

test('Chaque retour de façade regarde le creux, jamais la maçonnerie', () => {
  const quads = []
  relief({ quad: (v) => quads.push(v) }, (u, y, n) => [u, y, n], {
    width: 6, height: 9, base: 3, columns: 2, tint: 0xffffff,
  })
  const flat = quads.filter((q) => q.every((p) => p[2] === q[0][2]))
  const level = (x, y) =>
    Math.max(
      ...flat
        .filter((q) => x > q[0][0] && x < q[1][0] && y > q[0][1] && y < q[2][1])
        .map((q) => q[0][2]),
    )
  for (const q of flat) assert.ok(normal(q)[2] > 0.99)
  const edges = quads.filter((q) => !flat.includes(q))
  assert.equal(edges.length, 2 * 2 * 16)
  for (const q of edges) {
    const n = normal(q)
    const [x, y] = [0, 1].map((k) => q.reduce((sum, p) => sum + p[k], 0) / 4)
    const ahead = level(x + n[0] * 0.01, y + n[1] * 0.01),
      behind = level(x - n[0] * 0.01, y - n[1] * 0.01)
    assert.ok(ahead < behind, `${x.toFixed(2)},${y.toFixed(2)}`)
  }
})

test('Les branches des jantes se voient de l’extérieur, des deux côtés', () => {
  for (const s of [-1, 1]) {
    const f = new Forge(true)
    f.wheel(s * 0.8, 0.32, 0, 0.32, 0.2, 'alloy', s)
    const g = f.geometry()
    const mesh = new Mesh(g, new MeshBasicMaterial())
    // Un regard depuis la rue : la première face touchée est bien tournée
    // vers lui, et les branches couvrent une part nette de la roue.
    let metal = 0,
      seen = 0
    for (let i = 0; i < 120; i++) {
      const a = i * 2.39996,
        q = 0.19 * Math.sqrt((i + 0.5) / 120)
      const ray = new Raycaster(new Vector3(s * 3, 0.32 + q * Math.cos(a), q * Math.sin(a)), new Vector3(-s, 0, 0))
      const [hit] = ray.intersectObject(mesh)
      if (!hit) continue
      seen++
      assert.ok(hit.face.normal.x * s > 0)
      if (Math.abs(g.attributes.color.getX(hit.face.a) - M.alloy[0]) < 0.02) metal++
    }
    assert.ok(seen > 110 && metal > 45 && metal < seen, `${metal} sur ${seen}`)
  }
})
