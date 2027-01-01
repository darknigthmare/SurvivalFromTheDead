// Le nouveau secteur utilise son propre repère en mètres. Même collision,
// même cote et même plan pour le rendu, la navigation et la carte tactique.
export const rise = 3.24
export const extent = 104
export const run = 7
export const treadCount = 18
export const portals = [
  { x: -4, z: 109.31, yaw: Math.PI, entry: { x: -6, z: 103.5 }, name: 'A7 · Bellevue' },
  { x: 109.31, z: 46, yaw: -Math.PI / 2, entry: { x: 6, z: -103.5 }, name: 'A7 · Les Pins' },
]
export const sites = [
  { id: 'estate', name: 'Bellevue', x: -37, z: 49, top: 3, coat: 0xd9bd94, tint: 0x195257 },
  { id: 'farm', name: 'Mas des Oliviers', x: 56, z: 52, top: 2, coat: 0xc79568, tint: 0x7d4230 },
  { id: 'base', name: 'Fort Méridien', x: 52, z: -44, top: 2, coat: 0x96948a, tint: 0x4d553d },
  { id: 'ranger', name: 'Maison forestière', x: -59, z: -47, top: 1, coat: 0xc1ac8d, tint: 0x3c5847 },
]
export const uplinks = [
  { x: -45, z: 43, floor: 2, site: sites[0] },
  { x: 64, z: 58, floor: -1, site: sites[1] },
  { x: 60, z: -38, floor: 1, site: sites[2] },
  { x: -67, z: -53, floor: 1, site: sites[3] },
]
export const landings = [
  { x: -44.5, z: 49, floor: 3, name: 'Toit de Bellevue', radius: 3.88 },
  { x: 77, z: -65, floor: 0, name: 'Piste du fort', radius: 5 },
]
export const location = (p) => sites.find((a) => Math.abs(p.x - a.x) < 12 && Math.abs(p.z - a.z) < 10)
export const levelName = (site, floor) =>
  floor === site.top ? 'Toit' : floor === -1 ? 'Cave' : floor === 0 ? 'RDC' : 'Étage ' + floor
export const side = (floor) => (floor % 2 ? -1 : 1)

let sequence = 11453
function roll() {
  sequence = (Math.imul(sequence, 1664525) + 1013904223) >>> 0
  return sequence / 4294967296
}
export const objects = [],
  slabs = [],
  cacheSpots = [],
  hostiles = []
function add(kind, x, z, w, d, h, props = {}) {
  const o = { kind, x, z, w, d, h, y: 0, floor: 0, ...props }
  objects.push(o)
  return o
}
function cache(kind, x, z, floor = 0) {
  cacheSpots.push({ kind, x, z, floor, y: rise * floor })
}
function enemy(kind, x, z, floor = 0) {
  hostiles.push({ kind, x, z, floor, y: rise * floor })
}

