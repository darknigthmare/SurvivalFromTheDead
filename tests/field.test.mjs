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
