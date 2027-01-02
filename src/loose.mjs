import { cityOf } from './earth-lofts.mjs'
import { grade } from './alps-layout.mjs'
import { compatible, standard, tuned, weapons } from './armory.mjs'
import { kitLimit, readArm, readPart, takeBlade, takeGun } from './arms.mjs'
import { blades } from './blade-catalog.mjs'
import { floorMap } from './heights-space.mjs'
import {
  arsenal, foundBlades, foundParts, foundThrows, pocketArms, scenes, settingOf, skins, tools,
} from './loose-catalog.mjs'
import { add, catalog, weight } from './scavenger-inventory.mjs'
import { chapter, furnished } from './indoors.mjs'
import { metroFloor } from './metro.mjs'
import { objectives } from './landmarks.mjs'
import { shopAt } from './earth-shops.mjs'
import { clear, distance, move, nearbySurfaces, street } from './sim-space.mjs'
import { grenades, pouch, readGrenade } from './throwable-catalog.mjs'
import { place as spotOf } from './throwables.mjs'
import { partName } from './part-names.mjs'
import { bounds } from './world-layout.mjs'

// Butin posé dans le monde. Une scène est une fonction pure de la partie, du
// lieu et de sa case : seuls les objets déjà pris et ceux laissés au sol sont
// gardés. Aucun tirage n'avance la graine de la partie.
const cell = 18
const density = 0.46
export const reach = { take: 1.75, bench: 1.9, items: 30, scenes: 44 }
const limits = { taken: 900, drops: 28 }
const phases = new Set(['ground', 'heights', 'paris', 'tokyo', 'alps', 'earth', 'bunker', 'metro'])
// Une même partie peut traverser plusieurs villes : chacune garde ses objets.
const place = (g) => spotOf(g) + (g.phase === 'earth' ? '@' + g.earth?.id : '')

