import { fleetFor, scatter, vehicles } from './motor-catalog.mjs'
import { furnitureFor } from './prop-catalog.mjs'

// Habille les cartes construites à la main. Les volumes solides gardent leur
// empreinte au centimètre ; seul le modèle affiché change.
const mix = (x, z, salt = 0) =>
  scatter(Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663) ^ salt)
const open = new Set(['roadster', 'kei-truck', 'mini-pelle', 'pickup', 'pickup-us', 'plateau', 'porte-voiture', 'depanneuse', 'nacelle', 'grue-mobile', 'benne-legere', 'rouleau', 'voiturette'])

// Le modèle le plus proche du gabarit : on refuse d'étirer une citadine en
// camion. L'écart restant est absorbé par une échelle de quelques pour cent.
export function fitVehicle(o, region, use = 'street work rescue port road') {
  const length = Math.max(o.w, o.d),
    width = Math.min(o.w, o.d)
  const pool = [...new Set(fleetFor(region, use))].filter((v) => !open.has(v.id) && !['bike', 'light', 'trailer'].includes(v.build))
  const cost = (v) =>
    Math.abs(Math.log(length / v.L)) + Math.abs(Math.log(width / v.W)) * 0.7 + Math.abs(Math.log(o.h / v.H)) * 0.9
  const ranked = (pool.length ? pool : vehicles).map((v) => [cost(v), v]).sort((a, b) => a[0] - b[0])
  const good = ranked.filter(([c], i) => i < 9 && (i === 0 || c < Math.max(0.24, ranked[0][0] * 1.35)))
  const n = mix(o.x, o.z)
  const v = good[n % good.length][1]
  return {
    model: v.id,
    tint: v.paints[(n >>> 7) % v.paints.length],
    x: o.x,
    y: o.y ?? 0,
    z: o.z,
    yaw: (o.w > o.d ? Math.PI / 2 : 0) + ((n >>> 5) & 1 ? Math.PI : 0),
    scale: [width / v.W, o.h / v.H, length / v.L],
  }
}

const freight = [0xb3553a, 0x3f7188, 0xb98a44, 0x4d7a68, 0x8b8f90, 0x6f3b36, 0x2f5a7c]
// Un bloc de fret se compose de vrais conteneurs, côte à côte et superposés.
function stack(o) {
  const out = []
  const turned = o.w > o.d
  const along = Math.max(o.w, o.d),
    across = Math.min(o.w, o.d)
  const rows = Math.max(1, Math.round(across / 2.6)),
    cols = Math.max(1, Math.round(along / 12)),
    tiers = Math.max(1, Math.round(o.h / 2.6))
  const size = [across / rows, o.h / tiers, along / cols].map((v) => Math.round(v * 100) / 100)
  for (let t = 0; t < tiers; t++)
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const u = ((r + 0.5) / rows - 0.5) * across,
          v = ((c + 0.5) / cols - 0.5) * along
        const n = mix(o.x + u, o.z + v, t + 3)
        out.push({
          shape: 'cargo',
          size,
          x: o.x + (turned ? v : u),
          y: (o.y ?? 0) + t * size[1],
          z: o.z + (turned ? u : v),
          yaw: (turned ? Math.PI / 2 : 0) + ((n >>> 4) & 1 ? Math.PI : 0),
          tint: o.tint ?? freight[n % freight.length],
        })
      }
  return out
}
const sized = (shape, o) => {
  const turned = o.d > o.w
  return [
    {
      shape,
      size: [Math.max(o.w, o.d), o.h, Math.min(o.w, o.d)],
      x: o.x,
      y: o.y ?? 0,
      z: o.z,
      yaw: turned ? Math.PI / 2 : 0,
      tint: 0xffffff,
    },
  ]
}
export function solidItems(o, region) {
  switch (o.kind) {
    case 'car':
      return [fitVehicle(o, region, 'street')]
    case 'bus':
      return [fitVehicle(o, region, 'street road')]
    case 'van':
    case 'lorry':
      return [fitVehicle(o, region)]
    case 'container':
    case 'cargo':
      return stack(o)
    case 'crate':
      return sized('crate', o)
    case 'box':
      return sized('boxes', o)
    case 'barrier':
      return sized('divider', o)
    case 'wall':
      return sized(mix(o.x, o.z) % 3 ? 'rampart' : 'blocks', o)
  }
  return []
}

