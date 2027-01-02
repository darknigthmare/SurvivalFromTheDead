import { planBroadcast, eventBatch, sharedShot } from './broadcast-plan.mjs'
import { boardingWait, readyForScene } from './boarding.mjs'
import { INTRO } from '../src/halo.mjs'
import { rescueHeight } from '../src/deployment.mjs'
import { WebSocketServer, WebSocket } from 'ws'
import { randomUUID } from 'node:crypto'
import { fitMods, readMods } from '../src/armory.mjs'
import { operationName, operationVote } from '../src/operations.mjs'
import { resultFor } from '../src/versus.mjs'
import { largePacket } from './large-packet.mjs'
import { broadcastCache, createTeam, dispatchFerry, teamStep, readCommand, snapshot } from '../src/team.mjs'
import { gunIds } from '../src/armory.mjs'
import { issueBlade } from '../src/blade-catalog.mjs'
import { readGrenade } from '../src/throwable-catalog.mjs'

import { gather } from '../src/team-refuge.mjs'
import { readVoiceRules, routeVoice } from '../src/voice-route.mjs'
import { provision, guardPost } from '../src/outpost.mjs'

const send = (peer, data, cache) => {
  if (peer?.readyState === WebSocket.OPEN && (peer.bufferedAmount < 256 * 1024 || data.state?.outcome))
    peer.send(cache ? largePacket(data.state, cache, peer.history) : JSON.stringify(data))
}
export function attachSquads(server, accounts = null, host = null) {
  const ws = new WebSocketServer({ noServer: true, maxPayload: 2048, perMessageDeflate: false })
  const rooms = new Set()
  const tickets = new Map()
  // Rejouer le bilan en cas de coupure pendant l'appareillage sans
  // rouvrir le salon ni réécrire le compte.
  const receipts = new Map()
  function upgrade(req, socket, head) {
    if (req.url !== '/escouade') return
    const origin = req.headers.origin
    let allowed = false
    try {
      allowed = host?.origin
        ? origin === host.origin
        : new URL(origin).host === req.headers.host || origin === process.env.COOP_ORIGIN
    } catch {}
    // Le secours n'accepte que les tickets de relève. L'origine est celle du premier serveur.
    if (host?.backup && /^https?:\/\//.test(origin) && (!host.origin || origin.startsWith('https://')))
      allowed = !host.peerOrigin || origin === host.peerOrigin
    if (!allowed || ws.clients.size >= 128) return socket.destroy()
    ws.handleUpgrade(req, socket, head, (s) => ws.emit('connection', s, req))
  }
  server.on('upgrade', upgrade)
  function checkpoint(room) {
    try {
      host.files.checkpoint(room)
      room.nextBackup = room.g.time + 5
    } catch {
      room.nextBackup = room.g.time + 15
      room.g.events.push({ type: 'message', text: 'Relais indisponible · Vérifiez le disque' })
    }
  }
  function lobby(room) {
    for (const seat of room.seats)
      send(seat.peer, {
        type: 'lobby',
        count: room.seats.length,
        size: room.size,
        code: room.code,
        operation: room.restoredOperation ?? operationVote(room.seats, room.assault),
        base: room.base,
      })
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
      if (pair.room.waiting && !pair.room.started) pair.room.started = Date.now()
      pair.seat.until = 0
      pair.room.g.squad[pair.seat.slot].disconnected = false
      return pair
    }
    if (host?.backup) return
    const size = msg.size
    const saved = host && msg.code === host.code && host.saved
    const ferry = saved ? !!saved.g.ferry : msg.ferry === true
    const assault = saved ? !!saved.g.assault : ferry || msg.assault === true || size > 4
    if (!saved && assault && size % 2) return
    const code = msg.code
    if (
      !(saved
        ? Number.isInteger(size) && size >= 2 && size <= 100
        : ferry
          ? [2, 4, 6, 8, 16, 32, 64, 100].includes(size)
          : [2, 3, 4, 6, 8].includes(size)) ||
      typeof code !== 'string' ||
      !/^([A-Z0-9]{4,10})?$/.test(code) ||
      typeof msg.weapon !== 'string' ||
      !gunIds.includes(msg.weapon)
    )
      return
    const invited = !!host && code === host.code
    if (invited && (msg.key !== host.key || size !== host.size)) return
    if ((host?.origin || host?.permanent) && !invited) return
    let profile
    try {
      profile = accounts?.open(msg.profile)
    } catch {
      return
    }
    if (msg.profile && !profile && accounts) return
    const seats = saved ? saved.g.squad.filter((p) => !p.left).length : size
    if (profile && [...tickets.values()].some((t) => t.seat.profile?.id === profile.id)) return
    if (profile) {
      try {
        send(peer, { type: 'profile', stats: profile.summary() })
      } catch {
        send(peer, { type: 'profile', error: true })
        return
      }
    }
    let room = [...rooms].find(
      (r) => r.code === code && r.size === seats && r.assault === assault && r.ferry === ferry && !r.g,
    )
    if (!room) {
      if (rooms.size >= 64 || (code && [...rooms].some((r) => r.code === code))) return
      room = { seats: [], size: seats, code, id: randomUUID(), invited, assault, ferry }
      if (invited) {
        try {
          room.base = host.saved?.g.post.base ?? host.files.base()
          if (host.saved) room.restoredOperation = operationName(host.saved.g.operation)
        } catch {
          return
        }
      }
      rooms.add(room)
    }
    const seat = {
      peer,
      profile,
      voice: invited && msg.voice === true,
      listenOnly: msg.listenOnly === true,
      visit: invited && msg.visit === true,
      locker: typeof msg.locker === 'string' ? msg.locker : '',
      operation: operationName(msg.operation),
      syncScenes: msg.syncScenes === true,
      halo: msg.halo === true,
      autoDeploy: rescueHeight(msg.autoDeploy),
      cinema: msg.cinema !== false,
      vote: typeof msg.vote === 'string' ? msg.vote : '',
      id: randomUUID(),
      weapon: msg.weapon,
      mods: readMods(msg.mods),
      blade: issueBlade(msg.blade),
      grenade: readGrenade(msg.grenade),
      flight: !assault && ['civil', 'aid'].includes(msg.flight) ? msg.flight : 'cargo',
      input: {},
      received: 0,
    }
    room.seats.push(seat)
    tickets.set(seat.id, { room, seat })
    lobby(room)
    if (room.seats.length === room.size) {
      if (room.invited && host.saved) room.g = host.saved.g
      else {
        const votes = new Map()
        for (const seat of room.seats) votes.set(seat.flight, (votes.get(seat.flight) ?? 0) + 1)
        const flight = [...votes].sort((a, b) => b[1] - a[1])[0][0]
        room.g = createTeam(
          room.seats.map((s) => s.weapon),
          Date.now(),
          flight,
          assault,
          operationVote(room.seats, assault),
        )
        room.g.halo = room.seats[0].halo
        room.g.intro = room.g.halo && room.seats.every((s) => s.cinema) ? INTRO : 0
        for (const [i, s] of room.seats.entries()) {
          if (room.g.halo) room.g.squad[i].autoDeploy = s.autoDeploy
          fitMods(room.g.squad[i], s.weapon, s.mods)
          Object.assign(room.g.squad[i], { blade: s.blade, grenade: s.grenade })
        }
        if (ferry) dispatchFerry(room.g)
      }
      if (room.invited) {
        if (host.saved) {
          room.id = host.saved.id
          host.saved = null
        } else {
          provision(
            room.g,
            room.base,
            room.seats.map((s) => (assault ? '' : s.vote)),
          )
          for (const [slot, s] of room.seats.entries()) {
            if (assault || !s.profile || !s.locker) continue
            try {
              const transfer = s.profile.issue(room.id, s.locker, room.g.squad[slot])
              if (s.locker !== 'deposit')
                room.g.events.push({
                  slot,
                  type: 'radio',
                  text: transfer ? 'Casier · Lot transféré au sac' : 'Casier · Lot indisponible',
                })
            } catch {
              room.g.squad[slot].locker = false
              room.g.events.push({
                slot,
                type: 'message',
                text: 'Casier indisponible · Retour du butin dans le navigateur',
              })
            }
          }
          if (!assault && room.seats.some((s) => s.visit)) gather(room.g)
        }
        if (host.files.restored)
          room.g.events.push({ type: 'message', text: 'Poste Nord · Copie de secours restaurée' })
        checkpoint(room)
      }
      room.seats.forEach((s, i) => {
        s.slot = room.g.squad.filter((p) => !p.left)[i].slot
        if (!s.profile) room.g.squad[s.slot].locker = false
        send(s.peer, { type: 'start', ticket: s.id, slot: s.slot, session: room.id })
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
      if (++burst > 100) return peer.close(1008)
      if (binary) {
        if (!pair?.seat.voice) return peer.close(1008)
        return routeVoice(pair, data, Date.now())
      }
      let msg
      try {
        msg = JSON.parse(data.toString())
      } catch {
        return peer.close(1007)
      }
      if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return peer.close(1008)
      if (!pair) {
        const receipt = msg.type === 'join' && receipts.get(msg.resume)
        if (receipt && receipt.until > Date.now()) {
          clearTimeout(handshake)
          if (receipt.stats) send(peer, { type: 'profile', stats: receipt.stats })
          send(peer, receipt.frame)
          peer.close(1000)
          return
        }
        if (msg.type === 'join' && msg.resume && tickets.get(msg.resume)?.seat.peer) return peer.close(1013)
        if (msg.type !== 'join' || !(pair = connect(peer, msg))) return peer.close(1008)
        if (msg.resume)
          send(peer, { type: 'start', ticket: pair.seat.id, slot: pair.seat.slot, session: pair.room.id })
        if ((msg.patch === 1 || msg.patch === 2) && pair.room.size > 8) peer.history = { version: msg.patch }
        clearTimeout(handshake)
      } else if (msg.type === 'leave') {
        // Retirer immédiatement la place, y compris si le client se ferme
        // avant de terminer le dialogue de fermeture WebSocket.
        pair.seat.peer = null
        release(pair.room, pair.seat)
        peer.close()
      } else if (msg.type === 'voiceRules' && pair.seat.voice && pair.room.g) {
        const rules = readVoiceRules(msg.rules, pair.room.g.squad.length)
        if (rules) pair.seat.voiceRules = rules
      } else if (msg.type === 'loaded') {
        readyForScene(pair.room, pair.seat, msg.stage)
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
    for (const [id, r] of receipts) if (r.until <= Date.now()) receipts.delete(id)
    for (const peer of ws.clients) {
      if (peer.readyState !== WebSocket.OPEN) continue
      if (!peer.responded && !(peer.renderUntil > Date.now())) {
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
  let recovery
  function simulate() {
    const now = performance.now()
    lag += Math.min(0.2, (now - last) / 1000)
    last = now
    // Rendre la main aux commandes et aux pings entre deux rattrapages.
    // Le solde reste dans lag, sans changer le pas fixe ni sa cadence cible.
    let budget = 2
    while (lag >= 1 / 60 && budget-- > 0) {
      lag -= 1 / 60
      frames++
      const clock = Date.now()
      for (const room of rooms) {
        const g = room.g
        if (!g) continue
        if (room.waiting) {
          if (!room.started || (room.seats.some((s) => !s.peer) && clock - room.started < 4500)) continue
          room.waiting = false
          for (const seat of room.seats) if (!seat.peer) seat.until = clock + 12000
        }
        for (const seat of room.seats) {
          if (seat.until && clock > seat.until) {
            seat.until = 0
            release(room, seat)
          }
          if (clock - seat.received > 450) seat.input = {}
        }
        let warming = boardingWait(room, clock)
        if (!warming)
          teamStep(
            g,
            room.seats.reduce((commands, s) => {
              commands[s.slot] = s.input
              return commands
            }, []),
          )
        for (const s of room.seats)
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
            'carry',
            'build',
            'grenade',
            'swap',
            'flare',
            'beacon',
            'salvage',
          ])
            s.input[k] = false
        if (!warming) warming = boardingWait(room, clock)
        if (room.invited && !warming) {
          if (!g.assault) guardPost(g, 1 / 60)
          if (g.outcome) {
            try {
              host.files.settle(room)
            } catch {
              g.events.push({ type: 'message', text: 'Écriture du poste impossible' })
            }
          } else if (g.time >= room.nextBackup) checkpoint(room)
        }
        const plan = planBroadcast(room, frames, warming, !!g.outcome)
        if (!plan) continue
        const leader = room.seats.find((s) => s.peer && !g.squad[s.slot].left && g.squad[s.slot].hp > 0)?.slot
        if (leader !== undefined && leader !== room.leader) {
          if (room.leader !== undefined)
            g.events.push({ type: 'message', text: 'Commandement transmis à J' + (leader + 1) })
          room.leader = leader
        }
        const cache = room.size > 8 ? broadcastCache() : null
        const strings = cache && new Map()
        const batch = eventBatch(room, plan, g.events)
        const individualReceipt =
          g.outcome &&
          (g.ferry ||
            (g.outcome === 'extracted' &&
              (g.transport?.dispatch?.stage === 'saved' ||
                g.mission?.sailed?.manifest ||
                (g.tokyo?.ward && g.extraction?.exit?.code === 'Z'))))
        for (const s of room.seats) {
          const events = batch.eventsAt(s.slot)
          if (!events) continue
          let stats
          if (g.outcome && s.profile && (g.ferry || !g.squad[s.slot].left)) {
            try {
              stats = s.profile.settle(room.id, resultFor(g, g.squad[s.slot]), g.squad[s.slot])
              send(s.peer, { type: 'profile', stats })
            } catch {
              g.squad[s.slot].locker = false
              send(s.peer, { type: 'profile', error: true })
            }
          }
          if (s.peer || (individualReceipt && tickets.has(s.id))) {
            const state = snapshot(g, s.slot, cache, events)
            state.warming = warming ? room.scene.pending.size : 0
            state.leader = room.leader
            if (g.post && !g.assault) state.post = g.post
            for (const e of events) {
              if (e.type !== 'shot' || e.slot == null || e.slot === s.slot) continue
              const shot = sharedShot(g, s.slot, e)
              if (shot) state.events.push(shot)
            }
            if (individualReceipt) state.receipt = room.id + '/' + (s.slot + 1)
            const frame = { type: 'frame', state }
            if (state.receipt) {
              if (receipts.size >= 256) receipts.delete(receipts.keys().next().value)
              receipts.set(s.id, { stats, frame, until: clock + 30000 })
            }
            send(s.peer, frame, strings)
          }
          if (g.outcome) {
            tickets.delete(s.id)
            s.peer?.close(1000)
          }
        }
        batch.finish()
        g.events.length = 0
        if (g.outcome) rooms.delete(room)
      }
    }
    if (lag >= 1 / 60 && !recovery)
      recovery = setImmediate(() => {
        recovery = null
        simulate()
      })
  }
  const loop = setInterval(simulate, 10)
  loop.unref()
  function close() {
    clearInterval(heartbeat)
    clearInterval(loop)
    clearImmediate(recovery)
    server.off('upgrade', upgrade)
    for (const peer of ws.clients) peer.terminate()
    rooms.clear()
    tickets.clear()
    receipts.clear()
    ws.close()
  }
  server.once('close', close)
  return {
    rooms,
    close,
    takeover({ id, g, seats }) {
      if (!host?.backup || rooms.size) throw Error('Secours indisponible')
      const room = {
        id,
        g,
        seats,
        size: seats.length,
        invited: true,
        assault: !!g.assault,
        ferry: !!g.ferry,
        waiting: true,
        nextBackup: g.time + 1,
      }
      for (const seat of seats) {
        Object.assign(seat, { input: {}, received: 0, until: Date.now() + 45000 })
        g.squad[seat.slot].disconnected = true
        if (accounts?.register && seat.owner) seat.profile = accounts.resume(seat.owner)
        if (!seat.profile) g.squad[seat.slot].locker = false
        tickets.set(seat.id, { room, seat })
      }
      rooms.add(room)
      const expiry = setTimeout(() => {
        if (!room.started) {
          for (const seat of seats) tickets.delete(seat.id)
          rooms.delete(room)
        }
      }, 45000)
      expiry.unref()
    },
    save() {
      for (const room of rooms)
        if (room.invited && room.g && !room.g.outcome) {
          return host.files.checkpoint(room)
        }
      return false
    },
  }
}
