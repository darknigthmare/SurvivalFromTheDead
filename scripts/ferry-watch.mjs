import { WebSocket } from 'ws'
import { setTimeout as wait } from 'node:timers/promises'
import { readFileSync } from 'node:fs'
import { unpackFormation } from '../src/team-patch.mjs'

// Les histogrammes fixes bornent la mémoire du client même pour 45 min.
function histogram() {
  const bins = new Uint32Array(60001)
  let n = 0
  return {
    add(ms) {
      ++bins[Math.min(60000, Math.max(0, Math.round(ms)))]
      ++n
    },
    quantile(q) {
      if (!n) return null
      let at = Math.ceil(q * n)
      for (let i = 0; i < bins.length; i++) if ((at -= bins[i]) <= 0) return i
    },
  }
}
export function controls(s, index) {
  const p = s.player
  if (s.phase === 'plane') return { yaw: 0, forward: 1, sprint: true, jump: true }
  if (s.phase !== 'ground' || !p.hp) return {}
  const d = Math.hypot(p.x, p.z + 76)
  return {
    yaw: Math.atan2(p.x, p.z + 76) + 0.4 * Math.cos(s.time * 0.49 + p.slot),
    forward: d > 3 ? 1 : 0,
    sprint: true,
    use: index % 5 === p.slot % 5,
    fire: (index + p.slot) % 11 === 0,
    reload: p.ammo === 0,
  }
}
export async function watchFerry({
  n,
  origin,
  ca,
  code,
  key,
  seconds,
  pid,
  protocol = 2,
  finishRound = false,
  profiles,
}) {
  const gaps = histogram(),
    ping = histogram()
  let bytes = 0,
    frames = 0,
    ground = 0,
    missed = 0,
    attempt = 0,
    completed = 0,
    replies = 0,
    requests = 0,
    peak = 0,
    commands = 0
  const stride = n > 32 ? 8 : 6
  const now = () => performance.now()
  const start = now(),
    until = start + seconds * 1000
  let sample = start,
    progress = start + 60000
  const report = (final = false) =>
    console.log(
      JSON.stringify({
        final,
        protocol,
        clients: n,
        secondes: +((now() - start) / 1000).toFixed(2),
        manches: attempt,
        terminees: completed,
        trames: frames,
        sol: ground,
        commandes: commands,
        ecarts: missed,
        pings: requests,
        pongs: replies,
        pingP50: ping.quantile(0.5),
        pingP95: ping.quantile(0.95),
        intervalleP95: gaps.quantile(0.95),
        telecharges: bytes,
        rssServeurKio: peak || null,
      }),
    )
  while (now() < until) {
    attempt++
    const clients = [],
      slots = new Set(),
      games = new Set(),
      receipts = new Set()
    const round = now()
    let error
    try {
      for (let i = 0; i < n; ++i) {
        const ws = new WebSocket(origin.replace(/^https:/, 'wss:') + '/escouade', {
          origin,
          ca,
          handshakeTimeout: 15000,
        })
        clients.push(ws)
        const history = {}
        let lastSim,
          lastWall,
          index = 0,
          sentAt = 0
        ws.on('error', (e) => (error = e))
        ws.on('close', (code) => {
          if (!ws.completed && !error)
            error = Error(
              'Connexion interrompue en manche ' +
                attempt +
                ' · place ' +
                (ws.seat == null ? 'en attente' : ws.seat + 1) +
                ' · fermeture ' +
                code,
            )
        })
        ws.on('open', () =>
          ws.send(
            JSON.stringify({
              type: 'join',
              patch: protocol,
              profile: profiles?.[i].key,
              size: n,
              code,
              key,
              ferry: true,
              weapon: 'rifle',
            }),
          ),
        )
        ws.on('pong', (data) => {
          ping.add(now() - Number(data))
          replies++
        })
        ws.on('message', (raw) => {
          if (error || ws.readyState !== WebSocket.OPEN) return
          try {
            const m = JSON.parse(raw)
            if (profiles && m.type === 'profile') {
              const stats = m.stats,
                person = profiles[i]
              if (!stats?.id || stats.awaiting || (person.id && stats.id !== person.id))
                throw Error('Profil de qualification indisponible ou modifié')
              if (stats.games !== completed + Number(!!ws.slotAssigned))
                throw Error('Compteur de parties incohérent')
              person.id = stats.id
              ws.games = stats.games
              return
            }
            if (m.type === 'start') {
              if (profiles && ws.games !== completed) throw Error('Profil absent au départ')
              ws.slotAssigned = true
              games.add(m.session)
              slots.add(m.slot)
              ws.seat = m.slot
              return
            }
            if (m.type !== 'frame') return
            if (m.patch !== protocol) throw Error('Version de protocole inattendue')
            const wall = now(),
              s = m.state
            unpackFormation(s, history)
            if (s.player.slot !== ws.seat || games.size !== 1) throw Error('Changement de partie ou de place')
            if (lastWall != null) {
              gaps.add(wall - lastWall)
              missed += Math.max(0, Math.round(((s.time - lastSim) * 60) / stride) - 1)
            }
            frames++
            bytes += raw.length
            lastWall = ws.last = wall
            lastSim = s.time
            if (s.phase === 'ground') ground++
            if (s.outcome) {
              if (s.receipt !== [...games][0] + '/' + (ws.seat + 1))
                throw Error('Bilan manquant ou mal attribué')
              if (profiles && ws.games !== completed + 1) throw Error('Bilan du profil non réglé')
              receipts.add(s.receipt)
              ws.completed = true
              return
            }
            if (!sentAt || wall - sentAt > 900) {
              ws.ping(String(wall))
              sentAt = wall
              requests++
            }
            ws.send(JSON.stringify({ type: 'input', ...controls(s, index++) }))
            commands++
          } catch (e) {
            error = e
          }
        })
      }
      // Pour la qualification avec relève, laisser le service libérer le salon.
      while (now() < until || finishRound) {
        if (finishRound && now() - round > 180000) throw Error('Fin de manche non reçue')
        if (error) throw error
        if (
          clients.some(
            (c) => !c.completed && (c.readyState >= WebSocket.CLOSING || now() - (c.last ?? round) > 18000),
          )
        )
          throw Error('Client perdu ou état absent depuis 18 s')
        if (clients.every((c) => c.completed)) {
          if (receipts.size !== n || slots.size !== n) throw Error('Bilan incomplet')
          completed++
          break
        }
        if (now() > sample) {
          sample = now() + 1000
          if (pid && process.platform === 'linux') {
            const match = readFileSync('/proc/' + pid + '/status', 'utf8').match(/VmRSS:\s*(\d+)/)
            if (match) peak = Math.max(peak, +match[1])
          }
        }
        if (now() > progress) {
          report()
          progress += 60000
        }
        await wait(35)
      }
      if (!completed && slots.size !== n) throw Error('Le palier n’a pas pu être rempli')
    } catch (e) {
      report(true)
      throw e
    } finally {
      for (const c of clients) c.terminate()
    }
  }
  if (!ground || !replies) throw Error('Aucun état au sol ou réponse au ping')
  report(true)
  return completed
}
