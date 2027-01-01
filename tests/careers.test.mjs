import { test } from 'node:test'
import assert from 'node:assert/strict'
import { profile, record, loadout } from '../src/profile.mjs'
import { createGame, deploy, land } from '../src/simulation.mjs'
import { fieldHooks } from '../src/vehicles.mjs'
import { journal } from '../src/careers.mjs'

const roles = ['medic', 'quartermaster', 'mechanic']
function base(duty, n = 0) {
  return profile({
    base: { power: 3, lab: true, garage: true, arsenal: true, hires: roles, duty, training: { [duty]: n } },
  })
}
const start = (p, mode = 'classic') =>
  createGame({ ...loadout(p), hooks: fieldHooks(p.base), mode, seed: 42 })
const returned = (p, g, details = {}) => record(p, Object.assign(g, { outcome: 'extracted', ...details }))

test('Un ancien profil garde ses affectations et les médailles sont recalculées', () => {
  const p = profile({ base: { power: 1, lab: true, hires: roles, duty: 'medic' }, restored: 4, veterans: 3 })
  assert.equal(p.base.duty, 'medic')
  assert.deepEqual(p.base.training, { medic: 0, mechanic: 0, quartermaster: 0 })
  assert.equal(p.veterans + p.restored, 0)
  p.base.training = { medic: 12, quartermaster: 6 }
  p.base.routes = { market: 4, police: 1.9, metro: -1, hospital: '2' }
  const fresh = profile(p)
  assert.deepEqual(fresh.base.routes, { market: 2, police: 0, metro: 0, hospital: 0 })
  assert.equal(fresh.restored, 1)
  assert.equal(fresh.veterans, 1)
  assert.doesNotMatch(
    journal(fresh, () => ''),
    /NaN|undefined/,
  )
})

test('Un quartier par retour vivant et une caisse de secours dès le deuxième retour', () => {
  const p = base('medic')
  const visit = { visited: ['hospital', 'hospital', 'island'] }
  for (const outcome of ['dead', 'abandoned']) returned(p, start(p), { outcome, ...visit })
  const g = start(p)
  returned(p, g, visit)
  assert.equal(record(p, g), undefined)
  assert.equal(p.base.training.medic, 2)
  assert.equal(p.base.routes.hospital, 1)
  const before = start(p)
  returned(p, start(p), visit)
  const after = start(profile(p))
  assert.deepEqual(after.depots, ['hospital'])
  for (const g of [before, after]) {
    deploy(g)
    land(g)
  }
  assert.equal(after.crates.length, before.crates.length + 1)
  for (const mode of ['zero', 'hardcore', 'coop', 'infected']) {
    const h = start(p, mode)
    assert.equal(h.duty, undefined)
    assert.equal(h.depots, undefined)
    returned(p, h, { visited: ['market'], outcome: 'victory' })
  }
  assert.equal(p.base.routes.market, 0)
})

test('Les avantages sont cumulatifs et plafonnés pour chaque spécialiste', () => {
  for (const role of roles) {
    const p = base(role),
      begin = start(p)
    for (let i = 0; i < 4; i++) {
      const g = start(p)
      g.driven = 102
      g.player.loot = 130
      returned(p, g, { visited: ['hospital'] })
    }
    const h = start(profile(p))
    assert.equal(p.base.training[role], 6)
    if (role === 'medic') {
      assert.equal(h.player.trauma.doses, begin.player.trauma.doses + 1)
      assert.equal(h.player.medkits, begin.player.medkits + 1)
    } else if (role === 'mechanic') {
      assert.equal(h.raid.bag.items.parts, (begin.raid.bag.items.parts ?? 0) + 2)
      assert.equal(h.tank, 2)
      assert.equal(h.repair, 2)
    } else {
      assert.equal(h.raid.bag.items.food, (begin.raid.bag.items.food ?? 0) + 1)
      assert.equal(h.player.reserve, begin.player.reserve + h.player.ammo)
    }
  }
})

test('Le vol fantôme exige trois extractions dans l’ordre et C à Monaco', () => {
  const p = profile(),
    paris = { paris: { receiver: true, double: true } }
  returned(p, start(p, 'paris'), paris)
  assert.equal(p.alpineFile, 0)
  returned(p, start(p, 'coop'), { operation: 'alps' })
  returned(p, start(p, 'paris'), paris)
  for (const [id, recovered, outcome] of [
    ['nyc', ['C', 'B'], 'extracted'],
    ['monaco', ['A', 'B'], 'extracted'],
    ['monaco', ['C', 'B'], 'dead'],
  ])
    returned(p, start(p, 'earth'), { earth: { id, recovered }, outcome })
  assert.equal(p.alpineFile, 2)
  returned(p, start(p, 'earth'), { earth: { id: 'monaco', recovered: ['A', 'C'] } })
  assert.equal(profile(p).alpineFile, 3)
  assert.match(
    journal(p, () => ''),
    /Enquête classée/,
  )
})
