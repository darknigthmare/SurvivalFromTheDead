// Dans un troisième conteneur privé. Les invitations et les profils de test
// passent par l'entrée standard. Aucune clé dans les arguments ou les traces.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import { setTimeout as wait } from 'node:timers/promises'

const input = []
for await (const chunk of process.stdin) input.push(chunk)
const { links, profiles } = JSON.parse(Buffer.concat(input))
const [primary, standby] = links.map((url) => new URL(url))
for (const link of [primary, standby]) {
  if (
    !['port.invalid', 'fort.invalid'].includes(link.hostname) ||
    link.protocol !== 'https:' ||
    link.port !== '3000'
  )
    throw Error('Réseau isolé requis')
}
async function until(fn) {
  for (let i = 0; i < 500; i++) {
    if (await fn()) return
    await wait(60)
  }
  throw Error('Délai de relève dépassé')
}
async function market(link, user, order, expected = 200) {
  const result = await fetch(link.origin + '/marche', {
    method: 'POST',
    headers: {
      origin: link.origin,
      authorization: 'Bearer ' + link.hash.slice(5),
      'x-massilia-profile': profiles[user],
      'content-type': 'application/json',
    },
    body: JSON.stringify(order),
    signal: AbortSignal.timeout(6000),
  })
  assert.equal(result.status, expected)
  return result.json()
}
const status = async (link) =>
  (await fetch(link.origin + '/sante', { signal: AbortSignal.timeout(4000) })).json()
const clients = []
const open = async (slot, spare) => {
  const url = (spare ? standby : primary).origin.replace(/^https:/, 'wss:') + '/escouade'
  if (spare && spare.endpoint !== url) throw Error('Destination inattendue')
  const c = new WebSocket(url, { origin: primary.origin, handshakeTimeout: 5000 })
  clients.push(c)
  c.on('error', () => {})
  c.on('message', (raw) => {
    const v = JSON.parse(raw)
    if (v.type === 'frame') c.frame = v.state
    if (v.type === 'start') c.match = v.session
    if (v.type === 'standby') c.spare = v
    if (v.type === 'profile') c.stats = v.stats
  })
  await once(c, 'open')
  assert.equal(c._socket.authorized, true)
  c.send(
    JSON.stringify(
      spare
        ? { type: 'join', resume: spare.ticket }
        : {
            type: 'join',
            size: 2,
            code: primary.searchParams.get('salon').slice(0, 6),
            key: primary.hash.slice(5),
            profile: profiles[slot],
            weapon: 'rifle',
            operation: 'nyc',
            locker: 'deposit',
          },
    ),
  )
  return c
}
try {
  await until(async () => (await status(primary)).paired)
  assert.equal((await status(standby)).role, 'standby')
  await market(standby, 1, { op: 'sell', item: 'food', n: 1, price: 2 }, 403)
  const { code } = await market(primary, 1, { op: 'pair' })
  const paired = await market(standby, 0, { op: 'redeem', code })
  assert.ok(paired.token && paired.shared)
  profiles.push(paired.token)
  assert.equal((await market(standby, 2, { op: 'list' })).stats.credits, 150)
  const a = [await open(0), await open(1)]
  await until(() => a.every((c) => c.frame?.phase === 'earth' && c.spare?.shared))
  const sale = await market(primary, 0, { op: 'sell', item: 'ammo', n: 10, price: 64 })
  const purchase = { op: 'buy', id: sale.offers[0].id, order: 'f'.repeat(32) }
  const bill = await market(primary, 1, purchase)
  assert.equal(bill.stats.credits, 86)
  assert.equal(bill.stats.items.ammo, 10)
  console.log('COUPURE')
  await until(() => a.every((c) => c.readyState === WebSocket.CLOSED))
  const last = a[0].frame.time
  await until(async () => (await status(standby)).role === 'active')
  const b = [await open(0, a[0].spare), await open(1, a[1].spare)]
  await until(() => b.every((c) => c.frame?.phase === 'earth'))
  for (const [i, c] of b.entries()) {
    assert.equal(c.match, a[i].match)
    assert.equal(c.frame.player.slot, i)
    assert.equal(c.frame.player.locker, true)
  }
  const lag = last - b[0].frame.time
  assert.ok(Math.abs(lag) < 1)
  const retry = await market(standby, 2, purchase)
  assert.equal(retry.duplicate, true)
  assert.equal(retry.stats.credits, 86)
  assert.equal(retry.stats.purchases, 1)
  assert.equal((await market(standby, 0, { op: 'list' })).stats.credits, 214)
  b[0].send(JSON.stringify({ type: 'input', use: true }))
  await until(() => b.every((c) => c.frame?.outcome === 'extracted'))
  for (const [i, c] of b.entries()) {
    const stats = (await market(standby, i ? 2 : 0, { op: 'list' })).stats
    assert.equal(stats.games, 2)
    assert.equal(stats.evacs, 2)
    assert.equal(stats.credits, (i ? 86 : 214) + 250)
    assert.equal(stats.items.ammo, i ? 10 : 15)
    assert.equal(c.stats.credits, stats.credits)
  }
  console.log(
    'OK · HTTPS et WSS authentifiés · ' +
      lag.toFixed(3) +
      ' s de décalage · deux profils et deux casiers · extraction à Manhattan',
  )
} finally {
  for (const c of clients) c.terminate()
}
