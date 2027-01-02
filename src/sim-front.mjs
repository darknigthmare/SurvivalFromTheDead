import { activate, createPopulation, deactivate } from './horde-aggregate.mjs'
import { clear, distance, move, navigator, street, walkingSpace } from './sim-space.mjs'
import { random, spawn } from './sim-actors.mjs'
import { infected, waveKind } from './infected.mjs'
import { floodAt } from './hazards.mjs'
import { audible, concealment } from './survival.mjs'
import { calm } from './tension.mjs'

// Les renforts ordinaires traversent le port depuis six rues d'accès.
// Les groupes contiennent une réserve, jamais une source de dégâts.
const routes = [
  [-79, 10, 'Fort'],
  [-46, -62, 'Quai ouest'],
  [42, -63, 'Quai est'],
  [79, -27, 'Docks'],
  [39, 78, 'Commissariat'],
  [-54, 78, 'Saint-Roch'],
]
const interval = 0.4
const fields = new WeakMap()
function field(g, key) {
  let table = fields.get(g)
  if (!table) fields.set(g, (table = new Map()))
  if (!table.has(key)) table.set(key, navigator(g))
  return table.get(key)
}
function sector(g) {
  const size = g.squad ? 68 : 54
  const population = size * routes.length
  const road = walkingSpace(g)
  return {
    ...createPopulation(population),
    population,
    groups: routes.map(([x, z, name], i) => ({
      ...street(x, z, road),
      id: i + 1,
      name,
      count: size,
      radius: 0.49,
      dx: 0,
      dz: 0,
      returning: [],
    })),
    next: g.phaseTime,
    requested: 0,
    cursor: 0,
    announced: false,
  }
}
function target(g, b, crew) {
  const bait = g.decoy
  if (bait && g.time >= bait.start + 0.6 && distance(b, bait) < 39) return [bait, bait.navigate]
  if (g.extraction) return [g.extraction.exit, field(g, 'evac')]
  if (g.noise?.until > g.time && distance(g.noise, b) < audible(g, 62 * (g.noise.radius ?? 1)))
    return [g.noise, field(g, 'noise')]
  let best = Infinity,
    focus = g.player
  for (const p of crew) {
    if (!p.hp || p.left) continue
    const score = distance(p, b) * (1 + concealment(g, p) * 1.58)
    if (score < best) {
      best = score
      focus = p
    }
  }
  // Sans bruit ni signal, la direction générale d'un secteur suffit. Une
  // escouade dispersée peut détourner plusieurs colonnes vers des rues distinctes.
  const goal = street(Math.round(focus.x / 14) * 14, Math.round(focus.z / 14) * 14, walkingSpace(g))
  return [goal, field(g, focus.slot ?? 0)]
}
function burning(g, pos) {
  return g.fires?.some((f) => f.life > 0 && distance(f, pos) < f.radius + 0.72)
}
function march(g, b, crew) {
  const road = walkingSpace(g)
  // Un véhicule peut venir se garer sur le centre abstrait d'une colonne.
  // Seul le repère du groupe se décale sur la cellule libre la plus proche.
  if (!clear(b, b, 0, 0, b.radius, road)) Object.assign(b, street(b.x, b.z, road))
  const [focus, route] = target(g, b, crew)
  b.dx = b.dz = 0
  if (distance(b, focus) < 19 && !burning(g, b)) return
  const next = route(b, focus, g.time)
  const d = distance(b, next)
  if (d < 1e-5) return
  const pace =
    (2.43 + Math.min(1.37, g.wave * 0.17)) * (1 - (g.rain ?? 0) * 0.16) * (1 - floodAt(g, b.x, b.z) * 0.46)
  const reach = Math.min(d, pace * interval)
  const angle = Math.atan2(next.z - b.z, next.x - b.x)
  const side = b.id % 2 ? 1 : -1
  for (const offset of [0, 0.83, -0.83, 1.48, -1.48]) {
    const dx = Math.cos(angle + side * offset) * reach,
      dz = Math.sin(angle + side * offset) * reach
    const at = { x: b.x + dx, z: b.z + dz }
    if (burning(g, at) || !clear(b, at, 0, 0, b.radius, road)) continue
    const { x, z } = b
    move(b, dx, dz, false, road)
    b.dx = b.x - x
    b.dz = b.z - z
    return
  }
}

