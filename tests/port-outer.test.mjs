import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Vector3 } from 'three'
import { batch } from '../src/world-batch.mjs'
import { solidItems } from '../src/map-fleet.mjs'
import { portItems } from '../src/map-sites.mjs'
import { maker, placed } from '../src/forge-stock.mjs'
import { pallet, switchBox } from '../src/outer-port-art.mjs'
import { stations, pad, connected, outerRoads, switchable } from '../src/outer-port.mjs'
import { canExtract } from '../src/mission.mjs'
import { clear, street, distance, navigator } from '../src/sim-space.mjs'
import { createGame, deploy, land, interact, movement, step } from '../src/simulation.mjs'
import { bounds, shore, obstacles } from '../src/world-layout.mjs'
import { frequencies } from '../src/field-report.mjs'
function game() {
  const g = createGame({ mode: 'classic', seed: 543 })
  deploy(g)
  land(g)
  return g
}
test('Port · mesures sur les lots de rendu avec les rotations de rue', (t) => {
  for (const [kind, draw, style, tolerance] of [
    ['pallet', pallet, 0, 0.001],
    ['switch', switchBox, 0, 0.17],
  ]) {
    const item = obstacles.find((p) => p.kind === kind && p.style === style)
    const group = new Group(),
      b = batch(group, {})
    draw(b, { ...item, x: 0, z: 0 }, () => 0.63)
    b.flush()
    const lengths = new Box3().setFromObject(group, true).getSize(new Vector3()).toArray()
    const expected = [item.w, kind === 'switch' ? 4.305 : item.h, item.d]
    t.diagnostic(kind + style + ' ' + lengths.map((x) => x.toFixed(3)).join(' × ') + ' m')
    for (let i = 0; i < 3; i++) assert.ok(Math.abs(lengths[i] - expected[i]) < tolerance, kind + ': ' + lengths)
  }
})
// Tout ce que le stock affiche à la place d'un volume solide tient dedans.
// Les rétroviseurs d'une voiture dépassent : ils sont comptés à part.
test('Port · voitures, caisses, conteneurs et séparateurs remplissent leur empreinte de collision', (t) => {
  const solid = obstacles.filter((o) => ['car', 'crate', 'cargo', 'barrier'].includes(o.kind))
  assert.ok(solid.length > 60)
  const shapes = new Map()
  const v = new Vector3()
  for (const o of solid) {
    const box = new Box3()
    for (const item of solidItems(o, 'eu')) {
      const kind = item.model ? 'vehicle' : 'shape',
        id = item.model ?? item.shape + ':' + item.size.join(':')
      if (!shapes.has(id)) shapes.set(id, maker(kind, id).make(false).geometry().attributes.position)
      const p = shapes.get(id),
        at = placed(item)
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i)
        // Carrosserie seule, à mi-hauteur sous les vitres.
        if (item.model && v.y > 0.72) continue
        box.expandByPoint(v.applyMatrix4(at))
      }
    }
    const size = box.getSize(new Vector3()),
      middle = box.getCenter(new Vector3())
    for (const [k, want] of [['x', o.w], ['z', o.d]]) {
      assert.ok(Math.abs(size[k] - want) < 0.28, `${o.kind} ${o.x},${o.z} : ${size[k].toFixed(2)} pour ${want}`)
      assert.ok(Math.abs(middle[k] - o[k]) < 0.1, `${o.kind} centré en ${middle[k]}`)
    }
    if (o.kind !== 'car') assert.ok(Math.abs(box.max.y - o.h) < 0.14, `${o.kind} haut de ${box.max.y}`)
    assert.ok(box.min.y > -0.05 && box.min.y < 0.1)
  }
  const models = new Set(portItems().filter((o) => o.model).map((o) => o.model))
  t.diagnostic(models.size + ' modèles de véhicule au port')
  assert.ok(models.size >= 8)
})
test('400 × 280 m · accès routier et piéton aux deux entrées de chacun des trois postes', () => {
  const g = game()
  assert.equal(2 * bounds, 400)
  assert.equal(bounds - shore, 280)
  for (const s of [-1, 1]) {
    const main = { x: s * 155, z: 78 }
    assert.ok(clear({ x: 0, z: 78 }, main, 0, 0, 1.37, g))
    assert.ok(clear(main, { x: s * 155, z: -74 }, 0, 0, 1.37, g))
    assert.ok(clear(main, { x: s * 155, z: 155 }, 0, 0, 1.37, g))
  }
  assert.ok(clear({ x: -180, z: 155 }, { x: 180, z: 155 }, 0, 0, 1.37, g))
  for (const [x, z, w, d] of outerRoads) {
    const dx = w > d ? w * 0.5 - 2 : 0,
      dz = w > d ? 0 : d * 0.5 - 2
    assert.ok(
      clear({ x: x - dx, z: z - dz }, { x: x + dx, z: z + dz }, 0, 0, 1.37, g),
      JSON.stringify([x, z, w, d]),
    )
  }
  for (const p of stations) {
    assert.deepEqual(street(p.x, p.z, g), { x: p.x, z: p.z })
    for (const side of [-1, 1]) {
      const at = { x: p.x + side * 1.48, z: p.z + side * 19 }
      const near = { ...at, z: p.z }
      assert.ok(clear(at, near, 0, 0, 0.37, g), p.name)
      assert.ok(clear(near, p, 0, 0, 0.37, g), p.name)
    }
  }
})
test('Le poste change le stock et le récepteur, puis le dépôt devient une véritable extraction', (t) => {
  const g = game()
  assert.equal(canExtract(g, pad), false)
  assert.ok(frequencies(g).some((f) => f.point === stations[2]))
  const p = g.player,
    nav = navigator(g)
  let seconds = 0,
    metres = 0
  function walk(goal) {
    for (let i = 0; i < 18000 && distance(p, goal) > 1.24; i++) {
      const at = nav(p, goal, g.time)
      const { x, z } = p
      p.yaw = Math.atan2(x - at.x, z - at.z)
      movement(g, { forward: 1, sprint: true }, 1 / 60)
      g.time += 1 / 60
      seconds += 1 / 60
      metres += Math.hypot(p.x - x, p.z - z)
    }
    assert.ok(distance(p, goal) < 1.25, JSON.stringify([goal.name, p.x, p.z]))
  }
  for (const i of [0, 2]) {
    const s = stations[i]
    walk(s)
    const n = g.crates.length
    interact(g, { use: true })
    assert.equal(g.crates.length, n + 1)
    assert.equal(g.crates.at(-1).kind, s.stock)
    assert.equal(connected(g), i === 2)
    assert.ok(!frequencies(g).some((f) => f.point === s))
  }
  walk(pad)
  assert.equal(canExtract(g, pad), true)
  assert.ok(frequencies(g).some((f) => f.point === pad))
  interact(g, { use: true })
  assert.equal(g.extraction.exit, pad)
  for (let i = 0; i < 700 && !g.outcome; i++) step(g, {}, 1 / 60)
  assert.equal(g.outcome, 'extracted')
  t.diagnostic(Math.round(metres) + ' m, ' + seconds.toFixed(2) + ' s de mouvement')
})

test('Le convoi bloque les pas, les postes restent absents des Douanes et du camp infecté', () => {
  for (const z of [66, 55.8]) assert.equal(clear({ x: -110, z }, { x: -110, z }, 0, 0, 0.32), false)
  for (const mode of ['infected', 'coop'])
    assert.equal(switchable({ phase: 'ground', mode, operation: 'bunker' }), false)
})
