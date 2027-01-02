import { furniture } from './bunker-layout.mjs'
import { vaultSpace } from './bunker.mjs'
import { objects, rise } from './heights-layout.mjs'
import { floorMap } from './heights-space.mjs'
import { interiors, nySpace } from './manhattan-layout.mjs'
import { breaker, leaks, metroSolids, metroStops, terminal } from './metro-layout.mjs'
import { metroFloor } from './metro.mjs'
import { nearbySurfaces } from './sim-space.mjs'

// Le butin des intérieurs se pose sur le mobilier déjà dessiné : plan de
// travail, lit, comptoir, pied d'un casier. Chaque règle donne la hauteur
// réelle du plateau, les places le long du bord et ce qu'on y laisse.
// `h` : hauteur du meuble → hauteur du plateau ; absent, l'objet est au pied.
const rule = (at, pool, h) => ({ at, pool: pool.split(' '), h })
const sanitary = 'bandage bandage trousse antidote comprimes alcool'
const workshop = 'visserie pieces ruban *piece *outil'
const homes = {
  bed: rule([0.3], 'chiffons chiffons *poche comprimes surin', () => 0.65),
  bunk: rule([0.3], 'chiffons chargeurs *poche bandage', () => 0.63),
  sofa: rule([-0.2], 'chiffons biscuits bouteille comprimes', () => 0.52),
  table: rule([-0.28, 0.12], 'conserve conserve pain fruits soupe biscuits bouteille', () => 0.752),
  desk: rule([-0.33, 0.33], 'cartouches chargeurs fusee ruban *piece', () => 0.752),
  kitchen: rule([-0.21, 0.21], 'soupe conserve conserve', (h) => h + 0.061),
  sink: rule([-0.39, 0.39], 'bouteille bouteille gourde chiffons alcool', (h) => h + 0.06),
  drawers: rule([-0.28, 0.28], 'bandage comprimes chiffons ruban *poche', (h) => h + 0.06),
  case: rule([-0.18, 0.18], '*arme cartouches chargeurs *engin plaque', (h) => h + 0.002),
  drum: rule([0], 'ruban visserie chiffons', (h) => h + 0.002),
  rack: rule([-0.25, 0.25], 'planches visserie conserve *outil bouteille'),
}
const subway = {
  bench: rule([-0.29, 0.29], 'bouteille biscuits comprimes chiffons *poche', () => 0.529),
  cabinet: rule([-0.2, 0.2], workshop + ' fusee', (h) => h + 0.002),
  locker: rule([-0.3, 0.3], 'chiffons ruban bouteille bandage *outil'),
  vending: rule([-0.25, 0.25], 'biscuits bouteille fruits'),
  generator: rule([0.4], 'pieces visserie'),
}
const hall = {
  bed: rule([0.2], sanitary, () => 0.816),
  counter: rule([-0.38, 0.4], 'comprimes bouteille biscuits fusee *poche', (h) => h + 0.006),
  desk: rule([-0.38, 0.42], 'cartouches ruban fusee comprimes *piece', (h) => h + 0.006),
  bench: rule([-0.3, 0.3], 'bouteille biscuits chiffons', () => 0.588),
  sofa: rule([-0.3, 0.3], 'chiffons biscuits bouteille *poche', () => 0.588),
  shelf: rule([-0.3, 0.2], 'conserve conserve soupe bouteille'),
  mail: rule([-0.25, 0.3], 'biscuits chiffons ruban'),
}
const clinic = {
  ...hall,
  counter: rule([-0.38, 0.4], sanitary, hall.counter.h),
  desk: rule([-0.38, 0.42], sanitary, hall.desk.h),
  shelf: rule([-0.3, 0.2], sanitary),
}
const vault = {
  desk: rule([-0.32, 0.32], 'cartouches chargeurs *piece fusee', (h) => h * 0.79 + 0.052),
  // Entre deux claviers : le milieu, ou un demi-pupitre à côté.
  console: rule((w) => [Math.round(w / 0.81) % 2 ? 0.5 / Math.round(w / 0.81) : 0], 'fusee ruban comprimes *piece', (h) => h * 0.79 + 0.052),
  bench: rule([-0.3, 0.25], 'alcool antidote comprimes', (h) => h * 0.79 + 0.052),
  bed: rule([0.15], sanitary, () => 0.945),
  low: rule([-0.2, 0.2], 'cartouches chargeurs *engin', (h) => h + 0.034),
  rack: rule([-0.25, 0.25], 'conserve pieces cartouches planches'),
  shelves: rule([-0.3, 0.3], 'bouteille chiffons conserve ruban'),
  lockers: rule([-0.25, 0.25], '*arme chargeurs plaque bandage'),
  generator: rule([0.3], 'pieces visserie *outil'),
}
const stores = { medical: sanitary, ammo: 'cartouches cartouches chargeurs *piece *engin *arme', supply: 'conserve soupe pain biscuits bouteille fruits' }

