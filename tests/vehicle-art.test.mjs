import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { PerspectiveCamera, ShaderLib, Vector3 } from 'three'
import { instantiateVehicle, chaseCamera } from '../src/fleet-art.mjs'
import { parking } from '../src/vehicles.mjs'
import { impact } from '../src/vehicle-impact.mjs'
import { vehiclePose, receiveFleet } from '../src/vehicle-smoothing.mjs'

test('les trois modèles supportent les avaries, les gerbes d’eau et la caméra du tireur', async () => {
  const bytes = await readFile(new URL('../src/art/fleet.glb', import.meta.url))
  const source = (await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')).scene
  const camera = new PerspectiveCamera()
  for (const v of parking().slice(0, 3)) {
    v.seats[0] = 0
    if (v.kind !== 'bike') v.seats[1] = 1
    const g = {
      player: { slot: 0, role: 'driver' },
      mates: [{ slot: 1, attack: 0.9, hp: 100 }],
      vehicle: v,
      time: 4.7,
      events: [],
    }
    const model = instantiateVehicle(v, false, source)
    const shader = { ...ShaderLib.standard, uniforms: {} }
    model.children[0].material.onBeforeCompile(shader)
    assert.ok(shader.fragmentShader.includes('panelDamage'))
    impact(g, v, { x: v.x, y: 0.62, z: v.z - 2.2 }, 55, 'crash')
    v.engine = 19
    v.tank = 33
    v.wheels[0] = 0
    v.v = 6
    v.water = 0.8
    g.time += 0.05
    chaseCamera(g, camera)
    model.userData.update(g, {}, camera)
    model.updateMatrixWorld(true)
    assert.ok(camera.position.toArray().every(Number.isFinite))
    const effects = model.children.filter((c) => c.isInstancedMesh)
    assert.equal(effects.filter((c) => c.visible).length, 2)
    model.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
    if (v.kind !== 'bike') {
      Object.assign(g.player, { slot: 1, role: 'gunner', yaw: 1, pitch: -0.16 })
      chaseCamera(g, camera)
      assert.equal(camera.position.y, v.gunHeight)
      assert.ok(Math.abs(camera.getWorldDirection(new Vector3()).y - Math.sin(g.player.pitch)) < 1e-8)
    }
    g.time += 1
    v.water = 0
    v.engine = 100
    model.userData.update(g, {}, camera)
    assert.ok(effects.every((c) => !c.visible))
    model.userData.dispose()
  }
})

test('la pose distante interpole les paquets sans dépasser la dernière position validée', () => {
  const fleet = parking()
  const first = fleet[0]
  const next = structuredClone(fleet)
  next[0].v = 12
  next[0].x += 0.8
  const received = receiveFleet(fleet, next, 120)
  assert.equal(received[0], first)
  assert.equal(first.x, next[0].x)
  assert.ok(Math.abs(vehiclePose(first, 120).x - (first.x - 0.8)) < 1e-6)
  assert.ok(Math.abs(vehiclePose(first, 120 + 1000 / 30).x - (first.x - 0.4)) < 1e-6)
  assert.equal(vehiclePose(first, 800).x, first.x)
})
