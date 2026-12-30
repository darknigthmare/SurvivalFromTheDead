import { tint } from './models-geometry.mjs'
import { Surface, faceA, faceB, faceC, camo, shirt, denim, metal, skin, nylon } from './models-surface.mjs'

const ink = 0x323336,
  rubber = 0x423e38,
  harness = 0x645f52,
  steel = 0x8c9295
const warm = 0xdedbc8
const sides = [-1, 1]
const sq = (x) => x * x

// Front elevation is calibrated to each face in the photographic atlas.
// The projected eyes, lips and brow follow the moving skull, not the camera.
function head(g, index, v, heavy) {
  g.tile = index
  const centre = [0.512, 0.519, 0.515][index]
  const eye = [0.289, 0.319, 0.27][index],
    lips = [0.742, 0.73, 0.697][index]
  const rows = [
    // height, radii, z centre, texture ordinate, bridge relief
    [1.507, 0.028, 0.034, -0.112, 0.968, 0],
    [1.517, 0.046, 0.054, -0.099, 0.915, 0],
    [1.534, 0.06, 0.067, -0.084, lips + 0.107, 0],
    [1.555, 0.067, 0.077, -0.071, lips, -0.004],
    [1.568, 0.07, 0.084, -0.068, lips - 0.081, 0.001],
    [1.582, 0.073, 0.087, -0.064, lips - 0.138, 0.007],
    [1.594, 0.075, 0.09, -0.061, 0.509, 0.024],
    [1.605, 0.077, 0.089, -0.06, 0.448, 0.021],
    [1.624, 0.078, 0.09, -0.059, eye + 0.075, 0.011],
    [1.639, 0.078, 0.092, -0.058, eye, 0.008],
    [1.65, 0.079, 0.094, -0.057, eye - 0.051, 0.008],
    [1.658, 0.08, 0.096, -0.056, eye - 0.083, 0.004],
    [1.678, 0.082, 0.097, -0.054, 0.098, 0.001],
    [1.696, 0.083, 0.096, -0.051, 0.045, 0],
    [1.716, 0.079, 0.091, -0.05, 0.015, 0],
    [1.734, 0.071, 0.082, -0.05, 0.01, 0],
    [1.75, 0.054, 0.062, -0.05, 0.01, 0],
    [1.764, 0.024, 0.029, -0.05, 0.01, 0],
  ]
  g.sweep(tint(0xfff8ea, 1.28), rows, 32, ([y, w, d, z, t, nose], u) => {
    const a = 2 * Math.PI * (u - 0.5),
      front = Math.max(0, Math.cos(a))
    const x = Math.sin(a) * w
    const sockets = 0.012 * Math.exp(-sq((Math.abs(x) - 0.032) / 0.019) - sq((y - 1.639) / 0.013))
    const cheeks = 0.007 * Math.exp(-sq((Math.abs(x) - 0.045) / 0.019) - sq((y - 1.614) / 0.016))
    const relief = nose * Math.exp(-sq(x / 0.014)) - sockets + cheeks
    const p = [x, y, z - Math.cos(a) * d - front * relief]
    p.uv = [centre - 0.43 * Math.sin(Math.max(-1.5, Math.min(1.5, a))), t]
    p.shade = 0.58 + 0.42 * front
    return p
  })
  g.tile = skin
  if (!g.distant)
    for (const s of sides) {
      g.oval(warm, 0.078 * s, 1.627, -0.047, 0.031, 0.062, 0.032, 8)
      g.oval(0x98675e, 0.087 * s, 1.629, -0.048, 0.017, 0.041, 0.018, 6)
    }
  g.tile = faceB
  const hair = [0xbba18e, 0xe8c39e, 0xffeee0, 0xe0cdbb][v]
  // A receding hairline sweeps down behind the ears to the nape.
  const length = index === faceB ? 0.078 : 0.018
  g.sweep(hair, [0, 0.09, 0.3, 0.55, 0.73, 0.88, 1], 24, (t, u) => {
    const a = 2 * Math.PI * (u - 0.5),
      front = Math.cos(a),
      wave = Math.sin(a * 7.0 + v)
    const edge = 1.665 + 0.05 * front + 0.006 * wave - (length * (1 - front)) / 2
    const y = edge + (1.77 - edge) * t
    const r = Math.sqrt(1 - Math.min(0.985, sq(Math.max(0, y - 1.687) / 0.084))) + 0.021 * wave
    const p = [0.087 * Math.sin(a) * r, y, -0.052 - 0.103 * front * r]
    p.uv = [0.04 + 0.03 * Math.sin(a * 7) + t * 0.016, 0.03 + 0.36 * (1 - t)]
    return p
  })
  if (heavy) hardHat(g, 0x96968f)
}

