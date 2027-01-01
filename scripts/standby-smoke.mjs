// Deux processus distincts et deux clients utilisant les reconnexions du jeu.
import { spawn } from 'node:child_process'
import { initLedger } from './ledger-pages.mjs'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as wait } from 'node:timers/promises'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { WebSocket } from 'ws'
import { joinSquad } from '../src/online.mjs'

async function until(fn) {
  for (let i = 0; i < 450; i++) {
    const value = fn()
    if (value) return value
    await wait(40)
  }
  throw Error('Délai de relève dépassé')
}
const shared = process.argv.includes('--ledger')
const cwd = resolve(process.env.COOP_PACKAGE || process.cwd())
for (const accident of [true, false]) {
  const root = mkdtempSync(join(tmpdir(), 'massilia-backup-'))
  const ledger = join(root, 'journal')
  if (shared) {
    mkdirSync(ledger)
    initLedger(join(root, 'premier'), ledger)
  }
  const clients = [],
    children = []
  const launch = (name, mode) => {
    const child = spawn(process.execPath, ['scripts/serve.mjs', mode, '--no-browser'], {
      cwd,
      env: {
        ...process.env,
        HOST: '127.0.0.1',
        PORT: '0',
        MASSILIA_DATA: join(root, name),
        MASSILIA_LEDGER: shared ? ledger : '',
        MASSILIA_RELAY: join(root, name + '.massilia'),
      },
      stdio: ['pipe', 'pipe', 'inherit'],
    })
    children.push(child)
    child.log = ''
    child.stdout.on('data', (d) => (child.log += d))
    return child
  }
  try {
    const original = launch('premier', '--listen')
    const [, port, code, key] = await until(() =>
      original.log.match(/port (\d+) \?salon=(\w{6})2#cle=([a-f0-9]{48})/),
    )
    original.stdin.write('R\n')
    const [address] = await until(() => original.log.match(/ws:\/\/127\.0\.0\.1:\d+\/veille#[a-f0-9]{64}/))
    const spare = launch('second', '--standby')
    spare.stdin.write(address + '\n')
    await until(() => original.log.includes('Relève connectée'))
    const origin = 'http://127.0.0.1:' + port
    globalThis.location = new URL(origin)
    globalThis.window = {}
    globalThis.document = { getElementById: () => null }
    const switches = [],
      problems = []
    globalThis.WebSocket = class extends WebSocket {
      constructor(url) {
        super(url, { origin })
        this.on('error', () => {})
        if (!url.includes(':' + port + '/'))
          this.on('message', (raw) => {
            const m = JSON.parse(raw)
            if (m.type === 'frame') switches.push(m.state.player.slot)
          })
      }
      send(data) {
        if (!this.url.includes(':' + port + '/') && typeof data === 'string') {
          const m = JSON.parse(data)
          if (m.type === 'join') assert.deepEqual(Object.keys(m).sort(), ['resume', 'type'])
        }
        return super.send(data)
      }
    }
    for (const weapon of ['rifle', 'smg']) {
      clients.push(
        joinSquad(
          { size: 2, key, code, weapon, vote: 'gate', visit: true, locker: 'deposit' },
          () => {},
          (g) => (clients.find((c) => c === g.net).g = g),
          (e) => problems.push(e),
          () => {},
        ),
      )
    }
    await until(() =>
      clients.every(
        (c) => c.g?.phase === 'refuge' && c.g.events.some((e) => e.text === 'Relève synchronisée'),
      ),
    )
    // Concurrent WebSocket handshakes can arrive in either order. The
    // authoritative seat is the one the original host assigned to this client.
    const seats = clients.map((c) => c.g.player.slot)
    assert.deepEqual([...seats].sort(), [0, 1])
    const times = clients.map((c) => c.g.time)
    if (accident) original.kill('SIGKILL')
    else original.stdin.write('B\n')
    await until(() => switches.includes(1) && switches.includes(0))
    assert.deepEqual(problems, [])
    for (const [i, c] of clients.entries()) {
      assert.equal(c.g.player.slot, seats[i])
      assert.equal(c.g.post.base.gate, 1)
      assert.equal(c.g.phase, 'refuge')
      assert.equal(c.g.player.locker, shared)
      if (shared) assert.match(c.g.serviceRecord, /Casier partagé/)
      assert.ok(c.g.time >= times[i] - 0.4)
    }
    console.log(
      'OK · ' +
        (shared ? 'casier répliqué · ' : '') +
        (accident ? 'arrêt brutal' : 'bascule volontaire') +
        ' · les deux places sont conservées, nouveau serveur en ' +
        (clients[0].g.time - times[0]).toFixed(2) +
        ' s simulées d’écart',
    )
  } finally {
    for (const link of clients) link.close()
    for (const c of children)
      if (c.exitCode === null && !c.signalCode) {
        c.kill('SIGKILL')
        await once(c, 'exit')
      }
    rmSync(root, { recursive: true, force: true })
  }
}
