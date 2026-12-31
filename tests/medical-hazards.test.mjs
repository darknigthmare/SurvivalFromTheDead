import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { wound } from '../src/sim-damage.mjs'
import { antidote, advanceTrauma } from '../src/medical.mjs'
import { add } from '../src/scavenger-inventory.mjs'
import { clear } from '../src/sim-space.mjs'
import { coverAt, damageCover, doorAction } from '../src/sim-cover.mjs'
import { treatPlayer, infect, placeCrate } from '../src/sim-supplies.mjs'
import { basins, floodAt, advanceHazards, ignite } from '../src/hazards.mjs'
import { hidden, qualityLevel } from '../src/visibility.mjs'
import { createHazardArt } from '../src/hazard-art.mjs'
import { Scene } from 'three'
function city() {
  const g = createGame({ seed: 2006, armor: 0 })
  deploy(g)
  land(g)
  g.actors = []
  g.nextPack = Infinity
  return g
}
test('fracture, hémorragie et blessure au bras réagissent aux soins', () => {
  const g = city(),
    p = g.player
  wound(g, { kind: 'brute', x: 1, z: 0 }, p, 20)
  assert.equal(p.trauma.fracture, 24)
  advanceTrauma(g, p, 1)
  assert.equal(p.hp, 79)
  step(g, { forward: 1, sprint: true }, 1 / 60)
  assert.ok(p.speed < 4.5)
  wound(g, { kind: 'rival', x: 1, z: 0 }, p, 11)
  assert.ok(p.trauma.arm)
  treatPlayer(g)
  assert.deepEqual([p.trauma.fracture, p.trauma.arm, p.trauma.bleed, p.medkits], [0, 0, 0, 1])
  advanceTrauma(g, p, 20)
  assert.equal(p.hp, 100)
})
test('antidote sans duplication, immunité temporaire et caisse médicale à usage unique', () => {
  const g = city(),
    p = g.player
  p.infection = 57
  assert.equal(antidote(g, p), false)
  assert.equal(p.medkits, 2)
  add(g.raid.bag, 'parts', 2)
  step(g, { antidote: true }, 1 / 60)
  assert.equal(p.medkits, 1)
  assert.equal(p.infection, 0)
  infect(g, { exposure: 42 })
  assert.equal(p.infection, 0)
  assert.equal(antidote(g, p), false)
  advanceTrauma(g, p, 46)
  infect(g, { exposure: 42 })
  assert.equal(p.infection, 42)
  g.crates = []
  placeCrate(g, 'medical', p)
  for (let i = 0; i < 2; i++) step(g, { use: true }, 1 / 60)
  assert.equal(p.trauma.doses, 1)
  assert.equal(antidote(g, p), true)
  assert.equal(p.trauma.doses, 0)
})
test('quatre rideaux métalliques, ouverture concertée et fermeture bloquée si occupé', () => {
  const g = city(),
    doors = g.destructibles.filter((c) => c.kind === 'shutter')
  assert.equal(doors.length, 4)
  const c = doors[0],
    a = { x: c.x, z: c.z - 1.6 },
    b = { x: c.x, z: c.z + 1.6 }
  Object.assign(g.player, a)
  assert.equal(clear(a, b, 1, 1, 0, g), false)
  assert.ok(doorAction(g, { use: true }))
  assert.equal(coverAt(g, c.x, c.z), undefined)
  assert.equal(clear(a, b, 1, 1, 0, g), true)
  g.actors.push({ x: c.x, z: c.z, radius: 0.4 })
  doorAction(g, { use: true })
  assert.equal(c.open, true)
  g.actors = []
  doorAction(g, { use: true })
  assert.equal(c.open, false)
  assert.ok(damageCover(g, c, 220))
  assert.ok(clear(a, b, 1, 1, 0, g))
  assert.ok(!doorAction(g, { use: true }))
})
test('un baril enflamme un étal voisin, le foyer atteint son voisin puis la pluie éteint les flammes', () => {
  const g = city()
  damageCover(g, coverAt(g, 93, -48), 80)
  assert.equal(coverAt(g, 95.5, -47), undefined)
  assert.ok(g.fires.length >= 2)
  for (let i = 0; i < 420; i++) advanceHazards(g, 1 / 60)
  assert.equal(coverAt(g, 99, -47), undefined)
  g.weather.rain = 1
  for (let i = 0; i < 300; i++) advanceHazards(g, 1 / 60)
  assert.equal(g.fires.length, 0)
})
test('les cinq points bas se remplissent et se vident et le rendu est désactivé en sous-sol', () => {
  const g = city()
  g.weather.rain = 1
  advanceHazards(g, 23)
  for (const b of basins) assert.equal(floodAt(g, b.x, b.z), 1)
  assert.equal(floodAt(g, 0, 0), 0)
  ignite(g, g.player)
  const scene = new Scene(),
    draw = createHazardArt(scene)
  draw(g, false)
  assert.ok(scene.children.every((a) => a.visible))
  g.phase = 'metro'
  draw(g, false)
  assert.ok(scene.children.every((a) => !a.visible))
  g.phase = 'ground'
  g.weather.rain = 0
  advanceHazards(g, 40)
  assert.equal(g.flood, 0)
})
test('le rendu préserve les proches et équipiers, réduit les poses lointaines et masque les caisses éloignées', () => {
  const g = city(),
    a = { x: 0, z: 0, y: 1.55 }
  assert.equal(hidden(g, a, { x: 0, z: 8 }, true), false)
  assert.equal(hidden(g, a, { x: 0, z: 55, kind: 'player' }, true), false)
  assert.equal(hidden(g, a, { x: 0, z: 55 }, true, true), true)
  assert.deepEqual(
    [5, 29, 70].map((d) => qualityLevel(d, false)),
    [0, 1, 2],
  )
  assert.equal(qualityLevel(33, true, 2), 2)
})
import { cityDetail, citySelector } from '../src/city-visibility.mjs'
import { BoxGeometry, Color, InstancedMesh, Matrix4, MeshBasicMaterial, PerspectiveCamera } from 'three'
test('les lots de façade retrouvent matrices et couleurs après un demi-tour', () => {
  const scene = new Scene(),
    cam = new PerspectiveCamera(65, 1, 0.1, 250)
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 2)
  const items = [-1, 1].map((dir, i) => [
    new Matrix4().makeTranslation(0, 0, dir * 22),
    new Color(i ? 0xff0000 : 0x00ff00),
  ])
  items.forEach(([m, t], i) => {
    mesh.setMatrixAt(i, m)
    mesh.setColorAt(i, t)
  })
  scene.add(mesh)
  cityDetail(mesh, items)
  const draw = citySelector()
  for (const i of [0, 1, 0]) {
    cam.rotation.y = i * Math.PI
    draw(scene, cam, true)
    const pos = new Matrix4(),
      tint = new Color()
    mesh.getMatrixAt(0, pos)
    mesh.getColorAt(0, tint)
    assert.equal(mesh.count, 1)
    assert.ok(pos.equals(items[i][0]))
    assert.ok(tint.equals(items[i][1]))
  }
})
