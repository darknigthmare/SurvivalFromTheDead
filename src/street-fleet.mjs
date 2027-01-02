import { fleetFor, scatter, vehicleById } from './motor-catalog.mjs'
import { furnitureFor, propById } from './prop-catalog.mjs'

// Qui stationne où. Les positions restent celles du plan de circulation ;
// ce module ne choisit que les modèles, selon la région du monde.
export const regions = { nyc: 'na', monaco: 'eu', utrecht: 'eu', berlin: 'eu', tokyo: 'jp', massilia: 'eu' }
const spot = (x, z, salt = 0) =>
  scatter(Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663) ^ salt)
// Silhouettes trop basses ou ouvertes pour servir d'abri derrière la caisse.
const unfit = new Set(['mini-pelle', 'balayeuse', 'kei-truck', 'benne-legere', 'pickup', 'pickup-us', 'roadster'])
const pools = new Map()
function pool(region, truck) {
  const key = region + truck
  if (!pools.has(key)) {
    const list = truck
      ? fleetFor(region, 'street work rescue', { short: 4.7, length: 5.95, width: 2.35 }).filter((v) => v.H > 1.85)
      : fleetFor(region, 'street', { short: 3.45, length: 4.95, width: 2 }).filter((v) => v.H < 1.95)
    pools.set(
      key,
      list.filter((v) => !unfit.has(v.id)),
    )
  }
  return pools.get(key)
}
// Qui s'arrête là. Devant un commerce, son livreur ou son artisan ; sur une
// grande voie, taxis, police et secours ; dans une rue, les voitures du coin.
const set = (s) => new Set(s.split(' '))
const trades = {
  epicerie: set('fourgon-frigo fourgon livraison ludospace break porteur-leger'),
  pharmacie: set('ambulance-fourgon citadine polyvalente taxi-jaune taxi-parisien'),
  medecin: set('ambulance-fourgon break monospace taxi-jaune taxi-parisien'),
  cafe: set('food-truck fourgon-frigo fourgonnette taxi-jaune taxi-parisien'),
  boulangerie: set('fourgonnette ludospace fourgon-compact fourgon'),
  quincaillerie: set('fourgon-echelle fourgon pickup-us electricien benne-legere plateau'),
  cycles: set('fourgon-compact fourgonnette break fourgon'),
  laverie: set('ludospace fourgonnette compacte polyvalente fourgon'),
  friperie: set('ludospace citadine coccinelle fourgon fourgon-compact'),
  residence: set('break monospace compacte citadine suv-urbain fourgon pickup-us'),
  bureau: set('berline berline-carree commandement coupe navette fourgon-blinde'),
  entrepot: set('fourgon fourgon-compact fourgon-echelle porteur-leger plateau benne electricien'),
}
const classes = {
  avenue: set('taxi-jaune taxi-parisien taxi-noir police police-fourgon commandement berline berline-carree suv navette ambulance-fourgon tv fourgon fourgon-blinde suv-grand bus bus-imperiale trolley pompiers pompiers-us grande-echelle bus-scolaire limousine depanneuse'),
  rue: set('citadine citadine-retro coccinelle polyvalente compacte compacte-sport berline break break-coffre break-evacuation monospace ludospace suv-urbain suv coupe cabriolet muscle fourgonnette fourgon fourgon-compact fourgon-echelle pickup-us electricien suv-grand ordures livraison porteur-leger depanneuse minibus'),
  campagne: set('break break-evacuation ludospace fourgonnette suv electricien berline-carree fourgon fourgon-compact fourgon-echelle benne-legere porteur-leger plateau benne tractopelle chargeuse'),
  parc: set('police commandement taxi-parisien break ambulance-fourgon police-fourgon fourgon navette tv bus nacelle'),
}
const classOf = (here) => (here.park ? 'parc' : here.rural ? 'campagne' : here.width >= 9 ? 'avenue' : 'rue')
function suited(list, here, truck, n) {
  if (!here) return list
  // Une fois sur cinq, un véhicule de passage : la rue reste une rue.
  const wanted = [here.trade && (n >>> 13) % 10 < 7 && trades[here.trade], (n >>> 17) % 10 < 8 && classes[classOf(here)]]
  for (const ids of wanted) {
    const some = ids ? list.filter((v) => ids.has(v.id)) : []
    if (some.length) return some
  }
  return list
}
export const paintOf = (v, n) => v.paints[n % v.paints.length]