function hardHat(g, fabric) {
  g.tile = camo
  g.loft(
    fabric,
    [
      [0, 1.67, -0.05, 0.219, 0.258],
      [0, 1.699, -0.05, 0.221, 0.257],
      [0, 1.74, -0.049, 0.212, 0.249],
      [0, 1.775, -0.043, 0.184, 0.211],
      [0, 1.802, -0.04, 0.132, 0.16],
      [0, 1.811, -0.04, 0.067, 0.087],
    ],
    18,
  )
  g.tile = nylon
  g.loft(
    ink,
    [
      [0, 1.666, -0.056, 0.226, 0.261],
      [0, 1.679, -0.056, 0.226, 0.264],
    ],
    18,
  )
  for (const s of sides) {
    g.tube(harness, [0.104 * s, 1.682, -0.03], [0.067 * s, 1.546, -0.122], 0.011)
    g.oval(rubber, 0.104 * s, 1.641, -0.038, 0.052, 0.11, 0.08, 8)
    g.oval(steel, 0.124 * s, 1.642, -0.033, 0.018, 0.069, 0.059, 8)
  }
  g.tile = metal
  g.rail(steel, 0, 1.721, -0.172, 0.057, 0.058, 0.021)
  g.rail(ink, 0, 1.721, -0.184, 0.038, 0.045, 0.009)
}

function operator(g, jacket) {
  g.tile = nylon
  g.loft(
    harness,
    [
      [0, 1.491, -0.047, 0.148, 0.156],
      [0, 1.539, -0.068, 0.154, 0.174],
      [0, 1.61, -0.065, 0.169, 0.204],
      [0, 1.663, -0.048, 0.186, 0.223],
      [0, 1.733, -0.05, 0.164, 0.208],
    ],
    14,
  )
  hardHat(g, jacket)
  g.tile = metal
  for (const s of sides) {
    g.oval(ink, s * 0.044, 1.632, -0.141, 0.112, 0.077, 0.084, 12)
    g.oval(0x46525b, s * 0.044, 1.633, -0.151, 0.095, 0.058, 0.077, 12)
    g.tube(steel, [0.012 * s, 1.653, -0.181], [0.077 * s, 1.651, -0.176], 0.0024)
    g.tube(rubber, [s * 0.042, 1.566, -0.141], [s * 0.084, 1.548, -0.182], 0.033, 12)
    g.tube(steel, [s * 0.084, 1.548, -0.182], [s * 0.09, 1.545, -0.189], 0.029, 12)
    g.tube(ink, [s * 0.09, 1.545, -0.189], [s * 0.093, 1.543, -0.192], 0.025, 12)
  }
  g.oval(0x827d6c, 0, 1.561, -0.15, 0.152, 0.127, 0.133, 10)
  g.tube(ink, [0, 1.557, -0.19], [0, 1.557, -0.223], 0.034, 12)
  g.tube(steel, [0, 1.557, -0.223], [0, 1.557, -0.226], 0.029, 12)
  g.tube(ink, [0, 1.557, -0.226], [0, 1.557, -0.23], 0.021, 12)
}

