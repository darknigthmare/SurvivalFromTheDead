import { restoreMonaco } from './monaco-team.mjs'
import { linkPose } from './infected-view.mjs'
import { restoreTokyo } from './tokyo-team.mjs'
import { restoreManhattan } from './manhattan.mjs'
import { restoreParis } from './paris.mjs'
import { playDeparture } from './ferry-departure.mjs'
import { unpackFormation } from './team-patch.mjs'
import { vaultSpace } from './bunker.mjs'
import { shafts } from './bunker-layout.mjs'
import { alpineSpace } from './alps.mjs'
import { stations } from './alps-layout.mjs'
import { restoreCabin } from './flight.mjs'
import { routes13 } from './dispatch-layout.mjs'
import { routes } from './evac-routes.mjs'
import { restoreHeights } from './heights-space.mjs'
import { landings } from './heights-layout.mjs'
import { teamVoice } from './team-voice.mjs'
import { terminal } from './metro-layout.mjs'
import { restoreMetroSpace } from './metro.mjs'
import { bunker } from './mission.mjs'
import { exits } from './world-layout.mjs'
import { traceVehicle } from './vehicle-impact.mjs'
import { receiveVessel } from './crossing-pose.mjs'
import { receiveFleet } from './vehicle-smoothing.mjs'

