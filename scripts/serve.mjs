import { randomBytes } from 'node:crypto'
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { accountsAt } from './accounts.mjs'
import { networkInterfaces } from 'node:os'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { attachSquads } from './squad-server.mjs'
const listen = process.argv.includes('--listen')
const size = ['2', '3', '4'].find((n) => process.argv.includes(n)) || '2'
const invitation = listen ? '?salon=' + randomBytes(3).toString('hex').toUpperCase() + size : ''
const root = new URL('../dist-web/', import.meta.url)
const types = {
  js: 'text/javascript',
  css: 'text/css',
  woff2: 'font/woff2',
  webp: 'image/webp',
  glb: 'model/gltf-binary',
  html: 'text/html; charset=utf-8',
}
const index = await readFile(new URL('index.html', root))
const server = createServer(async (req, res) => {
  const path = req.url.split('?')[0]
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
    })
    res.end(body)
  } catch {
    res.writeHead(404).end()
  }
})
const accounts = accountsAt(resolve(process.env.MASSILIA_DATA || '.massilia'))
attachSquads(server, accounts)
server.on('error', (err) => {
  if (err.code !== 'EADDRINUSE') throw err
  console.error('Port occupé. Fermez le serveur précédent ou changez PORT.')
  process.exitCode = 1
})
const host = process.env.HOST || '0.0.0.0'
server.listen(Number(process.env.PORT || 3000), host, () => {
  const { port } = server.address()
  console.log('Massilia · HTTP et WebSocket · port', port, invitation)
  if (host === '0.0.0.0' || host === '127.0.0.1') {
    const url = 'http://127.0.0.1:' + port + '/' + invitation
    console.log('Sur ce poste, ouvrez ' + url)
    if (listen) {
      console.log('Partie à ' + size + ' · Invitez les autres joueurs avec le lien du réseau local.')
      if (!process.argv.includes('--no-browser')) {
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
        )
          console.log('Sur le réseau local, ouvrez http://' + nic.address + ':' + port + '/' + invitation)
      }
    console.log('Fermez le serveur avec Ctrl+C.')
  }
})
