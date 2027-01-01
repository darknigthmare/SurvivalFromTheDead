import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { randomBytes } from 'node:crypto'
import { accountsAt } from '../scripts/accounts.mjs'
import { credentials } from '../scripts/service.mjs'
const key = () => randomBytes(32).toString('hex')
const a = key(),
  b = key(),
  c = key()
const offer = { op: 'sell', item: 'ammo', n: 10, price: 85 }
function setup(t, now) {
  const dir = mkdtempSync(join(tmpdir(), 'marche-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const db = accountsAt(dir, now)
  const cash = (token, id, loot, items) =>
    db
      .open(token)
      .settle(
        id,
        { outcome: 'extracted' },
        { locker: true, raid: { bag: { items } }, infectedKills: 1, loot },
      )
  cash(a, '01', 1, { ammo: 5 })
  cash(a, '02', 2, { ammo: 13 })
  cash(b, '01', 100, { food: 2 })
  return { dir, db, ...db }
}
test('Deux casiers, une seule vente même si le client rejoue la demande', (t) => {
  const { trade, open, dir } = setup(t)
  for (const invalid of [
    { item: 'constructor' },
    { n: 0 },
    { n: 2.5 },
    { n: 19 },
    { price: -1 },
    { price: Infinity },
    { price: '10' },
  ])
    assert.throws(() => trade(a, { ...offer, ...invalid }))
  assert.equal(open(a).summary().items.ammo, 18)
  const reply = trade(a, offer)
  const [{ id, mine }] = reply.offers
  assert.ok(mine)
  assert.ok(!JSON.stringify(reply).includes(open(a).id))
  assert.equal(reply.stats.items.ammo, 8)
  const buy = { op: 'buy', id }
  assert.throws(() => trade(a, buy))
  assert.throws(() => trade(c, buy))
  assert.throws(() => trade(b, { op: 'cancel', id }))
  const after = accountsAt(dir)
  assert.equal(after.trade(b, { ...buy, price: 1, n: 50 }).stats.credits, 65)
  assert.throws(() => trade(c, buy))
  assert.throws(() => trade(b, buy))
  const vendor = open(a).summary(),
    customer = open(b).summary()
  assert.equal(vendor.credits, 188)
  assert.equal(vendor.sales, 1)
  assert.equal(customer.items.ammo, 10)
  assert.equal(customer.purchases, 1)
  assert.equal(trade(a, { op: 'list' }).offers.length, 0)
  const second = trade(b, { op: 'sell', item: 'food', price: 5, n: 2 }).offers[0]
  assert.equal(trade(b, { op: 'cancel', id: second.id }).stats.items.food, 2)
  assert.equal(open(b).settle('03', { outcome: 'dead' }, { infectedKills: 1 }).credits, 65)
  assert.equal(open(b).summary().purchases, 1)
})
test('Comptes partagés, code temporaire, accès séparé et révocation persistante', (t) => {
  let time = 0
  const { trade, open, dir } = setup(t, () => time)
  const expired = trade(a, { op: 'pair' }).code
  time = 120001
  assert.throws(() => trade(b, { op: 'redeem', code: expired }))
  const { code } = trade(a, { op: 'pair' })
  const op = { op: 'redeem', code }
  const link = trade(b, op)
  assert.ok(link.token !== a && !link.primary)
  assert.throws(() => trade(c, op))
  assert.throws(() => trade(link.token, { op: 'pair' }))
  assert.deepEqual(accountsAt(dir).open(link.token).summary(), open(a).summary())
  trade(link.token, offer)
  assert.equal(open(a).summary().items.ammo, 8)
  trade(a, { op: 'revoke' })
  assert.equal(accountsAt(dir).open(link.token), undefined)
  assert.throws(() => trade(link.token, { op: 'list' }))
  assert.deepEqual(credentials(dir, true), credentials(dir, true))
  assert.notDeepEqual(credentials(dir, false), credentials(dir, true))
})
test('Redémarrage après interruption entre les deux écritures du marché', (t) => {
  const { trade, open, dir } = setup(t)
  const customer = open(b),
    seller = open(a)
  const before = customer.load()
  const id = trade(a, offer).offers[0].id
  trade(b, { op: 'buy', id })
  const writes = { [customer.id]: customer.load(), [seller.id]: seller.load() }
  const path = join(dir, 'pending.json')
  writeFileSync(path, JSON.stringify({ writes, book: [] }))
  writeFileSync(join(dir, customer.id + '.json'), JSON.stringify(before))
  writeFileSync(join(dir, 'marche.json'), '{')
  const recovered = accountsAt(dir)
  assert.equal(existsSync(path), false)
  assert.equal(recovered.open(b).summary().credits, 65)
  assert.equal(recovered.open(b).summary().items.ammo, 10)
  assert.deepEqual(JSON.parse(readFileSync(join(dir, 'marche.json'))), [])
  assert.throws(() => recovered.trade(b, { op: 'buy', id }))
  writeFileSync(path, JSON.stringify({ writes: { '../refus': before }, book: [] }))
  assert.throws(() => accountsAt(dir))
})