function structure(site) {
  const { x, z, top, id } = site
  const civilian = id === 'estate' || id === 'farm'
  for (let floor = -1; floor <= top; floor++) {
    const y = floor * rise
    const roof = floor === top,
      basement = floor === -1
    const put = (kind, u, v, w, d, h, extra = {}) =>
      add(kind, x + u, z + v, w, d, h, { y, floor, site, ...extra })
    const slab = (kind, u, v, w, d, h, offset = 0) =>
      slabs.push({ kind, x: x + u, z: z + v, w, d, h, y: y + offset, floor, site })
    // A through opening, not a second, disconnected room. Two return
    // flights exchange sides on alternate landings.
    if (basement) slab('floor', 0, 0, 24, 20, 0.17, -0.17)
    else {
      for (const s of [-1, 1]) {
        slab('floor', s * 7.18, 0, 9.64, 20, 0.17, -0.17)
        slab('floor', 0, s * 6.75, 4.72, 6.5, 0.17, -0.17)
      }
      if (roof) slab('floor', side(floor) * 1.18, 0, 2.36, run, 0.17, -0.17)
    }
    for (const s of [-1, 1]) {
      put('spine', s * 2.35, 0, 0.17, run + 0.14, roof ? 1.14 : rise)
      if (basement) {
        put('outer', s * 11.85, 0, 0.3, 20, rise)
        put('outer', 0, s * 9.85, 23.44, 0.3, rise)
      } else if (roof) {
        put('rim', s * 11.85, 0, 0.3, 20, 0.97)
        put('rim', 0, s * 9.85, 23.44, 0.3, 0.97)
      } else {
        // A sill and separate lintel. An open window leaves a real shot.
        for (const axis of [0, 1]) {
          const half = axis ? 9.72 : 11.72
          const at = axis ? 11.85 : 9.85
          const cut = !floor && !axis ? 3.5 : 0
          const post = (u, l, h, kind) => {
            if (l > 0.001) put(kind, axis ? s * at : u, axis ? u : s * at, axis ? 0.3 : l, axis ? l : 0.3, h)
          }
          const high = (u, l, bottom) => {
            slab(
              'lintel',
              axis ? s * at : u,
              axis ? u : s * at,
              axis ? 0.3 : l,
              axis ? l : 0.3,
              rise - bottom,
              bottom,
            )
          }
          let start = -half
          const gaps = axis ? [-6.3, 0, 6.3] : cut ? [-8, 0, 8] : [-8, -2, 2, 8]
          for (const u of gaps) {
            const entry = cut && u === 0
            const width = entry ? cut * 2 : 2.52
            post((start + u - width / 2) / 2, u - width / 2 - start, rise, 'outer')
            if (!entry) post(u, width, 0.943, 'sill')
            high(u, width, entry ? 2.77 : 2.557)
            start = u + width / 2
          }
          post((start + half) / 2, half - start, rise, 'outer')
        }
      }
      if (!roof) {
        // Two separate doors to the apartment. A short room divider
        // leaves the route open between the living and sleeping areas.
        for (const t of [-1, 1]) put('inner', s * 4.28, t * 8.46, 0.17, 2.59, rise)
        put('inner', s * 4.28, 0, 0.17, 9.612, rise)
        put('inner', s * 9.45, 0, 4.62, 0.175, rise)
        for (const t of [-1, 1]) slab('overdoor', s * 4.28, t * 6, 0.17, 2.4, 0.664, rise - 0.664)
        if (basement) {
          put('rack', s * 11.16, -5.24, 0.84, 4.61, 2.29)
          put('rack', s * 9.37, 8.85, 3.8, 0.89, 2.12)
          put('case', s * 8.64, -2.14, 2.41, 1.43, 1.02)
          put('drum', s * 10.56, 2.21, 0.93, 0.93, 1.34)
        } else if (civilian) {
          put('bed', s * 10.432, -3.18, 1.91, 2.24, 0.81)
          put('drawers', s * 6.25, -8.83, 2.1, 0.78, 1.03)
          put('sofa', s * 8.67, 1.38, 3.04, 1.14, 0.912)
          put('table', s * 8.94, 3.62, 1.98, 0.96, 0.734)
          put('kitchen', s * 10.83, 8.79, 1.69, 1.27, 1.056)
          put('sink', s * 5.56, 8.98, 2.18, 1.15, 0.975)
        } else {
          put(id === 'base' ? 'bunk' : 'bed', s * 10.23, -3.19, 2.25, 1.21, id === 'base' ? 1.834 : 0.708)
          put('rack', s * 6.489, -9.173, 3.61, 0.91, 2.094)
          put('desk', s * 8.89, 2.218, 3.331, 1.169, 1.123)
          put('case', s * 9.384, 8.423, 2.107, 1.497, 1.069)
        }
      }
    }
    put('divider', 0, 0, 0.17, run, roof ? 1.12 : rise)
    put('spine', 0, -side(floor) * 3.49, 4.727, 0.158, roof ? 1.12 : rise)
    if (basement || roof)
      put('plant', 1.16 * (basement ? 1 : side(floor)), 0, 2.21, 6.788, roof ? 1.38 : 2.57)
    if (!roof) {
      const f = side(floor)
      const count = treadCount
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count
        slab(
          'step',
          f * 1.178,
          f * (0.5 - t) * run,
          2.19,
          run / count + 0.01,
          0.267,
          (rise * (i + 1)) / count - 0.267,
        )
      }
    }
    if (roof) {
      put('vent', 9.59, -4.45, 2.174, 3.51, 1.138)
      put('antenna', 9.81, 7.79, 1.51, 1.55, 1.73)
    }
    cache(
      roof || basement ? 'treasure' : floor % 2 ? 'medical' : 'ammo',
      x + (roof ? 7.3 : -7.9),
      z + (roof ? 6.26 : 5.76),
      floor,
    )
    if (!roof) cache(basement ? 'medical' : 'supply', x + 8.54, z - 6.94, floor)
    if (floor)
      enemy(
        basement ? 'sleeper' : id === 'base' ? 'armored' : 'walker',
        x + (basement ? 6.25 : -6.4),
        z + (basement ? 3.31 : -2.61),
        floor,
      )
  }
}
for (const s of sites) structure(s)

