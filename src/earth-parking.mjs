import { flights, gallery, span } from './earth-altitude.mjs'
import { distance, clear } from './sim-space.mjs'
import { loot } from './match.mjs'

// A five-metre clear perimeter is tested on the ORIGINAL pedestrian graph.
// Only cut an interior hole in a completely walkable square. Its perimeter
// stays connected, including the metre-grid routing used by the horde.
export function parkStreets(city, road, index, ground, route = [], shops = []) {
  const r = city.extent
  const cars = [],
    grid = new Map()
  const bounds = Math.max(0, r - 7)
  const cell = (x, z) => Math.floor(x / 8) + Math.floor(z / 8) * 2048
  const walkable = (x, z) => {
    if (Math.max(Math.abs(x), Math.abs(z)) > bounds) return false
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (!road[index(x + i, z + j)]) return false
    return true
  }
  const carAt = (x, z, pad = 0, h = 0) => {
    const nearby = grid.get(cell(x, z))
    if (!nearby) return
    for (const c of nearby) {
      const dx = x - c.x,
        dz = z - c.z
      const length = dx * c.dx + dz * c.dz,
        across = dz * c.dx - dx * c.dz
      if (Math.abs(length) > c.l + pad || Math.abs(across) > c.w + pad) continue
      const cabin = length < c.l * 0.51 && length > -c.l * 0.92
      const height = cabin ? (c.truck ? 2.16 : 1.55) : 1.04
      if (!h || h - (ground ? 128 : 0) <= c.y + c.slope * length + c.bank * across + height) return c
    }
  }
  const avoid = [
    [0, 69, 12],
    [0, 0, 9],
    ...[
      [-0.72, 0.29],
      [0.74, -0.08],
      [-0.12, -0.79],
      [0.6, 0.81],
    ].map(([x, z]) => [x * r, z * r, 12]),
  ]
  for (const shop of shops) {
    avoid.push([shop.x, shop.z, 7])
    if (shop.rear?.out) avoid.push([shop.rear.out.x, shop.rear.out.z, 6])
  }
  for (const [x, z] of route) if (x >= -r - 10) avoid.push([x, z, 9])
  if (ground)
    for (const edge of [gallery, span, ...flights]) {
      for (let m = 0; m < edge.length + 5; m += 5) avoid.push([...edge.pt(m, 0), 8])
    }
  const candidates = []
  let seed = r * 7919
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const [width, line] of city.roads) {
    if (width < 5) continue
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i]
      const len = Math.hypot(u - x, v - z)
      if (len < 10) continue
      const dx = (u - x) / len,
        dz = (v - z) / len
      for (let d = Math.min(len * 0.5, 5 + rand() * 12); d < len - 4; d += 14 + rand() * 17) {
        const side = rand() < 0.5 ? 1 : -1
        const offset = side * (width * 0.5 - 1.25) * (ground ? 0.55 : 1)
        const a = x + dx * d - dz * offset,
          b = z + dz * d + dx * offset
        const angle =
          Math.atan2(dz, dx) + (side > 0 ? Math.PI : 0) + (rand() - 0.5) * (rand() < 0.1 ? 0.77 : 0.19)
        const weight = rand() - (Math.hypot(a, b - 69) < 65 ? 1 : 0)
        candidates.push({ x: a, z: b, angle, weight })
      }
    }
  }
  candidates.sort((a, b) => a.weight - b.weight)
  const max = Math.min(152, Math.round(r * 0.44))
  for (const { x, z, angle } of candidates) {
    if (cars.length >= max) break
    if (!walkable(x, z) || cars.some((c) => (x - c.x) ** 2 + (z - c.z) ** 2 < 13 ** 2)) continue
    if (avoid.some(([u, v, radius]) => (x - u) ** 2 + (z - v) ** 2 < radius ** 2)) continue
    const id = cars.length
    const dx = Math.cos(angle),
      dz = Math.sin(angle)
    const truck = rand() < 0.19
    const w = truck ? 1.13 : 0.97,
      l = truck ? 2.71 : 2.22
    const y = ground?.(x, z) ?? 0
    const at = (d, k) => ground?.(x + dx * d - dz * k, z + dz * d + dx * k) ?? 0
    const slope = (at(l, 0) - at(-l, 0)) / (2 * l),
      bank = (at(0, w) - at(0, -w)) / (2 * w)
    if (Math.abs(slope) > 0.19 || Math.abs(bank) > 0.115) continue
    const car = {
      id,
      x,
      z,
      y,
      w,
      l,
      dx,
      dz,
      truck,
      slope,
      bank,
      yaw: Math.atan2(-dx, -dz),
      armed: id % 4 === 0,
      paint: Math.floor(rand() * 5),
      boot: { x: x - dx * (l + 0.91), z: z - dz * (l + 0.91) },
    }
    cars.push(car)
    for (let i = Math.floor((x - 5) / 8); i <= Math.floor((x + 5) / 8); i++)
      for (let j = Math.floor((z - 5) / 8); j <= Math.floor((z + 5) / 8); j++) {
        const key = i + 2048 * j
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key).push(car)
      }
    for (let i = Math.round(x) - 4; i <= Math.round(x) + 4; i++)
      for (let j = Math.round(z) - 4; j <= Math.round(z) + 4; j++)
        if (carAt(i, j, 0.84)) road[index(i, j)] = 0
  }
  return { cars, carAt }
}
export function bootUse(g, input) {
  const q = g.earth,
    p = g.player
  const near = g.baseSpace.parking?.cars.find(
    (c) => distance(c.boot, p) < 1.76 && clear(p, c.boot, 0, 0, 0.05, g),
  )
  if (!near || q.boots?.includes(near.id)) return false
  const damaged=q.damage?.[near.id]
  if (damaged?.wreck) return false
  if (damaged?.burn) {
    g.prompt={ action:'use',text:'Coffre en feu · Éloignez-vous' }
    return true
  }
  const noisy = near.armed && !q.recovered.includes('B')
  const label = near.truck ? 'Fourgon' : 'Break'
  const reward = near.truck ? 26 : 14
  if (!input.use) {
    g.prompt = {
      action: 'use',
      text: label + ' · Coffre +' + reward + ' CR' + (noisy ? ' · Alarme active' : ''),
    }
    return true
  }
  ;(q.boots ??= []).push(near.id)
  g.player.loot += reward
  loot(g.match, 'local', reward)
  if (near.truck) g.player.medkits++
  else g.player.reserve += 6
  if (noisy) {
    g.noise = { ...near.boot, until: g.time + 6, radius: 0.86 }
    q.alarm = { id: near.id, until: g.time + 6 }
    g.events.push({ type: 'siren', ...near.boot, y: near.y + 1 })
  }
  g.events.push({
    type: 'loot',
    text: label + ' · ' + (near.truck ? '1 soin' : '6 cartouches') + ' · +' + reward + ' CR',
  })
  return true
}

// A continuous body at a bumper can round to a blocked metre-grid cell.
// Rejoin this side of the car before taking the shared next-hop field.
export function rejoinRoad(a, street, visible) {
  const first = street(a.x, a.z),
    pad = a.radius ?? 0.36
  if (visible(a, first, 0, 0, pad)) return first
  let best = Infinity,
    chosen = first
  const x = Math.round(a.x),
    z = Math.round(a.z)
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++) {
      const u = x + i,
        v = z + j,
        score = (u - a.x) ** 2 + (v - a.z) ** 2
      if (score >= best) continue
      const to = street(u, v)
      if (to.x === u && to.z === v && visible(a, to, 0, 0, pad)) {
        chosen = to
        best = score
      }
    }
  return chosen
}
