import { metroStops } from '../src/metro-layout.mjs'
import { descend } from '../src/metro.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3, Scene, Box3 } from 'three'
import { createGame, deploy, land, traceShot, weapons, movement, step } from '../src/simulation.mjs'
import { updateActors, spawn, wound } from '../src/sim-actors.mjs'
import { strikes } from '../src/infected-attack.mjs'
import { infected } from '../src/infected.mjs'
import { Blood } from '../src/blood.mjs'
import { laserCast } from '../src/laser.mjs'
import { shoulder } from '../src/lean.mjs'
import { gripPoint, handProjection, lidTravel, leverAngle } from '../src/reach-anchor.mjs'
import { panels } from '../src/tokyo.mjs'
import { createCrate, createActor, createWeapon } from '../src/models.mjs'
import { readField, bearing, frequencies } from '../src/field-report.mjs'
import { locate, listenTo } from '../src/direction-finder.mjs'
import { profile } from '../src/profile.mjs'

const settings = profile().settings
function street() {
  const g = createGame({ weapon: 'rifle', mode: 'classic', seed: 543 })
  deploy(g)
  land(g)
  g.actors = []
  g.horde = 0
  g.events = []
  g.destructibles = []
  g.vehicles = []
  ++g.coverVersion
  Object.assign(g.player, { x: 0, z: 0, yaw: 0, pitch: 0, armor: 0 })
  return g
}
function panel(g, x, z, width = 0.18, depth = 0.15) {
  const wall = { x, z, w: width, d: depth, h: 2.4, kind: 'shutter', hp: 100 }
  g.destructibles.push(wall)
  ++g.coverVersion
  return wall
}
function attacker(g, kind) {
  const a = spawn(g, kind, { x: 0, z: -1 })
  Object.assign(a, {
    cooldown: 0,
    sleep: 0,
    readyAt: g.time + 10,
    think: 0,
    height: kind === 'sleeper' ? 1.8 : a.height,
  })
  return a
}
function tick(g, seconds, fps = 60) {
  for (let i = 0; i < Math.round(fps * seconds); ++i) {
    g.time += 1 / fps
    updateActors(g, 1 / fps)
  }
}
for (const kind of Object.keys(infected)) {
  test('Frappe de ' + kind + ' · anticipation visible, impact unique et esquive à 30, 60 et 120 Hz', () => {
    for (const fps of [30, 60, 120])
      for (const dodge of [true, false]) {
        const g = street()
        const a = attacker(g, kind)
        tick(g, 0.13, fps)
        assert.ok(a.windup > 0 && a.windup < 1)
        assert.equal(g.events.filter((e) => e.type === 'snarl').length, 1)
        assert.equal(g.player.hp, 100)
        if (dodge) Object.assign(g.player, { x: 1.04, z: -1 })
        tick(g, strikes[kind].prepare, fps)
        assert.ok(a.recover > 0.5)
        assert.equal(g.player.hp, dodge ? 100 : 100 - a.damage)
        assert.equal(g.events.filter((e) => e.type === 'damage').length, dodge ? 0 : 1)
        assert.equal(a.strikeTarget, null)
      }
  })
}
test('Le volet se ferme entre la préparation et le contact. Un traumatisme interrompt le cri et le coup', () => {
  const g = street()
  const a = attacker(g, 'brute')
  tick(g, 0.23)
  assert.ok(a.windup > 0)
  panel(g, 0, -0.5, 2)
  tick(g, 0.57)
  assert.equal(g.player.hp, 100)
  assert.ok(a.recover)
  const h = street(),
    b = attacker(h, 'brute')
  tick(h, 0.23)
  wound(h, h.player, b, 53, true, { x: 0, y: 1.93, z: -1 })
  assert.equal(b.windup, 0)
  assert.equal(b.stagger, 1)
  tick(h, 0.65)
  assert.equal(h.player.hp, 100)
  const k = street(),
    c = attacker(k, 'screamer')
  c.readyAt = 0
  tick(k, 0.13)
  assert.ok(c.call)
  wound(k, k.player, c, 22, true, { x: 0, y: 1.68, z: -1 })
  tick(k, 0.89)
  assert.equal(k.events.filter((e) => e.type === 'scream').length, 0)
})
test('Appui bas à gauche et à droite · tête, laser et tir partagent la sortie et respectent le mur', () => {
  for (const sign of [-1, 1])
    for (const fps of [30, 60, 120]) {
      const g = street(),
        p = g.player,
        gun = weapons.rifle
      const a = spawn(g, 'walker', { x: sign * 0.32, z: -4 })
      const wall = panel(g, -sign * 0.45, -1, 1.05)
      assert.equal(traceShot(g, 0, 0, gun).cover, wall)
      for (let i = 0; i < fps * 0.3; i++) movement(g, { lean: sign, crouch: true }, 1 / fps)
      assert.equal(p.x, 0)
      assert.equal(shoulder(p).x, sign * 0.32)
      assert.equal(traceShot(g, 0, 0, gun).hit, a)
      const { eye, impact } = laserCast(g, gun)
      assert.ok(Math.abs(eye.y - 1.18) < 0.0001)
      assert.equal(eye.x, impact.x)
      panel(g, sign * 0.49, 0, 0.24, 1)
      movement(g, { lean: sign }, 1 / fps)
      assert.ok(Math.abs(shoulder(p).x) < 0.29)
      movement(g, { lean: sign, jump: true }, 1 / fps)
      assert.equal(p.lean, 0)
    }
})
test('La silhouette décalée expose la tête aux tirs sans déplacer les pieds', () => {
  const g = street()
  const a = spawn(g, 'rival', { x: 0.32, z: -5 })
  assert.equal(traceShot(g, 0, 0, weapons.rifle), undefined)
  a.lean = -1
  assert.equal(traceShot(g, 0, 0, weapons.rifle).hit, a)
  assert.equal(a.x, 0.32)
})
test('Les gouttes retombent, les traces sont bornées et se nettoient en changeant de secteur', () => {
  const g = street()
  const blood = new Blood(new Scene())
  const e = { x: 0, y: 1.2, z: -1, fatal: true, kind: 'walker' }
  blood.burst(g, { ...e, plated: true })
  blood.burst(g, { ...e, kind: 'rival' })
  assert.equal(blood.spray.length, 0)
  for (let i = 0; i < 190; i++) blood.burst(g, e)
  blood.update(g, true)
  assert.equal(blood.drops.count, 256)
  assert.equal(blood.marks.count, 128)
  g.time += 2
  blood.update(g, true)
  assert.equal(blood.drops.count, 0)
  assert.ok(blood.marks.count > 0 && blood.marks.count <= 128)
  g.time += 19
  blood.update(g, true)
  assert.equal(blood.marks.count, 0)
  blood.burst(g, e)
  g.phase = 'metro'
  blood.update(g, true)
  assert.equal(blood.drops.count + blood.marks.count, 0)
  blood.burst(g, e)
  blood.update(g, false)
  assert.equal(blood.spray.length + blood.stains.length, 0)
})
test('Huit familles · mouvement du squelette et fermeture des plaies sur la bonne articulation', () => {
  for (const kind of Object.keys(strikes)) {
    const actor = createActor(kind, 5)
    let last
    for (let i = 0; i <= 60; i++) {
      const t = i / 60
      actor.userData.animate({
        time: t,
        speed: 0,
        windup: t < 0.6 ? t / 0.6 : 0,
        attack: t >= 0.6 ? Math.max(0, 1 - (t - 0.6) * 3) : 0,
        recover: t >= 0.6 ? 1 - (t - 0.6) : 0,
      })
      actor.updateMatrixWorld(true)
      const wrist = actor.getObjectByName('hand1').getWorldPosition(new Vector3())
      if (last) assert.ok(last.distanceTo(wrist) < 0.33, kind + ' ' + i + ' ' + last.distanceTo(wrist))
      last = wrist
    }
    actor.userData.animate({ time: 1.2, lost: 1 })
    assert.equal(actor.getObjectByName('section-1').parent.name, 'elbow-1')
    actor.userData.animate({ time: 1.3, lost: 0 })
    assert.equal(actor.getObjectByName('section-1').visible, false)
    actor.userData.dispose()
  }
})

