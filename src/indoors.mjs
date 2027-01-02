import { cityOf, loftMap, loftsOf } from './earth-lofts.mjs'
import { floorAt } from './loft-plan.mjs'
import { furniture } from './bunker-layout.mjs'
import { vaultSpace } from './bunker.mjs'
import { objects, rise } from './heights-layout.mjs'
import { floorMap } from './heights-space.mjs'
import { interiors, nySpace } from './manhattan-layout.mjs'
import { breaker, leaks, metroSolids, metroStops, terminal } from './metro-layout.mjs'
import { metroFloor } from './metro.mjs'
import * as paris_ from './paris-layout.mjs'
import * as alps_ from './alps-layout.mjs'
import { wardLayout, wardWater } from './tokyo-layout.mjs'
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

// Rez-de-chaussée générés : chaque genre de meuble a son plateau, et chaque
// usage ce que l'on y oubliait. Le rien-à-prendre n'a pas de règle.
const low = (at, up = 0) => ({ at, h: (h) => h + 0.07 + up, only: (a, b) => !b })
const foot = (at) => ({ at, only: (a, b) => !b })
const tops = {
  rayon: foot([-0.34, 0, 0.34]), gondole: foot([-0.28, 0.28]), comptoir: low([-0.3, 0.02], 0.018), froid: foot([-0.25, 0.25]),
  tiroirs: foot([-0.25, 0.3]), banc: low([-0.25, 0.25]), panoplie: foot([-0.3, 0.3]), bar: low([-0.37, -0.13, 0.13, 0.37], 0.022), table: { ...low([0], 0.004), only: undefined },
  'vitrine-froide': low([-0.25, 0.25], 0.02), petrin: low([0.05], 0.002), machines: low([-0.3, 0.1], 0.002), portant: foot([-0.3, 0.3]), etabli: low([-0.12, 0.12], 0.006),
  boites: foot([-0.3, 0.3]), lit: low([-0.2], -0.005), bureau: low([0.14], 0.002), classeurs: foot([0]), armoire: foot([0]), palettier: foot([-0.36, 0, 0.36]), caisses: low([0]),
}
const goods = {
  epicerie: stores.supply,
  pharmacie: sanitary,
  quincaillerie: 'visserie ruban pieces planches *outil *piece cartouches',
  cafe: 'bouteille bouteille biscuits pain soupe *poche',
  boulangerie: 'pain pain biscuits fruits bouteille',
  laverie: 'chiffons chiffons alcool gourde comprimes',
  friperie: 'chiffons chiffons ruban gourde *poche',
  cycles: 'pieces visserie ruban *outil *piece',
  residence: 'chiffons fusee conserve bandage *poche',
  medecin: sanitary,
  bureau: 'bouteille biscuits comprimes ruban fusee *piece',
  entrepot: 'planches pieces visserie conserve cartouches *outil *arme',
}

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

