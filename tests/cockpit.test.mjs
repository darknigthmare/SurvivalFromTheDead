import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { readFile } from 'node:fs/promises'
import { cargoPallet } from '../src/flight-aid-art.mjs'
import { door } from '../src/flight-cabin.mjs'
import { cargoInterior } from '../src/world-cabin.mjs'
import { station, cargo } from '../src/cargo-layout.mjs'
import { cockpitLanded } from '../src/cockpit.mjs'
import { createGame, step, deploy } from '../src/simulation.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { clear, distance } from '../src/sim-space.mjs'
import { glideWind } from '../src/terraces.mjs'

const dt = 1 / 60
function tick(g, n, input = {}) {
  for (let i = 0; i < n; i++) step(g, input, dt)
}
const create = (halo = false) => createGame({ flight: 'cargo', seed: 33, halo, cinema: false })
function walk(g, x, z) {
  const p = g.player
  for (let i = 0; i < 320; i++) {
    if (distance(p, { x, z }) < 0.074) return
    p.yaw = Math.atan2(p.x - x, p.z - z)
    tick(g, 1, { forward: 1 })
  }
  assert.fail('Arrêt à ' + [p.x, p.z] + ' vers ' + [x, z])
}
function enter(g, s) {
  walk(g, station.lane * s, 7.297)
  walk(g, station.lane * s, 9.786)
  walk(g, 0.232 * s, 9.794)
  walk(g, 0.232 * s, 10.577)
  g.player.yaw = Math.PI
}
function exit(g, s) {
  walk(g, g.player.x, 9.795)
  walk(g, s * station.lane, 9.795)
  walk(g, s * station.lane, 7.31)
  walk(g, s * 0.49, -4.21)
  g.player.yaw = 0
  tick(g, 1, { jump: true })
  assert.equal(g.phase, 'drop')
}
for (const s of [-1, 1])
  for (const halo of [false, true])
    test(
      'Poste 07 · ' + (s > 0 ? 'clinique' : 'tour') + ' à pied aller-retour ' + (halo ? 'HALO' : 'Express'),
      () => {
        const g = create(halo)
        const p = g.player
        const base = p.medkits
        enter(g, s)
        tick(g, 1, { use: true })
        tick(g, 73)
        assert.equal(g.cockpit.channel, s > 0 ? 'medical' : 'guide')
        exit(g, s)
        assert.equal(g.cockpit.airborne, true)
        assert.equal(g.flightReport.cockpit, g.cockpit.channel)
        assert.equal(p.medkits, base)
        if (halo) {
          tick(g, 342)
          tick(g, 1, { jump: true })
          tick(g, 72)
          const wind = glideWind(g, p, p.descent)
          const factor = s > 0 ? 1 : 0.28
          assert.ok(Math.abs(wind.x * factor - p.descent.wind.x) < 0.001)
          assert.ok(Math.abs(wind.z * factor - p.descent.wind.z) < 0.001)
        } else {
          tick(g, 60, { forward: 1 })
          assert.ok(Math.abs(p.z + (s > 0 ? 4.5 : 5.94)) < 0.021)
        }
        for (let i = 0; i < 2200 && g.phase === 'drop'; i++) tick(g, 1)
        assert.equal(g.phase, 'ground')
        assert.equal(g.cockpit.delivered, true)
        cockpitLanded(g)
        assert.equal(p.medkits, base + Number(s > 0))
      },
    )

test('Poste 07 · interruption, panne, fusibles des deux passages et franchissement automatique', () => {
  for (const s of [-1, 1]) {
    const g = create(true)
    enter(g, s)
    tick(g, 1, { use: true })
    tick(g, 16)
    walk(g, s * 0.293, 9.741)
    tick(g, 3)
    assert.equal(g.cockpit.task, null)
    while (g.phaseTime < 9.55) tick(g, 1)
    assert.equal(g.cockpit.fault, true)
    walk(g, s * station.lane, 9.754)
    walk(g, s * station.lane, 8.678)
    tick(g, 1, { use: true })
    tick(g, 43)
    assert.equal(g.cockpit.fault, false)
    walk(g, s * station.lane, 9.779)
    walk(g, s * 0.226, 9.778)
    walk(g, s * 0.226, 10.528)
    tick(g, 1, { use: true })
    tick(g, 71)
    assert.equal(g.cockpit.channel, s > 0 ? 'medical' : 'guide')
    deploy(g)
    const points = g.insert.exit.paths[0].way.map(([x, z]) => ({ x, z }))
    assert.equal(points.at(-1).z, -9.68)
    assert.ok(points.some((p) => p.z === 7.53))
    for (let i = 1; i < points.length - 1; i++)
      assert.ok(clear(points[i - 1], points[i], 1, 1, 0.329, { phase: 'plane' }))
  }
})

