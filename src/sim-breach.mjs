import { clear, distance, walkingSpace } from './sim-space.mjs'
import { gripLoss } from './infected-injury.mjs'
import { damageCover } from './sim-cover.mjs'

// Les affectations ne vivent que le temps d'une décision collective. Ne
// conserver ni les références à la partie ni les grilles dans sa sauvegarde.
const plans = new WeakMap()
const targetCover = (c) => c.kind === 'shutter' || c.kind === 'garage' || c.kind === 'barricade'
const axis = (c) => (c.d > c.w ? 'x' : 'z')
function point(c, normal, tangent) {
  return axis(c) === 'x' ? { x: c.x + normal, z: c.z + tangent } : { x: c.x + tangent, z: c.z + normal }
}

function pressure(g, c, plan) {
  const n = axis(c)
  const face = Math.min(c.w, c.d) * 0.5
  const length = Math.max(c.w, c.d) * 0.5
  let side,
    danger = Infinity
  for (const p of g.squad ?? [g.player]) {
    if (!p.hp || p.left) continue
    const gap = distance(c, p)
    // Un pas calme n'est audible qu'à proximité. Sous le feu ou pendant
    // une alerte, la même équipe peut être repérée au fond d'une salle.
    const loud = g.noise?.until > g.time && distance(p, g.noise) < 7
    if (!loud && p.crouch > 0.55 && p.speed < 2.6 && !p.melee && !(p.recoil > 0.01)) continue
    if (gap >= danger || gap > (loud ? 14 : p.speed > 5 ? 9 : 5.8)) continue
    const sign = Math.sign(p[n] - c[n])
    if (!sign || !clear(p, point(c, sign * (face + 0.06), 0), 1.1, 1.1, 0, g)) continue
    side = -sign
    danger = gap
  }
  if (!side) return
  const crew = []
  const map = walkingSpace(g)
  for (const a of g.actors) {
    if (!a.hp || a.kind === 'rival' || a.sleep || a.vault || a.call || plan.has(a)) continue
    const dx = (a[n] - c[n]) * side
    if (dx <= face || dx > 13) continue
    const d = distance(c, a)
    if (d > 13 || !clear(a, point(c, side * (face + 0.62), 0), 0, 0, a.radius - 0.04, map)) continue
    // Une brute est plus efficace au milieu. Les coureurs peuvent contourner.
    const rank = d - (a.kind === 'brute' ? 10 : a.kind === 'armored' ? 4 : 0)
    crew.push({ a, rank })
  }
  if (crew.length < 2) return
  crew.sort((a, b) => a.rank - b.rank)
  const t = n === 'x' ? 'z' : 'x'
  const flanks = [1, -1]
  let slots = [0, -1.03, 1.03]
  for (const { a } of crew) {
    const r = a.radius - 0.035
    if (
      !slots.length ||
      ((a.kind === 'runner' || a.kind === 'climber') && crew.length >= 3 && slots.length < 3)
    ) {
      const direction = Math.sign(a[t] - c[t]) || 1
      flanks.sort((x, y) => y * direction - x * direction)
      let around = false
      for (const edge of flanks) {
        const position = edge * (length + a.radius + 0.18)
        const corner = point(c, side * (face + 0.69), position)
        const beyond = point(c, -side * (face + 0.91), position)
        if (!clear(a, corner, 0, 0, r, map) || !clear(corner, beyond, 0, 0, r, map)) continue
        const to = clear(a, beyond, 0, 0, r, map) ? beyond : corner
        plan.set(a, { cover: c, to, flank: true })
        flanks.splice(flanks.indexOf(edge), 1)
        around = true
        break
      }
      if (around) continue
    }
    if (!slots.length) continue
    if (slots.length === 2 && a[t] > c[t]) slots.reverse()
    for (const du of slots) {
      const approach = point(c, side * (face + 0.52), du)
      if (!clear(a, approach, 0, 0, r, map)) continue
      plan.set(a, { cover: c, to: point(c, side * face, du) })
      slots.splice(slots.indexOf(du), 1)
      break
    }
  }
}

export function assignBreaches(g) {
  if (g.phase !== 'ground' || !g.destructibles?.length) return
  const old = plans.get(g)
  if (old && old.version === g.coverVersion && old.until > g.time) return
  const plan = new Map()
  for (const c of g.destructibles) {
    if (c.hp && !c.open && targetCover(c)) pressure(g, c, plan)
  }
  plans.set(g, { version: g.coverVersion, until: g.time + 0.46, plan })
}

export function orders(g, a) {
  if (g.phase !== 'ground') return false
  const task = plans.get(g)?.plan.get(a)
  if (!task?.cover.hp || task.cover.open) return false
  a.obstruction = task.flank ? null : task.cover
  a.waypoint = task.to
  a.think = 0.17
  return true
}

export function batter(g, a) {
  const c = a.obstruction
  if (!c || !c.hp || c.open || a.cooldown > 0 || !a.waypoint || distance(a, a.waypoint) > 1.32) {
    if (a.ram) delete a.ram
    return
  }
  // Body mass contributes only on the same side, with a shoulder actually
  // on the panel. Delay the blow to let the player open or interrupt it.
  let mass = 0
  if (targetCover(c)) {
    const n = axis(c)
    const sign = Math.sign(a[n] - c[n])
    if (a.ram?.id !== c.id || !a.ram)
      a.ram = { id: c.id, start: g.time, duration: a.kind === 'brute' ? 0.36 : 0.247 }
    if (g.time < a.ram.start + a.ram.duration) return
    for (const b of g.actors) {
      if (
        b === a ||
        !b.hp ||
        b.stagger ||
        b.sleep ||
        b.stumble ||
        b.crawling ||
        b.obstruction !== c ||
        !b.waypoint ||
        distance(b, b.waypoint) > 1.24 ||
        (b[n] - c[n]) * sign <= 0
      )
        continue
      mass += b.kind === 'brute' ? 0.32 : 0.16
    }
    delete a.ram
  }
  const impact = Math.round(a.damage * 2 * (1 + Math.min(0.42, mass)) * (1 - gripLoss(a)))
  const broken = damageCover(g, c, impact, a)
  a.cooldown = 0.95
  a.attack = 1
  if (targetCover(c)) {
    g.events.push({
      type: 'breach',
      kind: c.kind,
      force: impact,
      group: mass > 0,
      x: a.waypoint.x,
      y: 1.04,
      z: a.waypoint.z,
    })
    if (!c.batteredAt || g.time - c.batteredAt > 4) {
      const text =
        c.kind !== 'barricade' ? 'Les infectés forcent le rideau' : 'Les infectés attaquent la barricade'
      for (const p of g.squad ?? [g.player])
        if (!p.left && distance(p, c) < 14) g.events.push({ type: 'message', text, slot: p.slot })
    }
    c.batteredAt = g.time
    if (broken) {
      for (const b of g.actors) if (b.hp && distance(c, b) < 9) b.think = 0
    }
  } else g.events.push({ type: 'growl', x: a.x, z: a.z })
}
