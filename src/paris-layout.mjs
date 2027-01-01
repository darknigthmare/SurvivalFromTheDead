// Last Republic — Faubourg des Deux-Heures, quartier fictif de la rive gauche.
// Une unité représente un mètre. Les tunnels utilisent la même projection XZ.
export const landing = { x: 0, z: 69 }
export const clock = { x: 0, z: 33, code: 'J', name: 'Horloge' }
export const west = {
  x: -84,
  z: -26,
  code: 'O',
  name: 'Boulevard',
  key: 'west',
  duration: 5,
  stamp: '06 h 14',
}
export const east = {
  x: 86,
  z: -48,
  code: 'E',
  name: 'Verrière',
  key: 'east',
  duration: 2.5,
  stamp: '06 h 17',
}
export const switchboard = { x: 74, z: 9, code: 'D', name: 'Disjoncteur' }
export const bypass = { x: 2, z: -25, code: 'D', name: 'Secours électrique' }
export const line = { x: 38, z: -46.8, code: 'L', name: 'Ligne directe', duration: 3, stamp: 'codé' }
export const slip = { x: 0, z: -76, code: 'B', name: 'Pont des Cendres', kind: 'paris', id: 'seine' }
export const hatches = [
  { x: -48, z: -14, code: 'U1', name: 'Concorde' },
  { x: 62, z: -31, code: 'U2', name: 'Passage' },
  { x: 0, z: -62, code: 'U3', name: 'Quai' },
]
export const stations = [clock, west, switchboard, east, slip]

