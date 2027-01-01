import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { clear, navigator, distance } from '../src/sim-space.mjs'
import { saveTrail, resumeTrails } from '../src/earth-save.mjs'
import { stops } from '../src/earth-trail.mjs'
import { bridges } from '../src/earth-cycle.mjs'

const options = { mode: 'earth', sector: 'utrecht', seed: 42 }
function rider() {
  const g = createGame(options)
  deploy(g)
  land(g)
  tick(g, { use: true })
  tick(g, { use: true })
  assert.ok(g.player.ridingBike)
  return g
}
function tick(g, action, dt = 1 / 30) {
  g.actors = []
  step(g, action, dt)
}
function restore(g) {
  const mem = g.testStorage ?? new Map()
  const storage = { getItem: (k) => mem.get(k), setItem: (k, v) => mem.set(k, v) }
  assert.ok(saveTrail(g, storage))
  assert.equal(mem.size, 1)
  const fresh = createGame(options)
  assert.ok(resumeTrails(fresh, storage))
  assert.deepEqual(fresh.earth.bike, g.earth.bike)
  assert.deepEqual(fresh.earth.locks, g.earth.locks)
  assert.equal(fresh.player.ridingBike, g.earth.bike.mounted)
  assert.equal(fresh.vehicles.length, 0)
  fresh.testStorage = mem
  return fresh
}
test('Utrecht · deux ponts, vélo sur onze kilomètres, reprise en selle, six relais et stationnement', (t) => {
  let g = rider()
  for (const stop of [...stops.slice(1), ...stops.slice(0, 5).reverse()]) {
    const nav = navigator(g),
      p = g.player
    let frames = 30 * 1100
    while (distance(p, stop) > 1.4 && frames-- > 0) {
      const v = nav(p, stop, g.time)
      p.yaw = Math.atan2(p.x - v.x, p.z - v.z)
      tick(g, { forward: 1, sprint: true })
      assert.ok(!g.baseSpace.solid(p.x, p.z, 0.31))
    }
    assert.ok(frames > 0, JSON.stringify({ x: p.x, z: p.z, stop, locks: g.earth.locks }))
    if (stop.code === 'T3') g = restore(g)
    tick(g, { use: true })
  }
  assert.ok(g.earth.trail.done)
  assert.deepEqual(
    g.earth.locks.map((v) => v.crossings),
    [2, 2],
  )
  assert.ok(g.earth.bike.metres > 10400)
  t.diagnostic(Math.round(g.earth.bike.metres) + ' m, ' + Math.round(g.time) + ' s')
  tick(g, { jump: true })
  assert.equal(g.player.ridingBike, false)
  const parked = structuredClone(g.earth.bike)
  g = restore(g)
  assert.deepEqual(g.earth.bike, parked)
  tick(g, { use: true })
  assert.equal(g.player.ridingBike, true)
})
test('Utrecht · freinage, pont fermé, sauvegarde pendant sa descente et occupation du tablier', () => {
  let g = rider()
  const b = bridges[0]
  const set = (d) => {
    const [x, z] = b.at(d)
    Object.assign(g.player, { x, z, yaw: Math.atan2(-b.dx, -b.dz) })
    Object.assign(g.earth.bike, { x, z })
  }
  set(-10)
  const to = { x: b.x, z: b.z }
  assert.equal(clear(g.player, to, 0, 0, 0.32, g), false)
  for (let i = 0; i < 34; i++) tick(g, { forward: 1 })
  assert.ok(b.along(g.player.x, g.player.z) < -b.half)
  assert.ok(g.earth.locks[0].lift > 0)
  g = restore(g)
  for (let i = 0; i < 108; i++) tick(g, { forward: -1 })
  assert.equal(g.earth.bike.speed, 0)
  assert.ok(clear(g.player, to, 0, 0, 0.32, g))
  set(0)
  tick(g, { jump: true })
  Object.assign(g.player, stops[0])
  for (let i = 0; i < 330; i++) tick(g, {})
  assert.equal(g.earth.locks[0].lift, 0)
})

import { createActor } from '../src/models.mjs'
import { Vector3 } from 'three'
import { readField } from '../src/field-report.mjs'

test('Utrecht · appuis des deux pédales et des deux poignées à 30, 60 et 120 Hz', () => {
  const rig = createActor('player', 0)
  const mesh = rig.children.find((c) => c.isLOD).getObjectForDistance(1)
  const bones = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b]))
  const pos = new Vector3()
  for (const fps of [30, 60, 120])
    for (let i = 0; i < fps; i++) {
      const crank = (i * 2 * Math.PI) / fps
      rig.userData.animate({ time: 2 + i / fps, speed: 8, riding: true, crank })
      rig.updateMatrixWorld(true)
      for (const s of [-1, 1]) {
        bones['ankle' + s].getWorldPosition(pos)
        assert.ok(
          Math.hypot(
            pos.x - s * 0.147,
            pos.y - 0.437 - s * 0.165 * Math.cos(crank),
            pos.z - 0.066 + s * 0.165 * Math.sin(crank),
          ) < 0.001,
        )
        bones['hand' + s].getWorldPosition(pos)
        assert.ok(Math.hypot(pos.x - s * 0.364, pos.y - 1.207, pos.z + 0.25) < 0.001)
      }
    }
})
test('Utrecht · le GPS retrouve le vélo garé et quitte sa fréquence en selle', () => {
  const g = rider()
  tick(g, { jump: true })
  const gps = () => readField(g, { diegetic: true }, 'V')
  assert.equal(gps().channel, 'V')
  assert.ok(Number.isFinite(gps().pointer.metres))
  tick(g, { use: true })
  assert.equal(gps().channel, 'auto')
})
