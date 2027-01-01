// Décaler les abonnés sur les pas de simulation évite de saturer la
// même tranche du transport TLS. Chaque place conserve exactement son
// ancienne fréquence et reçoit chaque événement une fois. Les signaux de
// préparation et la dernière trame partent vers tous en même temps.
export function planBroadcast(room, frame, warming, ended) {
  const stride = warming ? 15 : room.size > 32 ? 8 : room.size > 8 ? 6 : 4
  const count = room.size > 32 ? 4 : room.size > 8 ? 2 : 1
  const interval = warming ? stride : stride / count
  if (!ended && frame % interval !== 0) return null
  const all = warming || ended || count === 1
  const index = all ? -1 : (frame / interval) % count
  return { index, count }
}
export function eventBatch(room, plan, events) {
  if (plan.count === 1) return { eventsAt: () => events, finish: () => {} }
  const pending = (room.outbox ??= Array.from({ length: plan.count }, () => []))
  if (events.length) for (const queue of pending) for (const event of events) queue.push(event)
  return {
    eventsAt(slot) {
      // Deux places successives appartiennent aux deux camps différents.
      const i = (slot >> 1) % plan.count
      return plan.index === -1 || i === plan.index ? pending[i] : null
    },
    finish() {
      if (plan.index === -1) for (const queue of pending) queue.length = 0
      else pending[plan.index].length = 0
    },
  }
}

// Preserve the two aircraft and the 112 m interest radius of opposing squads.
// A suppressed shot can be heard close by without sharing the full ray.
export function sharedShot(g, slot, e) {
  const listener = g.squad[slot]
  const source = g.squad[e.slot]
  if (!source || (e.wing && e.wing !== listener.side)) return
  const enemy = g.duel && source.side !== listener.side
  const [x, y, z] = e.path ?? [source.x, source.y + 1.4, source.z]
  if (enemy && (source.airborne || listener.airborne)) return
  const range = e.quiet ? 52 * e.quiet : 112
  if (Math.hypot(x - listener.x, z - listener.z) > range) return
  return {
    type: enemy ? 'enemyShot' : 'allyShot',
    x,
    y,
    z,
    quiet: e.quiet,
    path: enemy && e.quiet ? undefined : e.path,
  }
}
