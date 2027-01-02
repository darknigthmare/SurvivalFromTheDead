import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step, combat } from '../src/simulation.mjs'
import { placeCrate } from '../src/sim-supplies.mjs'
import { createTeam, teamStep, snapshot, readCommand } from '../src/team.mjs'
import { add } from '../src/scavenger-inventory.mjs'
import { actionOrder, sleeves, seatMagazine, filterAction, shotWear } from '../src/field-actions.mjs'
import { previewCase, salvage } from '../src/salvage.mjs'
import { decode, encode } from '../scripts/relay.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { tuned } from '../src/armory.mjs'
import { benches } from '../src/work-orders.mjs'
import { createWeapon, createActor } from '../src/models.mjs'
import { wear, burdenRig, selfView } from '../src/operator.mjs'
import { fieldPack } from '../src/field-pack.mjs'
import { armPose, takePoint } from '../src/grasp.mjs'
import { handAction } from '../src/models-reach.mjs'
import { PerspectiveCamera, Scene, Vector3 } from 'three'
import { laserEnabled } from '../src/laser.mjs'

const tick = (g, n, input = {}) => {
  for (let i = 0; i < n && !g.outcome; i++) step(g, i ? {} : input, 1 / 60)
}
const setup = (online = false) => {
  const g = online ? createTeam(['rifle', 'rifle'], 71) : createGame({ seed: 82 })
  if (online) {
    provision(g, newBase(), ['gate', 'gate'])
    g.squad[0].z = -5
    teamStep(g, [{ jump: true }])
    for (let i = 0; i < 365; i++) teamStep(g)
  } else {
    deploy(g)
    land(g)
  }
  Object.assign(g, { actors: [], nextPack: 1e6, postsSeen: 7, horde: 0, crates: [], events: [] })
  for (const [i, p] of (g.squad ?? [g.player]).entries()) Object.assign(p, { x: i * 0.82, z: -3, yaw: 0 })
  return g
}
const order = (g, kind, id, extra = {}) => ({ salvage: { kind, id, rev: g.player.packRev ?? 0, ...extra } })
test('Chargeurs · permutation indépendante, regroupement manuel, réserve conservée', () => {
  const g = setup(),
    p = g.player,
    gun = tuned('rifle')
  assert.equal(g.weapon, 'rifle')
  p.ammo = 3
  p.reserve = gun.mag + 11
  assert.deepEqual(sleeves(p, gun), [gun.mag, 11])
  tick(g, 1, order(g, 'load', 1))
  assert.ok(p.reload)
  tick(g, Math.ceil(gun.reload * 60) + 1)
  assert.equal(p.ammo, 11)
  assert.deepEqual(p.sleeves, [gun.mag, 3])
  p.ammo = 7
  tick(g, 1, { reload: true })
  tick(g, Math.ceil(gun.reload * 60) + 1)
  assert.equal(p.ammo, gun.mag)
  assert.deepEqual(p.sleeves, [7, 3])
  tick(g, 92, order(g, 'make', 4))
  assert.deepEqual(sleeves(p, gun), [10])
  assert.equal(p.reserve, 10)
  for (const n of [1, 7, 9, 38, 86, 120]) {
    Object.assign(p, { ammo: 3, reserve: n, nextSleeve: null })
    seatMagazine(p, gun)
    assert.equal(p.ammo + p.reserve, 3 + n)
    assert.equal(
      sleeves(p, gun).reduce((s, n) => s + n, 0),
      p.reserve,
    )
  }
})
test('Incident · aucun tir bloqué ne consomme de munition, R rétablit la culasse, nettoyage et laser', () => {
  const g = setup(),
    p = g.player,
    gun = tuned(g.weapon)
  for (let i = 0; i < 100; i++) shotWear(g, p, gun)
  assert.ok(p.stoppage)
  const n = p.ammo
  combat(g, { fire: true }, 1 / 60)
  assert.equal(p.ammo, n)
  combat(g, { reload: true }, 1 / 60)
  for (let i = 0; i < 54; i++) combat(g, {}, 1 / 60)
  assert.equal(p.stoppage, false)
  assert.equal(p.fouling, 64)
  add(g.raid.bag, 'parts', 1)
  tick(g, 129, order(g, 'make', 2))
  assert.equal(p.fouling, 0)
  assert.equal(g.raid.bag.items.parts, undefined)
  p.mods = { rifle: '000000100' }
  const laser = tuned('rifle', p.mods)
  assert.ok(laser.laser)
  assert.equal(laserEnabled(g, laser, true), true)
  tick(g, 1, order(g, 'laser'))
  assert.equal(laserEnabled(g, laser, true), false)
  assert.ok(p.inspection.selector)
})
test('Artisanat · mouvement annule, immobilisation restaure la jambe, plaque réservée à l’établi', () => {
  const g = setup(),
    p = g.player,
    b = benches[2]
  add(g.raid.bag, 'parts', 4)
  p.trauma.fracture = 24
  tick(g, 18, order(g, 'make', 0))
  assert.ok(p.fabricating)
  tick(g, 1, { forward: 1 })
  assert.equal(p.fabricating, null)
  assert.equal(g.raid.bag.items.parts, 4)
  tick(g, 110, order(g, 'make', 0))
  assert.equal(p.trauma.fracture, 0)
  assert.ok(!salvage(g, order(g, 'make', 3).salvage))
  Object.assign(p, { x: b.x, z: b.z })
  const before = p.armor
  tick(g, 164, order(g, 'make', 3))
  assert.equal(p.armor, before + 25)
  assert.equal(g.raid.bag.items.parts, undefined)
})
test('Portage · identité de la caisse, mains occupées, visibilité et contenu conservés', () => {
  const g = setup(),
    p = g.player
  placeCrate(g, 'medical', { x: 0, z: -4.6 })
  const c = g.crates[0]
  tick(g, 1, order(g, 'lift', c.id))
  assert.equal(p.haul.id, c.id)
  assert.equal(previewCase(g), null)
  const ammo = p.ammo
  for (let i = 0; i < 30; i++) tick(g, 1, { fire: true, forward: 1, sprint: true })
  assert.equal(p.ammo, ammo)
  assert.ok(p.speed < 2.3 && p.speed > 2)
  assert.equal(c.bearer, 0)
  assert.ok(c.y > 0.8)
  tick(g, 1, { use: true })
  assert.equal(c.bearer, null)
  assert.equal(c.y, 0)
  assert.equal(c.id, previewCase(g).id)
  assert.deepEqual(c.bag.items, { medkit: 2, food: 1, bandage: 2, alcohol: 1 })
})
test('Passage de main en main · aucun don à distance ou en double, version de commande et relais', () => {
  const g = setup(true),
    [a, b] = g.squad
  a.raid.bag.items = { ammo: 15 }
  b.raid.bag.items = { parts: 50 }
  const command = { salvage: { kind: 'pass', id: 1, rev: 0, key: 'ammo', amount: 12 } }
  for (const key of ['__proto__', 'credits', 'gun']) {
    const forged = { ...command.salvage, key }
    assert.equal(actionOrder(forged), undefined)
    assert.equal(readCommand({ salvage: forged }).salvage, undefined)
  }
  teamStep(g, [command])
  assert.equal(a.raid.bag.items.ammo, 15)
  b.raid.bag.items = {}
  b.x = 12
  teamStep(g, [command])
  assert.equal(a.raid.bag.items.ammo, 15)
  b.x = 0.82
  teamStep(g, [command])
  assert.equal(a.raid.bag.items.ammo, 3)
  assert.equal(b.raid.bag.items.ammo, 12)
  assert.equal(snapshot(g, 1).mates[0].handover.out, true)
  const h = decode(encode({ id: 'don', g })).g
  teamStep(h, [command])
  assert.equal(h.squad[1].raid.bag.items.ammo, 12)
})
test('Déplacer une barricade · deux alliés du même côté puis démontage sans création de pièces', () => {
  const g = setup(true),
    [a, b] = g.squad
  const c = { kind: 'barricade', id: 812, w: 3.26, d: 0.56, h: 1.84, x: 0, z: -4.06, hp: 140, built: true }
  g.destructibles.push(c)
  const version = g.coverVersion
  teamStep(g, [{ salvage: { rev: 0, kind: 'push', id: 812 } }])
  assert.equal(c.z, -4.06)
  assert.ok(a.push)
  teamStep(g, [{}, { salvage: { rev: 0, kind: 'push', id: 812 } }])
  assert.ok(c.z < -5.2)
  assert.ok(g.coverVersion > version)
  const old = a.raid.bag.items.parts
  a.z = -4
  teamStep(g, [{ salvage: { rev: 1, kind: 'strip', id: 812 } }])
  assert.equal(c.hp, 0)
  assert.equal(a.raid.bag.items.parts, old + 1)
})
test('Modèle du porteur · objets réellement portés et prise de la trousse par le gant', () => {
  const g = setup(),
    p = g.player,
    spec = tuned(g.weapon)
  const actor = createActor('player', 0, spec)
  const suit = wear(actor, true)
  assert.equal(selfView(g, false, false), true)
  assert.equal(selfView(g, true, false), false)
  suit(p, g.raid.bag, true, spec, 1)
  assert.equal(actor.getObjectByName('water').visible, false)
  add(g.raid.bag, 'water')
  suit(p, g.raid.bag, false, spec, 2)
  assert.equal(actor.getObjectByName('water').visible, true)
  const bag = fieldPack()
  bag.userData.animate({ opened: 0, manifest: g.raid.bag })
  assert.ok(!bag.getObjectByName('Contenu').visible)
  bag.userData.animate({ opened: 1, manifest: g.raid.bag })
  assert.ok(bag.getObjectByName('Contenu').getObjectByName('water'))
  const gun = createWeapon(g.weapon, spec)
  const view = new PerspectiveCamera(66, 1.77, 0.025, 90),
    lens = new PerspectiveCamera(72, 1.77, 0.025, 5)
  view.position.set(0, 1.6, -3)
  view.rotation.set(-0.66, 0, 0)
  const act = {
    start: 1,
    duration: 1.334,
    phase: 'ground',
    crate: { x: 0, y: 0, z: -4.6, yaw: Math.PI * 0.5 },
    parcel: { key: 'medkit', loaded: ['medkit', 'food', 'cash'] },
  }
  const pt = takePoint(act.crate, act.parcel)
  assert.ok(Math.abs(pt.z + 4.361) < 0.001)
  for (const rate of [30, 60, 120]) {
    for (let i = 0; i < rate * 1.35; i++) {
      g.time = 1 + i / rate
      const hand = handAction(g, { motion: true }, { hold: {} }, act)
      armPose(hand, act, view, lens, g)
      gun.userData.animate({ ...hand, time: g.time, ammo: 30 })
      const grip = gun.getObjectByName('support-hand')
      const parcel = grip.getObjectByName('medkit')
      if (i / rate > 0.75 && i / rate < 1.01) {
        assert.ok(parcel.visible)
        assert.ok(grip.morphTargetInfluences[2] > 0.5)
        assert.ok(
          parcel
            .getWorldPosition(new Vector3())
            .distanceTo(grip.localToWorld(new Vector3(-0.046, -0.061, -0.211))) < 0.06,
        )
      }
    }
  }
  const scene = new Scene()
  const cargo = burdenRig(scene)
  p.haul = { kind: 'medical', id: 2 }
  cargo(p, 1, true)
  assert.ok(scene.getObjectByName('Main de portage'))
  p.haul = null
  cargo(p, 2, true)
  assert.equal(scene.children[0].visible, false)
})

