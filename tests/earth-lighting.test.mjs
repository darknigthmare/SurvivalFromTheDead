import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { shopAt } from '../src/earth-shops.mjs'
import { createGame, deploy, land } from '../src/simulation.mjs'
import { move } from '../src/sim-space.mjs'
import { earthSpace } from '../src/earth-space.mjs'
import { earthPosts } from '../src/earth.mjs'
import { bridges, approaches } from '../src/earth-cycle.mjs'
import { streetPlan, lightField } from '../src/earth-light-plan.mjs'
import { evening } from '../src/earth-evening.mjs'
import { roadside } from '../src/earth-sidewalk.mjs'
import { batch } from '../src/world-batch.mjs'
import { gallery } from '../src/earth-altitude.mjs'

const minDistance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
for (const [id, minimum] of Object.entries({ nyc: 170, berlin: 100, monaco: 430, utrecht: 210 }))
  test('Terre 1:1 · implantation des mâts et des foyers côté chaussée · ' + id, () => {
    const map = earthSpace(id)
    const posts = earthPosts(map)
    const chunks = map.stream ? map.stream.nearby(0).map((i) => map.stream.at(i)) : [map.city]
    const all = chunks.flatMap((data) =>
      streetPlan(
        map,
        map.stream ? approaches(data.roads, 'road') : data.roads,
        posts,
        map.stream ? data : null,
      ),
    )
    assert.ok(all.length >= minimum)
    assert.ok(all.filter((l) => l.furniture).length > minimum * 0.45)
    const checks = all.map((l) => [l.x, l.z])
    for (const [i, p] of all.entries()) {
      const { x, y, z, dx, dz, width, sign, mast, light } = p
      assert.equal(y, map.ground?.(x, z) ?? 0)
      assert.ok(!map.solid(x, z, 0.65))
      assert.ok(!map.solid(light.x, light.z, 0.36))
      const [along, across] = [
        (light.x - x) * dx + (light.z - z) * dz,
        sign * ((light.x - x) * dz - (light.z - z) * dx),
      ]
      assert.ok(Math.abs(along) < 1e-6 && across > 0.52 && across < width / 2 + 0.52)
      assert.equal(light.y, y + mast)
      assert.ok(posts.every((q) => minDistance(p, q) >= 6))
      assert.ok(map.shops?.every((q) => minDistance(p, q) >= 5.47) ?? true)
      for (let j = 0; j < i; j++) assert.ok((x - checks[j][0]) ** 2 + (z - checks[j][1]) ** 2 >= 144)
      assert.ok(
        bridges.every(
          (b) => Math.abs(b.along(x, z)) > b.half + 5.9 || Math.abs(b.side(x, z)) > b.width / 2 + 1.9,
        ),
      )
      if (map.ground) {
        const a = x - gallery.x,
          b = z - gallery.z,
          d = a * gallery.dx + b * gallery.dz
        assert.ok(
          d < 0 || d > gallery.length || Math.abs(b * gallery.dx - a * gallery.dz) > gallery.width / 2,
        )
      }
    }
  })

test('Utrecht · la reconstruction de la même colonne conserve les emplacements et les passages mobiles', () => {
  const map = earthSpace('utrecht')
  const rows = (x) => {
    const col = map.stream.at(map.stream.column(x))
    return streetPlan(map, approaches(col.roads, 'road'), earthPosts(map), col)
  }
  const first = rows(bridges[0].x)
  for (const x of [-1850, -2610, -3660, -4410, -4950, -1070, 11]) rows(x)
  assert.ok(first.length)
  assert.deepEqual(rows(bridges[0].x), first)
  for (const b of bridges) {
    const lamps = rows(b.x)
    assert.ok(
      lamps.every(
        (p) => Math.abs(b.along(p.x, p.z)) >= b.half + 6 || Math.abs(b.side(p.x, p.z)) >= b.width / 2 + 2,
      ),
    )
  }
})

test('Un couvert éclairé suit le dénivelé et la lumière ne traverse pas la rangée de maisons', () => {
  const map = { r: 12, solid: (x) => x > 1 && x < 3, ground: (x, z) => 3 + x + 0.5 * z }
  const img = new Uint8Array(25 * 25 * 4)
  const l = { x: 0, z: 0, power: 1, radius: 8, color: 0xffbb66 }
  const field = lightField(map, [l], -12, 25, img)
  const at = (x, z, c = 0) => field[4 * (x + 12 + (z + 12) * 25) + c]
  assert.ok(at(0, 0) > at(-3, 0) && at(-3, 0) > at(-7, 0))
  assert.ok(at(0, 0) > at(0, 0, 1) && at(0, 0, 1) > at(0, 0, 2))
  assert.equal(at(-2, 4, 3), 131)
  assert.equal(at(4, 0), 0)
  assert.equal(at(-9, 0), 0)
  lightField(map, [], -12, 25, img)
  assert.equal(at(0, 0), 0)
})

