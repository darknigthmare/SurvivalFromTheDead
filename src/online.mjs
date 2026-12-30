import { terminal } from './metro-layout.mjs'
import { restoreMetroSpace } from './metro.mjs'
import { bunker } from './mission.mjs'
import { exits } from './world-layout.mjs'
import { traceVehicle } from './vehicle-impact.mjs'
import { receiveFleet } from './vehicle-smoothing.mjs'

// Les modèles Three.js restent attachés aux mêmes objets entre deux paquets.
function mergeById(old = [], fresh) {
  const byId = new Map(old.map((o) => [o.id, o]))
  return fresh.map((o) => Object.assign(byId.get(o.id) || {}, o))
}
export function applyFrame(game, state) {
  const { player, actors, mates, crates, events, extraction, vehicles: fleet = [], ...world } = state
  const vehicles = receiveFleet(game.vehicles, fleet)
  if (
    game.phase === world.phase &&
    game.metro?.aboard === world.metro?.aboard &&
    !['rear', 'shouldered', 'stretcher'].includes(player.carryPose) &&
    game.player &&
    game.player.vehicleId === player.vehicleId &&
    game.player.role === player.role &&
    player.role !== 'driver'
  ) {
    player.yaw = game.player.yaw
    player.pitch = game.player.pitch
  }
  if (world.metro) restoreMetroSpace(world.metro)
  if (extraction) {
    extraction.exit =
      extraction.exit.kind === 'train'
        ? terminal
        : extraction.exit.kind === 'bunker'
          ? bunker
          : exits.find((e) => e.name === extraction.exit.name)
  }
  Object.assign(game, world, {
    player: Object.assign(game.player || {}, player),
    vehicles,
    vehicle: vehicles.find((v) => v.id === player.vehicleId) ?? null,
    hooks: game.hooks ?? { traceVehicle },
    actors: mergeById(game.actors, actors),
    mates: mergeById(game.mates, mates),
    crates: mergeById(game.crates, crates),
    extraction,
    events: [...(game.events || []), ...events].slice(-45),
  })
}

export function accountFor(endpoint, store) {
  const key = 'sftd.escouade.' + endpoint
  try {
    let id = store?.getItem(key)
    if (!/^[a-f0-9]{64}$/.test(id)) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) =>
        v.toString(16).padStart(2, '0'),
      ).join('')
      store?.setItem(key, id)
    }
    return id
  } catch {
    return undefined
  }
}

export function joinSquad(selection, status, ready, failed, finished) {
  let socket,
    closed = false,
    ticket,
    attempts = 0,
    timer,
    next = 0
  const endpoint =
    (!selection.key && import.meta.env?.VITE_COOP_URL) ||
    (location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host + '/escouade'
  let store
  try {
    store = window.localStorage
  } catch {}
  const profile = accountFor(endpoint, store)
  const queue = {},
    game = { events: [] }
  const link = {
    sample(input) {
      if (closed || socket?.readyState !== WebSocket.OPEN) return
      for (const k of [
        'jump',
        'heal',
        'use',
        'decoy',
        'reload',
        'melee',
        'ration',
        'antidote',
        'carry',
        'build',
        'fire',
      ])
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
    socket.onopen = () => socket.send(JSON.stringify({ type: 'join', ...selection, profile, resume: ticket }))
    socket.onmessage = ({ data }) => {
      if (closed) return
      const m = JSON.parse(data)
      if (m.type === 'profile') {
        const stats = m.stats
        game.serviceRecord = stats
          ? 'Compte ' +
            stats.id +
            ' · ' +
            stats.games +
            ' sorties · ' +
            stats.evacs +
            ' évacuations · ' +
            stats.credits +
            ' CR' +
            (stats.restored ? ' · Copie restaurée' : '')
          : 'Sauvegarde serveur indisponible'
        const node = document.getElementById('teamProfile')
        if (node) node.textContent = game.serviceRecord
      }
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
      for (const k in queue) delete queue[k]
      clearTimeout(timer)
      if (closed) return
      if (ticket && e.code !== 1008 && ++attempts <= 13) {
        game.events.push({ type: 'message', text: 'Liaison perdue · Reconnexion' })
        timer = setTimeout(open, 900)
      } else failed(e.code)
    }
  }
  queueMicrotask(open)
  return link
}