// Paris, Kiri, Shio et les refuges alpins : étals, bancs et comptoirs peints
// dans le décor, à leur hauteur de dessin.
const boulevard = {
  stall: rule([-0.36, 0, 0.36], 'conserve pain fruits biscuits bouteille soupe'),
  car: rule([-0.3, 0.3], 'ruban pieces bouteille chiffons *outil *poche'),
  bus: rule([-0.3, 0.1, 0.35], 'chiffons bouteille biscuits comprimes *poche'),
  stack: rule([-0.3, 0.3], 'planches visserie cartouches chiffons *engin'),
  barricade: rule([0], 'cartouches bandage planches fusee *engin'),
}
const ward = {
  stop: rule([-0.3, 0.3], 'bouteille biscuits comprimes chiffons *poche', (h) => h + 0.002),
  van: rule([-0.3, 0.3], 'pieces ruban conserve *outil bouteille'),
  container: rule([0.3], 'visserie planches cartouches pieces *outil'),
}
const chalet = (id) => ({ clinic: sanitary, fuse: workshop, register: 'fusee ruban comprimes cartouches *piece', lodge: stores.supply })[id].split(' ')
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
// Chaque étage se fouille avec son propre plan : ses meubles, ses murs.
const homely = {
  cuisine: low([-0.3, 0.05, 0.34], -0.07), frigo: foot([0]), 'table-basse': low([0], -0.07), bibliotheque: foot([0]), chevet: low([0], -0.07), penderie: foot([-0.2, 0.2]),
  baignoire: foot([0]), lavabo: low([0.3], -0.07), canape: foot([-0.32, 0.3]), 'grande-table': low([-0.3, 0.05, 0.34], -0.07), 'lit-double': { ...low([0.2], -0.07), only: undefined },
}
const upkeep = {
  cuisine: stores.supply, frigo: stores.supply, 'table-basse': 'biscuits bouteille comprimes *poche', bibliotheque: 'fusee ruban comprimes cartouches', chevet: 'comprimes bandage cartouches *piece',
  penderie: 'chiffons chiffons *poche cartouches *arme', baignoire: 'chiffons alcool comprimes', lavabo: sanitary, canape: 'chiffons biscuits *poche', 'grande-table': goods.bureau, 'lit-double': 'chiffons bandage',
}
function upper(map, room, i) {
  const lofts = loftsOf(map, room)
  return (lofts?.floors ?? []).flatMap((plan, k) => {
    if (!plan) return []
    const view = loftMap(map, i * 8 + 2 * k), y = lofts.lift + floorAt(k)
    return plan.fixtures.flatMap(([u, d, w, z, h, kind], n) => {
      const r = homely[kind] ?? (tops[kind] && { ...tops[kind], h: tops[kind].h && ((a) => tops[kind].h(a) - 0.07) })
      if (!r) return []
      const pool = (upkeep[kind] ?? goods[room.program]).split(' ')
      return seats({ x: u, z: d, w, d: z, h, only: r.only }, { ...r, pool }, 's' + i + 'k' + k + 'f' + n, (x, zz, rad) => view.solid(x, zz, rad, 0), (a, b) => room.local(a, b), y)
    })
  })
}
function shops(map, keep) {
  return (map.shops ?? []).flatMap((room, i) => {
    if (!keep(room)) return []
    const turn = (u, d) => room.local(u, d)
    const pool = (goods[room.program] ?? stores[room.kind]).split(' ')
    const hit = (x, z, r) => map.solid(x, z, r, 0)
    const level = room.y ?? 0
    const own = (room.drawn ? room.fixtures : []).flatMap(([u, d, w, z, h, kind], n) =>
      tops[kind] ? seats({ x: u, z: d, w, d: z, h, only: tops[kind].only }, { ...tops[kind], pool }, 's' + i + 'f' + n, hit, turn, level + (tops[kind].h ? 0 : 0.06)) : [])
    const place = ([u, d, w, z, h], n, rear) => {
      const low = h < 1.5 && !(rear && room.kind === 'supply')
      const bunk = rear && room.kind === 'medical' && h < 1
      const top = !low ? undefined : rear ? () => (bunk ? 0.884 : h + 0.047) : () => (n === 1 ? 1.045 : h + 0.002)
      return seats({ x: u, z: d, w, d: z, h }, { at: bunk ? [-0.14] : [-0.27, 0.27], pool, h: top }, 's' + i + (rear ? 'r' : 'f') + n, hit, turn, level + (low ? 0 : 0.06))
    }
    return [
      ...own,
      ...(room.drawn ? [] : room.fixtures).flatMap((f, n) => place(f, n, false)),
      ...(room.rear?.fixtures ?? []).flatMap((f, n) => place(f, n, true)),
      ...upper(map, room, i),
    ]
  })
}
const kinds = (kind, rows) => rows.map((o) => ({ ...o, kind: o.kind && boulevard[o.kind] ? o.kind : kind }))
function paris(map, below, river) {
  const items = below ? kinds('stack', paris_.stacks)
    : river ? [] : [...kinds('stall', paris_.stalls), ...kinds('car', paris_.vehicles), ...kinds('barricade', paris_.barricades)]
  return list(items, boulevard, map).filter((s) => far(s, paris_.stations, 2.6))
}
function tokyo(map, route) {
  const plan = wardLayout(route)
  return list(plan.obstacles, ward, map).filter((s) => far(s, Object.values(plan.posts), 2.6) && !wardWater(route, s.x, s.z))
}
function alps(map) {
  const hit = probe(map)
  return alps_.shelters.flatMap((s, i) => {
    const pool = chalet(s.id)
    return [[0, -2.6, 3.8, 1.2], [6, -1, 2.4, 6], [-6, -1, 2.4, 6]].flatMap(([x, z, w, d], n) =>
      seats({ x: s.x + x, z: s.z + z, w, d, h: 1.118 }, { at: [-0.34, 0.05, 0.36], pool, h: (h) => h + 0.002 }, 'r' + i + '.' + n, hit, undefined, alps_.grade(s.z)))
  }).filter((s) => far(s, [alps_.fuse, alps_.register, alps_.clinic], 1.2))
}
// Le long du corridor, le chapitre change avec la colonne du joueur.
export const chapter = (g) => (g.phase === 'earth' && g.baseSpace?.stream ? g.baseSpace.stream.column(g.player.x) : '')
// Toutes les places meublées du lieu où se trouve ce joueur.
export function furnished(g) {
  if (g.phase === 'heights') return page('heights', apartments)
  if (g.phase === 'metro') return page('metro', platforms)
  if (g.phase === 'bunker') return page('bunker', () => list(furniture, vault, vaultSpace({})))
  if (g.phase === 'paris') {
    const { below, river } = g.paris ?? {}
    return page('paris ' + !!below + !!river, () => paris(g.baseSpace, below, river))
  }
  if (g.phase === 'tokyo') {
    const route = g.tokyo?.ward?.route
    return route ? page('kiri ' + route, () => tokyo(g.baseSpace, route)) : []
  }
  if (g.phase === 'alps') return page('alps', () => alps(g.baseSpace))
  const room = g.manhattan?.room
  if (room && room !== 'street')
    return page(room, () => list(interiors[room].map(facing), room === 'clinic' ? clinic : hall, nySpace(room)))
  const city = cityOf(g.baseSpace)
  if (g.phase === 'earth' && city?.shops?.length) {
    const { shops: rooms, stream } = city
    if (!stream) return page('shops ' + g.earth.id, () => shops(city, () => true))
    // Le long du corridor, seule la colonne du joueur et ses voisines comptent.
    const c = stream.column(g.player.x)
    return [c - 1, c, c + 1].filter((k) => rooms.some((s) => s.column === k)).flatMap((k) => page('utrecht ' + k, () => shops(city, (s) => s.column === k)))
  }
  return []
}
