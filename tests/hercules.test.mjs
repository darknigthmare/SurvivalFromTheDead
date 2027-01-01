import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { hercules } from '../src/hercules-art.mjs'
import { cargoInterior } from '../src/world-cabin.mjs'
import { cargo, cargoPlace, portholes, supply } from '../src/cargo-layout.mjs'
import { createGame, step } from '../src/simulation.mjs'
import { clear, move } from '../src/sim-space.mjs'
import { createTeam, dispatchFerry, teamStep, snapshot } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { focusedCase } from '../src/search.mjs'

const dt = 1 / 60
function close(actual, expected, tolerance = 0.001) {
  assert.ok(Math.abs(actual - expected) < tolerance, actual + ' / ' + expected)
}
function bounds(obj) {
  return new T.Box3().setFromObject(obj, true)
}

test('AC-130J · dimensions physiques du modèle, hélices, empennage et coque extérieure', () => {
  const scene = new T.Scene()
  const frame = hercules(scene, {}, null)
  const { root } = frame
  frame.update(0, true)
  const box = bounds(root)
  close(box.max.x - box.min.x, 40.41)
  close(box.max.z - box.min.z, 29.79)
  close(box.max.z, cargo.nose)
  close(box.max.y, cargo.fin)
  const rotors = root.children.filter((c) => c.name.startsWith('Hélice'))
  assert.equal(rotors.length, 4)
  const before = rotors.map((r) => r.rotation.z)
  const radii = []
  for (const rotor of rotors) {
    const v = rotor.children[0].geometry.attributes.position
    const tips = new Set()
    let max = 0
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        y = v.getY(i)
      const r = Math.hypot(x, y)
      max = Math.max(r, max)
      if (r > 2.04) tips.add((Math.round((Math.atan2(x, y) * 3) / Math.PI) + 6) % 6)
    }
    assert.equal(tips.size, 6)
    radii.push(max)
  }
  for (const r of radii) close(2 * r, 4.12, 0.05)
  frame.update(0.15, false)
  assert.ok(!root.getObjectByName('Cellule extérieure').visible)
  rotors.forEach((r, i) => {
    assert.notEqual(before[i], r.rotation.z)
    assert.ok(r.visible)
  })
})

test('AC-130J · le plancher, la rampe et les huit hublots sont mesurés dans les maillages', () => {
  const group = new T.Group()
  cargoInterior(group, {}, () => 0.37)
  group.updateMatrixWorld(true)
  const boundsDeck = bounds(group)
  close(boundsDeck.min.z, cargo.lip)
  close(cargo.front - cargo.hinge, 12.5)
  close(cargo.hinge - boundsDeck.min.z, 3.05)
  const ray = new T.Raycaster()
  function distance(x, y, z, dx, dy, dz) {
    ray.set(new T.Vector3(x, y, z), new T.Vector3(dx, dy, dz))
    return ray.intersectObjects(group.children, true)[0]?.distance ?? Infinity
  }
  for (let z = -7.25; z < 8; z += 0.18) {
    close(distance(0, 1.3, z, 0, -1, 0), 1.3)
    const headroom = distance(0, 1.3, z, 0, 1, 0) + 1.3
    assert.ok(headroom > 2.29)
  }
  for (const s of [-1, 1]) {
    for (const i of portholes) {
      const z = cargo.hinge + (cargo.floor * (i + 0.5)) / 12
      assert.equal(distance(0, 1.52, z, s, 0, 0), Infinity)
      close(distance(0, 1.52, z - 0.36, s, 0, 0), 1.56, 0.058)
    }
  }
})

test('AC-130J · collision du pont, caisse accessible, allée, seuil de saut et secours', () => {
  const g = createGame({ seed: 110, halo: true, cinema: false })
  const p = g.player
  assert.equal(g.crates.length, 1)
  assert.deepEqual([g.crates[0].x, g.crates[0].z], [supply.x, supply.z])
  const far = { x: 2, z: 5 }
  assert.equal(clear(p, far, 1.6, 1.6, 0, g), false)
  for (const side of [-1, 1]) {
    const actor = { ...p }
    move(actor, side * 11, 0, true, g)
    close(actor.x, side * (cargo.aisle / 2 - actor.radius))
    move(actor, 0, 18, true, g)
    close(actor.z, 10.219 - actor.radius) // Right and left pilot seats.
    move(actor, -actor.x, 0, true, g)
    move(actor, 0, 2, true, g)
    close(actor.z, 11.42 - actor.radius)
    move(actor, 0, -1.26, true, g)
    move(actor, side * 0.644, 0, true, g)
    move(actor, 0, -18, true, g)
    close(actor.z, cargo.lip + actor.radius)
  }
  for (let i = 0; i < 121 && p.z > 3.1; i++) step(g, { forward: 1 }, dt)
  assert.equal(focusedCase(g), g.crates[0])
  step(g, { use: true }, dt)
  assert.equal(g.crates.length, 0)
  for (let i = 0; i < 200 && g.phase === 'plane'; i++) step(g, { forward: 1, sprint: true, jump: true }, dt)
  assert.equal(g.phase, 'drop')
  assert.equal(g.flightReport.exit, 'rampe')
  assert.ok(g.insert.exit.paths[0].way[0][1] <= -4)
  assert.ok(g.insert.exit.paths[0].way.at(-1)[1] < cargo.lip)
  const idle = createGame({ seed: 110 })
  for (let i = 0; i < 1500 && idle.phase === 'plane'; i++) step(idle, {}, dt)
  assert.equal(idle.flightReport.exit, 'secours')
})

test('AC-130J · 50 disques distincts par appareil et aucune place dans les colis ou les infectés', () => {
  const g = createTeam(Array(100).fill('rifle'), 91, 'cargo', true)
  provision(g, newBase(), [])
  dispatchFerry(g)
  const diam = 0.68
  for (const w of [1, 2]) {
    const crew = g.squad.filter((p) => p.side === w)
    assert.equal(crew.length, 50)
    for (const p of crew) {
      assert.ok(clear(p, p, 0, 0, p.radius, g))
      for (const q of [...crew, ...g.wings[w - 1].actors]) {
        if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= diam)
      }
    }
  }
  for (let n = 1; n <= 50; n++)
    for (let i = 0; i < n; i++) {
      const a = cargoPlace(i, n)
      assert.ok(clear(a, a, 0, 0, diam / 2, g))
    }
  const squad = createTeam(Array(4).fill('rifle'), 91, 'cargo')
  provision(squad, newBase(), [])
  const crate = snapshot(squad, 0).crates[0]
  assert.equal(crate.y, 0.24)
  assert.equal(crate.yaw, Math.PI / 2)
  for (let k = 0; k < 200 && squad.phase === 'plane'; k++)
    teamStep(
      squad,
      squad.squad.map(() => ({ forward: 1, sprint: true, jump: true })),
    )
  assert.equal(squad.phase, 'drop')
})
