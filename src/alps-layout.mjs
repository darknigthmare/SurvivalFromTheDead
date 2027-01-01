// Massif fictif de l’Aiguille Blanche. Le plateau des hélistations est
// à la cote 0, l’observatoire à +8 m. Les rampes du torrent font 32 m.
export const grade = (z) => Math.min(8, Math.max(0, (16 - z) / 4))
export const bridges = [-66, 0, 72]
export const clinic = { x: -66, z: -73, name: 'Infirmerie' }
export const register = { x: 72, z: -75, name: 'Observatoire' }
export const fuse = { x: -66, z: 45, name: 'Atelier des pistes' }
export const cable = { x: -6, z: -84, name: 'Télécabine', kind: 'alps', id: 'cable' }
export const heli = { x: 78, z: 77, name: 'Héliport', kind: 'alps', id: 'heli' }
export const stations = [cable, heli]
export const fires = [
  [-12, 62],
  [-70, 28],
  [-38, -51],
  [22, -79],
  [68, -32],
  [50, 41],
].map(([x, z]) => ({ x, z }))
export const shelters = [
  { ...clinic, id: 'clinic', title: 'SECOURS   /   01' },
  { ...register, id: 'register', title: 'OBSERVATOIRE' },
  { ...fuse, id: 'fuse', title: 'ATELIER   /   03' },
  { x: 38, z: 42, id: 'lodge', title: 'REFUGE DU CERF' },
]
export const chalets = [
  [-88, -78, 13, 16, 6],
  [-82, -43, 15, 12, 4],
  [-44, -74, 12, 12, 4],
  [-43, -34, 18, 14, 7],
  [-14, -52, 17, 14, 7],
  [11, -34, 12, 12, 5],
  [16, -89, 15, 13, 5],
  [39, -55, 19, 16, 8],
  [92, -43, 13, 12, 5],
  [53, -92, 11, 14, 4],
  [88, 42, 13, 16, 6],
  [52, 81, 12, 15, 5],
  [18, 55, 14, 12, 5],
  [12, 92, 18, 12, 7],
  [-26, 58, 14, 12, 5],
  [-43, 28, 13, 10, 5],
  [-79, 76, 15, 12, 6],
  [-49, 87, 11, 12, 4],
  [-6, 31, 9, 10, 5],
].map(([x, z, w, d, h]) => ({ x, z, w, d, h }))
export const barriers = [
  [-41, 67, 6, 2],
  [-16, 44, 3, 7],
  [33, 64, 8, 2],
  [-80, 34, 2, 7],
  [-54, 53, 4, 2],
  [16, 26, 6, 2],
  [60, 22, 6, 2],
  [73, 50, 5, 2],
  [-75, -31, 5, 2],
  [-53, -50, 3, 9],
  [-29, -64, 4, 3],
  [2, -64, 5, 2],
  [20, -59, 3, 6],
  [51, -76, 4, 2],
  [58, -38, 7, 2],
  [82, -60, 2, 6],
  [-92, -61, 7, 2],
  [-17, -83, 3, 2],
  [64, 72, 3, 5],
  [90, 84, 5, 2],
].map(([x, z, w, d], i) => ({ x, z, w, d, h: [1.23, 1.8, 1.42][i % 3] }))
export const boulders = [
  [-36, 41, 10, 10, 4],
  [-82, 54, 10, 15, 5],
  [30, 25, 9, 12, 3],
  [-13, 85, 11, 9, 3],
  [57, 55, 14, 10, 4],
  [-55, -29, 6, 13, 4],
  [-19, -29, 13, 12, 6],
  [-26, -82, 8, 8, 3],
  [25, -42, 6, 8, 3],
  [53, -51, 7, 11, 5],
  [91, -85, 8, 17, 6],
  [-14, -92, 6, 6, 3],
].map(([x, z, w, d, h]) => ({ x, z, w, d, h }))
export const pines = [
  [-93, 21],
  [-89, 26],
  [-79, 24],
  [-86, 89],
  [-74, 88],
  [-65, 83],
  [-45, 42],
  [-41, 46],
  [-30, 34],
  [-29, 89],
  [-19, 79],
  [-22, 87],
  [-23, 73],
  [9, 72],
  [15, 75],
  [23, 79],
  [32, 93],
  [37, 88],
  [40, 81],
  [62, 39],
  [65, 43],
  [46, 27],
  [39, 24],
  [86, 21],
  [92, 28],
  [90, 54],
  [70, 92],
  [68, 96],
  [-92, -27],
  [-86, -29],
  [-74, -49],
  [-55, -43],
  [-43, -61],
  [-38, -86],
  [-43, -89],
  [-41, -95],
  [-37, -63],
  [-23, -52],
  [-29, -42],
  [-26, -46],
  [-8, -24],
  [9, -71],
  [17, -64],
  [26, -89],
  [37, -79],
  [41, -90],
  [46, -39],
  [56, -29],
  [60, -23],
  [52, -35],
  [88, -25],
  [80, -39],
  [90, -68],
  [-81, -94],
  [-26, 21],
].map(([x, z]) => ({ x, z, w: 0.55, d: 0.55, h: 4 }))
export const barriersOfIce = [
  [-104, -69.8],
  [-62.2, -4.8],
  [4.8, 68.2],
  [75.8, 104],
].map(([l, r]) => ({ x: (l + r) / 2, z: 0, w: r - l, d: 32, h: 0.1 }))
export const obstacles = []
const add = (x, z, w, d, h) => obstacles.push({ x, z, w, d, h: grade(z) + h })
for (const item of [...chalets, ...boulders, ...barriers, ...pines])
  add(item.x, item.z, item.w, item.d, item.h)
