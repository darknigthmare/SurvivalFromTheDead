// Une manche de qualification après la mesure continue. Aucun client
// n'envoie sa clé ni son profil au secours. Seul le ticket de relève y va.
import { randomBytes } from 'node:crypto'
import { setTimeout as wait } from 'node:timers/promises'
import { WebSocket } from 'ws'
import { unpackFormation } from '../src/team-patch.mjs'
import { controls } from './ferry-watch.mjs'

const endpoint = (origin) => origin.replace(/^https:/, 'wss:') + '/escouade'

export async function recoverFerry({ n, origin, backup, code, key, profiles, completed = 0, churn = false }) {
  if (
    ![16, 32, 64, 100].includes(n) ||
    ![origin, backup].every((u) => u?.startsWith('https://') && new URL(u).origin === u) ||
    origin === backup ||
    process.env.NODE_TLS_REJECT_UNAUTHORIZED === '0'
  )
    throw Error('Deux origines HTTPS vérifiées et un grand salon sont nécessaires.')
  const started = performance.now()
  let error, session
  const sockets = []
  const until = async (check, message, timeout = 20000) => {
    const deadline = performance.now() + timeout
    while (!check()) {
      if (error) throw error
      if (performance.now() >= deadline) throw Error(message)
      await wait(25)
    }
    if (error) throw error
  }
  function run(peer, retry = false, person, remote = !!peer) {
    const ws = new WebSocket(endpoint(remote ? backup : origin), { origin, handshakeTimeout: 15000 })
    sockets.push(ws)
    // En cours de manche le secours accepte uniquement le billet. Il ne
    // réémet le profil qu'au règlement. Conserver la référence de départ.
    ws.prior = peer?.stats
    const history = {}
    let index = 0
    ws.on('error', () => {
      if (!ws.cut) error = Error('Connexion de qualification interrompue')
    })
    ws.on('open', () => {
      ws.send(
        JSON.stringify(
          peer
            ? { type: 'join', patch: 2, resume: remote ? peer.ticket : peer.local }
            : {
                type: 'join',
                patch: 2,
                key,
                code,
                profile: person?.key ?? randomBytes(32).toString('hex'),
                size: n,
                ferry: true,
                weapon: 'rifle',
              },
        ),
      )
    })
    ws.on('message', (raw) => {
      if (error || ws.readyState !== WebSocket.OPEN) return
      try {
        const message = JSON.parse(raw)
        if (message.type === 'profile') {
          if (!message.stats || message.stats.awaiting) throw Error('Profil sans règlement confirmé')
          if (person && person.id !== message.stats.id)
            throw Error('Identité du profil perdue avant la relève')
          ws.stats = message.stats
        }
        if (message.type === 'standby') {
          if (message.endpoint !== endpoint(backup) || !message.ticket || !message.shared)
            throw Error('Secours inattendu ou registre absent')
          ws.ticket = message.ticket
        }
        if (message.type === 'start') {
          session ??= message.session
          if (session !== message.session || (remote && message.slot !== peer.slot))
            throw Error('Place ou manche modifiée')
          ws.slot = message.slot
          ws.local = message.ticket
          if (peer && ws.slot !== peer.slot) throw Error('Changement de siège après la reconnexion')
        }
        if (message.type !== 'frame') return
        const s = message.state
        if (!retry) {
          if (message.patch !== 2) throw Error('Trame différentielle attendue')
          unpackFormation(s, history)
          if (s.player.slot !== ws.slot) throw Error('Confusion de place')
          ws.first ??= s.time
          ws.received ??= performance.now()
          ws.time = s.time
          ws.ground = s.phase === 'ground'
        }
        if (s.outcome) {
          const seat = retry ? peer.slot : ws.slot
          if (!remote || s.receipt !== session + '/' + (seat + 1) || s.player.slot !== seat || ws.receipt)
            throw Error('Reçu incohérent')
          if (
            ws.stats?.id !== peer.stats?.id ||
            ws.stats?.games !== completed + 1 ||
            (retry && JSON.stringify(ws.stats) !== JSON.stringify(peer.stats))
          )
            throw Error(
              'Règlement divergent · place ' +
                (seat + 1) +
                ' · compteur ' +
                (ws.stats?.games ?? 'absent') +
                ' · identité ' +
                (ws.stats?.id === peer.stats?.id ? 'vérifiée' : 'incohérente'),
            )
          ws.receipt = s.receipt
          return
        }
        if (retry) throw Error('Le reçu a ouvert une seconde partie')
        ws.send(JSON.stringify({ type: 'input', ...controls(s, index++) }))
      } catch (e) {
        error = e
      }
    })
    return ws
  }
  // Deux incidents distincts de la perte d'hôte. Le premier groupe doit
  // récupérer son billet de relève depuis une nouvelle connexion au principal.
  // Le deuxième reprend sur le serveur promu, avant le règlement de fin.
  async function reconnect(group, remote) {
    if (!churn) return
    const start = performance.now()
    const cut = []
    for (const [index, s] of group.entries()) {
      if (s.slot % 4 !== (remote ? 1 : 0)) continue
      cut.push({ index, s })
      s.cut = true
      s.terminate()
    }
    await until(
      () => cut.every(({ s }) => s.readyState === WebSocket.CLOSED),
      'Fermeture de la vague incomplète',
    )
    await wait(350)
    for (const { index, s } of cut) {
      const next = run(
        { slot: s.slot, ticket: s.local, local: s.local, stats: s.stats ?? s.prior },
        false,
        null,
        remote,
      )
      if (!remote) next.stats = s.stats
      group[index] = next
    }
    await until(
      () => cut.every(({ index }) => group[index].received && (remote || group[index].ticket)),
      'Reconnexion après coupure individuelle incomplète',
      12000,
    )
    for (const { s, index } of cut) {
      const current = group[index]
      if (current.local !== s.local || (!remote && current.ticket !== s.ticket) || current.first < s.time)
        throw Error('Billet ou chronologie perdus pendant la reconnexion')
    }
    return { places: cut.length, delaiMs: Math.round(performance.now() - start) }
  }
  try {
    const before = Array.from({ length: n }, (_, i) => run(null, false, profiles?.[i]))
    await until(
      () => before.every((c) => c.ground && c.ticket && c.stats?.games === completed && c.time > 8),
      'Synchronisation incomplète',
      50000,
    )
    if (new Set(before.map((c) => c.slot)).size !== n || new Set(before.map((c) => c.ticket)).size !== n)
      throw Error('Place ou ticket manquant')
    const principal = await reconnect(before, false)
    for (const c of before) c.cut = true
    const signal = performance.now()
    console.log(
      'RELÈVE PRÊTE · Tapez B puis Entrée sur le principal, ou utilisez la commande de relève Docker.',
    )
    await until(
      () => before.every((c) => c.readyState === WebSocket.CLOSED),
      'Serveur principal toujours actif',
      22000,
    )
    const closed = performance.now()
    await untilRole(backup, 'active')
    const after = before.map((c) => run(c))
    await until(() => after.every((c) => c.received), 'Impossible de reprendre toutes les places')
    const recovered = Math.max(...after.map((c) => c.received)) - closed
    const gap = Math.max(...after.map((c, i) => Math.abs(c.first - before[i].time)))
    if (gap > 3) throw Error('Horloge de relève décalée de plus de trois secondes')
    const secours = await reconnect(after, true)
    await until(
      () => after.every((c) => c.receipt && c.readyState === WebSocket.CLOSED),
      'Bilans non délivrés',
      150000,
    )
    if (new Set(after.map((c) => c.receipt)).size !== n) throw Error('Reçu répété')
    const again = after.map((c, i) => run({ ticket: before[i].ticket, slot: c.slot, stats: c.stats }, true))
    await until(
      () => again.every((c) => c.receipt && c.readyState === WebSocket.CLOSED),
      'Rejeu du reçu non confirmé',
    )
    if (!again.every((c, i) => c.receipt === after[i].receipt)) throw Error('Reçu modifié au rejeu')
    console.log(
      JSON.stringify({
        clients: n,
        releve: true,
        principal,
        secours,
        secondes: +((performance.now() - started) / 1000).toFixed(2),
        arretMs: Math.round(closed - signal),
        reconnexionMs: Math.round(recovered),
        ecartSimuleMs: Math.round(gap * 1000),
        recus: after.length,
        relus: again.length,
        games: completed + 1,
      }),
    )
  } finally {
    for (const c of sockets) c.terminate()
  }
}

async function untilRole(backup, role) {
  const deadline = performance.now() + 10000
  while (performance.now() < deadline) {
    const res = await fetch(backup + '/sante', { redirect: 'error', signal: AbortSignal.timeout(3500) })
    const status = res.ok && (await res.json())
    if (
      ['0.14', '0.15', '0.16', '0.17', '0.18', '0.19', '0.20', '0.21', '0.22', '0.23', '0.24'].includes(status.version) &&
      status.ready &&
      status.ledger &&
      status.role === role
    )
      return
    await wait(200)
  }
  throw Error('Secours ou registre indisponible')
}
export async function checkFerryPair(origin, backup, status) {
  if (
    !backup?.startsWith('https://') ||
    new URL(backup).origin !== backup ||
    backup === origin ||
    !status.paired ||
    !status.ledger ||
    !['0.14', '0.15', '0.16', '0.17', '0.18', '0.19', '0.20', '0.21', '0.22', '0.23', '0.24'].includes(status.version)
  )
    throw Error('Deux origines HTTPS jumelées avec registre partagé sont nécessaires.')
  await untilRole(backup, 'standby')
}
