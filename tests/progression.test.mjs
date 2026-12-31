import test from 'node:test'
import assert from 'node:assert/strict'
import { openStorage } from '../src/storage.mjs'
import { record, buy, claim, loadout } from '../src/profile.mjs'
import { add } from '../src/scavenger-inventory.mjs'
import { createRaid } from '../src/scavenger-raid.mjs'
import { createVisit, visitStep } from '../src/refuge.mjs'

function browserStorage() {
  const data = new Map()
  return { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) }
}
test('contrats, achats et butin survivent à la fermeture sans paiement en double', () => {
  const storage = browserStorage()
  const store = openStorage(storage),
    p = store.profile
  const g = { mode: 'classic', player: { loot: 80, infectedKills: 2, rivalKills: 1 }, outcome: 'extracted' }
  const raid = createRaid()
  add(raid.bag, 'parts', 7)
  claim(p, 1)
  assert.equal(p.credits, 250)
  record(p, g)
  record(p, g)
  claim(p, 1)
  buy(p, 'vest')
  buy(p, 'vest')
  store.settle(raid, g.outcome)
  store.settle(raid, g.outcome)
  assert.ok(store.save())
  const next = openStorage(storage)
  claim(next.profile, 1)
  assert.equal(next.profile.credits, 250 + 80 + 50 + 150 - 80)
  assert.equal(next.profile.evacs, 1)
  assert.equal(loadout(next.profile).armor, 50)
  assert.equal(next.stash.items.parts, 7)
  const plan = next.prepareWithdrawal()
  const lot = plan.raid
  assert.ok(plan.commit())
  assert.equal(plan.commit(), false)
  assert.equal(lot.bag.items.parts, 2)
  assert.equal(openStorage(storage).stash.items.parts, 5)
  next.settle(lot, 'dead')
  assert.equal(openStorage(storage).stash.items.parts, 5)
})
test('un retrait non persisté est refusé et le profil corrompu est récupéré', () => {
  const storage = browserStorage()
  const first = openStorage(storage)
  first.profile.credits = 155
  first.save()
  first.profile.credits = 255
  first.save()
  const raid = createRaid()
  add(raid.bag, 'food', 1)
  first.settle(raid, 'victory')
  storage.setItem('sftd.profile.v1', '{')
  const recovered = openStorage(storage)
  assert.equal(recovered.profile.credits, 155)
  assert.match(recovered.warning, /restauré/)
  storage.setItem = () => {
    throw new Error('Stockage saturé')
  }
  assert.equal(recovered.prepareWithdrawal().commit(), false)
  assert.equal(recovered.stash.items.food, 1)
})
test('le stand de tir compte les impacts sans consommer la réserve', () => {
  const g = createVisit()
  visitStep(g, { fire: true }, 1 / 60)
  assert.equal(g.shots, 1)
  assert.equal(g.hits, 1)
  assert.equal(g.score, 10)
  g.player.yaw = Math.PI
  for (let i = 0; i < 30; i++) visitStep(g, { fire: true }, 1 / 60)
  assert.equal(g.hits, 1)
  assert.ok(g.shots > 1)
  for (let i = 0; i < 60; i++) visitStep(g, { forward: 1, use: true }, 1 / 60)
  assert.ok(g.events.some((e) => e.type === 'station' && e.page === 'home'))
})

test('un départ interrompu avant le premier rendu laisse le lot en réserve', () => {
  const storage = browserStorage()
  const store = openStorage(storage),
    raid = createRaid()
  add(raid.bag, 'armor', 1)
  store.settle(raid, 'victory')
  const plan = store.prepareWithdrawal()
  delete plan.raid.bag.items.armor
  assert.equal(store.stash.items.armor, 1)
  assert.equal(openStorage(storage).stash.items.armor, 1)
})

test('un second onglet périmé ne peut ni recréer le lot retiré ni écraser le profil', () => {
  const storage = browserStorage()
  const first = openStorage(storage),
    raid = createRaid()
  add(raid.bag, 'ammo', 30)
  first.settle(raid, 'victory')
  const second = openStorage(storage)
  const pending = second.prepareWithdrawal()
  assert.ok(first.prepareWithdrawal().commit())
  assert.equal(pending.commit(), false)
  first.profile.credits = 390
  first.save()
  second.settle(createRaid(), 'extracted')
  assert.equal(second.save(), false)
  assert.match(second.warning, /ailleurs/)
  const after = openStorage(storage)
  assert.equal(after.stash.items.ammo, undefined)
  assert.equal(after.profile.credits, 390)
})

test('un champ de réglages invalide laisse les crédits et les touches par défaut accessibles', () => {
  const storage = browserStorage()
  storage.setItem('sftd.profile.v1', JSON.stringify({ settings: 'bad', credits: 42 }))
  const { profile } = openStorage(storage)
  assert.equal(profile.credits, 42)
  assert.equal(profile.settings.keys.use, 'KeyE')
})

test('seule une évacuation réussie en bateau donne la prime du passeur', () => {
  const db = browserStorage()
  const store = openStorage(db)
  const p = store.profile
  const exit = { kind: 'boat' }
  const run = (outcome) =>
    record(p, {
      outcome,
      mode: 'classic',
      player: { loot: 0, rivalKills: 0, infectedKills: 0 },
      extraction: { exit },
    })
  run('dead')
  run('victory')
  assert.equal(p.boats, 0)
  run('extracted')
  const before = p.credits
  assert.ok(store.save())
  const q = openStorage(db).profile
  claim(q, 6)
  claim(q, 6)
  assert.equal(q.credits, before + 220)
  assert.equal(q.boats, 1)
  assert.equal(q.evacs, 1)
})

test('la lampe conserve le remappage existant des anciens profils', () => {
  const db = browserStorage()
  db.setItem('sftd.profile.v1', JSON.stringify({ settings: { keys: { heal: 'KeyT' } } }))
  const keys = openStorage(db).profile.settings.keys
  assert.equal(keys.heal, 'KeyT')
  assert.notEqual(keys.torch, keys.heal)
})
