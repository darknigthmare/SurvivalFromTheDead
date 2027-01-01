import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { deploy, land, createGame, step } from '../src/simulation.mjs'
import { createVisit, visitStep } from '../src/refuge.mjs'
import { roster, startWatch } from '../src/watch.mjs'
import { shelterSupplies } from '../src/refuge-art.mjs'
import { createActor } from '../src/models-actors.mjs'
import { recordWitness, readWitness } from '../src/dispatch-layout.mjs'
import { commitEquipment, profile, loadout } from '../src/profile.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { createRaid } from '../src/scavenger-raid.mjs'
import { reserveParcel, returnBoard, returnDialogue, issueParcels } from '../src/refuge-return.mjs'

const dt = 1 / 60
const hubFor = (p) => {
  const g = createVisit(p)
  roster(g)
  return g
}
function report(rescued, route = 'S') {
  const p = profile()
  const people = [1, 2].map((bit) => ({
    boarded: !!(rescued & bit),
    lost: !(rescued & bit),
    scars: bit === 1 ? 2 : 0,
  }))
  recordWitness(p, {
    outcome: rescued ? 'extracted' : 'dead',
    transport: { dispatch: { stage: rescued ? 'saved' : 'lost', route, people } },
  })
  return profile(p)
}
const launch = (p, raid) => createGame({ ...loadout(p), hooks: fieldHooks(p.base), raid, seed: 11 })
const approach = (g, c) => {
  const s = Math.sign(c.x)
  Object.assign(g.player, { x: c.x - s, z: c.z, yaw: (-s * Math.PI) / 2 })
  visitStep(g, { use: true }, dt)
  assert.match(g.prompt.text, new RegExp(c.name))
  assert.equal(g.events.at(-1)?.page, 'dialogue')
  assert.equal(g.speaker, c)
}
const button = (id) => ' ' + id

test('Quatre manifestes, deux itinéraires et rechargement du profil après chaque remise', () => {
  for (const mask of [0, 1, 2, 3])
    for (const route of ['N', 'S']) {
      const p = report(mask, route)
      const g = hubFor(p)
      const board = returnBoard(g.returnLog)
      assert.match(board, route === 'S' ? /Arnavaux/ : /Bassin Nord/)
      if (!mask) assert.match(board, /Personne/)
      assert.deepEqual(
        g.actors.map((x) => x.returned13),
        [1, 2].filter((x) => x & mask),
      )
      assert.equal(reserveParcel(g, 1), false)
      for (const a of g.actors) {
        approach(g, a)
        assert.match(returnDialogue(g, button), new RegExp('parcel-' + a.returned13))
        assert.equal(reserveParcel(g, 3 - a.returned13), false)
        assert.equal(reserveParcel(g, a.returned13), true)
        assert.equal(reserveParcel(g, a.returned13), false)
        assert.doesNotMatch(returnDialogue(g, button), /parcel-/)
      }
      const next = profile(JSON.parse(JSON.stringify(p)))
      assert.equal(next.witness.prepared, mask)
      const field = launch(next)
      assert.equal(field.parcels13 ?? 0, mask)
      assert.equal(!!field.spare13, !!(mask & 1))
      assert.equal(field.raid.bag.items.water ?? 0, mask & 2 ? 2 : 0)
      assert.equal(next.witness.prepared, mask)
      commitEquipment(next, field)
      const later = profile(next)
      assert.equal(later.witness.spent, mask)
      assert.equal(later.witness.prepared, 0)
      assert.equal(launch(later).parcels13, undefined)
      const hub = hubFor(later)
      for (const a of hub.actors) {
        approach(hub, a)
        assert.match(returnDialogue(hub, button), /Déjà remis/)
        assert.equal(reserveParcel(hub, a.returned13), false)
      }
    }
})

