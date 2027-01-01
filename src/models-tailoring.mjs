import { Vector3 } from 'three'
import { tint } from './models-geometry.mjs'
import { faceB, nylon, shirt, skin, metal } from './models-surface.mjs'

export { finishes } from './models-finish.mjs'

const sq = (x) => x * x

// A cap under overlapping curved locks. Sideburns follow the ear, the
// length of the fringe and exposed temples vary with the atlas portrait.
export function hair(g, index, v, covered) {
  g.tile = faceB
  const tone = [0xc9ac91, 0xb9a894, 0xe7dacc, 0xe7be96][v]
  const long = index === faceB
  const drop = long ? 0.098 : 0.039
  const crown = long ? 1.804 : 1.788
  function strand(a, t, offset = 0, extra = 0) {
    const f = Math.cos(a),
      wave = Math.sin(a * 7 + v) + 0.61 * Math.sin(a * 13 + 1.3 * v)
    const edge = 1.66 + 0.041 * f + 0.005 * wave - (drop * (1 - f)) / 2 - (long ? 0.005 : 0)
    const y = edge + (crown - edge) * t - extra
    const radius =
      Math.sqrt(1 - Math.min(0.985, sq(Math.max(0, y - 1.687) / (crown - 1.686)))) +
      0.01 * wave +
      offset -
      0.088 * (1 - t) ** 3
    const p = [
      0.091 * Math.sin(a) * radius + 0.0071 * t * Math.cos(v),
      y + 0.0031 * t * (1 - t) * wave,
      -0.052 - 0.111 * f * radius + 0.004 * t,
    ]
    p.uv = [0.037 + 0.021 * Math.sin(a * 7) + t * 0.013, 0.028 + 0.34 * (1 - t)]
    p.shade = 1.4 + 0.22 * wave
    return p
  }
  g.sweep(
    tone,
    [0, 0.09, 0.26, 0.44, 0.61, 0.77, 0.91, 0.98, 1],
    28,
    (t, u) => strand((u - 0.5) * Math.PI * 2, t),
    false,
  )
  if (g.distant || covered) return
  // Each lock has a narrower, darker underside and a slightly swept tip.
  // Three-sided tapered sections keep the silhouette from vanishing in profile.
  const n = long ? 64 : 49
  for (let i = 0; i < n; ++i) {
    const a = (2 * Math.PI * i) / n + 0.029 * Math.sin(13 * i)
    const jitter = Math.sin(i * 37.57 + v)
    const temple = 1 - Math.max(0, Math.cos(a)) ** 4
    const length = (long ? 0.021 + temple * 0.026 : 0.013) * (1 + 0.61 * jitter)
    const depth = 0.027 + 0.016 * Math.sin(a * 11)
    const bend = 0.38 * Math.cos(v + 0.4) + 0.187 * Math.sin(4 * a + v)
    const c = tint(tone, 1.31 + 0.39 * jitter)
    let last
    for (let k = 0; k < 4; k++) {
      const t = k / 3
      const dir = a + t * bend + 0.06 * t * jitter - 0.067 * Math.sin(t * 4.3)
      const r = [0.063, 0.102, 0.071, 0.027][k] * (0.91 + 0.26 * jitter)
      const h = (0.76 + 0.168 * jitter) * (1 - t) ** 1.44
      const tip = length * t ** 5
      const bulge = depth * Math.sin(t * Math.PI) + 0.025 + 0.044 * t
      const row = [
        strand(dir - r, h, bulge, tip),
        strand(dir + r, h, bulge, tip),
        strand(dir, h, bulge + 0.46 * r, tip),
      ]
      // Blend normals with the scalp to shade narrow tips as a continuous
      // bundle. The longitudinal UV coordinate follows the growth direction.
      for (let l = 0; l < 3; l++) {
        const point = row[l]
        const angle = dir + (l === 2 ? 0 : l === 0 ? -0.165 : 0.165)
        point.normal = new Vector3(
          Math.sin(angle),
          Math.max(-0.13, (point[1] - 1.696) * 10),
          -Math.cos(angle),
        ).normalize()
        // Reserve a narrow UV band for the shader's split ends.
        point.uv = [0.081 + (l === 0 ? 0 : l === 1 ? 0.034 : 0.017), 0.024 + 0.292 * t]
        point.shade *= l === 2 ? 1.12 : 0.88
      }
      if (last) for (let l = 0; l < 3; l++) g.face(c, last[l], row[l], row[(l + 1) % 3], last[(l + 1) % 3])
      last = row
    }
    // A tapered flyaway grows from alternate locks. Its silhouette breaks
    // up the hairline, while the shader supplies the much finer fibres.
    if (i % 2 === 0) {
      const theta = a + bend * 0.86
      const root = strand(theta - 0.011, 0.51, 0.093)
      const other = strand(theta + 0.024, 0.51, 0.092)
      const mid = strand(theta + 0.117, 0.246, 0.104)
      const tip = strand(theta + 0.158, 0.045, 0.096, length + 0.004)
      g.face(tint(c, 1.58), root, mid, other)
      g.face(tint(c, 1.37), mid, tip, other)
    }
  }
}

