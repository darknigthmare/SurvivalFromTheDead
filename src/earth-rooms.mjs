import { areaOf, furnish, programFor, spot, streetIndex } from './earth-program.mjs'
import { rearRoom } from './earth-shops.mjs'

// Les rez-de-chaussée ouverts, tirés des façades réelles. La même règle sert
// une ville entière ou une colonne du corridor : elle ne dépend que du plan.
export const spacing = 31
const between = (lo, hi, n) => lo + ((hi - lo) * (n % 101)) / 100
export function roomLocal({ x, z, tx, tz }) {
  return (u, d) => ({ x: x + u * tx + d * tz, z: z + u * tz - d * tx })
}
export function makeRoom(at, program, W, D) {
  const { x, z } = at
  const n = spot(x, z, 29),
    side = n % 2 ? 1 : -1
  const local = roomLocal(at)
  return {
    ...at, local, width: W, depth: D, side, program: program.id, kind: program.kind,
    fixtures: furnish(program.id, W, D, side, n >>> 4),
    cache: local(0, D - 1.34), drawn: true, crate: n % 5 < 3,
  }
}
// Un mur mitoyen ou une aile voisine ne doit jamais traverser la pièce.
function crossed(at, half, depth, rings, own) {
  const { x, z, tx, tz } = at
  for (const ring of rings) {
    if (ring.i === own) continue
    const { box } = ring
    if (x < box[0] - 22 || x > box[1] + 22 || z < box[2] - 22 || z > box[3] + 22) continue
    const pts = ring.pts
    for (let k = 0; k < pts.length; k++) {
      const a = pts[k],
        b = pts[(k + 1) % pts.length]
      const u0 = (a[0] - x) * tx + (a[1] - z) * tz, d0 = (a[0] - x) * tz - (a[1] - z) * tx
      const u1 = (b[0] - x) * tx + (b[1] - z) * tz, d1 = (b[0] - x) * tz - (b[1] - z) * tx
      const steps = Math.max(1, Math.ceil(Math.hypot(u1 - u0, d1 - d0) / 0.4))
      for (let s = 0; s <= steps; s++) {
        const u = u0 + ((u1 - u0) * s) / steps, d = d0 + ((d1 - d0) * s) / steps
        if (Math.abs(u) < half && d > 0.25 && d < depth + 0.1) return true
      }
    }
  }
  return false
}
// city : roads et houses [valeur, anneau, code?]. inspect(x,z) : hauteur pleine
// en ce point, 0 si libre. road(x,z) : mètre praticable relié à la ville.
export function fitRooms({ region, roads, houses, heightOf, inspect, road, inside, limit, taken = [], avoid = [], first = [], rear = true, rural = false, level, clearOf }) {
  const near = streetIndex(roads)
  const rings = houses.map(([value, points, code], k) => {
    const pts = points.slice(0, -1).map((p) => p)
    if (pts.reduce((s, [x, z], q) => s + x * pts[(q + 1) % pts.length][1] - z * pts[(q + 1) % pts.length][0], 0) > 0) pts.reverse()
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1])
    return { i: code ?? k, pts, height: heightOf(value, code ?? k), box: [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)] }
  })
  const fronts = []
  const used = new Set(taken.map((s) => s.i))
  for (const ring of rings) {
    if (used.has(ring.i) || ring.height < 4.6) continue
    const area = areaOf(ring.pts)
    if (area < 42) continue
    const { pts } = ring
    for (let j = 0; j < pts.length; j++) {
      const [x0, z0] = pts[j],
        [x1, z1] = pts[(j + 1) % pts.length]
      const len = Math.hypot(x1 - x0, z1 - z0)
      if (len < 6) continue
      const tx = (x1 - x0) / len, tz = (z1 - z0) / len
      // Une longue façade peut recevoir sa pièce à trois endroits.
      for (const f of len > 24 ? [0.5, 0.25, 0.75] : [0.5]) {
        const x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f
        if (!inside(x, z)) continue
        const at = { i: ring.i, j, x, z, tx, tz, len, off: (f - 0.5) * len }
        const entrance = roomLocal(at)(0, -2.5)
        if (!road(entrance.x, entrance.z)) continue
        const urgent = first.some((p) => Math.hypot(p.x - x, p.z - z) < 70)
        fronts.push({ at, ring, area, entrance, order: (spot(x, z, 7) % 100003) - (urgent ? 1e6 : 0) })
      }
    }
  }
  fronts.sort((a, b) => a.order - b.order || a.at.x - b.at.x || a.at.z - b.at.z)
  const rooms = []
  const all = () => [...taken, ...rooms]
  next: for (const { at, ring, area, entrance } of fronts) {
    if (rooms.length >= limit) break
    const { x, z, len } = at
    if (used.has(ring.i) || all().some((s) => Math.hypot(s.x - x, s.z - z) < spacing)) continue
    if (avoid.some((p) => Math.hypot(p.x - entrance.x, p.z - entrance.z) < (p.r ?? 7))) continue
    if (clearOf?.(entrance)) continue
    const street = near(entrance.x, entrance.z)
    const program = programFor({
      x, z, width: street.width, corner: street.corner, area, height: ring.height, rural, region,
      near: all().filter((s) => Math.hypot(s.x - x, s.z - z) < 130).map((s) => s.program),
    })
    const [w0, w1, d0, d1] = program.size
    const n = spot(x, z, 61)
    const local = roomLocal(at)
    const ends = len / 2 - Math.abs(at.off)
    for (let k = 0; k < 4; k++) {
      const t = 1 - k / 3
      const W = Math.round((w0 + (between(w0, w1, n) - w0) * t) * 4) / 4,
        D = Math.round((d0 + (between(d0, d1, n >>> 8) - d0) * t) * 4) / 4
      if (W / 2 + 0.28 > ends) continue
      let fits = true
      for (let d = -3.5; fits && d <= D + 0.5; d += 0.5)
        for (let u = -W / 2 - 0.25; u <= W / 2 + 0.26; u += 0.5) {
          const p = local(u, d)
          if (d >= 0.5 ? !inspect(p.x, p.z) : d <= -0.5 && Math.abs(u) < 2 && inspect(p.x, p.z)) {
            fits = false
            break
          }
        }
      if (!fits || crossed(at, W / 2 + 0.1, D, rings, ring.i)) continue
      const room = makeRoom(at, program, W, D)
      if (level) {
        const floor = level(room)
        if (floor === undefined) continue
        room.y = floor
      }
      if (rear && W >= 6.2 && ring.height > 4.6) {
        const back = rearRoom(room, ring.pts, (a, b) => (inside(a, b) ? inspect(a, b) : 0), road)
        const clean = back && !back.turn && !crossed({ ...at, x: local(0, D).x, z: local(0, D).z }, 3, back.end - D, rings, ring.i)
        if (clean) room.rear = back
      }
      rooms.push(room)
      used.add(ring.i)
      continue next
    }
  }
  return rooms
}

