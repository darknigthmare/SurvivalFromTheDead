import { networkInterfaces } from 'node:os'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { attachSquads } from './squad-server.mjs'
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
attachSquads(server)
const host = process.env.HOST || '0.0.0.0'
server.listen(Number(process.env.PORT || 3000), host, () => {
  const { port } = server.address()
  console.log('Massilia · HTTP et WebSocket · port', port)
  if (host === '0.0.0.0') {
    console.log('Sur ce poste, ouvrez http://127.0.0.1:' + port + '/')
    for (const nic of Object.values(networkInterfaces()).flat()) {
      if (
        nic &&
        !nic.internal &&
        nic.family === 'IPv4' &&
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(nic.address)
      )
        console.log('Sur le réseau local, ouvrez http://' + nic.address + ':' + port + '/')
    }
    console.log('Fermez le serveur avec Ctrl+C.')
  }
})
