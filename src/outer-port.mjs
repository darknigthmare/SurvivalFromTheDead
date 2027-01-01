import { atCustoms } from './operations.mjs'
// Coordinates in metres. The three switching yards are open on both
// short sides; two independent feeds can power the southern landing pad.
export const stations = [
  { x: -135, z: 17, mark: 'O', name: 'Ateliers de la Madrague', stock: 'medical' },
  { x: 135, z: 17, mark: 'E', name: 'Forme de radoub', stock: 'ammo' },
  { x: -58, z: 135, mark: 'S', name: 'Faisceau des Arnavaux', stock: 'supply' },
]
export const pad = { x: 0, z: 179, kind: 'yard', name: 'Dépôt Sud' }
export const connected = (g) => (g?.mission?.feeds?.length ?? 0) >= 2
export const switchable = (g) =>
  g?.phase === 'ground' && !g.war && !g.duel && g.mode !== 'royale' && g.mode !== 'infected' && !atCustoms(g)
export const outerRoads = [
  ...[-192, -155, -115, 115, 155, 192].map((x) => [x, 60, 8, 280]),
  ...[-79, -39, 0, 39, 79].map((x) => [x, 155, 8, 90]),
  ...[115, 155, 192].map((z) => [0, z, 400, 8]),
  ...[-49, -2, 38].flatMap((z) => [-155, 155].map((x) => [x, z, 90, 8])),
]
export function expandPort(obstacles) {
  const put = (kind, x, z, w, d, h, style = 0) => obstacles.push({ kind, x, z, w, d, h, style, outer: true })
  for (const z of [66, 55.8]) put('stranded', -110.35, z, 2.52, 8.35, 2.93)
  let seq = 0
  function block(x, z, zone) {
    const n = seq++
    const station = stations.find((s) => s.x === x && s.z === z)
    if (station) {
      // A sheltered direct crossing or a detour behind a pair of solid vans.
      for (const s of [-1, 1]) {
        put('workshop', x + s * 11.6, z, 6.4, 25, 6.9, n % 3)
        put('cargo', x + s * 5.7, z + s * 6.2, 2.44, 12.19, 2.59, n % 4)
        put('pallet', x + s * 5.7, z - s * 5.6, 1.2, 0.8, 1.152)
        put('barrier', x - s * 2.7, z + s * 11, 3.5, 0.75, 1)
      }
      put('switch', x, z - 1.08, 1.14, 0.7, 1.52, stations.indexOf(station))
      return
    }
    if (zone === 1 && n % 3 !== 0) {
      for (const s of [-1, 1]) {
        put('cargo', x + s * 6, z + 3, 2.44, 12.19, 2.59 * (1 + ((n + (s > 0 ? 1 : 0)) % 2)), n % 4)
        put('cargo', x + s * 7, z - 7.35, 12.19, 2.44, 2.59, (n + 2) % 4)
      }
      put('pallet', x + 2.7, z + 5.4, 1.2, 0.8, 1.152)
      return
    }
    const compact = z === -64
    const housing = zone === -1 && n % 3 !== 0
    const w = 17 + (n % 7),
      h = housing ? 10.3 + (n % 4) * 3.02 : 7.6 + (n % 3)
    put(
      housing ? 'residence' : 'workshop',
      x + ((n % 3) - 1) * 1.25,
      z - 1,
      w,
      compact ? 14 : 18 + (n % 6),
      h,
      n % 4,
    )
    if (compact) return
    if (n % 3 === 0) put('car', x + 5, z + 13, 4.5, 2, 1.53, n % 2)
    else if (n % 3 === 1) put('barrier', x - 6, z + 13, 3.5, 0.75, 1)
    else put('pallet', x - 1, z + 13, 1.2, 0.8, 1.152)
  }
  for (const s of [-1, 1]) {
    // Recesses leave the 8 m ring free, with cover halfway between junctions.
    for (const z of [-37, 12, 52, 109, 142, 182]) {
      put('car', s * 149.3, z, 2, 4.5, 1.53, z > 50 ? 2 : 0)
      put('barrier', s * 160.4, z === 109 ? 108 : z + 4, 0.75, 3.5, 1)
    }
    for (const z of [-64, -26, 17, 58, 96, 135, 174]) for (const x of [135, 174]) block(x * s, z, s)
    for (const x of [19, 58, 97]) for (const z of [135, 174]) block(x * s, z, 0)
  }
}