for (const f of fires) add(f.x, f.z, 0.86, 0.86, 1)
for (const s of shelters) {
  const { x, z } = s
  for (const sign of [-1, 1]) {
    // Deux portes décalées de 3,6 m, sans seuil à sauter.
    add(x + 9 * sign, z, 0.32, 16, 4.4)
    add(x + 5.4 * sign, z + 8, 7.2, 0.32, 4.4)
    add(x + 5.4 * sign, z - 8, 7.2, 0.32, 4.4)
    add(x + 6 * sign, z - 1, 2.4, 6, 1.12)
  }
  add(x, z - 2.6, 3.8, 1.2, 1.12)
}
add(cable.x, cable.z - 4.9, 12, 1.1, 5.2)
for (const sign of [-1, 1]) {
  add(cable.x + 6 * sign, cable.z, 1, 9.5, 5.2)
  add(0, 105 * sign, 212, 2, 36)
  add(105 * sign, 0, 2, 212, 36)
}
add(0, -42, 4, 4, 17)
obstacles.push(...barriersOfIce)

export const provisions = [
  [1, 62, 'supply'],
  [-3, 54, 'ammo'],
  [-32, 65, 'medical'],
  [-66, 40, 'treasure'],
  [-72, 61, 'ammo'],
  [-49, 20, 'supply'],
  [-66, -36, 'ammo'],
  [-45, -52, 'supply'],
  [-69, -68, 'medical'],
  [-63, -70, 'ammo'],
  [-6, -72, 'medical'],
  [23, -77, 'ammo'],
  [35, -40, 'treasure'],
  [68, -69, 'supply'],
  [75, -71, 'ammo'],
  [82, -31, 'medical'],
  [46, 33, 'treasure'],
  [35, 45, 'medical'],
  [66, 63, 'ammo'],
  [84, 88, 'treasure'],
  [4, 27, 'medical'],
  [1, -30, 'ammo'],
  [-41, -93, 'treasure'],
  [90, 64, 'supply'],
]
export const contacts = [
  [3, 47, 'walker'],
  [-28, 42, 'walker'],
  [-71, 40, 'sleeper'],
  [-46, 56, 'walker'],
  [-65, 22, 'walker'],
  [53, 71, 'walker'],
  [42, 46, 'sleeper'],
  [80, 32, 'runner'],
  [9, 22, 'walker'],
  [-65, -34, 'walker'],
  [-61, -43, 'walker'],
  [-83, -58, 'sleeper'],
  [-51, -58, 'armored'],
  [-35, -80, 'walker'],
  [-16, -72, 'sleeper'],
  [5, -47, 'walker'],
  [14, -54, 'screamer'],
  [48, -68, 'runner'],
  [76, -45, 'brute'],
  [82, -72, 'walker'],
  [67, -84, 'sleeper'],
  [67, -25, 'walker'],
]
