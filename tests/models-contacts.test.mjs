import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Group, Texture, Vector3 } from 'three'
import { createActor } from '../src/models-actors.mjs'
import { createGame, step } from '../src/simulation.mjs'
import { contactFloor } from '../src/models-contacts.mjs'
import { cargoFloor, doorContact } from '../src/air-contact.mjs'
import { cargoInterior } from '../src/world-cabin.mjs'
import { door } from '../src/flight-cabin.mjs'
import { slabs } from '../src/heights-layout.mjs'
import { vehicleGrip } from '../src/vehicle-contact.mjs'

const location = (model, bone) => model.getObjectByName(bone).getWorldPosition(new Vector3())
const sides = [-1, 1]
const horizontal = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

test('poursuite réelle en soute à 30, 60 et 120 Hz, aucune glissade des appuis', () => {
  for (const hz of [30, 60, 120]) {
    const g = createGame({ flight: 'cargo', seed: 6, cinema: false, halo: true })
    const a = g.actors[0]
    const rig = createActor(a.kind, a.id)
    const start = a.z
    const anchors = new Map()
    let contacts = 0,
      steps = 0
    g.noise = { ...a, until: 0.12 }
    for (let k = 0; k < hz * 7; k++) {
      step(g, {}, 1 / hz)
      rig.position.set(a.x, a.y, a.z)
      rig.rotation.y = a.yaw
      rig.userData.animate({ ...a, time: g.time, world: g })
      if (a.rest || a.speed < 0.4) continue
      for (const side of sides) {
        const point = location(rig, 'ankle' + side)
        const gap = point.y - rig.scale.y * 0.117 - contactFloor(g, point.x, point.z, a.y)
        assert.ok(gap >= -0.001, 'semelle sous le plancher')
        if (Math.abs(gap) > 0.00001) {
          anchors.delete(side)
          continue
        }
        if (!anchors.has(side)) {
          anchors.set(side, point)
          steps++
        } else {
          assert.ok(horizontal(point, anchors.get(side)) < 0.001, 'cheville glissée')
          contacts++
        }
      }
    }
    assert.ok(Math.abs(a.z - start) > 4)
    assert.ok(steps >= 10 && contacts >= 3 * hz)
    rig.userData.dispose()
  }
})

test('la semelle suit la charnière animée du cargo et la hauteur des vraies marches de Bellevue', () => {
  const scene = new Group(),
    update = cargoInterior(scene, {}, () => 0.4)
  const hinge = scene.getObjectByName('cargo-hinge')
  const rig = createActor('runner', 4)
  update()
  const g = { phase: 'plane' }
  let range = 0
  for (let k = 0; k < 11 * 30; k++) {
    g.phaseTime = k / 30
    update(g, g.phaseTime)
    rig.position.set(0, cargoFloor(g, -6.47), -6.47)
    rig.userData.animate({ time: g.phaseTime, world: g })
    for (const side of sides) {
      const at = location(rig, 'ankle' + side)
      const boot = at.y - rig.scale.y * 0.117
      const panel = hinge.localToWorld(
        new Vector3(at.x, 0, (at.z - hinge.position.z) / Math.cos(hinge.rotation.x)),
      )
      assert.ok(Math.abs(boot - panel.y) < 0.001)
      range = Math.max(range, boot)
    }
  }
  assert.ok(range > 0.095)
  rig.userData.dispose()
  const stairs = slabs.filter((s) => s.kind === 'step')
  assert.ok(stairs.length > 100)
  for (const { x, z, y, h } of stairs)
    assert.ok(Math.abs(y + h - contactFloor({ phase: 'heights' }, x, z, y + h - 0.09)) < 0.001)
})

test('à Bellevue, les chevilles montent et descendent les marches sans dérive des appuis', () => {
  const stairs = slabs.filter((s) => s.kind === 'step' && s.site.id === 'estate' && s.floor === 0)
  assert.equal(stairs.length, 18)
  for (const direction of [1, -1]) {
    const rig = createActor('walker', 4)
    const g = { phase: 'heights' }
    const start = stairs.at(direction > 0 ? 0 : -1),
      end = stairs.at(direction > 0 ? -1 : 0)
    const ankles = new Map()
    let contacts = 0
    for (let i = 0; i < 300; i++) {
      const t = i / 299
      const z = start.z + (end.z - start.z) * t
      const y = start.y + (end.y - start.y) * t + start.h - 0.09
      rig.position.set(start.x, y, z)
      rig.rotation.y = direction > 0 ? 0 : Math.PI
      rig.userData.animate({ time: i / 60, speed: Math.abs(end.z - start.z) / 5, world: g })
      for (const side of sides) {
        const point = location(rig, 'ankle' + side)
        const gap = point.y - rig.scale.y * 0.117 - contactFloor(g, point.x, point.z, y)
        assert.ok(gap >= -0.001)
        if (Math.abs(gap) > 0.00001) {
          ankles.delete(side)
          continue
        }
        if (!ankles.has(side)) ankles.set(side, point)
        else {
          assert.ok(point.distanceTo(ankles.get(side)) < 0.001)
          contacts++
        }
      }
    }
    assert.ok(contacts > 250)
    rig.userData.dispose()
  }
})

test('porte gauche ou droite, la cible du poignet suit le levier pendant la rotation et la descente', () => {
  const scene = new Group()
  const animate = door(scene, {}, new Texture(), 0, 'jam')
  const player = createActor('player', 32)
  for (const side of sides)
    for (let i = 1; i <= 55; i++) {
      const crank = i / 100,
        f = { side, crank }
      animate(f)
      const goal = doorContact(f, crank)
      const lever = location(scene, 'release-jam')
      assert.ok(lever.distanceTo(goal) < 0.001)
      player.position.set(1.71 * side, 0, 1.32 + side * 0.013)
      player.rotation.y = (-side * Math.PI) / 2
      player.userData.animate({ time: crank, doorGrip: goal })
      if (goal.weight >= 0.9999) assert.ok(location(player, 'hand-1').distanceTo(lever) < 0.001)
    }
  assert.equal(doorContact({ opened: true }, 0.15), null)
  player.userData.dispose()
})

test('le poignet infecté adhère à la tôle du véhicule GLB pendant que la voiture tourne', async () => {
  const bytes = await readFile(new URL('../src/art/fleet.glb', import.meta.url))
  const source = (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')).scene
  for (const hz of [30, 60, 120]) {
    const model = createActor('walker', 79)
    const shell = source.getObjectByName('car').clone()
    const root = new Group()
    root.add(shell)
    const v = { kind: 'car', radius: 0.94, v: 0.6, x: 0, z: 0 },
      body = { alert: 1, lost: 0, y: 0 }
    const models = new Map([[v, root]])
    model.position.set(1.34, 0, 0)
    model.rotation.y = Math.PI / 2
    let mount
    for (let i = 0; i < hz * 0.6; i++) {
      const g = { phase: 'ground', time: i / hz, vehicles: [v] }
      root.position.z = g.time * 0.3
      root.rotation.y = g.time * 0.2
      const goal = vehicleGrip(g, model, body, models)
      model.userData.animate({ world: g, time: g.time, doorGrip: goal })
      if (g.time < 0.16) continue
      assert.equal(goal.weight, 1)
      const point = location(model, 'hand' + goal.arm)
      assert.ok(point.distanceTo(goal) < 0.001)
      shell.worldToLocal(point)
      mount ??= point
      assert.ok(point.distanceTo(mount) < 0.001)
    }
    model.userData.dispose()
  }
})
