// Trois conteneurs, deux hôtes WSS, un seul volume partagé. Le réseau
// Docker est interne et chaque origine porte un nom réservé en .invalid.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { randomBytes, randomUUID } from 'node:crypto'
import {
  mkdirSync,
  mkdtempSync,
  writeFileSync,
  readFileSync,
  copyFileSync,
  existsSync,
  rmSync,
} from 'node:fs'
import { setTimeout as wait } from 'node:timers/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createTeam, teamStep } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { hostFiles } from './relay.mjs'
import { accountsAt } from './accounts.mjs'
import { serviceAccounts } from './shared-accounts.mjs'

const run = 'massilia-' + randomUUID().slice(0, 8)
const existing = process.env.MASSILIA_TEST_IMAGE
const image = existing || run
const dir = mkdtempSync(join(tmpdir(), 'paire-wss-'))
const shared = join(dir, 'registre')
const names = ['port', 'fort']
const local = (i) => join(dir, names[i])
const tls = (i) => join(dir, 'tls-' + i)
const docker = (args, env = process.env) =>
  execFileSync('docker', args, {
    env,
    timeout: 120000,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim()
const compose = (i, ...cmd) =>
  docker(
    [
      'compose',
      '-p',
      run + names[i],
      '-f',
      'deploy/compose.peer.yaml',
      '-f',
      'deploy/compose.peer.lab.yaml',
      ...cmd,
    ],
    {
      ...process.env,
      JOUEURS: '2',
      MASSILIA_ALIAS: names[i] + '.invalid',
      MASSILIA_MODE: i ? '--standby' : '--service',
      MASSILIA_HOST: names[i] + '.invalid:3000',
      MASSILIA_PARTNER: names[1 - i] + '.invalid:3000',
      MASSILIA_LOCAL: local(i),
      MASSILIA_SHARED: shared,
      MASSILIA_TLS: tls(i),
      MASSILIA_IMAGE: image,
      MASSILIA_NETWORK: run,
    },
  )
function certs() {
  const ssl = (...args) => execFileSync('openssl', args, { cwd: dir, stdio: 'ignore' })
  ssl(
    'req',
    '-x509',
    '-newkey',
    'rsa:2048',
    '-nodes',
    '-days',
    '1',
    '-subj',
    '/CN=Massilia Lab',
    '-addext',
    'basicConstraints=critical,CA:TRUE',
    '-keyout',
    'ca.key',
    '-out',
    'ca.pem',
  )
  for (const [i, name] of names.entries()) {
    mkdirSync(tls(i))
    const domain = name + '.invalid'
    const file = join(tls(i), 'fullchain.pem')
    writeFileSync(
      join(dir, 'ext'),
      'subjectAltName=DNS:' + domain + '\nbasicConstraints=critical,CA:FALSE\nextendedKeyUsage=serverAuth\n',
    )
    ssl(
      'req',
      '-newkey',
      'rsa:2048',
      '-nodes',
      '-subj',
      '/CN=' + domain,
      '-keyout',
      join(tls(i), 'privkey.pem'),
      '-out',
      'host.csr',
    )
    ssl(
      'x509',
      '-req',
      '-in',
      'host.csr',
      '-CA',
      'ca.pem',
      '-CAkey',
      'ca.key',
      '-CAcreateserial',
      '-out',
      file,
      '-days',
      '1',
      '-extfile',
      'ext',
    )
    copyFileSync(join(dir, 'ca.pem'), join(tls(i), 'ca.pem'))
  }
}
const profiles = names.map(() => randomBytes(32).toString('hex'))
const id = randomUUID()
function fixture() {
  mkdirSync(shared)
  for (const i of [0, 1]) mkdirSync(local(i))
  const db = accountsAt(local(0))
  for (const [i, key] of profiles.entries())
    db.open(key).settle(
      'M1',
      { outcome: 'extracted' },
      { loot: 100, infectedKills: 0, locker: true, raid: { bag: { items: i ? { food: 2 } : { ammo: 25 } } } },
    )
  const g = createTeam(['rifle', 'smg'], 16, 'cargo', false, 'nyc')
  provision(g, newBase(), [])
  g.player.z = -6
  teamStep(g, [{ jump: true }])
  for (let i = 0; i < 380; ++i) teamStep(g)
  assert.equal(g.phase, 'earth')
  g.actors = []
  g.horde = 0
  g.earth.recovered = ['A', 'B']
  g.manhattan.called = ['X']
  const exit = g.earth.posts.find((v) => v.code === 'X')
  for (const p of g.squad) Object.assign(p, { x: exit.x + p.slot, z: exit.z, locker: true, loot: 200 })
  assert.ok(hostFiles(local(0)).checkpoint({ id, g }))
  return g
}
async function boot(i) {
  compose(i, 'up', '-d', '--no-build', '--pull', 'never')
  const container = compose(i, 'ps', '-q', 'massilia')
  if (!container) throw Error('Échec au démarrage de ' + names[i])
  assert.equal(docker(['inspect', '--format', '{{len .HostConfig.PortBindings}}', container]), '0')
  const invite = join(local(i), 'invitation.txt')
  for (let j = 0; j < 350 && !existsSync(invite); j++) await wait(50)
  if (!existsSync(invite)) throw Error('Invitation manquante sur ' + names[i])
  return readFileSync(invite, 'utf8').trim()
}
const quiet = (fn) => {
  try {
    fn()
  } catch {}
}
let started = false,
  probe
try {
  certs()
  const g = fixture()
  if (!existing)
    docker([
      'build',
      '--network',
      'none',
      '-f',
      'deploy/Dockerfile',
      '-t',
      image,
      process.env.COOP_PACKAGE || 'dist-coop',
    ])
  docker(['network', 'create', '--internal', run])
  started = true
  assert.equal(docker(['network', 'inspect', '--format', '{{.Internal}}', run]), 'true')
  compose(0, 'run', '--rm', '--no-deps', 'massilia', '--init-ledger')
  const first = await boot(0)
  copyFileSync(join(local(0), 'releve.txt'), join(local(1), 'releve.txt'))
  const second = await boot(1)
  const original = compose(0, 'ps', '-q', 'massilia')
  const args = [
    'run',
    '--network',
    run,
    '--name',
    run + 'probe',
    '--rm',
    '--read-only',
    '--cap-drop=ALL',
    '-i',
    '-e',
    'NODE_EXTRA_CA_CERTS=/ca.pem',
    '--mount',
    'type=bind,src=' + join(dir, 'ca.pem') + ',dst=/ca.pem,readonly',
    '--mount',
    'type=bind,src=' +
      resolve('scripts/peer-probe.mjs') +
      ',dst=/opt/massilia/scripts/peer-probe.mjs,readonly',
    '--entrypoint',
    'node',
    image,
    'scripts/peer-probe.mjs',
  ]
  probe = spawn('docker', args, { stdio: ['pipe', 'pipe', 'inherit'] })
  const done = once(probe, 'exit')
  probe.stdin.end(JSON.stringify({ profiles, links: [first, second] }))
  let output = '',
    cut = false
  probe.stdout.on('data', (data) => {
    output += data
    if (!cut && output.includes('COUPURE')) {
      cut = true
      quiet(() => docker(['kill', '--signal', 'SIGKILL', original]))
    }
  })
  const [code] = await done
  assert.equal(code, 0)
  assert.ok(cut && output.includes('OK'))
  console.log(output.trim().split('\n').at(-1))
  compose(1, 'stop', '-t', '4')
  assert.equal(hostFiles(local(1)).base().nyc[0].exit, 'X')
  // Une ancienne copie du match sur le premier disque tente le dépôt tardif.
  // Le compte doit avoir déjà été réglé par le deuxième serveur.
  const db = serviceAccounts(local(0), shared)
  for (const [i, profile] of profiles.entries()) {
    const acc = db.open(profile)
    const before = acc.summary()
    assert.equal(before.games, 2)
    assert.equal(before.credits, i ? 336 : 464)
    assert.deepEqual(acc.settle(id, { outcome: 'extracted' }, g.squad[i]), before)
    assert.deepEqual(acc.summary(), before)
  }
  console.log(
    'OK · double paiement refusé sur le premier disque, journal de faction sur le second · aucun port publié',
  )
} catch (e) {
  if (started)
    for (const i of [0, 1])
      quiet(() => {
        const logs = compose(i, 'logs', '--tail', '12', 'massilia')
        console.error(logs.replace(/#[^\s]+/g, '#privé'))
      })
  throw e
} finally {
  if (started) {
    if (probe?.exitCode === null) quiet(() => docker(['rm', '-f', run + 'probe']))
    for (const i of [0, 1]) quiet(() => compose(i, 'down', '--timeout', '3', '--volumes'))
    quiet(() => docker(['network', 'rm', run]))
  }
  if (!existing) quiet(() => docker(['image', 'rm', image]))
  rmSync(dir, { recursive: true, force: true })
}
