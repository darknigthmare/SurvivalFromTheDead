import { floorUnder } from './earth-lofts.mjs'
import { grade } from './alps-layout.mjs'
import { alpineSight } from './alps.mjs'
import { advanceFires, ignite } from './hazards.mjs'
import { atSurface } from './heights-space.mjs'
import { interruptStrike } from './infected-attack.mjs'
import { infected } from './infected.mjs'
import { shoulder } from './lean.mjs'
import { damageCover } from './sim-cover.mjs'
import { wound } from './sim-damage.mjs'
import { clear, distance, navigator, walkingSpace } from './sim-space.mjs'
import { smoke } from './senses.mjs'
import { readBlade } from './blade-catalog.mjs'
import { eyeLine, low } from './stance.mjs'
import { reveal } from './survival.mjs'
import { restoreArms } from './arms.mjs'
import { consume } from './scavenger-raid.mjs'
import { engins, flare, grenades, pouch, readGrenade, release, throwTime } from './throwable-catalog.mjs'

const speed = 14.5,
  gravity = 11,
  lift = 0.15,
  body = 0.06,
  rest = 0.055
const limits = { throws: 24, clouds: 8 }

// Un engin appartient au lieu où il a été jeté. Changer d'étage de métro ou
// de quartier ne déplace ni fumée, ni feu, ni grenade dans la carte suivante.
export const place = (g) =>
  [
    g.phase,
    g.crossing ? 'bac' : '',
    g.manhattan?.room ?? '',
    g.paris ? (g.paris.below ? 'bas' : 'haut') + (g.paris.river ? 'quai' : '') : '',
    g.tokyo ? (g.tokyo.ward ? 'quartier' : 'gare') + (g.tokyo.journey?.stage ?? '') : '',
    g.metro?.aboard ? 'rame' : '',
  ].join(':')

const say = (g, p, text) => g.events.push({ type: 'message', text, slot: p.slot })

// Renvoie true tant que la main est occupée par le lancer.
export function throwStep(g, input, dt) {
  const p = g.player
  if (p.toss) {
    const before = p.toss
    p.toss += dt / throwTime
    if (before < release && p.toss >= release && p.hp > 0 && p.vehicleId == null) launch(g, p)
    if (p.toss >= 1) {
      p.toss = 0
      delete p.flare
    }
    return true
  }
  if (input.flare && !input.grenade) return strikeFlare(g, p)
  if (!input.grenade) return false
  const spec = grenades[readGrenade(p.grenade)]
  if (p.haul || p.fabricating) return false
  if (g.phase === 'plane') {
    say(g, p, 'Aucun engin dans la cabine')
    return false
  }
  if (!(p.grenades > 0)) {
    say(g, p, spec.name + ' · Réserve vide')
    return false
  }
  delete p.flare
  p.toss = 0.001
  p.reload = 0
  p.nextSleeve = null
  g.events.push({ type: 'pin', slot: p.slot })
  return true
}

const bagOf = (g, p) => p.raid?.bag ?? g.raid.bag
// À ciel ouvert seulement : une voûte ou un étage renvoie la fusée au sol.
export const openSky = (g, p) =>
  ['ground', 'alps', 'earth', 'paris', 'tokyo', 'heights'].includes(g.phase) &&
  !g.paris?.below &&
  (!g.tokyo || !!g.tokyo.ward) &&
  (!g.manhattan || g.manhattan.room === 'street') &&
  !(g.phase === 'heights' && p.floor) &&
  !g.crossing
