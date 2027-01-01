import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { crossingCamera, landingCamera, landingHull, landingWalker } from '../src/crossing-art.mjs'
import { createGame, land, deploy, step } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { berths, pilot } from '../src/crossing.mjs'

const cameraAt = (p) => {
  const c = new PerspectiveCamera()
  c.position.set(p.x, 1.67, p.z)
  c.rotation.set(0, p.yaw, 0, 'YXZ')
  return c
}
for (const dock of berths)
  test('Raccord vedette → terre · ' + dock.name, () => {
    const g = createGame({ mode: 'classic', seed: 41 })
    deploy(g)
    land(g)
    g.actors = []
    g.nextPack = 1e6
    const p = g.player
    Object.assign(p, { x: pilot.x, z: pilot.z })
    step(g, { use: true }, 1 / 60)
    Object.assign(g.crossing, {
      x: dock.x,
      z: -98,
      yaw: Math.PI,
      speed: 0,
      turn: 0,
      stage: 'in',
      engine: 'fixed',
    })
    const initial = cameraAt(p)
    crossingCamera(g.crossing, initial, true, p.slot)
    step(g, { use: true }, 1 / 60)
    assert.equal(g.crossing, null)
    const saved = JSON.stringify(g.mission)
    let previous = initial
    const time = g.time
    for (let i = 0; i < 240; i++) {
      g.time = time + i / 60
      const camera = cameraAt(p)
      const active = landingCamera(g, camera, { motion: true })
      if (i === 0) {
        assert.ok(active)
        assert.ok(initial.position.distanceTo(camera.position) < 1e-5)
        assert.ok(initial.quaternion.angleTo(camera.quaternion) < 1e-5)
      }
      assert.ok(previous.position.distanceTo(camera.position) < 0.31)
      assert.ok(previous.quaternion.angleTo(camera.quaternion) < 0.05)
      if (active) {
        const walker = landingWalker(g, p)
        assert.ok(Number.isFinite(walker.x + walker.z + walker.y))
      }
      previous = camera
    }
    assert.equal(previous.position.distanceTo(cameraAt(p).position), 0)
    assert.equal(saved, JSON.stringify(g.mission))
    g.time += 4
    assert.equal(landingHull(g), null)
  })

test('Secours à trois · trace répliquée, binôme visuel et reprise immédiate de la visée', () => {
  const g = createTeam(Array(3).fill('rifle'), 42, 'cargo', false, 'port')
  provision(g, newBase(), [])
  g.player.z = -6
  teamStep(g, [{ jump: true }])
  for (let i = 0; i < 390 && g.phase === 'drop'; i++) teamStep(g)
  g.actors = []
  g.nextPack = 1e6
  g.horde = 0
  g.squad.forEach((p, i) => Object.assign(p, { x: pilot.x + i * 0.66, z: pilot.z }))
  for (let i = 0; i < 3; i++) {
    const cmds = []
    cmds[i] = { use: true }
    teamStep(g, cmds)
  }
  g.squad[2].down = 26
  Object.assign(g.crossing, { towing: 1 / 120, tow: { x: 0, z: -98 } })
  teamStep(g)
  assert.equal(g.crossing, null)
  assert.equal(g.mission.sailed, undefined)
  const frame = snapshot(g, 0)
  assert.deepEqual(frame.mission.landing, g.mission.landing)
  g.time += 1.2
  const crew = g.squad.map((a) => landingWalker(g, a))
  assert.deepEqual(
    crew.map((a) => a.carry),
    ['front', 'rear', 'stretcher'],
  )
  assert.equal(g.squad[0].carryPose ?? null, null)
  const camera = cameraAt(g.player)
  assert.equal(landingCamera(g, camera, { motion: false }), false)
  assert.equal(landingCamera(g, camera, { motion: true }), true)
  g.player.aim = 1
  assert.equal(landingCamera(g, camera, { motion: true }), false)
  g.player.aim = 0
  assert.equal(landingCamera(g, camera, { motion: true }), false)
})
