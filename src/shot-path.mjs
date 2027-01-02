import { clear } from './sim-space.mjs'
import { shoulder } from './lean.mjs'
import { eyeLine, low } from './stance.mjs'
import { grade } from './alps-layout.mjs'

// A volley is attached to the existing sound event. Positions are metres,
// quantized only for display. One origin is shared by all the pellets.
const mm = (v) => Math.round(v * 1000) / 1000
export function reportShot(g, gun) {
  const p = shoulder(g.player)
  const e = { type: 'shot', path: [mm(p.x), mm(p.y + eyeLine(p)), mm(p.z)] }
  if (gun?.silent || gun?.muzzle === 1 || gun?.muzzle === 4) e.quiet = gun.radius
  g.events.push(e)
  return e
}
function end(e, v, kind) {
  e.path.push(mm(v.x), mm(v.y), mm(v.z), kind)
}

function miss(g, a, yaw, pitch, range) {
  const sx = -Math.sin(yaw),
    sz = -Math.cos(yaw),
    slope = Math.tan(pitch)
  const pos = { x: 0, y: 0, z: 0 }
  const at = (d) => {
    pos.x = a.x + sx * d
    pos.z = a.z + sz * d
    pos.y = a.y + slope * d
    return pos
  }
  const visible = (d) => {
    const b = at(d)
    if (g.phase === 'refuge') {
      const gallery = b.z < -5.25
      if (gallery) {
        const entrance = (-5.25 - a.z) / sz
        if (
          entrance < 0 ||
          Math.abs(a.x + sx * entrance) > 3.41 ||
          a.y + slope * entrance < 0.95 ||
          a.y + slope * entrance > 3.12
        )
          return false
      }
      return b.y > 0.02 && b.y < 3.6 && b.z >= -14.4 && b.z < 8 && Math.abs(b.x) < (gallery ? 3.7 : 8)
    }
    if (g.phase === 'plane' && b.y > (g.flight ? 2.36 : 2.68)) return false
    if (g.phase === 'alps') {
      if (b.y <= grade(b.z)) return false
      if (a.z < -16 !== b.z < -16 && a.y + (slope * (-16 - a.z)) / sz <= 8) return false
    } else if (b.y <= (g.earth ? (g.baseSpace?.ground?.(b.x, b.z) ?? 0) : 0)) return false
    // Dynamic panels and vehicles have already been resolved. Re-testing
    // them would cut a successful penetration off at the first pane.
    return clear(
      a,
      b,
      a.y,
      b.y,
      0,
      g.phase === 'ground' && g.destructibles?.length ? { baseSpace: g.baseSpace } : g,
    )
  }
  const hi0 = Math.min(range, 160 / Math.max(1, Math.abs(slope)))
  if (visible(hi0)) return { impact: pos, kind: 0 }
  let l = 0,
    h = hi0
  for (let i = 0; i < 14; i++) {
    const d = (l + h) * 0.5
    if (visible(d)) l = d
    else h = d
  }
  return { impact: at(l), kind: 1 }
}
export function shotEnd(g, e, yaw, pitch, range, contact) {
  if (contact?.impact) {
    const type = contact.paper
      ? 4
      : contact.hit
        ? 3
        : contact.vehicle || contact.fixture || ['shutter', 'garage', 'barrel'].includes(contact.cover?.kind)
          ? 2
          : 1
    end(e, contact.impact, type)
  } else {
    const [x, y, z] = e.path
    const { impact, kind } = miss(g, { x, y, z }, yaw, pitch, range)
    end(e, impact, kind)
  }
}

export function rivalShot(a, target, hit, impact) {
  const from = (a.y ?? 0) + 1.35
  const e = { type: 'enemyShot', x: a.x, z: a.z, path: [mm(a.x), mm(from), mm(a.z)] }
  if (hit) end(e, impact ?? { x: target.x, y: target.y + 1.23 - 0.42 * low(target), z: target.z }, 3)
  else {
    // Do not advance the simulation RNG for a cosmetic miss.
    const dx = target.x - a.x,
      dz = target.z - a.z
    const side = ((a.id % 2 ? 1 : -1) * 0.86) / Math.max(0.2, Math.hypot(dx, dz))
    end(e, { x: target.x + dz * side, z: target.z - dx * side, y: target.y + 1.43 }, 0)
  }
  return e
}
