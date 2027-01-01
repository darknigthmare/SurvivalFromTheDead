import { createSpace, distance } from './sim-space.mjs'
import { earthSpace } from './earth-space.mjs'

export const rooms = {
  clinic: {
    code: 'A',
    name: 'Dispensaire',
    task: 'Sécuriser la poche de sérum',
    point: { x: -7, z: -12 },
    seconds: 1.55,
    share: 160,
  },
  tower: {
    code: 'B',
    name: 'Immeuble',
    task: 'Charger les indicatifs',
    point: { x: 10, z: -12 },
    seconds: 2.1,
    share: 240,
  },
  station: {
    code: 'C',
    name: 'Station',
    task: 'Alimenter la rame',
    point: { x: -8, z: -10 },
    seconds: 1.8,
    share: 100,
  },
}
export const interiorGates = [
  { x: 0, z: 14.7, code: '0', name: 'Rue · Entrée principale' },
  { x: -18.5, z: 2, code: '1', name: 'Repli ouest' },
  { x: 18.5, z: 2, code: '2', name: 'Repli est' },
]
export const train = { x: 11, z: -14, code: 'Y', kind: 'nyc', name: 'Quai de secours' }
export const lobby = { x: 0, z: 11 }
export const doorRoom = (code) => Object.keys(rooms).find((id) => rooms[id].code === code)
export function stationsOf(g) {
  const room = g.manhattan.room
  if (room === 'street') return g.earth.posts
  const p = rooms[room]
  return [
    ...interiorGates,
    { ...p.point, code: p.code, name: p.task },
    ...(room === 'station' ? [train] : []),
  ]
}

function layout(room) {
  const list = []
  const put = (kind, x, z, w, d, h = 4.8) => list.push({ kind, x, z, w, d, h })
  for (const s of [-1, 1]) {
    put('wall', 0, 16.2 * s, 40.8, 0.4)
    put('wall', 20.2 * s, 0, 0.4, 32)
  }
  if (room === 'clinic') {
    for (const s of [-1, 1]) {
      put('wall', s * 9, 6.4, 10, 0.26)
      put('wall', s * 4, -8, 0.26, 9)
      put('glass', s * 9, -3.6, 9.8, 0.22, 2.65)
      for (const z of [-12, -6.8, 9.1]) put('bed', s * 12, z, 1.08, 2.28, 1.12)
      put('shelf', s * 18.6, -8, 1.1, 5.9, 2.14)
      put('bench', s * 15, 12, 4, 0.7, 1.05)
    }
    put('counter', 0, 3.8, 6, 1, 1.24)
    put('screen', -3, -1, 5, 0.34, 2.2)
    put('shelf', 0, -14.9, 6.8, 0.92, 2.7)
    put('desk', -7, -13.7, 3.35, 1.22, 1.12)
  } else if (room === 'tower') {
    for (const s of [-1, 1]) {
      put('wall', s * 7.7, -8.6, 0.34, 8.9)
      put('wall', s * 11.9, -4.2, 8.72, 0.34)
      put('wall', s * 7.7, -3.34, 0.34, 1.52)
      put('sofa', s * 15, -8.3, 1.22, 4.2, 1.1)
      put('shelf', s * 18.5, -10.7, 0.89, 6, 2.61)
      for (const z of [1.5, 9.8]) put('column', s * 5.2, z, 0.94, 0.94)
      put('mail', s * 12, 6, 7.2, 0.79, 2.21)
      put('column', s * 14, 10.5, 1.24, 1.24)
    }
    put('elevator', 0, -4, 8.4, 5.8)
    put('counter', 0, 6.1, 5.2, 1.26, 1.11)
    put('sofa', -2, -12, 4.1, 1.12, 1.02)
    put('desk', 10, -13.7, 3.42, 1.23, 1.12)
  } else {
    for (const s of [-1, 1]) {
      put('bench', s * 13, 9.8, 5.2, 0.9, 1.1)
      put('column', s * 8.6, 2.2, 0.72, 0.72)
      put('column', s * 13, -6.8, 0.78, 0.78)
      put('wall', s * 12, 5.2, 8.4, 0.41)
      put('bench', s * 4, -7.2, 4.45, 0.95, 1.12)
      put('kiosk', s * 6, 5.2, 1.5, 1.6, 2.7)
    }
    for (let i = -2; i <= 2; i++) put('gate', i * 1.76, 5.2, 0.42, 1.47, 1.04)
    put('desk', -8, -11.78, 3.2, 1.1, 1.12)
    put('screen', 0, -2.1, 5.15, 0.6, 2.54)
  }
  return list
}
export const interiors = Object.fromEntries(Object.keys(rooms).map((key) => [key, layout(key)]))
const spaces = new Map()
const variants = new Map()
// Une baie vitrée de l'infirmerie ou la cloison devant les ascenseurs
// est ouverte au même endroit dans le décor, la grille IA et les rayons.
export function breach(room, door) {
  if (!door || room === 'station' || room === 'street') return null
  const s = door === 1 ? -1 : 1
  return room === 'clinic' ? { x: 8.6 * s, z: -3.6 } : { x: 11.5 * s, z: -4.2 }
}
export function floorPlan(room, door) {
  const gap = breach(room, door)
  if (!gap) return interiors[room]
  const key = room + door
  if (!variants.has(key)) {
    const plan = []
    for (const v of interiors[room]) {
      if (v.z !== gap.z || Math.abs(v.x - gap.x) > 1 || v.w < 8) {
        plan.push(v)
        continue
      }
      const l = v.x - v.w / 2,
        r = v.x + v.w / 2
      for (const [a, b] of [
        [l, gap.x - 1.42],
        [gap.x + 1.42, r],
      ])
        plan.push({ ...v, x: (a + b) / 2, w: b - a })
    }
    variants.set(key, plan)
  }
  return variants.get(key)
}
export function nySpace(room, door = 0) {
  if (room === 'street') return earthSpace('nyc')
  if (!Object.hasOwn(rooms, room)) throw Error('Local de Manhattan inconnu')
  const key = room + door
  if (!spaces.has(key)) spaces.set(key, { ...createSpace(floorPlan(room, door), lobby.x, lobby.z), r: 21 })
  return spaces.get(key)
}

// Les deux passages de service débouchent sur des rues reliées à la
// même composante de la grille urbaine. Le second évite le premier.
export function backStreets(post) {
  const map = nySpace('street')
  const seen = [post]
  for (const s of [-1, 1]) {
    let best,
      score = -Infinity
    for (let n = 0; n < 24; n++) {
      const angle = (Math.PI * n) / 12
      const p = map.street(post.x + Math.cos(angle) * 23, post.z + Math.sin(angle) * 23)
      const clearance = Math.min(...seen.map((v) => distance(p, v)))
      const rank =
        Math.min(clearance, 17) - Math.abs(distance(p, post) - 22) * 0.4 + (p.x - post.x) * s * 0.25
      if (rank > score) {
        best = p
        score = rank
      }
    }
    seen.push(best)
  }
  return seen
}
