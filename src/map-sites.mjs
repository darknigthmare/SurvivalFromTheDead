import { bunker, districts, exits, obstacles, relays, wreck } from './world-layout.mjs'
import { pad, stations } from './outer-port.mjs'
import * as highland from './heights-layout.mjs'
import * as paris from './paris-layout.mjs'
import * as seine from './seine-layout.mjs'
import * as alps from './alps-layout.mjs'
import { barriers as station, panels } from './tokyo.mjs'
import { wardLayout } from './tokyo-layout.mjs'
import { solidItems, verge } from './map-fleet.mjs'

// Le contenu du stock pour chaque carte construite à la main. Les volumes
// viennent des mêmes listes que les collisions, jamais d'une copie.
const solids = (list, region) => list.flatMap((o) => solidItems(o, region))
const sites = (...lists) => lists.flat().filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z))

export function portItems() {
  const hosts = obstacles.filter((o) => ['cargo', 'building', 'hangar', 'residence'].includes(o.kind))
  return [
    ...solids(obstacles.filter((o) => ['car', 'crate', 'cargo', 'barrier'].includes(o.kind)), 'eu'),
    ...verge(obstacles.filter((o) => o.kind !== 'interior'), hosts, {
      region: 'eu',
      use: 'port work street rescue',
      every: 6,
      avoid: sites(exits, relays, stations, pad, bunker, wreck, districts.map((d) => ({ x: d.x, z: d.z, keep: 11 }))),
    }),
  ]
}
export function heightsItems() {
  const list = highland.objects
  const rows = list.filter((o) => ['median', 'rail'].includes(o.kind) && !o.site)
  return [
    ...solids(list.filter((o) => !o.site && ['car', 'lorry'].includes(o.kind)), 'eu'),
    ...verge(list, rows, {
      region: 'eu',
      use: 'road rescue military work',
      every: 9,
      avoid: sites(highland.sites.map((s) => ({ ...s, keep: 14 })), highland.portals.map((p) => p.entry), highland.uplinks, highland.landings),
    }),
  ]
}
export function parisItems() {
  const { vehicles, barricades, buildings, parisObstacles, stations: posts } = paris
  return [
    ...solids(vehicles, 'eu'),
    ...solids(barricades.map((o) => ({ ...o, kind: 'wall' })), 'eu'),
    ...verge(parisObstacles, buildings, {
      region: 'eu',
      use: 'street rescue market',
      every: 5,
      reach: 98,
      avoid: sites(posts, paris.hatches, paris.contacts, paris.landing, paris.line, paris.bypass),
    }).filter(
      (o) =>
        // Les passages couverts restent libres, entrée et sortie comprises.
        !paris.passages.some(
          (p) =>
            o.x > Math.min(p.left, p.right) - 2 &&
            o.x < Math.max(p.left, p.right) + 2 &&
            o.z > Math.min(p.front, p.back) - 2 &&
            o.z < Math.max(p.front, p.back) + 2,
        ),
    ),
  ]
}
export function seineItems() {
  const { barriers } = seine
  return [
    ...solids(barriers, 'eu'),
    ...verge(barriers, barriers.filter((o) => o.kind !== 'car'), {
      region: 'eu',
      use: 'street rescue military',
      every: 3.4,
      avoid: sites(seine.entries, seine.relay, seine.pier, { ...seine.gate, keep: 10 }),
    }),
  ]
}
export function stationItems() {
  return [
    ...solids(station.filter((o) => o.kind === 'van'), 'jp'),
    ...verge(station, station.filter((o) => o.kind === 'tower'), {
      region: 'jp',
      use: 'street station',
      every: 4.5,
      reach: 99,
      avoid: sites(Object.values(panels)),
    }),
  ]
}
export function wardItems(route) {
  const { obstacles: list, posts, port } = wardLayout(route)
  return [
    // Le brouillard du quartier ferme la vue bien avant 170 m.
    ...solids(list.filter((o) => ['van', 'container'].includes(o.kind)), 'jp').map((o) => ({ ...o, far: 170 })),
    ...verge(list, list.filter((o) => ['shop', 'hangar', 'container'].includes(o.kind)), {
      region: 'jp',
      use: port ? 'port work' : 'street',
      every: 8,
      avoid: sites(Object.values(posts)),
    }),
  ]
}
export function alpsItems() {
  const { chalets, shelters, fires, obstacles: list, grade } = alps
  return verge(list, chalets, {
    region: 'eu',
    use: 'farm work rescue park',
    every: 4.2,
    reach: 98,
    floor: (x, z) => grade(z),
    avoid: sites(shelters.map((s) => ({ ...s, keep: 9 })), fires, alps.stations, alps.contacts, alps.provisions),
  })
}