test('Poste 07 · un seul canal partagé, reprise en émission puis une trousse par survivant', () => {
  const h = createTeam(['rifle', 'smg'], 36, 'cargo')
  provision(h, newBase(), [])
  h.squad.forEach((p, i) => Object.assign(p, { x: i ? -0.31 : 0.31, z: 10.33 }))
  const kits = h.squad.map((p) => p.medkits)
  teamStep(h, [{ use: true }, { use: true }])
  for (let i = 0; i < 32; i++) teamStep(h)
  const g = decode(encode({ id: 'vol', g: h })).g
  assert.ok(snapshot(g, 1).cockpit.task.progress > 0.3)
  for (let i = 0; i < 64; i++) teamStep(g)
  assert.equal(g.cockpit.channel, 'medical')
  g.player.z = -5
  g.squad[0].z = -5
  teamStep(g, [{ jump: true }])
  assert.equal(g.phase, 'drop')
  for (let i = 0; i < 410 && g.phase === 'drop'; i++) teamStep(g)
  assert.equal(g.phase, 'ground')
  assert.deepEqual(
    g.squad.map((p) => p.medkits),
    kits.map((k) => k + 1),
  )
})

test('Cotes 3D · brancard Aster, portes latérales, passages de la soute et pupitre', async () => {
  const file = await readFile(new URL('../src/art/medevac.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    '',
  )
  const size = new T.Box3().setFromObject(scene, true).getSize(new T.Vector3())
  assert.deepEqual(
    size.toArray().map((a) => Math.round(a * 1000)),
    [718, 1784, 2141],
  )
  for (let i = 0; i < 3; i++) {
    const load = cargoPallet(i)
    const pallet = load.getObjectByName('palette')
    const dim = new T.Box3().setFromObject(pallet, true).getSize(new T.Vector3())
    assert.deepEqual(
      dim.toArray().map((a) => Math.round(a * 1000)),
      [1200, 144, 1000],
    )
    const full = new T.Box3().setFromObject(load, true)
    assert.ok(full.max.y < 1.35 && full.max.x < 0.601 && full.max.z < 0.501)
  }
  const ray = new T.Raycaster()
  function measure(g, x, y, z, dx, dy, dz) {
    g.updateMatrixWorld(true)
    ray.set(new T.Vector3(x, y, z), new T.Vector3(dx, dy, dz))
    return ray.intersectObjects(g.children, true).find((h) => h.object.parent.visible)?.distance ?? Infinity
  }
  const group = new T.Group()
  cargoInterior(group, {}, () => 0.37)
  for (const s of [-1, 1]) {
    const x = station.lane * s
    assert.ok(measure(group, x, 1.52, 7.85, 0, 0, 1) > 1.77)
    const width =
      measure(group, x, 1.53, cargo.front, -1, 0, 0) + measure(group, x, 1.53, cargo.front, 1, 0, 0)
    assert.ok(Math.abs(width - station.gateway) < 0.001)
    assert.ok(Math.abs(measure(group, x, 0.04, cargo.front + 0.04, 0, 1, 0) - 2.104) < 0.01)
  }
  for (const which of ['exit', 'jam']) {
    const cabin = new T.Group()
    const update = door(cabin, {}, null, 0, which)
    update({ side: 1, opened: true, crank: 1 })
    const sign = which === 'exit' ? -1 : 1
    assert.equal(measure(cabin, 0, 1.01, 1.32, sign, 0, 0), Infinity)
    const width =
      measure(cabin, sign * 2.18, 0.88, 1.32, 0, 0, -1) + measure(cabin, sign * 2.18, 0.88, 1.32, 0, 0, 1)
    assert.ok(Math.abs(width - 1.233) < 0.001)
    const head = measure(cabin, sign * 2.18, 0.3, 1.32, 0, 1, 0)
    assert.ok(Math.abs(head - 1.606) < 0.001)
  }
})
