import { workshops } from './outer-port.mjs'

// A door belongs to a geographic entrance, never to the session's cover ID.
const defaults = new Map(workshops.flatMap((b) => b.doors.map((d) => [key(d), !!d.open])))
function key(c) {
  return `${c.x},${c.z}`
}
export function legacyDoors(raw) {
  const changes = {}
  if (raw && typeof raw === 'object')
    for (const [k, v] of defaults) {
      if (typeof raw[k] === 'boolean' && raw[k] !== v) changes[k] = raw[k]
    }
  return changes
}
export function saveEntrances(base, g) {
  if (g.mode !== 'classic' || g.outcome !== 'extracted' || !g.garagesInstalled) return
  const updates = { ...base.entrances }
  for (const c of g.destructibles)
    if (c.kind === 'garage') {
      // The repair crew can replace torn shutters but leaves a breach open.
      updates[key(c)] = !c.hp || !!c.open
    }
  base.entrances = legacyDoors(updates)
}
export function restoreEntrances(base, g) {
  if (g.mode !== 'classic' || !base.entrances) return
  const states = legacyDoors(base.entrances)
  let n = 0
  for (const c of g.destructibles) {
    if (c.kind !== 'garage' || !Object.hasOwn(states, key(c))) continue
    if (!states[key(c)] && Math.hypot(g.player.x - c.x, g.player.z - c.z) < 2.1) continue
    c.open = states[key(c)]
    n++
  }
  if (!n) return
  g.coverVersion++
  g.events.push({ type: 'radio', text: `Ateliers · ${n} accès conservés depuis la dernière extraction` })
}
