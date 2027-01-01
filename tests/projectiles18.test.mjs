import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { createGame, combat, deploy, land } from '../src/simulation.mjs'
import { reportShot, shotEnd, rivalShot } from '../src/shot-path.mjs'
import { Tracers, barrelOrigin } from '../src/tracers.mjs'
import { gunIds, tuned } from '../src/armory.mjs'
import { createSpace } from '../src/sim-space.mjs'
import { createVisit, visitStep } from '../src/refuge.mjs'
import { createWeapon } from '../src/models-weapons.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { profile } from '../src/profile.mjs'
import { sharedShot } from '../scripts/broadcast-plan.mjs'
const dt = 1 / 60
function ground() {
  const g = createGame({ mode: 'horde', seed: 25 })
  deploy(g)
  land(g)
  g.events = []
  g.actors = []
  g.destructibles = []
  return g
}
test('24 armes au refuge : une trajectoire par projectile, y compris les ratés et les gerbes', () => {
  for (const weapon of gunIds) {
    const g = createVisit({ weapon })
    visitStep(g, { fire: true }, dt)
    const shot = g.events.find((e) => e.type === 'shot')
    assert.equal(shot.path.length, 3 + 4 * tuned(weapon).pellets)
    assert(shot.path.every(Number.isFinite))
    assert.ok(shot.path[5] < -8)
    assert.equal(g.shots, 1)
  }
})
test('un tir au travers du vitrage a pour extrémité la cible réelle', () => {
  const g = ground()
  g.destructibles = [{ kind: 'glass', hp: 6, w: 3, d: 0.1, h: 2.6, x: 0, z: -2 }]
  const a = spawn(g, 'walker', { x: 0, z: -6 })
  combat(g, { fire: true, aim: true }, dt)
  const shot = g.events.find((e) => e.type === 'shot')
  assert.ok(g.events.some((e) => e.type === 'penetrate'))
  assert(Math.abs(shot.path[5] - a.z) < 0.1)
  assert.equal(shot.path[6], 3)
  assert.equal(g.player.ammo, 29)
  combat(g, { fire: true }, dt)
  assert.equal(g.events.filter((e) => e.type === 'shot').length, 1)
})
test('une balle manquée se termine au mur ou au sol, sans créer de dégâts fictifs', () => {
  const g = ground()
  g.baseSpace = createSpace([{ x: 0, z: -7, w: 4, d: 2, h: 4 }])
  const e = reportShot(g)
  shotEnd(g, e, 0, 0, 90)
  shotEnd(g, e, 0, -Math.PI / 4, 90)
  assert.ok(Math.abs(e.path[5] + 6) < 0.008)
  assert.ok(Math.abs(e.path[9] + 1.6) < 0.008)
  assert.equal(e.path[6], 1)
  assert.equal(g.events.length, 1)
  const rival = rivalShot({ id: 4, x: 0, y: 0, z: -9 }, g.player, false)
  assert.notEqual(rival.path[3], g.player.x)
})
test('origine à la bouche équipée en visée et en vue extérieure, quelle que soit la focale', () => {
  for (const code of ['00000', '01000']) {
    const weapon = createWeapon('rifle', tuned('rifle', { rifle: code }))
    weapon.position.set(0.13, -0.15, -0.2)
    const view = new PerspectiveCamera(66, 16 / 9, 0.01, 55)
    for (const angle of [29, 75, 92]) {
      const camera = new PerspectiveCamera(angle, 16 / 9, 0.05, 110)
      camera.position.set(6, 1.66, 11)
      camera.rotation.y = 0.34
      camera.updateMatrixWorld()
      const socket = weapon.getObjectByName('muzzle-flash').getWorldPosition(new Vector3())
      assert.ok(socket.distanceTo(barrelOrigin(weapon, camera)) < 0.001)
      const point = barrelOrigin(weapon, camera, view).project(camera)
      socket.project(view)
      assert.ok(Math.hypot(point.x - socket.x, point.y - socket.y) < 0.001)
    }
    weapon.userData.dispose()
  }
})
test('lot borné, course avant, révélation tardive et purge au changement de phase', () => {
  const scene = new Scene(),
    batch = new Tracers(scene)
  const camera = new PerspectiveCamera(70, 1, 0.05, 100)
  const g = ground()
  const draw = (s = {}) => batch.draw(g, camera, null, null, 720, 720, s)
  for (let i = 0; i < 130; i++)
    batch.enqueue({ type: 'shot', path: [0, 0, -1, 0, 0, -13, 1] }, g.phase, g.time)
  draw()
  const z = batch.position.getZ(1)
  assert.ok(batch.mesh.visible && batch.mesh.geometry.drawRange.count <= 96 * 6)
  g.time += 0.034
  draw()
  assert.ok(batch.position.getZ(1) < z)
  g.phase = 'drop'
  draw()
  assert.equal(batch.mesh.visible, false)
  batch.enqueue({ type: 'shot', path: [0, 0, -1, 0, 0, -13, 1] }, g.phase, g.time)
  draw({ tracers: false })
  assert.equal(batch.queue.length, 0)
  assert.equal(profile().settings.tracers, true)
  assert.equal(profile({ settings: { tracers: false } }).settings.tracers, false)
})

test('le projectile avance entre deux trames du serveur espacées de 133 ms', () => {
  let now = 890
  const batch = new Tracers(new Scene(), () => now)
  const camera = new PerspectiveCamera(70, 1, 0.05, 100)
  const g = { net: true, phase: 'ground', time: 23 }
  batch.enqueue({ type: 'allyShot', path: [0, 0, -1, 0, 0, -11, 1] }, g.phase, g.time)
  const draw = () => batch.draw(g, camera, null, null, 720, 720, {})
  draw()
  const z = batch.position.getZ(1)
  now += 0.033
  draw()
  assert.ok(batch.position.getZ(1) < z)
  now += 0.09
  draw()
  assert.equal(batch.mesh.visible, false)
})

test('avions distincts, portée du son et confidentialité du tir avec silencieux', () => {
  const g = ground()
  g.duel = true
  const gun = tuned('rifle', { rifle: '01000' })
  const e = { ...reportShot(g, gun), slot: 0 }
  assert.ok(e.quiet && e.quiet < 1)
  const [x, , z] = e.path
  g.squad = [
    { x, z, side: 1 },
    { x, z, side: 2 },
    { x, z, side: 1 },
  ]
  assert.equal(sharedShot(g, 1, { ...e, wing: 1 }), undefined)
  assert.equal(sharedShot(g, 1, e).type, 'enemyShot')
  assert.equal(sharedShot(g, 1, e).path, undefined)
  assert.equal(sharedShot(g, 2, e).path, e.path)
  g.squad[1].x += 50
  assert.equal(sharedShot(g, 1, e), undefined)
  delete e.quiet
  assert.equal(sharedShot(g, 1, e).path, e.path)
  g.squad[1].x += 63
  assert.equal(sharedShot(g, 1, e), undefined)
})
