import { clear, distance } from './sim-space.mjs'
import { spot } from './earth-program.mjs'
import { first, floorAt, furnishLoft, housed, riseOf, slab, stairPlan, storey } from './loft-plan.mjs'
import { notices } from './infected-motion.mjs'
import { audible } from './survival.mjs'
import { spawn } from './sim-actors.mjs'
import { wander } from './earth-roam.mjs'

// Les étages ne touchent pas la carte partagée : chaque niveau est une vue
// posée sur la ville. `loft` tient en un entier par corps : pièce × 8 + état,
// impair dans une volée, pair sur un palier, absent dans la rue.
export const loftable = (g) => g.phase === 'earth' && !g.squad && !g.net && !g.manhattan
export const cityOf = (map) => map?.origin ?? map
const into = (r, x, z) => [(x - r.x) * r.tx + (z - r.z) * r.tz, (x - r.x) * r.tz - (z - r.z) * r.tx]

// Nombre d'étages : ce que la hauteur réelle du bâtiment permet, trois au plus.
export function loftsOf(map, room) {
  if (room.lofts !== undefined) return room.lofts
  room.lofts = null
  if (!room.drawn || !housed.has(room.program) || room.width < 4.9 || room.depth < 6.4) return null
  const lift = room.y ?? 0
  let count = 0
  next: for (let k = 1; k <= 3; k++) {
    const top = lift + floorAt(k) + storey + (map.ground ? 0.95 : 0.1)
    for (let d = 0.6; d < room.depth - 0.2; d += 0.8)
      for (const u of [-0.42, 0, 0.42]) {
        const p = room.local(u * room.width, d)
        if (!map.solid(p.x, p.z, 0, top)) break next
      }
    count = k
  }
  if (!count) return null
  const { width: W, depth: D, side } = room
  const n = spot(room.x, room.z, 401)
  return (room.lofts = {
    count, lift, stair: stairPlan(W, D, side),
    floors: [null, ...Array.from({ length: count }, (_, i) => furnishLoft(room.program, i + 1, W, D, side, n))],
  })
}
// Pièces rangées par cases de 32 m : la recherche suit chaque corps.
const grids = new WeakMap()
function roomNear(map, x, z) {
  const shops = map.shops
  if (!shops?.length) return -1
  if (!grids.has(shops)) {
    const grid = new Map()
    shops.forEach((r, i) => {
      if (!r.drawn || !housed.has(r.program)) return
      for (let a = Math.floor((r.x - 16) / 32); a <= Math.floor((r.x + 16) / 32); a++)
        for (let b = Math.floor((r.z - 16) / 32); b <= Math.floor((r.z + 16) / 32); b++) {
          const k = a + b * 4096
          if (!grid.has(k)) grid.set(k, [])
          grid.get(k).push(i)
        }
    })
    grids.set(shops, grid)
  }
  for (const i of grids.get(shops).get(Math.floor(x / 32) + Math.floor(z / 32) * 4096) ?? []) {
    const r = shops[i], [u, d] = into(r, x, z)
    if (d > -0.5 && d < r.depth + 0.2 && Math.abs(u) < r.width / 2 + 0.2) return i
  }
  return -1
}
const clampTo = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const ramp = (s, k, d) => floorAt(k) + riseOf(k) * clampTo((d - s.from) / s.run, 0, 1)

