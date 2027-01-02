import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { vehicles, vehicleById, fleetFor } from '../src/motor-catalog.mjs'
import { forgeVehicle } from '../src/motor-bodies.mjs'
import { props, propById, forgeProp, forgeShape } from '../src/prop-catalog.mjs'
import { forgeStock, stock } from '../src/forge-stock.mjs'
import { mapStock } from '../src/map-stock.mjs'
import * as sites from '../src/map-sites.mjs'
import { earthSpace } from '../src/earth-space.mjs'
import { createActor } from '../src/models.mjs'
import { obstacles } from '../src/world-layout.mjs'
import { exits } from '../src/world-layout.mjs'
import { wardLayout } from '../src/tokyo-layout.mjs'

const measure = (g) => {
  const { position: p, normal: n } = g.attributes
  for (const a of [p.array, n.array, g.attributes.finish.array]) for (const v of a) if (!Number.isFinite(v)) return null
  g.computeBoundingBox()
  return { ...g.boundingBox, tris: g.index.count / 3 }
}

test('Catalogue · au moins cent véhicules réels distincts, de la moto au semi-remorque', (t) => {
  assert.ok(vehicles.length >= 100)
  assert.equal(new Set(vehicles.map((v) => v.id)).size, vehicles.length)
  assert.equal(new Set(vehicles.map((v) => v.label)).size, vehicles.length)
  assert.ok(new Set(vehicles.map((v) => v.build)).size >= 6)
  for (const region of ['na', 'eu', 'jp', 'as', 'sa', 'af', 'me', 'oc']) {
    const local = new Set(fleetFor(region, 'street'))
    assert.ok(local.size >= 15, region + ' ' + local.size)
  }
  t.diagnostic(vehicles.length + ' véhicules, ' + props.length + ' objets')
  assert.ok(props.length >= 100 && new Set(props.map((p) => p.id)).size === props.length)
})

// Deux niveaux de détail par modèle : la forme simple garde l'encombrement.
test('Catalogue · chaque véhicule est mesurable, posé au sol et tient ses dimensions', () => {
  const prints = new Set()
  for (const v of vehicles) {
    const fine = measure(forgeVehicle(v, true).geometry()),
      far = measure(forgeVehicle(v, false).geometry())
    assert.ok(fine && far, v.id)
    for (const m of [fine, far]) {
      assert.ok(Math.abs(m.min.y) < 0.05, v.id + ' au sol ' + m.min.y)
      const long = (m.max.z - m.min.z) / v.L,
        wide = (m.max.x - m.min.x) / v.W
      // Les bras d'engins, échelles et flèches dépassent du châssis.
      assert.ok(long > 0.78 && long < 1.75, `${v.id} long ${long}`)
      assert.ok(wide > 0.85 && wide < 1.6, `${v.id} large ${wide}`)
    }
    assert.ok(fine.tris < 18000, v.id + ' ' + fine.tris)
    assert.ok(far.tris < fine.tris * 0.62, v.id + ' ' + far.tris)
    prints.add([fine.tris, ...fine.max.toArray().map((x) => x.toFixed(2))].join())
  }
  assert.ok(prints.size >= 130, prints.size + ' silhouettes')
})

test('Catalogue · chaque objet et chaque forme réglable reste dans sa place', () => {
  for (const p of props)
    for (const detail of [true, false]) {
      const m = measure(forgeProp(p, detail).geometry())
      assert.ok(m, p.id)
      const r = Math.max(-m.min.x, m.max.x, -m.min.z, m.max.z)
      assert.ok(r <= p.size * 1.12 + 0.03, `${p.id} ${r.toFixed(2)} pour ${p.size}`)
      // Les rochers et les gravats sont enfoncés dans le sol.
      assert.ok(m.min.y < 0.1 && m.min.y > (['rocher', 'gravats'].includes(p.id) ? -0.35 : -0.08), `${p.id} ${m.min.y}`)
      assert.ok(m.tris < (detail ? 9000 : 3500), p.id + ' ' + m.tris)
    }
  for (const [name, ...size] of [
    ['cargo', 2.6, 2.6, 12],
    ['crate', 1.4, 1.3, 1.4],
    ['boxes', 4, 1.35, 2.5],
    ['divider', 3.5, 1, 0.75],
    ['rampart', 5, 1.1, 1.3],
    ['blocks', 5, 1.2, 1.5],
  ])
    for (const detail of [true, false]) {
      const m = measure(forgeShape(name, size, detail).geometry())
      ;['x', 'y', 'z'].forEach((k, i) =>
        assert.ok(Math.abs(m.max[k] - m.min[k] - size[i]) < 0.2, `${name} ${k} ${m.max[k] - m.min[k]}`),
      )
    }
})

test('Forge · le calcul étalé donne exactement la même forme', () => {
  const v = vehicleById.get('berline')
  const whole = forgeVehicle(v, true).geometry(),
    slow = forgeVehicle(v, true)
  let steps = 0
  while (!slow.run(0)) steps++
  assert.ok(steps > 30)
  for (const k of ['position', 'normal', 'color', 'finish'])
    assert.deepEqual(slow.geometry().attributes[k].array, whole.attributes[k].array)
  assert.deepEqual(slow.geometry().index.array, whole.index.array)
})

