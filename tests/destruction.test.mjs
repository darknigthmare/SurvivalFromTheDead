import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { createGame, deploy, land, step, traceShot, weapons } from '../src/simulation.mjs'
import { clear, move, street } from '../src/sim-space.mjs'
import { spawn, wound } from '../src/sim-actors.mjs'
import { buildCover, coverAt, damageCover } from '../src/sim-cover.mjs'
import { createDestruction } from '../src/destruction-art.mjs'
import { add } from '../src/scavenger-inventory.mjs'
import { createRaid } from '../src/scavenger-raid.mjs'

const tick = (g, input = {}) => step(g, input, 1 / 60)
function sandbox() {
  const g = createGame({ mode: 'horde', seed: 261 })
  deploy(g)
  land(g)
  g.actors.length = g.crates.length = g.events.length = g.horde = 0
  g.nextPack = Infinity
  return g
}

test('la barricade change les tirs, les pas et le cheminement dans une seule partie', () => {
  const g = sandbox(),
    other = sandbox()
  const p = g.player
  const a = spawn(g, 'walker', { x: 0, z: -8 })
  assert.equal(g.navigate(a, p, g.time), p)
  add(g.raid.bag, 'parts', 6)
  tick(g, { build: true })
  const wall = coverAt(g, 0, -2.7, 0.1)
  assert.ok(wall.built)
  assert.equal(g.raid.bag.items.parts, 3)
  tick(g, { build: true })
  assert.equal(g.raid.bag.items.parts, 3)
  assert.equal(coverAt(other, 0, -2.7, 0.1), undefined)
  assert.ok(clear(a, p, 0, 0, 0.32, other))
  assert.ok(!clear(a, p, 0, 0, 0.32, g))
  assert.notEqual(g.navigate(a, p, g.time), p)
  assert.notDeepEqual(street(0, -3, g), { x: 0, z: -3 })
  const v = { x: 0, z: 0, radius: 0.35 }
  move(v, 0, -8, false, g)
  assert.ok(v.z > -2.7)
  const contact = traceShot(g, 0, 0, weapons.rifle)
  assert.equal(contact.cover, wall)
  assert.ok(contact.impact.z > -2.7)
  for (let i = 0; i < 19; ++i) tick(g, { fire: true })
  assert.equal(wall.hp, 0)
  assert.ok(g.events.some((e) => e.type === 'break'))
  assert.ok(clear(a, p, 0, 0, 0.32, g))
  assert.equal(g.navigate(a, p, g.time), p)
  assert.deepEqual(street(0, -3, g), { x: 0, z: -3 })
  assert.ok(a.hp > 0)
  assert.equal(g.raid.bag.items.parts, 3)
})

test('le verre arrête le premier tir et ne peut pas être traversé à grande vitesse', () => {
  const g = sandbox()
  const p = g.player
  Object.assign(p, { x: 6, z: 1, yaw: -Math.PI / 2 })
  const glass = coverAt(g, 9, 1)
  const a = spawn(g, 'walker', { x: 11, z: 1 })
  const probe = { x: 6, z: 1, radius: 0.24 }
  move(probe, 6, 0, false, g)
  assert.ok(probe.x < 9)
  tick(g, { fire: true })
  assert.equal(glass.hp, 0)
  assert.equal(a.hp, 70)
  for (let i = 0; i < 6; i++) tick(g, { fire: true })
  assert.equal(a.hp, 0)
  assert.equal(g.events.filter((e) => e.type === 'break').length, 1)
})

test('les fûts détonent en chaîne, projettent les corps et respectent les murs', () => {
  const g = sandbox(),
    p = g.player
  Object.assign(p, { x: 8, z: -14, yaw: Math.PI, pitch: -0.22 })
  const victim = spawn(g, 'walker', { x: 10, z: -10 })
  const hidden = spawn(g, 'walker', { x: 8, z: -5.5 })
  const first = coverAt(g, 8, -10)
  tick(g, { fire: true })
  assert.equal(first.hp, 0)
  assert.equal(g.events.filter((e) => e.type === 'explosion').length, 2)
  assert.equal(victim.hp, 0)
  assert.equal(hidden.hp, 70)
  assert.equal(p.infectedKills, 1)
  assert.ok(p.z < -14 && p.hp < 100)
  assert.equal(p.infection, 0)
  assert.ok(g.noise.until > g.time)
  assert.equal(damageCover(g, first, 100), false)
})

