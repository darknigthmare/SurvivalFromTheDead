import { test } from 'node:test'
import assert from 'node:assert/strict'
import { assign, buildBase, freePower } from '../src/base.mjs'
import { createGame, step } from '../src/simulation.mjs'
import { loadout, profile, record, commitEquipment } from '../src/profile.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { districts } from '../src/world-layout.mjs'
import { spawn } from '../src/sim-actors.mjs'
import { distance, clear, walkingSpace } from '../src/sim-space.mjs'
import { wound } from '../src/sim-damage.mjs'
import { add } from '../src/scavenger-inventory.mjs'
import { openStorage } from '../src/storage.mjs'

const tick = (g, n, input = {}) => {
  for (let i = 0; i < n && !g.outcome; i++) step(g, input, 1 / 60)
}
function streetGame(p = profile()) {
  const g = createGame({ ...loadout(p), hooks: fieldHooks(p.base), seed: 11 })
  g.player.z = -5
  tick(g, 1, { jump: true })
  tick(g, 362)
  g.actors.length = g.horde = 0
  g.nextPack = Infinity
  return g
}
function drive(g, kind = 'car') {
  const v = g.vehicles.find((v) => v.kind === kind)
  Object.assign(g.player, {
    x: v.x + Math.cos(v.yaw) * (v.radius + 0.6),
    z: v.z - Math.sin(v.yaw) * (v.radius + 0.6),
  })
  tick(g, 1, { use: true })
  assert.equal(g.vehicle, v)
  return v
}
test('construction alimentée, permanence et rechargement du refuge', () => {
  const mem = new Map()
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }
  const store = openStorage(storage),
    p = store.profile
  assert.equal(buildBase(p, 'garage'), false)
  assert.equal(assign(p, 'mechanic'), false)
  for (const id of ['power', 'garage']) assert.ok(buildBase(p, id))
  assert.equal(p.credits, 50)
  assert.equal(buildBase(p, 'garage'), false)
  assert.equal(assign(p, 'mechanic'), false)
  p.credits = 1000
  for (const id of ['power', 'lab', 'power', 'arsenal']) assert.ok(buildBase(p, id))
  assert.equal(buildBase(p, 'power'), false)
  assert.equal(freePower(p.base), 0)
  assert.ok(assign(p, 'mechanic') && assign(p, 'medic') && assign(p, 'quartermaster'))
  const money = p.credits
  assert.ok(assign(p, 'mechanic'))
  assert.equal(p.credits, money)
  assert.ok(store.save())
  const copy = openStorage(storage).profile
  assert.deepEqual(copy.base, p.base)
  assert.equal(loadout(copy).medkits, 3)
  const g = streetGame(copy)
  assert.equal(g.player.reserve, 150)
  assert.ok(g.repair && g.tank)
  assert.equal(g.duty, 'mechanic')
  assign(copy, 'quartermaster')
  assert.equal(streetGame(copy).raid.bag.items.parts, 4)
})
test('un ancien raccourci X et des affectations incohérentes ne corrompent pas le profil', () => {
  const p = profile({
    settings: { keys: { heal: 'KeyX' } },
    base: { power: 0, lab: true, duty: 'medic', hires: ['medic'] },
  })
  assert.equal(p.settings.keys.heal, 'KeyX')
  assert.notEqual(p.settings.keys.build, 'KeyX')
  assert.equal(p.base.duty, null)
  assert.equal(p.base.lab, false)
  assert.equal(p.base.hires.length, 0)
})
test('les véhicules roulent, tournent, freinent et refusent une sortie en marche', () => {
  for (const kind of ['car', 'bike', 'truck']) {
    const g = streetGame(),
      v = drive(g, kind),
      yaw = v.yaw
    tick(g, 60, { forward: 1, right: 0.14 })
    assert.ok(v.v > 3 && v.fuel < 68 && g.driven > 1 && v.yaw !== yaw, kind)
    tick(g, 1, { use: true })
    assert.equal(g.vehicle, v)
    tick(g, 50, { aim: true })
    tick(g, 1, { use: true })
    assert.equal(g.vehicle, null)
    assert.ok(distance(v, g.player) > v.radius)
    assert.ok(clear(g.player, g.player, 0, 0, g.player.radius, g))
  }
})
test('la horde contourne la moto stationnée et actualise son trajet au retour du pilote', () => {
  const g = streetGame()
  const start = { x: 0, z: 45 },
    end = { x: 0, z: 53 }
  Object.assign(g.player, end)
  assert.ok(clear(start, end, 0, 0, 0.34, g))
  assert.ok(!clear(start, end, 0, 0, 0.34, walkingSpace(g)))
  spawn(g, 'walker', start)
  const infected = g.actors.at(-1)
  let sidestep = 0
  for (let i = 0; i < 60 * 12 && infected.z < 51; i++) {
    tick(g, 1)
    sidestep = Math.max(sidestep, Math.abs(infected.x))
  }
  assert.ok(infected.z >= 51)
  assert.ok(sidestep >= 0.65)
  g.actors.length = g.horde = 0
  const v = drive(g, 'bike')
  assert.ok(clear(start, end, 0, 0, 0.34, walkingSpace(g)))
  tick(g, 65, { forward: 1 })
  tick(g, 48, { aim: true })
  tick(g, 1, { use: true })
  assert.equal(g.vehicle, null)
  assert.ok(v.z > 54)
  assert.ok(!clear(v, v, 0, 0, 0.34, walkingSpace(g)))
  assert.ok(clear(start, { x: 0, z: 50 }, 0, 0, 0.34, walkingSpace(g)))
})

