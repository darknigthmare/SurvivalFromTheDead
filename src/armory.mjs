// Same compact code on disk and in a join request. No numeric stat supplied by
// clients ever reaches the simulation. Each possible tuple is bounded and cached.
export const weapons = {
  rifle: { name: 'FA-47', damage: 37, mag: 30, rate: 10, rpm: 600, range: 95, reload: 1.8, pellets: 1 },
  smg: { name: 'Vesper 9', damage: 25, mag: 40, rate: 15, rpm: 900, range: 54, reload: 1.45, pellets: 1 },
  shotgun: { name: 'Bastion 12', damage: 22, mag: 8, rate: 1.5, rpm: 90, range: 33, reload: 2.3, pellets: 8 },
}

export const standard = '00000'
const valid = /^[0-2]{4}[0-3]$/
export function readMods(raw) {
  const clean = {}
  for (const id of Object.keys(weapons)) {
    const code = raw?.[id]
    if (typeof code === 'string' && valid.test(code) && code !== standard) clean[id] = code
  }
  return clean
}
const cache = new Map()
const capacities = { rifle: [30, 22, 42], smg: [40, 30, 54], shotgun: [8, 6, 10] }

export function tuned(id, mods) {
  if (!Object.hasOwn(weapons, id)) id = 'rifle'
  const raw = mods?.[id]
  const code = typeof raw === 'string' && valid.test(raw) ? raw : standard
  const key = id + code
  if (cache.has(key)) return cache.get(key)
  const [optic, muzzle, feed, stock, paint] = [...code].map(Number)
  const base = weapons[id]
  const weapon = Object.freeze({
    ...base,
    id,
    code,
    optic,
    muzzle,
    feed,
    stock,
    paint,
    // Optic 1 trades acquisition speed for a narrower FOV. Optic 2 is wide.
    zoom: [1, 1.76, 0.84][optic],
    ads: 15 * [1, 0.74, 1.26][optic] * [1, 1.08, 0.87][feed] * [1, 0.89, 1.11][stock],
    noise: [6, 2.4, 8][muzzle],
    radius: [1, 0.47, 1.18][muzzle],
    range: Math.round(base.range * (muzzle === 1 ? 0.83 : 1)),
    mag: capacities[id][feed],
    reload: Math.round(base.reload * [1, 0.75, 1.28][feed] * 100) / 100,
    fatigue: [1, 1.1, 0.94][stock],
    kick: [1, 1.03, 0.69][muzzle] * [1, 0.78, 1.22][stock],
    spread: [1, 1.05, 0.91][muzzle] * [1, 0.83, 1.15][stock],
    flash: [1, 0.17, 1][muzzle],
  })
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