function gear(g, fabric, stripe, human) {
  g.tile = nylon
  g.loft(
    harness,
    [
      [0, 1.046, 0, 0.367, 0.284],
      [0, 1.195, 0, 0.41, 0.337],
      [0, 1.329, 0, 0.436, 0.347],
      [0, 1.414, 0, 0.342, 0.274],
    ],
    14,
  )
  g.rail(fabric, 0, 1.259, -0.134, 0.292, 0.307, 0.093, 0.041)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.092
    g.rail(harness, x, 1.137, -0.169, 0.087, 0.152, 0.089)
    g.rail(fabric, x, 1.135, -0.185, 0.085, 0.114, 0.089)
    g.rail(harness, x, 1.171, -0.221, 0.082, 0.052, 0.034)
    g.rail(rubber, x, 1.124, -0.231, 0.019, 0.073, 0.008)
    g.box(harness, 0, 1.25 + i * 0.038, -0.18, 0.285, 0.017, 0.009)
  }
  g.box(stripe, 0, 1.341, -0.182, 0.097, 0.022, 0.008)
  if (human) {
    g.tile = camo
    g.rail(fabric, 0, 1.266, 0.201, 0.33, 0.406, 0.203, 0.065)
    g.rail(fabric, 0, 1.185, 0.267, 0.292, 0.213, 0.16, 0.038)
    g.tile = nylon
    g.rail(harness, 0, 1.315, 0.286, 0.28, 0.106, 0.114)
    for (let j = 0; j < 4; j++) g.box(harness, 0, 1.103 + j * 0.04, 0.347, 0.268, 0.019, 0.014)
    for (const s of sides) {
      g.rail(harness, s * 0.094, 1.249, 0.339, 0.028, 0.295, 0.039)
      g.rail(steel, s * 0.094, 1.248, 0.352, 0.036, 0.05, 0.024)
      g.rail(fabric, s * 0.165, 1.197, 0.205, 0.078, 0.222, 0.102)
    }
    g.box(stripe, 0, 1.325, 0.349, 0.116, 0.019, 0.006)
    g.tube(ink, [-0.153, 1.295, 0.225], [-0.2, 1.76, 0.267], 0.005, 6)
    g.tile = metal
    g.rail(ink, 0.132, 1.365, -0.327, 0.071, 0.094, 0.595)
    g.rail(steel, 0.132, 1.37, -0.59, 0.076, 0.079, 0.247)
    if (!g.distant)
      for (let i = 0; i < 9; i++) g.rail(ink, 0.132, 1.375, -0.491 - i * 0.024, 0.077, 0.022, 0.012)
    g.rail(harness, 0.132, 1.444, -0.293, 0.061, 0.071, 0.138)
    g.tube(ink, [0.132, 1.36, -0.65], [0.132, 1.36, -0.85], 0.021)
    g.tube(steel, [0.132, 1.36, -0.78], [0.132, 1.36, -0.87], 0.026)
    g.rail(ink, 0.132, 1.253, -0.369, 0.047, 0.171, 0.087)
  }
  g.tile = nylon
  for (const s of sides) g.rail(harness, s * 0.119, 1.407, 0.021, 0.063, 0.099, 0.321)
}

function legs(g, hips, s, pants, uniform) {
  const x = s * 0.091
  const thigh = g.joint('leg' + s, hips, x, 0.869, 0)
  g.tile = uniform ? camo : denim
  g.loft(pants, [
    [x, 0.429, -0.036, 0.123, 0.132, 0.032],
    [x, 0.462, -0.039, 0.137, 0.148, 0.032],
    [x, 0.503, -0.031, 0.137, 0.161, 0.033],
    [x, 0.525, -0.023, 0.152, 0.169, 0.047],
    [x, 0.54, -0.021, 0.132, 0.167, 0.037],
    [x, 0.569, -0.021, 0.156, 0.17, 0.036],
    [x, 0.612, -0.02, 0.159, 0.189, 0.022],
    [x, 0.719, -0.01, 0.177, 0.212, 0.022],
    [x, 0.793, 0.004, 0.191, 0.234, 0.026],
    [x, 0.873, 0.005, 0.187, 0.241, 0.021],
    [x, 0.915, 0.005, 0.156, 0.211, 0.017],
  ])
  if (uniform) {
    g.tile = nylon
    g.oval(harness, x, 0.473, -0.102, 0.122, 0.149, 0.063)
    g.oval(rubber, x, 0.473, -0.122, 0.095, 0.12, 0.038)
    g.rail(harness, s * 0.172, 0.705, 0, 0.059, 0.151, 0.133)
    g.rail(ink, s * 0.191, 0.751, 0, 0.029, 0.035, 0.144)
  }
  g.joint('knee' + s, thigh, x, 0.465, -0.041)
  g.tile = uniform ? camo : denim
  g.loft(pants, [
    [x, 0.126, 0.015, 0.128, 0.139, 0.043],
    [x, 0.151, 0.022, 0.148, 0.147, 0.05],
    [x, 0.177, 0.014, 0.134, 0.135, 0.026],
    [x, 0.208, 0.016, 0.144, 0.139, 0.052],
    [x, 0.24, 0.014, 0.131, 0.135, 0.046],
    [x, 0.319, 0.013, 0.141, 0.161, 0.029],
    [x, 0.379, 0.004, 0.132, 0.155, 0.029],
    [x, 0.418, -0.018, 0.142, 0.144, 0.032],
    [x, 0.439, -0.03, 0.128, 0.14, 0.036],
    [x, 0.477, -0.036, 0.123, 0.13, 0.025],
  ])
  g.tile = nylon
  g.loft(
    rubber,
    [
      [x, 0.021, -0.063, 0.127, 0.283],
      [x, 0.071, -0.065, 0.129, 0.284],
      [x, 0.093, -0.061, 0.119, 0.265],
      [x, 0.113, -0.019, 0.115, 0.177],
      [x, 0.143, 0.005, 0.11, 0.144],
      [x, 0.187, 0.008, 0.113, 0.144],
    ],
    12,
  )
  g.loft(
    ink,
    [
      [x, 0.003, -0.062, 0.129, 0.289],
      [x, 0.036, -0.062, 0.133, 0.295],
    ],
    12,
  )
  if (!g.distant)
    for (let i = 0; i < 3; i++)
      g.tube(
        harness,
        [x - 0.033, 0.112 + i * 0.012, -0.094 + i * 0.011],
        [x + 0.033, 0.112 + i * 0.012, -0.094 + i * 0.011],
        0.004,
        4,
      )
}

