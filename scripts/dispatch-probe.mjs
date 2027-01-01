import { readFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import { WebSocket } from 'ws'
const source = new URL((await readFile(process.argv[2], 'utf8')).trim())
const backup = new URL(process.argv[3])
if (
  process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0' ||
  [source, backup].some((url) => url.hostname !== '127.0.0.1' || url.protocol !== 'https:')
)
  throw Error('Boucle locale TLS requise')
const local = []
const opening = async (spare) => {
  const url = (spare ? backup : source).origin.replace('https:', 'wss:') + '/escouade'
  if (spare && spare.endpoint !== url) throw Error('Destination différente')
  const ws = new WebSocket(url, { origin: source.origin })
  local.push(ws)
  ws.on('error', () => {})
  ws.on('message', (raw) => {
    const v = JSON.parse(raw)
    if (v.type === 'profile') ws.stats = v.stats
    if (v.type === 'frame') ws.frame = v.state
    if (v.type === 'standby') ws.spare = v
    if (v.type === 'start') ws.game = v.session
  })
  await once(ws, 'open')
  assert.equal(ws._socket.authorized, true)
  ws.send(
    JSON.stringify(
      spare
        ? { type: 'join', resume: spare.ticket }
        : {
            type: 'join',
            key: source.hash.slice(5),
            code: source.searchParams.get('salon').slice(0, 6),
            size: 2,
            profile: randomBytes(32).toString('hex'),
            operation: 'port',
            weapon: 'rifle',
            locker: 'deposit',
          },
    ),
  )
  return ws
}
async function until(test, label) {
  for (let i = 0; i < 480; i++) {
    if (await test()) return
    await wait(55)
  }
  throw Error('Délai dépassé · ' + label)
}
const route = (c) => c.frame?.transport?.dispatch
const crew = (c) => route(c).people.map((a) => [a.id, a.bond, a.boarded, a.trust, a.hp])
try {
  const a = [await opening(), await opening()]
  await until(() => a.every((c) => c.spare?.shared && route(c)?.stage === 'run'), 'départ')
  console.log('RELÈVE PRÊTE')
  await until(() => a.every((c) => c.readyState === WebSocket.CLOSED), 'ancien hôte')
  const now = performance.now()
  await until(
    async () =>
      (await (await fetch(backup.origin + '/sante', { redirect: 'error' })).json()).role === 'active',
    'secours',
  )
  const b = [await opening(a[0].spare), await opening(a[1].spare)]
  await until(() => b.every((c) => route(c)), 'billets')
  const delay = Math.round(performance.now() - now)
  const gap = Math.max(...b.map((c, i) => Math.abs(a[i].frame.time - c.frame.time)))
  assert.ok(gap < 2.1)
  for (const [i, c] of b.entries()) {
    assert.equal(c.game, a[i].game)
    assert.equal(c.frame.player.slot, i)
    assert.equal(route(c).route, 'S')
    assert.deepEqual(crew(c), crew(a[i]))
  }
  await until(() => b.every((c) => route(c).stage === 'hold'), 'arrivée')
  b[0].send(JSON.stringify({ type: 'input', use: true }))
  await until(() => b.every((c) => c.frame?.receipt), 'évacuation')
  const receipts = []
  for (const [i, c] of b.entries()) {
    assert.equal(c.frame.outcome, 'extracted')
    assert.equal(c.stats.credits, 115)
    assert.equal(c.stats.games, 1)
    assert.equal(route(c).payment, 130)
    receipts.push(c.frame.receipt)
    const replay = await opening(a[i].spare)
    await until(() => replay.frame?.receipt, 'relecture')
    assert.equal(replay.frame.receipt, c.frame.receipt)
    assert.deepEqual(replay.stats, c.stats)
  }
  assert.equal(new Set(receipts).size, 2)
  console.log(
    JSON.stringify({
      secours: 'SEC-13',
      clients: 2,
      games: 1,
      recus: 2,
      relus: 2,
      passagers: 2,
      credits: [115, 115],
      reconnexionMs: delay,
      ecartSimuleMs: Math.round(gap * 1000),
    }),
  )
} finally {
  for (const socket of local) socket.terminate()
}
