// Datum is the platform, y = 0. Local coordinates are NEVER city coordinates.
// Every exit is attached to a real surface wall and an underground lift.
export const metroStops = [
  { x: -103, z: 17, name: 'Fort', direction: 1, lift: { x: -54, z: 8.36 }, tint: 0x138b96 },
  { x: 10, z: 48, name: 'Saint-Roch', direction: -1, lift: { x: 54, z: 8.36 }, tint: 0xc7692a },
]
export const breaker = { x: 0, z: 8.2 }
export const terminal = { x: 54, z: -2.3, name: 'M2 · Saint-Roch', kind: 'train' }
export const leaks = [
  { x: -13, z: -1.45, w: 5.7, d: 5.55 },
  { x: 15, z: -1.45, w: 5.7, d: 5.55 },
]
export const platform = { left: -67, right: 67, front: -4.24, back: 9, tunnel: 38, rail: -6.12 }
// Silhouette intérieure de la voiture de tête, cotée sur le modèle Massilia-204.
// Les bancs et montants réduisent la largeur de l'allée, les cloisons
// séparent la cabine de conduite et la jonction de la voiture suivante.
export const coachSolids = []
function coach(x, z, w, d, h = 2.3) {
  coachSolids.push({ x: terminal.x + x, z: platform.rail + z, w, d, h })
}
for (const s of [-1, 1]) {
  coach(0, s * 1.438, 16, 0.14)
  coach(s * 7.95, 0, 0.24, 2.9)
  for (const t of [-1, 1]) {
    coach(s * 2.88, t * 1.18, 2.9, 0.54, 0.54)
    for (const x of [1.36, 3.8, 6.45]) coach(x * s, 0.8 * t, 0.067, 0.067, 2.18)
  }
}
export const stores = [-20, 20]
export const stock = [
  ['ammo', -60.4, 5.75],
  ['medical', -44.8, -1.7],
  ['supply', -29.4, 5.9],
  ['treasure', -23.9, 14.4],
  ['ammo', -1.6, 1.58],
  ['medical', 22, 14.65],
  ['treasure', 17.3, 14.2],
  ['supply', 33, 6.37],
  ['ammo', 44, 5.8],
  ['medical', 62, 1.31],
]

// Straight north platform, then three junctions into the sheltered service
// gallery. Side vaults offer an optional sortie with two independent ways out.
export const metroSolids = []
function solid(kind, x, z, w, d, h = 4.8) {
  metroSolids.push({ kind, x, z, w, d, h })
}
function wall(start, end, z) {
  solid('wall', (start + end) / 2, z, end - start, 0.38)
}
solid('edge', 0, -4.42, 134, 0.36, 0.15)
solid('switch', 0, 8.64, 2.2, 0.72, 2.28)
for (const s of metroStops) solid('lift', s.lift.x, 8.825, 3.54, 0.35, 2.84)
wall(-67, -25.5, 9.19)
wall(-22.4, -17.6, 9.19)
wall(-14.5, 14.5, 9.19)
wall(17.6, 22.4, 9.19)
wall(25.5, 67, 9.19)
for (const s of [-1, 1]) {
  solid('end', s * 67.21, 2.4, 0.42, 13.9)
  solid('spine', s * 30.5, 2.94, 15, 3.04)
  solid('spine', s * 10.15, 2.94, 15.3, 3.04)
  const x = s * 20
  wall(x - 6, x + 6, 16.19)
  for (const t of [-1, 1]) solid('vault', x + t * 6, 12.58, 0.4, 7.2)
  solid('cabinet', x, 13.75, 3.06, 1.38, 1.26)
  solid('bench', s * 59, 1.7, 4.14, 0.76, 0.98)
  solid('bench', s * 46, 1.7, 3.82, 0.76, 0.98)
  for (const z of [-0.35, 5.75]) {
    for (const u of [41, 50, 64]) solid('column', s * u, z, 0.73, 0.75)
  }
  solid('vending', s * 61.5, 8.52, 3.06, 0.94, 2.22)
  solid('cabinet', s * 46.5, 8.42, 2.51, 1.17, 1.26)
  solid('locker', s * 34, 8.59, 3.19, 0.84, 2.21)
  solid('locker', s * 7, 8.59, 3.19, 0.84, 2.21)
  solid('cabinet', s * 25.4, -3.47, 2.88, 1.41, 1.26)
}

// The same schedule drives the platform clocks, train, doors and extraction.
// Arrival every thirty seconds. Hold time is eight seconds, with a five
// second margin to catch a stationary train before the next departure.
export const period = 30,
  arrival = 11,
  departure = 24
export function service(time) {
  const t = time % period
  let x
  if (t < arrival) {
    const u = t / arrival
    x = 54 - 152 * (1 - u) ** 1.37
  } else if (t < departure) x = 54
  else x = 54 + 56 * ((t - departure) / (period - departure)) ** 1.55
  const doors = Math.max(0, Math.min(1, (t - arrival) * 1.5, (departure - t) * 1.5))
  const wait = t < arrival ? arrival - t : t <= departure - 8 ? 0 : period + arrival - t
  return { x, doors, wait, stationary: t >= arrival && t < departure }
}

export function current(metro, i) {
  return !metro.power && (metro.clock + i * 2.15) % 5 < 2.8
}
