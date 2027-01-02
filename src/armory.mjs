import { weapons, selectGun, isHandgun, isStockless } from './weapon-catalog.mjs'
export { weapons, selectGun, issueGun, gunIds, scrapIds, isHandgun, isLoose, isStockless, allotment, spare } from './weapon-catalog.mjs'

// Five-character saves stay byte-for-byte compatible. Extended codes append
// foregrip, rail device, optic mounting and barrel. Wire input contains no stats.
export const standard = '00000'
const legacy = /^[0-2]{4}[0-3]$/
const extended = /^[0-7][0-6][0-4][0-5][0-6][0-6][0-6][0-4][0-4]$/
const expand = (code) => code.padEnd(9, '0')
export const compress = (code) =>
  code.endsWith('0000') && legacy.test(code.slice(0, 5)) ? code.slice(0, 5) : code
export const slots = ['optic', 'muzzle', 'feed', 'stock', 'paint', 'grip', 'device', 'mount', 'barrel']
export const limits = [7, 6, 4, 5, 6, 6, 6, 4, 4]

const closed = { revolver: [1, 2, 3, 5, 7, 8], lever: [7], twin: [1, 2, 7], crossbow: [1, 2, 7, 8] }
// Un cloueur d'atelier n'accepte que ce qui se visse sur son capot.
const shut = (gun) => (gun.craft && gun.family === 'pistol' ? [1, 2, 3, 5, 7, 8] : closed[gun.family])
export function compatible(id, index, part) {
  if (
    !Number.isInteger(part) ||
    part < 0 ||
    part > limits[index] ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= limits.length
  )
    return false
  if (!part) return true
  const family = weapons[selectGun(id)].family
  // Emplacements sans objet sur ces mécanismes : ni canon fileté, ni chargeur.
  if (shut(weapons[selectGun(id)])?.includes(index)) return false
  if (index === 3 && isStockless(weapons[selectGun(id)])) return false
  if (Object.hasOwn(closed, family)) {
    if (index === 0 && part === 7) return false
    if (index === 5 && part < 5) return false
  }
  if (isHandgun(weapons[selectGun(id)])) {
    if (index === 0 && [3, 5, 6].includes(part)) return false
    if (index === 5 && part < 5) return false
  }
  if (family === 'scatter' && index === 5 && part === 4) return false
  return true
}
function validate(id, code) {
  if (typeof code !== 'string') return standard
  if (legacy.test(code)) {
    // Les anciens codes restent lus tels quels, sauf sur les mécanismes fermés.
    if (!shut(weapons[id])) return code
    return [...code].every((v, k) => compatible(id, k, +v)) ? code : standard
  }
  if (!extended.test(code)) return standard
  if (![...code].every((v, k) => compatible(id, k, +v))) return standard
  return compress(code)
}

export function readMods(raw) {
  const clean = {}
  if (!raw || typeof raw !== 'object') return clean
  for (const id of Object.keys(weapons)) {
    if (!Object.hasOwn(raw, id)) continue
    const code = validate(id, raw[id])
    if (code !== standard) clean[id] = code
  }
  return clean
}

// Peers need the equipped model only. Keep the rest of each private locker
// on the server for weapon changes at the shelter.
export function equippedMods(player) {
  const id = selectGun(player.gun)
  const code = validate(id, player.mods?.[id])
  return code === standard ? {} : { [id]: code }
}

const capacities = {
  rifle: [30, 22, 42],
  smg: [40, 30, 54],
  shotgun: [8, 6, 10],
}
function capacity(base, feed) {
  if (!feed) return base.mag
  if (feed === 3) return base.mag
  if (feed === 4) return Math.max(2, Math.floor(0.88 * base.mag))
  return capacities[base.id]?.[feed] ?? Math.round(base.mag * (feed === 1 ? 0.74 : 1.33))
}
const cache = new Map()
const aimScale = {
  assault: 1,
  pdw: 1,
  scatter: 1,
  marksman: 0.91,
  support: 0.73,
  burst: 1.02,
  pistol: 1.25,
  precision: 0.69,
  revolver: 1.12,
  lever: 0.98,
  twin: 1.04,
  crossbow: 0.88,
}
const hipScale = {
  assault: 1,
  pdw: 0.82,
  scatter: 1,
  marksman: 1.14,
  support: 1.36,
  burst: 0.96,
  pistol: 0.76,
  precision: 1.5,
  revolver: 0.84,
  lever: 1.05,
  twin: 1,
  crossbow: 1.1,
}
const heft = {
  assault: 1,
  pdw: 1,
  scatter: 1,
  marksman: 1.02,
  support: 1.21,
  burst: 0.99,
  pistol: 0.88,
  precision: 1.13,
  revolver: 0.9,
  lever: 1.02,
  twin: 1,
  crossbow: 0.97,
}
const zooms = [1, 1.76, 0.84, 2.4, 1.16, 4, 6, 0.94]
const laser = [null, '#ff4534', '#61ff9a', null, null, '#ff4a38', '#79e7ff']
const lights = [
  [63, 40, 0.43, 0xfff5dc],
  [63, 40, 0.43, 0xfff5dc],
  [63, 40, 0.43, 0xfff5dc],
  [106, 36, 0.67, 0xffead1],
  [146, 68, 0.29, 0xe1eeff],
  [91, 48, 0.43, 0xfffaeb],
  [63, 40, 0.43, 0xfff5dc],
].map(([intensity, distance, angle, color]) => Object.freeze({ intensity, distance, angle, color }))

