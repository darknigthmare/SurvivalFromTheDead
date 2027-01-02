// Rangement commun à la caisse, au sac et à la main qui les vide : jusqu'à six
// objets en deux rangs, au-delà trois rangs de quatre. L'argent va au couvercle.
export const trayOrder = Object.freeze([
  'medkit', 'food', 'water', 'ammo', 'parts', 'armor', 'bandage', 'cloth', 'tape', 'wood', 'alcohol', 'flare', 'cash',
])
export function seat(key, present) {
  const list = trayOrder.filter((k) => present.includes(k))
  const i = list.indexOf(key)
  const lid = list.length > 6 && list.at(-1) === 'cash'
  if (lid && key === 'cash') return { x: 0, y: 0.238, z: -0.172, scale: 1, lid }
  const n = list.length - (lid ? 1 : 0)
  if (n <= 6) {
    const col = n === 1 ? 0 : n === 2 ? i * 2 - 1 : (i % 3) - 1,
      row = n < 4 ? 0 : i < 3 ? -1 : 1
    return { x: col * 0.239, y: 0.169, z: row * 0.092, scale: 1 }
  }
  const rows = Math.ceil(n / 4)
  return {
    x: ((i % 4) - 1.5) * 0.18,
    y: 0.169,
    z: rows === 2 ? (i < 4 ? -0.092 : 0.092) : ((i >> 2) - 1) * 0.128,
    scale: rows === 2 ? 0.76 : 0.68,
  }
}
