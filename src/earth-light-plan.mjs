import { bridges } from './earth-cycle.mjs'
import { flights, gallery, isStair, span } from './earth-altitude.mjs'
import { stops } from './earth-trail.mjs'

// A projected lamp belongs to the walking surface, never to the centre of
// the raw XYZ tile. All offsets are measured in metres in Earth local space.
const key = (x, z) => Math.floor(x / 16) + Math.floor(z / 16) * 1024
const squared = (x, z) => x * x + z * z
function grid() {
  const cells = new Map()
  function place(item, x, z, u = x, v = z, pad = 0) {
    for (let a = Math.floor((Math.min(x, u) - pad) / 16); a <= (Math.max(x, u) + pad) / 16; a++)
      for (let c = Math.floor((Math.min(z, v) - pad) / 16); c <= (Math.max(z, v) + pad) / 16; c++) {
        const id = a + 1024 * c
        if (!cells.has(id)) cells.set(id, [])
        cells.get(id).push(item)
      }
  }
  return { place, near: (x, z) => cells.get(key(x, z)) ?? [] }
}
function nearWay(way, x, z, pad) {
  const a = x - way.x,
    b = z - way.z
  const d = a * way.dx + b * way.dz
  return d > -pad && d < way.length + pad && Math.abs(b * way.dx - a * way.dz) < way.width / 2 + pad
}
function random(x, z) {
  let n = Math.imul(Math.round(x * 100), 13337) ^ Math.imul(Math.round(z * 100), 23173)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  return (n ^ (n >>> 16)) >>> 0
}
export function streetPlan(map, rows, posts, column = null) {
  const lanes = grid(),
    poles = grid(),
    ways = [],
    result = []
  const protectedSites = [...posts, map.street(0, 69)]
  if (map.stream) protectedSites.push(...stops, { x: 4.22, z: 70.62 })
  for (const [width, line] of rows) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1],
        [u, v] = line[i]
      const length = Math.hypot(u - x, v - z)
      if (length < 0.45 || (map.ground && isStair(x, z, u, v))) continue
      const way = { x, z, dx: (u - x) / length, dz: (v - z) / length, width, length }
      ways.push(way)
      lanes.place(way, x, z, u, v, width / 2 + 1.5)
    }
  }
  // Nearby clipped roads arrive in different orders in the canal corridor.
  // Leave half the minimum spacing on both sides of each ownership seam.
  function blocked(x, z, own) {
    if (column && (x < column.left + 6 || x >= column.right - 6)) return true
    if (map.solid(x, z, 0.65)) return true
    if (poles.near(x, z).some((l) => squared(l.x - x, l.z - z) < 144)) return true
    if (protectedSites.some((p) => squared(p.x - x, p.z - z) < 36)) return true
    if (
      map.shops?.some(
        (p) => squared(p.x - x, p.z - z) < 30 || (p.rear && squared(p.rear.out.x - x, p.rear.out.z - z) < 24),
      )
    )
      return true
    if (
      map.stream &&
      bridges.some((b) => Math.abs(b.along(x, z)) < b.half + 6 && Math.abs(b.side(x, z)) < b.width / 2 + 2)
    )
      return true
    if (
      map.ground &&
      (nearWay(gallery, x, z, 2) || nearWay(span, x, z, 1.8) || flights.some((f) => nearWay(f, x, z, 1)))
    )
      return true
    // Crossing traffic and adjacent splines of the roundabout have priority.
    return lanes.near(x, z).some((w) => w !== own && nearWay(w, x, z, 0.19))
  }
  ways.sort((a, b) => b.width - a.width || b.length - a.length)
  for (const way of ways) {
    const { x, z, dx, dz, width, length } = way
    if (length < 3) continue
    const count = Math.ceil(length / (width > 6 ? 22 : width > 2 ? 25 : 31))
    for (let j = 0; j < count; j++) {
      const t = (length * (j + 0.5)) / count
      const u = x + dx * t,
        v = z + dz * t,
        seed = random(u, v)
      // Primary roads alternate sides. Service lanes try the free shoulder.
      const first = (j + (random(x, z) & 1)) % 2 ? 1 : -1
      for (const sign of [first, -first]) {
        const edge = width / 2 + 0.52,
          X = u - dz * edge * sign,
          Z = v + dx * edge * sign
        if (blocked(X, Z, way)) continue
        const reach = width > 6 ? 2.45 : width > 2 ? 1.87 : 0.61
        const hx = X + dz * reach * sign,
          hz = Z - dx * reach * sign
        if (map.solid(hx, hz, 0.36) || map.solid((hx + X) / 2, (hz + Z) / 2, 0.29) || map.solid(u, v, 0.31))
          continue
        const floor = map.ground?.(X, Z) ?? 0
        if (Math.abs(floor - (map.ground?.(hx, hz) ?? 0)) > 1.3) continue
        const mast = width > 6 ? 6.7 : width > 2 ? 5.12 : 3.26
        const entry = {
          x: X,
          z: Z,
          y: floor,
          dx,
          dz,
          sign,
          width,
          mast,
          seed,
          light: {
            x: hx,
            z: hz,
            y: floor + mast,
            radius: width > 6 ? 10 : width > 2 ? 8.5 : 5.7,
            power: width > 2 ? 1 : 0.63,
            color: seed % 7 < 2 ? 0xc7e8ff : seed % 3 === 0 ? 0xffba70 : 0xffdd9f,
            kind: 'street',
          },
        }
        // Keep benches, debris and bins on the shoulder. Both ends of
        // their footprint must be free, including the uphill contact.
        for (const s of [-1, 1]) {
          const safe = [0.55, 1.25, 2.1, 2.74].every((d) => {
            const a = X + dx * d * s,
              b = Z + dz * d * s
            return !blocked(a, b, way) && Math.abs(floor - (map.ground?.(a, b) ?? 0)) < 0.17
          })
          if (safe) {
            entry.furniture = s
            break
          }
        }
        // Places libres pour le mobilier, loin du pied du lampadaire.
        entry.spots = []
        for (const s of [-1, 1])
          for (const d of width > 2 ? [1.7, 4.6, 7.4] : [1.7, 5]) {
            const back = width > 4 ? 0.35 : 0.1
            const a = X + dx * d * s - dz * back * sign,
              b = Z + dz * d * s + dx * back * sign
            if (blocked(a, b, way) || map.solid(a, b, 0.85)) continue
            if (Math.abs(floor - (map.ground?.(a, b) ?? 0)) > 0.16 * Math.max(1, d / 2)) continue
            entry.spots.push({ x: a, z: b, face: { x: dz * sign, z: -dx * sign } })
          }
        result.push(entry)
        poles.place(entry, X, Z, X, Z, 12)
        break
      }
    }
  }
  return result
}

