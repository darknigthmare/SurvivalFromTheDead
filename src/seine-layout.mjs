export const access = [
  { x: -41, z: -75, code: 'P', name: 'Pont des Cendres' },
  { x: 47, z: -75, code: 'S', name: 'Passerelle' },
]
export const entries = access.map((v) => ({ ...v, z: 83, name: 'Retour rive gauche' }))
export const relay = { x: -77, z: -79, code: 'R', name: 'Coordination' }
export const pier = { x: 83, z: -53, code: 'N', name: 'Vedette nord', kind: 'paris', id: 'nord' }
export const barriers = [
  [-20, 72, 16, 2, 1.3, 'wall'],
  [18, 63, 12, 2.7, 3.2, 'bus'],
  [64, 73, 4, 2, 1.5, 'car'],
  [-51, 58, 4, 2, 1.6, 'car'],
  [-36, 25, 2.5, 5, 1.5, 'car'],
  [-45, -2, 3, 7, 2.7, 'bus'],
  [-38, -30, 2, 4, 1.5, 'car'],
  [44, 13, 2.5, 4, 1.35, 'box'],
  [49, -21, 2.5, 4, 1.35, 'box'],
  [-62, -65, 8, 2, 1.8, 'wall'],
  [-27, -74, 16, 2, 1.75, 'wall'],
  [-4, -61, 13, 2.7, 3.3, 'bus'],
  [-68, -85, 4, 2, 1.5, 'car'],
  [4, -83, 9, 2, 1.45, 'wall'],
  [28, -68, 6, 2, 1.2, 'box'],
  [54, -64, 4, 2, 1.55, 'car'],
  [69, -83, 14, 2.5, 3.1, 'bus'],
  [78, -65, 3, 3, 1.35, 'box'],
].map(([x, z, w, d, h, kind]) => ({ x, z, w, d, h, kind }))
export const gate = { x: -41, z: 39, w: 16, d: 1.6, h: 2.2 }
export const obstacles = [
  ...barriers,
  { x: -76, z: 0, w: 54, d: 94, h: 1.1 },
  { x: 4.5, z: 0, w: 75, d: 94, h: 1.1 },
  { x: 78, z: 0, w: 52, d: 94, h: 1.1 },
  ...[-1, 1].flatMap((d) => [
    { x: d * 105, z: 0, w: 10, d: 220, h: 10 },
    { x: 0, z: d * 105, w: 220, d: 10, h: 8 },
  ]),
]