test('Levier et charnière · même projection pour la main et le point de contact dans chaque optique', () => {
  const gun = createWeapon('rifle')
  const camera = new PerspectiveCamera(72, 16 / 9, 0.025, 550)
  const lens = new PerspectiveCamera(54, 16 / 9, 0.01, 8)
  const hand = gun.getObjectByName('support-hand')
  const palm = new Vector3(-0.046, -0.061, -0.211)
  for (const fps of [30, 60, 120])
    for (const yaw of [-0.22, 0, 0.22]) {
      function check(point) {
        camera.position.set(point.x, point.y + 0.31, point.z + 1.36)
        camera.rotation.set(-0.21, yaw, 0, 'YXZ')
        camera.updateMatrixWorld()
        const target = handProjection(point, camera, lens)
        assert.ok(target)
        gun.userData.animate({ time: 1 / fps, grabbing: 1, gripPoint: target })
        const actual = hand.localToWorld(palm.clone()).project(lens)
        const reference = point.clone().project(camera)
        assert.ok(Math.hypot(reference.x - actual.x, reference.y - actual.y) < 1e-6)
        const before = hand.position.clone()
        gun.userData.animate({ time: 2 / fps, aim: 0.4 })
        assert.ok(hand.position.distanceTo(before) < 0.21)
      }
      for (const panel of Object.values(panels).filter((p) => p.code !== 'X')) {
        const point = gripPoint({ tokyo: { work: { code: panel.code, elapsed: panel.duration * 0.5 } } })
        assert.ok(Math.abs(point.x - (panel.x - 0.204 * Math.sin(leverAngle(0.5)))) < 1e-6)
        check(point)
      }
      for (const kind of ['supply', 'ammo', 'medical', 'treasure']) {
        const c = createCrate(kind)
        c.userData.animate({ opened: lidTravel(0.34) })
        const point = gripPoint(
          { time: 0.34, phase: 'ground' },
          { crate: { x: 0, y: 0, z: 0 }, phase: 'ground', start: 0, duration: 0.68 },
        )
        assert.ok(
          c
            .getObjectByName('charnière')
            .localToWorld(new Vector3(-0.322, 0.072, 0.475))
            .distanceTo(point) < 1e-6,
        )
        check(point)
      }
    }
  assert.equal(handProjection(camera.position, camera, lens), undefined)
  gun.userData.dispose()
})
test('Gabarit des quatre caisses · corps fermé à l’échelle du fantassin, couvercle sur sa charnière', () => {
  for (const kind of ['supply', 'ammo', 'medical', 'treasure']) {
    const c = createCrate(kind)
    const closed = new Box3().setFromObject(c.children[0])
    closed.union(new Box3().setFromObject(c.getObjectByName('charnière')))
    const size = closed.getSize(new Vector3())
    assert.ok(
      size.x > 0.8 && size.x < 1 && size.y > 0.38 && size.y < 0.51 && size.z > 0.45 && size.z < 0.61,
      JSON.stringify(size),
    )
    c.userData.animate({ opened: 1 })
    assert.ok(new Box3().setFromObject(c.getObjectByName('charnière')).max.y > 0.66)
  }
})
test('Les fréquences publiques guident à gauche, à droite ou derrière en tenant compte des obstacles', () => {
  const g = street(),
    p = g.player
  const calls = [],
    receiver = {},
    sound = { fx: (event, cue) => calls.push({ event, cue }) }
  const signal = (x, z) => ({
    channel: 'lift1',
    choices: [{ id: 'lift1', point: { x, z } }],
    pointer: bearing(p, { x, z }),
  })
  const front = signal(0, -3)
  assert.equal(locate(g, front).family, 'lift')
  assert.equal(locate(g, signal(0, 2)).rear, true)
  assert.ok(locate(g, signal(0, 2)).interval < locate(g, signal(0, 16)).interval)
  assert.match(locate(g, signal(-1, 0)).label, /Gauche/)
  assert.match(locate(g, signal(1, 0)).label, /Droite/)
  listenTo(receiver, g, front, sound, true)
  listenTo(receiver, g, front, sound, true)
  assert.equal(calls.length, 1)
  panel(g, 0, -1, 2)
  g.time += 1
  assert.ok(listenTo(receiver, g, front, null, true).blocked)
  listenTo(receiver, g, front, sound, false)
  assert.equal(receiver.nextPing, 0)
  g.mode = 'hardcore'
  assert.equal(locate(g, front), undefined)
  assert.equal(frequencies(g).length, 1)
})
test('M2 de nuit · rejoindre deux ascenseurs au signal sans minicarte, puis reproduire en silence', () => {
  for (const muted of [false, true])
    for (const index of [0, 1]) {
      const g = street()
      descend(g, metroStops[index])
      g.actors = []
      g.horde = 0
      g.time = 0
      const p = g.player,
        channel = 'lift' + index
      const destination = frequencies(g).find((c) => c.id === channel).point
      Object.assign(p, { x: destination.x + (index === 0 ? 4 : -4), z: destination.z - 5 })
      let last,
        beeps = 0
      const receiver = {}
      for (let i = 0; i < 240; i++) {
        const field = readField(g, { ...settings, radar: false, muted }, channel)
        const cue = listenTo(receiver, g, field, muted ? null : { fx: () => beeps++ }, true)
        last = cue.metres
        if (last <= 1) break
        if (!muted) p.yaw = cue.angle
        else {
          const heading = [
            'Devant',
            'Avant droite',
            'Droite',
            'Arrière droite',
            'Derrière',
            'Arrière gauche',
            'Gauche',
            'Avant gauche',
          ].indexOf(cue.label.split(' · ')[0])
          assert.ok(heading >= 0)
          p.yaw -= (heading * Math.PI) / 4
        }
        step(g, { forward: 1 }, 1 / 60)
      }
      assert.equal(last, 1)
      assert.equal(beeps > 0, !muted)
      step(g, { use: true }, 1 / 60)
      assert.equal(g.phase, 'ground')
    }
})

