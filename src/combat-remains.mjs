import { solveFall, fallScale } from './body-collapse.mjs'
import { headBit } from './combat-limbs.mjs'
import { infected } from './infected.mjs'

// A dead character stays in the same sector as its equipment. Geometry is
// reconstructed locally, never sent by a client or persisted in a save.
const cache = new WeakMap()
const near = (g, a, r) =>
  (g.squad ?? [g.player]).some((p) => !p.left && p.hp && (p.x - a.x) ** 2 + (p.z - a.z) ** 2 <= r * r)
const serial = (a) => (typeof a.id === 'number' ? a.id : parseInt(String(a.id).replace(/\D/g, ''), 10) || 0)

export function startFall(g, a, source, headshot = false) {
  const n = serial(a)
  const posture = a.crawl > 0.55 ? 'crawl' : a.rest || undefined
  const returning =
    a.kind === 'rival' && !a.turned && !headshot && a.impact?.region !== 'head' && !(a.lost & headBit)
  a.fall = {
    at: g.time,
    blow: a.impact ? { ...a.impact } : null,
    side: Math.sin(n * 1.91) > 0.03 ? 1 : -1,
    posture,
    lost: a.lost || 0,
    heavy: a.kind === 'brute' || a.kind === 'armored',
    speed: Math.min(5, a.speed || 0),
    delay: returning ? (infected[source?.kind] ? 4.2 : 8.4) + ((n * 17) % 29) * 0.13 : 0,
  }
  a.sinceDeath = 0
  a.dead = 0.01
  a.speed = 0
  a.rest = undefined
  a.rise = 0
  a.vx = a.vz = 0
  a.target = a.waypoint = null
  a.obstruction = null
  a.inquiry = a.tracking = a.ram = null
  if (a.turned) a.revival = undefined
}

function turn(g, a) {
  const shins = a.lost & 12
  const crawling = shins === 12 || !!(shins && a.lost & 3)
  const arms = Number(!!(a.lost & 1)) + Number(!!(a.lost & 2))
  const fall = a.fall
  Object.assign(a, infected.walker, {
    hp: a.opened ? 36 : 55,
    kind: 'walker',
    turned: true,
    fall: undefined,
    dead: 0,
    sinceDeath: 0,
    latent: 0,
    alert: 1,
    sleep: 0,
    rest: crawling ? undefined : 'floor',
    rise: 0,
    revival: fall,
    hit: 0,
    attack: 0,
    dash: 0,
    dashUntil: 0,
    plates: 0,
    armor: 0,
    speed: 0,
    cooldown: 0.5,
    think: 0,
    pose: null,
    height: 0.43,
    crawling,
    crawl: crawling ? 1 : 0,
    damage: Math.round(9 * 0.6 ** arms),
    pace: crawling ? 0.78 : shins ? 1.06 : 1.55,
  })
  // Preserve the skin, serial, trauma, and severed parts, not the contents
  // of the human's already-settled pack or their team affiliation.
  for (const k of [
    'side',
    'weapon',
    'bag',
    'nextHeal',
    'rally',
    'loot',
    'raider',
    'gun',
    'queued',
    'order',
    'seatOrigin',
    'bunk',
    'route',
    'oldTarget',
    'cover',
  ])
    delete a[k]
  ++g.horde
  g.events.push({ type: 'snarl', x: a.x, y: a.y + 0.24, z: a.z })
  if (near(g, a, 16)) g.events.push({ type: 'radio', text: 'NEX-13 · Un mort se relève.' })
}

export function rising(a, dt) {
  if (!a.revival || a.dead) return false
  a.rise = Math.min(1, a.rise + dt / (a.crawling ? 1.25 : 2.08))
  a.height = 0.43 + (a.crawling ? 0.15 : 1.8 - 0.43) * Math.max(0, (a.rise - 0.14) / 0.86)
  if (a.rise >= 1) {
    a.revival = undefined
    a.rest = undefined
    a.crawl = a.crawling ? 1 : 0
    a.height = a.crawling ? 0.58 : 1.8
    if (a.crawling) a.kneeHeight = 1.42
    a.think = 0
  }
  return true
}

export function remainsExpired(g, a, dt) {
  a.dead = Math.min(1, a.dead + (dt * 72) / 84)
  a.sinceDeath = (a.sinceDeath ?? 0) + dt
  if (a.y > 0 && !g.heights && !g.alps && !g.earth)
    a.y = Math.max(a.landing ?? 0, a.y - 9.81 * a.sinceDeath * dt)
  if (a.fall?.delay && !(a.lost & headBit)) {
    if (!a.rattle && a.sinceDeath >= a.fall.delay - 1.6) {
      a.rattle = true
      g.events.push({ type: 'growl', x: a.x, y: a.y + 0.16, z: a.z })
    }
    if (a.sinceDeath >= a.fall.delay) turn(g, a)
    return false
  }
  if (a.sinceDeath <= 2.6) return false
  if (!a.fall || a.sinceDeath > 46 || !near(g, a, 64)) return true
  // Under crowd pressure free the oldest inert corpses before the next
  // wave, never the positions reserved for a human about to turn.
  let younger = 0,
    reserved = 0
  for (const other of g.actors) {
    if (!other.dead || other.fall?.delay) {
      ++reserved
      continue
    }
    // Rank simultaneous falls by id. sinceDeath advances during a reverse
    // iteration, so comparing that mutable counter would evict newer bodies.
    if (other.fall?.at > a.fall.at || (other.fall?.at === a.fall.at && serial(other) > serial(a))) ++younger
  }
  const room = Math.max(0, (g.actorBudget ?? 112) - reserved - 3)
  return younger >= Math.min(12, room)
}

