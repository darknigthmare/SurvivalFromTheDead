import { Vector3 } from 'three'
import { camo, denim, nylon, metal } from './models-surface.mjs'
import { tint } from './models-geometry.mjs'

const sides = [-1, 1]
const canvas = [0x658383, 0xba643c, 0x646e8a, 0x907153]
const lining = 0x65594b,
  weave = 0x48433a,
  alloy = 0xb6b8af

export function shellTone(kind, variant) {
  if (kind === 'passenger') return [0xcd8b49, 0x7d99a2, 0xa2ad87, 0xc39789][variant]
  return kind === 'walker'
    ? canvas[variant]
    : kind === 'runner'
      ? 0x876b56
      : kind === 'sleeper'
        ? 0x768454
        : null
}

// Open outer garment over the original shirt. The pleats are continuous
// around the ribs. Both turned front edges have an independent facing,
// sewn down at the waist, then separating to form a folded lapel.
export function overshirt(g, kind, v) {
  const tone = shellTone(kind, v)
  if (g.distant || !tone) return
  const thin = kind === 'runner' || v === 2
  const long = kind === 'walker' && (v === 1 || v === 3)
  const rows = [
    [long ? 0.834 : 0.935, 0.202, 0.151, 0.22],
    [0.958, 0.198, 0.148, 0.094],
    [1.01, 0.188, 0.14, 0.085],
    [1.047, 0.195, 0.145, 0.076],
    [1.102, 0.196, 0.143, 0.062],
    [1.182, 0.21, 0.156, 0.064],
    [1.265, 0.221, 0.173, 0.143],
    [1.32, 0.224, 0.17, 0.271],
    [1.378, 0.223, 0.142, 0.494],
    [1.418, 0.207, 0.131, 0.684],
    [1.447, 0.151, 0.117, 0.674],
    [1.457, 0.113, 0.1, 0.661],
  ]
  g.tile = thin ? nylon : denim
  const n = 14
  const edge = [[], []]
  let prev
  for (const [j, [height, width, r, slit]] of rows.entries()) {
    const points = []
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        half = i <= n / 2
      const a = slit + u * (2 * Math.PI - 2 * slit)
      const wave = Math.cos(a * 5 + height * 4) + 0.48 * Math.sin(a * 9 + height * 23)
      const sin = Math.sin(a),
        cos = Math.cos(a)
      const scale = 1 + wave * 0.031
      const centre = j === 0 ? 0.025 * wave + 0.013 * Math.sin(13 * a) : 0.004 * Math.sin(5.1 * a + j)
      const rise = thin ? 0.052 * Math.max(0, 1 - j * 0.28) : 0
      const p = [width * scale * sin, height + centre + rise, -r * scale * cos - 0.006]
      p.uv = [0.08 + 0.84 * u, 0.008 + 0.976 * (1 - j / (rows.length - 1))]
      p.shade = 1.48 + 0.296 * wave
      p.normal = new Vector3(sin, j > 8 ? 0.57 : 0.04, -cos).normalize()
      points.push(p)
      if (i === 0 || i === n) edge[half ? 0 : 1].push(p)
    }
    if (prev) for (let i = 1; i <= n; i++) g.face(tone, prev[i - 1], points[i - 1], points[i], prev[i])
    prev = points
  }
  g.tile = nylon
  for (const [index, points] of edge.entries()) {
    const s = index ? -1 : 1
    let previous
    for (const [i, p] of points.entries()) {
      const flap = i > 7
      const w = flap ? 0.053 : 0.018
      const a = [p[0], p[1], p[2] - 0.008]
      const b = [p[0] + s * w, p[1] - (flap ? 0.029 : 0), p[2] - (flap ? 0.007 : 0.003)]
      if (previous) {
        const quad = [previous[0], previous[1], b, a]
        g.face(flap ? lining : weave, ...(s === 1 ? quad.reverse() : quad))
      }
      previous = [a, b]
    }
    for (let i = 1; i < points.length; i += 2) {
      const p = points[i]
      g.tube(
        0xb9a382,
        [p[0] + s * 0.005, p[1], p[2] - 0.009],
        [p[0] + s * 0.005, p[1] + 0.017, p[2] - 0.009],
        0.0018,
        4,
      )
    }
    const x = s * 0.112
    g.tile = denim
    g.rail(tint(tone, 1.1), x, 1.238, -0.148, 0.098, 0.107, 0.04, 0.011)
    g.rail(tint(tone, 1.45), x, 1.281, -0.156, 0.098, 0.032, 0.043, 0.004)
    g.tile = metal
    g.tube(alloy, [x, 1.276, -0.173], [x, 1.276, -0.183], 0.0064, 6)
  }
  g.tile = nylon
  // Back collar folds down behind the neck. Leave the throat open.
  for (const s of sides) {
    const seam = [
      [s * 0.09, 1.395, -0.114],
      [s * 0.124, 1.435, -0.073],
      [s * 0.105, 1.459, -0.017],
      [s * 0.081, 1.467, 0.061],
      [0, 1.465, 0.088],
    ]
    for (let i = 1; i < seam.length; i++) g.tube(tint(tone, 1.27), seam[i - 1], seam[i], 0.016, 6, 0.014)
  }
}