// Two lanes each way. Interrupted median, lay-bys and punctured perimeter
// walls keep real crossing points between the wood, the fields and the fort.
for (const s of [-1, 1]) {
  add('rockWall', s * 104.56, 0, 1.12, 209, 3.52)
  add('perimeter', 0, s * 104.56, 208, 1.12, 3.02)
}
for (const [a, b] of [
  [-104, -83],
  [-76, -54],
  [-33, -12],
  [4, 24],
  [39, 54],
  [75, 90],
]) {
  add('median', 0, (a + b) / 2, 0.72, b - a, 0.94)
  for (const s of [-1, 1]) add('rail', s * 10.77, (a + b) / 2, 0.273, b - a, 0.91)
}
for (const [x, z, r = 0] of [
  [-8, 86],
  [4, 75],
  [8, 58],
  [-4, 53],
  [6, 33, 1],
  [-7, 21],
  [-3, 8],
  [6, -4],
  [7, -9],
  [-6, -27],
  [-7, -33],
  [3, -46],
  [6, -61],
  [-7, -69],
  [-3, -78],
  [3, -88],
  [-19, 38, 1],
  [32, 61],
  [44, -22, 1],
  [83, -44],
  [-52, -27],
]) {
  add('car', x, z, r ? 4.5 : 2, r ? 2 : 4.5, 1.54, { style: Math.floor(roll() * 3) })
}
for (const [x, z] of [
  [-4, 17],
  [7, -26],
])
  add('lorry', x, z, 2.64, 13.2, 3.754)
for (const [x, z] of [
  [-13, 72],
  [13, 72],
  [-13, -73],
  [13, -73],
])
  add('gantry', x, z, 0.64, 1.124, 7.84)

// The checkpoint has entrances towards the highway and the farm.
for (const [a, b] of [
  [22, 47],
  [57, 97],
])
  add('fortWall', (a + b) / 2, -12, b - a, 0.57, 2.816)
for (const [a, b] of [
  [-91, -49],
  [-38, -12],
])
  add('fortWall', 22, (a + b) / 2, 0.57, b - a, 2.816)
add('fortWall', 97, -51.5, 0.57, 79, 2.816)
add('fortWall', 59.5, -91, 75, 0.57, 2.816)
for (const [x, z, v] of [
  [32, -72],
  [43, -68],
  [69, -39, 1],
  [90, -27, 1],
  [35, -26],
  [58, -80],
  [86, -81],
]) {
  add('iso', x, z, v ? 2.56 : 11.81, v ? 11.81 : 2.56, 2.592)
}
for (const [x, z, v] of [
  [19, -40],
  [26, -48],
  [32, -41],
  [49, -15],
  [55, -9],
  [72, -19],
  [83, -56],
  [71, -54],
  [68, -77],
  [60, -63],
  [-32, 30],
  [-46, 67],
  [-67, -30],
]) {
  add('blocks', x, z, v ? 0.86 : 3.94, v ? 3.94 : 0.86, 1.12)
}
add('radar', 41, -80, 5.62, 5.62, 4.294)
for (const [x, z] of [
  [26, -85],
  [91, -85],
  [92, -17],
  [26, -16],
])
  add('mast', x, z, 1.439, 1.428, 8.22)