function strikeFlare(g, p) {
  if (p.haul || p.fabricating) return false
  if (g.phase === 'plane') {
    say(g, p, 'Aucune fusée dans la cabine')
    return false
  }
  if (!bagOf(g, p).items.flare) {
    say(g, p, 'Aucune fusée dans le sac')
    return false
  }
  Object.assign(p, { flare: true, toss: 0.001, reload: 0, nextSleeve: null })
  g.events.push({ type: 'pin', slot: p.slot })
  return true
}
// Une fusée à parachute : la lumière dérive au-dessus du quartier et la horde
// marche vers elle. Les nocturnes perdent leur proie quand elle s'allume.
function illuminate(g, p) {
  const reach = 9
  g.skyflare = {
    x: p.x - Math.sin(p.yaw) * reach,
    z: p.z - Math.cos(p.yaw) * reach,
    y: p.y,
    start: g.time,
    until: g.time + flare.sky,
    drift: ((g.origin ?? 0) % 628) / 100,
    place: place(g),
  }
  g.noise = { x: p.x, z: p.z, source: 'fusée', until: g.time + 7, radius: 1.5 }
  for (const a of g.actors) {
    if (!a.hp || a.rest || a.sleep || distance(a, p) > 60) continue
    a.revealed = g.time + flare.sky
    if (a.kind !== 'nocturnal') continue
    interruptStrike(a, 100, true, false, false)
    a.dazed = Math.max(a.dazed ?? 0, 5)
  }
  g.events.push({ type: 'skyflare', x: p.x, y: p.y + 1.7, z: p.z, slot: p.slot })
}
// Position et force de la fusée de ciel : montée vive, puis descente sous
// parachute en dérivant. Même calcul pour tous, à partir de l'heure.
export function skyBeacon(g) {
  const f = g.skyflare
  if (!f || f.place !== place(g) || g.time >= f.until) return null
  const t = g.time - f.start,
    life = f.until - f.start
  const rise = Math.min(1, t / 1.5),
    fall = Math.max(0, t - 1.5)
  return {
    x: f.x + Math.sin(f.drift) * fall * 0.55,
    z: f.z + Math.cos(f.drift) * fall * 0.55,
    y: f.y + 1.6 + (flare.top - 1.6) * (1 - (1 - rise) ** 2) - fall * ((flare.top - 9) / life),
    k: rise < 1 ? 0.12 : Math.min(1, fall * 3) * Math.min(1, (f.until - g.time) / 2.5),
    rising: rise < 1,
  }
}
function launch(g, p) {
  const lit = p.flare === true
  if (lit ? !bagOf(g, p).items.flare : !(p.grenades > 0)) return
  if (lit && p.pitch > flare.rise && openSky(g, p)) {
    if (!g.duel && consume(bagOf(g, p), 'flare')) illuminate(g, p)
    return
  }
  const kind = lit ? flare.id : readGrenade(p.grenade)
  const list = (g.throws ??= [])
  if (list.length >= limits.throws) return
  if (lit) consume(bagOf(g, p), 'flare')
  else p.grenades--
  reveal(g, p, 0.8)
  const origin = shoulder(p),
    y = p.y + eyeLine(p) - 0.06,
    sx = Math.sin(p.yaw),
    cz = Math.cos(p.yaw)
  const map = walkingSpace(g)
  // La main part devant l'épaule droite, sauf si un mur s'y trouve.
  let from = { x: p.x, z: p.z }
  for (const [ahead, side] of [
    [0.42, 0.2],
    [0.42, 0],
    [0.15, 0],
  ]) {
    const at = { x: origin.x - sx * ahead + cz * side, z: origin.z - cz * ahead - sx * side }
    if (!clear(p, at, y, y, body, map)) continue
    from = at
    break
  }
  const angle = Math.min(1.35, p.pitch + lift),
    power = speed * (1 - 0.2 * low(p))
  const item = {
    id: (g.throwSeq = (g.throwSeq ?? 0) + 1),
    kind,
    ...(p.slot != null ? { slot: p.slot } : {}),
    x: from.x,
    y,
    z: from.z,
    vx: -sx * Math.cos(angle) * power,
    vy: Math.sin(angle) * power,
    vz: -cz * Math.cos(angle) * power,
    base: g.phase === 'heights' ? p.y - (p.jumpHeight ?? 0) : 0,
    floor: p.floor ?? 0,
    fuse: engins[kind].fuse,
    place: place(g),
  }
  list.push(item)
  g.events.push({ type: 'toss', kind: item.kind, slot: p.slot, x: item.x, y: item.y, z: item.z })
}

function ground(g, item) {
  if (g.phase === 'heights') {
    const at = atSurface(item, item.floor)
    item.floor = at.floor
    return at.y
  }
  if (g.phase === 'alps') return grade(item.z)
  return g.phase === 'earth' ? floorUnder(g, item.x, item.z, item.y) : g.baseSpace?.ground?.(item.x, item.z) ?? 0
}