// Ballistic collar, trapezius folds, PTT cable, shrouded buckles, folded
// retention straps and reinforced webbing. Rigid items follow the ribs.
export function plateCarrier(g, shirt, accent) {
  if (g.distant) return
  g.tile = nylon
  g.loft(
    0x655f4d,
    [
      [0, 1.373, 0.012, 0.352, 0.273, 0.024],
      [0, 1.422, 0.009, 0.303, 0.228, 0.039],
      [0, 1.475, -0.009, 0.257, 0.231, 0.019],
      [0, 1.486, -0.015, 0.247, 0.21, 0.035],
      [0, 1.512, -0.017, 0.204, 0.186, 0.018],
    ],
    16,
  )
  for (const s of sides) {
    const x = s * 0.144
    // Release buckle on the shoulder strap.
    g.rail(weave, x, 1.389, -0.142, 0.052, 0.079, 0.03, 0.008)
    g.rail(lining, x, 1.391, -0.153, 0.056, 0.055, 0.022, 0.005)
    for (const d of [-0.013, 0.013]) g.box(0x282925, x, 1.391 + d, -0.165, 0.038, 0.007, 0.004)
    for (let i = 0; i < 4; i++) {
      g.rail(0x736751, s * 0.187, 1.129 + 0.045 * i, -0.102, 0.053, 0.022, 0.104, 0.004)
    }
    g.tile = camo
    g.loft(
      shirt,
      [
        [s * 0.13, 1.374, 0.032, 0.089, 0.238],
        [s * 0.137, 1.428, 0.015, 0.091, 0.249],
        [s * 0.142, 1.453, 0.016, 0.081, 0.211],
      ],
      9,
    )
    g.tile = nylon
  }
  g.rail(weave, -0.109, 1.33, -0.177, 0.062, 0.109, 0.051, 0.009)
  for (let i = 0; i < 5; i++) g.box(0x282a27, -0.109, 1.31 + i * 0.009, -0.205, 0.044, 0.004, 0.006)
  g.rail(accent, -0.109, 1.364, -0.207, 0.034, 0.01, 0.004)
  const path = [
    [-0.117, 1.363, -0.199],
    [-0.148, 1.352, -0.197],
    [-0.169, 1.357, -0.163],
    [-0.181, 1.391, -0.114],
    [-0.174, 1.436, -0.079],
    [-0.169, 1.467, 0.003],
    [-0.167, 1.451, 0.102],
  ]
  for (let i = 1; i < path.length; i++) g.tube(0x292a26, path[i - 1], path[i], 0.0061, 6)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.092
    g.rail(0x706954, x, 1.118, -0.237, 0.044, 0.027, 0.014, 0.003)
    g.rail(0x292824, x, 1.122, -0.246, 0.029, 0.008, 0.003)
    g.tube(alloy, [x, 1.137, -0.239], [x, 1.139, -0.247], 0.0056, 6)
  }
  g.tile = nylon
}

// Wrap the eye protection into the helmet rather than floating a pair of
// filters in front of it. Head and throat follow different bones.
export function headRig(g, accent) {
  if (g.distant) return
  for (const s of sides) {
    g.tile = nylon
    g.tube(weave, [s * 0.078, 1.64, -0.149], [s * 0.105, 1.663, -0.075], 0.0145, 7)
    g.rail(weave, s * 0.101, 1.708, -0.071, 0.029, 0.039, 0.102, 0.008)
    g.tile = metal
    for (let i = 0; i < 3; i++) {
      const z = -0.101 + i * 0.026
      g.tube(alloy, [s * 0.11, 1.707, z], [s * 0.12, 1.707, z], 0.005, 6)
    }
    g.tube(0x382f2a, [s * 0.021, 1.788, -0.088], [s * 0.098, 1.716, -0.061], 0.0042, 6)
    g.tile = nylon
    g.rail(accent, s * 0.105, 1.74, -0.06, 0.009, 0.016, 0.043, 0.002)
  }
  g.rail(weave, 0, 1.668, -0.171, 0.177, 0.019, 0.027, 0.006)
  g.tile = metal
  g.tube(0x494848, [0, 1.722, -0.178], [0, 1.722, -0.198], 0.021, 12)
  g.tube(0x283a4b, [0, 1.722, -0.195], [0, 1.722, -0.199], 0.014, 12)
}

// A split foam vest and an inflation pull tab distinguish passengers from
// the infected before their skin or facial expression can be resolved.
export function lifeVest(g) {
  g.tile = nylon
  const amber = 0xffae33,
    edge = 0xc66c28
  for (const s of sides) {
    const x = s * 0.104
    g.loft(
      amber,
      [
        [x, 1.094, -0.154, 0.128, 0.088],
        [x, 1.131, -0.167, 0.165, 0.108],
        [x, 1.314, -0.164, 0.163, 0.116],
        [s * 0.123, 1.423, -0.098, 0.124, 0.198],
        [s * 0.111, 1.489, -0.027, 0.102, 0.164],
      ],
      8,
    )
    g.tube(edge, [x, 1.111, 0.169], [x, 1.469, 0.021], 0.064, 8, 0.048)
    if (!g.distant) {
      g.box(0xe4ddca, x, 1.237, -0.226, 0.099, 0.063, 0.01)
      g.box(0x413b32, x, 1.239, -0.232, 0.057, 0.009, 0.006)
      g.box(0xffcc66, x, 1.343, 0.12, 0.099, 0.061, 0.045)
      g.tube(0x343936, [x, 1.168, 0.171], [s * 0.159, 1.124, 0.162], 0.013, 5)
    }
  }
  g.tube(0xe68c36, [-0.115, 1.444, 0.046], [0.115, 1.444, 0.046], 0.056, 8)
  if (g.distant) return
  g.box(weave, 0, 1.148, -0.224, 0.292, 0.039, 0.013)
  g.box(0x252d2c, 0, 1.148, -0.236, 0.052, 0.044, 0.018)
  g.tube(0xce3e27, [-0.128, 1.109, -0.195], [-0.099, 1.052, -0.188], 0.01, 6)
  g.box(0xd44026, -0.094, 1.047, -0.187, 0.046, 0.026, 0.014)
}