function arms(g, chest, s, human, uniform, clothes, stripe) {
  const x = s * 0.2
  const shoulder = [x, 1.379, 0]
  const elbow = human ? (s < 0 ? [-0.132, 1.157, -0.285] : [0.276, 1.115, -0.116]) : [s * 0.257, 1.065, 0.026]
  const wrist = human ? (s < 0 ? [0.102, 1.312, -0.521] : [0.129, 1.257, -0.254]) : [s * 0.255, 0.798, -0.102]
  const upper = g.joint('arm' + s, chest, ...shoulder)
  g.tile = uniform ? camo : shirt
  g.oval(clothes, ...shoulder, 0.148, 0.143, 0.157, 10)
  g.sleeve(clothes, shoulder, elbow, [
    [0, 0.079],
    [0.17, 0.085, 0.024],
    [0.27, 0.079, 0.036],
    [0.34, 0.072, 0.054],
    [0.39, 0.077, 0.04],
    [0.46, 0.073, 0.063],
    [0.54, 0.069, 0.022],
    [0.58, 0.068, 0.018],
  ])
  if (uniform) {
    g.sleeve(clothes, shoulder, elbow, [
      [0.5, 0.071],
      [0.63, 0.068, 0.04],
      [0.75, 0.069, 0.045],
      [0.89, 0.064, 0.03],
      [1, 0.062],
    ])
    g.tile = nylon
    g.sleeve(
      stripe,
      shoulder,
      elbow,
      [
        [0.3, 0.082],
        [0.37, 0.08],
      ],
      10,
    )
  } else {
    g.tile = skin
    g.sleeve(warm, shoulder, elbow, [
      [0.46, 0.059],
      [0.63, 0.056],
      [0.79, 0.047],
      [1, 0.043],
    ])
  }
  g.joint('elbow' + s, upper, ...elbow)
  if (uniform) g.tile = camo
  g.oval(
    uniform ? clothes : warm,
    ...elbow,
    uniform ? 0.128 : 0.093,
    uniform ? 0.134 : 0.093,
    uniform ? 0.139 : 0.101,
    8,
  )
  g.sleeve(
    uniform ? clothes : warm,
    elbow,
    wrist,
    uniform
      ? [
          [0, 0.059],
          [0.12, 0.064, 0.059],
          [0.23, 0.064, 0.044],
          [0.34, 0.058, 0.051],
          [0.57, 0.056, 0.031],
          [0.82, 0.05, 0.041],
          [1, 0.045],
        ]
      : [
          [0, 0.043],
          [0.13, 0.052],
          [0.25, 0.056],
          [0.39, 0.052],
          [0.61, 0.043],
          [0.81, 0.035],
          [1, 0.032],
        ],
  )
  if (human) {
    g.tile = nylon
    g.oval(rubber, ...wrist, 0.112, 0.094, 0.116, 10)
    if (!g.distant)
      for (let j = 0; j < 4; j++)
        g.oval(ink, wrist[0] + s * 0.03, wrist[1] + j * 0.018 - 0.022, wrist[2] - 0.019, 0.065, 0.022, 0.058)
  } else {
    g.tile = skin
    const claw = s === 1 ? 0xc2a796 : 0xbba18b
    g.oval(claw, s * 0.249, 0.758, -0.12, 0.059, 0.124, 0.091)
    if (g.distant) return
    for (let i = 0; i < 4; i++) {
      const d = i * 0.019,
        y = 0.644 + Math.abs(i - 1) * 0.011
      const joint = [s * (0.237 + i * 0.005), y + 0.029, -0.166 + d]
      g.tube(claw, [s * 0.247, 0.725, -0.151 + d], joint, 0.011, 6, 0.009)
      g.tube(claw, joint, [s * (0.225 + i * 0.005), y, -0.18 + d], 0.009, 6, 0.007)
    }
    g.tube(claw, [s * 0.238, 0.771, -0.145], [s * 0.203, 0.711, -0.186], 0.018, 6, 0.011)
  }
}

