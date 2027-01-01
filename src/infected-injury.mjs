import { clamp } from './sim-space.mjs'

// A hit on an insert is only a visible impulse. It must not be interpreted
// as damage by hits, delayed dismemberment or the melee interruption logic.
export function deflect(g, a, source, zone, amount) {
  const phi = Math.atan2(source.x - a.x, source.z - a.z) - a.yaw
  a.deflect = {
    time: g.time,
    head: zone === 'helmet',
    side: Math.sin(phi),
    front: -Math.cos(phi),
    force: clamp(amount / (a.kind === 'brute' ? 92 : 54), 0.12, 1),
  }
}

// Track limbs separately from the transient impact mark. The arm behind a
// new chest wound can still be weak on the next committed strike.
export function recordInjury(g, a, amount) {
  const mark = a.impact
  if (!(amount > 0) || !mark || a.hp <= amount) return
  const side = mark.side < 0 ? 'L' : 'R'
  const part = mark.region
  const wounds = (a.injuries ??= {})
  if (part === 'leg' || part === 'arm') {
    const key = part + side
    wounds[key] = Math.min(1, (wounds[key] || 0) + amount / (a.kind === 'brute' ? 64 : 32))
    if (
      part === 'leg' &&
      !a.crawling &&
      !a.rest &&
      !a.vault &&
      !a.sleep &&
      !a.flight &&
      a.speed > 2.95 &&
      wounds[key] > 0.44
    ) {
      stumble(g, a, side === 'L' ? -1 : 1)
    }
  } else wounds[part] = Math.min(1, (wounds[part] || 0) + amount / (a.kind === 'brute' ? 145 : 65))
}

export function stumble(g, a, side, stairs = false) {
  if (a.stumble || a.rest || a.crawl || a.dead || a.kind === 'rival') return
  a.stumble = { at: g.time, side, standing: a.height, duration: stairs ? 1.18 : 0.81 }
  a.windup = a.dash = a.dashUntil = 0
  a.strikeTarget = null
  a.cooldown = Math.max(a.cooldown, a.stumble.duration + 0.25)
  g.events.push({ type: 'growl', x: a.x, y: a.y + 0.48, z: a.z })
}
export function recoverFooting(g, a) {
  if (!a.stumble) return false
  const q = a.stumble
  const t = clamp((g.time - q.at) / q.duration, 0, 1)
  if (t >= 1 || a.crawling) {
    if (!a.crawling) a.height = q.standing
    delete a.stumble
    a.think = 0
    return false
  }
  const flex = Math.min(1, t / 0.31, (1 - t) / 0.55)
  a.height = q.standing * (1 - 0.37 * flex * flex * (3 - 2 * flex))
  a.speed = 0
  return true
}

// Crossing the broken panel, not hearing it, triggers the slip. Sweep
// the centre across the opening; no collision or free damage outside it.
export function crossPane(g, a, panes, x, z) {
  if (
    a.kind === 'rival' ||
    a.rest ||
    a.crawling ||
    a.windup ||
    a.stumble ||
    !(a.speed > 2.65 || (a.limp && a.speed > 0.57))
  )
    return
  for (const c of panes) {
    if (a.lastPane === c.id && a.paneAt === c.brokenAt) continue
    const front = c.w > c.d
    const start = front ? z - c.z : x - c.x
    const end = front ? a.z - c.z : a.x - c.x
    if (start * end > 0 || end === start) continue
    const t = start / (start - end)
    const offset = front ? x + (a.x - x) * t - c.x : z + (a.z - z) * t - c.z
    if (Math.abs(offset) > Math.max(c.w, c.d) / 2 - 0.05) continue
    a.lastPane = c.id
    a.paneAt = c.brokenAt
    stumble(g, a, offset > 0 ? 1 : -1)
    return
  }
}

export function strikingArm(a) {
  if (a.lost & 1) return 1
  if (a.lost & 2) return -1
  const l = a.injuries?.armL || 0,
    r = a.injuries?.armR || 0
  if (Math.abs(l - r) > 0.15) return l > r ? 1 : -1
  return Math.sin(a.id * 1.91) > 0.03 ? 1 : -1
}

export function gripLoss(a) {
  if (!a.injuries) return 0
  return Math.min(
    0.38,
    (a.injuries[strikingArm(a) > 0 ? 'armR' : 'armL'] || 0) * 0.32 + (a.injuries.torso || 0) * 0.078,
  )
}