export function ear(g, s) {
  g.tile = skin
  // Lobe, pinna, helix and the recessed concha.
  g.loft(
    0xd8b3a0,
    [
      [s * 0.079, 1.596, -0.058, 0.01, 0.014],
      [s * 0.081, 1.606, -0.052, 0.017, 0.024],
      [s * 0.084, 1.624, -0.047, 0.017, 0.034],
      [s * 0.086, 1.644, -0.042, 0.018, 0.036],
      [s * 0.084, 1.655, -0.041, 0.014, 0.026],
      [s * 0.08, 1.659, -0.043, 0.009, 0.012],
    ],
    8,
  )
  g.oval(0x98675e, s * 0.091, 1.629, -0.048, 0.013, 0.041, 0.018, 7)
  const rim = [
    [0.087, 1.633, -0.059],
    [0.093, 1.647, -0.055],
    [0.094, 1.654, -0.042],
    [0.093, 1.647, -0.029],
    [0.092, 1.628, -0.032],
    [0.088, 1.613, -0.042],
  ]
  for (let i = 1; i < rim.length; i++)
    g.tube(
      0xc9ad9e,
      [s * rim[i - 1][0], ...rim[i - 1].slice(1)],
      [s * rim[i][0], ...rim[i].slice(1)],
      0.0037,
      5,
    )
}

// Clothing wear is in bind space. Dust and stains stretch with the cloth
// and skin rather than drifting across the surface as the skeleton moves.
export function weathering(geometry, human, v) {
  const { color, position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    const tile = Math.floor(uv.getX(i) * 3) + 3 * Math.floor(3 - uv.getY(i) * 3)
    const wear = Math.sin(x * 92 + z * 38 + y * 29 + v) * Math.sin(y * 121 + v) * Math.cos(49 * z)
    let r = 1,
      g = 1,
      b = 1
    if (tile === shirt || tile === skin) {
      const throat = sq((x + 0.036) / 0.105) + sq((y - 1.456) / 0.12) + sq((z + 0.083) / 0.162)
      const abrasion = sq((x - 0.246) / 0.076) + sq((y - 1.046) / 0.094)
      const bruise = Math.max(0, 1.12 - 0.85 * Math.min(throat, abrasion) + 0.32 * wear)
      r -= 0.19 * bruise
      g -= 0.53 * bruise
      b -= 0.48 * bruise
    } else if (tile < 3) {
      const cheek = Math.exp(-sq((Math.abs(x) - 0.042) / 0.021) - sq((y - 1.619) / 0.028))
      g -= cheek * 0.119
      b -= cheek * 0.079
    } else if (tile !== metal) {
      const dust = Math.max(0, 1 - y / 0.59) * (0.45 + 0.34 * wear)
      r += dust * 0.74
      g += dust * 0.33
      b += dust * 0.05
    }
    const occlusion =
      1 - 0.19 * Math.exp(-sq((y - 0.923) / 0.048)) - 0.18 * Math.exp(-sq((y - 1.493) / 0.065))
    const balance = human ? 1.12 : 1.08
    color.setXYZ(
      i,
      color.getX(i) * r * occlusion * balance,
      color.getY(i) * g * occlusion * balance,
      color.getZ(i) * b * occlusion * balance,
    )
  }
}

export function hem(g, clothes, kind, v) {
  if (g.distant || !['walker', 'runner', 'screamer'].includes(kind)) return
  g.tile = shirt
  g.sweep(
    tint(clothes, 0.91),
    [0, 0.09, 0.31, 0.59, 0.78, 1],
    32,
    (t, u) => {
      const a = (u - 0.5) * Math.PI * 2,
        fold = Math.cos(5 * a + v) + Math.sin(a * 9 + t)
      const tear = 0.069 * Math.max(0, Math.sin(a * 10 + v)) ** 8
      const y = 0.899 + 0.098 * t + (0.013 * fold - tear - 0.013 * Math.sin(2 * a)) * (1 - t)
      const w = 1 + 0.022 * fold + 0.043 * (1 - t)
      const p = [Math.sin(a) * 0.182 * w, y, 0.005 - 0.123 * Math.cos(a) * w]
      p.uv = [u, 0.998 - 0.146 * t]
      p.shade = 0.84 + 0.08 * fold + 0.11 * t
      return p
    },
    false,
  )
  if (kind === 'walker' && v % 2 === 0) {
    // Worn chest pocket with a frayed flap and a single snap.
    g.rail(tint(clothes, 0.79), -0.105, 1.289, -0.126, 0.108, 0.107, 0.026, 0.008)
    g.rail(tint(clothes, 0.96), -0.105, 1.327, -0.135, 0.111, 0.033, 0.021, 0.005)
    g.tile = metal
    g.tube(0x877967, [-0.105, 1.323, -0.143], [-0.105, 1.323, -0.15], 0.006, 8)
  }
}

export function outseam(g, s, x) {
  if (g.distant) return
  g.tile = nylon
  const points = [
    [0.062, 0.444, -0.042],
    [0.073, 0.531, -0.022],
    [0.084, 0.618, -0.015],
    [0.091, 0.724, -0.007],
    [0.096, 0.804, 0.006],
    [0.092, 0.891, 0.004],
  ]
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i],
      b = points[i + 1]
    g.tube(0x908679, [x + a[0] * s, a[1], a[2]], [x + b[0] * s, b[1], b[2]], 0.0033, 5)
  }
}