// Distal groups 1,2,4,8 and 16 match combat-limbs. Trunk groups 32
// and 64 rip clothing and expose viscera independently of the skeleton.
export const abdomen = 32,
  thorax = 64
const volumes = [
  ['neck', 'crown', 0.128, 16],
  ['neck', 'ribs', 0.132, 64],
  ['ribs', 'chest', 0.169, 64],
  ['chest', 'hips', 0.157, 32],
]
for (const s of [-1, 1]) {
  const arm = s < 0 ? 1 : 2,
    leg = s < 0 ? 4 : 8
  volumes.push(
    ['arm' + s, 'elbow' + s, 0.089, arm, false],
    ['elbow' + s, 'hand' + s, 0.084, arm],
    ['leg' + s, 'knee' + s, 0.094, leg, false],
    ['knee' + s, 'ankle' + s, 0.081, leg],
    ['ankle' + s, 'toe' + s, 0.076, leg],
  )
}
export function fallenNodes(g, a) {
  const scale = fallScale(a.turned ? 'rival' : a.kind)
  let c = cache.get(a)
  if (!c || c.fall !== a.fall || a.dead < c.dead) {
    const actor = { position: a, rotation: { y: a.yaw }, scale }
    const solver = solveFall(actor, { world: g, fall: a.fall, human: a.kind === 'rival' || a.turned })
    c = { solver, fall: a.fall, world: {} }
    cache.set(a, c)
  }
  if (a.dead === c.dead && c.y === a.y) return c.world
  c.dead = a.dead
  c.y = a.y
  c.solver.advance(a.dead)
  const sin = Math.sin(a.yaw),
    cos = Math.cos(a.yaw)
  for (const [id, n] of Object.entries(c.solver.nodes)) {
    const p = n.at
    c.world[id] = {
      x: a.x + p.x * scale.x * cos + p.z * scale.y * sin,
      y: a.y + (p.y + c.solver.lift) * scale.y,
      z: a.z + p.z * scale.y * cos - p.x * scale.x * sin,
    }
  }
  return c.world
}

export function traceFallen(g, a, p, eye, sx, cz, slope, limit) {
  if (!a.fall || !a.dead) return
  const x = p.x - a.x,
    z = p.z - a.z,
    depth = x * sx + z * cz
  if (depth < -3 || depth > limit + 3 || Math.abs(x * cz - z * sx) > 3) return
  const level = eye + slope * depth - a.y
  if (level > 2.65 + Math.abs(slope) * 3 || level < -0.05 - Math.abs(slope) * 3) return
  const nodes = fallenNodes(g, a)
  let nearest = limit,
    part = 0
  const norm = 1 + slope * slope
  for (const [start, end, r, mask, distal = true] of volumes) {
    if (distal && a.lost & mask) continue
    const u = nodes[start],
      v = nodes[end]
    const radius = r * (a.kind === 'brute' ? 1.26 : 1)
    // Closely-spaced spheres cover the flexing segment and its end caps.
    const count = Math.ceil(Math.hypot(u.x - v.x, u.y - v.y, u.z - v.z) / (0.7 * radius)) || 1
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        dx = u.x + t * (v.x - u.x) - p.x,
        dy = u.y + t * (v.y - u.y) - eye,
        dz = u.z + t * (v.z - u.z) - p.z
      const d = (-sx * dx + slope * dy - cz * dz) / norm
      if (d <= 0 || d > nearest + radius) continue
      const h = radius * radius - (dx * dx + dy * dy + dz * dz - d * d * norm)
      if (h < 0) continue
      const front = d - Math.sqrt(h / norm)
      if (front <= 0.01 || front >= nearest) continue
      nearest = front
      part = mask
    }
  }
  if (!part) return
  return {
    depth: nearest,
    impact: { x: p.x - sx * nearest, y: eye + slope * nearest, z: p.z - cz * nearest, part },
  }
}

export function strikeRemains(g, source, a, damage, impact) {
  const bit = impact?.part
  if (!a.fall || !a.dead || !bit || a.lost & bit || damage <= 0) return
  const head = bit === headBit,
    trunk = bit === abdomen || bit === thorax
  const shield = a.plates && (head || bit === thorax)
  const kind = shield ? (head ? 'helmet' : 'chest') : null
  const side = bit === 1 || bit === 4 ? -1 : 1
  const region = head ? 'head' : trunk ? 'torso' : bit < 4 ? 'arm' : 'leg'
  const dx = impact.x - source.x,
    dz = impact.z - source.z,
    d = Math.hypot(dx, dz) || 1
  const event = {
    type: 'hit',
    kind: a.kind,
    plated: !!shield,
    floor: a.y,
    zone: kind,
    x: impact.x,
    y: impact.y,
    z: impact.z,
    dx: -dx / d,
    dz: -dz / d,
    region,
    side,
    id: a.id,
    remains: true,
  }
  if (!shield) {
    a.impact = { x: dx / d, y: 0, z: dz / d, side, region, force: Math.min(1, damage / 36) }
    a.hit = 1
    const tissue = (a.tissue ??= {})
    const total = (tissue[bit] = (tissue[bit] || 0) + damage)
    if (total >= (a.kind === 'brute' ? 47 : trunk ? 31 : 24)) {
      if (trunk) a.opened = (a.opened ?? 0) | bit
      else {
        a.lost = (a.lost ?? 0) | bit
        a.severAt = g.time
        a.sever = bit
        if (head && a.fall.delay) {
          a.fall = { ...a.fall, delay: 0 }
          a.rattle = false
        }
        event.type = 'sever'
      }
    }
  }
  g.events.push(event)
}