test('West Village · deux luminaires intérieurs et un seuil au droit de chaque boutique', () => {
  const map = earthSpace('nyc'),
    parent = new T.Group()
  const plan = roadside(parent, batch(parent, {}), map, 'nyc', false, [], earthPosts(map), null)
  const entries = plan.sources.filter((l) => l.kind === 'entrance')
  const rooms = plan.sources.filter((l) => l.kind === 'interior')
  assert.ok(map.shops.length >= 24)
  assert.equal(entries.length, map.shops.length)
  assert.equal(rooms.length, 2 * map.shops.length)
  for (const a of map.shops) {
    assert.ok(entries.some((p) => minDistance(p, a.local(0, -0.619)) < 1e-4 && !map.solid(p.x, p.z)))
    for (const s of [-1, 1])
      assert.ok(rooms.some((p) => minDistance(p, a.local(s * 1.45, a.depth / 2)) < 1e-4))
  }
})

test('Nuit · lumière proche limitée, occultation, retrait de colonne, retour au jour et libération GPU', () => {
  for (const low of [false, true]) {
    const root = new T.Group(),
      chunk = new T.Group()
    root.add(chunk)
    const map = { r: 16, solid: () => false, visible: (p, q) => q.x < 2 }
    const sun = new T.DirectionalLight(),
      ambient = new T.HemisphereLight()
    const rig = evening(root, map, 'nyc', {}, sun, ambient, low)
    const b = batch(chunk, {})
    b.box(0, 0, 0, 2, 2, 2, 0xffffff)
    b.flush()
    const sources = [2, -3, 4, -4, -1].map((x) => ({
      x,
      y: 5,
      z: 0,
      power: 1,
      radius: 9,
      color: 0xffaf47,
      kind: 'street',
    }))
    rig.section(chunk, sources)
    const code = {
      uniforms: {},
      vertexShader: T.ShaderLib.lambert.vertexShader,
      fragmentShader: T.ShaderLib.lambert.fragmentShader,
    }
    chunk.children[0].material.onBeforeCompile(code)
    const g = { time: 1, phase: 'earth', earthNight: true, player: { x: 1, y: 0, z: 0 } }
    rig.update(g)
    const lamps = root.children.filter((o) => o.isPointLight)
    assert.equal(lamps.length, low ? 1 : 2)
    assert.ok(lamps.every((l) => l.intensity > 0 && l.position.x < 2))
    const tex = code.uniforms.streetField.value
    assert.ok(tex.image.data.some((x) => x))
    root.remove(chunk)
    g.time += 1
    rig.update(g)
    assert.ok(tex.image.data.every((x) => !x))
    assert.ok(lamps.every((l) => l.intensity === 0))
    g.earth = { night: false }
    rig.update(g)
    assert.equal(code.uniforms.darkStreets.value, 0)
    assert.equal(sun.intensity, 3.8)
    let dispose = false
    tex.addEventListener('dispose', () => (dispose = true))
    rig.dispose()
    assert.ok(dispose)
  }
})

test('West Village · trois réserves différentes et six issues réellement raccordées à la rue', () => {
  const g = createGame({ mode: 'earth', sector: 'nyc', seed: 543, earthNight: true })
  deploy(g)
  land(g)
  const m = g.baseSpace
  const rear = m.shops.filter((s) => s.rear)
  assert.equal(rear.length, 6)
  assert.equal(new Set(rear.map((s) => s.kind)).size, 3)
  assert.equal(rear.filter((s) => s.rear.turn).length, 2)
  for (const s of rear) {
    const r = s.rear
    assert.notEqual(s.j, r.j)
    assert.ok(g.crates.some((c) => minDistance(c, r.cache) < 1.02))
    assert.equal(shopAt(g, r.cache), s)
    assert.ok(m.solid(r.cache.x, r.cache.z, 0, 3.8))
    assert.ok(!m.solid(r.cache.x, r.cache.z, 0.45, 1.52))
    assert.ok(!m.solid(r.out.x, r.out.z, 0.4))
    assert.equal(shopAt(g, r.out), undefined)
    assert.ok(
      r.lights.every((l) => {
        const p = s.local(l.u, l.d)
        return !m.solid(p.x, p.z, 0, 2.9)
      }),
    )
    for (const [u, d, w, z, h] of r.fixtures) {
      const p = s.local(u, d)
      assert.ok(m.solid(p.x, p.z, 0.12, h * 0.58))
    }
    assert.equal(m.visible(s.local(0, -2.5), r.cache, 1.58, 1.58, 0.44), !r.turn)
  }
})