export function tuned(id, mods) {
  id = selectGun(id)
  const code = validate(id, mods?.[id])
  const key = id + code
  const saved = cache.get(key)
  if (saved) return saved
  const parts = Object.freeze([...expand(code)].map(Number))
  const [optic, muzzle, feed, stock, paint, grip, device, mount, barrel] = parts
  const base = weapons[id]
  const zoom = optic
    ? zooms[optic]
    : base.family === 'precision'
      ? 3.2
      : base.family === 'marksman'
        ? 1.76
        : 1
  const count = capacity(base, feed)
  const radius = (base.silent ? 0.14 : 1) * [1, 0.47, 1.18, 0.92, 0.6, 1.07, 1.14][muzzle] * [1, 1.09, 1, 0.96, 0.93][barrel]
  const ads =
    15 *
    aimScale[base.family] *
    [1, 0.74, 1.26, 0.71, 1.09, 0.61, 0.48, 1.16][optic] *
    [1, 1.08, 0.87, 1.06, 1.04][feed] *
    [1, 0.89, 1.11, 0.82, 0.95, 1.035][stock] *
    [1, 0.93, 1.08, 1.03, 0.82, 1.06, 0.96][grip] *
    [1, 1, 1, 0.93, 0.91, 0.89, 0.97][device] *
    [1, 1.08, 1.14, 0.91, 0.94][mount] *
    [1, 1.13, 0.91, 1.065, 0.81][barrel]
  const spread =
    [1, 1.05, 0.91, 1, 0.98, 0.85, 0.77][muzzle] *
    [1, 0.83, 1.15, 0.88, 0.92, 1.04][stock] *
    [1, 0.89, 0.94, 0.87, 1, 0.97, 0.94][grip] *
    [1, 1.12, 0.93, 1, 0.82][barrel]
  const hip =
    hipScale[base.family] *
    [1, 0.73, 0.68, 1, 1, 0.79, 0.64][device] *
    [1, 0.79, 0.91, 0.89, 1.09, 0.83, 0.88][grip] *
    spread
  const recoil =
    base.impulse *
    [1, 1.03, 0.69, 0.97, 1.09, 0.79, 0.96][muzzle] *
    [1, 0.78, 1.22, 0.84, 0.83, 0.95][stock] *
    [1, 0.8, 0.93, 0.94, 0.93, 1, 0.91][grip] *
    [1, 1.06, 1.04, 0.91, 0.86][mount] *
    [1, 1.12, 0.93, 1.04, 0.8][barrel]
  const weapon = Object.freeze({
    ...base,
    id,
    code,
    parts,
    optic,
    muzzle,
    feed,
    stock,
    paint,
    grip,
    device,
    mount,
    barrel,
    zoom,
    ads,
    spread,
    hip,
    kick: recoil,
    radius,
    noise: base.silent ? 1.2 : [6, 2.4, 8, 4.9, 3.3, 7.2, 7.6][muzzle],
    range: Math.min(
      95,
      Math.round(
        base.range * [1, 0.83, 1, 0.99, 0.94, 0.97, 0.98][muzzle] * [1, 0.84, 1.13, 1.02, 1.08][barrel],
      ),
    ),
    pen: base.pen * [1, 0.86, 1.09, 0.97, 1.12][barrel],
    mag: count,
    reload: Math.round(base.reload * [1, 0.75, 1.28, 0.86, 0.96][feed] * 100) / 100,
    fatigue:
      heft[base.family] *
      [1, 1.1, 0.94, 1.13, 1.07, 0.97][stock] *
      [1, 1, 1, 1.1, 0.9][feed] *
      [1, 1.04, 1, 0.98, 1.12, 0.98, 1.01][grip] *
      [1, 1, 1, 1.03, 1.05, 1.06, 1.02][device] *
      [1, 1.02, 0.985, 1.06, 1.09][mount] *
      [1, 0.92, 1.06, 0.94, 1.15][barrel],
    flash: base.silent ? 0 : [1, 0.17, 1, 0.36, 0.25, 0.8, 0.93][muzzle],
    laser: laser[device],
    light: lights[device],
    bipod: grip === 4,
    // Vary the report of the weapon, without changing its damage.
    tone: [1, 0.49, 1.14, 0.87, 0.61, 1.06, 1.15][muzzle],
  })
  // Bound memory independently of the number of possible combinations.
  if (cache.size >= 512) cache.delete(cache.keys().next().value)
  cache.set(key, weapon)
  return weapon
}

// Redistribution, never a free refill. Called at deployment, before any
// additional rounds from the outpost. A returned loadout cannot mint ammo.
export function fitMods(player, id, raw) {
  player.mods = readMods(raw)
  const next = tuned(id, player.mods)
  const total = player.ammo + player.reserve
  player.ammo = Math.min(next.mag, total)
  player.reserve = total - player.ammo
  return next
}

export function zoomFov(fov, aim, sprint, spec) {
  const normal = fov - 22
  const focus =
    spec.zoom === 1 ? normal : (360 / Math.PI) * Math.atan(Math.tan((normal * Math.PI) / 360) / spec.zoom)
  return fov + (focus - fov) * aim + sprint * 4
}

export const braced = (spec, p) => spec.bipod && p.speed < 0.2 && !p.vy && p.aim > 0.8 && !p.reload
export function shotCone(spec, p, aim) {
  // The standing first round keeps a fixed centre. Moving or sustained
  // hip fire blooms outwards, settling during a measured pause or ADS.
  const bloom = Math.min(1, (p.speed ?? 0) / 4.5)
  const cone = (0.0104 * bloom + 0.016 * (p.volley ?? 0)) * spec.hip
  return aim ? cone * 0.15 * (braced(spec, p) ? 0.28 : 1) : cone
}