// Petit mobilier adossé aux façades et aux piles, hors des passages : chaque
// place est vérifiée contre tous les volumes et les lieux à garder libres.
const loose = new Set(
  'banc banc-beton corbeille poubelles benne sacs hydrant poteau-incendie boite-lettres boite-postale-us boite-rouge horodateur arceaux menu jardiniere pot-olivier kiosque-fleurs distributeur lanterne-pierre enseigne-japon caddie poussette fauteuil-roulant valises climatiseur armoire-elec fontaine-eau journaux cones barriere-route bidons caisses-secours pneus moteur palettes matelas meubles electromenager bougies caisse caisses futs palette-futs cuve palette-sacs briques touret groupe-electrogene projecteur brouette betonniere filets bottes souche caisses-armes palette-eau toilettes civiere buisson'.split(
    ' ',
  ),
)
export function verge(solids, hosts, { region, use, every = 7, avoid = [], limit = 1.25, floor, reach = Infinity }) {
  const pool = furnitureFor(region, use, limit).filter((p) => loose.has(p.id))
  const grid = new Map()
  const cell = (x, z) => Math.floor(x / 16) * 4096 + Math.floor(z / 16)
  for (const o of solids)
    for (let i = Math.floor((o.x - o.w / 2 - 2) / 16); i <= Math.floor((o.x + o.w / 2 + 2) / 16); i++)
      for (let j = Math.floor((o.z - o.d / 2 - 2) / 16); j <= Math.floor((o.z + o.d / 2 + 2) / 16); j++) {
        const key = i * 4096 + j
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key).push(o)
      }
  const clear = (x, z, pad, self) =>
    !(grid.get(cell(x, z)) ?? []).some(
      (o) =>
        !(o === self || (o.x === self.x && o.z === self.z && o.w === self.w && o.d === self.d)) &&
        Math.abs(x - o.x) < o.w / 2 + pad && Math.abs(z - o.z) < o.d / 2 + pad,
    )
  const out = []
  for (const o of hosts)
    for (const [nx, nz, length, half] of [
      [1, 0, o.d, o.w / 2],
      [-1, 0, o.d, o.w / 2],
      [0, 1, o.w, o.d / 2],
      [0, -1, o.w, o.d / 2],
    ])
      for (let t = every * 0.45; t < length - 1; t += every) {
        const u = t - length / 2
        const n = mix(o.x + nx * 31 + u, o.z + nz * 17 + u, 5)
        if (n % 10 > 6) continue
        const p = pool[(n >>> 4) % pool.length]
        // Un meuble mural est peu profond : il serre le mur. Les autres tiennent
        // entièrement devant la façade.
        const gap = half + (p.wall ? Math.min(0.62, p.size * 0.72) : p.size * 0.9) + 0.06
        const x = o.x + nx * gap + nz * u,
          z = o.z + nz * gap + nx * u
        if (Math.max(Math.abs(x), Math.abs(z)) > reach) continue
        if (!clear(x, z, p.size + 0.35, o)) continue
        if (avoid.some((a) => Math.hypot(a.x - x, a.z - z) < (a.keep ?? 4) + p.size)) continue
        out.push({ loose: p.size, prop: p.id, x, y: floor?.(x, z) ?? 0, z, yaw: Math.atan2(-nx, -nz) + (p.wall ? 0 : ((n >>> 11) % 30) * 0.01 - 0.15) })
      }
  return out
}
