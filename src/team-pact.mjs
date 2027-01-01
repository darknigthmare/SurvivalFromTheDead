import { clear, distance } from './sim-space.mjs'
import { spawnPack } from './sim-actors.mjs'

export const treatyStations = [
  { x: -6.45, z: -80.2, name: 'Remnants', side: 1 },
  { x: 6.45, z: -80.2, name: 'Meridian', side: 2 },
]
const confirmWindow = 4
const debounce = 0.32
export function newPact() {
  return {
    state: 'idle',
    side: 0,
    until: 0,
    signers: [null, null],
    confirmBy: null,
    confirmUntil: 0,
    brokenBy: null,
    barredUntil: 0,
  }
}
const announce = (g, text, type = 'radio') => g.events.push({ type, text })
const left = (g, until) => Math.max(0, Math.ceil(until - g.time))
export const underPact = (p) => p?.state === 'live' || p?.state === 'warning'
export function pactClock(g) {
  const pact = (g.duel.pact ??= newPact())
  if (g.wings || g.outcome || pact.state === 'idle') return
  const p = g.squad[pact.confirmBy]
  if (
    pact.confirmBy != null &&
    (!p?.hp ||
      p.left ||
      p.disconnected ||
      g.time >= pact.confirmUntil ||
      distance(p, treatyStations[p.side - 1]) > 2.65)
  ) {
    pact.confirmBy = null
    pact.confirmUntil = 0
  }
  if (pact.state === 'offer') {
    const from = g.squad[pact.signers[pact.side - 1]]
    if (!from?.hp || from.left || from.disconnected) {
      Object.assign(pact, newPact(), { state: 'cooldown', until: g.time + 3 })
      announce(g, 'Pacte annulé · Émetteur hors ligne')
      return
    }
  }
  if (g.time + 1e-8 < pact.until) return
  if (pact.state === 'cooldown') return Object.assign(pact, newPact())
  const offer = pact.state === 'offer',
    breach = pact.state === 'warning'
  if (breach) {
    pact.barredUntil = g.time + 6
    const station = treatyStations[pact.side - 1]
    g.noise = { x: station.x, z: station.z + 1, until: g.time + 8 }
    spawnPack(g, 4, { x: station.x, z: station.z + 5 }, 14)
    announce(g, 'Pacte rompu · J' + (pact.brokenBy + 1) + ' interdit à bord pendant 6 s', 'siren')
  } else
    announce(g, offer ? 'Offre de trêve expirée' : 'Fin de la trêve · Feu libre', offer ? 'radio' : 'call')
  pact.state = 'cooldown'
  pact.until = g.time + (offer ? 3 : 20)
  pact.confirmBy = null
  pact.confirmUntil = 0
}
export function pactAction(g, p, input) {
  if (g.wings || p.left || !p.hp || p.disconnected || p.y > 0.34 || p.parkour?.busy) return false
  const station = treatyStations.find((s) => distance(p, s) <= 2.65)
  if (!station || !clear(p, station, 1.53, 1.5, 0, g)) return false
  const pact = (g.duel.pact ??= newPact())
  const seconds = left(g, pact.until) + ' s'
  const own = station.side === p.side
  const armed = pact.confirmBy === p.slot && g.time < pact.confirmUntil
  const text = !own
    ? 'Borne ' + station.name + ' · Camp adverse'
    : pact.state === 'cooldown'
      ? 'Radio indisponible · ' + seconds
      : pact.state === 'warning'
        ? 'Rupture dans ' + seconds
        : pact.state === 'live' && pact.until - g.time <= 3
          ? 'Fin de trêve dans ' + seconds
          : pact.state === 'live'
            ? armed
              ? 'Confirmer la rupture · Alarme et pénalité'
              : 'Rompre la trêve · Confirmer en deux pressions'
            : pact.state === 'offer'
              ? pact.side === p.side
                ? (pact.signers[p.side - 1] === p.slot ? 'Retirer l’offre · ' : 'En attente · ') + seconds
                : 'Accepter la trêve de 22 s · ' + seconds
              : 'Proposer une trêve de 22 s'
  g.prompt = { action: 'use', text }
  if (!own || !input.use || pact.state === 'cooldown' || pact.state === 'warning') return true
  if (pact.state === 'live') {
    if (pact.until - g.time <= 3) return true
    if (!armed) {
      // Une seule confirmation à la fois sur les deux postes.
      if (pact.confirmBy != null) return true
      pact.confirmBy = p.slot
      pact.confirmUntil = g.time + confirmWindow
      g.events.push({
        slot: p.slot,
        type: 'radio',
        text: 'Confirmer sous 4 s · Alarme et embarquement bloqué 6 s',
      })
    } else if (g.time < pact.confirmUntil - confirmWindow + debounce) {
      // Une impulsion dupliquée au même pas ne vaut pas confirmation.
      return true
    } else {
      pact.state = 'warning'
      pact.confirmBy = null
      pact.confirmUntil = 0
      pact.brokenBy = p.slot
      pact.side = p.side
      pact.until = g.time + 3
      announce(g, 'J' + (p.slot + 1) + ' révoque le pacte · Reprise du tir dans 3 s', 'siren')
    }
    return true
  }
  if (pact.state === 'offer' && pact.side === p.side) {
    if (pact.signers[p.side - 1] !== p.slot || g.time < pact.until - 12 + debounce) return true
    Object.assign(pact, newPact(), { state: 'cooldown', until: g.time + 3 })
    announce(g, 'Offre retirée par J' + (p.slot + 1))
    return true
  }
  pact.signers[p.side - 1] = p.slot
  if (pact.state === 'offer') {
    pact.state = 'live'
    pact.until = g.time + 22
    pact.side = 0
    announce(
      g,
      'Trêve de 22 s · J' +
        (pact.signers[0] + 1) +
        ' et J' +
        (pact.signers[1] + 1) +
        ' · Surveillez la horde',
      'call',
    )
  } else {
    pact.state = 'offer'
    pact.side = p.side
    pact.until = g.time + 12
    announce(g, station.name + ' propose une trêve · Répondez à votre borne sous 12 s')
  }
  return true
}
export function pactLabel(g) {
  const pact = g.duel.pact
  if (!pact) return ''
  if (pact.state === 'offer')
    return (g.player.side === pact.side ? 'Offre' : 'Trêve ?') + ' ' + left(g, pact.until) + ' s'
  if (pact.state === 'live') return 'Trêve ' + left(g, pact.until) + ' s'
  if (pact.state === 'warning') return 'Rupture ' + left(g, pact.until) + ' s'
  if (pact.brokenBy === g.player.slot && pact.barredUntil > g.time)
    return 'Exclu ' + left(g, pact.barredUntil) + ' s'
  return ''
}