const hashText = (s) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
function dice(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
// À Kiri et Shio, seuls bancs et camionnettes se fouillent : aucune scène posée.
export function scavengeable(g, p = g.player) {
  return (
    phases.has(g.phase) &&
    !g.duel &&
    !g.crossing &&
    !g.turned &&
    !g.railFilm &&
    (!g.tokyo?.journey || !!g.tokyo.ward) &&
    g.metro?.aboard !== true &&
    !g.metro?.brake?.open &&
    !(g.phase === 'heights' && g.heights?.local)
  )
}
// Le lieu sans ses éléments mobiles : portes, meubles et véhicules garés par
// les joueurs ne déplacent jamais une scène.
const still = (g) => ({ baseSpace: g.phase === 'heights' ? floorMap(0) : g.phase === 'metro' ? metroFloor : cityOf(g.baseSpace) })
const upstairs = (g, p) => !!g.tokyo?.ward || (g.phase === 'heights' && !!(p.floor || p.stairs))
const ground = (g, x, z) => (g.phase === 'alps' ? grade(z) : (cityOf(g.baseSpace)?.ground?.(x, z) ?? 0))

function prober(g) {
  const map = still(g)
  if (map.baseSpace?.solid) return { map, hit: (x, z, r, h = 0) => map.baseSpace.solid(x, z, r, h) }
  return {
    map,
    hit(x, z, r, h = 0) {
      if (Math.max(Math.abs(x), Math.abs(z)) > bounds - 1.5) return true
      return nearbySurfaces(map, x, z, 0.1).some(
        (b) => b.height > h && x > b.left - r && x < b.right + r && z > b.back - r && z < b.front + r,
      )
    },
  }
}
const ways = Array.from({ length: 8 }, (_, i) => [Math.sin((i * Math.PI) / 4), Math.cos((i * Math.PI) / 4)])
// Le pan le plus proche, assez haut pour s'y adosser, avec la place devant.
function against(probe, x, z) {
  let best
  for (const [dx, dz] of ways)
    for (let d = 0.4; d < (best?.d ?? 5.2); d += 0.2) {
      if (!probe.hit(x + dx * d, z + dz * d, 0.02)) continue
      if (probe.hit(x + dx * d, z + dz * d, 0.02, 1.1)) best = { d, dx, dz }
      break
    }
  return best
}
function settle(g, probe, landmarks, i, j, roll) {
  for (let n = 0; n < 14; n++) {
    const x0 = (i + 0.12 + 0.76 * roll()) * cell,
      z0 = (j + 0.12 + 0.76 * roll()) * cell
    if (probe.hit(x0, z0, 0.55)) continue
    const wall = against(probe, x0, z0)
    if (!wall) continue
    const back = wall.d - 0.44
    const x = x0 + wall.dx * back,
      z = z0 + wall.dz * back
    if (Math.floor(x / cell) !== i || Math.floor(z / cell) !== j) continue
    // Largeur libre le long du pan, puis un pas de recul devant.
    const tx = wall.dz,
      tz = -wall.dx
    const free = [-0.85, -0.45, 0, 0.45, 0.85].every(
      (u) => !probe.hit(x + tx * u - wall.dx * 0.12, z + tz * u - wall.dz * 0.12, 0.1),
    )
    // Jamais à cheval sur un angle : le pan continue derrière toute la scène,
    // sinon elle mordrait sur le passage qui tourne là.
    const backed = [-1, 1].every((u) => probe.hit(x + tx * u + wall.dx * 0.75, z + tz * u + wall.dz * 0.75, 0.12))
    if (!backed) continue
    const front = { x: x - wall.dx * 1.05, z: z - wall.dz * 1.05 }
    if (!free || probe.hit(front.x, front.z, 0.4)) continue
    const road = street(front.x, front.z, probe.map)
    if (distance(road, front) > 1.6) continue
    // Les scènes de rue restent dehors : un commerce a son propre mobilier.
    if (shopAt(g, { x, z }) || shopAt(g, front)) continue
    if (landmarks.some((e) => Math.hypot(e.x - x, e.z - z) < (e.wide ?? 4))) continue
    const y = ground(g, x, z)
    if (Math.abs(ground(g, front.x, front.z) - y) > 0.35) continue
    const car = g.baseSpace?.parking
      ? !!g.baseSpace.parking.carAt(x0 + wall.dx * (wall.d + 0.15), z0 + wall.dz * (wall.d + 0.15), 0.1)
      : !probe.hit(x0 + wall.dx * (wall.d + 0.1), z0 + wall.dz * (wall.d + 0.1), 0.05, 2.15)
    return { x, y, z, yaw: Math.atan2(wall.dx, wall.dz) + Math.PI, car }
  }
}
function content(token, roll) {
  const pick = (list) => list[Math.floor(roll() * list.length)]
  if (token === '*poche') token = roll() < 0.55 ? '*arme de poche' : 'comprimes'
  if (token.startsWith('*arme')) {
    const id = pick(token === '*arme' ? arsenal : pocketArms),
      gun = weapons[id]
    let code = standard
    if (roll() < 0.4) {
      const [slot, value] = pick(foundParts)
      if (compatible(id, slot, value)) code = standard.padEnd(9, '0').replace(/./g, (v, k) => (k === slot ? value : v))
    }
    const mag = tuned(id, { [id]: code }).mag
    return {
      t: 'gun', id, code,
      ammo: Math.round(mag * (0.35 + 0.65 * roll())),
      reserve: Math.round(mag * roll() * (gun.mag < 4 ? 4 : 1)),
      fouling: Math.round(12 + roll() * 52),
    }
  }
  if (token === '*piece') return { t: 'part', v: [...pick(foundParts)] }
  if (token === '*engin') return { t: 'throw', id: pick(foundThrows) }
  if (token === '*outil') token = pick(tools)
  if (Object.hasOwn(blades, token)) {
    const w = blades[token].wear
    return { t: 'blade', id: token, ...(w ? { wear: Math.max(3, Math.round(w * (0.45 + 0.5 * roll()))) } : {}) }
  }
  return { t: 'skin', id: token }
}
const chance = { '*arme': 0.62 }
function build(g, probe, here, i, j) {
  const roll = dice(hashText(here) ^ Math.imul(g.origin ?? 0, 2654435761) ^ Math.imul(i, 73856093) ^ Math.imul(j, 19349663))
  if (roll() > density) return null
  const spot = settle(g, probe, objectives(g), i, j, roll)
  if (!spot) return null
  const { car, ...at } = spot
  const pool = settingOf(g)[car ? 'car' : 'wall']
  const kind = !car && roll() < 0.17 ? 'etabli' : pool[Math.floor(roll() * pool.length)]
  const id = i + '.' + j,
    s = Math.sin(at.yaw),
    c = Math.cos(at.yaw)
  const items = scenes[kind].slots.flatMap((slot, n) => {
    const token = slot.pool[Math.floor(roll() * slot.pool.length)]
    const shown = roll() < (kind === 'cache' ? 0.9 : (chance[token] ?? 0.78))
    const what = content(token, roll),
      turn = roll()
    if (!shown) return []
    return [{
      key: id + '.' + n,
      ...what,
      x: at.x + slot.x * c + slot.z * s,
      y: at.y + slot.y,
      z: at.z - slot.x * s + slot.z * c,
      yaw: at.yaw + (turn - 0.5) * 1.1,
    }]
  })
  return { key: id, scene: kind, ...at, items }
}
const atlas = new WeakMap()
function around(g, p, radius) {
  const here = place(g)
  let book = atlas.get(g)
  if (!book) atlas.set(g, (book = new Map()))
  let page = book.get(here)
  if (!page) book.set(here, (page = new Map()))
  let probe
  const out = []
  for (let i = Math.floor((p.x - radius) / cell); i <= Math.floor((p.x + radius) / cell); i++)
    for (let j = Math.floor((p.z - radius) / cell); j <= Math.floor((p.z + radius) / cell); j++) {
      const k = i + '.' + j
      let site = page.get(k)
      if (site === undefined) page.set(k, (site = build(g, (probe ??= prober(g)), here, i, j)))
      if (site && distance(site, p) < radius + 1) out.push(site)
    }
  return out
}
// Le mobilier des intérieurs : un tirage par place, une fois pour la partie.
const odds = { '*arme': 0.16, '*engin': 0.2, '*piece': 0.24, '*poche': 0.22 }
const shelves = new WeakMap()
function indoors(g, p, radius) {
  const here = place(g)
  let book = shelves.get(g)
  if (!book) shelves.set(g, (book = new Map()))
  const page = here + '#' + chapter(g)
  let items = book.get(page)
  if (!items) {
    items = furnished(g).flatMap(({ pool, stand, ...at }) => {
      const roll = dice(hashText(here + at.key) ^ Math.imul(g.origin ?? 0, 2654435761))
      const token = pool[Math.floor(roll() * pool.length)]
      if (roll() > (odds[token] ?? 0.42)) return []
      const what = content(token, roll)
      return [{ ...what, ...at, yaw: at.yaw + (roll() - 0.5) * 0.9 }]
    })
    book.set(page, items)
  }
  return items.filter((o) => distance(o, p) < radius && Math.abs(o.y - (p.y ?? 0)) < 2.6)
}
const store = (g) => (g.loose ??= { taken: {}, drops: [], seq: 0 })
const gone = (g, key) => g.loose?.taken[place(g)]?.includes(key)

// Ce qu'un joueur peut voir. En réseau, le serveur n'envoie que cela.
export function looseView(g, p = g.player) {
  if (g.net) return g.looseSeen ?? { scenes: [], items: [] }
  if (!scavengeable(g, p)) return { scenes: [], items: [] }
  const here = place(g),
    near = upstairs(g, p) ? [] : around(g, p, reach.scenes)
  return {
    scenes: near.map(({ items, ...s }) => s),
    items: near
      .flatMap((s) => s.items)
      .concat(indoors(g, p, reach.items))
      .filter((o) => !gone(g, o.key))
      .concat((g.loose?.drops ?? []).filter((o) => o.place === here))
      .filter((o) => distance(o, p) < reach.items && (g.phase !== 'heights' || Math.abs(o.y - (p.y ?? 0)) < 2.6)),
  }
}
const round = (v) => Math.round(v * 100) / 100
// Une arme vue de loin ne livre ni ses cartouches ni son état.
export function looseWire(g, p) {
  const view = looseView(g, p)
  return {
    scenes: view.scenes.map(({ key, scene, x, y, z, yaw }) => ({ key, scene, x: round(x), y: round(y), z: round(z), yaw: round(yaw) })),
    items: view.items.map(({ key, t, id, v, code, x, y, z, yaw }) => ({
      key, t, ...(id ? { id } : {}), ...(v ? { v } : {}), ...(code && code !== standard ? { code } : {}),
      x: round(x), y: round(y), z: round(z), yaw: round(yaw),
    })),
  }
}
export function looseName(o) {
  if (o.t === 'gun') return weapons[o.id].name
  if (o.t === 'part') return partName(o.v)
  if (o.t === 'throw') return grenades[o.id].name
  if (o.t === 'blade') return blades[o.id].name
  return skins[o.id].name + (skins[o.id].n > 1 ? ' ×' + skins[o.id].n : '')
}
function facing(p, o) {
  const d = distance(p, o)
  return d + 0.8 * (1 - ((p.x - o.x) * Math.sin(p.yaw || 0) + (p.z - o.z) * Math.cos(p.yaw || 0)) / Math.max(0.05, d))
}
function seen(g, p, o) {
  const eye = (p.y ?? 0) + 1.25
  // Un objet posé sur un meuble se prend par le bord, jamais à travers un mur.
  const map = p.loft || (g.phase === 'heights' && (o.hand || p.floor)) ? g : still(g)
  return Math.abs((p.y ?? 0) - o.y) < 1.5 && clear(p, o.hand ?? o, eye, o.y + 0.4, 0, map)
}
export function benchNear(g, p = g.player) {
  if (!scavengeable(g, p) || upstairs(g, p)) return
  return (g.net ? looseView(g).scenes : around(g, p, reach.bench + 1)).find((s) => scenes[s.scene].bench && distance(s, p) < reach.bench && seen(g, p, s))
}
export function focusedLoose(g, p = g.player) {
  let best,
    score = Infinity
  const here = place(g)
  const list = (upstairs(g, p) ? [] : around(g, p, reach.take + 1.2).flatMap((s) => s.items))
    .concat(indoors(g, p, reach.take))
    .filter((o) => !gone(g, o.key))
  for (const o of g.loose?.drops ?? []) if (o.place === here) list.push(o)
  for (const o of list) {
    if (distance(o, p) >= reach.take) continue
    const rank = facing(p, o)
    if (rank >= score || !seen(g, p, o)) continue
    best = o
    score = rank
  }
  return best
}

// Emprise de chaque scène : gauche, droite, avant et hauteur, en mètres.
export const footprints = Object.freeze({
  secours: [-0.66, 0.66, 0.3, 0.46],
  barrage: [-1.05, 1, 0.14, 0.9],
  bivouac: [0.28, 0.82, 0.1, 0.55],
  chantier: [-0.8, 0.65, 0.28, 0.62],
  etal: [-0.85, 0.72, 0.22, 0.9],
  bagages: [-0.7, 0.85, 0.2, 0.7],
  depannage: [-0.3, 0.72, 0.15, 0.45],
  cache: [-0.72, 0.72, 0.28, 0.5],
  etabli: [-0.85, 0.85, 0.34, 0.92],
})
// Enfoncement d'un corps dans une scène, dans le repère de celle-ci.
function within(s, b) {
  const [l, r, f, h] = footprints[s.scene]
  if ((b.y ?? 0) - s.y > h - 0.05) return
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw)
  const dx = b.x - s.x, dz = b.z - s.z
  const u = dx * c - dz * n, v = dx * n + dz * c
  const R = Math.min(b.radius ?? 0.35, 0.4)
  const front = f + R - v, left = u - l + R, right = r + R - u
  if (front <= 0 || left <= 0 || right <= 0 || v < -0.9) return
  return { front, left, right, c, n }
}
export function solidScenes(g, p = g.player, radius = 3) {
  if (g.net) return []
  return scavengeable(g, p) && !upstairs(g, p) ? around(g, p, radius) : []
}
// Première scène touchée par un rayon. Le plateau a sa hauteur réelle : on
// tire par-dessus un étal, jamais à travers.
export function sceneRay(g, p, eye, yaw, slope, range) {
  const list = solidScenes(g, p, Math.min(range, reach.scenes))
  if (!list.length) return
  const sx = Math.sin(yaw), cz = Math.cos(yaw)
  let near = range, scene
  for (const s of list) {
    const X = p.x - s.x, Z = p.z - s.z
    const along = X * sx + Z * cz
    if (along < -1.5 || along > near + 1.5 || Math.abs(X * cz - Z * sx) > 1.5) continue
    const [l, r, f, h] = footprints[s.scene]
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw)
    let a = 0.05, b = near
    for (const [o, d, lo, hi] of [
      [X * c - Z * n, cz * n - sx * c, l, r],
      [X * n + Z * c, -sx * n - cz * c, -0.44, f],
      [eye - s.y, slope, 0, h],
    ]) {
      if (Math.abs(d) < 1e-9) {
        if (o < lo || o > hi) b = -1
        continue
      }
      a = Math.max(a, Math.min((lo - o) / d, (hi - o) / d))
      b = Math.min(b, Math.max((lo - o) / d, (hi - o) / d))
    }
    if (a >= b) continue
    near = a
    scene = s
  }
  if (!scene) return
  const impact = { x: p.x - sx * near, y: eye + slope * near, z: p.z - cz * near }
  // Un mur ou un véhicule situé devant garde la priorité.
  if (clear(p, impact, eye, impact.y, 0, g.phase === 'ground' ? undefined : g)) return { scene: scene.scene, impact }
}
// Le mobilier d'une scène arrête un survivant de face. Pris par le flanc, le
// pas perdu devient un pas de côté : on le contourne sans lâcher la touche.
export function bump(g, p, from) {
  const pace = Math.hypot(p.x - from.x, p.z - from.z)
  for (const s of solidScenes(g, p)) {
    const q = within(s, p)
    if (!q) continue
    const side = Math.min(q.left, q.right)
    if (q.front <= side) move(p, q.front * q.n, q.front * q.c, false, g)
    else {
      const u = Math.min(side, pace) * (q.left < q.right ? -1 : 1),
        v = Math.min(q.front, pace)
      move(p, u * q.c + v * q.n, -u * q.n + v * q.c, false, g)
    }
  }
}
// Un infecté contourne par l'avant, sans jamais rester bloqué contre un flanc.
export function skirt(g, a, list, dt) {
  for (const s of list) {
    if (Math.abs(a.x - s.x) > 1.7 || Math.abs(a.z - s.z) > 1.7) continue
    const q = within(s, a)
    if (q) move(a, q.n * Math.min(q.front, 3 * dt), q.c * Math.min(q.front, 3 * dt), false, g)
  }
}