test('Couloirs · largeur de civière sur les douze seuils et dans les deux sens des six traversées', () => {
  const m = earthSpace('nyc')
  for (const s of m.shops) {
    const r = s.rear
    const front = s.local(0, -2.5)
    assert.ok(m.visible(front, s.cache, 0.77, 0.77, 0.52), s.i + ' seuil')
    if (!r) continue
    const knee = s.local(0, r.d)
    const walk = r.turn ? [front, knee, r.out] : [front, r.out]
    for (let i = 1; i < walk.length; i++) {
      assert.ok(m.visible(walk[i - 1], walk[i], 0.77, 0.77, 0.52), s.i + ' aller')
      assert.ok(m.visible(walk[i], walk[i - 1], 0.77, 0.77, 0.52), s.i + ' retour')
    }
    if (!r.turn) continue
    // Approximate a 2.10 × 0.78 m stretcher through a 90° turn.
    for (let i = 0; i <= 24; i++) {
      const angle = (Math.PI * i) / 48
      for (const q of [-1.05, -0.52, 0, 0.52, 1.05]) {
        const p = s.local(q * Math.sin(angle), r.d + q * Math.cos(angle))
        assert.ok(!m.solid(p.x, p.z, 0.39, 0.78), s.i + ' virage')
      }
    }
  }
})

test('Horde · le navigateur rejoint chaque lot depuis le commerce et revient sans traverser de cloison', () => {
  const m = earthSpace('nyc')
  for (const s of m.shops) {
    if (!s.rear) continue
    for (const [start, to] of [
      [s.cache, s.rear.cache],
      [s.rear.cache, s.cache],
    ]) {
      const p = { ...start, radius: 0.4 }
      const lead = m.navigate()
      for (let j = 0; j < 350 && minDistance(p, to) > 0.16; j++) {
        const q = lead(p, to, j / 20)
        const d = minDistance(p, q)
        if (!d) break
        const k = Math.min(d, 0.14) / d
        move(p, k * (q.x - p.x), k * (q.z - p.z), false, { baseSpace: m, phase: 'earth' })
        assert.ok(!m.solid(p.x, p.z, p.radius), s.i + ' traversée')
      }
      assert.ok(minDistance(p, to) < 0.17, s.i + ' cible')
    }
  }
})

test('Le défilement d’Utrecht conserve le même éclairement à la limite du tampon', () => {
  let operations = 0
  const map = {
    r: 17,
    stream: true,
    solid(x, z) {
      operations++
      return x < -3 && Math.abs(z) < 2
    },
  }
  const l = { x: -3, z: 0.15, y: 4.7, power: 0.96, radius: 8, color: 0xffddaa }
  const cache = new WeakMap()
  const at = (left) => lightField(map, [l], left, 32, new Uint8Array(4 * 32 * 35), cache)
  const first = at(-16)
  const before = operations
  const same = at(-16)
  assert.deepEqual(first, same)
  assert.equal(operations, before)
  const shift = at(-23)
  for (let i = 0; i < 35; i++)
    for (let j = 0; j < 25; j++)
      for (let c = 0; c < 4; c++) assert.equal(first[(i * 32 + j) * 4 + c], shift[(i * 32 + j + 7) * 4 + c])
})

test('Un groupe de pigeons reste sur sa rue après translation de la colonne, réagit à l’approche et monte vers le mât', () => {
  const map = { r: 110, street: (x, z) => ({ x, z }), solid: () => false }
  const root = new T.Group()
  const plan = roadside(
    root,
    batch(root, {}),
    map,
    'nyc',
    false,
    [
      [
        6,
        [
          [-94, -10],
          [94, -10],
        ],
      ],
      [
        6,
        [
          [-94, 12],
          [94, 12],
        ],
      ],
    ],
    [],
    null,
  )
  plan.finish()
  const birds = root.children.find((c) => c.isInstancedMesh)
  assert.ok(birds)
  birds.position.x = -128
  const g = { phase: 'earth', time: 4, player: { x: 0, z: 0 }, earthNight: true }
  const read = () => {
    plan.update(g)
    const matrix = new T.Matrix4()
    birds.getMatrixAt(0, matrix)
    return { x: matrix.elements[12] + birds.position.x, y: matrix.elements[13], z: matrix.elements[14] }
  }
  // This fixture places one flock on the eastern end of the second road.
  read()
  assert.equal(birds.count, 0)
  g.player.x = 58
  read()
  assert.equal(birds.count, 0)
  g.operation = 'nyc'
  g.net = {}
  const first = read()
  assert.ok(birds.count >= 3 && first.y < 0.3 && minDistance(g.player, first) < 55)
  Object.assign(g.player, first)
  g.time += 0.1
  read()
  g.time += 2.5
  const after = read()
  assert.ok(after.y > 5 && after.y < 5.6)
  assert.ok(plan.sources.some((s) => minDistance(s, after) < 0.15))
  g.phase = 'drop'
  plan.update(g)
  assert.equal(birds.count, 0)
})
