// Essai HTTPS + WSS sur la boucle locale avec certificat de test isolé.
import { spawn, execFileSync } from 'node:child_process'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, rmSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { get } from 'node:https'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { WebSocket } from 'ws'

const root = mkdtempSync(join(tmpdir(), 'massilia-tls-'))
const cert = join(root, 'local.crt'),
  keyFile = join(root, 'local.key')
const processes = [],
  clients = []
const cwd = resolve(process.env.COOP_PACKAGE || process.cwd())
async function limit(promise, ms) {
  let timer
  try {
    return await Promise.race([
      promise,
      new Promise((_, no) => (timer = setTimeout(() => no(Error('Délai dépassé')), ms))),
    ])
  } finally {
    clearTimeout(timer)
  }
}
async function host(n) {
  const probe = createServer().listen(0, '127.0.0.1')
  await once(probe, 'listening')
  const { port } = probe.address()
  await new Promise((resolve) => probe.close(resolve))
  const origin = 'https://127.0.0.1:' + port,
    relay = join(root, 'relay-' + n)
  const name = join(root, 'profil-' + n)
  const proc = spawn(
    process.execPath,
    ['scripts/serve.mjs', n === 1 ? '--listen' : '--resume', '--no-browser', '2'],
    {
      cwd,
      env: {
        ...process.env,
        MASSILIA_ORIGIN: origin,
        MASSILIA_KEY: keyFile,
        MASSILIA_CERT: cert,
        MASSILIA_LEDGER: '',
        MASSILIA_DATA: name,
        MASSILIA_RELAY: relay,
        HOST: '127.0.0.1',
        PORT: String(port),
      },
      stdio: ['pipe', 'pipe', 'inherit'],
    },
  )
  processes.push(proc)
  const invitation = await limit(
    new Promise((done, fail) => {
      let text = ''
      proc.stdout.on('data', (d) => {
        text += d
        const m = text.match(/salon=([A-F0-9]{6})2#cle=([a-f0-9]{48})/)
        if (m) done({ code: m[1], key: m[2] })
      })
      proc.once('exit', () => fail(Error('Arrêt prématuré')))
    }),
    6500,
  )
  const ca = readFileSync(cert)
  function status(key) {
    return new Promise((ok, fail) =>
      get(origin + '/poste', { ca, headers: { Authorization: 'Bearer ' + key } }, (res) => {
        res.resume()
        ok(res.statusCode)
      }).on('error', fail),
    )
  }
  assert.equal(await status(''), 403)
  assert.equal(await status(invitation.key), 200)
  async function connect(slot, valid = true) {
    const peer = new WebSocket('wss://127.0.0.1:' + port + '/escouade', { origin, ca })
    clients.push(peer)
    const profile = slot.toString().repeat(64)
    peer.on('message', (d) => {
      const m = JSON.parse(d)
      if (m.type === 'frame') peer.game = m.state
    })
    await once(peer, 'open')
    const closed = valid ? null : once(peer, 'close')
    peer.send(
      JSON.stringify({
        type: 'join',
        size: 2,
        code: invitation.code,
        // A reconnect requests a different weapon. Only the server-side
        // checkpoint may decide which weapon and attachments resume.
        weapon: n === 2 ? 'smg' : slot === 1 ? 'narval' : 'rifle',
        mods: n === 1 ? { narval: '562304634', rifle: '11201', smg: '999999999' } : {},
        profile,
        key: valid ? invitation.key : undefined,
        vote: n === 1 ? 'mill' : 'gate',
      }),
    )
    if (!valid) assert.equal((await limit(closed, 3000))[0], 1008)
    return peer
  }
  await connect(3, false)
  const a = await connect(1),
    b = await connect(2)
  await until(() => a.game && b.game)
  async function end() {
    const exit = once(proc, 'exit')
    proc.stdin.write('s\n')
    assert.equal((await limit(exit, 5000))[0], 0)
  }
  return { a, b, relay, end }
}
async function until(fn) {
  for (let i = 0; i < 350; i++) {
    if (fn()) return
    await wait(40)
  }
  throw Error('Aucune mise à jour attendue')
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
  const one = await host(1)
  assert.equal(one.a.game.post.base.mill, 1)
  assert.equal(one.a.game.weapon, 'narval')
  assert.deepEqual(one.a.game.player.mods, { narval: '562304634' })
  assert.deepEqual(one.a.game.mates[0].mods, { rifle: '11201' })
  console.log('OK · invitation obligatoire, HTTPS et deux connexions WSS vérifiées')
  await until(() => {
    one.a.send(JSON.stringify({ type: 'input', forward: 1, sprint: true, jump: true }))
    return one.a.game.phase === 'ground'
  })
  await one.end()
  const raw = readFileSync(one.relay, 'utf8')
  assert.ok(!raw.includes('1'.repeat(64)))
  const old = JSON.parse(raw).game
  assert.equal(old.phase, 'ground')
  copyFileSync(one.relay, join(root, 'relay-2'))
  const two = await host(2)
  assert.equal(two.a.game.phase, 'ground')
  assert.equal(two.b.game.player.slot, 1)
  assert.equal(two.a.game.post.base.mill, 1)
  assert.equal(two.b.game.post.base.gate, 0)
  assert.equal(two.a.game.time >= old.time, true)
  // Les trames réseau filtrent les caisses au-delà de la portée de chaque joueur.
  // Le fichier de reprise, lui, doit conserver le secteur complet.
  for (const { game } of [two.a, two.b]) {
    const visible = old.crates.filter((c) => Math.hypot(c.x - game.player.x, c.z - game.player.z) <= 112)
    assert.deepEqual(
      game.crates.map((c) => c.id),
      visible.map((c) => c.id),
    )
  }
  assert.equal(two.a.game.vehicles.length, old.vehicles.length)
  assert.equal(two.a.game.player.reserve, old.squad[0].reserve)
  assert.equal(two.a.game.player.ammo, old.squad[0].ammo)
  assert.equal(two.a.game.weapon, 'narval')
  assert.equal(two.b.game.weapon, 'rifle')
  assert.deepEqual(two.a.game.player.mods, { narval: '562304634' })
  assert.deepEqual(two.b.game.player.mods, { rifle: '11201' })
  assert.deepEqual(two.b.game.mates[0].mods, two.a.game.player.mods)
  console.log('OK · arme, chargeur et accessoires à cinq ou neuf chiffres conservés à la reprise')
  console.log('OK · nouvelle adresse, reprise au sol, inventaires, véhicules et poste conservés')
  await two.end()
  const restored = JSON.parse(readFileSync(two.relay, 'utf8')).game
  assert.deepEqual(restored.crates, old.crates)
  console.log('OK · caisses proches diffusées, stock complet présent sur le second serveur')
} finally {
  for (const c of clients) c.terminate()
  for (const p of processes)
    if (p.exitCode === null && !p.signalCode) {
      p.kill()
      await once(p, 'exit')
    }
  rmSync(root, { recursive: true, force: true })
}
