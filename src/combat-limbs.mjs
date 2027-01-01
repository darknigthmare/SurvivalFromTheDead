// The same side convention is used for impacts and for the rig's local X.
// Low bits are the two forearms, then two shins. The head is bit 4.
export const headBit = 16
export const limbBit = (part, side) =>
  part === 'head' ? headBit : part === 'arm' ? (side < 0 ? 1 : 2) : part === 'leg' ? (side < 0 ? 4 : 8) : 0
function lateral(a, point) {
  return (point.x - a.x) * Math.cos(a.yaw) - (point.z - a.z) * Math.sin(a.yaw)
}

export function missingAt(a, point) {
  const y = (point.y - a.y) / a.height,
    x = lateral(a, point)
  if (y < 0.26 && (a.lost & 12) !== 12) return (a.lost & limbBit('leg', x < 0 ? -1 : 1)) !== 0
  return y > 0.42 && y < 0.668 && Math.abs(x) > 0.19 && (a.lost & limbBit('arm', x < 0 ? -1 : 1)) !== 0
}

export function hitLimb(g, a, point, amount) {
  const mark = a.impact
  const y = (point.y - a.y) / a.height
  const x = lateral(a, point)
  mark.side = x < 0 ? -1 : 1
  const part = mark.region,
    bit = limbBit(part, mark.side)
  const heavy = a.kind === 'brute'
  const force = Math.min(1, amount / (heavy ? 72 : 38))
  mark.force = force
  const recoil = (heavy ? 1.18 : 2.55) * force
  a.pushX = (a.pushX || 0) * 0.5 + recoil * mark.x
  a.pushZ = (a.pushZ || 0) * 0.5 + recoil * mark.z
  // Only damage that went through the armour counts, never plated hits.
  if (a.crawl > 0.85 && part !== 'head') return
  if (!bit || a.lost & bit || amount < 6) return
  if (part === 'head') {
    if (a.hp > amount || amount < 50) return
  } else {
    if ((part === 'leg' && y > 0.36) || (part === 'arm' && y > 0.726)) return
    const tissue = (a.tissue ??= {})
    tissue[bit] = (tissue[bit] || 0) + amount
    if (tissue[bit] < (heavy ? 64 : 32)) return
  }
  a.lost = (a.lost || 0) | bit
  a.severAt = g.time
  a.sever = bit
  if (part === 'arm') a.damage = Math.max(2, Math.round(a.damage * 0.6))
  if (part === 'leg') {
    a.pace *= 0.64
    a.dash = 0
    a.dashUntil = 0
  }
  if (!a.crawling && ((a.lost & 12) === 12 || (a.lost & 12 && a.lost & 3))) {
    a.crawling = true
    a.crawl = 0
    a.height = a.kneeHeight = (a.bunk?.top ?? a.height) * 0.79
    a.dash = a.dashUntil = a.sleep = 0
    a.reachHeight = 0
    if (a.rest) {
      a.rest = undefined
      a.bunk = null
      a.y = 0
    }
    a.pace = Math.min(0.91, a.pace)
  }
  a.cooldown = Math.max(a.cooldown, 0.31)
  g.events.push({
    type: 'sever',
    kind: a.kind,
    floor: a.y,
    id: a.id,
    region: part,
    side: mark.side,
    ...point,
  })
}
