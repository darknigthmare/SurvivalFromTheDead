import { add } from './scavenger-inventory.mjs'

// Ce qu'un véhicule transporte se lit sur sa carrosserie. Chaque lot garde la
// valeur d'un coffre ordinaire ; un sac plein donne six cartouches à la place.
const sort = (text, give) => ({ text, give })
const carry = (key, n) => (g, p) => add(p.raid?.bag ?? g.raid.bag, key, n)
const sorts = {
  soins: sort('1 soin', (g, p) => ++p.medkits),
  police: sort('10 cartouches', (g, p) => (p.reserve += 10)),
  outils: sort('2 pièces', carry('parts', 2)),
  vivres: sort('2 rations', carry('food', 2)),
  famille: sort('2 bandages', carry('bandage', 2)),
  chantier: sort('3 planches', carry('wood', 3)),
  divers: sort('6 cartouches', (g, p) => (p.reserve += 6)),
}
const of = (kind, ids) => ids.split(' ').map((id) => [id, kind])
const byModel = new Map([
  ...of('soins', 'ambulance-fourgon navette'),
  ...of('police', 'police police-us police-jp police-fourgon commandement fourgon-blinde'),
  ...of('outils', 'electricien fourgon fourgon-echelle fourgon-compact fourgonnette tv'),
  ...of('vivres', 'food-truck fourgon-frigo livraison ludospace'),
  ...of('famille', 'break break-evacuation break-coffre break-bois monospace monospace-grand suv suv-urbain suv-grand'),
  ...of('chantier', 'pickup pickup-us benne-legere kei-truck'),
])
export const bootOf = (car) => sorts[byModel.get(car.model) ?? 'divers']
export function emptyBoot(g, goods) {
  if (goods.give(g, g.player)) return goods.text
  g.player.reserve += 6
  return '6 cartouches'
}
