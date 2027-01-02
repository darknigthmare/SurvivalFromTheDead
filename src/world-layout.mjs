import { expandPort, pad } from './outer-port.mjs'
// Plan en mètres. Même empreinte pour les collisions, la carte et les décors 3D.
export const bounds = 200
export const bunker = { x: -41, z: -41.4, kind: 'bunker', name: 'Douanes' }
export const relays = [
  { x: -32, z: -60, site: 'Fret ouest' },
  { x: -56, z: -36, site: 'Traverse du Fort' },
  { x: -33, z: -6, site: 'Poste central' },
]
export const exits = [
  { x: 0, z: -34, name: 'Quai Nord' },
  { x: 51, z: 40, name: 'Digue Est' },
  { x: -50, z: 23, name: 'Place du Fort' },
  { x: 0, z: -76, name: 'Embarcadère', kind: 'boat' },
  pad,
]

export const obstacles = []
function add(kind, entries) {
  for (const [x, z, w, d, h, style = 0] of entries) obstacles.push({ x, z, w, d, h, kind, style })
}

// Le repère indique la console, le mât se trouve derrière.
add(
  'relay',
  relays.map(({ x, z }) => [x, z - 0.81, 1.12, 0.78, 1.32]),
)
// Façades provençales, zone résidentielle à l'ouest du boulevard.
add('building', [
  [-62, -49, 18, 12, 12, 1],
  [-41, -49, 16, 12, 9, 2],
  [-19, -46, 14, 18, 15, 3],
  [-69, -25, 12, 17, 9, 2],
  [-46, -22, 21, 12, 15],
  [-20, -17, 18, 16, 12, 1],
  [-49, 0, 15, 12, 9, 3],
  [-20, 7, 18, 16, 15, 2],
  [-70, 9, 10, 23, 12, 1],
  [-70, 34, 10, 20, 12, 3],
  [-45, 43, 22, 12, 9, 2],
  [-20, 38, 17, 21, 12],
  [-61, 64, 21, 13, 9],
  [-32, 63, 18, 15, 12, 3],
  [18, 48, 16, 21, 9, 2],
  [12, 68, 28, 8, 15, 1],
])
add('hangar', [
  [24, -45, 19, 20, 8, 1],
  [61, -49, 22, 14, 6, 2],
  [50, -20, 19, 18, 9, 3],
  [24, 16, 21, 19, 7, 4],
  [66, 10, 13, 20, 7, 5],
  [55, 62, 27, 16, 9, 6],
])
// Empilage de conteneurs ISO. La hauteur est un multiple de 2,6 m.
add('cargo', [
  [-51, -68, 12, 2.6, 5.2],
  [-38, -68, 12, 2.6, 2.6, 3],
  [-21, -64, 12, 2.6, 2.6, 1],
  [-4, -59, 2.6, 12, 2.6, 2],
  [5, -63, 2.6, 12, 5.2],
  [22, -68, 12, 2.6, 2.6, 2],
  [36, -68, 12, 2.6, 5.2, 1],
  [63, -65, 12, 2.6, 2.6, 3],
  [42, -46, 2.6, 12, 5.2, 2],
  [13, -23, 2.6, 12, 5.2, 1],
  [16, -24, 2.6, 12, 2.6, 3],
  [27, -16, 12, 2.6, 2.6],
  [15, -6.5, 6, 2.6, 2.6],
  [24, -7, 2.6, 12, 5.2, 2],
  [69, -24, 2.6, 12, 2.6, 1],
  [49, 0, 12, 2.6, 2.6, 3],
  [45, 12, 2.6, 12, 2.6, 1],
  [42, 13, 2.6, 12, 5.2],
  [52, 26, 12, 2.6, 2.6, 2],
  [69, 37, 2.6, 12, 2.6, 3],
  [33, 40, 2.6, 12, 5.2, 2],
  [33, 53, 2.6, 12, 2.6, 1],
])
function place(kind, w, d, h, points) {
  add(
    kind,
    points.map(([x, z, style, turn]) => [x, z, turn ? d : w, turn ? w : d, h, style]),
  )
}
place('car', 2, 4.5, 1.53, [
  [-4.6, -9],
  [7, -20, 1],
  [-7, -27, 2, 1],
  [-33, -14, 1],
  [-32, 11],
  [-61, 18, 2],
  [-56, 32, 1, 1],
  [-46, -33, 0, 1],
  [-55, -10, 1, 1],
  [-8, 36, 2],
  [6, 7, 1],
  [3, 25, 0, 1],
  [18, 31, 1, 1],
  [36, -4, 2],
  [63, -36, 0, 1],
  [11, -53, 1],
])
place('barrier', 3.5, 0.75, 1, [
  [4.6, -5],
  [-4, -19],
  [-2.5, 12],
  [-4.6, -43],
  [7, -39],
  [-41, 18, 0, 1],
  [59, 42, 0, 1],
  [-63, -2, 0, 1],
  [32, -28, 0, 1],
  [-9, 57],
])
place('crate', 2.4, 2.4, 2.2, [
  [7.6, -7.5],
  [9, 16],
  [61, 33],
  [30, 65],
  [68, -5],
  [22, -29],
  [-18, -28],
  [-58, 12],
  [-64, 54],
  [-7, -68],
])
place('crate', 1.4, 1.4, 1.3, [
  [4.4, -14],
  [-8, 2],
  [37, 21],
  [43, 32],
  [47, 49],
  [48, -38],
  [31, -1],
  [-35, 29],
  [-12, 20],
  [-45, 69],
])
place('palm', 0.65, 0.65, 8, [
  [-8.7, -15],
  [-8.7, -39],
  [-8.7, 11],
  [-8.7, 27],
  [-60, 25],
  [-42, 29],
  [-40, 9],
  [-60, -31],
  [8.7, 45],
  [8.7, -31],
])