// La caisse solide prend les cotes du modèle affiché : on ne bute plus
// contre un coin vide et l'on peut s'abriter derrière un vrai fourgon.
export function assign(car, region, here) {
  const n = spot(car.x, car.z, car.id)
  const choices = suited(pool(region, car.truck), here, car.truck, n)
  const v = choices[n % choices.length]
  car.model = v.id
  car.tint = paintOf(v, n >>> 9)
  car.l = v.L / 2
  car.w = v.W / 2
  car.h = v.H
  car.fit = car.truck ? [v.W / 2.26, v.H / 2.16, v.L / 5.42] : [v.W / 1.94, v.H / 1.56, v.L / 4.44]
  car.label = v.label
  return car
}

// Gros véhicules, barrages et grands édicules : des îlots pleins, posés en
// plus du parc existant là où l'on peut tourner tout autour.
const islands = {
  eu: 'abribus kiosque colonne etal sacs-sable glissiere-beton tente-secours',
  na: 'abribus etal sacs-sable glissiere-beton tente-secours',
  jp: 'abribus etal sacs-sable glissiere-beton tente-secours',
}
const extents = {
  abribus: [1.95, 0.75, 2.5],
  kiosque: [1.3, 1.3, 3],
  colonne: [0.8, 0.8, 4],
  etal: [1.28, 0.75, 2.3],
  'sacs-sable': [1.3, 0.35, 0.7],
  'glissiere-beton': [1.45, 0.3, 0.88],
  'tente-secours': [1.6, 2.05, 2.5],
}
// Un abribus borde une avenue, un étal un commerce, un barrage un carrefour.
const sited = (names, here) => {
  if (!here) return names
  const fit = names.filter((id) =>
    id === 'abribus' ? here.width >= 9 || here.park
    : id === 'etal' || id === 'kiosque' ? here.trade || here.width >= 9 || here.park
    : id === 'colonne' ? here.width > 2 && !here.rural
    : id === 'tente-secours' ? here.corner || here.park || ['pharmacie', 'medecin'].includes(here.trade)
    : here.corner || here.width >= 9 || here.rural)
  return fit.length ? fit : names
}
export function island(x, z, region, order, here) {
  const n = spot(x, z, 77)
  if (order % 5 > 2) {
    const names = sited((islands[region] ?? islands.eu).split(' '), here)
    const id = names[n % names.length],
      [across, along, h] = extents[id]
    // Les objets regardent -z : leur largeur suit la chaussée.
    return { prop: id, l: across, w: along, h, turn: Math.PI / 2, label: propById.get(id).label }
  }
  const choices = fleetFor(region, 'street work rescue', { short: 6, length: 13, width: 2.6 }).filter(
    (v) => !['plant', 'light'].includes(v.build) && !['grue-mobile', 'nacelle'].includes(v.id),
  )
  const fit = suited(choices, here, true, n)
  const v = fit[(n >>> 3) % fit.length]
  return { model: v.id, tint: paintOf(v, n >>> 11), l: v.L / 2, w: v.W / 2, h: v.H, turn: 0, label: v.label }
}

