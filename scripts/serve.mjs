import { existsSync, renameSync, writeFileSync, unlinkSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import { commerce, credentials } from './service.mjs'
import { hostFiles } from './relay.mjs'
import { createServer as httpsServer } from 'node:https'
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { serviceAccounts } from './shared-accounts.mjs'
import { initLedger } from './ledger-pages.mjs'
import { networkInterfaces } from 'node:os'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { attachSquads } from './squad-server.mjs'
import { primary, secondary } from './standby.mjs'
import { createInterface } from 'node:readline/promises'
const backup = process.argv.includes('--standby')
const peerOrigin = process.env.MASSILIA_PEER
let link
if (backup && !peerOrigin) {
  const reader = createInterface({ input: process.stdin, output: process.stdout })
  link = (await reader.question('Collez le lien de relève privé puis Entrée. ')).trim()
  reader.close()
}
const resume = process.argv.includes('--resume')
const permanent = process.argv.includes('--service')
const listen = permanent || backup || resume || process.argv.includes('--listen')
const dir = resolve(process.env.MASSILIA_DATA || '.massilia')
const ledger = process.env.MASSILIA_LEDGER
if (process.argv.includes('--init-ledger')) {
  if (!ledger) throw Error('Indiquez le volume partagé dans MASSILIA_LEDGER.')
  initLedger(dir, ledger)
  console.log('Registre partagé initialisé. Aucun service lancé.')
  process.exit(0)
}
const pairFile = resolve(dir, 'releve.txt')
function privateFile(name, value) {
  const temp = resolve(dir, randomUUID() + '.tmp')
  writeFileSync(temp, value + '\n', { flag: 'wx', mode: 0o600, flush: true })
  renameSync(temp, resolve(dir, name))
}
if (peerOrigin) {
  if (
    !permanent ||
    !ledger ||
    !process.env.MASSILIA_ORIGIN ||
    peerOrigin === process.env.MASSILIA_ORIGIN ||
    !peerOrigin.startsWith('https://') ||
    peerOrigin !== new URL(peerOrigin).origin
  )
    throw Error('Définir deux origines HTTPS distinctes et un registre partagé avec --service.')
  if (backup) {
    link = (await readFile(pairFile, 'utf8')).trim()
    if (!link.startsWith(peerOrigin.replace(/^https:/, 'wss:') + '/veille#'))
      throw Error('Le lien ne correspond pas au serveur attendu.')
    unlinkSync(pairFile)
  }
}
const relayPath = resolve(
  process.env.MASSILIA_RELAY || (permanent ? resolve(dir, 'Relais.massilia') : 'Relais.massilia'),
)
const files = listen ? hostFiles(dir, relayPath) : null
let saved
if (backup && permanent && existsSync(relayPath))
  throw Error('Relais local en attente. Conservez ce dossier pour la reprise.')
if (resume || (permanent && existsSync(relayPath))) {
  try {
    saved = files.resume()
    if (saved.g.squad.filter((p) => !p.left).length < 2) throw Error('Il faut deux joueurs pour reprendre.')
  } catch (e) {
    console.error('Reprise impossible. Vérifiez le fichier Relais.massilia.', e.code ?? e.message)
    process.exit(1)
  }
}
const size =
  (permanent ? saved?.g.squad.length : saved?.g.squad.filter((p) => !p.left).length) ??
  Number(['2', '3', '4', '6', '8', '16', '32', '64', '100'].find((n) => process.argv.includes(n)) || 2)
const { key, code } = credentials(dir, permanent)
const invitation = listen ? '?salon=' + code + size + '#cle=' + key : ''
const origin = process.env.MASSILIA_ORIGIN
const tls = !!(process.env.MASSILIA_CERT || process.env.MASSILIA_KEY)
if (
  (tls || origin) &&
  (!listen || !origin || new URL(origin).origin !== origin || !origin.startsWith('https://'))
)
  throw Error('Définir MASSILIA_ORIGIN au format https://domaine sans barre finale, puis utiliser --listen.')
const config = listen ? { origin, peerOrigin, code, key, size, files, saved, backup, permanent } : null
const root = new URL('../dist-web/', import.meta.url)
const types = {
  js: 'text/javascript',
  css: 'text/css',
  woff2: 'font/woff2',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  glb: 'model/gltf-binary',
  html: 'text/html; charset=utf-8',
}
const index = await readFile(new URL('index.html', root))
const serve = async (req, res) => {
  const path = req.url.split('?')[0]
  if (path === '/sante' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    return res.end(
      JSON.stringify({
        version: '0.20',
        ready: true,
        ...(peerOrigin
          ? {
              role: backup ? (config.promoted ? 'active' : 'standby') : 'primary',
              paired: !!config.paired,
              ledger: !ledgerPaused,
            }
          : {}),
      }),
    )
  }
  if (path === '/marche' && listen) return market(req, res)
  if (path === '/poste' && listen && req.method === 'GET') {
    if (req.headers.authorization !== 'Bearer ' + key) return res.writeHead(403).end()
    try {
      const data = {
        base: config.saved?.g.post.base ?? files.base(),
        resume: !!config.saved,
        assault: config.saved?.g.assault,
        restored: files.restored,
        items: accounts.open(req.headers['x-massilia-profile'])?.summary().items,
      }
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      return res.end(JSON.stringify(data))
    } catch {
      return res.writeHead(503).end()
    }
  }
  const entry = path === '/' || path === '/index.html'
  const type = entry ? 'html' : path.split('.').pop()
  if (
    !['GET', 'HEAD'].includes(req.method) ||
    (!entry && (!/^\/assets\/[\w.-]+$/.test(path) || !Object.hasOwn(types, type)))
  )
    return res.writeHead(404).end()
  try {
    const body = entry ? index : await readFile(new URL(path.slice(1), root))
    res.writeHead(200, {
      'Content-Type': types[type],
      'Cache-Control': entry ? 'no-cache' : 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
    })
    res.end(body)
  } catch {
    res.writeHead(404).end()
  }
}
const accounts = serviceAccounts(dir, ledger)
if (config && accounts.register) config.register = accounts.register
const market = listen ? commerce(accounts, config) : null
const server = tls
  ? httpsServer(
      {
        key: await readFile(process.env.MASSILIA_KEY),
        cert: await readFile(process.env.MASSILIA_CERT),
        minVersion: 'TLSv1.2',
      },
      serve,
    )
  : createServer(serve)
let ledgerPaused = false
if (accounts.register) {
  const replication = setInterval(() => {
    try {
      accounts.recover()
      if (ledgerPaused) console.log('Registre partagé à jour.')
      ledgerPaused = false
    } catch {
      if (!ledgerPaused) console.error('Registre partagé inaccessible. Marché suspendu, bilans en attente.')
      ledgerPaused = true
    }
  }, 1500)
  replication.unref()
  server.once('close', () => clearInterval(replication))
  console.log('Casiers et marché partagés · Réplique locale à jour.')
}
const squads = attachSquads(server, accounts, config)
const spare = listen && !backup ? primary(server, squads, config) : null
const links = []
function issue() {
  const secret = spare?.issue()
  if (!secret) return console.log('Un secours est déjà connecté.')
  if (peerOrigin) {
    privateFile('releve.txt', origin.replace(/^https:/, 'wss:') + '/veille#' + secret)
    return console.log('Lien privé dans releve.txt · 2 min')
  }
  console.log('À confier seulement à l’hôte de secours · 2 min · choisir son réseau')
  for (const base of links) console.log(base.replace(/^http/, 'ws') + '/veille#' + secret)
}
if (listen) {
  const stop = () => {
    try {
      if (squads.save())
        console.log(
          'Sauvegarde créée. Pour changer d’hôte, transférez Relais.massilia au nouvel hôte puis lancez Reprendre.',
        )
    } catch {
      console.error('Échec de la sauvegarde. Vérifiez la dernière copie.')
    }
    spare?.retire()
    squads.close()
    setTimeout(() => process.exit(0), 80)
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
  function transfer() {
    if (spare.transfer()) setTimeout(() => process.exit(0), 300)
    else console.log('Attendez la synchronisation du secours et une partie active.')
  }
  // Les déploiements Compose n'exposent pas de terminal interactif.
  // Seul le principal explicitement jumelé accepte cet ordre local.
  if (peerOrigin && spare && process.platform !== 'win32') process.on('SIGQUIT', transfer)
  process.stdin.on('data', (data) => {
    const command = String(data).trim().toLowerCase()
    if (command === 's') stop()
    if (command === 'r' && spare) issue()
    if (command === 'b' && spare) transfer()
  })
}
server.on('error', (err) => {
  if (err.code !== 'EADDRINUSE') throw err
  console.error('Port occupé. Fermez le serveur précédent ou changez PORT.')
  process.exitCode = 1
})
const host = process.env.HOST || (origin && !tls ? '127.0.0.1' : '0.0.0.0')
server.listen(Number(process.env.PORT || 3000), host, () => {
  const { port } = server.address()
  if (peerOrigin) {
    privateFile('invitation.txt', origin + '/' + invitation)
    console.log('Invitation privée dans invitation.txt')
    if (!backup) {
      issue()
      process.on('SIGUSR2', issue)
    }
  }
  if (backup) {
    console.log('Serveur de secours · port', port)
    secondary(link, port, origin, squads, files, accounts.register, config).catch(() => {
      console.error('Lien de relève invalide.')
      process.exit(1)
    })
    link = ''
    return
  }
  links.push(origin || 'http://' + host.replace('0.0.0.0', '127.0.0.1') + ':' + port)
  console.log(
    'Massilia · ' + (tls ? 'HTTPS et WSS' : 'HTTP et WebSocket') + ' · port',
    port,
    origin ? '' : invitation,
  )
  if (listen)
    console.log(
      'R puis Entrée pour associer le secours. S puis Entrée pour sauvegarder et arrêter le serveur. Les liens donnent accès au salon privé.',
    )
  if (origin) {
    if (!peerOrigin) console.log('Invitation privée · ' + origin + '/' + invitation)
    return
  }
  if (host === '0.0.0.0' || host === '127.0.0.1') {
    const url = 'http://127.0.0.1:' + port + '/' + invitation
    console.log('Sur ce poste, ouvrez ' + url)
    if (listen) {
      console.log('Partie à ' + size + ' · Invitez les autres joueurs avec le lien du réseau local.')
      if (!permanent && !process.argv.includes('--no-browser')) {
        const opener =
          process.platform === 'win32' ? 'explorer.exe' : process.platform === 'darwin' ? 'open' : 'xdg-open'
        const browser = spawn(opener, [url], { stdio: 'ignore', detached: true })
        browser.on('error', () => console.log('Ouvrez manuellement le lien de ce poste.'))
        browser.unref()
      }
    }
    if (host === '0.0.0.0')
      for (const nic of Object.values(networkInterfaces()).flat()) {
        if (
          nic &&
          !nic.internal &&
          nic.family === 'IPv4' &&
          /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(nic.address)
        ) {
          links.push('http://' + nic.address + ':' + port)
          console.log('Sur le réseau local, ouvrez http://' + nic.address + ':' + port + '/' + invitation)
        }
      }
    console.log('Fermez le serveur avec Ctrl+C.')
  }
})