export const wreck = { x: -68, z: -67, radio: { x: -61, z: -63.5 } }
add('wreck', [
  [wreck.x, wreck.z, 11.6, 4.4, 3.92],
  [-74.48, -67, 1.36, 2.8, 2.57],
  [-67.5, -72.83, 3.39, 7.26, 2.6],
  [-69.7, -72.6, 1.18, 2.13, 2.17],
  [-67.7, -63.46, 3.17, 2.68, 2.28],
])

// L'extension contourne le port sur trois côtés. La mer bloque les pas,
// jamais la ligne de vue : le quai et le ponton restent à z = -80.
export const shore = -80
add('sea', [[0, (shore - bounds) / 2, bounds * 2, bounds + shore, 0]])

// Rocade de 8 m : x = ±79, z = 78. Les voies de secours restent traversantes.
add('building', [
  [-95, -50, 16, 20, 15, 3],
  [-96, -18, 19, 16, 12, 1],
  [-95, 43, 16, 22, 12, 2],
  [-92, 63, 12, 10, 9, 3],
  [-94, 95, 18, 19, 15, 1],
  [-24, 95, 17, 18, 12, 2],
  [16, 94, 12, 15, 9, 1],
  [94, 95, 19, 17, 12, 2],
])
add('hangar', [
  [95, -62, 18, 14, 7, 3],
  [92, 1, 13, 16, 8, 2],
  [96, 33, 18, 20, 9, 4],
  [94, 62, 16, 15, 7, 1],
])
add('cargo', [
  [-94, -69, 12, 2.6, 2.6, 1],
  [101, -5, 2.6, 12, 2.6, 2],
  [90, 50, 12, 2.6, 2.6, 3],
  [68, 98, 2.6, 12, 5.2, 1],
  [63, 101, 2.6, 12, 2.6],
])
place('car', 2, 4.5, 1.53, [
  [-88, -32, 0],
  [-89, 29, 1],
  [-85, 68, 2],
  [-68, 83, 2, 1],
  [-34, 96, 1],
  [-10, 89, 1],
  [27, 105, 2, 1],
  [65, 87, 0, 1],
  [85, 58, 1],
  [90, 16, 0, 1],
  [86, -49, 2],
  [101, -11, 1, 1],
])
place('palm', 0.65, 0.65, 8, [
  [-85, -11],
  [-85, -60],
  [-85, 51],
  [-72, 86],
  [-38, 84],
  [-10, 104],
  [23, 86],
  [57, 86],
  [70, 85],
  [84, 25],
  [84, -8],
  [84, -60],
])
place('barrier', 3.5, 0.75, 1, [
  [-88, -64],
  [-97, 30],
  [-69, 100, 0, 1],
  [-10, 95, 0, 1],
  [9, 86],
  [58, 101],
  [96, -51],
  [101, 12],
])