// Creuse la pièce dans la trame de collision. Le volume au-dessus du plafond
// garde sa hauteur d'origine ; les meubles gardent la leur.
export function carveRoom(room, { mask, cell, covers, base = 0 }) {
  const { x, z, tx, tz, width, depth, fixtures, rear } = room
  const span = Math.ceil(Math.hypot(width / 2, rear ? rear.end : depth)) + 2
  room.ceilings = new Map()
  for (let X = Math.floor(x) - span; X <= Math.ceil(x) + span; X += 0.5)
    for (let Z = Math.floor(z) - span; Z <= Math.ceil(z) + span; Z += 0.5) {
      if (!covers(X, Z)) continue
      const u = (X - x) * tx + (Z - z) * tz,
        d = (X - x) * tz - (Z - z) * tx
      const store = d >= -0.45 && d <= depth - 0.12 && Math.abs(u) <= width / 2 - 0.12 && (d >= 0.4 || Math.abs(u) <= 1.35)
      if (!store) {
        if (!rear) continue
        const partition = d >= depth - 0.45 && d <= depth + 0.45 && Math.abs(u) <= 1.49
        const back = d >= depth + 0.14 && d <= rear.end - 0.14 && u >= rear.left + 0.14 && u <= rear.right - 0.14
        const exit = Math.abs(d - rear.d) <= 0.81 && Math.abs(u) <= 1.49
        if (!partition && !back && !exit) continue
      }
      const k = cell(X, Z)
      if (!mask[k] || room.ceilings.has(k)) continue
      const fix = (store ? fixtures : rear.fixtures).find(
        ([a, b, w, h]) => Math.abs(u - a) < w / 2 + 0.13 && Math.abs(d - b) < h / 2 + 0.13,
      )
      room.ceilings.set(k, mask[k])
      mask[k] = fix ? Math.ceil(base + fix[4]) : 0
    }
  return room.ceilings
}
// Relie les mètres de la pièce au graphe de marche, depuis son seuil. Rend
// les indices ouverts, ou rien si le fond ne se rejoint pas.
export function openRoad(room, road, index, solid) {
  const reach = Math.ceil(Math.hypot(room.width / 2, room.rear?.end ?? room.depth)) + 2
  const X = Math.round(room.x), Z = Math.round(room.z)
  const free = new Map()
  for (let i = X - reach; i <= X + reach; i++)
    for (let j = Z - reach; j <= Z + reach; j++) {
      const k = index(i, j)
      if (road[k]) free.set(k, 2)
      else if (!solid(i, j, 0.58)) free.set(k, 0)
    }
  const width = index(0, 1) - index(0, 0)
  const queue = [...free].filter(([, v]) => v === 2).map(([k]) => k)
  const opened = []
  for (let n = 0; n < queue.length; n++)
    for (const d of [1, -1, width, -width]) {
      const k = queue[n] + d
      if (free.get(k) !== 0) continue
      free.set(k, 1)
      queue.push(k)
      opened.push(k)
    }
  const reached = (p) => [0, 1, -1].some((a) => [0, 1, -1].some((b) => free.get(index(Math.round(p.x) + a, Math.round(p.z) + b)) === 1))
  return reached(room.cache) && opened.length > room.width * room.depth * 0.16 ? opened : undefined
}