export function rig(kind, v, distant = false) {
  const g = new Surface()
  g.distant = distant
  const human = kind === 'player' || kind === 'rival',
    fast = kind === 'runner',
    heavy = kind === 'brute'
  const uniform = human || heavy
  const stripe = kind === 'player' ? 0x87bbb2 : 0xcc693b
  const clothes = uniform
    ? [0xcfbfa1, 0x9fa689, 0x7d7a70, 0xb7a58f][v]
    : fast
      ? 0xbd593f
      : [0x829fa2, 0xdfd5bd, 0x998365, 0xa09887][v]
  const pants = uniform ? 0x938f82 : [0xabc4cd, 0xbcb8b2, 0xc0ad9c, 0x919598][v]
  const root = g.joint('root', null, 0, 0, 0)
  const hips = g.joint('hips', root, 0, 0.87, 0)
  g.tile = uniform ? camo : denim
  g.loft(pants, [
    [0, 0.796, 0.015, 0.297, 0.206],
    [0, 0.864, 0.012, 0.357, 0.256],
    [0, 0.946, 0.01, 0.337, 0.216],
  ])
  g.tile = nylon
  g.loft(rubber, [
    [0, 0.911, 0.01, 0.354, 0.232],
    [0, 0.963, 0.01, 0.341, 0.23],
  ])
  g.rail(steel, 0, 0.931, -0.109, 0.064, 0.039, 0.017)
  for (const s of sides) legs(g, hips, s, pants, uniform)
  const chest = g.joint('chest', hips, 0, 1.009, 0)
  g.tile = uniform ? camo : shirt
  g.loft(
    clothes,
    [
      [0, 0.898, 0.002, 0.366, 0.241, 0.056],
      [0, 0.944, 0.002, 0.346, 0.239, 0.034],
      [0, 0.973, 0.002, 0.369, 0.247, 0.043],
      [0, 0.993, 0.005, 0.34, 0.237, 0.033],
      [0, 1.028, 0.002, 0.357, 0.252, 0.038],
      [0, 1.069, 0.002, 0.339, 0.227, 0.026],
      [0, 1.127, 0.006, 0.353, 0.236, 0.028],
      [0, 1.184, 0.005, 0.37, 0.242, 0.018],
      [0, 1.269, -0.004, 0.405, 0.261, 0.017],
      [0, 1.32, -0.011, 0.419, 0.27, 0.012],
      [0, 1.356, -0.008, 0.427, 0.251, 0.015],
      [0, 1.391, 0.001, 0.439, 0.226, 0.014],
      [0, 1.423, 0.002, 0.388, 0.206, 0.014],
      [0, 1.451, -0.005, 0.261, 0.183, 0.017],
      [0, 1.473, -0.014, 0.159, 0.156, 0.014],
    ],
    20,
  )
  if (!uniform) {
    g.tile = nylon
    g.loft(
      tint(clothes, 1.3),
      [
        [0, 1.451, -0.01, 0.229, 0.198],
        [0, 1.465, -0.012, 0.195, 0.184],
        [0, 1.472, -0.015, 0.181, 0.177],
      ],
      16,
    )
  }
  g.tile = human ? nylon : skin
  g.loft(human ? harness : warm, [
    [0, 1.436, -0.01, 0.202, 0.167],
    [0, 1.47, -0.021, 0.15, 0.15],
    [0, 1.517, -0.049, 0.119, 0.122],
    [0, 1.571, -0.066, 0.112, 0.116],
  ])
  if (uniform) gear(g, clothes, stripe, human)
  g.joint('head', chest, 0, 1.538, -0.051)
  if (human) operator(g, clothes)
  else head(g, heavy ? faceC : fast ? faceB : [faceA, faceC, faceB, faceA][v], v, heavy)
  for (const s of sides) arms(g, chest, s, human, uniform, clothes, stripe)
  return g.build()
}
