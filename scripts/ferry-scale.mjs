// Une partie par palier, deux vols, un serveur WSS --service hors du
// processus de mesure. Le certificat de boucle locale n'est jamais publié.
import { watchFerry } from './ferry-watch.mjs'
import assert from 'node:assert/strict'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { WebSocket } from 'ws'
import { unpackFormation } from '../src/team-patch.mjs'

const delayed = process.argv.includes('--retard')
const protocol = process.argv.includes('--legacy') ? 1 : 2
const wallOption = process.argv.find((a) => a.startsWith('--wall='))
const seconds = Number(wallOption?.split('=')[1])
if (wallOption && (!Number.isInteger(seconds) || seconds < 15 || seconds > 2700 || delayed))
  throw Error('Prévoir 15 à 2700 secondes, sans retard simulé.')
const target = process.argv.slice(2).find((a) => a !== '--retard' && a !== wallOption && a !== '--legacy')
if (target && !['16', '32', '64', '100'].includes(target)) throw Error('Palier 16, 32, 64 ou 100 requis')
const root = mkdtempSync(join(tmpdir(), 'vedette-wss-'))
const cert = join(root, 'test.crt')
const keyFile = join(root, 'test.key')
const quantile = (a, q) => Math.round(a.sort((x, y) => x - y)[Math.floor((a.length - 1) * q)] * 10) / 10
async function measure(n, resume = false) {
  const dir = join(root, 'salon-' + n)
  const probe = createServer().listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const { port } = probe.address()
  await new Promise((ok) => probe.close(ok))
  const origin = 'https://127.0.0.1:' + port
  const host = spawn(process.execPath, ['scripts/serve.mjs', '--service', '--no-browser', String(n)], {
    cwd: resolve(process.env.COOP_PACKAGE || process.cwd()),
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: String(port),
      MASSILIA_ORIGIN: origin,
      MASSILIA_LEDGER: '',
      MASSILIA_PEER: '',
      MASSILIA_DATA: dir,
      MASSILIA_RELAY: join(dir, 'Relais.massilia'),
      MASSILIA_CERT: cert,
      MASSILIA_KEY: keyFile,
    },
    stdio: ['pipe', 'pipe', 'inherit'],
  })
  const injected = []
  let dropped = 0
  let log = '',
    missed = 0,
    bytes = 0
  host.stdout.on('data', (data) => (log += data))
  const clients = [],
    rtts = [],
    gaps = [],
    slots = new Set(),
    sides = new Set()
  const ca = readFileSync(cert)
  try {
    let invite
    for (let k = 0; k < 500 && !invite; k++) {
      invite = log.match(/salon=([A-F0-9]{6})([0-9]+)#cle=([a-f0-9]{48})/)
      if (host.exitCode !== null) throw Error('Hôte indisponible')
      if (!invite) await wait(20)
    }
    assert.equal(Number(invite?.[2]), n)
    if (wallOption)
      return await watchFerry({
        n,
        origin,
        ca,
        code: invite[1],
        key: invite[3],
        seconds,
        pid: host.pid,
        protocol,
      })
    const begin = performance.now()
    const stride = n > 32 ? 8 : n > 8 ? 6 : 4
    for (let i = 0; i < n; i++) {
      const client = new WebSocket('wss://127.0.0.1:' + port + '/escouade', { origin, ca })
      clients.push(client)
      const history = {}
      client.ground = 0
      let commands = i
      client.on('close', (code) => (client.reason = code))
      client.on('error', (error) => (client.failure = error.code))
      client.on('open', () =>
        client.send(
          JSON.stringify({
            type: 'join',
            patch: protocol,
            size: n,
            ferry: true,
            code: invite[1],
            key: invite[3],
            weapon: 'rifle',
          }),
        ),
      )
      client.on('pong', (data) => rtts.push(performance.now() - Number(data)))
      client.on('message', (raw) => {
        const { type, state: s, patch } = JSON.parse(raw)
        if (type !== 'frame') return
        assert.equal(patch, protocol)
        unpackFormation(s, history)
        const now = performance.now()
        slots.add(s.player.slot)
        sides.add(s.player.side)
        if (client.clock != null) {
          missed += Math.max(0, Math.round(((s.time - client.clock) * 60) / stride) - 1)
          gaps.push(now - client.last)
        }
        client.last = now
        client.clock = s.time
        bytes += raw.length
        if (!client.pingTime || now - client.pingTime >= 650) {
          client.pingTime = now
          client.ping(String(now))
        }
        if (s.phase === 'ground') {
          assert.equal(s.duel.ferry, true)
          if (s.duel.status !== 'Second vol en approche') client.ground++
        } else {
          assert.equal(s.mates.length, n / 2 - 1)
          if (s.phase === 'plane') assert.ok(!resume)
        }
        const payload = JSON.stringify({
          type: 'input',
          yaw: 0,
          forward: s.phase === 'plane' ? 1 : 0,
          jump: s.phase === 'plane',
          sprint: true,
        })
        if (!delayed) client.send(payload)
        else if (++commands % 20 === 0) dropped++
        else
          setTimeout(() => {
            if (client.readyState !== WebSocket.OPEN) return
            injected.push(performance.now() - now)
            client.send(payload)
          }, 100)
      })
    }
    while (clients.some((c) => c.ground < 12)) {
      const lost = clients.find((c) => c.readyState >= WebSocket.CLOSING)
      if (lost)
        throw Error(
          'Liaison perdue à ' + n + ' · ' + (lost.failure ?? lost.reason) + ' · horloge ' + lost.clock,
        )
      if (performance.now() - begin > 55000) throw Error('Délai dépassé à ' + n)
      await wait(50)
    }
    const duration = (performance.now() - begin) / 1000
    assert.equal(slots.size, n)
    assert.equal(sides.size, 2)
    assert.ok(rtts.length >= n)
    console.log(
      JSON.stringify({
        clients: n,
        reprise: resume,
        ...(delayed
          ? {
              ignorees: dropped,
              commandesRetardees: injected.length,
              injectionP50: quantile(injected, 0.5),
              injectionP95: quantile(injected, 0.95),
            }
          : {}),
        secondes: +duration.toFixed(2),
        trames: gaps.length + n,
        ecarts: missed,
        pingP50: quantile(rtts, 0.5),
        pingP95: quantile(rtts, 0.95),
        intervalleP95: quantile(gaps, 0.95),
        koParSecondeParClient: Math.round(bytes / 1000 / n / duration),
      }),
    )
  } finally {
    if (host.exitCode === null) {
      const end = once(host, 'exit')
      host.stdin.write('s\n')
      const timer = setTimeout(() => host.kill(), 5000)
      await end
      clearTimeout(timer)
    }
    for (const client of clients) client.terminate()
  }
  assert.ok(existsSync(join(dir, 'Relais.massilia')))
}
try {
  execFileSync(
    'openssl',
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-days',
      '1',
      '-keyout',
      keyFile,
      '-out',
      cert,
      '-subj',
      '/CN=127.0.0.1',
      '-addext',
      'subjectAltName=IP:127.0.0.1',
    ],
    { stdio: 'ignore' },
  )
  for (const n of [16, 32, 64, 100]) {
    if (target && target !== String(n)) continue
    await measure(n)
    if (!wallOption && (n === 16 || n === 100)) await measure(n, true)
  }
} finally {
  rmSync(root, { recursive: true, force: true })
}