test('Soute · même verrou quand la caisse est tournée de 90 degrés sur son support', () => {
  const crate = { x: -1.305, y: 0.24, z: 2.65, yaw: Math.PI / 2 }
  const g = { phase: 'plane', time: 0.362 }
  const c = createCrate('supply')
  c.position.set(crate.x, crate.y, crate.z)
  c.rotation.y = crate.yaw
  c.userData.animate({ opened: lidTravel(g.time) })
  const p = gripPoint(g, { crate, start: 0, phase: 'plane', duration: 0.68 })
  const handle = c.getObjectByName('charnière').localToWorld(new Vector3(-0.322, 0.072, 0.475))
  assert.ok(p.distanceTo(handle) < 0.00001)
})
test('Pansement · deux bras, une seule montre, latéralité et interruption sans gant supplémentaire', () => {
  const gun = createWeapon('rifle')
  const sleeve = gun.getObjectByName('support-sleeve'),
    hand = gun.getObjectByName('support-hand')
  const count = sleeve.userData.bareIndexCount
  assert.ok(count > 0 && count < sleeve.geometry.index.count)
  for (const side of [-1, 1]) {
    gun.userData.animate({ time: 3, grabbing: 1, medical: true, treatment: { progress: 0.47, side } })
    const rig = gun.getObjectByName('compression')
    assert.ok(rig.visible && !hand.visible && !sleeve.visible)
    const arms = rig.children.slice(0, 2).map((group) => group.children[0])
    assert.equal(arms.filter((arm) => arm.geometry.drawRange.count === count).length, 1)
    assert.equal(rig.scale.x, -side)
    gun.userData.animate({ time: 3.1, aim: 1 })
    assert.ok(!rig.visible && hand.visible && sleeve.visible)
  }
  gun.userData.dispose()
})