for (const [x, z] of [
  [77, 52],
  [85, 52],
])
  add('silo', x, z, 5.4, 5.4, 10.55)
for (const [x, z] of [
  [35, 48],
  [38, 54],
  [31, 55],
  [82, 61],
  [50, 21],
  [59, 18],
  [77, 21],
  [37, 75],
  [71, 74],
  [51, 88],
  [58, 84],
  [77, 94],
]) {
  add('hay', x, z, 2.17, 1.91, 1.94)
}
for (const [x, z] of [
  [-53, 60],
  [-62, 30],
  [-74, -17],
  [-78, 46],
  [-37, -58],
  [-53, -35],
  [-49, -12],
  [-91, 8],
  [-46, 90],
  [20, 15],
]) {
  add('boulder', x, z, 3.166, 2.981, 1.733)
}
for (const [x, z] of [
  [-62, 3],
  [-81, 38],
  [-88, -60],
  [-30, -20],
])
  add('logs', x, z, 4.42, 1.68, 1.49)

// Trunks are solid. Reserve the approach to each door, the evacuation
// circles and three walkable trails before drawing a single branch.
export const trees = []
for (let i = 0; i < 1650; i++) {
  const x = -100 + roll() * 199,
    z = -100 + roll() * 199
  const woodland = x < -21 && (z < 20 || x < -58)
  if (!woodland && i > 210) continue
  if (Math.abs(x) < 16 || Math.abs(z - 65) < 3 || Math.abs(z) < 3 || Math.abs(z + 29) < 3) continue
  if (Math.abs(x + 59) < 3 || Math.abs(x + 37) < 3 || Math.abs(x - 52) < 4 || Math.abs(x - 56) < 3) continue
  if (Math.abs(z + 44) < 5 || Math.abs(z + 64) < 5 || Math.abs(z - 32) < 3) continue
  if ((x > 18 && z < -8) || (x > 24 && x < 87 && z > 13 && z < 91)) continue
  if (sites.some((a) => Math.abs(x - a.x) < 17 && Math.abs(z - a.z) < 15)) continue
  if (
    objects.some(
      (o) => o.floor === 0 && Math.abs(x - o.x) < o.w / 2 + 2.172 && Math.abs(z - o.z) < o.d / 2 + 2.172,
    )
  )
    continue
  const w = 0.41 + roll() * 0.34
  trees.push(add('pine', x, z, w, w, 7.02 + 6.6 * roll(), { variant: roll() }))
  if (trees.length >= 226) break
}
for (const [kind, x, z] of [
  ['supply', -8, 93],
  ['supply', 8, -93],
  ['ammo', -18, 54],
  ['treasure', -44, 22],
  ['supply', -55, 2],
  ['ammo', -61, -32],
  ['medical', -62, 38],
  ['treasure', -71, -18],
  ['medical', 32, 53],
  ['ammo', 33, 4],
  ['ammo', 30, -36],
  ['medical', 48, -22],
  ['treasure', 36, -78],
  ['ammo', 69, -62],
  ['supply', 90, -42],
  ['medical', 4, 26],
])
  cache(kind, x, z)
for (const [kind, x, z] of [
  ['walker', -8, 64],
  ['walker', 6, 69],
  ['sleeper', -23, 42],
  ['runner', -50, 36],
  ['walker', -60, 15],
  ['sleeper', -55, -5],
  ['runner', -79, -33],
  ['climber', -52, -53],
  ['brute', -33, -35],
  ['walker', -31, 7],
  ['runner', -5, 2],
  ['climber', 7, -36],
  ['walker', 3, -73],
  ['sleeper', -8, -66],
  ['runner', 24, -42],
  ['armored', 35, -53],
  ['walker', 28, -67],
  ['brute', 56, -71],
  ['armored', 73, -57],
  ['runner', 48, -29],
  ['walker', 86, -47],
  ['sleeper', 35, 66],
  ['climber', 51, 28],
  ['runner', 70, 48],
  ['walker', 45, -6],
  ['climber', -29, 81],
])
  enemy(kind, x, z)
