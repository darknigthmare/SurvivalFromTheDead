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
export const paintOf = (v, n) => v.paints[n % v.paints.length]

// La caisse solide prend les cotes du modèle affiché : on ne bute plus
// contre un coin vide et l'on peut s'abriter derrière un vrai fourgon.
export function assign(car, region) {
  const choices = pool(region, car.truck),
    n = spot(car.x, car.z, car.id)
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
export function island(x, z, region, order) {
  const n = spot(x, z, 77)
  if (order % 5 > 2) {
    const names = (islands[region] ?? islands.eu).split(' ')
    const id = names[n % names.length],
      [across, along, h] = extents[id]
    // Les objets regardent -z : leur largeur suit la chaussée.
    return { prop: id, l: across, w: along, h, turn: Math.PI / 2, label: propById.get(id).label }
  }
  const choices = fleetFor(region, 'street work rescue', { short: 6, length: 13, width: 2.6 }).filter(
    (v) => !['plant', 'light'].includes(v.build) && !['grue-mobile', 'nacelle'].includes(v.id),
  )
  const v = choices[(n >>> 3) % choices.length]
  return { model: v.id, tint: paintOf(v, n >>> 11), l: v.L / 2, w: v.W / 2, h: v.H, turn: 0, label: v.label }
}

// Petit mobilier et deux-roues le long des bordures. Ils ne bloquent pas la
// marche : rien ici ne dépasse la hauteur des yeux ni un mètre de rayon.
const low = new Set(
  'banc banc-beton corbeille poubelles benne sacs potelets hydrant poteau-incendie boite-lettres boite-postale-us boite-rouge horodateur parcmetre arceaux menu jardiniere pot-olivier kiosque-fleurs lanterne-pierre enseigne-japon caddie poussette fauteuil-roulant valises climatiseur armoire-elec fontaine fontaine-eau journaux cones barriere-police barriere-route bidons caisses-secours pneus moteur palettes matelas electromenager bougies caisse gravats cabine'.split(' '),
)
export function dress(map, plan, region) {
  const out = []
  const choices = furnitureFor(region, 'street park rescue', 1.15).filter((p) => low.has(p.id))
  const bikes = fleetFor(region, 'street', { length: 2.5, width: 1.1 }).filter((v) =>
    ['bike'].includes(v.build),
  )
  for (const p of plan)
    for (const s of p.spots ?? []) {
      const n = spot(s.x, s.z)
      // Dos à la façade, face à la chaussée.
      const yaw = Math.atan2(-s.face.x, -s.face.z)
      const ground = map.ground?.(s.x, s.z) ?? 0
      if (bikes.length && n % 10 < 3) {
        const v = bikes[(n >>> 5) % bikes.length]
        out.push({
          model: v.id,
          tint: paintOf(v, n >>> 11),
          x: s.x,
          y: ground + 0.03,
          z: s.z,
          yaw: yaw + 0.5 + ((n >>> 7) % 20) * 0.012,
        })
      } else {
        const o = choices[(n >>> 5) % choices.length]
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