const sides = [[0, 1], [1, 0], [-1, 0], [0, -1]]
const probe = (map) => (x, z, r) =>
  map.solid
    ? map.solid(x, z, r, 0)
    : nearbySurfaces({ baseSpace: map }, x, z, 0.5).some((b) => x > b.left - r && x < b.right + r && z > b.back - r && z < b.front + r)

// Un objet se pose au bord d'où l'on peut le prendre : il faut la place de se
// tenir debout juste devant. Sinon, la place n'existe pas.
function seats(o, r, key, hit, turn = (u, v) => ({ x: u, z: v }), y0 = 0) {
  const { x, z, w, d, h } = o
  const long = w >= d
  // Le dossier d'une banquette ou les oreillers excluent un côté ou deux.
  const order = long ? sides : [sides[1], sides[2], sides[0], sides[3]]
  const top = r.h?.(h)
  const inset = top === undefined ? -0.24 : Math.min(0.24, Math.min(w, d) / 2)
  const at = typeof r.at === 'function' ? r.at(Math.max(w, d)) : r.at
  return at.flatMap((f, n) => {
    for (const [a, b] of order) {
      if (o.only && !o.only(a, b)) continue
      const along = f * (a ? d : w),
        edge = (a ? w : d) / 2
      const spot = (k) => turn(x + (a ? a * (edge + k) : along), z + (b ? b * (edge + k) : along))
      const stand = spot(top === undefined ? 0.82 : 0.48)
      if (hit(stand.x, stand.z, 0.37)) continue
      const rest = spot(-inset),
        hand = spot(top === undefined ? 0.3 : 0.14)
      if (top === undefined && hit(rest.x, rest.z, 0.1)) continue
      const front = Math.atan2(stand.x - rest.x, stand.z - rest.z)
      return [{ key: key + '.' + n, pool: r.pool, x: rest.x, y: y0 + (top ?? 0.012), z: rest.z, yaw: front, hand, stand }]
    }
    return []
  })
}
const list = (items, rules, space, keep = () => true) => {
  const hit = probe(space)
  return items.flatMap((o, i) => (rules[o.kind] && keep(o) ? seats(o, rules[o.kind], 'm' + i, hit) : []))
}
// Une banquette ne se sert que du côté de l'assise.
const facing = (o) =>
  o.kind === 'sofa' || o.kind === 'bench' ? { ...o, only: (a, b) => (o.w > o.d ? b > 0 : a === -Math.sign(o.x)) } : o

const pages = new Map()
const page = (key, make) => {
  if (!pages.has(key)) pages.set(key, make())
  return pages.get(key)
}
const far = (o, points, r) => points.every((p) => Math.hypot(p.x - o.x, p.z - o.z) > r)
function apartments() {
  return objects.flatMap((o, i) => {
    const r = o.site && homes[o.kind]
    if (!r) return []
    const sofa = o.kind === 'sofa' ? { ...o, only: (a, b) => b > 0 } : o
    return seats(sofa, r, 'm' + i, probe(floorMap(o.floor, o.site)), undefined, o.floor * rise)
  })
}
function platforms() {
  const hazards = [breaker, terminal, ...leaks, ...metroStops.map((s) => s.lift)]
  return list(metroSolids, subway, metroFloor).filter((s) => far(s, hazards, 2.6))
}
function shops(map) {
  return (map.shops ?? []).flatMap((room, i) => {
    const turn = (u, d) => room.local(u, d)
    const pool = stores[room.kind].split(' ')
    const hit = (x, z, r) => map.solid(x, z, r, 0)
    const level = map.ground?.(room.x, room.z) ?? 0
    const place = ([u, d, w, z, h], n, rear) => {
      const low = h < 1.5 && !(rear && room.kind === 'supply')
      const bunk = rear && room.kind === 'medical' && h < 1
      const top = !low ? undefined : rear ? () => (bunk ? 0.884 : h + 0.047) : () => (n === 1 ? 1.045 : h + 0.002)
      return seats({ x: u, z: d, w, d: z, h }, { at: bunk ? [-0.14] : [-0.27, 0.27], pool, h: top }, 's' + i + (rear ? 'r' : 'f') + n, hit, turn, level + (low ? 0 : 0.06))
    }
    return [
      ...room.fixtures.flatMap((f, n) => place(f, n, false)),
      ...(room.rear?.fixtures ?? []).flatMap((f, n) => place(f, n, true)),
    ]
  })
}
// Toutes les places meublées du lieu où se trouve ce joueur.
export function furnished(g) {
  if (g.phase === 'heights') return page('heights', apartments)
  if (g.phase === 'metro') return page('metro', platforms)
  if (g.phase === 'bunker') return page('bunker', () => list(furniture, vault, vaultSpace({})))
  const room = g.manhattan?.room
  if (room && room !== 'street')
    return page(room, () => list(interiors[room].map(facing), room === 'clinic' ? clinic : hall, nySpace(room)))
  if (g.phase === 'earth' && g.baseSpace?.shops?.length) return page('shops ' + g.earth.id, () => shops(g.baseSpace))
  return []
}
