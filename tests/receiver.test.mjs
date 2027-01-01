import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { profile, modes, initialBindings } from '../src/profile.mjs'
import { createCrate, createWeapon } from '../src/models.mjs'
import { gesture, handAction } from '../src/models-reach.mjs'
import { frequencies, fieldDisplay, bearing, readField } from '../src/field-report.mjs'
import { focusedCase } from '../src/search.mjs'
import { createVisit } from '../src/refuge.mjs'

const settings = profile().settings
test('Le dernier profil garde les touches déjà affectées et peut désactiver le récepteur', () => {
  const keys = { ...initialBindings, use: 'KeyI' }
  delete keys.inspect
  const s = profile({ settings: { keys, diegetic: false } }).settings
  assert.equal(s.keys.use, 'KeyI')
  assert.notEqual(s.keys.inspect, 'KeyI')
  assert.ok(settings.diegetic)
  assert.ok(!fieldDisplay({}, s))
  assert.ok(!fieldDisplay({ turned: true }, settings))
})
test('Le récepteur obtient un ordre en vol, en chute, sur chaque terrain et au refuge', () => {
  const check = (g) => {
    const f = readField(g, settings)
    assert.ok(f.nav)
    assert.doesNotMatch(f.nav, /undefined|NaN/)
    assert.ok(Number.isFinite(f.heading))
  }
  for (const mode of Object.keys(modes)) {
    const g = createGame({ mode, halo: true, cinema: false, seed: 123 })
    check(g)
    deploy(g)
    check(g)
    land(g)
    step(g, {}, 1 / 60)
    check(g)
  }
  check(createVisit(profile()))
})
test('La flèche tourne avec le cap et le terminal ne révèle aucune balise en hardcore', () => {
  const p = { x: 0, z: 0, yaw: 0 }
  assert.equal(bearing(p, { x: 0, z: -5 }).angle, 0)
  assert.equal(bearing(p, { x: 1, z: 0 }).angle, Math.PI / 2)
  p.yaw = -Math.PI / 2
  assert.equal(bearing(p, { x: 1, z: 0 }).angle, 0)
  const g = createGame({ mode: 'hardcore' })
  deploy(g)
  land(g)
  assert.deepEqual(frequencies(g), [{ id: 'auto' }])
})
test('Un choix manuel de circuit disparaît quand les volets reçoivent le courant', () => {
  const g = createGame({ mode: 'tokyo' })
  deploy(g)
  land(g)
  Object.assign(g.tokyo, { radio: true })
  const before = JSON.stringify(g.tokyo)
  assert.match(readField(g, settings, 'F').nav, /Clinique/)
  assert.equal(before, JSON.stringify(g.tokyo))
  Object.assign(g.tokyo, { power: 'G' })
  assert.equal(readField(g, settings, 'F').channel, 'auto')
})
test('Deux caisses à portée · la direction du regard départage le butin sans agrandir la portée', () => {
  const g = createGame({ mode: 'classic' })
  g.crates = [
    { x: 0, z: 1 },
    { x: 0, z: -1.64 },
    { x: 0, z: -2.61 },
  ]
  Object.assign(g.player, { x: 0, z: 0, yaw: 0 })
  assert.equal(focusedCase(g), g.crates[1])
  g.player.yaw = Math.PI
  assert.equal(focusedCase(g), g.crates[0])
  g.crates.splice(0, 2)
  assert.equal(focusedCase(g), undefined)
  const c = createCrate('medical')
  c.userData.animate({ opened: 1 })
  assert.ok(c.getObjectByName('charnière').rotation.x < -Math.PI / 2)
})
test('Le pansement reste dans la paume et le geste s’efface en visée ou pendant la recharge', () => {
  const g = createGame({ mode: 'tokyo' })
  const item = { start: 0, duration: 1, medical: true, phase: g.phase },
    controls = { hold: {} }
  const gun = createWeapon('rifle')
  const hand = gun.getObjectByName('support-hand'),
    pack = gun.getObjectByName('field-dressing')
  const rest = hand.position.clone()
  for (let i = 0; i <= 60; i++) {
    g.time = i / 60
    const pose = handAction(g, settings, controls, item)
    gun.userData.animate({ time: g.time, ...pose })
    const point = hand.getWorldPosition(new Vector3())
    assert.ok(point.toArray().every(Number.isFinite))
    if (i === 30) {
      assert.ok(pack.visible)
      assert.equal(pack.parent, hand)
      assert.ok(rest.distanceTo(hand.position) > 0.1)
    }
  }
  assert.equal(pack.visible, false)
  assert.ok(rest.distanceTo(hand.position) < 1e-5)
  g.time = 0.36
  for (const block of ['aim', 'reload', 'melee', 'carryPose']) {
    g.player[block] = 1
    assert.deepEqual(handAction(g, settings, controls, item), {})
    g.player[block] = 0
  }
  gun.userData.dispose()
})
test('Courbes FAIR 1 · les contraintes aux deux extrémités restent exactes à toute cadence', () => {
  for (const clip of ['reach', 'mag', 'weight'])
    for (let i = 0; i < 8; i++) {
      assert.equal(gesture(clip, 0, i), 0)
      assert.equal(gesture(clip, 1, i), 0)
      for (let j = 1; j < 120; j++) assert.ok(Number.isFinite(gesture(clip, j / 120, i)))
    }
})

