import test from 'node:test'
import assert from 'node:assert/strict'
import { gunIds, tuned, standard } from '../src/armory.mjs'
import { changePlan, readPlans } from '../src/weapon-plans.mjs'
import { openStorage } from '../src/storage.mjs'
import { configure } from '../src/workshop-items.mjs'
import { createVisit, visitStep, target } from '../src/refuge.mjs'
import { equipRange, paperRay } from '../src/range-trial.mjs'
import { laserCast, laserEnabled } from '../src/laser.mjs'

const dt = 1 / 60
const run = (g, n, input = {}) => {
  for (let i = 0; i < n; ++i) visitStep(g, input, dt)
}

test('Atelier · 108 configurations nommées retrouvent les pièces de leur arme, sans écrasement croisé', () => {
  const values = new Map()
  const storage = {
    getItem: (id) => values.get(id),
    setItem: (id, value) => values.set(id, value),
  }
  const store = openStorage(storage)
  const p = store.profile
  for (const id of gunIds) {
    p.weapon = id
    for (const [i, recipe] of ['origine', 'raid', 'discretion'].entries()) {
      configure(p, recipe)
      assert.ok(changePlan(p, i, 'save', '  ' + recipe + '  '))
    }
    assert.ok(!changePlan(p, 0, 'rename', '  RAID '))
    assert.ok(changePlan(p, 0, 'rename', '  Sans   accessoires '))
    assert.equal(p.plans[id][0].code, standard)
    assert.equal(p.plans[id][0].name, 'Sans accessoires')
  }
  assert.equal(Object.keys(p.plans).length, 36)
  assert.ok(store.save())
  const fresh = openStorage(storage).profile
  assert.deepEqual(fresh.plans, p.plans)
  for (const id of gunIds) {
    fresh.weapon = id
    for (const i of [1, 0, 2]) {
      assert.ok(changePlan(fresh, i, 'load'))
      assert.equal(tuned(id, fresh.mods).code, p.plans[id][i].code)
    }
    for (const i of [0, 2, 1]) assert.ok(changePlan(fresh, i, 'remove'))
    assert.equal(fresh.plans[id], undefined)
  }
  assert.deepEqual(fresh.mods, p.mods)
})

test('Atelier · anciennes sauvegardes, caractères de contrôle et emplacements illégaux', () => {
  const old = { name: '\u202eDépart', code: '12023', damage: 5000 }
  assert.deepEqual(readPlans({ rifle: [old, { name: '-', code: '09999' }, null, old], unknown: [old] }), {
    rifle: [{ name: 'Départ', code: '12023' }, null, null],
  })
  assert.deepEqual(readPlans({ rifle: [false, {}, { name: ' ', code: standard }] }), {})
  assert.equal(changePlan({ weapon: 'toString' }, 1, 'save', '-'), false)
  assert.equal(changePlan({ weapon: 'rifle' }, -1, 'save', 'Hors cadre'), false)
  assert.equal(changePlan({ weapon: 'rifle' }, 0, 'load'), false)
})

test('Stand · 24 armes équipées, cadence, capacité et rechargement sans coût', () => {
  for (const id of gunIds) {
    const p = { weapon: id }
    configure(p, 'tenue')
    const before = JSON.stringify(p)
    const s = tuned(id, p.mods),
      g = createVisit(p)
    assert.equal(g.weapon, id)
    assert.equal(g.player.ammo, s.mag)
    run(g, 60, { fire: true })
    const shots =
      s.mode === 'burst' ? 3 : ['auto', 'pump'].includes(s.mode) ? Math.min(s.mag, Math.ceil(s.rate)) : 1
    assert.equal(g.shots, shots, id)
    assert.equal(g.player.ammo, s.mag - shots)
    assert.ok(g.hits > 0 && g.hits <= shots)
    run(g, 1, { reload: true })
    run(g, Math.ceil(s.reload * 60) + 1)
    assert.equal(g.player.ammo, s.mag)
    assert.equal(g.player.reserve, Infinity)
    assert.equal(JSON.stringify(p), before)
  }
})

test('Stand · groupement en mètres de deux points, dix derniers tirs, changement et retour au stand', () => {
  const g = createVisit()
  run(g, 1, { fire: true })
  assert.equal(g.range.diameter, null)
  run(g, 60)
  g.player.yaw = Math.atan2(0.2, g.player.z + 13)
  run(g, 1, { fire: true })
  assert.ok(Math.abs(g.range.diameter - 0.2) < 1e-6)
  g.player.yaw = Math.PI
  run(g, 65, { fire: true })
  assert.equal(g.range.series.length, 10)
  assert.equal(g.range.points.length, 0)
  assert.equal(g.hits, 2)
  assert.equal(g.range.diameter, null)
  assert.equal(equipRange(g, { weapon: 'rifle' }), false)
  assert.equal(equipRange(g, { weapon: 'shotgun' }), true)
  assert.equal(g.shots, 0)
  g.player.yaw = 0
  run(g, 1, { fire: true, aim: true })
  assert.equal(g.hits, 1)
  assert.equal(g.score, 10)
  assert.ok(g.range.points.length > 1)
  assert.equal(equipRange({ ...g, net: {} }, { weapon: 'rifle' }), false)
})

test('Stand · visée, bipied et laser coïncident avec la cible fixe, les deux autres restent mobiles', () => {
  const trial = (code, aim) => {
    const g = createVisit({ weapon: 'rifle', mods: { rifle: code } })
    run(g, 30, { aim })
    run(g, 60, { aim, fire: true })
    return g
  }
  const hip = trial('000000100', false)
  const aimed = trial('000000100', true)
  const supported = trial('000004100', true)
  assert.ok(hip.range.diameter > aimed.range.diameter)
  assert.ok(aimed.range.diameter > supported.range.diameter)
  const spec = tuned('rifle', supported.player.mods)
  assert.ok(laserEnabled(supported, spec, true))
  const ray = laserCast(supported, spec)
  assert.ok(ray.solid)
  assert.deepEqual(ray.impact.toArray(), [0, 1.6, -13])
  assert.equal(target(0, 1, true).x, 0)
  assert.notEqual(target(1, 1, true).x, target(1, 3, true).x)
  supported.player.x = -4
  assert.equal(paperRay(supported, 0, 0), undefined)
  assert.equal(laserCast(supported, spec).solid, false)
})
