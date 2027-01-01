export const voiceRate = 16000
export const voiceFrames = 640
export const voiceBytes = voiceFrames * 2 + 2
export const voiceRange = 26

// Position zéro pour l'ensemble du salon, puis une position par numéro J.
// Bit 0 pour la proximité, bit 1 pour la radio. Le filtre appartient au destinataire.
export function readVoiceRules(values, players = 100) {
  if (
    !Array.isArray(values) ||
    values.length < 1 ||
    values.length > players + 1 ||
    !values.every((n) => Number.isInteger(n) && n >= 0 && n <= 3)
  )
    return
  return values.slice()
}
export function suppressed(rules, slot, radio) {
  return !!(((rules?.[0] ?? 0) | (rules?.[slot + 1] ?? 0)) & (radio ? 2 : 1))
}

// Trame mono PCM 16 bits, 40 ms. Le serveur impose identité, salon et portée.
export function routeVoice({ room, seat }, data, now) {
  if (
    !room.invited ||
    !room.g ||
    room.g.outcome ||
    !seat.voice ||
    seat.listenOnly ||
    data.length !== voiceBytes ||
    (data[0] !== 0 && data[0] !== 1)
  )
    return
  const actor = room.g.squad[seat.slot]
  if (!actor || actor.left || actor.disconnected) return
  if (!(now < seat.voiceWindow)) {
    seat.voiceWindow = now + 1000
    seat.voiceCount = 0
  }
  if (++seat.voiceCount > 30) return
  data[1] = seat.slot
  for (const other of room.seats) {
    if (!other.voice || other === seat || other.peer?.readyState !== 1 || other.peer.bufferedAmount > 65536)
      continue
    const ally = room.g.squad[other.slot]
    if (!ally || ally.disconnected || ally.left) continue
    if (suppressed(other.voiceRules, seat.slot, data[0])) continue
    if (room.g.assault && actor.side !== ally.side) continue
    if (!data[0] && Math.hypot(actor.x - ally.x, actor.y - ally.y, actor.z - ally.z) > voiceRange) continue
    other.peer.send(data, { binary: true })
  }
}
