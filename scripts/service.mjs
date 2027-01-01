import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { TradeError } from './market.mjs'
export function credentials(dir, permanent) {
  const file = join(dir, 'service.json')
  if (permanent && existsSync(file)) {
    const pair = JSON.parse(readFileSync(file, 'utf8'))
    if (!/^[A-F0-9]{6}$/.test(pair.code) || !/^[a-f0-9]{48}$/.test(pair.key))
      throw Error('Invitation invalide')
    return pair
  }
  const pair = { code: randomBytes(3).toString('hex').toUpperCase(), key: randomBytes(24).toString('hex') }
  if (permanent) writeFileSync(file, JSON.stringify(pair), { flag: 'wx', mode: 0o600, flush: true })
  return pair
}
export function commerce(accounts, host) {
  const clients = new Map()
  return async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      })
      res.end(JSON.stringify(body))
    }
    if (
      req.method !== 'POST' ||
      req.headers.authorization !== 'Bearer ' + host.key ||
      (host.backup && !host.peerOrigin)
    )
      return send(403, {})
    const origin = req.headers.origin
    if (origin && origin !== (host.origin || 'http://' + req.headers.host)) return send(403, {})
    const addr = req.socket.remoteAddress,
      now = Date.now()
    for (const [host, c] of clients) if (c.until <= now) clients.delete(host)
    const counter = clients.get(addr) ?? { n: 0, until: now + 10000 }
    clients.set(addr, counter)
    if (++counter.n > 80) return send(429, { error: 'Attendez dix secondes.' })
    if (!req.headers['content-type']?.startsWith('application/json')) return send(415, {})
    let data = ''
    try {
      for await (const chunk of req) {
        data += chunk
        if (data.length > 1024) return send(413, {})
      }
      data = JSON.parse(data)
    } catch {
      return send(400, {})
    }
    try {
      const pending = host.backup && !host.promoted
      if (pending && !['list', 'redeem'].includes(data?.op))
        return send(403, {
          error: 'Hôte de secours en attente. Seules la consultation et l’association sont ouvertes.',
        })
      return send(200, accounts.trade(req.headers['x-massilia-profile'], data))
    } catch (e) {
      return e instanceof TradeError
        ? send(409, { error: e.message })
        : send(503, { error: 'Écriture du registre impossible.' })
    }
  }
}