import { movement, traceShot, weapons } from '../src/simulation.mjs'
import { readCommand } from '../src/team.mjs'
import { wakeRadius, visibility } from '../src/survival.mjs'
import { eyeLine } from '../src/stance.mjs'
import { createActor } from '../src/models.mjs'
test('Approche basse · transition, ouïe, vision, vitesse et ligne de tir partagent la posture', () => {
  const g = createGame({ mode: 'tokyo', seed: 543 })
  deploy(g)
  land(g)
  const p = g.player
  Object.assign(p, { x: 0, z: 68, yaw: 0, pitch: 0 })
  const a = { kind: 'walker', x: 0, z: 63, y: 0, hp: 50, radius: 0.4, height: 1.75 }
  g.actors = [a]
  const range = wakeRadius(g, p),
    sight = visibility(g, p, a)
  assert.ok(traceShot(g, 0, 0, weapons[g.weapon]).headshot)
  assert.equal(readCommand({ crouch: 1 }).crouch, false)
  for (let i = 0; i < 16; i++) movement(g, readCommand({ forward: 1, crouch: true }), 1 / 60)
  assert.ok(p.speed < 2 && p.speed > 1)
  assert.equal(p.crouch, 1)
  assert.ok(Math.abs(eyeLine(p) - 1.18) < 0.0001)
  assert.ok(wakeRadius(g, p) < range * 0.57)
  assert.ok(visibility(g, p, a) < sight)
  assert.equal(traceShot(g, 0, 0, weapons[g.weapon]).headshot, false)
  for (let i = 0; i < 15; i++) movement(g, { forward: 1, sprint: true, crouch: true }, 1 / 60)
  assert.equal(p.crouch, 0)
  assert.equal(eyeLine(p), 1.6)
  assert.ok(p.speed > 5)
})
test('Approche basse · bassin abaissé et chevilles au sol après flexion', () => {
  const model = createActor('player', 7)
  function position(name) {
    return model.getObjectByName(name).getWorldPosition(new Vector3())
  }
  model.userData.animate({ time: 1, crouch: 0, speed: 0 })
  const initial = position('hips'),
    ankle = position('ankle1')
  model.userData.animate({ time: 1, crouch: 1, speed: 0 })
  assert.ok(position('hips').y < initial.y - 0.3)
  assert.ok(Math.abs(position('ankle1').y - ankle.y) < 0.045)
  model.userData.dispose()
})