// La vue arrière des véhicules et le champ d'un équipier à terre comptent
// aussi. Les porteurs et les passagers ne voient pas arriver un corps sur eux.
export function obscured(g, p, a, min = 16) {
  if (p.left) return true
  const d = distance(p, a)
  if (d < min) return false
  const vx = (p.x - a.x) * Math.sin(p.yaw) + (p.z - a.z) * Math.cos(p.yaw)
  const mounted = p.vehicleId != null
  if (!mounted && vx < -0.14 * d) return true
  // Les vitres et les couvertures destructibles ne garantissent pas
  // l'occlusion. Ne retenir que le bâti permanent, avec marge pour la caméra.
  return !clear(p, a, mounted ? 4.6 : p.y + 2.25, 2.1)
}
function materialise(g, b, crew) {
  if (!crew.some((p) => p.hp && !p.left && distance(p, b) < 47)) return false
  const road = walkingSpace(g)
  for (let i = 0; i < 5; i++) {
    const angle = random(g) * Math.PI * 2
    const r = 2 + random(g) * 5.5
    const at = street(b.x + Math.cos(angle) * r, b.z + Math.sin(angle) * r, road)
    if (
      distance(b, at) > 8 ||
      !clear(b, at, 0, 0, 0.49, road) ||
      burning(g, at) ||
      g.actors.some((a) => distance(at, a) < 1.17) ||
      g.vehicles?.some((v) => distance(v, at) < v.length * 0.5 + 0.7) ||
      !crew.every((p) => obscured(g, p, at))
    )
      continue
    const returning = b.returning.at(-1)
    const kind = returning?.kind ?? waveKind(g, random(g), at)
    const a = spawn(g, kind === 'sleeper' ? 'walker' : kind, at, returning?.id)
    if (!a) return false
    if (returning) {
      b.returning.pop()
      a.pace = returning.pace
      a.plates = returning.plates
      if (returning.scars) a.scars = returning.scars
    }
    a.sector = b.id
    a.flank = (b.id % 3) - 1
    activate(g.front, 1)
    --b.count
    return true
  }
  return false
}
function retire(g, crew) {
  const front = g.front
  for (let i = g.actors.length - 1; i >= 0; i--) {
    const a = g.actors[i]
    if (
      !a.sector ||
      !a.hp ||
      a.hit ||
      a.vault ||
      a.call ||
      a.rally ||
      a.lost ||
      a.sleep ||
      a.hp !== infected[a.kind].hp ||
      a.target?.kind === 'rival' ||
      g.actors.some((b) => b.hp && b.target === a) ||
      !crew.every((p) => obscured(g, p, a, 66))
    )
      continue
    let group = front.groups.find((b) => b.id === a.sector && distance(a, b) < 7)
    if (!group) {
      if (front.groups.length >= 16) continue
      const origin = front.groups.find((b) => b.id === a.sector)
      group = {
        id: a.sector,
        name: origin.name,
        x: a.x,
        z: a.z,
        count: 0,
        dx: 0,
        dz: 0,
        radius: 0.33,
        returning: [],
      }
      front.groups.push(group)
    }
    group.returning.push({ id: a.id, kind: a.kind, pace: a.pace, plates: a.plates, scars: a.scars })
    group.count++
    deactivate(front, 1)
    g.actors.splice(i, 1)
    g.horde--
  }
  for (let i = front.groups.length - 1; i >= routes.length; --i)
    if (!front.groups[i].count) front.groups.splice(i, 1)
}

// La demande est plafonnée. Une rue enfin libérée ne déverse jamais toute
// la réserve à la fois. Après épuisement, le mode infini garde ses vagues.
export function callFront(g, count) {
  if (!g.front || g.wave < 3 || (!g.front.reserve && g.mode === 'endless')) return false
  g.front.requested = Math.min(g.front.reserve, 24, g.front.requested + count)
  return true
}
export function advanceFront(g) {
  if (g.siege || g.phase !== 'ground' || g.outcome || g.wave < 2) return
  const front = (g.front ??= sector(g))
  if (g.phaseTime + 1e-8 < front.next) return
  front.next = g.phaseTime + interval
  const crew = g.squad ?? [g.player]
  retire(g, crew)
  const groups = front.groups
  let nearest,
    range = Infinity
  for (const b of groups) {
    if (!b.count) continue
    march(g, b, crew)
    const d = distance(g.player, b)
    if (d < range) {
      range = d
      nearest = b
    }
  }
  if (!front.announced && nearest && (range < 48 || g.nextPack - g.phaseTime <= 5)) {
    front.announced = true
    g.events.push({ type: 'radio', text: 'Migration · ' + nearest.name + ' · Mouvements sur la carte' })
  }
  if (!front.converging && g.phaseTime >= 90 && front.reserve) {
    front.converging = true
    g.events.push({ type: 'radio', text: 'Les colonnes convergent · Surveillez les flancs' })
  }
  // Une demande en attente ne doit pas rompre l'accalmie annoncée.
  if (calm(g)) front.requested = 0
  const cap = front.converging ? 2 : 1
  let n = 0
  for (let i = 0; i < groups.length && n < cap && front.requested && g.actors.length < g.actorBudget; i++) {
    const b = groups[front.cursor++ % groups.length]
    if (b.count && materialise(g, b, crew)) {
      --front.requested
      n++
    }
  }
}

export function frontSnapshot(g) {
  if (g.phase !== 'ground' || !g.front) return null
  return {
    groups: g.front.groups
      .filter((b) => b.count)
      .map(({ x, z, dx, dz, count }) => ({
        x: Math.round(x),
        z: Math.round(z),
        dx: Math.sign(dx),
        dz: Math.sign(dz),
        count,
      })),
  }
}
