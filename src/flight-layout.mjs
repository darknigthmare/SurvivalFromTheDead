// All dimensions are metres. The forward cabin looks down -Z. A 1.34 m
// aisle fits the largest passenger and the player's 0.68 m collision disc.
export const rows = [7.6, 6.42, 5.24, 4.06, 2.88, -0.18, -1.36, -2.54, -3.72, -4.9, -6.08]
export const seatX = [0.993, 1.678]
export const stations = [1.32, -8.04]
export const cargoDuration = 24
export const flightDuration = 38
export const aidDuration = 45
export const sections = ['poste', 'cabine', 'arrière']
export const deck = [
  { x: -2.36, z: 0, w: 0.18, d: 24, h: 3 },
  { x: 2.36, z: 0, w: 0.18, d: 24, h: 3 },
  { x: 0, z: -10.44, w: 5, d: 0.2, h: 3 },
  { x: 0, z: 11.05, w: 5, d: 0.2, h: 3 },
]
for (const side of [-1, 1]) {
  for (const z of rows) deck.push({ x: side * 1.3825, z, w: 1.425, d: 0.85, h: 1.39, seat: true })
  for (const z of [-9.92, 10.48]) deck.push({ x: side * 1.527, z, w: 1.37, d: 0.83, h: 2.16 })
}

export function doorway(f, i) {
  return { x: (i ? -1 : 1) * f.side * 2.2, z: stations[i], name: i ? '1' : '2' }
}

export function outlet(f) {
  return { x: f.side * -2.22, z: 1.33 }
}

export function burner(f) {
  return { x: f.side * 1.18, z: -7.29 }
}

export const beds = [
  { x: -1.323, z: 6.42, section: 'arrière' },
  { x: 1.323, z: 3.72, section: 'cabine' },
  { x: -1.323, z: -1.36, section: 'cabine' },
  { x: 1.323, z: -4.5, section: 'poste' },
]
export const pallets = [
  { x: 1.48, z: 7.96, kind: 'medical', name: 'Soins' },
  { x: -1.48, z: 3.1, kind: 'supply', name: 'Rations' },
  { x: 1.48, z: -0.22, kind: 'ammo', name: 'Munitions' },
]
export const clinic = deck.filter((box) => !box.seat)
for (const bed of beds) {
  clinic.push({ ...bed, w: 0.89, d: 2.122, h: 1.087 })
  clinic.push({ x: bed.x, z: bed.z + 0.937, w: 0.525, d: 0.211, h: 1.542 })
}
for (const crate of pallets) clinic.push({ ...crate, w: 1.2, d: 1.103, h: 1.343 })
export const flights = {
  cargo: [
    'Cargo',
    `${cargoDuration} s pour appeler la tour depuis le cockpit, fouiller la caisse et rejoindre la rampe. Deux corps sont déjà à bord.`,
  ],
  civil: [
    'Vol civil',
    `ML 218 · ${flightDuration} s pour secourir quatre passagers et rejoindre une porte. Chaque évacuation ajoute 35 crédits au butin.`,
  ],
  aid: [
    'Humanitaire',
    `Aster 07 · ${aidDuration} s pour libérer les blessés et larguer trois colis. Retrouvez les caisses au sol. En Survie classique, Signal perdu ou de nuit, escortez le premier blessé évacué jusqu’à Saint-Roch.`,
  ],
}