export function leave(g, p, item) {
  const s = store(g)
  const ahead = { x: p.x - 0.55 * Math.sin(p.yaw || 0), z: p.z - 0.55 * Math.cos(p.yaw || 0) }
  const at = clear(p, ahead, 0, 0, 0.15, g) ? ahead : { x: p.x, z: p.z }
  s.drops.push({ key: 'd' + ++s.seq, ...item, place: place(g), ...at, y: (g.phase === 'heights' ? (p.y ?? 0) - (p.jumpHeight ?? 0) : p.loft ? g.baseSpace.ground(at.x, at.z) : ground(g, at.x, at.z)) + 0.012, yaw: (p.yaw || 0) + 0.6 })
  if (s.drops.length > limits.drops) s.drops.shift()
}
function remove(g, o) {
  const s = store(g)
  if (o.key[0] === 'd') s.drops = s.drops.filter((d) => d.key !== o.key)
  else {
    const list = (s.taken[place(g)] ??= [])
    list.push(o.key)
    if (list.length > limits.taken) list.shift()
  }
}
const aside = (o) => ({ t: 'gun', id: o.id, code: o.code, ammo: o.ammo, reserve: o.reserve, fouling: o.fouling })
export function take(g, p, o) {
  const say = (text) => (g.events.push({ type: 'message', text, slot: p.slot }), false)
  const bag = p.raid?.bag ?? g.raid.bag
  let text = looseName(o),
    parcel
  if (o.t === 'gun') {
    const got = takeGun(g, p, readArm(o))
    if (!got) return false
    text += got.stowed ? ' · À la bretelle' : ' · En main'
    remove(g, o)
    if (got.left) leave(g, p, aside(got.left))
  } else if (o.t === 'blade') {
    if (p.melee) return false
    const left = takeBlade(p, o.id, o.wear)
    remove(g, o)
    if (left) leave(g, p, { t: 'blade', id: left.id, ...(left.wear ? { wear: left.wear } : {}) })
  } else if (o.t === 'part') {
    if ((p.pieces?.length ?? 0) >= kitLimit) return say('Trousse d’accessoires pleine · Montez-les à un établi')
    p.pieces = [...(p.pieces ?? []), [...o.v]]
    text += ' · À monter à un établi'
    remove(g, o)
  } else if (o.t === 'throw') {
    if (!receiveThrow(p, o.id)) return say(p.grenades >= pouch ? 'Sacoche pleine' : 'Sacoche occupée · ' + grenades[readGrenade(p.grenade)].name)
    remove(g, o)
  } else {
    const { key, n } = skins[o.id]
    if (key === 'doses' || key === 'tablets') p.trauma[key] = (p.trauma[key] ?? 0) + n
    else {
      const room = Math.floor((bag.capacity - weight(bag) + 1e-9) / catalog[key].mass)
      const count = key === 'ammo' ? Math.min(n, room) : n
      if (count < 1 || !add(bag, key, count)) return say('Sac plein')
      if (count < n) text = skins[o.id].name + ' ×' + count
      parcel = key
    }
    remove(g, o)
  }
  g.events.push({
    type: 'loot', text, slot: p.slot, loose: true,
    ...(parcel ? { parcel: { key: parcel, spot: { x: o.x, y: o.y, z: o.z }, loaded: [] } } : {}),
  })
  return true
}
// Une caisse d'outillage contient une fois sur deux un accessoire. Son numéro
// et la partie décident : rouvrir la caisse ne change pas le tirage.
export function cashPiece(g, p, c) {
  if (c.kind !== 'treasure' || c.fallen || c.trade || c.identity || c.fitted || g.duel || !Number.isInteger(c.id)) return
  const roll = dice(Math.imul(c.id + 17, 2654435761) ^ (g.origin ?? 0))
  if (roll() < 0.5 || (p.pieces?.length ?? 0) >= kitLimit) return
  c.fitted = true
  const part = [...foundParts[Math.floor(roll() * foundParts.length)]]
  p.pieces = [...(p.pieces ?? []), part]
  return partName(part)
}
// La sacoche ne mélange pas les types : vide, elle adopte celui que l'on trouve.
export function receiveThrow(p, kind) {
  if (readGrenade(p.grenade) !== kind) {
    if (p.grenades > 0) return false
    p.grenade = kind
  }
  if ((p.grenades ?? 0) >= pouch) return false
  p.grenades = (p.grenades ?? 0) + 1
  return true
}