test('un infecté au contact force une barricade sans frapper le joueur à travers', () => {
  const g = sandbox()
  add(g.raid.bag, 'parts', 3)
  assert.ok(buildCover(g))
  const wall = coverAt(g, 0, -2.7)
  spawn(g, 'brute', { x: 0, z: -3.67 })
  for (let i = 0; i < 500 && wall.hp; i++) {
    tick(g)
    assert.equal(g.player.hp, 100)
  }
  assert.equal(wall.hp, 0)
  for (let i = 0; i < 180; i++) tick(g)
  assert.ok(g.player.hp < 100)
})

test('les débris instanciés retombent, disparaissent et libèrent leurs ressources', () => {
  const g = sandbox(),
    scene = new Scene(),
    view = createDestruction(scene)
  view.update(g)
  const root = scene.children[0]
  const count = () => root.children.filter((m) => m.visible).length
  const before = count()
  assert.equal(before, 4)
  damageCover(g, coverAt(g, 8, -10), 40)
  damageCover(g, coverAt(g, 9, 1), 30)
  damageCover(g, coverAt(g, -6, 16), 150)
  g.time += 0.21
  view.update(g)
  assert.ok(count() > before)
  for (const mesh of root.children) assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  g.time += 4
  view.update(g)
  assert.equal(count(), before)
  view.dispose()
  assert.equal(scene.children.length, 0)
})

test('les morsures visent le coéquipier proche et ne dépensent pas l’équipement du chef', () => {
  const g = sandbox()
  const ally = { ...g.player, slot: 1, z: -12, armor: 0, raid: createRaid() }
  g.squad = [g.player, ally]
  spawn(g, 'walker', { x: 0, z: -13 })
  for (let i = 0; i < 110; i++) tick(g)
  assert.ok(ally.hp < 100 && ally.infection > 0)
  assert.equal(g.player.hp, 100)
  assert.equal(g.player.infection, 0)
  assert.equal(g.horde, 1)
  assert.equal(g.events.find((e) => e.type === 'damage').slot, 1)
  ally.left = true
  tick(g)
  assert.equal(g.actors[0].target, g.player)
})

test('la carrosserie absorbe le choc et le soignant traite davantage de contamination', () => {
  const g = sandbox(),
    p = g.player
  p.armor = 0
  g.vehicle = { hp: 100, protection: 0.62 }
  wound(g, { kind: 'walker', x: 1, z: 0 }, p, 10)
  assert.equal(g.vehicle.hp, 94)
  assert.equal(p.hp, 96)
  assert.equal(p.infection, 0)
  g.duty = 'medic'
  p.infection = 68
  tick(g, { heal: true })
  assert.equal(p.infection, 0)
})

test('un encerclement complet force les infectés à ouvrir une brèche', () => {
  const g = sandbox(),
    p = g.player
  add(g.raid.bag, 'parts', 12)
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    Object.assign(p, { yaw, x: 0.7 * Math.sin(yaw), z: 0.7 * Math.cos(yaw) })
    assert.ok(buildCover(g))
  }
  Object.assign(p, { x: 0, z: 0 })
  const wall = coverAt(g, 0, -2)
  const a = spawn(g, 'runner', { x: 0, z: -14 })
  for (let i = 0; i < 60 * 20 && wall.hp; i++) {
    tick(g)
    assert.equal(p.hp, 100)
    assert.ok(a.z < -2)
  }
  assert.equal(wall.hp, 0)
  for (let i = 0; i < 180; i++) tick(g)
  assert.ok(p.hp < 100)
})
