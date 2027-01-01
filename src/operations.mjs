// Le format et le vol sont indépendants du vote de destination.
// Les anciens salons et les duels utilisent toujours le port.
export const operationName = (value) =>
  ['bunker', 'alps', 'paris', 'nyc', 'monaco', 'tokyo'].includes(value) ? value : 'port'
export const atCustoms = (g) => g?.mode === 'bunker' || (g?.mode === 'coop' && g.operation === 'bunker')
export function operationVote(seats, assault = false) {
  if (assault) return 'port'
  const counts = new Map()
  for (const seat of seats) {
    const op = operationName(seat.operation)
    counts.set(op, (counts.get(op) ?? 0) + 1)
  }
  let winner = 'port',
    best = 0
  for (const [op, votes] of counts)
    if (votes > best) {
      best = votes
      winner = op
    }
  return winner
}

// Répartir uniquement la prime d’objectif. Les crédits et les objets d'une
// caisse restent attribués à l'équipier qui l'a ouverte.
export function divideReward(g, total) {
  const active = g.squad.filter((p) => !p.left)
  for (const [index, p] of active.entries()) {
    const share = Math.floor(total / active.length) + Number(index < total % active.length)
    p.loot += share
    g.events.push({ type: 'loot', text: 'Prime d’équipe · +' + share + ' CR', slot: p.slot })
  }
}

export function regroup(ride, crew, eligible) {
  ride.ready = crew.filter(eligible).length
  ride.total = crew.length
  if (ride.ready === ride.total) return true
  ride.progress = 0
  return false
}
export function assembly(ride) {
  if (ride?.ready < ride?.total)
    return 'Regroupement · ' + (ride.exit.code ?? ride.exit.name) + ' · ' + ride.ready + '/' + ride.total
}
