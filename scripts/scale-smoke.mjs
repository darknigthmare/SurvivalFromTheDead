// Essai de connexions, sans rendu. Chaque groupe de quatre a son propre monde.
import { createServer } from 'node:http'
import { WebSocket } from 'ws'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import assert from 'node:assert/strict'
import { attachSquads } from './squad-server.mjs'
for (const count of [8, 32, 64, 100]) {
  const server = createServer()
  const squads = attachSquads(server)
  const clients = []
  try {
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    const host = '127.0.0.1:' + server.address().port
    const begin = performance.now()
    for (let i = 0; i < count; i++) {
      const c = new WebSocket('ws://' + host + '/escouade', { origin: 'http://' + host })
      c.frames = 0
      c.on('open', () =>
        c.send(JSON.stringify({ type: 'join', size: 4, code: 'TEST' + Math.floor(i / 4), weapon: 'rifle' })),
      )
      c.on('message', (data) => {
        const m = JSON.parse(data)
        if (m.type === 'frame') {
          assert.equal(m.state.mates.length, 3)
          ++c.frames
        }
      })
      clients.push(c)
    }
    while (clients.some((c) => c.frames < 20) && performance.now() - begin < 16000) await wait(100)
    const received = clients.map((c) => c.frames)
    assert.ok(Math.min(...received) >= 20)
    assert.equal(squads.rooms.size, count / 4)
    console.log(
      count +
        ' connexions · ' +
        squads.rooms.size +
        ' salons · 20 trames par client en ' +
        Math.round(performance.now() - begin) +
        ' ms',
    )
  } finally {
    for (const c of clients) c.terminate()
    squads.close()
    server.close()
  }
}
