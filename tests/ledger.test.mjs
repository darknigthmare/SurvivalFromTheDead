import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { spawn, spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { accountsAt } from '../scripts/accounts.mjs'
import { initLedger, replicaName } from '../scripts/ledger-pages.mjs'
import { serviceAccounts } from '../scripts/shared-accounts.mjs'

const token = () => randomBytes(32).toString('hex')
const seller = token(),
  buyer = token(),
  third = token()
const extracted = { outcome: 'extracted' }
const raid = (items = {}, loot = 100) => ({ locker: true, raid: { bag: { items } }, infectedKills: 1, loot })
const offer = { op: 'sell', item: 'ammo', n: 10, price: 64, order: '1'.repeat(32) }
const buy = (id) => ({ op: 'buy', id, order: '2'.repeat(32) })
function fixture(t) {
  const temp = mkdtempSync(join(tmpdir(), 'registre-massilia-'))
  t.after(() => rmSync(temp, { recursive: true, force: true }))
  const root = join(temp, 'volume'),
    a = join(temp, 'port'),
    b = join(temp, 'fort')
  mkdirSync(root)
  const origin = accountsAt(a)
  origin.open(seller).settle('M1', extracted, raid({ ammo: 30 }, 0))
  for (const user of [buyer, third]) origin.open(user).settle('M1', extracted, raid())
  initLedger(a, root)
  const x = serviceAccounts(a, root),
    y = serviceAccounts(b, root)
  assert.notEqual(x, y)
  return { a, b, x, y, root, temp }
}
const childCode = `
  import { readFileSync } from 'node:fs'
  import {serviceAccounts} from './scripts/shared-accounts.mjs'
  const {root,dir,user,body,cut}=JSON.parse(readFileSync(0,'utf8'))
  const db=serviceAccounts(dir,root,{afterPublished(){if(cut)process.exit(87)}})
  try{db.trade(user,body)}
  catch(e){if(!/Lot déjà/.test(e.message))throw e;process.exitCode=41}
`
const args = ['--input-type=module', '-e', childCode]
test('Registre · panne du vendeur après publication de la vente, rejouée une seule fois chez les deux hôtes', (t) => {
  const { root, a, b, x } = fixture(t)
  const sale = x.trade(seller, offer).offers[0]
  assert.equal(x.trade(seller, offer).duplicate, true)
  assert.throws(() => x.trade(seller, { ...offer, n: 11 }), /utilisée/)
  const body = buy(sale.id)
  const crash = spawnSync(process.execPath, args, {
    input: JSON.stringify({ root, dir: b, user: buyer, body, cut: true }),
  })
  assert.equal(crash.status, 87, crash.stderr?.toString())
  const stale = JSON.parse(readFileSync(join(b, replicaName), 'utf8'))
  const y = serviceAccounts(b, root)
  const result = y.trade(buyer, body)
  assert.equal(result.duplicate, true)
  assert.equal(result.stats.credits, 86)
  assert.equal(result.stats.items.ammo, 10)
  assert.equal(result.history[0].action, 'buy')
  assert.ok(!JSON.stringify(result).includes(body.order))
  const settled = x.trade(seller, { op: 'list' })
  assert.equal(settled.stats.credits, 114)
  assert.equal(settled.stats.sales, 1)
  assert.equal(settled.stats.items.ammo, 20)
  assert.equal(settled.offers.length, 0)
  assert.equal(settled.history[0].id, result.history[0].id)
  assert.deepEqual(
    settled.history.map((o) => o.action),
    ['sold', 'sell'],
  )
  const fresh = JSON.parse(readFileSync(join(b, replicaName), 'utf8'))
  assert.equal(fresh.seq, stale.seq + 1)
  assert.deepEqual(JSON.parse(readFileSync(join(a, replicaName), 'utf8')), fresh)
  for (const u of [seller, buyer, third]) assert.deepEqual(x.open(u).load(), y.open(u).load())
  assert.throws(() => y.trade(third, { op: 'buy', id: sale.id }), /déjà/)
})
test('Registre · deux acheteurs sur deux processus, un seul acquéreur', async (t) => {
  const { a, b, x, y, root } = fixture(t)
  const { id } = x.trade(seller, offer).offers[0]
  const run = async (dir, user) => {
    const child = spawn(process.execPath, args, { stdio: ['pipe', 'ignore', 'inherit'] })
    const closed = once(child, 'exit')
    child.stdin.end(JSON.stringify({ root, dir, user, body: buy(id) }))
    return (await closed)[0]
  }
  const results = await Promise.all([run(a, buyer), run(b, third)])
  assert.deepEqual(
    results.sort((a, b) => a - b),
    [0, 41],
  )
  const users = [seller, buyer, third].map((u) => x.open(u).summary())
  assert.equal(
    users.reduce((n, u) => n + u.credits, 0),
    350,
  )
  assert.equal(
    users.reduce((n, u) => n + (u.items.ammo ?? 0), 0),
    30,
  )
  for (const u of [seller, buyer, third]) assert.deepEqual(x.open(u).summary(), y.open(u).summary())
})
test('Registre · coupure du volume, ventes suspendues, reprise du dépôt avec reçu unique', (t) => {
  const { x, y, b, root } = fixture(t)
  const profile = y.open(seller)
  const offline = root + '-indisponible'
  renameSync(root, offline)
  assert.throws(() => x.trade(seller, offer))
  assert.throws(() => profile.issue('M2', 'ammo', raid()))
  assert.equal(profile.settle('M2', extracted, raid({ food: 2 })).awaiting, true)
  assert.equal(profile.settle('M2', extracted, raid({ food: 2 })).awaiting, true)
  assert.throws(() => serviceAccounts(b))
  renameSync(offline, root)
  const restart = serviceAccounts(b, root)
  assert.equal(readdirSync(join(b, 'bilans-en-attente')).length, 0)
  const summary = x.open(seller).summary()
  assert.equal(summary.credits, 200)
  assert.equal(summary.items.food, 2)
  assert.equal(summary.games, 2)
  assert.deepEqual(summary, restart.open(seller).summary())
  const p = raid()
  assert.deepEqual(profile.issue('M3', 'ammo', p), { item: 'ammo', n: 30 })
  assert.equal(p.raid.bag.items.ammo, 30)
  assert.equal(x.open(seller).issue('M3', 'ammo', raid()), undefined)
  assert.equal(x.open(seller).summary().items.ammo, undefined)
})
test('Registre · jumelage sur l’autre hôte, expiration, retrait et révocation sans copie des clés', (t) => {
  const { x, y, root, b } = fixture(t)
  const expired = x.trade(seller, { op: 'pair' }).code
  const future = serviceAccounts(b, root, { now: () => Date.now() + 121000 })
  assert.throws(() => future.trade(buyer, { op: 'redeem', code: expired }), /expiré/)
  const { code } = x.trade(seller, { op: 'pair' })
  const linked = y.trade(buyer, { op: 'redeem', code })
  assert.ok(!linked.primary)
  assert.throws(() => x.trade(third, { op: 'redeem', code }))
  const order = y.trade(linked.token, offer)
  const id = order.offers[0].id
  assert.equal(x.trade(seller, { op: 'cancel', id }).stats.items.ammo, 30)
  x.trade(seller, { op: 'revoke' })
  assert.equal(y.open(linked.token), undefined)
  for (const name of readdirSync(root)) {
    const raw = readFileSync(join(root, name), 'utf8')
    for (const secret of [seller, buyer, linked.token, code]) assert.ok(!raw.includes(secret))
  }
})
test('Registre · refus du mauvais montage, des profils divergents et des réinitialisations', (t) => {
  const { root, a, b, temp } = fixture(t)
  assert.throws(() => initLedger(a, root))
  assert.throws(() => serviceAccounts(b, root + '-absent'))
  const other = join(temp, 'autre')
  mkdirSync(other)
  initLedger(join(temp, 'autre-poste'), other)
  assert.throws(() => serviceAccounts(a, other), /réplique/)
  const full = join(temp, 'joueurs')
  accountsAt(full).open(buyer).settle('M1', extracted, raid())
  assert.throws(() => serviceAccounts(full, other), /vides/)
})
