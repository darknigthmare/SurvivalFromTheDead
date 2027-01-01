// Unités en mètres, nord = -Z. Les volumes, les rayons, les acteurs,
// le plan et le rendu réutilisent les mêmes dimensions.
export const xs = [-48, 0, 48],
  zs = [-42, 0, 42]
export const ceiling = 4.25
export const rooms = [
  [-48, -42, 'Archives', 'P'],
  [0, -42, 'Quarantaine', 'Q'],
  [48, -42, 'Laboratoire', 'L'],
  [-48, 0, 'Déversoir', 'Y'],
  [0, 0, 'Contrôle', 'C'],
  [48, 0, 'Stockage', 'R'],
  [-48, 42, 'Énergie', 'G'],
  [0, 42, 'Sas 03', 'S'],
  [48, 42, 'Monte-charge', 'X'],
].map(([x, z, name, code]) => ({ x, z, name, code }))
export const generator = { x: -51, z: 45, code: 'G', name: 'Groupe de secours' }
export const dossier = { x: 52, z: -46, code: 'L', name: 'Dossier NEX-13' }
export const archive = { x: -53, z: -45, code: 'P', name: 'Registre des douanes' }
export const freight = { x: 48, z: 45, code: 'X', kind: 'freight', name: 'Monte-charge des Douanes' }
export const drain = { x: -52, z: 0, code: 'Y', kind: 'drain', name: 'Galerie de fuite' }
export const gates = [
  { x: 38.5, z: -42, w: 0.42, d: 6, h: ceiling },
  { x: 48, z: -33.5, w: 6, d: 0.42, h: ceiling },
]
export const shafts = [freight, drain]
export const stock = [
  ['ammo', 4, 46],
  ['medical', -5, 39],
  ['supply', -45, 46],
  ['ammo', -52, 37],
  ['medical', -41, 6],
  ['treasure', -44, -48],
  ['supply', 6, -6],
  ['medical', -4, -37],
  ['ammo', 42, -47],
  ['treasure', 55, -36],
  ['medical', 53, 3],
  ['ammo', 42, 47],
]
export const guards = [
  ['walker', -25, 42],
  ['sleeper', -53, 39],
  ['runner', -47, 23],
  ['walker', -42, -3],
  ['sleeper', -41, -40],
  ['brute', -52, -39],
  ['walker', 0, 17],
  ['armored', -3, -4],
  ['walker', -2, -38],
  ['screamer', 7, -46],
  ['walker', 22, -42],
  ['walker', 47, 7],
  ['sleeper', 55, -4],
  ['walker', 49, 37],
  ['sleeper', 55, 47],
]
// Le réseau entier reste relié même si les trois travées s'effondrent.
// Énergie → contrôle par S et laboratoire → contrôle par Q restent libres.
export const spans = [
  { x: -24, z: 0, w: 5.2, d: 6, key: 'Ouest' },
  { x: 24, z: 0, w: 5.2, d: 6, key: 'Est' },
  { x: 48, z: -21, w: 6, d: 5.2, key: 'Nord', vertical: true },
]
export const awnings = [
  { x: -36.45, z: -39.63, w: 5.7, d: 5.2, key: 'Douanes', outdoor: true },
  { x: -61.5, z: -39.83, w: 7.8, d: 6, key: 'Transit', outdoor: true },
]
export const walls = []
function wall(x, z, w, d) {
  walls.push({ x, z, w, d, h: ceiling })
}
// 9 salles de 18 × 16 m et 12 galeries de six mètres, avec murs
// périphériques qui empêchent la sortie de la grille de navigation.
for (const a of [-1, 1]) {
  wall(57.5 * a, 0, 1, 102)
  wall(0, 50.5 * a, 114, 1)
  for (const b of [-1, 1]) {
    wall(24 * a, 21 * b, 30, 36)
    wall(6 * a, 21 * b, 6, 26)
    wall(42 * a, 21 * b, 6, 26)
    wall(24 * a, 47.5 * b, 30, 5)
    wall(54 * a, 21 * b, 6, 26)
  }
}
export const furniture = [
  // volumes utilisables comme couvert ; chaque salle a son équipement
  ['lockers', -5.8, 47, 3, 1.15, 2.1],
  ['desk', 3.3, 39, 4, 1.3, 1.12],
  ['rack', 6.4, 43, 1.35, 3.3, 2.3],
  ['generator', -51, 47, 4.6, 2.1, 2.4],
  ['generator', -42, 39, 2.1, 5, 2.4],
  ['tank', -54.5, 35.9, 2.2, 2.2, 3.4],
  ['console', 0, 1.5, 6.1, 1.1, 1.4],
  ['console', -6, -3, 1.2, 4, 1.4],
  ['rack', 6, 3, 2.1, 3.2, 2.3],
  ['rack', -54, -3.3, 4, 1.8, 2],
  ['tank', -44, 4, 2.4, 2.4, 3.2],
  ['tank', -47, -5.7, 2.4, 2.4, 3.2],
  ['shelves', -52, -47, 6, 1.3, 2.6],
  ['shelves', -47, -42, 2, 6, 2.6],
  ['shelves', -42, -37, 4.5, 1.4, 2.6],
  ['bed', -4, -46, 1.3, 2.5, 1.05],
  ['bed', 0, -46, 1.3, 2.5, 1.05],
  ['bed', 4, -46, 1.3, 2.5, 1.05],
  ['desk', 4, -39, 3, 1.35, 1.18],
  ['lockers', -7, -39, 1.25, 4, 2.4],
  ['console', 52, -47.6, 6, 1.4, 1.4],
  ['bench', 48, -41, 2.6, 5.4, 1.1],
  ['tank', 54, -40, 2.3, 2.3, 3.3],
  ['tank', 43, -37.4, 2.3, 2.3, 3.3],
  ['rack', 43, -3, 3.2, 4.8, 2.3],
  ['rack', 52, -4, 4.8, 2.2, 2.3],
  ['rack', 49, 3, 1.8, 5.2, 2.3],
  ['rack', 41.3, 39, 3.4, 2.2, 2.3],
  ['rack', 53, 38, 3, 4, 2.3],
  // Décrochements de visibilité, avec 3,8 à 4,25 m dégagés en face.
  ['low', -16, 40.5, 1.7, 2.3, 1.1],
  ['rack', 17, 43.5, 2.1, 2.2, 2.3],
  ['low', -14, -43.6, 2.7, 2, 1.1],
  ['rack', 26, -40.2, 2.3, 1.9, 2.3],
  ['low', -49.5, 17, 2, 2.4, 1.1],
  ['rack', -46.3, -17, 1.8, 2.2, 2.3],
  ['low', 1.5, 26, 2, 2.4, 1.1],
  ['low', -1.6, -16, 2, 2.4, 1.1],
  ['rack', 46.45, 22, 2, 3, 2.3],
].map(([kind, x, z, w, d, h]) => ({ kind, x, z, w, d, h }))
