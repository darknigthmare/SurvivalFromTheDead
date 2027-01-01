import * as T from 'three'
import { tint } from './models-geometry.mjs'
import { metal, nylon } from './models-surface.mjs'

const steel = 0x46525b,
  iron = 0x2d3539,
  night = 0x14191c,
  wear = 0x989d90,
  grip = 0x262829,
  stripe = 0xdb6939

// Lathe wall for an open sight or a hollow device. Recesses have their own
// darker wall and both annuli are closed, even from the front in the workshop.
function collar(g, y, z0, z1, r, bore, tone, n = 24) {
  const at = (i, r, z) => [Math.cos((2 * Math.PI * i) / n) * r, y + Math.sin((2 * Math.PI * i) / n) * r, z]
  for (let i = 0; i < n; ++i) {
    const j = i + 1
    g.face(tone, at(i, r, z0), at(j, r, z0), at(j, r, z1), at(i, r, z1))
    g.face(night, at(i, bore, z1), at(j, bore, z1), at(j, bore, z0), at(i, bore, z0))
    g.face(tint(tone, 1.14), at(i, r, z1), at(j, r, z1), at(j, bore, z1), at(i, bore, z1))
    g.face(iron, at(i, bore, z0), at(j, bore, z0), at(j, r, z0), at(i, r, z0))
  }
}

export function prism(g, gun, axis, materials) {
  g.rail(iron, 0, 0.053, 0.011, 0.061, 0.022, 0.129, 0.006)
  g.rail(night, 0, 0.062, 0.015, 0.05, 0.021, 0.109, 0.006)
  collar(g, axis, -0.103, 0.088, 0.039, 0.033, iron)
  for (const z of [-0.107, -0.078, 0.063, 0.078, 0.084]) collar(g, axis, z, z + 0.008, 0.041, 0.032, steel)
  collar(g, axis, 0.087, 0.113, 0.044, 0.032, night)
  collar(g, axis, 0.113, 0.115, 0.043, 0.033, steel)
  for (const z of [-0.082, 0.041]) {
    collar(g, axis, z, z + 0.018, 0.043, 0.038, 0x635e51)
    for (const s of [-1, 1]) {
      g.rail(iron, s * 0.036, 0.061, z + 0.009, 0.016, 0.034, 0.023, 0.005)
      g.tube(steel, [s * 0.042, 0.055, z + 0.009], [s * 0.049, 0.055, z + 0.009], 0.008, 12)
      g.tube(wear, [s * 0.049, 0.055, z + 0.009], [s * 0.05, 0.055, z + 0.009], 0.0048, 6)
    }
  }
  g.tube(iron, [0, 0.124, -0.026], [0, 0.153, -0.026], 0.017, 20)
  g.tube(steel, [0, 0.15, -0.026], [0, 0.154, -0.026], 0.0188, 20)
  g.tube(night, [-0.032, axis, -0.026], [-0.055, axis, -0.026], 0.017, 20)
  for (let i = 0; i < 32; i++) {
    const a = (2 * Math.PI * i) / 32
    const c = Math.cos(a),
      s = Math.sin(a)
    g.tube(
      i % 4 ? iron : steel,
      [0.044 * c, axis + 0.044 * s, 0.089],
      [0.044 * c, axis + 0.044 * s, 0.11],
      0.0023,
      6,
    )
    g.tube(
      i === 8 ? stripe : iron,
      [0.017 * c, 0.14, -0.026 + 0.017 * s],
      [0.017 * c, 0.152, -0.026 + 0.017 * s],
      0.00145,
      5,
    )
  }
  const lens = new T.Mesh(new T.CircleGeometry(0.033, 32), materials.glass)
  lens.position.set(0, axis, 0.064)
  gun.add(lens)
  const dot = new T.Mesh(new T.CircleGeometry(0.0011, 16), materials.indicator)
  dot.position.set(0, axis, 0.067)
  gun.add(dot)
  for (const s of [-1, 1]) {
    g.box(night, 0.016 * s, axis, 0.066, 0.022, 0.00096, 0.0008)
    g.box(night, 0, axis + 0.016 * s, 0.066, 0.0008, 0.022, 0.0008)
    for (let i = 1; i < 4; i++) g.box(steel, 0.006 * s * i, axis, 0.067, 0.00084, 0.004, 0.00075)
  }
  return dot
}

