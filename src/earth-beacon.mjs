import { localFix, survey } from './earth-control.mjs'

// A squad can always see its proposed rendezvous. Each player opts in to
// navigation. The sequence prevents a stale confirmation from moving a mark.
export function readBeacon(raw) {
  if (!Number.isSafeInteger(raw?.seq) || raw.seq < 0 || raw.seq > 1e8) return
  const { act, seq, lat, lon } = raw
  if (['accept', 'clear', 'leave'].includes(act)) return { act, seq }
  if (
    act === 'pin' &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
  )
    return { act, seq, lat, lon }
}
export function rendezvous(g, p, raw) {
  const b = readBeacon(raw)
  if (
    !b ||
    g.phase !== 'earth' ||
    (g.operation !== 'monaco' && g.manhattan?.room !== 'street') ||
    !p.hp ||
    p.disconnected ||
    p.left ||
    p.down ||
    !g.squad?.includes(p)
  )
    return false
  const q = g.earth,
    m = q.mark
  if (b.seq !== (q.seq ?? 0) || p.nextBeacon > g.time) return false
  if (b.act === 'pin') {
    const map = g.baseSpace
    const pt = localFix(map.city, b.lat, b.lon)
    if (!pt) return false
    const at = map.street(pt.x, pt.z)
    q.mark = { x: at.x, z: at.z, owner: p.slot, accepted: [p.slot], ...survey(map.city, at.x, at.z) }
    q.seq = b.seq + 1
    g.events.push({ type: 'radio', text: `J${p.slot + 1} · Point G proposé · M pour accepter` })
  } else {
    if (!m) return false
    if (b.act === 'clear') {
      if (p.slot !== m.owner && !g.squad[m.owner]?.left && !g.squad[m.owner]?.disconnected) return false
      delete q.mark
      q.seq = b.seq + 1
    } else if (b.act === 'accept') {
      if (!m.accepted.includes(p.slot)) m.accepted.push(p.slot)
    } else m.accepted = m.accepted.filter((k) => k !== p.slot)
  }
  p.nextBeacon = g.time + 0.65
  return true
}