// Petit mobilier et deux-roues le long des bordures. Ils ne bloquent pas la
// marche : rien ici ne dépasse la hauteur des yeux ni un mètre de rayon.
// Chaque réverbère reçoit une seule scène : ses places racontent une même
// chose au lieu de tirer chacune un objet au hasard.
const themes = {
  // Devant les commerces.
  epicerie: 'caddie caisse palettes caddie corbeille sacs poubelles',
  pharmacie: 'fauteuil-roulant caisses-secours banc corbeille poussette barriere-police',
  medecin: 'fauteuil-roulant caisses-secours valises banc barriere-police',
  cafe: 'menu jardiniere pot-olivier menu banc corbeille +velo',
  boulangerie: 'menu kiosque-fleurs pot-olivier caisse corbeille +velo',
  quincaillerie: 'palettes caisse bidons pneus moteur gravats',
  cycles: 'arceaux +velo +velo pneus +velo moteur caisse',
  laverie: 'electromenager caddie sacs electromenager poubelles',
  friperie: 'valises sacs menu matelas poussette caddie',
  residence: 'poubelles boite-lettres matelas poussette jardiniere +velo bougies',
  bureau: 'jardiniere corbeille banc cabine armoire-elec +moto',
  entrepot: 'palettes caisse bidons pneus benne palettes',
  // Ailleurs, selon la voie.
  collecte: 'poubelles sacs poubelles electromenager matelas',
  deuxroues: 'arceaux +velo +velo arceaux +moto +velo',
  motos: '+moto +moto horodateur +moto potelets',
  repos: 'banc corbeille jardiniere banc fontaine-eau banc-beton',
  stationnement: 'horodateur potelets corbeille boite-lettres parcmetre potelets',
  reseaux: 'armoire-elec poteau-incendie hydrant potelets climatiseur cabine journaux boite-postale-us',
  exode: 'valises poussette caddie valises sacs fauteuil-roulant',
  barrage: 'barriere-police cones barriere-police barriere-route caisses-secours bidons',
  chantier: 'cones barriere-route gravats palettes cones',
  recueil: 'bougies banc bougies jardiniere',
  parc: 'banc corbeille fontaine-eau banc banc-beton jardiniere',
  quai: 'caisse valises potelets banc bidons corbeille',
  piste: 'banc-beton potelets corbeille pneus bidons gravats',
}
// Poids de chaque scène, puis retouches propres à la ville.
const places = {
  avenue: 'stationnement 5 reseaux 4 exode 3 repos 2 deuxroues 2 motos 2 barrage 1 collecte 1',
  rue: 'collecte 5 deuxroues 3 stationnement 3 exode 2 reseaux 2 motos 2 recueil 1 chantier 1',
  passage: 'repos 5 deuxroues 2 collecte 2 recueil 1 exode 2',
  carrefour: 'barrage 5 stationnement 2 reseaux 2 exode 2 chantier 2',
  parc: 'parc 7 deuxroues 2 exode 2 recueil 1',
  quai: 'quai 6 repos 2 exode 2',
  campagne: 'piste 5 deuxroues 2 chantier 2 exode 1',
}
const accents = { nyc: { reseaux: 4, collecte: 3 }, monaco: { repos: 4, motos: 5, stationnement: 2 }, utrecht: { deuxroues: 9 }, berlin: { deuxroues: 2 } }
export function themeFor(here, n, city) {
  if (here.trade && n % 10 < 8) return here.trade
  const site = here.park ? 'parc' : here.quay ? 'quai' : here.rural ? 'campagne' : here.corner ? 'carrefour' : here.width >= 9 ? 'avenue' : here.width > 2 ? 'rue' : 'passage'
  const words = places[site].split(' ')
  const rows = []
  for (let k = 0; k < words.length; k += 2) rows.push([words[k], +words[k + 1] + (accents[city]?.[words[k]] ?? 0)])
  let pick = (((n >>> 4) % 4093) / 4093) * rows.reduce((s, r) => s + r[1], 0)
  for (const [name, w] of rows) if ((pick -= w) < 0) return name
  return rows[0][0]
}
const stocks = new Map()
function stockOf(region) {
  if (!stocks.has(region)) {
    const props = new Map(furnitureFor(region, 'street park rescue port work', 1.15).map((p) => [p.id, p]))
    const bikes = fleetFor(region, 'street', { length: 2.5, width: 1.1 }).filter((v) => v.build === 'bike')
    stocks.set(region, { props, velo: bikes.filter((v) => v.id.startsWith('velo')), moto: bikes.filter((v) => !v.id.startsWith('velo')) })
  }
  return stocks.get(region)
}
// Ce qui n'existe qu'une fois par pâté de maisons, et l'écart entre deux.
const rare = {
  horodateur: 55, parcmetre: 14, cabine: 110, 'boite-lettres': 95, 'boite-postale-us': 95, hydrant: 45, 'poteau-incendie': 60,
  journaux: 50, 'armoire-elec': 45, 'fontaine-eau': 70, 'banc-beton': 9, climatiseur: 30, menu: 5, arceaux: 5, 'caisses-secours': 12, 'kiosque-fleurs': 30, 'fauteuil-roulant': 9, bougies: 4, benne: 25, caddie: 2.5,
}
// Deux places de part et d'autre de chaque porte ouverte, contre la façade.
function thresholds(map, rooms) {
  return rooms.map((room) => {
    const o = room.local(0, 0), q = room.local(0, -1)
    const face = { x: q.x - o.x, z: q.z - o.z }
    const spots = []
    for (const u of [-2.35, 2.35, -3.55, 3.55]) {
      const half = room.drawn ? room.width / 2 + 0.5 : 6
      const p = room.local(u, -0.72), clear = room.local(u, -1.5)
      if (Math.abs(u) + 0.4 > half || map.solid(p.x, p.z, 0.45) || map.solid(clear.x, clear.z, 0.6)) continue
      if (Math.abs((map.ground?.(p.x, p.z) ?? 0) - (map.ground?.(clear.x, clear.z) ?? 0)) > 0.16) continue
      spots.push({ ...p, face })
    }
    return { x: room.x, z: room.z, spots, trade: true }
  })
}
export function dress(map, lamps, region, context = null, city = '', rooms = []) {
  const out = []
  const seen = new Map()
  const fronts = thresholds(map, rooms)
  // Les devantures d'abord : un réverbère voisin leur laisse la place.
  const plan = [...fronts, ...lamps]
  const spaced = (id, s) => {
    const gap = rare[id]
    if (!gap) return true
    const list = seen.get(id) ?? []
    if (list.some((q) => Math.hypot(q.x - s.x, q.z - s.z) < gap)) return false
    seen.set(id, [...list, s])
    return true
  }
  const stock = stockOf(region)
  const scenes = Object.fromEntries(Object.entries(themes).map(([id, text]) => [id, text.split(' ').filter((t) => t[0] === '+' || stock.props.has(t))]))
  for (const p of plan) {
    if (!p.spots?.length) continue
    const seed = spot(p.x, p.z, 901)
    const here = context?.(p.x, p.z) ?? { width: p.width }
    const scene = scenes[p.trade ? here.trade : themeFor(here, seed, city)]
    for (const [k, s] of p.spots.entries()) {
      const n = spot(s.x, s.z)
      // Une place sur six reste vide : le trottoir respire.
      if (n % 6 === 0 && !p.trade) continue
      if (!p.trade && fronts.some((f) => Math.abs(f.x - s.x) + Math.abs(f.z - s.z) < 12 && f.spots.some((q) => Math.hypot(q.x - s.x, q.z - s.z) < 1.3))) continue
      // Dos à la façade, face à la chaussée.
      const yaw = Math.atan2(-s.face.x, -s.face.z)
      const ground = map.ground?.(s.x, s.z) ?? 0
      const token = scene[(k + (seed >>> 9)) % scene.length]
      if (!spaced(token, s)) continue
      if (token[0] === '+') {
        const list = stock[token.slice(1)],
          v = list[(n >>> 5) % list.length]
        // Rangés en épi, tous du même côté.
        out.push({ model: v.id, tint: paintOf(v, n >>> 11), x: s.x, y: ground + 0.03, z: s.z, yaw: yaw + 0.5 + ((n >>> 7) % 20) * 0.008 })
        continue
      }
      const o = stock.props.get(token)
      out.push({
        loose: extents[o.id] ? 0 : o.size,
        prop: o.id,
        x: s.x,
        y: ground + 0.02,
        z: s.z,
        yaw: yaw + (o.wall ? 0 : ((n >>> 9) % 60) * 0.01 - 0.3),
      })
    }
  }
  return out
}
export { vehicleById }