test('choc, panne sèche, entretien et consommation de pièces une seule fois', () => {
  const g = streetGame(),
    v = drive(g)
  tick(g, 180, { forward: 1 })
  assert.ok(v.hp < 100 && v.z < 24)
  assert.ok(clear(v, v, 0, 0, v.radius, g))
  v.fuel = 0
  tick(g, 20, { forward: 1 })
  const at = v.z
  tick(g, 35, { forward: 1 })
  assert.equal(v.z, at)
  add(g.raid.bag, 'parts', 4)
  tick(g, 1, { reload: true })
  assert.equal(v.hp, 100)
  tick(g, 1, { reload: true })
  assert.equal(g.raid.bag.items.parts, 2)
  tick(g, 1, { melee: true })
  assert.ok(v.fuel > 0)
  assert.equal(g.raid.bag.items.parts, undefined)
})
test('le blindé absorbe les morsures, le mode extrême et le réseau conservent les renforts', () => {
  const g = streetGame(),
    v = drive(g, 'truck')
  wound(g, { kind: 'walker', x: v.x, z: v.z - 2 }, g.player, 10)
  assert.equal(v.hp, 91)
  assert.equal(g.player.infection, 0)
  for (const mode of ['hardcore', 'coop']) {
    const p = profile({ mode, kit: true, vest: true, insurance: true, base: { power: 1, lab: true } })
    const gear = loadout(p)
    assert.equal(gear.medkits, mode === 'hardcore' ? 1 : 2)
    commitEquipment(p, createGame(gear))
    assert.ok(p.kit && p.vest && p.insurance)
  }
})
test('quatre sites distincts avec fournitures, enregistrés seulement si le joueur survit', () => {
  const p = profile()
  for (const outcome of ['dead', 'extracted']) {
    const g = streetGame()
    for (const d of districts) {
      assert.ok(g.crates.some((c) => distance(c, d) < 2))
      Object.assign(g.player, { x: d.x, z: d.z })
      tick(g, 3)
    }
    assert.equal(g.visited.length, 4)
    g.outcome = outcome
    record(p, g)
    assert.equal(p.explored, outcome === 'dead' ? 0 : 4)
  }
})