// Vol balistique à pas fixe. Chaque axe est balayé par les collisions du
// lieu : ni mur, ni panneau, ni véhicule garé ne peut être traversé.
function fly(g, item, dt, map) {
  let hit = 0
  item.vy -= gravity * dt
  for (const [axis, v] of [
    ['x', 'vx'],
    ['z', 'vz'],
  ]) {
    const to = { x: item.x, z: item.z }
    to[axis] += item[v] * dt
    if (clear(item, to, item.y, item.y, body, map)) item[axis] = to[axis]
    else {
      hit = Math.max(hit, Math.abs(item[v]))
      item[v] *= -0.42
      item[v === 'vx' ? 'vz' : 'vx'] *= 0.82
    }
  }
  for (const a of g.actors) {
    if (!a.hp || a.rest || item.y < a.y || item.y > a.y + (a.height ?? 1.8) - 0.42 * low(a)) continue
    const dx = item.x - a.x,
      dz = item.z - a.z
    const toward = dx * item.vx + dz * item.vz
    if (toward >= 0 || dx * dx + dz * dz > (a.radius + body) ** 2) continue
    hit = Math.max(hit, Math.hypot(item.vx, item.vz))
    const squared = dx * dx + dz * dz || 1
    item.vx = (item.vx - (1.3 * toward * dx) / squared) * 0.4
    item.vz = (item.vz - (1.3 * toward * dz) / squared) * 0.4
  }
  const floor = ground(g, item) + rest,
    next = item.y + item.vy * dt
  let landed = false
  if (next <= floor) {
    item.y = floor
    landed = true
  } else if (!clear(item, item, item.y, next, body, map)) landed = item.vy < 0
  else item.y = next
  if (landed) {
    const fall = -item.vy
    hit = Math.max(hit, fall)
    if (fall > 1.7) {
      item.vy = fall * 0.36
      item.vx *= 0.66
      item.vz *= 0.66
    } else {
      item.vy = 0
      const drag = Math.exp(-dt * 4.2)
      item.vx *= drag
      item.vz *= drag
      if (Math.hypot(item.vx, item.vz) < 0.25) {
        item.vx = item.vz = 0
        item.still = true
      }
    }
  } else if (next !== item.y) item.vy = Math.min(0, item.vy)
  if (hit > 2.4) {
    item.hits = (item.hits ?? 0) + 1
    if (item.hits < 5) g.events.push({ type: 'clink', kind: item.kind, x: item.x, y: item.y, z: item.z })
  }
  return hit > 0.8
}

// Une visée dégagée entre l'engin et un corps, à hauteur de poitrine.
function facing(g, c, a) {
  const from = c.y + 0.3,
    to = a.y + 1 - 0.3 * low(a)
  if (Math.abs(a.y - c.y) > 3.4) return false
  return g.alps ? alpineSight(g, c, a, from, to) : clear(c, a, from, to, 0, g, a.rest ? a : null)
}
const people = (g) => g.squad ?? [g.player]
const truce = (g) => ['live', 'warning'].includes(g.duel?.pact?.state)

function burst(g, item, spec, thrower) {
  const c = { kind: 'grenade', x: item.x, y: item.y, z: item.z }
  g.events.push({ type: 'explosion', ...c })
  g.noise = { x: c.x, z: c.z, until: g.time + 6, radius: 1.4 }
  if (g.phase === 'ground') g.hooks?.blast?.(g, c)
  const crew = people(g)
  for (const a of [...crew, ...g.actors]) {
    if (!a.hp || a.left) continue
    const d = Math.hypot(distance(c, a), Math.max(0, a.y - c.y))
    if (d >= spec.radius || !facing(g, c, a)) continue
    const power = 1 - d / spec.radius
    if (!crew.includes(a)) {
      a.pushX = (a.pushX || 0) + ((a.x - c.x) / (distance(a, c) || 1)) * 6 * power
      a.pushZ = (a.pushZ || 0) + ((a.z - c.z) / (distance(a, c) || 1)) * 6 * power
      wound(g, thrower, a, Math.ceil(spec.damage * power))
      continue
    }
    const rival = g.duel && a.side !== thrower.side
    // Un équipier d'expédition encaisse moins : la faute reste punie sans
    // qu'un jet maladroit mette fin à la partie des autres.
    const share = a === thrower || rival ? 1 : g.duel ? 0 : 0.4
    const amount = Math.ceil(spec.self * power * share)
    if (!amount || (rival && truce(g))) continue
    if (rival) wound(g, thrower, a, amount, false, { x: a.x, y: a.y + 1, z: a.z })
    else wound(g, c, a, amount)
  }
  for (const cover of [...(g.destructibles ?? [])]) {
    if (!cover.hp || cover.open || distance(c, cover) > spec.blast + Math.max(cover.w, cover.d) / 2) continue
    const gap = {
      x: Math.max(cover.x - cover.w / 2, Math.min(cover.x + cover.w / 2, c.x)),
      z: Math.max(cover.z - cover.d / 2, Math.min(cover.z + cover.d / 2, c.z)),
    }
    const d = distance(c, gap)
    if (d > spec.blast) continue
    // S'arrêter juste avant le panneau visé pour ne pas qu'il se masque seul.
    const k = Math.max(0, d - 0.12) / (d || 1)
    const edge = { x: c.x + (gap.x - c.x) * k, z: c.z + (gap.z - c.z) * k }
    if (clear(c, edge, c.y + 0.3, 0.7, 0, g))
      damageCover(g, cover, Math.ceil(spec.cover * (1 - (0.6 * d) / spec.blast)), thrower)
  }
}

