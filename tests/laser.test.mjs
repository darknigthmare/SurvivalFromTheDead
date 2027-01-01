import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { tuned } from '../src/armory.mjs'
import { createSpace } from '../src/sim-space.mjs'
import { laserEnabled, laserCast, laserColour, laserRig } from '../src/laser.mjs'
import { createActor } from '../src/models-actors.mjs'
import { createWeapon } from '../src/models-weapons.mjs'

const custom = (v) => tuned('rifle', { rifle: '000000' + v + '00' })
const spec = custom(2)
const wall = (depth) => ({ x: 0, z: -depth - 0.25, w: 15, d: 0.5, h: 5 })
const range = (...walls) => ({
  player: { x: 0, y: 0, z: 0, pitch: 0, yaw: 0, aim: 0, hp: 100 },
  weapon: 'rifle',
  baseSpace: createSpace(walls),
  actors: [],
  phase: 'ground',
})
const near = (actual, expected, tol = 0.004) =>
  assert.ok(Math.abs(actual - expected) < tol, actual + ' / ' + expected)

test('Le point frappe la première face fixe, à toute distance utile, et disparaît dans le vide', () => {
  for (const d of [0.35, 1, 7.2, 46, 94.9]) {
    const g = range(wall(d + 2), wall(d))
    const ray = laserCast(g, spec)
    assert.ok(ray.solid)
    near(ray.impact.z, -d)
  }
  const g = range(wall(96))
  assert.ok(!laserCast(g, spec).solid)
  g.player.pitch = -Math.PI / 4
  const floor = laserCast(g, spec)
  near(floor.impact.y, 0)
  near(floor.impact.z, -1.6)
  g.player.pitch = 0
  g.player.survival = { yaw: 0.25 }
  near(laserCast(g, spec).impact.x, -95 * Math.sin(0.25))
})

test('Le laser suit la destruction du vitrage, les acteurs et le mur suivant sans infliger de dégât', () => {
  const g = range(wall(20))
  g.destructibles = [{ ...wall(5), kind: 'glass', hp: 4 }]
  const target = { hp: 40, x: 0, y: 0, z: -9, radius: 0.4, height: 1.75 }
  g.actors.push(target)
  near(laserCast(g, spec).impact.z, -5)
  assert.equal(g.destructibles[0].hp, 4)
  g.destructibles[0].hp = 0
  g.coverVersion = 1
  near(laserCast(g, spec).impact.z, -9 + 0.32)
  assert.equal(target.hp, 40)
  target.z = -23
  near(laserCast(g, spec).impact.z, -20)
})

test('Les modules suivent les palettes, les règles de visée et les phases jouables', () => {
  const g = range()
  assert.ok(!laserEnabled(g, spec, false))
  assert.ok(!laserEnabled(g, tuned('rifle'), true))
  for (const phase of ['plane', 'drop', 'refuge', 'end'])
    assert.ok(!laserEnabled({ ...g, phase }, spec, true))
  for (const player of [
    { hp: 0 },
    { down: true },
    { reload: 0.5 },
    { sprint: 1 },
    { melee: 0.3 },
    { carryPose: 1 },
  ])
    assert.ok(!laserEnabled({ ...g, player: { ...g.player, ...player } }, spec, true))
  assert.ok(!laserEnabled({ ...g, mode: 'hardcore' }, spec, true))
  for (const palette of ['default', 'deutan', 'protan', 'tritan']) {
    const colors = new Set()
    for (const device of [1, 2, 5, 6]) {
      assert.ok(laserEnabled(g, custom(device), true))
      colors.add(laserColour(custom(device), { palette }))
    }
    assert.equal(colors.size, palette === 'default' ? 4 : 3)
  }
})

test('Le faisceau suit la lentille animée du FPS même au zoom, teste la profondeur et garde une taille minimale', () => {
  const g = range(wall(24)),
    scene = new Scene()
  const camera = new PerspectiveCamera(35, 1.77, 0.025, 550)
  camera.position.set(0, 1.6, 0)
  camera.updateMatrixWorld()
  const hands = new PerspectiveCamera(72, 1.77, 0.025, 5)
  const gun = createWeapon('rifle', spec)
  const rig = laserRig(scene)
  for (const recoil of [0, 0.5, 1]) {
    gun.userData.animate({ time: 3 + recoil, recoil })
    rig.update(g, gun, camera, hands, 0.5, {})
    const emitter = new Vector3()
      .fromBufferAttribute(rig.beam.geometry.attributes.position, 0)
      .project(camera)
    const glass = gun.localToWorld(new Vector3().fromArray(gun.userData.laserSocket)).project(hands)
    near(emitter.x, glass.x, 1e-6)
    near(emitter.y, glass.y, 1e-6)
    assert.ok(rig.spot.visible && rig.spot.material.depthTest && rig.beam.material.depthTest)
    assert.ok(rig.spot.material.uniforms.diameter.value >= 13)
    near(rig.spot.position.z, -24, 0.03)
  }
  rig.hide()
  assert.ok(!rig.spot.visible && !rig.beam.visible)
  gun.userData.dispose()
})

test('Le rayon suit le module de l’arme portée en vue épaule', () => {
  const g = range({ ...wall(35), w: 40 })
  const scene = new Scene()
  const actor = createActor('player', 0, custom(5))
  scene.add(actor)
  const gun = actor.getObjectByName('field-weapon')
  const rig = laserRig(scene)
  const camera = new PerspectiveCamera(65, 1.77, 0.025, 550)
  for (const yaw of [0, 0.35, -0.28]) {
    actor.rotation.y = g.player.yaw = yaw
    actor.userData.animate({ time: 3 + yaw, recoil: 0.5 })
    const point = rig.update(g, gun, camera, null, 1.5, { contrast: true })
    const start = gun.localToWorld(new Vector3().fromArray(gun.userData.laserSocket))
    const beam = new Vector3().fromBufferAttribute(rig.beam.geometry.attributes.position, 0)
    near(start.distanceTo(beam), 0, 1e-5)
    near(point.z, -35)
    near(point.x, -Math.tan(yaw) * 35)
  }
  actor.userData.dispose()
})

test('Un obstacle devant la lentille latérale intercepte le faisceau même si la visée reste libre', () => {
  const g = range(wall(12), { x: 0.22, z: -2.1, d: 0.2, w: 0.18, h: 3 })
  const scene = new Scene()
  const camera = new PerspectiveCamera(68, 1.77, 0.025, 550)
  const rig = laserRig(scene)
  const gun = createWeapon('rifle', custom(6), true)
  gun.position.set(0.19, 1.47, -0.28)
  near(laserCast(g, spec).impact.z, -12)
  const spot = rig.update(g, gun, camera, null, 1, {})
  near(spot.z, -2)
  assert.ok(spot.x > 0.13)
  gun.userData.dispose()
})

test('Le faisceau rencontre la pente et les cassures de terrain en montagne', () => {
  const g = range()
  g.phase = 'alps'
  Object.assign(g.player, { z: 16, pitch: 0, y: 0 })
  const ray = laserCast(g, spec)
  assert.ok(ray.solid)
  near(ray.impact.z, 16 - 1.6 * 4)
})
