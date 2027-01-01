// Laboratoire WSS sur la boucle locale uniquement. Les ports et les
// invitations sont éphémères, le registre n'est partagé que par ces 2 hôtes.
import { once } from 'node:events'
import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, existsSync, mkdirSync, rmSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { createServer } from 'node:net'
import { setTimeout as wait } from 'node:timers/promises'
import { initLedger, replicaName } from './ledger-pages.mjs'
import { serviceAccounts } from './shared-accounts.mjs'
import { hostFiles } from './relay.mjs'

const dispatch = process.argv[2] === 'secours'
const n = dispatch ? '2' : (process.argv[2] ?? '16')
if (!dispatch && !['16', '32', '64', '100'].includes(n)) throw Error('Choisir 16, 32, 64 ou 100.')
const wall = process.argv.find((s) => s.startsWith('--wall='))
const seconds = Number(wall?.slice(7) ?? 15)
if (
  !Number.isInteger(seconds) ||
  seconds < 15 ||
  seconds > 2700 ||
  process.argv.slice(3).some((s) => s !== '--transfert' && s !== wall)
)
  throw Error('Options possibles : --transfert, --wall=15 à --wall=2700')
const root = mkdtempSync(join(tmpdir(), 'releve-vedette-'))
const dir = (i) => join(root, 'poste-' + i)
const shared = join(root, 'registre')
const cert = join(root, 'test.crt')
const key = join(root, 'test.key')
const cwd = resolve(process.env.COOP_PACKAGE || process.cwd())
const children = []
const both = [0, 1]
const local = '127.0.0.1'
async function ports() {
  const probes = both.map(() => createServer().listen(0, local))
  try {
    await Promise.all(probes.map((p) => once(p, 'listening')))
    return probes.map((p) => p.address().port)
  } finally {
    for (const p of probes) p.close()
  }
}
async function ready(host, check) {
  for (let i = 0; i < 500; i++) {
    if (host.exitCode !== null || host.signalCode) throw Error('Hôte indisponible')
    if (check()) return
    await wait(35)
  }
  throw Error('Jumelage non confirmé')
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
      key,
      '-out',
      cert,
      '-subj',
      '/CN=127.0.0.1',
      '-addext',
      'subjectAltName=IP:127.0.0.1',
    ],
    { stdio: 'ignore' },
  )
  const list = await ports()
  const bases = list.map((port) => 'https://' + local + ':' + port)
  mkdirSync(shared)
  for (const i of both) mkdirSync(dir(i))
  initLedger(dir(0), shared)
  if (dispatch) (await import('./dispatch-checkpoint.mjs')).prepareDispatch(dir(0))
  const env = { ...process.env, NODE_EXTRA_CA_CERTS: cert }
  const invitation = join(dir(0), 'invitation.txt')
  for (const i of both) {
    const host = spawn(
      process.execPath,
      ['scripts/serve.mjs', '--service', '--no-browser', ...(i ? ['--standby'] : []), n],
      {
        cwd,
        env: {
          ...env,
          HOST: local,
          PORT: String(list[i]),
          MASSILIA_DATA: dir(i),
          MASSILIA_RELAY: join(dir(i), 'Relais.massilia'),
          MASSILIA_LEDGER: shared,
          MASSILIA_CERT: cert,
          MASSILIA_KEY: key,
          MASSILIA_ORIGIN: bases[i],
          MASSILIA_PEER: bases[1 - i],
        },
        stdio: ['pipe', 'pipe', 'inherit'],
      },
    )
    children.push(host)
    host.log = ''
    host.stdout.on('data', (data) => (host.log += data))
    if (!i) {
      const file = join(dir(0), 'releve.txt')
      await ready(host, () => existsSync(file))
      copyFileSync(file, join(dir(1), 'releve.txt'))
    }
  }
  const [primary, standby] = children
  await ready(primary, () => primary.log.includes('Relève connectée'))
  const probe = spawn(
    process.execPath,
    dispatch
      ? ['scripts/dispatch-probe.mjs', invitation, bases[1]]
      : ['scripts/ferry-private.mjs', invitation, String(seconds), '--releve=' + bases[1]],
    { env: { ...env, MASSILIA_TEST_PID: String(primary.pid) }, stdio: ['ignore', 'pipe', 'inherit'] },
  )
  children.push(probe)
  const ended = once(probe, 'exit')
  let cut = false,
    output = ''
  probe.stdout.on('data', (chunk) => {
    output += chunk
    if (!cut && output.includes('RELÈVE PRÊTE')) {
      cut = true
      if (process.argv.includes('--transfert')) {
        if (process.platform === 'win32') primary.stdin.write('B\n')
        else primary.kill('SIGQUIT')
      } else primary.kill('SIGKILL')
    }
  })
  const [status] = await ended
  // Les invitations ne figurent jamais dans les sorties. Conserver les
  // relevés de débit, de p95 et les bilans de toutes les manches.
  const metrics = output
    .split('\n')
    .filter((line) => line.startsWith('{"final":'))
    .map((line) => JSON.parse(line))
  for (const sample of metrics) console.log(JSON.stringify(sample))
  if (status !== 0 || !cut) throw Error('Banc de relève incomplet')
  const lastSample = metrics.at(-1)
  if (
    !dispatch &&
    (!lastSample?.final || lastSample?.terminees !== lastSample?.manches || lastSample?.secondes < seconds)
  )
    throw Error('Mesure de charge incomplète')
  const result = JSON.parse(output.trim().split('\n').at(-1))
  if (result.recus !== Number(n) || result.relus !== Number(n)) throw Error('Reçus incomplets')
  const end = once(standby, 'exit')
  standby.stdin.write('S\n')
  await end
  // Les deux disques doivent relire exactement la même série de règlements.
  const last = hostFiles(dir(1)).base().last
  if (!last || last === hostFiles(dir(0)).base().last) throw Error('Manche de relève non réglée')
  const count = dispatch ? 1 : lastSample.terminees + 1
  if (result.games !== count) throw Error('Décompte de parties incomplet')
  let series
  const replicas = both.map((i) => {
    const db = serviceAccounts(dir(i), shared)
    db.recover()
    const replica = JSON.parse(readFileSync(join(dir(i), replicaName), 'utf8'))
    const profiles = Object.entries(replica.docs).filter(([k]) => /^[a-f0-9]{64}\.json$/.test(k))
    if (profiles.length !== Number(n)) throw Error('Nombre de comptes incorrect')
    for (const [name, text] of profiles) {
      const p = JSON.parse(text)
      series ??= JSON.stringify(p.receipts)
      if (
        p.games !== count ||
        p.receipts.length !== count ||
        new Set(p.receipts).size !== count ||
        p.receipts.at(-1) !== last ||
        JSON.stringify(p.receipts) !== series
      )
        throw Error('Règlement absent ou en double')
      // Simuler le règlement tardif de l'ancien principal après la reprise.
      const owner = db.resume(name.slice(0, 64))
      const before = JSON.stringify(owner.summary())
      for (const id of [p.receipts[0], last]) {
        const replay = owner.settle(id, { outcome: 'extracted' }, { loot: 500 })
        if (JSON.stringify(replay) !== before) throw Error('Bilan crédité une deuxième fois')
      }
    }
    return replica.revision
  })
  if (replicas[0] !== replicas[1]) throw Error('Registres divergents')
  result.profils = Number(n)
  console.log(JSON.stringify(result))
} finally {
  for (const child of children) {
    if (child.exitCode !== null || child.signalCode) continue
    const end = once(child, 'exit')
    child.kill('SIGKILL')
    await end
  }
  rmSync(root, { recursive: true, force: true })
}
