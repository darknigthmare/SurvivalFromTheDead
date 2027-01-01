import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { profile } from '../src/profile.mjs'
import { altitudes, AUTO } from '../src/deployment.mjs'
import { skydive } from '../src/skydive-art.mjs'
import { createGame, deploy, step } from '../src/simulation.mjs'
import { createTeam, snapshot, teamStep } from '../src/team.mjs'
import { terraces } from '../src/terraces.mjs'
import { encode, decode } from '../scripts/relay.mjs'
import { provision, newBase } from '../src/outpost.mjs'

const dt = 1 / 60
function jump(autoDeploy) {
  const g = createGame({ halo: true, cinema: false, autoDeploy, seed: 7643 })
  deploy(g)
  return g
}

test('HALO · profil neuf, migration, Express et choix persistants du seuil', () => {
  for (const data of [undefined, {}, { settings: {} }, { settings: { autoDeploy: 1 } }]) {
    const p = profile(data)
    assert.equal(p.halo, true)
    assert.equal(p.settings.autoDeploy, 75)
  }
  for (const autoDeploy of altitudes) {
    const p = profile({ halo: false, settings: { autoDeploy } })
    assert.equal(p.halo, false)
    assert.equal(profile(JSON.parse(JSON.stringify(p))).settings.autoDeploy, autoDeploy)
  }
  for (const invalid of [-1, true, '100', 9000, 0, null]) {
    assert.equal(jump(invalid).player.descent.autoDeploy, AUTO)
  }
})

test('HALO · aucune ouverture anticipée, y compris en piqué, et temps réel sous 155 m', (t) => {
  for (const choice of altitudes) {
    for (const sprint of [true, false]) {
      const g = jump(choice)
      const d = g.player.descent
      let start, fully
      for (let tick = 0; g.phase === 'drop' && tick < 2000; tick++) {
        const previous = d.altitude
        step(g, { sprint }, dt)
        if (!d.openedAt && previous < 155) assert.ok(Math.abs((previous - d.altitude) / dt - d.speed) < 1e-8)
        if (d.openedAt && !start) {
          start = g.phaseTime
          assert.ok(d.automatic && previous <= choice && previous > choice - 1.41)
          assert.equal(d.openedAt, previous)
        }
        if (d.open === 1 && !fully) {
          fully = d.altitude
          assert.ok(fully >= 21, String(fully))
        }
      }
      assert.equal(g.phase, 'ground')
      assert.ok(start && fully)
      t.diagnostic(JSON.stringify({ choice, sprint, start, opened: d.openedAt, fully, time: d.elapsed }))
    }
  }
})

test('HALO · le dernier saut manuel reste prioritaire au-dessus du seuil', () => {
  const g = jump()
  const d = g.player.descent
  while (d.altitude > 76.41) step(g, { sprint: true }, dt)
  assert.ok(d.altitude > 75 && d.altitude < 77 && !d.openedAt)
  const high = d.altitude
  step(g, { sprint: true, jump: true }, dt)
  assert.ok(!d.automatic)
  assert.equal(d.openedAt, high)
})

test('HALO · la voile freine même au-dessus de la plus haute terrasse après un piqué à 84 m/s', () => {
  const g = jump()
  const { player: p } = g,
    d = p.descent,
    roof = terraces[2].box
  g.phaseTime = 16
  Object.assign(p, { x: roof.x - 3, z: roof.z - 1 })
  Object.assign(d, { altitude: 100, speed: 84, elapsed: 16 })
  let margin
  for (let i = 0; g.phase === 'drop' && i < 540; i++) {
    step(g, { sprint: true }, dt)
    if (d.open === 1) margin ??= d.altitude - roof.h
  }
  assert.ok(margin > 6, String(margin))
  assert.equal(d.terrace, 3)
  assert.equal(p.y, roof.h)
  assert.equal(d.speed, 0)
})

test('HALO · les seuils personnels traversent la relève et les équipiers voient les deux états', () => {
  let g = createTeam(['rifle', 'smg'], 79, 'cargo', false, 'port')
  provision(g, newBase(), [])
  g.halo = true
  g.player.z = -5
  g.squad[1].autoDeploy = 135
  teamStep(g, [{ jump: true }])
  let resumed = false
  for (let tick = 0; g.phase === 'drop' && tick < 2200; tick++) {
    teamStep(g, [])
    if (!resumed && g.squad[1].descent.openedAt) {
      resumed = true
      g = decode(encode({ id: 'm18', g })).g
      const view = snapshot(g, 0)
      assert.equal(view.player.descent.autoDeploy, AUTO)
      assert.equal(view.player.descent.stage, 'fall')
      assert.equal(view.mates[0].descent.autoDeploy, 135)
      assert.equal(view.mates[0].descent.stage, 'opening')
    }
  }
  assert.ok(resumed)
  assert.equal(g.phase, 'ground')
  assert.ok(g.squad.every((p) => p.descent.landed))
  assert.equal(g.events.filter((e) => e.type === 'land').length, 1)
})

