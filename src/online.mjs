import { bunker } from './mission.mjs'
import { exits } from './world-layout.mjs'

// Les modèles Three.js restent attachés aux mêmes objets entre deux paquets.
function mergeById(old = [], fresh) {
  const byId = new Map(old.map((o) => [o.id, o]))
  return fresh.map((o) => Object.assign(byId.get(o.id) || {}, o))
}
export function applyFrame(game, state) {
  const { player, actors, mates, crates, events, extraction, ...world } = state
  if (game.phase === world.phase && game.player) {
    player.yaw = game.player.yaw
    player.pitch = game.player.pitch
  }
  if (extraction) {
    extraction.exit =
      extraction.exit.kind === 'bunker' ? bunker : exits.find((e) => e.name === extraction.exit.name)
  }
  Object.assign(game, world, {
    player: Object.assign(game.player || {}, player),
    actors: mergeById(game.actors, actors),
    mates: mergeById(game.mates, mates),
    crates: mergeById(game.crates, crates),
    extraction,
    events: [...(game.events || []), ...events].slice(-45),
  })
}

export function joinSquad(selection, status, ready, failed, finished) {
  let socket,
    closed = false,
    ticket,
    attempts = 0,
    timer,
    next = 0
  const queue = {},
    game = { events: [] }
  const link = {
    sample(input) {
      for (const k of ['jump', 'heal', 'use', 'decoy', 'reload', 'melee', 'ration', 'fire'])
        if (input[k]) queue[k] = true
      const now = performance.now()
      if (now < next || socket.readyState !== WebSocket.OPEN) return
      next = now + 1000 / 30
      socket.send(
        JSON.stringify({ ...input, ...queue, type: 'input', yaw: game.player.yaw, pitch: game.player.pitch }),
      )
      for (const k in queue) delete queue[k]
    },
    close() {
      closed = true
      clearTimeout(timer)
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: 'leave' }))
      socket?.close()
    },
  }
  game.net = link
  function open() {
    if (closed) return
    const scheme = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const endpoint = import.meta.env.VITE_COOP_URL || scheme + '//' + location.host + '/escouade'
    try {
      socket = new WebSocket(endpoint)
    } catch {
      failed()
      return
    }
    const current = socket
    timer = setTimeout(() => {
      if (current.readyState === WebSocket.CONNECTING) current.close()
    }, 6500)
    socket.onopen = () => socket.send(JSON.stringify({ type: 'join', ...selection, resume: ticket }))
    socket.onmessage = ({ data }) => {
      if (closed) return
      const m = JSON.parse(data)
      if (m.type === 'lobby') status(m)
      if (m.type === 'start') {
        ticket = m.ticket
        attempts = 0
      }
      if (m.type !== 'frame') return
      const starting = !game.player
      applyFrame(game, m.state)
      if (starting) ready(game)
      if (game.outcome) {
        closed = true
        finished()
      }
    }
    socket.onclose = (e) => {
      clearTimeout(timer)
      if (closed) return
      if (ticket && e.code !== 1008 && ++attempts <= 6) {
        game.events.push({ type: 'message', text: 'Liaison perdue · Reconnexion' })
        timer = setTimeout(open, 900)
      } else failed(e.code)
    }
  }
  queueMicrotask(open)
  return link
}
