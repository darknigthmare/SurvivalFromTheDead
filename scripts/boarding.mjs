// Les clients 0.10 confirment la première image du refuge et de la soute.
// Un ancien client ou un relais déjà en vol ne bloque jamais la partie.
export function boardingWait(room, now) {
  const g = room.g,
    stage = g.phase
  if (!['refuge', 'plane'].includes(stage) || g.outcome) return false
  if (stage !== room.scene?.stage) {
    const pending = new Set()
    const until = now + 30000
    if (g.phaseTime === 0)
      for (const seat of room.seats) {
        if (!seat.syncScenes || !seat.peer) continue
        pending.add(seat)
        seat.peer.renderUntil = until
      }
    room.scene = { stage, until, pending }
  }
  const { pending, until } = room.scene
  for (const seat of pending) {
    if (now >= until || !seat.peer) {
      pending.delete(seat)
      if (seat.peer) seat.peer.renderUntil = 0
    }
  }
  return pending.size > 0
}
export function readyForScene(room, seat, stage) {
  const scene = room.scene
  if (!scene || scene.stage !== stage || !scene.pending.delete(seat)) return false
  if (seat.peer) {
    seat.peer.renderUntil = 0
    seat.peer.responded = true
  }
  return true
}