test('les tirs localisés crèvent une roue, percent le réservoir ou immobilisent le moteur', () => {
  const g = streetGame(),
    v = g.vehicles[0],
    p = g.player
  function shoot(x, z, yaw, pitch) {
    Object.assign(p, { x, z, yaw, pitch, cooldown: 0 })
    tick(g, 1, { fire: true })
  }
  shoot(v.x - 4, v.z + 1.4, -Math.PI / 2, Math.atan2(0.37 - 1.6, 3))
  assert.equal(v.contact.part, 'tires')
  assert.equal(v.wheels.filter((n) => n < 100).length, 1)
  assert.equal(v.engine, 100)
  assert.equal(v.tank, 100)
  shoot(v.x, 0.1, Math.PI, Math.atan2(0.84 - 1.6, 2.7))
  assert.equal(v.contact.part, 'tank')
  assert.ok(v.tank < 60)
  const fuel = v.fuel
  tick(g, 60)
  assert.ok(v.fuel < fuel)
  for (let i = 0; i < 3; i++) shoot(v.x, 10.4, 0, Math.atan2(0.81 - 1.6, 3.2))
  assert.equal(v.contact.part, 'engine')
  assert.ok(v.hp > 0)
  assert.equal(v.engine, 0)
  drive(g)
  const z = v.z
  tick(g, 60, { forward: 1 })
  assert.equal(v.z, z)
  add(g.raid.bag, 'parts', 2)
  tick(g, 1, { reload: true })
  assert.ok(v.engine > 0 && v.tank >= 60)
  assert.equal(v.tires, 100)
  assert.equal(g.raid.bag.items.parts, undefined)
  tick(g, 60, { forward: 1 })
  assert.ok(v.z > z)
})

test('le freinage est plus long sur route mouillée puis dans une zone inondée', () => {
  function brake(rain, flood, z) {
    const g = streetGame(),
      v = drive(g)
    Object.assign(v, { x: 0, z, v: 9 })
    Object.assign(g, { rain, flood })
    for (let i = 0; i < 180 && v.v; i++) g.hooks.control(g, { aim: true }, 1 / 60)
    assert.equal(v.v, 0)
    return v.z - z
  }
  const dry = brake(0, 0, -53)
  const wet = brake(1, 0, -53)
  const pool = brake(1, 1, -53)
  assert.ok(wet > dry * 1.3 && pool > wet * 1.4)
  assert.ok(Math.abs(brake(1, 1, -30) - wet) < 1e-6)
})

test('les châssis se bloquent et le choc affecte les deux véhicules', () => {
  const g = streetGame(),
    a = drive(g),
    b = g.vehicles[3]
  Object.assign(b, { x: a.x, z: a.z + 9, yaw: a.yaw })
  tick(g, 110, { forward: 1 })
  assert.ok(a.hp < 100 && b.hp < 100)
  assert.ok(a.z + a.length / 2 <= b.z - b.length / 2)
  assert.ok(a.engine < 100 && b.tank < 100)
})

test('une coque intercepte un tir et le mur situé devant elle conserve sa priorité', () => {
  const g = streetGame(),
    p = g.player,
    v = g.vehicles[0]
  Object.assign(p, { x: v.x, z: 0, yaw: Math.PI, pitch: -0.11 })
  const a = spawn(g, 'walker', { x: v.x, z: v.z + 4 })
  tick(g, 1, { fire: true })
  assert.equal(a.hp, 70)
  assert.ok(v.hp < 100)
  const wall = g.destructibles.find((c) => c.kind === 'glass' && c.w > c.d)
  Object.assign(wall, { x: v.x, z: 1.75 })
  ++g.coverVersion
  const hp = v.hp
  tick(g, 6, { fire: true })
  assert.equal(wall.hp, 0)
  assert.equal(v.hp, hp)
})
