import test from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Group, Mesh, PerspectiveCamera, Vector3 } from 'three'
import { bevelBox, bevelCylinder, bevelWidth, creaseNormals, detail, simpleShadow } from '../src/smoothing.mjs'
import { batch } from '../src/world-batch.mjs'
import { citySelector, softReach } from '../src/city-visibility.mjs'

// Volume signé : positif seulement si toutes les faces regardent dehors.
function volume(geometry, [w, h, d]) {
  const p = geometry.attributes.position,
    inset = geometry.attributes.inset,
    b = bevelWidth(w, h, d)
  const at = (i) =>
    new Vector3(
      p.getX(i) * w - inset.getX(i) * b,
      p.getY(i) * h - inset.getY(i) * b,
      p.getZ(i) * d - inset.getZ(i) * b,
    )
  let sum = 0
  for (let i = 0; i < geometry.index.count; i += 3) {
    const [a, e, c] = [0, 1, 2].map((k) => at(geometry.index.getX(i + k)))
    const part = a.dot(e.cross(c)) / 6
    assert.ok(part > -1e-9, 'face retournée')
    sum += part
  }
  return sum
}

test('Lissage · un cube garde ses six plans et un cylindre devient continu', () => {
  const cube = new BoxGeometry().toNonIndexed()
  const flat = creaseNormals(cube.attributes.position.array)
  cube.attributes.normal.array.forEach((n, i) => assert.ok(Math.abs(n - flat[i]) < 1e-6))
  const points = []
  const ring = (i, y) => [Math.cos((i * Math.PI) / 8), y, -Math.sin((i * Math.PI) / 8)]
  for (let i = 0; i < 16; i++)
    points.push(
      ...ring(i, 0),
      ...ring(i + 1, 0),
      ...ring(i + 1, 1),
      ...ring(i, 0),
      ...ring(i + 1, 1),
      ...ring(i, 1),
    )
  const round = creaseNormals(points)
  for (let i = 0; i < points.length; i += 3)
    assert.ok(round[i] * points[i] + round[i + 2] * points[i + 2] > 0.999)
})

test('Lissage · une face dégénérée ne produit aucune valeur invalide', () => {
  const normals = creaseNormals([0, 0, 0, 0, 0, 0, 1, 0, 0])
  assert.ok(normals.every(Number.isFinite))
})

test('Chanfrein · 24 sommets, volume fermé, aucune arête retournée même sur un câble', () => {
  const box = bevelBox()
  assert.equal(box.attributes.position.count, 24)
  assert.equal(box.index.count / 3, 44)
  for (const size of [
    [1, 1, 1],
    [12, 2.6, 2.6],
    [0.01, 4, 0.01],
    [3, 0.004, 3],
  ]) {
    const full = size[0] * size[1] * size[2]
    const v = volume(box, size)
    assert.ok(v < full && v > full * 0.8, size + ' ' + v / full)
  }
  for (const n of [6, 10, 18, 30]) {
    const v = volume(bevelCylinder(n), [1, 1, 1])
    assert.ok(v > 0.6 && v < Math.PI / 4)
  }
})

test('Lots · chanfrein en qualité haute, volumes simples en économie', () => {
  const build = () => {
    const root = new Group()
    const b = batch(root, {})
    b.box(0, 0, 0, 1, 1, 1, 0xffffff)
    b.pipe(0, 0, 0, 1, 1, 0xffffff)
    b.flush()
    return root.children.map((m) => m.geometry.index.count / 3)
  }
  try {
    detail.fine = true
    assert.deepEqual(build(), [44, 18 * 8])
    detail.fine = false
    assert.deepEqual(build(), [12, 32])
  } finally {
    detail.fine = true
  }
})

test('Ville · chaque objet est dessiné une seule fois, arrondi de près et simple au loin', () => {
  const root = new Group()
  const b = batch(root, {}, true)
  for (let i = 0; i < 20; i++) b.box(0, 0, -i * 1.9, 2, 2, 2, 0xffffff, 0, 0, 0, 'steel')
  b.flush()
  const camera = new PerspectiveCamera(70, 1, 0.1, 200)
  citySelector()(root, camera, false)
  const [plain, soft] = root.children
  assert.equal(soft.geometry.index.count / 3, 44)
  assert.equal(plain.geometry.index.count / 3, 12)
  assert.equal(soft.count + plain.count, 20)
  const r = Math.sqrt(3)
  for (let i = 0; i < soft.count; i++) assert.ok(-soft.instanceMatrix.array[i * 16 + 14] - r <= softReach(r))
  assert.ok(soft.count > 5 && plain.count > 3)
  // Avancer rend l'arrondi aux objets devenus proches.
  camera.position.z = -36
  citySelector()(root, camera, false)
  assert.equal(soft.count + plain.count, 20)
  assert.ok(soft.instanceMatrix.array[(soft.count - 1) * 16 + 14] < -30)
})

test('Chanfrein · l’éclairage du soir sur Terre garde l’arête adoucie', async () => {
  const { MeshLambertMaterial } = await import('three')
  const { readFileSync } = await import('node:fs')
  const { bevelled } = await import('../src/smoothing.mjs')
  const shader = { vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '', uniforms: {} }
  const mat = bevelled(new MeshLambertMaterial())
  mat.onBeforeCompile(shader)
  assert.match(shader.vertexShader, /transformed -= inset/)
  assert.match(mat.customProgramCacheKey(), /chanfrein/)
  // receive() n'est pas exporté : contrôler qu'il enchaîne le shader précédent.
  const source = readFileSync(new URL('../src/earth-evening.mjs', import.meta.url), 'utf8')
  assert.match(source, /prior\[0\]\.call\(mat, shader, renderer\)/)
})

test('La passe d’ombre ne dessine que le volume simple, fermé et de même taille', () => {
  for (const geometry of [bevelBox(), bevelCylinder(18)]) {
    const mesh = simpleShadow(new Mesh(geometry))
    const total = geometry.index.count
    mesh.onBeforeShadow(null, mesh, null, null, geometry)
    const count = geometry.drawRange.count
    assert.ok(count < total / 1.9, count + ' / ' + total)
    // Chaque arête du volume simple est partagée par deux faces.
    const p = geometry.attributes.position
    const key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((n) => Math.round(n * 1e4) + 0).join()
    const edges = new Map()
    for (let i = 0; i < count; i += 3)
      for (let k = 0; k < 3; k++) {
        const pair = [i + k, i + ((k + 1) % 3)].map((n) => key(geometry.index.getX(n))).sort().join('|')
        edges.set(pair, (edges.get(pair) ?? 0) + 1)
      }
    assert.ok([...edges.values()].every((n) => n === 2))
    mesh.onAfterShadow(null, mesh, null, null, geometry)
    assert.equal(geometry.drawRange.count, Infinity)
  }
})
