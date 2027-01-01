export const voiceRate = 16000
export const voiceFrames = 640
export const voiceBytes = voiceFrames * 2 + 2
export const voiceRange = 26

// Trame mono PCM 16 bits, 40 ms. Le serveur impose identité, salon et portée.
export function routeVoice({ room, seat }, data, now) {
  if (
    !room.invited ||
    !room.g ||
    room.g.outcome ||
    !seat.voice ||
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
    if (room.g.assault && actor.side !== ally.side) continue
    if (!data[0] && Math.hypot(actor.x - ally.x, actor.y - ally.y, actor.z - ally.z) > voiceRange) continue
    other.peer.send(data, { binary: true })
  }
}