// Chaque corde a deux sections hexagonales distinctes. Vérifier leurs positions
// transformées sur le maillage réellement envoyé au GPU.
function centre(mesh, segment, edge) {
  const pos = mesh.geometry.attributes.position
  const p = new T.Vector3(),
    v = new T.Vector3()
  for (let i = 0; i < 6; i++) p.add(v.fromBufferAttribute(pos, 12 * segment + 6 * edge + i))
  return mesh.localToWorld(p.multiplyScalar(1 / 6))
}

test('HALO · mains, rubans, nervures et coéquipiers restent en contact à chaque changement de vue', () => {
  const scene = new T.Scene(),
    update = skydive(scene)
  const camera = new T.PerspectiveCamera(72, 16 / 9, 0.025, 550)
  const g = jump()
  g.phaseTime = 10
  const p = g.player,
    d = p.descent
  Object.assign(d, { stage: 'glide', open: 1, elapsed: 9, speed: 8, altitude: 46 })
  g.mates = [{ ...p, slot: 1, x: p.x + 12, descent: { ...d } }]
  const frame = (third, pitch, pixels = 540) => {
    camera.position.set(p.x, p.y + 1.6, p.z)
    camera.rotation.set(pitch, p.yaw, 0, 'YXZ')
    camera.fov = 72
    update(g, camera, { motion: true, third }, pixels)
    scene.updateMatrixWorld()
    const chords = scene.getObjectsByProperty('name', 'Élévateurs et suspentes')
    assert.equal(chords.length, 2)
    assert.ok(chords[1].visible)
    return chords[0]
  }
  for (const aspect of [9 / 16, 16 / 9, 2.1]) {
    camera.aspect = aspect
    for (const k of [0.2, 0.55, 1]) {
      Object.assign(d, { open: k, bank: 0.66 * k, brake: 0.7 * k })
      const mesh = frame(false, 0)
      const grips = scene.getObjectsByProperty('name', 'Commande de frein')
      assert.equal(grips.length, 2)
      assert.equal(mesh.geometry.drawRange.count, 44 * 36)
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
      for (const [i, grip] of grips.entries()) {
        const lead = i * 22
        const tip = grip.localToWorld(new T.Vector3(-0.021, -0.046, -0.141))
        assert.ok(tip.distanceTo(centre(mesh, lead + 17, 0)) < 1e-5)
        const guide = centre(mesh, lead, 1).project(camera)
        assert.ok(Math.abs(guide.x) < 0.94 && Math.abs(guide.y) < 0.95)
        assert.ok(Math.abs(guide.x) > 0.51)
      }
      // Au centre de la première nervure, contrôler le déploiement et le braquage.
      const wing = scene.getObjectByName('Voile à dix caissons')
      const target = wing.localToWorld(
        new T.Vector3(
          0,
          -0.1 - 0.13 * 0.65 * (1 - 0.09 ** 2) + 0.18 * Math.sin(Math.PI * 0.09),
          -1.82 + 3.54 * 0.09,
        ),
      )
      assert.ok(target.distanceTo(centre(mesh, 4, 1)) < 1e-5)
      const third = frame(true, 0, 270)
      assert.equal(third.geometry.drawRange.count, 42 * 36)
      const wrist = scene.getObjectByName('hand-1').getWorldPosition(new T.Vector3())
      assert.ok(wrist.distanceTo(centre(third, 17, 0)) < 1e-5)
    }
  }
  const lines = frame(false, 1.47)
  const middle = scene
    .getObjectByName('Voile à dix caissons')
    .getWorldPosition(new T.Vector3())
    .project(camera)
  assert.ok(Math.abs(middle.x) < 0.2 && Math.abs(middle.y) < 0.25)
  d.landed = true
  frame(false, 0)
  assert.equal(lines.visible, false)
  assert.equal(scene.getObjectByName('Voile à dix caissons').visible, false)
  g.phase = 'ground'
  update(g, camera, { motion: true })
  assert.equal(scene.children[0].visible, false)
})
