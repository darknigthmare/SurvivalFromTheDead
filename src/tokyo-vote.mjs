// Le vote n'existe qu'en voiture et utilise le numéro de place du serveur.
// Aucune destination ni appartenance au groupe n'est lue dans un paquet client.
export function castRailVote(g, code) {
  const r = g.tokyo.journey,
    p = g.player
  if (!r.votes || r.stage !== 'choice' || p.disconnected || p.left || !p.hp || p.carryPose || p.reviving)
    return
  const same = r.votes[p.slot] === code
  r.votes[p.slot] = same ? null : code
  r.confirm = 0
  g.events.push({
    type: 'radio',
    text:
      'J' + (p.slot + 1) + (same ? ' retire son vote' : ' choisit ' + (code === 'R' ? 'Kiri' : 'le triage')),
  })
}

export function countRailVotes(g, dt) {
  const r = g.tokyo.journey
  const crew = g.squad.filter((p) => !p.left)
  const box = (r.ballot = { R: 0, S: 0, total: crew.length, waiting: [] })
  for (const p of crew) {
    const vote = r.votes[p.slot]
    if (vote) box[vote]++
    if (!vote || p.disconnected || !p.hp || p.carryPose) box.waiting.push(p.slot)
  }
  // La trêve de deux secondes laisse au dernier votant le temps de
  // corriger son choix. À égalité on choisit le quai protégé.
  if (box.waiting.length) {
    r.confirm = 0
    return
  }
  box.winner = box.S > box.R ? 'S' : 'R'
  r.confirm = Math.min(1, r.confirm + dt / 2)
  if (r.confirm >= 1 - 1e-8) {
    r.confirm = 1
    return box.winner
  }
}

export function railVoteLabel(r) {
  const b = r.ballot
  if (!b) return 'Vote · Refuge R ou triage S'
  const count = 'R ' + b.R + ' · S ' + b.S
  if (b.waiting.length) return count + ' · Attente ' + b.waiting.map((slot) => 'J' + (slot + 1)).join(' ')
  return (
    count +
    ' · ' +
    (b.R === b.S ? 'Égalité · ' : '') +
    b.winner +
    ' dans ' +
    Math.ceil(2 * (1 - r.confirm)) +
    ' s'
  )
}