const levels = new WeakMap()
export function loftMap(map, code) {
  if (!levels.has(map)) levels.set(map, new Map())
  const known = levels.get(map)
  if (known.has(code)) return known.get(code)
  const room = map.shops[code >> 3], lofts = room && loftsOf(map, room)
  const mode = code & 7, k = mode >> 1, flight = mode & 1
  if (!lofts || mode < 1 || mode > lofts.count * 2) return
  const { stair: s, lift, count, floors } = lofts
  const { width: W, depth: D } = room
  const half = W / 2
  const lane = (u) => Math.abs(u - s.u) <= s.hw + 0.02
  const well = (d) => d > s.from && d < s.to
  const box = (u, d, [a, b, w, c], r = 0) => Math.abs(u - a) < w / 2 + r && Math.abs(d - b) < c / 2 + r
  const outside = (u, d) => d < -0.55 || d > D + 0.3 || Math.abs(u) > half + 0.25
  // Plan de marche d'un étage : murs, garde-corps, cloison et meubles.
  const floor = (i, u, d, r = 0) => {
    if (Math.abs(u) > half - 0.08 - r || d < 0.13 + r || d > D - 0.12 - r) return true
    if (Math.abs(u - s.u) <= s.hw + 0.02 + r && d > s.from + 0.15 - r && d < s.to - 0.15 + r) return true
    const f = floors[i]
    return f.walls.some((w) => box(u, d, w, r)) || f.fixtures.some((w) => box(u, d, w, r))
  }
  const plane = (x, z) => {
    const [u, d] = into(room, x, z)
    if (outside(u, d)) return map.solid(x, z, 0, 0)
    if (!flight) return floor(k, u, d)
    // Les limons ne commencent qu'après la première marche : on entre de biais.
    if (d > s.from + 0.4 && d < s.to - 0.3) return !lane(u)
    if (d > s.from && d < s.to && lane(u)) return false
    if (d >= s.to - 0.3) return floor(k + 1, u, d)
    if (k) return floor(k, u, d)
    return lane(u) && d > 0.3 ? false : map.solid(x, z, 0, 0)
  }
  // Volume réel, pour les balles et le regard : tous les niveaux à la fois.
  const mass = (x, z, y) => {
    const [u, d] = into(room, x, z), h = y - lift
    if (h < 0 || outside(u, d)) return map.solid(x, z, 0, y)
    if (h > floorAt(count) + storey) return map.solid(x, z, 0, y)
    const inside = Math.abs(u) <= half - 0.06 && d >= 0.12 && d <= D - 0.1
    const shaft = inside && lane(u) && well(d)
    if (h < first) {
      if (shaft) return h < ramp(s, 0, d)
      return h >= first - slab ? inside || d > -0.1 : map.solid(x, z, 0, y)
    }
    const i = Math.min(count, Math.floor((h - first) / storey) + 1), t = h - floorAt(i)
    if (shaft) return i < count ? h < ramp(s, i, d) && h > ramp(s, i, d) - 0.34 : t > storey - slab
    if (t > storey - slab) return d > -0.1
    if (!inside) {
      if (d < 0.12 && Math.abs(u) <= half) {
        if (d < -0.13) return false
        return !floors[i].windows.some(([a, w, lo, hi]) => Math.abs(u - a) < w / 2 && t > lo && t < hi)
      }
      return d > -0.13
    }
    if (floors[i].walls.some((w) => box(u, d, w))) return true
    return floors[i].fixtures.some((w) => t < w[4] && box(u, d, w))
  }
  const around = (x, z, pad, hit) => {
    if (!pad) return hit(x, z)
    const r = Math.min(pad, flight ? 0.22 : 0.25)
    // Sur un palier, test exact : une cloison de 12 cm passerait entre les points.
    if (!flight && hit === plane) {
      const [u, d] = into(room, x, z)
      if (!outside(u, d)) return floor(k, u, d, r)
    }
    for (const a of [-r, 0, r]) for (const b of [-r, 0, r])
      if (hit(x + a * room.tx + b * room.tz, z + a * room.tz - b * room.tx)) return true
    return false
  }
  const view = Object.create(map)
  Object.assign(view, {
    origin: map, code, room,
    solid: (x, z, pad = 0, h = 0) => around(x, z, pad, h ? (a, b) => mass(a, b, h) : plane),
    ground(x, z) {
      const [u, d] = into(room, x, z)
      if (outside(u, d)) return map.ground?.(x, z) ?? 0
      if (!lane(u)) return lift + floorAt(flight && d >= s.to ? k + 1 : k)
      if (flight) return lift + ramp(s, k, d)
      return lift + (well(d) ? ramp(s, k - 1, d) : floorAt(k))
    },
    visible(a, b, h, j, pad = 0) {
      const dx = b.x - a.x, dz = b.z - a.z
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz), h || j ? Math.abs(j - h) : 0) * 5))
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = a.x + dx * t, z = a.z + dz * t
        if (view.solid(x, z, pad, h || j ? h + (j - h) * t || 1e-6 : 0)) return false
      }
      return true
    },
  })
  known.set(code, view)
  return view
}
// Le monde vu depuis ce corps. Rien à faire tant que tous sont dans la rue.
export function useLevel(g, b) {
  const city = cityOf(g.baseSpace)
  const next = (b.loft && loftMap(city, b.loft)) || city
  if (g.baseSpace !== next) g.baseSpace = next
}
// Étage d'un corps ; une demi-valeur au milieu d'une volée.
export function tier(map, b) {
  if (!b.loft) return 0
  const k = (b.loft & 7) >> 1
  if (!(b.loft & 1)) return k
  const room = cityOf(map).shops[b.loft >> 3], { stair } = room.lofts, [, d] = into(room, b.x, b.z)
  return d <= stair.from ? k : d >= stair.to ? k + 1 : k + 0.5
}
// À appeler après chaque pas : le corps change de niveau aux deux bouts d'une
// volée, là où les deux plans coïncident.
export function climb(g, b) {
  const city = cityOf(g.baseSpace)
  const was = b.loft
  let code = was
  if (!code) {
    const i = roomNear(city, b.x, b.z)
    if (i < 0 || b.vehicleId != null) return
    const room = city.shops[i], lofts = loftsOf(city, room)
    if (!lofts) return
    const { stair: s } = lofts, [u, d] = into(room, b.x, b.z)
    if (Math.abs(u - s.u) > s.hw - 0.05 || d < 0.3 || d > s.from + 0.6) return
    code = i * 8 + 1
    if (loftMap(city, code).solid(b.x, b.z, Math.min(b.radius ?? 0.32, 0.32))) return
  } else {
    const room = city.shops[code >> 3]
    const { stair: s, count } = room.lofts, [u, d] = into(room, b.x, b.z)
    const k = (code & 7) >> 1, base = code & ~7
    const lane = Math.abs(u - s.u)
    let to = code
    if (code & 1) {
      if (d < s.from && (lane > s.hw + 0.05 || d < 0.2)) to = k ? base + 2 * k : 0
      else if (d > s.to && (lane > s.hw + 0.05 || d > s.to + 0.8)) to = base + 2 * k + 2
    } else if (lane < s.hw - 0.05) {
      if (d <= s.from && k < count) to = base + 2 * k + 1
      else if (d >= s.to && d < s.to + 0.75) to = base + 2 * k - 1
    }
    if (to === code) return
    const map = to ? loftMap(city, to) : city
    if (map.solid(b.x, b.z, Math.min(b.radius ?? 0.32, 0.32))) return
    code = to
  }
  if (code) b.loft = code
  else {
    delete b.loft
    // Au pied de l'escalier, un infecté regagne d'abord l'allée centrale.
    if (b !== g.player) b.landed = { ...city.shops[was >> 3].local(0, 0.95), until: g.time + 2.2 }
  }
  useLevel(g, b)
  if (!b.vy) b.y = g.baseSpace.ground?.(b.x, b.z) ?? 0
}
// Plancher réel sous un point, quel que soit le niveau du joueur.
export function floorUnder(g, x, z, y) {
  const city = cityOf(g.baseSpace), base = city.ground?.(x, z) ?? 0
  if (y - base < 0.9) return base
  const i = roomNear(city, x, z), lofts = i >= 0 && loftsOf(city, city.shops[i])
  if (!lofts) return base
  const [u, d] = into(city.shops[i], x, z), { stair: s, count, lift } = lofts
  const list = [base]
  const shaft = Math.abs(u - s.u) <= s.hw + 0.03 && d > s.from && d < s.to
  for (let k = 0; k <= count; k++) {
    if (shaft && k < count) list.push(lift + ramp(s, k, d))
    if (!shaft && k) list.push(lift + floorAt(k))
  }
  return list.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a))
}