// L’îlot central sépare les deux axes. À l’ouest l’avenue reste à ciel
// ouvert. À l’est quatre îlots, des échoppes et une verrière cassent la vue.
function shapes(rows) {
  return rows.map(([x, z, w, d, h, kind]) => ({ x, z, w, d, h, kind }))
}
export const buildings = shapes([
  [-81, 86, 33, 25, 16],
  [-42, 85, 27, 26, 19],
  [38, 86, 33, 26, 16],
  [78, 88, 36, 21, 19],
  [-88, 45, 20, 43, 19],
  [-52, 44, 31, 26, 16],
  [-23, 49, 13, 35, 13],
  [30, 47, 26, 29, 19],
  [60, 51, 19, 43, 16],
  [86, 42, 19, 25, 13],
  [0, -19, 76, 73, 18, 'palais'],
  [-92, -1, 15, 34, 16],
  [-92, -47, 15, 26, 19],
  [50, -4, 14, 39, 16],
  [50, -39, 14, 22, 19],
  [72, -19, 13, 32, 12],
  [93, -12, 14, 46, 16],
  [87, -60, 17, 11, 13],
  [57, -56, 26, 8, 12],
])
export const piers = shapes([
  [-73, 4, 4, 5, 12],
  [-53, 4, 4, 5, 12],
  [-72, -49, 3, 7, 9],
  [-52, -49, 3, 7, 9],
])
export const vehicles = shapes([
  [-11, 56, 2, 4.8, 1.56, 'car'],
  [8, 77, 2, 4.9, 1.57, 'car'],
  [44, 68, 5, 2, 1.63, 'car'],
  [-23, 21, 12, 2.7, 3.18, 'bus'],
  [-56, 26, 5, 2, 1.6, 'car'],
  [-72, 46, 2, 5, 1.56, 'car'],
  [-81, -8, 2, 4.9, 1.63, 'car'],
  [-65, -19, 2.8, 11.8, 3.18, 'bus'],
  [-45, -34, 2, 5, 1.61, 'car'],
  [-71, -37, 2, 5, 1.57, 'car'],
  [-80, -55, 2, 5, 1.61, 'car'],
  [-31, -67, 11.8, 2.7, 3.18, 'bus'],
  [8, -63, 5, 2, 1.63, 'car'],
  [43, -67, 5, 2, 1.56, 'car'],
  [78, -65, 5, 2, 1.61, 'car'],
  [45, 25, 5, 2, 1.6, 'car'],
  [91, 21, 5, 2, 1.6, 'car'],
])
export const barricades = shapes([
  [1, 49, 5, 1.3, 1.1],
  [12, 45, 1.6, 5, 1.25],
  [-9, 40, 1.6, 4, 1.14],
  [-69, 15, 5, 1.5, 1.23],
  [-57, -9, 4, 1.6, 1.21],
  [-76, -27, 1.6, 5, 1.23],
  [-48, -48, 4, 1.6, 1.24],
  [-63, -57, 5, 1.6, 1.18],
  [-97, -26, 1.7, 8, 1.42],
  [23, 23, 1.6, 6, 1.25],
  [64, 17, 4, 1.6, 1.12],
  [84, 3, 3, 2, 1.2],
  [48, -24, 4, 1.7, 1.23],
  [66, -44, 5, 1.5, 1.25],
  [91, -42, 2, 2, 1.25],
  [59, -65, 5, 1.6, 1.25],
  [-14, -61, 4, 1.6, 1.21],
  [23, -74, 4, 1.6, 1.25],
  [10, -71, 1.6, 3, 1.22],
  [-7, -73, 1.6, 3, 1.18],
])
export const stalls = shapes([
  [60, 5, 2.3, 5.5, 3],
  [64, -5, 2.2, 5.5, 3],
  [60, -15, 2.3, 5, 3],
  [81, -12, 2.4, 6, 3],
  [85, -26, 2, 5, 3],
  [81, -36, 2, 5, 3],
  [59, -43, 2, 4, 3],
  [-74, 32, 2, 5, 3],
  [-31, 36, 2, 4, 3],
])
export const trees = shapes(
  [
    [-15, 64],
    [-15, 45],
    [14, 58],
    [16, 80],
    [10, 25],
    [-30, 65],
    [34, 68],
    [85, 65],
    [-72, 65],
    [-76, 32],
    [-79, 21],
    [-79, 6],
    [-79, -8],
    [-79, -42],
    [-41, 10],
    [-41, -8],
    [-41, -29],
    [-41, -46],
    [-92, -71],
    [-72, -72],
    [-50, -73],
    [-20, -72],
    [20, -62],
    [37, -72],
    [65, -73],
    [93, -72],
    [80, 22],
    [52, 20],
    [39, 19],
    [33, 28],
  ].map(([x, z]) => [x, z, 0.56, 0.56, 4.2]),
)
export const streetFurniture = shapes([
  [0, 29, 4.6, 3.8, 12, 'clock'],
  [-84, -28.3, 2.6, 0.9, 2.41, 'radio'],
  [86, -50.3, 2.6, 0.9, 2.41, 'radio'],
  [74, 6.83, 1.6, 0.9, 2.1, 'switch'],
  [-63, -33, 7, 7, 1.4, 'fountain'],
  [26, 65, 6, 6, 1.4, 'fountain'],
  ...hatches.map((h) => [h.x, h.z - 2.46, 4.2, 2.46, 3.55, 'hatch']),
])
const borders = shapes([
  [0, -96, 220, 34, 1.14],
  [0, 106, 220, 12, 32],
  [105, 0, 10, 220, 32],
  [-105, 0, 10, 220, 32],
])
export const parisObstacles = [
  ...buildings,
  ...piers,
  ...vehicles,
  ...barricades,
  ...stalls,
  ...trees,
  ...streetFurniture,
  ...borders,
]

// Les salles et les galeries sont soustraites à un massif d’un seul tenant.
// La même subdivision sert à produire les collisions et les murs de soutènement.
export const passages = [
  [-55, -5, -40, -27],
  [-53, -26, 68, -41],
  [-10, -19, 12, -48],
  [-5, -47, 5, -69],
  [58, -23, 76, -47],
  [21, -16, 48, -27],
  [20, -40, 32, -50],
  [41, -40, 52, -50],
  [27, -44, 46, -50],
].map(([left, front, right, back]) => ({ left, right, front, back }))
export const undergroundWalls = []
const xs = [...new Set([-112, 112, ...passages.flatMap((r) => [r.left, r.right])])].sort((a, b) => a - b)
const zs = [...new Set([-112, 112, ...passages.flatMap((r) => [r.back, r.front])])].sort((a, b) => a - b)
for (let i = 1; i < xs.length; i++)
  for (let j = 1; j < zs.length; j++) {
    const x = (xs[i - 1] + xs[i]) * 0.5,
      z = (zs[j - 1] + zs[j]) * 0.5
    if (passages.some((r) => x > r.left && x < r.right && z > r.back && z < r.front)) continue
    undergroundWalls.push({ x, z, w: xs[i] - xs[i - 1], d: zs[j] - zs[j - 1], h: 6 })
  }