export function compact(g, gun, axis, materials) {
  g.rail(night, 0, 0.054, 0.03, 0.067, 0.02, 0.061, 0.006)
  g.rail(steel, 0, 0.065, 0.028, 0.064, 0.012, 0.05, 0.004)
  for (const s of [-1, 1]) {
    g.rail(iron, 0.031 * s, 0.092, 0.032, 0.006, 0.056, 0.016, 0.002)
    g.tube(steel, [s * 0.031, 0.116, 0.032], [s * 0.023, 0.122, 0.032], 0.0042, 8)
    g.rail(0x67beb0, 0.024 * s, 0.066, 0.057, 0.006, 0.002, 0.001)
    g.tube(iron, [s * 0.025, 0.055, 0.039], [s * 0.039, 0.055, 0.039], 0.007, 10)
  }
  g.rail(steel, 0, 0.122, 0.032, 0.048, 0.005, 0.014, 0.002)
  const lens = new T.Mesh(new T.PlaneGeometry(0.057, 0.05), materials.glass)
  lens.position.set(0, axis, 0.033)
  const dot = new T.Mesh(new T.RingGeometry(0.0025, 0.0033, 24), materials.indicator)
  dot.position.set(0, axis, 0.036)
  gun.add(lens, dot)
  return dot
}

export function muzzle(g, spec, z) {
  const y = spec.id === 'shotgun' ? 0.01 : 0
  if (!spec.muzzle) return z
  collar(g, y, z - 0.013, z + 0.04, 0.026, 0.015, iron)
  for (let i = 0; i < 4; i++) collar(g, y, z + i * 0.008, z + i * 0.008 + 0.003, 0.027, 0.025, steel)
  if (spec.muzzle === 1) {
    collar(g, y, z - 0.153, z, 0.032, 0.013, 0x444742)
    for (const d of [0.003, 0.009, 0.014, 0.118, 0.123, 0.131, 0.143]) {
      collar(g, y, z - d - 0.004, z - d, 0.033, 0.031, night)
    }
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      const x = Math.sin(a) * 0.0315,
        v = y + Math.cos(a) * 0.0315
      g.tube(iron, [x, v, z - 0.022], [x, v, z - 0.11], 0.0024, 5)
    }
    collar(g, y, z - 0.154, z - 0.146, 0.0315, 0.013, steel)
    return z - 0.154
  }
  for (let k = 0; k < 4; k++) {
    const off = z - 0.014 - k * 0.019
    collar(g, y, off - 0.007, off, 0.029, 0.012, steel, 12)
  }
  for (const s of [-1, 1]) g.rail(iron, 0, y + 0.021 * s, z - 0.039, 0.026, 0.01, 0.078, 0.004)
  return z - 0.078
}

