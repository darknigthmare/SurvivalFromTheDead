// Le second hôte est un pair de confiance explicitement jumelé sur la console.
// Un jeton distinct par place remplace l'invitation et le profil de l'utilisateur.
import { WebSocket, WebSocketServer } from 'ws'
import { randomBytes, randomUUID } from 'node:crypto'
import { encode, decode } from './relay.mjs'

export function primary(server, squads, config) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 512, perMessageDeflate: false })
  let secret, pending, active, deadline, destination, lastRoom
  function upgrade(req, socket, head) {
    if (req.url !== '/veille') return
    if (
      !secret ||
      Date.now() > deadline ||
      pending ||
      active ||
      req.headers.origin ||
      req.headers.authorization !== 'Bearer ' + secret
    )
      return socket.destroy()
    secret = null
    wss.handleUpgrade(req, socket, head, (ws) => {
      pending = ws
      const timeout = setTimeout(() => ws.terminate(), 4500)
      ws.on('error', () => ws.terminate())
      ws.once('close', () => {
        clearTimeout(timeout)
        if (active === ws) {
          active = null
          config.paired = false
          for (const seat of lastRoom?.seats ?? []) {
            if (seat.peer?.readyState === WebSocket.OPEN) seat.peer.send(JSON.stringify({ type: 'standby' }))
          }
          console.log('Secours déconnecté.')
        }
        pending = null
      })
      ws.once('message', (text) => {
        try {
          const [address, register] = String(text).split('|')
          const u = new URL(address)
          if (u.protocol !== (config.origin ? 'https:' : 'http:') || u.origin !== address) throw Error()
          ws.shared = !!config.register && config.register === register
          if (config.peerOrigin && (!ws.shared || u.origin !== config.peerOrigin)) throw Error()
          config.paired = true
          destination = u.origin.replace(/^http/, 'ws') + '/escouade'
          clearTimeout(timeout)
          pending = null
          active = ws
          active.alive = Date.now()
          ws.on('pong', () => (ws.alive = Date.now()))
          ws.on('message', (msg) => {
            if (String(msg) !== lastRoom?.id) return
            for (const seat of lastRoom.seats) {
              if (seat.peer?.readyState !== WebSocket.OPEN || !seat.spare || seat.notified === seat.peer)
                continue
              seat.notified = seat.peer
              seat.peer.send(
                JSON.stringify({
                  type: 'standby',
                  endpoint: destination,
                  ticket: seat.spare,
                  shared: ws.shared,
                }),
              )
            }
          })
          for (const room of squads.rooms) for (const seat of room.seats) seat.notified = null
          console.log('Relève connectée · B puis Entrée pour basculer.')
          sync()
        } catch {
          ws.terminate()
        }
      })
    })
  }
  function sync() {
    if (!active || active.readyState !== WebSocket.OPEN) return false
    if (Date.now() - active.alive > 3500) return active.terminate()
    if (active.bufferedAmount > 512 * 1024) return false
    active.ping()
    const room = [...squads.rooms].find((r) => r.invited && r.g && !r.g.outcome)
    if (!room) {
      if (lastRoom) active.send('clear')
      lastRoom = null
      return false
    }
    const seats = room.seats
      .filter((s) => !room.g.squad[s.slot].left)
      .map((s) => ({
        slot: s.slot,
        id: (s.spare ??= randomUUID()),
        owner: active.shared ? s.profile?.id : undefined,
        voice: !!s.voice,
        listenOnly: !!s.listenOnly,
        voiceRules: s.voiceRules,
      }))
    lastRoom = room
    active.send(JSON.stringify({ snapshot: encode(room), seats }))
    return true
  }
  const clock = setInterval(sync, 250)
  server.on('upgrade', upgrade)
  server.once('close', () => {
    clearInterval(clock)
    server.off('upgrade', upgrade)
    active?.terminate()
    pending?.terminate()
    wss.close()
  })
  return {
    issue() {
      if (active || pending) return
      deadline = Date.now() + 120000
      return (secret = randomBytes(32).toString('hex'))
    },
    retire() {
      active?.send('clear')
    },
    transfer() {
      if (!active || !lastRoom || lastRoom.seats.some((s) => s.peer && s.notified !== s.peer) || !sync())
        return false
      const ws = active
      active = null
      // Interdire deux horloges en parallèle lors d'une relève volontaire.
      squads.close()
      ws.send('transfer', () => ws.close())
      return true
    },
  }
}

export async function secondary(link, port, origin, squads, files, register, config) {
  const u = new URL(link)
  if (
    !/^#[a-f0-9]{64}$/.test(u.hash) ||
    u.pathname !== '/veille' ||
    u.username ||
    u.password ||
    u.search ||
    u.protocol !== (origin ? 'wss:' : 'ws:')
  )
    throw Error('Lien de relève invalide.')
  const secret = u.hash.slice(1)
  u.hash = ''
  const peer = new WebSocket(u, {
    headers: { Authorization: 'Bearer ' + secret },
    maxPayload: 2500000,
    handshakeTimeout: 5000,
    perMessageDeflate: false,
  })
  let last,
    heartbeat = Date.now(),
    linked = false
  const check = setInterval(() => {
    if (linked && Date.now() - heartbeat > 3500) peer.terminate()
  }, 500)
  peer.on('open', () => {
    linked = true
    heartbeat = Date.now()
    peer.on('ping', () => (heartbeat = Date.now()))
    const address = peer._socket.localAddress.replace(/^::ffff:/, '')
    const base = origin || 'http://' + (address.includes(':') ? '[' + address + ']' : address) + ':' + port
    peer.send(register ? base + '|' + register : base)
  })
  peer.on('message', (data) => {
    const raw = String(data)
    if (raw === 'clear') {
      last = null
      return
    }
    if (raw === 'transfer') {
      peer.close()
      return
    }
    try {
      const { snapshot, seats } = JSON.parse(raw)
      const room = decode(snapshot)
      const prior = files.base()
      if (prior.last && prior.last !== room.g.post.base.last) throw Error('Autre progression sur le disque.')
      if (!last) console.log('Partie synchronisée. Le secours est prêt.')
      if (config) config.paired = true
      last = { ...room, seats }
      peer.send(room.id)
    } catch {
      console.error('Copie incompatible ou poste déjà utilisé. Choisissez un dossier vierge.')
      last = null
      peer.terminate()
    }
  })
  peer.on('error', () => {})
  peer.on('close', () => {
    clearInterval(check)
    if (!last) {
      console.error('Relève arrêtée sans partie active. Demandez un nouveau lien à l’hôte.')
      return process.exit(1)
    }
    squads.takeover(last)
    if (config) {
      config.paired = false
      config.promoted = true
    }
    console.log('Relève active · attente des équipiers.')
  })
}