test('Paquets réservés · aucun avantage en escouade ou en défi, sac plein et bidon utilisé une fois', () => {
  const p = report(3)
  p.witness.prepared = 3
  for (const mode of ['zero', 'hardcore', 'coop', 'earth', 'horde']) {
    p.mode = mode
    const other = launch(p)
    commitEquipment(p, other)
    assert.equal(other.parcels13, undefined)
    assert.equal(p.witness.prepared, 3)
  }
  p.mode = 'classic'
  const g = launch(p, createRaid(1.7))
  assert.equal(g.parcels13, 1)
  assert.equal(g.raid.bag.items.water, undefined)
  commitEquipment(p, g)
  assert.equal(p.witness.prepared, 2)
  deploy(g)
  land(g)
  g.actors.length = 0
  g.horde = 0
  const v = g.vehicles.find((v) => v.kind === 'car')
  Object.assign(g.player, {
    x: v.x + Math.cos(v.yaw) * (v.radius + 0.6),
    z: v.z - Math.sin(v.yaw) * (v.radius + 0.6),
  })
  step(g, { use: true }, dt)
  assert.equal(g.vehicle, v)
  v.fuel = 100
  step(g, { melee: true }, dt)
  assert.equal(g.spare13, true)
  v.fuel = 15
  step(g, { melee: true }, dt)
  assert.equal(v.fuel, 75)
  assert.equal(g.spare13, false)
  step(g, { melee: true }, dt)
  assert.equal(v.fuel, 75)
  const next = launch(profile(p))
  issueParcels(next)
  assert.equal(next.parcels13, 2)
  assert.equal(next.raid.bag.items.water, 2)
})

test('Matériel des caisses, réaction de la main et disparition des visiteurs pendant la garde', () => {
  const g = hubFor(report(3)),
    root = new Group()
  const update = shelterSupplies(root, {})
  update(g)
  assert.deepEqual(
    root.children.map((x) => x.visible),
    [true, true],
  )
  const peaks = g.actors.map(() => 0)
  for (let i = 0; i < 420; i++) {
    visitStep(g, {}, dt)
    for (const [j, a] of g.actors.entries()) peaks[j] = Math.max(peaks[j], a.gesture13.grabbing)
  }
  for (const [j, a] of g.actors.entries()) {
    assert.ok(peaks[j] > 0.99)
    const actor = createActor(a.kind, a.id)
    actor.position.set(a.x, 0, a.z)
    actor.rotation.y = a.yaw
    actor.userData.animate({ time: 1, handhold: a.gesture13.handhold, grabbing: peaks[j] })
    const wrist = actor.getObjectByName('hand-1').getWorldPosition(new Vector3())
    const target = new Vector3().copy(a.gesture13.handhold)
    assert.ok(wrist.distanceTo(target) < 0.135, a.name + ' ' + wrist.distanceTo(target))
    actor.userData.dispose()
    approach(g, a)
    reserveParcel(g, a.returned13)
    update(g)
    assert.equal(root.children[j].visible, false)
  }
  assert.ok(startWatch(g))
  assert.equal(g.actors.length, 0)
  update(g)
  assert.equal(reserveParcel(g, 1), false)
})

test('Compatibilité des anciens bilans, places perdues et refus des états incohérents', () => {
  const clean = readWitness({ rescued: 3, lost: 1, prepared: 3, spent: 3, route: '<script>' })
  assert.deepEqual(clean, { rescued: 2, lost: 1, spent: 2, prepared: 0, injured: 0, route: null })
  const p = profile({ witness: { rescued: 1, route: 'N' } })
  assert.equal(p.witness.spent, 0)
  assert.equal(p.witness.prepared, 0)
  const g = hubFor(p)
  approach(g, g.actors[0])
  g.player.x = 0
  assert.equal(reserveParcel(g, 1), false)
  recordWitness(p, {
    outcome: 'extracted',
    transport: { dispatch: { route: 'S', stage: 'lost', people: [{ boarded: true }, { boarded: true }] } },
  })
  assert.equal(hubFor(p).actors.length, 0)
})