// RGB stores local irradiance in linear space. A stores altitude relative
// to the relief datum. A coarse visibility test keeps a pool on its own
// side of a building, including the interior lights in the West Village.
export function lightField(map, sources, left, width, pixels, footprints) {
  pixels.fill(0)
  const r = map.r
  for (const light of sources) {
    const { x, z, radius: R, power, color } = light
    const r2 = R * R
    // Utrecht rebuilds its texture only when the resident set changes.
    // Reuse visibility for unchanged sources. Keys refer only to the
    // column's ephemeral lights, never to the full 5.2 km archive.
    const u0 = Math.ceil(x - R),
      v0 = Math.ceil(z - R)
    const stride = Math.ceil(2 * R) + 1
    let mask
    if (footprints) {
      mask = footprints.get(light)
      if (!mask) footprints.set(light, (mask = new Uint8Array(stride * stride)))
    }
    const red = (color >> 16) / 255,
      green = ((color >> 8) & 255) / 255,
      blue = (color & 255) / 255
    for (let v = Math.max(-r, Math.ceil(z - R)); v <= Math.min(r, Math.floor(z + R)); v++)
      for (
        let u = Math.max(left, Math.ceil(x - R));
        u <= Math.min(left + width - 1, Math.floor(x + R));
        u++
      ) {
        const d2 = squared(u - x, v - z)
        if (d2 >= r2) continue
        const id = (v - v0) * stride + u - u0
        if (mask?.[id] === 1) continue
        const floor = map.ground?.(u, v) ?? 0
        if (!mask?.[id]) {
          const steps = Math.ceil(Math.sqrt(d2) * 1.1)
          let clear = true
          for (let i = 1; i < steps; i++) {
            // Rays may pass over a low shelf. The canal raster keeps
            // the water boundary opaque at walking height.
            const t = i / steps
            const h = map.stream ? 0 : (map.ground ? 128 : 0) + (light.y ?? 0) * (1 - t) + floor * t
            if (map.solid(x + (u - x) * t, z + (v - z) * t, 0, h)) {
              clear = false
              break
            }
          }
          if (mask) mask[id] = clear ? 2 : 1
          if (!clear) continue
        }
        const off = ((v + r) * width + (u - left)) * 4
        const k = (power * 212 * (1 - d2 / r2) ** 2) / (1 + (d2 / r2) * 1.35)
        pixels[off] = Math.min(255, pixels[off] + red * red * k)
        pixels[off + 1] = Math.min(255, pixels[off + 1] + green * green * k)
        pixels[off + 2] = Math.min(255, pixels[off + 2] + blue * blue * k)
        pixels[off + 3] = Math.min(255, Math.max(0, Math.round(floor + 128)))
      }
  }
  return pixels
}