// Passe après toutes les autres actions. Un objet ne se ramasse que s'il était
// déjà proposé : la même pression ne sert jamais deux fois.
export function looseStep(g, input) {
  const p = g.player
  if (g.prompt || !scavengeable(g, p) || p.haul || p.fabricating || p.vehicleId != null || p.parkour?.busy || p.treatment || p.assist || p.carryPose) {
    p.near = null
    return
  }
  const o = focusedLoose(g, p),
    bench = o ? null : benchNear(g, p)
  const key = o?.key ?? (bench ? 'b' + bench.key : null)
  if (key && input.use && p.near === key) {
    p.near = null
    if (o) take(g, p, o)
    else g.events.push({ type: 'workbench', slot: p.slot })
    return
  }
  p.near = key
  if (o) g.prompt = { action: 'use', text: 'Prendre · ' + looseName(o) + (o.t === 'gun' && p.spare ? ' (échange)' : ''), loose: o.key }
  else if (bench) g.prompt = { action: 'use', text: 'Établi · Modifier et fabriquer', loose: bench.key }
}

// Relais, sauvegarde : ne reprendre que des objets connus et bien placés.
export function restoreLoose(g) {
  const s = g.loose
  if (s === undefined) return
  const taken = {}
  if (s?.taken && typeof s.taken === 'object')
    for (const [k, list] of Object.entries(s.taken).slice(0, 24))
      if (Array.isArray(list)) taken[k] = list.filter((v) => typeof v === 'string' && v.length < 24).slice(-limits.taken)
  const drops = (Array.isArray(s?.drops) ? s.drops : []).flatMap((o) => {
    if (!o || typeof o.key !== 'string' || typeof o.place !== 'string' || ![o.x, o.y, o.z, o.yaw].every(Number.isFinite)) return []
    const at = { key: o.key, place: o.place, x: o.x, y: o.y, z: o.z, yaw: o.yaw }
    if (o.t === 'gun') {
      const arm = readArm(o)
      return arm ? [{ ...at, t: 'gun', ...arm }] : []
    }
    if (o.t === 'blade' && foundBlades.includes(o.id))
      return [{ ...at, t: 'blade', id: o.id, ...(blades[o.id].wear ? { wear: Math.max(1, Math.min(blades[o.id].wear, Math.round(o.wear) || 1)) } : {}) }]
    if (o.t === 'part' && readPart(o.v)) return [{ ...at, t: 'part', v: readPart(o.v) }]
    return []
  })
  g.loose = { taken, drops: drops.slice(-limits.drops), seq: Number.isSafeInteger(s?.seq) ? s.seq : 0 }
}