function blaze(g, item, spec) {
  const at = { x: item.x, z: item.z },
    y = item.y - rest
  const tag = { place: item.place, ...(y > 0.05 || y < -0.05 ? { y } : {}) }
  g.events.push({ type: 'blaze', x: at.x, y: item.y, z: at.z })
  g.noise = { ...at, until: g.time + 2.4, radius: 0.7 }
  // Repartir de la trajectoire : le contenu éclabousse dans le sens du jet.
  const heading = Math.atan2(item.vx, item.vz)
  const spots = [[0, 0]]
  for (let i = 0; i < 4; i++) {
    const a = heading + Math.PI / 4 + (i * Math.PI) / 2
    spots.push([Math.sin(a) * spec.radius * 0.5, Math.cos(a) * spec.radius * 0.5])
  }
  for (const [dx, dz] of spots) {
    const to = { x: at.x + dx, z: at.z + dz }
    if (clear(at, to, y + 0.3, y + 0.3, 0.05, g)) ignite(g, to, tag)
  }
}

function screen(g, item) {
  const clouds = (g.clouds ??= [])
  if (clouds.length >= limits.clouds) clouds.shift()
  clouds.push({
    id: item.id,
    x: item.x,
    y: ground(g, item),
    z: item.z,
    start: g.time,
    until: g.time + smoke.life,
    place: item.place,
  })
  g.events.push({ type: 'smoke', x: item.x, y: item.y, z: item.z })
}

function flash(g, item, spec, thrower) {
  const c = { x: item.x, y: item.y, z: item.z }
  g.events.push({ type: 'flash', ...c })
  g.noise = { x: c.x, z: c.z, until: g.time + 2.6, radius: 0.9 }
  const crew = people(g)
  for (const a of [...crew, ...g.actors]) {
    if (!a.hp || a.left) continue
    const d = distance(c, a)
    if (d >= spec.radius || !facing(g, c, a)) continue
    const ahead = ((a.x - c.x) * Math.sin(a.yaw) + (a.z - c.z) * Math.cos(a.yaw)) / (d || 1)
    const power = (1 - (0.45 * d) / spec.radius) * (ahead > 0.1 || d < 1.2 ? 1 : 0.35)
    if (crew.includes(a)) {
      if (g.duel && ((a !== thrower && a.side === thrower.side) || truce(g) || g.time < a.protection)) continue
      a.dazzle = Math.max(a.dazzle ?? 0, 3.4 * power)
      continue
    }
    // Un corps assoupi se réveille ; les autres perdent leur cible.
    if (a.sleep || a.rest) continue
    if (infected[a.kind]) interruptStrike(a, 100, true, false, false)
    a.dazed = Math.max(a.dazed ?? 0, spec.daze * power * (a.kind === 'brute' ? 0.6 : 1))
  }
}

function lure(g, item, spec) {
  const floor = ground(g, item)
  g.decoy = {
    x: item.x,
    z: item.z,
    originX: item.x,
    originZ: item.z,
    start: g.time - 0.6,
    until: g.time + spec.lure,
    beacon: true,
    ...(spec === flare ? { flare: true } : {}),
    place: item.place,
    ...(floor ? { y: floor } : {}),
    ...(g.phase === 'heights' ? { floor: item.floor, y: floor } : {}),
    navigate: navigator(g),
  }
  g.events.push({ type: 'message', text: (spec === flare ? 'Fusée au sol · ' : 'Balise active · ') + spec.lure + ' s' })
}

const actions = { frag: burst, incendiaire: blaze, fumigene: screen, aveuglante: flash, balise: lure, fusee: lure }

