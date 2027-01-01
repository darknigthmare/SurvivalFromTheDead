import data from './art/earth.json' with { type: 'json' }
export const { cities, world } = data
export const site = (key) => (Object.hasOwn(cities, key) ? key : 'nyc')
export function coordinates(city, p) {
  // Dérivées locales calculées par le SDK à la compilation. Le négatif Z pointe vers le nord.
  return { lat: city.lat + p.z * city.scale[1], lon: city.lon + p.x * city.scale[0] }
}
export function tile(city, p) {
  const { lat, lon } = coordinates(city, p)
  return Object.keys(city.tiles).find((key) => {
    const b = city.tiles[key]
    return lon >= b.west && lon < b.east && lat > b.south && lat <= b.north
  })
}
export const heightOf = (levels, i) => Math.min(74, levels > 0 ? levels * 3.1 + 1 : 8 + ((i * 17) % 6) * 3)
const cache = new Map()
// La grille de collision suit les anneaux OSM par balayage de 50 cm. Le champ
// de navigation est calculé à 1 m et garde la plus grande composante praticable.
export function earthSpace(key) {
  key = site(key)
  if (cache.has(key)) return cache.get(key)
  const city = cities[key],
    r = city.extent,
    w = 2 * r + 1,
    n = w * w,
    s = 4 * r + 1,
    mask = new Uint8Array(s * s)
  const cell = (x, z) => Math.round((z + r) * 2) * s + Math.round((x + r) * 2)
  function raster(pts, h) {
    const zz = pts.map((p) => p[1])
    for (
      let row = Math.max(-2 * r, Math.ceil(Math.min(...zz) * 2));
      row <= Math.min(2 * r, Math.max(...zz) * 2);
      row++
    ) {
      const z = row / 2,
        ends = []
      for (let j = 1; j < pts.length; j++) {
        const [u, v] = pts[j - 1],
          [x, y] = pts[j]
        if (v > z !== y > z) ends.push(u + ((z - v) * (x - u)) / (y - v))
      }
      ends.sort((a, b) => a - b)
      for (let j = 1; j < ends.length; j += 2) {
        const left = Math.max(-r, ends[j - 1]),
          right = Math.min(r, ends[j])
        if (left > right) continue
        for (let k = cell(left, z); k <= cell(right, z); k++) mask[k] = Math.max(mask[k], h)
      }
    }
  }
  city.houses.forEach(([l, p], i) => raster(p, Math.ceil(heightOf(l, i))))
  const solid = (x, z, pad = 0, h = 0) => {
    if (Math.max(Math.abs(x), Math.abs(z)) + pad >= r) return true
    if (!pad) return mask[cell(x, z)] > h
    for (const dx of [-pad, 0, pad])
      for (const dz of [-pad, 0, pad]) if (mask[cell(x + dx, z + dz)] > h) return true
    return false
  }
  const index = (x, z) => Math.round(z + r) * w + Math.round(x + r)
  const point = (i) => ({ x: (i % w) - r, z: Math.floor(i / w) - r })
  const road = new Uint8Array(n),
    queue = new Int32Array(n),
    colors = new Int32Array(n)
  const steps = [1, -1, w, -w]
  for (let i = 0; i < n; i++) {
    const { x, z } = point(i)
    if (!solid(x, z, 0.58)) road[i] = 1
  }
  let best = 0,
    group = 0
  for (let k = 0; k < n; k++) {
    if (!road[k] || colors[k]) continue
    let count = 1
    colors[k] = k + 1
    queue[0] = k
    for (let j = 0; j < count; j++) {
      const i = queue[j]
      for (const d of steps)
        if (road[i + d] && !colors[i + d]) {
          colors[i + d] = k + 1
          queue[count++] = i + d
        }
    }
    if (count > best) {
      best = count
      group = k + 1
    }
  }
  if (best < n * 0.07) throw Error('Secteur impraticable')
  for (let i = 0; i < n; i++) road[i] = Number(colors[i] === group)
  const street = (x, z) => {
    const bounded = (v) => Math.max(1 - r, Math.min(r - 1, Math.round(v)))
    const X = bounded(x),
      Z = bounded(z)
    if (road[index(X, Z)]) return { x: X, z: Z }
    for (let ring = 1; ring < w; ring++)
      for (let d = -ring; d <= ring; d++)
        for (const [u, v] of [
          [d, -ring],
          [d, ring],
          [ring, d],
          [-ring, d],
        ]) {
          const a = X + u,
            b = Z + v
          if (Math.max(Math.abs(a), Math.abs(b)) < r && road[index(a, b)]) return { x: a, z: b }
        }
    throw Error('Aucun accès')
  }
  function visible(a, b, h, k, pad = 0) {
    const dx = b.x - a.x,
      dz = b.z - a.z
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) * 3))
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      if (solid(a.x + t * dx, a.z + t * dz, pad, h + (k - h) * t)) return false
    }
    return true
  }
  function navigate() {
    const next = new Int32Array(n)
    let goal = -1,
      refresh = 0
    return (a, b, t) => {
      if (visible(a, b, 0, 0, a.radius)) return b
      if (t >= refresh || goal < 0) {
        const to = street(b.x, b.z),
          id = index(to.x, to.z)
        if (id !== goal) {
          next.fill(-1)
          goal = id
          next[id] = id
          queue[0] = id
          let count = 1
          for (let j = 0; j < count; j++) {
            const i = queue[j]
            for (const d of steps)
              if (road[i + d] && next[i + d] === -1) {
                next[i + d] = i
                queue[count++] = i + d
              }
          }
        }
        refresh = t + 0.3
      }
      let dest = street(a.x, a.z),
        i = index(dest.x, dest.z)
      for (let j = 0; j < 7 && i !== goal; j++) {
        const candidate = point(next[i])
        if (!visible(a, candidate, 0, 0, a.radius)) break
        dest = candidate
        i = next[i]
      }
      return dest
    }
  }
  const map = { city, street, visible, navigate, solid, road, r, boxes: [], cells: [] }
  cache.set(key, map)
  return map
}