// Chemin sur un étage, par cases de 25 cm : au plus dix mètres sur onze.
const q = 0.25
function route(map, room, k, a, goal) {
  const view = loftMap(map, map.shops.indexOf(room) * 8 + 2 * k)
  const r = 0.25
  if (view.visible(a, goal, 0, 0, r)) return goal
  const w = Math.ceil(room.width / q) + 1, h = Math.ceil(room.depth / q) + 1
  const spotOf = (i) => room.local((i % w) * q - room.width / 2, Math.floor(i / w) * q)
  const near = (p) => {
    const [u, d] = into(room, p.x, p.z)
    let best = -1, score = Infinity
    for (let i = 0; i < w * h; i++) {
      const e = Math.hypot((i % w) * q - room.width / 2 - u, Math.floor(i / w) * q - d)
      if (e >= score || e > 1.4) continue
      const c = spotOf(i)
      if (view.solid(c.x, c.z, r)) continue
      best = i
      score = e
    }
    return best
  }
  const from = near(a), to = near(goal)
  if (from < 0 || to < 0) return goal
  const next = new Int32Array(w * h).fill(-1), queue = [to]
  next[to] = to
  for (let n = 0; n < queue.length && next[from] < 0; n++)
    for (const d of [1, -1, w, -w]) {
      const j = queue[n] + d
      if (j < 0 || j >= w * h || next[j] >= 0 || (Math.abs(d) === 1 && Math.floor(j / w) !== Math.floor(queue[n] / w))) continue
      const c = spotOf(j)
      if (view.solid(c.x, c.z, r)) continue
      next[j] = queue[n]
      queue.push(j)
    }
  if (next[from] < 0) return goal
  let i = from, dest = spotOf(from)
  for (let n = 0; n < 24 && i !== to; n++) {
    i = next[i]
    const c = spotOf(i)
    // Trop près du garde-corps pour voir la case suivante : y aller quand même.
    if (!view.visible(a, c, 0, 0, r)) {
      if (!n && distance(a, dest) < 0.16) dest = c
      break
    }
    dest = c
  }
  return dest
}
// Le prochain pas vers un autre étage, ou vers un point du même.
export function stairway(g, a, room, target, goal) {
  const city = cityOf(g.baseSpace), { stair: s } = room.lofts
  const t = tier(city, a), [u, d] = into(room, a.x, a.z)
  const at = (x, y) => room.local(x, y)
  // Dans la volée, viser court recentre le corps entre les limons.
  const go = (up) => at(s.u, up ? Math.min(s.to + 0.5, Math.max(d, 0.6) + 0.7) : Math.max(s.from - 0.5, d - 0.7))
  if (t % 1) return target > t ? go(true) : target < t ? go(false) : goal
  // Au bout d'une volée, s'écarter de côté pour prendre pied sur le palier.
  if (a.loft & 1) {
    const k = (a.loft & 7) >> 1
    if (t > k ? target <= k : target > k) return go(t <= k)
    return at(s.u - s.side * (s.hw + 0.55), t > k ? s.to + 0.45 : k ? s.from - 0.5 : 1.1)
  }
  if (t === target) {
    if (t) return route(city, room, t, a, goal)
    // Redescendu : sortir de l'axe de la volée rend la main à la rue.
    return at(s.u - s.side * 1.3, 0.7)
  }
  const up = target > t
  const inLane = Math.abs(u - s.u) < s.hw - 0.12
  const ready = inLane && (up ? d < s.from + 0.1 && (t || a.loft) : d > s.to - 0.1)
  if (ready) return go(up)
  if (t) return route(city, room, t, a, at(s.u, up ? s.from - 0.5 : s.to + 0.45))
  // Au rez-de-chaussée, la trame de 50 cm impose de passer à 1,2 m du seuil.
  const edge = s.u - s.side * (s.hw + 0.5)
  return Math.abs(u - s.u) < s.hw + 0.75 && d < s.from + 0.2 ? at(s.u, 1.2) : at(edge, 1.2)
}
// Un infecté ne voit ni ne frappe à travers un plancher : il prend l'escalier.
export function chase(g, a, p, d) {
  const city = cityOf(g.baseSpace)
  const room = city.shops[(a.loft || p.loft) >> 3]
  if (!room?.lofts) return false
  const ta = tier(city, a), tp = tier(city, p)
  const together = (a.loft || 0) >> 3 === (p.loft || 0) >> 3 && !!a.loft && !!p.loft
  if (!a.loft && d > 18) return false
  const level = Math.abs(a.y - p.y) < 0.95 && d < 1.7
  const noise = g.noise && g.noise.until > g.time && distance(g.noise, a) < audible(g, 52 * (g.noise.radius ?? 1))
  const steps = p.speed > 2 && d < (p.speed > 5 ? 11 : 6)
  const sight = (level || (together && ta === tp)) && notices(g, a, p, d)
  if (noise || steps || sight || g.extraction) a.climbing = g.time + 9
  a.target = null
  a.waypoint = null
  a.think = 0.13 + (a.id % 5) * 0.02
  if (!(a.climbing > g.time)) {
    if (!a.loft && a.walk) wander(g, a)
    return true
  }
  if (sight || (together && ta === tp)) a.lastSeen = { x: p.x, z: p.z, until: g.time + 2.3 }
  if (level && clear(a, p, 0, 0, Math.min(a.radius, 0.2), g)) {
    a.target = p
    a.waypoint = d > 1.05 ? p : null
    return true
  }
  if (!a.loft) {
    const [u, e] = into(room, a.x, a.z)
    const home = Math.abs(u) < room.width / 2 && e > 0.75 && e < room.depth
    const door = !home && e > -0.9 && e < 1 && Math.abs(u) < 1.2
    a.waypoint = door ? room.local(0, 1.2) : home ? stairway(g, a, room, Math.max(1, tp), p) : g.navigate(a, room.local(0, 1), g.time)
    return true
  }
  a.waypoint = stairway(g, a, room, together ? tp : 0, p)
  if (together && ta === tp) a.target = p
  return true
}
// Ceux qui n'ont pas pu sortir. Tirés du lieu, réveillés au premier passage.
export function populate(g) {
  const p = g.player
  if (!p.loft) return
  const q = g.earth, i = p.loft >> 3
  if (q.lofts?.includes(i)) return
  ;(q.lofts ??= []).push(i)
  const room = cityOf(g.baseSpace).shops[i], { count, lift } = room.lofts
  const back = g.baseSpace
  for (let k = 1; k <= count; k++) {
    const n = spot(room.x, room.z, 500 + k)
    for (let j = 0; j < [0, 1, 1, 2][n % 4]; j++) {
      const code = i * 8 + 2 * k, map = loftMap(cityOf(back), code)
      for (let t = 0; t < 30; t++) {
        const r = spot(room.x + t * 1.7, room.z + j * 3.1, 600 + k)
        const at = room.local((((r % 997) / 997) - 0.5) * (room.width - 1), room.depth * (0.45 + 0.5 * (((r >>> 11) % 991) / 991)))
        if (map.solid(at.x, at.z, 0.36)) continue
        g.baseSpace = map
        const a = spawn(g, n % 3 ? 'walker' : 'sleeper', at)
        if (a) Object.assign(a, { loft: code, y: lift + floorAt(k), yaw: (r % 628) / 100 })
        break
      }
    }
  }
  g.baseSpace = back
}
export const validLoft = (map, code) => code === undefined || (Number.isSafeInteger(code) && code > 0 && code < 8192 && !!loftMap(map, code))