export const stacks = shapes([
  [line.x, line.z - 2.2, 2.4, 0.74, 2.1, 'line'],
  [-44, -22, 3.2, 4, 1.53],
  [-29, -31, 6, 2, 1.26],
  [-17, -36, 3, 5, 1.35],
  [-6, -26, 3.6, 2, 1.25],
  [2, -22.9, 1.91, 0.73, 1.98, 'switch'],
  [9, -39, 2.5, 5, 2.16],
  [25, -24, 3, 4, 1.4],
  [36, -37, 3, 7, 1.9],
  [44, -22, 5, 2, 1.25],
  [56, -31, 2, 4, 1.24],
  [70, -37, 3, 6, 1.44],
  [2, -51, 3, 2, 1.31],
  ...hatches.map((h) => [h.x, h.z - 2.46, 4.2, 2.46, 3.55, 'hatch']),
])
export const catacombs = [...undergroundWalls, ...stacks]
export const provisions = [
  [-6, 62, 'supply'],
  [9, 54, 'ammo'],
  [-32, 66, 'treasure'],
  [-9, 26, 'medical'],
  [-58, 18, 'ammo'],
  [-72, 50, 'treasure'],
  [-46, -9, 'supply'],
  [-74, -17, 'ammo'],
  [-81, -29, 'medical'],
  [-67, -45, 'supply'],
  [-46, -54, 'treasure'],
  [-52, -62, 'ammo'],
  [-20, -65, 'medical'],
  [7, -68, 'ammo'],
  [52, -72, 'medical'],
  [89, -51, 'treasure'],
  [68, -49, 'supply'],
  [63, -26, 'ammo'],
  [84, -8, 'medical'],
  [66, 9, 'supply'],
  [21, 27, 'ammo'],
  [87, 69, 'treasure'],
]
export const parcels = [
  [-49, -9, 'medical'],
  [-39, -38, 'ammo'],
  [-3, -22, 'treasure'],
  [-3, -56, 'ammo'],
  [49, -46, 'treasure'],
  [33, -21, 'medical'],
  [64, -43, 'supply'],
]
export const contacts = [
  [8, 42, 'walker'],
  [-7, 21, 'walker'],
  [22, 71, 'sleeper'],
  [-30, 27, 'walker'],
  [-68, 22, 'walker'],
  [-72, -9, 'runner'],
  [-58, -15, 'screamer'],
  [-89, -24, 'walker'],
  [-81, -44, 'armored'],
  [-68, -57, 'walker'],
  [-42, -61, 'runner'],
  [-18, -71, 'walker'],
  [21, -69, 'walker'],
  [66, -68, 'runner'],
  [85, -39, 'sleeper'],
  [62, -21, 'walker'],
  [82, -17, 'sleeper'],
  [59, 13, 'sleeper'],
  [80, 27, 'walker'],
  [47, 38, 'walker'],
  [31, 24, 'walker'],
  [76, -45, 'brute'],
  [58, -47, 'walker'],
  [-49, 66, 'sleeper'],
]
export const sleepers = [
  [-51, -24, 'walker'],
  [-33, -37, 'sleeper'],
  [-10, -32, 'walker'],
  [7, -29, 'sleeper'],
  [1, -45, 'walker'],
  [24, -34, 'runner'],
  [48, -36, 'sleeper'],
  [52, -29, 'walker'],
  [33, -47, 'armored'],
]