export function furniture(g, colour, spec, inspect) {
  const rail = spec.stock === 2 ? 0.408 : spec.stock === 1 ? 0.491 : 0.467
  g.tube(iron, [0, 0, 0.268], [0, 0, rail], 0.019, 16)
  g.tube(night, [0, 0, 0.288], [0, 0, 0.329], 0.024, 14)
  for (let i = 0; i < 5; i++) g.tube(steel, [0, 0, 0.293 + i * 0.006], [0, 0, 0.296 + i * 0.006], 0.025, 12)
  const high = spec.stock === 1
  const thin = spec.stock === 2
  g.rail(colour, 0, 0.003, rail - 0.04, 0.055, 0.055, 0.103, 0.014)
  if (thin) {
    for (const s of [-1, 1]) g.tube(steel, [s * 0.019, -0.013, 0.29], [s * 0.019, -0.075, rail], 0.008, 8)
  } else {
    g.rail(night, 0, -0.015, rail - 0.062, 0.061, 0.051, 0.14, 0.012)
    g.rail(grip, 0, 0.021, rail - 0.069, high ? 0.072 : 0.061, 0.028, 0.142, 0.009)
    g.rail(colour, 0, -0.057, rail - 0.017, 0.053, 0.102, 0.049, 0.008)
    for (const s of [-1, 1]) {
      g.tube(steel, [s * 0.022, -0.021, 0.319], [s * 0.022, -0.082, rail], 0.009, 8)
      for (const d of [0.013, 0.028, 0.052, 0.086])
        g.tube(night, [s * 0.029, -0.014, rail - d], [s * 0.032, -0.014, rail - d], 0.005, 8)
      if (high) {
        g.rail(colour, s * 0.034, -0.012, rail - 0.077, 0.008, 0.066, 0.117, 0.012)
        for (let i = 0; i < 7; i++)
          g.rail(iron, s * 0.038, -0.012, rail - 0.037 - i * 0.013, 0.002, 0.041, 0.006)
        g.tube(steel, [s * 0.033, -0.027, rail - 0.018], [s * 0.043, -0.027, rail - 0.018], 0.013, 16)
      }
    }
  }
  g.rail(iron, 0, -0.035, rail + 0.007, 0.054, 0.139, 0.028, 0.012)
  g.rail(grip, 0, -0.035, rail + 0.019, 0.057, 0.144, 0.019, 0.008)
  for (let i = 0; i < 9; i++) g.rail(night, 0, 0.018 - 0.013 * i, rail + 0.03, 0.045, 0.006, 0.006, 0.002)
  if (!inspect) return
  // Exposed grip and trigger only needed for a free orbit.
  g.rail(night, 0, -0.097, 0.094, 0.049, 0.097, 0.061, 0.009)
  g.tile = nylon
  g.rail(grip, 0, -0.148, 0.111, 0.048, 0.044, 0.067, 0.006)
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++)
      g.rail(iron, s * 0.025, -0.091 - i * 0.01, 0.092 + i * 0.003, 0.006, 0.005, 0.047, 0.002)
  g.tile = metal
  g.tube(steel, [0, -0.059, 0.063], [0, -0.085, 0.054], 0.004, 10)
  g.tube(steel, [0, -0.085, 0.054], [0, -0.092, 0.06], 0.004, 10)
  g.rail(iron, 0, -0.1, 0.048, 0.021, 0.008, 0.074, 0.003)
  g.rail(iron, 0, -0.079, 0.012, 0.021, 0.046, 0.008, 0.003)
}

export function magazineSize(g, slide, spec) {
  if (spec.id === 'shotgun') {
    const end = [-0.486, -0.394, -0.555][spec.feed]
    g.tube(iron, [0, -0.034, -0.362], [0, -0.034, end], 0.019, 16)
    g.tube(steel, [0, -0.034, end], [0, -0.034, end - 0.014], 0.021, 12)
    if (spec.feed === 2) g.tube(stripe, [0, -0.034, -0.51], [0, -0.034, -0.526], 0.021, 12)
    return
  }
  const depth = spec.id === 'smg' ? 0.044 : 0.077
  const len = [0.139, 0.101, 0.199][spec.feed],
    bottom = -0.047 - len
  slide.rail(iron, 0, bottom + len / 2, -0.018, 0.044, len, depth)
  slide.rail(night, 0, bottom + 0.009, -0.018, 0.049, 0.024, depth + 0.004)
  slide.rail(spec.feed === 2 ? 0x718c89 : stripe, 0, bottom + 0.031, -0.018, 0.046, 0.017, depth + 0.003)
  for (const s of [-1, 1])
    for (let i = 0; i < 3; i++) {
      slide.rail(
        steel,
        s * 0.022,
        bottom + (len + 0.034) * 0.5,
        -0.034 + i * 0.016,
        0.003,
        len - 0.058,
        0.005,
      )
    }
}