test('Fouille directe · le port, la posture et la plaie évoluent pendant la lecture du sac', async (t) => {
  const { GameClient } = await import('../src/client.mjs')
  const g = setup(),
    p = g.player
  p.trauma.bleed = 12
  const hp = p.hp,
    output = { isConnected: true, textContent: '' },
    pending = new Map()
  let serial = 0
  global.requestAnimationFrame = (f) => {
    pending.set(++serial, f)
    return serial
  }
  global.cancelAnimationFrame = (i) => pending.delete(i)
  t.after(() => {
    delete global.requestAnimationFrame
    delete global.cancelAnimationFrame
  })
  const client = Object.assign(Object.create(GameClient.prototype), {
    game: g,
    accumulator: 0,
    settings: { motion: true },
    controls: { active: false, clear() {}, sample: () => assert.fail('contrôle resté actif') },
    sound: { fx() {}, update() {} },
    hud: { event() {} },
    adapt() {},
    render() {},
  })
  client.frame = client.frame.bind(client)
  client.packWatch(output)
  for (let i = 0; i < 13; i++) {
    const next = pending.get(client.handle)
    pending.delete(client.handle)
    next(client.last + 100)
  }
  assert.equal(p.crouch, 1)
  assert.equal(p.hp, hp - 1)
  assert.match(output.textContent, /FOUILLE EN DIRECT/)
  assert.equal(pending.size, 1)
  client.pause()
  assert.equal(pending.size, 0)
  assert.equal(client.reading, null)
})
