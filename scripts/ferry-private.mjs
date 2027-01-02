// Essai d'un salon privé de qualification administré par l’opérateur.
// Les clés ne passent ni sur la ligne de commande ni dans les rapports.
import { randomBytes } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { checkFerryPair, recoverFerry } from './ferry-recovery.mjs'
import { watchFerry } from './ferry-watch.mjs'

const file = process.argv[2]
const opt = process.argv[4]
if ((opt && !opt.startsWith('--releve=')) || process.argv[5])
  throw Error('Indiquez éventuellement --releve=https://origine-du-secours')
const backup = opt?.slice('--releve='.length)
const seconds = Number(process.argv[3] ?? 2700)
if (!file || !Number.isInteger(seconds) || seconds < 15 || seconds > 2700)
  throw Error('Indiquez le fichier d’invitation puis une durée de 15 à 2700 secondes.')
if (process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0') throw Error('La validation TLS est nécessaire.')
let link
try {
  link = new URL((await readFile(file, 'utf8')).trim())
} catch {
  throw Error('Invitation privée illisible.')
}
const match = link.search.match(/^\?salon=([A-F0-9]{6})(16|32|64|100)$/)
if (
  !match ||
  link.protocol !== 'https:' ||
  link.username ||
  link.password ||
  link.pathname !== '/' ||
  !/^#cle=[a-f0-9]{48}$/.test(link.hash)
)
  throw Error('Une invitation HTTPS Massilia de 16, 32, 64 ou 100 places est nécessaire.')
const { origin } = link
const key = link.hash.slice(5)
const service = async (path, auth) => {
  const res = await fetch(origin + path, {
    redirect: 'error',
    signal: AbortSignal.timeout(6000),
    headers: auth ? { authorization: 'Bearer ' + key, origin } : { origin },
  })
  if (!res.ok || !res.headers.get('content-type')?.includes('application/json'))
    throw Error('Accès au service refusé.')
  return res.json()
}
const status = await service('/sante')
if (
  !['0.13', '0.14', '0.15', '0.16', '0.17', '0.18', '0.19', '0.20', '0.21', '0.22', '0.23', '0.24'].includes(status.version) ||
  !status.ready ||
  (status.role && status.role !== 'primary')
)
  throw Error('Le service de qualification doit être principal et en version 0.13, 0.14, 0.15, 0.16, 0.17, 0.18, 0.19, 0.20, 0.21, 0.22, 0.23 ou 0.24.')
const room = await service('/poste', true)
if (room.resume !== false || room.base?.version !== 1)
  throw Error('Un salon vierge sans reprise en attente est nécessaire.')
if (opt) await checkFerryPair(origin, backup, status)
// Conserver la même identité aux reconnexions et durant la relève.
// La clé du profil reste dans la mémoire de la sonde.
const n = Number(match[2])
const profiles = opt ? Array.from({ length: n }, () => ({ key: randomBytes(32).toString('hex') })) : undefined
const completed = await watchFerry({
  profiles,
  pid: link.hostname === '127.0.0.1' ? Number(process.env.MASSILIA_TEST_PID) || undefined : undefined,
  finishRound: !!opt,
  n,
  origin,
  key,
  code: match[1],
  seconds,
  protocol: status.version === '0.13' ? 1 : 2,
})
if (opt)
  await recoverFerry({
    n,
    origin,
    backup,
    code: match[1],
    key,
    profiles,
    completed,
    churn: ['0.16', '0.17', '0.18', '0.19', '0.20', '0.21', '0.22', '0.23', '0.24'].includes(status.version),
  })