// Les modèles Three.js restent attachés aux mêmes objets entre deux paquets.
function mergeById(old = [], fresh, from, to) {
  const now = performance.now()
  const byId = new Map(old.map((o) => [o.id, o]))
  return fresh.map((o) => {
    const body = byId.get(o.id)
    if (!body) return { ...o }
    if (to !== undefined) linkPose(body, o, from, to, now)
    // Une silhouette réveillée perd notamment rest et rise. L'identité
    // du modèle reste stable, ses propriétés reflètent la vue courante.
    for (const key in body) if (!Object.hasOwn(o, key)) delete body[key]
    return Object.assign(body, o)
  })
}
export function applyFrame(game, state) {
  const { player, actors, mates, crates, events, extraction, vehicles: fleet = [], ...world } = state
  const vehicles = receiveFleet(game.vehicles, fleet)
  const medics = world.transport?.dispatch
  if (medics) medics.people = mergeById(game.transport?.dispatch?.people, medics.people)
  if (world.crossing) receiveVessel(game.crossing, world.crossing)
  if (
    game.phase === world.phase &&
    !game.crossing &&
    !world.crossing &&
    game.manhattan?.room === world.manhattan?.room &&
    game.tokyo?.journey?.stage === world.tokyo?.journey?.stage &&
    world.tokyo?.journey?.stage !== 'boarding' &&
    game.metro?.aboard === world.metro?.aboard &&
    !['rear', 'shouldered', 'stretcher'].includes(player.carryPose) &&
    game.player &&
    game.player.arrived === player.arrived &&
    game.player.vehicleId === player.vehicleId &&
    game.player.role === player.role &&
    player.role !== 'driver'
  ) {
    player.yaw = game.player.yaw
    player.pitch = game.player.pitch
  }
  const previousActors =
    world.flight && game.flight?.passengers
      ? [...(game.actors ?? []), ...game.flight.passengers]
      : game.actors
  if (world.flight) {
    restoreCabin(world.flight)
    world.flight.passengers = mergeById(game.flight?.passengers, world.flight.passengers)
  }
  if (world.manhattan && world.earth?.locals)
    world.earth.locals = mergeById(game.earth?.locals, world.earth.locals)
  if (world.sos?.team && game.sos?.team) {
    if (world.sos.ally.id === game.sos.ally.id) world.sos.ally = Object.assign(game.sos.ally, world.sos.ally)
    const b = world.sos.second
    if (b && b.ally.id === game.sos.second?.ally.id) b.ally = Object.assign(game.sos.second.ally,b.ally)
  }
  if (world.alps?.noor && game.alps?.noor) world.alps.noor = Object.assign(game.alps.noor, world.alps.noor)
  if (world.vault) world.baseSpace = vaultSpace(world.vault)
  else if (world.tokyo) restoreTokyo(world)
  else if (world.manhattan) restoreManhattan(world)
  else if (world.operation === 'monaco' && world.earth) restoreMonaco(world)
  else if (world.paris) restoreParis(world)
  else if (world.alps) world.baseSpace = alpineSpace()
  else if (game.vault || game.alps || game.paris) world.baseSpace = undefined
  if (game.phase !== world.phase || game.baseSpace !== world.baseSpace) game._space = null
  if (world.metro) restoreMetroSpace(world.metro)
  if (world.heights) restoreHeights(world.heights, player)
  if (extraction && !world.paris && !world.earth && !world.tokyo) {
    extraction.exit = world.vault
      ? shafts.find((e) => e.kind === extraction.exit.kind)
      : world.alps
        ? stations.find((e) => e.id === extraction.exit.id)
        : extraction.exit.kind === 'train'
          ? terminal
          : extraction.exit.kind === 'bunker'
            ? bunker
            : (world.heights ? landings : [...exits, ...routes, ...routes13]).find(
                (e) => e.name === extraction.exit.name,
              )
  }
  Object.assign(game, world, {
    player: Object.assign(game.player || {}, player),
    vehicles,
    vehicle: vehicles.find((v) => v.id === player.vehicleId) ?? null,
    hooks: game.hooks ?? { traceVehicle },
    actors: mergeById(previousActors, actors, game.phase === world.phase ? game.time : NaN, world.time),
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

export function joinSquad(selection, status, ready, failed, finished, sound) {
  let socket,
    closed = false,
    ticket,
    attempts = 0,
    timer,
    spare,
    watching,
    connected = false,
    transferred = false,
    promoted = false,
    lastPacket = 0,
    next = 0
  const endpoint =
    (!selection.key && import.meta.env?.VITE_COOP_URL) ||
    (location.protocol === 'https:' ? 'wss:' : 'ws:') + '//' + location.host + '/escouade'
  let store
  try {
    store = window.localStorage
  } catch {}
  const profile = accountFor(endpoint, store)
  // Les clients sans écran n’ont aucune image à confirmer.
  const syncScenes = typeof requestAnimationFrame === 'function'
  const queue = {},
    game = { events: [] }
  const voice =
    selection.key && selection.voice && sound
      ? teamVoice(
          game,
          sound,
          (packet) => {
            if (
              connected &&
              socket?.readyState === WebSocket.OPEN &&
              (typeof packet === 'string' || socket.bufferedAmount < 32768)
            )
              socket.send(packet)
          },
          selection.listenOnly === true,
        )
      : null
  const link = {
    voiceControls: voice?.controls.render,
    muteMic() {
      voice?.stop()
    },
    sample(input) {
      if (closed || !connected || socket?.readyState !== WebSocket.OPEN) return
      for (const k of [
        'jump',
        'heal',
        'aid',
        'use',
        'decoy',
        'reload',
        'melee',
        'ration',
        'antidote',
        'tablet',
        'carry',
        'build',
        'grenade',
        'swap',
        'flare',
        'fire',
      ])
        if (input[k]) queue[k] = true
      if (input.beacon) queue.beacon = input.beacon
      if (input.salvage) queue.salvage = input.salvage
      const now = performance.now()
      if (now < next || socket.readyState !== WebSocket.OPEN) return
      next = now + 1000 / 30
      socket.send(
        JSON.stringify({ ...input, ...queue, type: 'input', yaw: game.player.yaw, pitch: game.player.pitch }),
      )
      for (const k in queue) delete queue[k]
    },
    close() {
      link.stopFilm?.()
      voice?.dispose()
      clearInterval(watching)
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
      socket = new WebSocket(transferred ? spare.endpoint : endpoint)
      socket.binaryType = 'arraybuffer'
    } catch {
      failed()
      return
    }
    const current = socket
    let presented = null
    const history = {}
    timer = setTimeout(
      () => {
        if (current.readyState === WebSocket.CONNECTING) {
          current.onclose({ code: 1006 })
          current.onclose = current.onmessage = null
          current.close()
        }
      },
      spare ? 2100 : 6500,
    )
    socket.onopen = () => {
      current.send(
        JSON.stringify(
          ticket
            ? {
                type: 'join',
                resume: transferred ? spare.ticket : ticket,
                ...(selection.size > 8 ? { patch: 2 } : {}),
              }
            : { type: 'join', ...selection, profile, syncScenes, patch: 2 },
        ),
      )
    }
    socket.onmessage = ({ data }) => {
      if (closed || current !== socket) return
      lastPacket = performance.now()
      if (data instanceof ArrayBuffer) return voice?.play(data)
      const m = JSON.parse(data)
      if (m.type === 'standby' && selection.key && !transferred) {
        spare =
          m.endpoint && m.ticket && m.endpoint.startsWith(location.protocol === 'https:' ? 'wss://' : 'ws://')
            ? m
            : null
        game.events.push({ type: 'message', text: spare ? 'Relève synchronisée' : 'Relève déconnectée' })
      }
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
            (stats.restored ? ' · Copie restaurée' : '') +
            (stats.awaiting ? ' · Bilan en attente de synchronisation' : '')
          : 'Sauvegarde serveur indisponible'
        const node = document.getElementById('teamProfile')
        if (node) node.textContent = game.serviceRecord
      }
      if (m.type === 'lobby') status(m)
      if (m.type === 'start') {
        ticket = m.ticket
        connected = true
        voice?.controls.restore(m.session)
        if (transferred) {
          game.serviceRecord = spare.shared
            ? 'Hôte de secours · Casier partagé'
            : 'Sur l’hôte de secours · Bilan individuel sur l’hôte initial'
          spare.ticket = ticket
          promoted = true
        }
        attempts = 0
      }
      if (m.type !== 'frame') return
      if (m.patch === 1 || m.patch === 2) unpackFormation(m.state, history)
      const starting = !game.player || (game.phase === 'refuge') !== (m.state.phase === 'refuge')
      applyFrame(game, m.state)
      if (starting) ready(game)
      if (syncScenes && m.state.warming && presented !== game.phase) {
        const stage = game.phase
        presented = stage
        // Laisser au navigateur le temps de terminer la première frame GPU.
        requestAnimationFrame(() =>
          requestAnimationFrame(() => {
            if (
              current === socket &&
              current.readyState === WebSocket.OPEN &&
              !closed &&
              game.phase === stage
            ) {
              current.send(JSON.stringify({ type: 'loaded', stage }))
            }
          }),
        )
      }
      if (game.outcome) {
        voice?.dispose()
        clearInterval(watching)
        closed = true
        if (syncScenes && game.duel?.ferry && game.extraction && !document.hidden)
          link.stopFilm = playDeparture(game, finished)
        else finished()
      }
    }
    socket.onclose = (e) => {
      if (current !== socket) return
      connected = false
      voice?.stop()
      for (const k in queue) delete queue[k]
      clearTimeout(timer)
      if (closed) return
      if (ticket && (spare || e.code !== 1008) && ++attempts <= 18) {
        if (spare && !promoted) transferred = attempts % 2 === 0
        game.events.push({ type: 'message', text: 'Liaison perdue · Reconnexion' })
        timer = setTimeout(open, spare ? 420 : 900)
      } else failed(e.code)
    }
  }
  watching = setInterval(() => {
    const grace = game.warming ? 30000 : 5500
    if (closed || !ticket || !spare || !connected || performance.now() - lastPacket < grace) return
    const old = socket
    old.onclose({ code: 1006 })
    old.onclose = old.onmessage = null
    old.close()
  }, 500)
  queueMicrotask(open)
  return link
}
