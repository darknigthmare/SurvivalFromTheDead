// Deux services de jeu réels. Deux invitations et deux volumes locaux.
// Seul le journal POSIX est partagé. Les clés restent dans ces processus.
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { setTimeout as wait } from 'node:timers/promises'
import { accountsAt } from './accounts.mjs'
import { replicaName } from './ledger-pages.mjs'
const cwd = resolve(process.env.COOP_PACKAGE || process.cwd())
const temp = mkdtempSync(join(tmpdir(), 'commerce-partage-'))
const volume = join(temp, 'volume'),
  offline = join(temp, 'hors-ligne')
const processes = []
function options(name) {
  return {
    cwd,
    env: {
      ...process.env,
      HOST: '127.0.0.1',
      PORT: '0',
      MASSILIA_LEDGER: volume,
      MASSILIA_DATA: join(temp, name),
      MASSILIA_ORIGIN: '',
      MASSILIA_CERT: '',
      MASSILIA_KEY: '',
      MASSILIA_RELAY: join(temp, name, 'essai.massilia'),
    },
  }
}
async function launch(name) {
  const host = spawn(process.execPath, ['scripts/serve.mjs', '--service', '--no-browser', '2'], {
    ...options(name),
    stdio: ['pipe', 'pipe', 'inherit'],
  })
  processes.push(host)
  let log = ''
  host.stdout.on('data', (data) => (log += data))
  for (let tick = 0; tick < 600; tick++) {
    const match = log.match(/port (\d+) \?salon=\w{6}2#cle=([a-f0-9]{48})/)
    if (match) {
      const origin = 'http://127.0.0.1:' + match[1]
      return {
        host,
        async post(account, body, status = 200) {
          const res = await fetch(origin + '/marche', {
            method: 'POST',
            headers: {
              origin,
              authorization: 'Bearer ' + match[2],
              'x-massilia-profile': account,
              'content-type': 'application/json',
            },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(6000),
          })
          assert.equal(res.status, status)
          return res.json()
        },
      }
    }
    if (host.exitCode !== null) throw Error('Échec du lancement du service de test')
    await wait(20)
  }
  throw Error('Aucun salon')
}
async function halt(host) {
  if (host.exitCode !== null || host.signalCode) return
  const exit = once(host, 'exit')
  host.kill('SIGKILL')
  await exit
}
try {
  mkdirSync(volume)
  const seller = randomBytes(32).toString('hex'),
    buyer = randomBytes(32).toString('hex')
  const db = accountsAt(join(temp, 'port'))
  for (const [key, items] of [
    [seller, { ammo: 25 }],
    [buyer, { food: 2 }],
  ]) {
    db.open(key).settle(
      'M1',
      { outcome: 'extracted' },
      { loot: 100, infectedKills: 0, locker: true, raid: { bag: { items } } },
    )
  }
  execFileSync(process.execPath, ['scripts/serve.mjs', '--init-ledger'], options('port'))
  let port = await launch('port')
  const fort = await launch('fort')
  const list = { op: 'list' }
  const pair = await port.post(seller, { op: 'pair' })
  const linked = await fort.post(buyer, { op: 'redeem', code: pair.code })
  assert.equal(linked.shared, true)
  const result = await port.post(seller, { op: 'sell', item: 'ammo', n: 10, price: 64 })
  const id = result.offers[0].id
  assert.equal((await fort.post(linked.token, list)).offers[0].mine, true)
  await halt(port.host)
  const body = { op: 'buy', id, order: 'f'.repeat(32) }
  const sale = await fort.post(buyer, body)
  assert.equal(sale.stats.items.ammo, 10)
  port = await launch('port')
  const replay = await port.post(buyer, body)
  assert.equal(replay.duplicate, true)
  assert.equal(replay.stats.purchases, 1)
  assert.equal(replay.stats.credits, 86)
  assert.equal((await port.post(seller, list)).stats.credits, 214)
  assert.equal((await fort.post(linked.token, list)).stats.items.ammo, 15)
  assert.equal(
    readFileSync(join(temp, 'port', replicaName), 'utf8'),
    readFileSync(join(temp, 'fort', replicaName), 'utf8'),
  )
  console.log('OK · deux hôtes, perte du vendeur, achat, redémarrage, reçus et soldes identiques')
  renameSync(volume, offline)
  await fort.post(seller, { op: 'sell', item: 'ammo', n: 1, price: 4 }, 503)
  renameSync(offline, volume)
  assert.equal((await port.post(seller, list)).offers.length, 0)
  await port.post(seller, { op: 'revoke' })
  await fort.post(linked.token, list, 409)
  console.log('OK · volume absent, aucune vente fantôme, retour et révocation sur le second hôte')
} finally {
  for (const proc of processes) await halt(proc)
  rmSync(temp, { recursive: true, force: true })
}