// Une fois par image de simulation, avant les corps. `select` rend au
// serveur d'escouade le joueur qui a lancé, pour lui attribuer ses effets.
export function stepThrows(g, dt, select) {
  for (const p of people(g)) {
    if (!(p.dazzle > 0)) continue
    p.dazzle -= dt
    if (p.dazzle <= 0) delete p.dazzle
  }
  if (!g.throws?.length && !g.clouds?.length && !g.fires?.length && !g.decoy?.beacon && !g.skyflare) return
  const here = place(g)
  if (g.skyflare && (g.time >= g.skyflare.until || g.skyflare.place !== here)) g.skyflare = null
  if (g.decoy?.beacon && (g.time >= g.decoy.until || g.decoy.place !== here)) g.decoy = null
  if (g.clouds?.length) g.clouds = g.clouds.filter((c) => c.place === here && c.until > g.time)
  if (g.fires?.some((f) => f.place && f.place !== here))
    g.fires = g.fires.filter((f) => !f.place || f.place === here)
  // Au port, la mission fait déjà avancer les foyers avec la pluie et la crue.
  if (g.phase !== 'ground' && g.fires?.some((f) => f.place)) advanceFires(g, dt)
  if (!g.throws?.length) return
  const { player, raid, weapon } = g
  const map = walkingSpace(g)
  // La liste peut grandir pendant une détonation : ne parcourir que la sienne.
  const active = g.throws
  g.throws = []
  for (const item of active) {
    if (item.place !== here) continue
    const spec = engins[item.kind]
    item.fuse -= dt
    const struck = item.still ? false : fly(g, item, dt, map)
    const ready = item.fuse <= 0 || (spec.impact && struck) || (spec.settle && item.still)
    if (!ready) {
      g.throws.push(item)
      continue
    }
    const thrower = g.squad?.[item.slot] ?? player
    if (g.squad && select) select(g, thrower)
    const first = g.events.length
    actions[item.kind](g, item, spec, thrower)
    for (let i = first; i < g.events.length; i++)
      if (['hit', 'kill', 'loot'].includes(g.events[i].type)) g.events[i].slot ??= item.slot
  }
  if (g.squad && select) Object.assign(g, { player, raid, weapon })
}

// Une caisse de munitions contient parfois un engin du type emporté. Le
// numéro de la caisse décide : même graine, mêmes caisses, même stock.
export function restock(g, p, c) {
  if (c.kind !== 'ammo' || c.ordnance || c.trade || !Number.isInteger(c.id) || c.id % 3 === 2) return
  if (p.grenades == null || p.grenades >= pouch) return
  c.ordnance = true
  p.grenades++
  return '+1 ' + grenades[readGrenade(p.grenade)].name.toLowerCase()
}

// Relais et sauvegardes : ne reprendre que des engins complets et finis.
const finite = (o, keys) => o && typeof o === 'object' && keys.every((k) => Number.isFinite(o[k]))
export function restoreThrows(g) {
  const keep = (list, limit, ok) => (Array.isArray(list) ? list.filter(ok).slice(0, limit) : [])
  if (g.throws !== undefined)
    g.throws = keep(
      g.throws,
      limits.throws,
      (t) =>
        finite(t, ['id', 'x', 'y', 'z', 'vx', 'vy', 'vz', 'fuse', 'floor']) &&
        t.fuse <= 5 &&
        Object.hasOwn(engins, t.kind) &&
        typeof t.place === 'string' &&
        (!g.squad || g.squad[t.slot]),
    )
  if (g.skyflare !== undefined && !(finite(g.skyflare, ['x', 'y', 'z', 'start', 'until', 'drift']) && typeof g.skyflare.place === 'string' && g.skyflare.until <= g.time + flare.sky))
    g.skyflare = null
  if (g.clouds !== undefined)
    g.clouds = keep(
      g.clouds,
      limits.clouds,
      (c) =>
        finite(c, ['x', 'y', 'z', 'start', 'until']) &&
        c.until <= g.time + smoke.life + 0.01 &&
        typeof c.place === 'string',
    )
}
export function restoreGear(p) {
  p.blade = readBlade(p.blade)
  restoreArms(p)
  if (p.flare !== true) delete p.flare
  p.grenade = readGrenade(p.grenade)
  p.grenades = Number.isSafeInteger(p.grenades) ? Math.max(0, Math.min(pouch, p.grenades)) : 0
  if (!(p.toss > 0 && p.toss < 1)) p.toss = 0
  if (p.dazzle != null && !(p.dazzle > 0 && p.dazzle < 5)) delete p.dazzle
}