// Repère local de chaque site : u longe la façade, v va de l'entrée au fond.
// Le mobilier, les couverts et les murs reprennent la même liste au rendu.
function site(id, name, x, z, width, depth, turn, furniture) {
  const horizontal = !turn
  const w = horizontal ? width : depth,
    d = horizontal ? depth : width
  const parts = []
  function solid(type, u, v, a, b, h) {
    const box = {
      x: x + (horizontal ? u : v * turn),
      z: z + (horizontal ? v : -u * turn),
      w: horizontal ? a : b,
      d: horizontal ? b : a,
      h,
      kind: 'interior',
      style: id,
    }
    parts.push({ type, u, v, a, b, h })
    obstacles.push(box)
  }
  for (const sign of [-1, 1]) {
    for (const side of [-1, 1]) {
      const door = side === -1 ? 5 : 3.6
      solid('wall', (sign * (width + door)) / 4, side * (depth / 2 - 0.18), (width - door) / 2, 0.36, 4.35)
      solid('wall', side * (width / 2 - 0.18), (sign * (depth + 3.6)) / 4, 0.36, (depth - 3.6) / 2, 4.35)
    }
  }
  for (const f of furniture) solid(...f)
  return { id, name, x, z, w, d, width, depth, turn, parts }
}

export const districts = [
  site('hospital', 'Hôpital Saint-Roch', -54, 94, 28, 20, 0, [
    ['bench', -8, -7, 4.6, 0.72, 1.05],
    ['bench', -8, -4.7, 4.6, 0.72, 1.05],
    ['desk', 5.9, -4.3, 6, 1.15, 1.25],
    ['locker', 12.9, -6, 0.76, 4, 2.24],
    ['partition', -7, -2.16, 7, 0.28, 3.8],
    ['partition', -3.5, 5, 0.28, 5.8, 3.8],
    ['scanner', -8.6, 5.62, 2.98, 2.4, 2.38],
    ['partition', 7.9, 2.4, 7.2, 0.23, 3.8],
    ['bed', 5.4, 6.1, 1.05, 2.38, 1.15],
    ['bed', 9.4, 6.1, 1.05, 2.38, 1.15],
    ['locker', 13, 6.7, 0.76, 4, 2.24],
  ]),
  site('police', 'Commissariat du Port', 41, 94, 26, 18, 0, [
    ['desk', -5.8, -3.3, 5.7, 1.17, 1.25],
    ['bench', 7.5, -6.9, 5, 0.72, 1.05],
    ['partition', 4.2, -4.7, 0.28, 4, 3.8],
    ['locker', 12, -4.6, 0.74, 4.7, 2.24],
    ['bars', -7.3, 2.24, 6.9, 0.2, 3.95],
    ['bars', -3.9, 5.4, 0.2, 6.2, 3.95],
    ['bench', -8, 7.48, 4.9, 0.74, 1.05],
    ['partition', 8.4, 2.15, 5.3, 0.28, 3.8],
    ['desk', 6.6, 5.1, 3.8, 1.23, 1.23],
    ['locker', 11.9, 5.7, 0.74, 4.7, 2.24],
  ]),
  site('metro', 'Métro du Fort', -94, 10, 28, 20, -1, [
    ['tickets', -9, -6.95, 4.8, 1.28, 2.45],
    ['desk', 8, -5.7, 5.8, 1.38, 1.34],
    ['partition', 6.6, -2.5, 7.6, 0.36, 3.8],
    ['turnstile', -9, -2.6, 0.47, 1.76, 1.13],
    ['turnstile', -6.4, -2.6, 0.47, 1.76, 1.13],
    ['turnstile', -3.8, -2.6, 0.47, 1.76, 1.13],
    ['bench', -7.4, 6.4, 6, 0.83, 1.1],
    ['bench', 11.6, 7.6, 3.2, 0.83, 1.1],
    ['wall', 7, 9.32, 3.51, 0.64, 2.8],
    ['pillar', -4.8, 2.9, 0.74, 0.74, 4],
    ['pillar', 4.8, 2.9, 0.74, 0.74, 4],
  ]),
  site('market', 'Marché des Docks', 94, -30, 28, 20, 1, [
    ['stall', -8.5, -6.7, 6, 1.9, 1.41],
    ['stall', 6.9, -6.7, 6, 1.9, 1.41],
    ['shelf', -7, -2.6, 6, 0.95, 2.3],
    ['shelf', 6, -2.6, 6, 0.95, 2.3],
    ['shelf', -8, 2.9, 6, 0.95, 2.3],
    ['stall', 7, 3.45, 6, 1.9, 1.41],
    ['stall', -6.8, 7.4, 6, 1.9, 1.41],
    ['desk', 8, 7.5, 4.8, 1.08, 1.28],
  ]),
]
expandPort(obstacles)
