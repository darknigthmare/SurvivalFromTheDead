import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { randomBytes } from 'node:crypto'
import { WebSocket } from 'ws'
import assert from 'node:assert/strict'

const root = mkdtempSync(join(tmpdir(), 'carrefour-'))
const clients = [],
  players = Array.from({ length: 8 }, () => randomBytes(32).toString('hex'))
let host
async function until(cond) {
  for (let i = 0; i < 500; i++) {
    if (cond()) return
    await wait(50)
  }
  throw Error('Aucun état attendu · ' + clients.map((c) => c.frame?.phase || c.readyState).join(' '))
}
async function start(n, dir) {
  clients.length = 0
  host = spawn(process.execPath, ['scripts/serve.mjs', '--service', String(n)], {
    cwd: process.env.COOP_PACKAGE || process.cwd(),
    env: {
      ...process.env,
      MASSILIA_LEDGER: '',
      MASSILIA_DATA: join(root, dir),
      MASSILIA_RELAY: join(root, dir, 'Relais.massilia'),
      PORT: '0',
      HOST: '127.0.0.1',
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  let buffer = ''
  host.stdout.on('data', (bytes) => {
    buffer += bytes
  })
  const pattern = /port (\d+) \?salon=([A-F0-9]{6})\d#cle=([a-f0-9]{48})/
  await until(() => pattern.test(buffer))
  const [, port, code, key] = buffer.match(pattern)
  const origin = 'http://127.0.0.1:' + port
  assert.ok((await (await fetch(origin + '/sante')).json()).ready)
  async function trade(token, body, access = key, expected = 200) {
    const res = await fetch(origin + '/marche', {
      method: 'POST',
      headers: {
        origin,
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + access,
        'X-Massilia-Profile': token,
      },
      body: JSON.stringify(body),
    })
    assert.equal(res.status, expected)
    return res.json()
  }
  await trade(players[0], { op: 'list' }, '', 403)
  const pair = await trade(players[0], { op: 'pair' })
  const result = await trade(players[1], { op: 'redeem', code: pair.code })
  assert.equal(result.stats.id, pair.stats.id)
  await trade(players[1], { op: 'redeem', code: pair.code }, key, 409)
  for (let i = 0; i < n; i++) {
    const client = new WebSocket(origin.replace('http', 'ws') + '/escouade', { origin })
    clients.push(client)
    client.on('message', (d) => {
      const m = JSON.parse(d)
      if (m.type === 'frame') client.frame = m.state
    })
    await once(client, 'open')
    client.send(
      JSON.stringify({
        type: 'join',
        code,
        key,
        profile: players[i],
        size: n,
        weapon: 'rifle',
        mods: { rifle: '11201' },
        flight: i === 0 ? 'civil' : dir === 'monaco' ? 'cargo' : dir,
        operation: dir === 'monaco' && i ? 'monaco' : 'port',
      }),
    )
  }
  await until(() => clients.every((c) => c.frame))
  return key
}
async function stop() {
  const exit = once(host, 'exit')
  host.kill('SIGTERM')
  await exit
  for (const client of clients) client.terminate()
}
try {
  for (const phase of ['civil', 'aid']) {
    await start(3, phase)
    for (const c of clients) {
      assert.equal(c.frame.phase, 'plane')
      assert.equal(!!c.frame.flight.aid, phase === 'aid')
      assert.ok(c.frame.flight.passengers.length > 0)
      assert.equal(c.frame.mates.length, 2)
      assert.equal(c.frame.player.ammo, 42)
    }
    await stop()
    console.log('Vote, embarquement et accessoires ·', phase)
  }
  await start(4, 'monaco')
  const insert = setInterval(() => {
    for (const c of clients)
      if (c.frame?.phase === 'plane' && c.readyState === 1)
        c.send(JSON.stringify({ type: 'input', sprint: true, forward: 1, jump: true, yaw: 0 }))
  }, 60)
  try {
    await until(() => clients.every((c) => c.frame.phase === 'earth'))
    for (const c of clients) {
      assert.equal(c.frame.operation, 'monaco')
      assert.equal(c.frame.mates.length, 3)
      assert.equal(c.frame.earth.posts[3].name, 'Port Hercule')
      assert.ok(Math.abs(c.frame.earth.altitude - c.frame.player.y - 90) < 0.06)
    }
    console.log('Vote, déploiement et altitude · Monaco à quatre')
  } finally {
    clearInterval(insert)
    await stop()
  }
  const access = await start(8, 'pvp')
  const timer = setInterval(() => {
    for (const c of clients)
      if (c.frame?.phase === 'plane' && c.readyState === 1)
        c.send(JSON.stringify({ type: 'input', sprint: true, forward: 1, jump: true, yaw: 0 }))
  }, 60)
  try {
    await until(() => clients.every((c) => c.frame.duel))
  } finally {
    clearInterval(timer)
  }
  for (const [i, c] of clients.entries()) {
    assert.equal(c.frame.player.side, 1 + (i % 2))
    assert.equal(c.frame.mates.length, 3)
    assert.equal(c.frame.actors.filter((a) => a.id >= 49000 && a.id < 49008).length, 4)
    assert.ok(!players.some((id) => JSON.stringify(c.frame).includes(id)))
  }
  const time = clients[0].frame.time
  await stop()
  const fresh = await start(8, 'pvp')
  assert.ok(fresh === access, 'L’invitation doit rester stable')
  assert.ok(clients.every((c) => c.frame.duel && c.frame.time >= time))
  console.log('Carrefour · 8 WebSockets, 2 camps, saut, 8 vues et reprise après arrêt du processus')
  await stop()
} finally {
  for (const c of clients) c.terminate()
  if (host && host.exitCode === null) {
    host.kill('SIGKILL')
    await once(host, 'exit').catch(() => {})
  }
  rmSync(root, { recursive: true, force: true })
}
