import { WebSocketServer, WebSocket } from 'ws'
import { randomUUID } from 'node:crypto'
import { createTeam, teamStep, readCommand, snapshot } from '../src/team.mjs'
import { weapons } from '../src/simulation.mjs'

const send = (peer, data) => {
  if (peer?.readyState === WebSocket.OPEN && (peer.bufferedAmount < 256 * 1024 || data.state?.outcome))
    peer.send(JSON.stringify(data))
}
export function attachSquads(server, accounts = null) {
  const ws = new WebSocketServer({ noServer: true, maxPayload: 2048, perMessageDeflate: false })
  const rooms = new Set()
  const tickets = new Map()
  function upgrade(req, socket, head) {
    if (req.url !== '/escouade') return
    const origin = req.headers.origin
    let allowed = false
    try {
      allowed = new URL(origin).host === req.headers.host || origin === process.env.COOP_ORIGIN
    } catch {}
    if (!allowed || ws.clients.size >= 64) return socket.destroy()
    ws.handleUpgrade(req, socket, head, (s) => ws.emit('connection', s, req))
  }
  server.on('upgrade', upgrade)
  function lobby(room) {
    for (const seat of room.seats)
      send(seat.peer, { type: 'lobby', count: room.seats.length, size: room.size, code: room.code })
  }
  function release(room, seat) {
    if (!tickets.delete(seat.id)) return
    if (room.g) {
      const p = room.g.squad[seat.slot]
      p.left = true
      p.hp = 0
      p.down = 0
      room.g.events.push({ type: 'message', text: 'J' + (seat.slot + 1) + ' a quitté l’escouade' })
    } else {
      room.seats.splice(room.seats.indexOf(seat), 1)
      lobby(room)
    }
    if (!room.seats.some((s) => tickets.has(s.id))) rooms.delete(room)
  }
  function connect(peer, msg) {
    if (msg.resume) {
      const pair = tickets.get(msg.resume)
      if (!pair || pair.seat.peer || !pair.room.g || pair.seat.until <= Date.now()) return
      pair.seat.peer = peer
      pair.seat.until = 0
      pair.room.g.squad[pair.seat.slot].disconnected = false
      return pair
    }
    const size = msg.size
    const code = msg.code
    if (
      ![2, 3, 4].includes(size) ||
      typeof code !== 'string' ||
      !/^([A-Z0-9]{4,10})?$/.test(code) ||
      typeof msg.weapon !== 'string' ||
      !Object.hasOwn(weapons, msg.weapon)
    )
      return
    const profile = accounts?.open(msg.profile)
    if (profile && [...tickets.values()].some((t) => t.seat.profile?.id === profile.id)) return
    if (profile) {
      try {
        send(peer, { type: 'profile', stats: profile.summary() })
      } catch {
        send(peer, { type: 'profile', error: true })
        return
      }
    }
    let room = [...rooms].find((r) => r.code === code && r.size === size && !r.g)
    if (!room) {
      if (rooms.size >= 24 || (code && [...rooms].some((r) => r.code === code))) return
      room = { seats: [], size, code, id: randomUUID() }
      rooms.add(room)
    }
    const seat = { peer, profile, id: randomUUID(), weapon: msg.weapon, input: {}, received: 0 }
    room.seats.push(seat)
    tickets.set(seat.id, { room, seat })
    lobby(room)
    if (room.seats.length === room.size) {
      room.g = createTeam(room.seats.map((s) => s.weapon))
      room.seats.forEach((s, i) => {
        s.slot = i
        send(s.peer, { type: 'start', ticket: s.id, slot: i })
      })
    }
    return { room, seat }
  }
  ws.on('connection', (peer) => {
    let pair,
      burst = 0,
      stamp = Date.now()
    peer.responded = true
    peer.on('pong', () => {
      peer.responded = true
    })
    const handshake = setTimeout(() => {
      if (!pair) peer.close(1008)
    }, 8000)
    peer.on('error', () => peer.terminate())
    peer.on('message', (data, binary) => {
      if (peer.readyState !== WebSocket.OPEN) return
      if (Date.now() - stamp >= 1000) {
        stamp = Date.now()
        burst = 0
      }
      if (binary || ++burst > 100) return peer.close(1008)
      let msg
      try {
        msg = JSON.parse(data.toString())
      } catch {
        return peer.close(1007)
      }
      if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return peer.close(1008)
      if (!pair) {
        if (msg.type === 'join' && msg.resume && tickets.get(msg.resume)?.seat.peer) return peer.close(1013)
        if (msg.type !== 'join' || !(pair = connect(peer, msg))) return peer.close(1008)
        if (msg.resume) send(peer, { type: 'start', ticket: pair.seat.id, slot: pair.seat.slot })
        clearTimeout(handshake)
      } else if (msg.type === 'leave') {
        // Retirer immédiatement la place, y compris si le client se ferme
        // avant de terminer le dialogue de fermeture WebSocket.
        pair.seat.peer = null
        release(pair.room, pair.seat)
        peer.close()
      } else if (msg.type === 'input' && pair.room.g) {
        const { seat } = pair
        seat.received = Date.now()
        seat.input = readCommand(msg, seat.input)
      }
    })
    peer.on('close', () => {
      clearTimeout(handshake)
      if (!pair || !tickets.has(pair.seat.id)) return
      const { room, seat } = pair
      seat.peer = null
      seat.input = {}
      if (!room.g || room.g.outcome) release(room, seat)
      else {
        const p = room.g.squad[seat.slot]
        p.disconnected = true
        p.reviving = 0
        seat.until = Date.now() + 12000
      }
    })
  })
  // Détecter les connexions perdues sans trame de fermeture, notamment
  // quand un téléphone change de réseau. Le navigateur répond nativement.
  const heartbeat = setInterval(() => {
    for (const peer of ws.clients) {
      if (peer.readyState !== WebSocket.OPEN) continue
      if (!peer.responded) {
        peer.terminate()
        continue
      }
      peer.responded = false
      peer.ping()
    }
  }, 6000)
  heartbeat.unref()
  let last = performance.now(),
    lag = 0,
    frames = 0
  const loop = setInterval(() => {
    const now = performance.now()
    lag += Math.min(0.2, (now - last) / 1000)
    last = now
    while (lag >= 1 / 60) {
      lag -= 1 / 60
      frames++
      const clock = Date.now()
      for (const room of rooms) {
        const g = room.g
        if (!g) continue
        for (const seat of room.seats) {
          if (seat.until && clock > seat.until) {
            seat.until = 0
            release(room, seat)
          }
          if (clock - seat.received > 450) seat.input = {}
        }
        teamStep(
          g,
          room.seats.map((s) => s.input),
        )
        for (const s of room.seats)
          for (const k of ['jump', 'heal', 'use', 'decoy', 'reload', 'melee', 'ration', 'antidote'])
            s.input[k] = false
        if (frames % 4 !== 0 && !g.outcome) continue
        for (const s of room.seats) {
          if (g.outcome && s.profile && !g.squad[s.slot].left) {
            try {
              const stats = s.profile.settle(room.id, g, g.squad[s.slot])
              send(s.peer, { type: 'profile', stats })
            } catch {
              send(s.peer, { type: 'profile', error: true })
            }
          }
          if (s.peer) send(s.peer, { type: 'frame', state: snapshot(g, s.slot) })
          if (g.outcome) {
            tickets.delete(s.id)
            s.peer?.close(1000)
          }
        }
        g.events.length = 0
        if (g.outcome) rooms.delete(room)
      }
    }
  }, 10)
  loop.unref()
  function close() {
    clearInterval(heartbeat)
    clearInterval(loop)
    server.off('upgrade', upgrade)
    for (const peer of ws.clients) peer.terminate()
    rooms.clear()
    tickets.clear()
    ws.close()
  }
  server.once('close', close)
  return { rooms, close }
}
