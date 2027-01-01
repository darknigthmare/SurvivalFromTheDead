import { once } from 'node:events'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:https'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { WebSocket, WebSocketServer } from 'ws'
import assert from 'node:assert/strict'

// Banc isolé. Un aller-retour par client et par seconde simulée, suivi
// d’un lot d’entrées à 10 Hz. Le prochain pas attend le dernier poste.
export async function connectSeats(n) {
  const dir = mkdtempSync(join(tmpdir(), 'massilia-endurance-'))
  let server, ca
  try {
    const keyFile = join(dir, 'key')
    const certFile = join(dir, 'cert')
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
        certFile,
        '-subj',
        '/CN=127.0.0.1',
        '-addext',
        'subjectAltName=IP:127.0.0.1',
      ],
      { stdio: 'ignore' },
    )
    ca = readFileSync(certFile)
    server = createServer({ key: readFileSync(keyFile), cert: ca })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
  const slots = []
  const ws = new WebSocketServer({ server, perMessageDeflate: false, maxPayload: 2048 })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = 'wss://127.0.0.1:' + server.address().port
  let seq = 0,
    received = 0,
    incoming = 0
  for (let i = 0; i < n; ++i) {
    const paired = once(ws, 'connection')
    const client = new WebSocket(url, { ca, perMessageDeflate: false })
    const [peer] = await paired
    await once(client, 'open')
    slots.push({ client, peer })
  }
  function transfer(raw, i, decode) {
    const { client, peer } = slots[i]
    const id = ++seq
    return new Promise((ok, fail) => {
      const timer = setTimeout(() => fail(Error('Aucun accusé du poste ' + (i + 1))), 30000)
      client.once('message', (data) => {
        const commands = decode(data)
        client.send(JSON.stringify({ id, commands }))
      })
      peer.once('message', (data) => {
        clearTimeout(timer)
        incoming += data.length
        const msg = JSON.parse(data)
        assert.equal(msg.id, id)
        assert.equal(msg.commands.length, 10)
        received++
        assert.ok(received <= seq)
        ok(msg.commands)
      })
      peer.send(raw)
    })
  }
  return {
    transfer,
    info: () => ({ ack: received, unconfirmed: seq - received, commandBytes: incoming }),
    close() {
      for (const { client, peer } of slots) {
        client.terminate()
        peer.terminate()
      }
      ws.close()
      server.close()
    },
  }
}