test('Stock · un seul lot, fabrication étalée et détail selon la distance', () => {
  const goods = forgeStock()
  const ids = vehicles.slice(0, 40).map((v) => v.id)
  const items = ids.map((model, i) => stock(goods, { model, x: i * 3, z: 0 }))
  assert.equal(goods.root.children.length, 1)
  assert.equal(goods.mesh.instanceCount, 0)
  const eye = { x: 0, z: 0 }
  goods.update(eye)
  const first = goods.mesh.instanceCount
  assert.ok(first > 0 && first < items.length)
  // Le reste arrive image après image, jamais deux formes à la fois.
  const settle = (at) => {
    for (let i = 0; i < 4000; i++) {
      const before = goods.mesh.instanceCount
      goods.update(at)
      assert.ok(goods.mesh.instanceCount - before <= 1)
      if (items.every((o) => o.shown && o.fine === Math.abs(o.x - at.x) < 24)) return
    }
    assert.fail('le stock ne se complète pas')
  }
  settle(eye)
  assert.equal(goods.mesh.instanceCount, items.length)
  settle({ x: 117, z: 0 })
  goods.update({ x: 9000, z: 0 })
  assert.ok(items.every((i) => !i.shown))
  goods.remove(items[0])
  goods.remove(items[1])
  assert.equal(goods.mesh.instanceCount, items.length - 2)
  goods.dispose()
})

test('Cartes · placement déterministe, varié, et mobilier hors des murs et des sorties', (t) => {
  for (const [name, call] of [
    ['port', sites.portItems],
    ['hauteurs', sites.heightsItems],
    ['paris', sites.parisItems],
    ['seine', sites.seineItems],
    ['tokyo', sites.stationItems],
    ['quartier', () => sites.wardItems('R')],
    ['alpes', sites.alpsItems],
  ]) {
    const list = call()
    assert.deepEqual(list, call(), name)
    for (const o of list) {
      assert.ok([o.x, o.y, o.z, o.yaw].every(Number.isFinite), name)
      if (o.model) {
        assert.ok(vehicleById.has(o.model))
        // Jamais étiré au point de ne plus ressembler au vrai véhicule.
        for (const k of o.scale) assert.ok(k > 0.72 && k < 1.5, `${name} ${o.model} ${o.scale}`)
      } else if (o.prop) assert.ok(propById.has(o.prop))
    }
    const kinds = new Set(list.map((o) => o.model ?? o.prop ?? o.shape))
    t.diagnostic(`${name} : ${list.length} éléments, ${kinds.size} types`)
    assert.ok(kinds.size >= 20, name + ' ' + kinds.size)
  }
  const near = (list, solid) => {
    for (const p of list.filter((o) => o.prop))
      for (const o of solid) {
        if (o.kind === 'sea' || o.kind === 'water') continue
        assert.ok(Math.abs(p.x - o.x) > o.w / 2 || Math.abs(p.z - o.z) > o.d / 2, `${p.prop} ${p.x},${p.z} dans ${o.kind}`)
      }
  }
  const port = sites.portItems()
  near(port, obstacles)
  for (const p of port.filter((o) => o.prop)) for (const e of exits) assert.ok(Math.hypot(p.x - e.x, p.z - e.z) > 4)
  near(sites.wardItems('S').slice(0, 9000), wardLayout('S').obstacles.slice(0, 400))
})

test('Cartes · aucun volume solide sans hauteur, donc aucun mur invisible', () => {
  for (const o of obstacles) if (o.kind !== 'sea') assert.ok(o.h > 0, `${o.kind} ${o.x},${o.z}`)
})

test('Cartes · tout le stock tient en un objet de rendu, libéré avec la carte', () => {
  const group = new Group()
  const update = mapStock(group, sites.parisItems())
  update({ player: { x: 0, z: 69 } })
  assert.equal(group.children.length, 1)
  assert.equal(group.children[0].children.length, 1)
  group.children[0].userData.dispose()
})

test('Terre · chaque ville a son parc, avec des véhicules lourds et du mobilier', (t) => {
  for (const id of ['nyc', 'monaco', 'utrecht', 'berlin']) {
    const map = earthSpace(id)
    const { cars, heavy } = map.parking
    const models = new Set([...cars, ...heavy].map((c) => c.model).filter(Boolean))
    for (const m of models) assert.ok(vehicleById.has(m), m)
    for (const c of cars) {
      const v = vehicleById.get(c.model)
      assert.ok(Math.abs(c.l * 2 - v.L * (c.fit?.[2] ?? 1)) < 0.35 || c.l * 2 <= v.L + 0.35, `${id} ${c.model}`)
    }
    t.diagnostic(`${id} : ${cars.length} garés, ${heavy.length} lourds, ${models.size} modèles`)
    assert.ok(models.size >= 10, id + ' ' + models.size)
  }
})

test('Ombre · près du joueur, le corps simple porte l’ombre et le corps détaillé n’en porte plus', () => {
  for (const kind of ['walker', 'brute', 'rival', 'passenger']) {
    const actor = createActor(kind, 1)
    const { levels } = actor.children.find((c) => c.isLOD)
    const body = levels[0].object,
      caster = body.userData.caster
    assert.equal(body.castShadow, false)
    assert.ok(caster.castShadow && caster.skeleton === body.skeleton)
    assert.ok(caster.geometry.index.count * 4 < body.geometry.index.count, kind)
    // Aucune face à l'écran, toutes dans la passe d'ombre.
    caster.onBeforeRender(null, null, null, caster.geometry)
    assert.equal(caster.geometry.drawRange.count, 0)
    caster.onAfterRender(null, null, null, caster.geometry)
    assert.equal(caster.geometry.drawRange.count, Infinity)
  }
})
