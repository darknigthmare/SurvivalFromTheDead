import { lifeVest, overshirt, shellTone, plateCarrier, headRig } from './models-clothing.mjs'
import { features, expressionWeights } from './models-face.mjs'
import { hair, ear, weathering, outseam, hem } from './models-tailoring.mjs'
import { identities, outfit, headgear, shoulderKit, forearmKit } from './models-fieldkit.mjs'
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
function head(g, index, v, heavy, kind) {
  g.tile = index
  const centre = [0.512, 0.519, 0.515][index]
  const eye = [0.289, 0.319, 0.27][index],
    lips = [0.742, 0.73, 0.697][index]
  const rows = [
    // height, radii, z centre, texture ordinate, bridge relief
    [1.507, 0.028, 0.034, -0.112, 0.968, 0],
    [1.517, 0.046, 0.054, -0.099, 0.915, 0],
    [1.534, 0.06, 0.067, -0.084, lips + 0.107, 0],
    [1.548, 0.065, 0.076, -0.073, lips + 0.044, -0.001],
    [1.555, 0.067, 0.077, -0.071, lips, -0.006],
    [1.561, 0.069, 0.082, -0.069, lips - 0.051, 0.002],
    [1.568, 0.07, 0.084, -0.068, lips - 0.081, 0.001],
    [1.582, 0.073, 0.087, -0.064, lips - 0.138, 0.007],
    [1.588, 0.074, 0.089, -0.062, 0.544, 0.015],
    [1.594, 0.075, 0.09, -0.061, 0.509, 0.024],
    [1.605, 0.077, 0.089, -0.06, 0.448, 0.021],
    [1.624, 0.078, 0.09, -0.059, eye + 0.075, 0.011],
    [1.632, 0.078, 0.091, -0.058, eye + 0.034, 0.009],
    [1.639, 0.078, 0.092, -0.058, eye, 0.008],
    [1.645, 0.078, 0.093, -0.057, eye - 0.03, 0.008],
    [1.65, 0.079, 0.094, -0.057, eye - 0.051, 0.008],
    [1.658, 0.08, 0.096, -0.056, eye - 0.083, 0.004],
    [1.678, 0.082, 0.097, -0.054, 0.098, 0.001],
    [1.696, 0.083, 0.096, -0.051, 0.045, 0],
    [1.716, 0.079, 0.091, -0.05, 0.015, 0],
    [1.734, 0.071, 0.082, -0.05, 0.01, 0],
    [1.75, 0.054, 0.062, -0.05, 0.01, 0],
    [1.764, 0.024, 0.029, -0.05, 0.01, 0],
  ]
  const faceTint = kind === 'nocturnal' ? 0xb9d3dc : kind === 'screamer' ? 0xffcbb0 : 0xfff8ea
  g.sweep(tint(faceTint, 1.28), rows, 48, ([y, w, d, z, t, nose], u) => {
    const a = 2 * Math.PI * (u - 0.5) - 0.251 * Math.sin(2 * Math.PI * (u - 0.5)),
      front = Math.max(0, Math.cos(a))
    const x = Math.sin(a) * w
    const sockets = 0.012 * Math.exp(-sq((Math.abs(x) - 0.032) / 0.019) - sq((y - 1.639) / 0.013))
    const cheeks = 0.007 * Math.exp(-sq((Math.abs(x) - 0.045) / 0.019) - sq((y - 1.614) / 0.016))
    const brow = 0.0045 * Math.exp(-sq((Math.abs(x) - 0.038) / 0.023) - sq((y - 1.654) / 0.01))
    const cheekHollow = 0.006 * Math.exp(-sq((Math.abs(x) - 0.05) / 0.018) - sq((y - 1.566) / 0.021))
    // Retain a little curvature on the eyeball within the recessed socket.
    const eyeball = 0.004 * Math.exp(-sq((Math.abs(x) - 0.033) / 0.011) - sq((y - 1.639) / 0.006))
    const ala = 0.006 * Math.exp(-sq((Math.abs(x) - 0.014) / 0.008) - sq((y - 1.589) / 0.008))
    const temple = 0.003 * Math.exp(-sq((Math.abs(x) - 0.065) / 0.013) - sq((y - 1.649) / 0.021))
    const muzzle = 0.003 * Math.exp(-sq(x / 0.032) - sq((y - 1.562) / 0.021))
    const relief =
      nose * Math.exp(-sq(x / 0.014)) -
      sockets +
      cheeks +
      brow -
      cheekHollow +
      eyeball +
      ala -
      temple +
      muzzle
    const p = [x, y, z - Math.cos(a) * d - front * relief]
    const sx = Math.sin(Math.max(-1.5, Math.min(1.5, a)))
    p.uv = [centre - 0.43 * sx + 0.069 * sx ** 7, t]
    p.shade = 0.58 + 0.42 * front
    if (front <= 0.52) {
      // A cylindrical UV island wraps from the cheekbone around the nape.
      // It keeps the flat portrait from stretching behind the ear.
      p.seam = p.slice()
      p.seam.tile = skin
      p.seam.uv = [0.1 + (0.77 * (Math.abs(a) - 1)) / 2.16, 0.058 + (0.84 * (1.765 - y)) / 0.258]
      p.seam.shade = (0.48 + front * 0.22) * (1 - 0.18 * Math.exp(-sq((y - 1.621) / 0.02)))
    }
    if (y < 1.581 && y > 1.514 && Math.abs(x) < 0.04) p.shade *= kind === 'screamer' ? 0.7 : 0.94
    return p
  })
  g.tile = skin
  // Back of skull and nape use a separate skin island to avoid dragging the
  // ears and face-map edge around the rear of the head.
  g.loft(
    0xb9a893,
    [
      [0, 1.52, -0.059, 0.102, 0.107],
      [0, 1.575, -0.034, 0.138, 0.114],
      [0, 1.622, -0.018, 0.142, 0.117],
      [0, 1.666, -0.016, 0.134, 0.103],
    ],
    12,
  )
  if (!g.distant)
    for (const s of sides) {
      ear(g, s)
      g.tile = skin
    }
  features(g, g.bone)
  // Recessed gum and individual crowns, carried by the lip weights.
  if (!g.distant && kind !== 'passenger') {
    g.tile = skin
    for (let i = -3; i <= 3; i++) {
      const x = i * 0.0068,
        z = -0.152 + x * x * 5.2
      g.tube(0x4e1816, [x, 1.546, z], [x, 1.562, z], 0.005, 4, 0.004)
      if (i !== (v % 2 ? -2 : 2))
        g.tube(
          0xefe3bf,
          [x, 1.561, z - 0.0028],
          [x, 1.554 + Math.abs(i) * 0.00072, z - 0.0038],
          0.0037,
          4,
          0.0032,
        )
    }
  }
  hair(g, index, v, heavy || kind === 'climber' || kind === 'nocturnal')
  if (heavy) hardHat(g, 0x96968f)
  headgear(g, kind)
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
  if (!g.distant) {
    for (let i = -2; i <= 2; i++)
      g.rail(steel, 0, 1.557 + i * 0.007, -0.231, 0.038 - 0.006 * Math.abs(i), 0.0025, 0.003)
    for (const s of sides) {
      g.tube(0x292f33, [s * 0.085, 1.632, -0.104], [s * 0.104, 1.639, -0.059], 0.008, 6)
      for (let j = 0; j < 3; j++)
        g.tube(
          steel,
          [0.091 * s, 1.535 + j * 0.008, -0.199],
          [0.104 * s, 1.535 + j * 0.008, -0.181],
          0.0025,
          4,
        )
    }
  }
}

function gear(g, fabric, stripe, human, chest, equipped) {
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
    g.joint('pack', chest, 0, 1.34, 0.154)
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
    const receiver = g.joint('receiver', chest, 0.132, 1.3, -0.252)
    if (!equipped) {
      g.rail(ink, 0.132, 1.365, -0.327, 0.071, 0.094, 0.595)
      g.rail(steel, 0.132, 1.37, -0.59, 0.076, 0.079, 0.247)
      if (!g.distant)
        for (let i = 0; i < 9; i++) g.rail(ink, 0.132, 1.375, -0.491 - i * 0.024, 0.077, 0.022, 0.012)
      g.rail(harness, 0.132, 1.444, -0.293, 0.061, 0.071, 0.138)
      g.tube(ink, [0.132, 1.36, -0.65], [0.132, 1.36, -0.85], 0.021)
      g.tube(steel, [0.132, 1.36, -0.78], [0.132, 1.36, -0.87], 0.026)
    }
    g.joint('magazine', receiver, 0.132, 1.326, -0.369)
    if (!equipped) {
      g.rail(ink, 0.132, 1.253, -0.369, 0.047, 0.171, 0.087)
      g.rail(steel, 0.132, 1.174, -0.369, 0.051, 0.016, 0.093)
    }
    g.bone = chest
  }
  g.tile = nylon
  for (const s of sides) g.rail(harness, s * 0.119, 1.397, 0.019, 0.063, 0.088, 0.277)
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
  if (!uniform) outseam(g, s, x)
  const knee = g.joint('knee' + s, thigh, x, 0.465, -0.041)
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
  g.joint('ankle' + s, knee, x, 0.117, 0.006)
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
  if (!g.distant) {
    // Creased leather around a scuffed toecap and a pair of brass eyelets.
    g.loft(
      0x514b44,
      [
        [x, 0.034, -0.149, 0.122, 0.121],
        [x, 0.063, -0.149, 0.118, 0.116],
        [x, 0.076, -0.153, 0.103, 0.08],
      ],
      10,
    )
    g.tile = metal
    for (const t of sides)
      g.tube(steel, [x + 0.032 * t, 0.124, -0.082], [x + 0.035 * t, 0.13, -0.088], 0.005, 6)
    g.tile = nylon
  }
  if (!g.distant)
    for (let i = 0; i < 4; i++)
      g.tube(
        harness,
        [x - 0.033, 0.112 + i * 0.012, -0.094 + i * 0.011],
        [x + 0.033, 0.112 + i * 0.012, -0.094 + i * 0.011],
        0.004,
        4,
      )
}

function arms(g, chest, s, human, uniform, clothes, stripe, kind, airborne) {
  const x = s * 0.2
  const shoulder = [x, 1.379, 0]
  const elbow =
    human && !airborne
      ? s < 0
        ? [-0.132, 1.157, -0.285]
        : [0.276, 1.115, -0.116]
      : [s * 0.257, 1.065, 0.026]
  const wrist =
    human && !airborne
      ? s < 0
        ? [0.102, 1.312, -0.521]
        : [0.129, 1.257, -0.254]
      : [s * 0.255, 0.798, -0.102]
  const upper = g.joint('arm' + s, chest, ...shoulder)
  g.tile = uniform ? camo : shirt
  g.loft(
    clothes,
    [
      [x, 1.319, 0, 0.136, 0.145],
      [x, 1.357, 0, 0.155, 0.167, 0.018],
      [s * 0.194, 1.393, 0, 0.154, 0.166, 0.021],
      [s * 0.179, 1.422, 0, 0.138, 0.149, 0.021],
      [s * 0.154, 1.442, 0, 0.078, 0.099, 0.009],
    ],
    12,
  )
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
  shoulderKit(g, kind, s, shoulder, elbow)
  const forearm = g.joint('elbow' + s, upper, ...elbow)
  g.tile = uniform ? camo : skin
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
  forearmKit(g, kind, s, elbow, wrist)
  g.joint('hand' + s, forearm, ...wrist)
  if (human) {
    g.tile = nylon
    g.oval(rubber, ...wrist, 0.112, 0.094, 0.116, 10)
    if (!g.distant) {
      for (let j = 0; j < 4; j++)
        g.oval(ink, wrist[0] + s * 0.03, wrist[1] + j * 0.018 - 0.022, wrist[2] - 0.019, 0.065, 0.022, 0.058)
      g.tube(
        rubber,
        [wrist[0] - s * 0.025, wrist[1] + 0.014, wrist[2]],
        [wrist[0] - s * 0.033, wrist[1] + 0.038, wrist[2] - 0.043],
        0.019,
        7,
        0.015,
      )
      g.tube(
        0x665d4e,
        [wrist[0] - s * 0.034, wrist[1] + 0.038, wrist[2] - 0.043],
        [wrist[0] - s * 0.016, wrist[1] + 0.04, wrist[2] - 0.062],
        0.015,
        7,
        0.012,
      )
    }
  } else {
    g.tile = skin
    const claw = kind === 'nocturnal' ? 0xcdd1d3 : s === 1 ? 0xc2a796 : 0xbba18b
    // The metacarpals fan from the wrist into four distinct knuckles.
    // Successive curved sections model the flexion of each finger.
    g.loft(
      claw,
      [
        [s * 0.241, 0.71, -0.133, 0.033, 0.074],
        [s * 0.247, 0.729, -0.126, 0.049, 0.093],
        [s * 0.248, 0.755, -0.121, 0.056, 0.091],
        [s * 0.249, 0.782, -0.105, 0.054, 0.072],
        [s * 0.258, 0.8, -0.102, 0.062, 0.063],
        [s * 0.258, 0.811, -0.097, 0.059, 0.063],
      ],
      9,
    )
    if (g.distant) return
    for (let i = 0; i < 4; i++) {
      const d = -0.158 + 0.021 * i
      const root = 0.724 - 0.002 * i
      const tip = 0.637 + Math.abs(i - 1) * 0.008
      const x = 0.208 + 0.006 * i
      const z = d - 0.016 + 0.007 * i
      g.loft(
        claw,
        [
          [s * x, tip, z, 0.011, 0.012],
          [s * (x + 0.004), tip + 0.008, z + 0.001, 0.015, 0.017],
          [s * (x + 0.014), tip + 0.02, z + 0.003, 0.019, 0.018],
          [s * (0.237 + i * 0.003), root - 0.037, d - 0.004, 0.019, 0.021],
          [s * 0.245, root - 0.014, d, 0.021, 0.022],
          [s * 0.248, root, d, 0.023, 0.023],
        ],
        6,
      )
      const nail = [s * (x + 0.008), tip + 0.003, z - 0.005]
      g.tube(0x95816e, nail, [s * (x + 0.013), tip + 0.013, z - 0.004], 0.0042, 4, 0.0051)
    }
    g.loft(
      claw,
      [
        [s * 0.2, 0.709, -0.175, 0.017, 0.016],
        [s * 0.202, 0.72, -0.175, 0.025, 0.023],
        [s * 0.21, 0.737, -0.163, 0.031, 0.026],
        [s * 0.232, 0.751, -0.152, 0.04, 0.034],
        [s * 0.242, 0.77, -0.136, 0.045, 0.045],
      ],
      7,
    )
  }
}

export function rig(kind, v, distant = false, equipped = false, airborne = false) {
  const g = new Surface()
  g.distant = distant
  g.figure = true
  const human = kind === 'player' || kind === 'rival',
    fast = kind === 'runner',
    heavy = kind === 'brute'
  const role = identities[kind]
  const armored = kind === 'armored'
  const uniform = human || heavy || armored
  const stripe = kind === 'player' ? 0x87bbb2 : 0xcc693b
  const clothes =
    role?.shirt ??
    (uniform
      ? [0xcfbfa1, 0x9fa689, 0x7d7a70, 0xb7a58f][v]
      : fast
        ? 0xbd593f
        : [0x829fa2, 0xdfd5bd, 0x998365, 0xa09887][v])
  const pants = role?.pants ?? (uniform ? 0x938f82 : [0xabc4cd, 0xbcb8b2, 0xc0ad9c, 0x919598][v])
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
  if (human || heavy) gear(g, clothes, stripe, human, chest, equipped)
  if (human) plateCarrier(g, clothes, stripe)
  overshirt(g, kind, v)
  if (kind === 'passenger') lifeVest(g)
  hem(g, clothes, kind, v)
  outfit(g, kind, chest)
  const skull = g.joint('head', chest, 0, 1.538, -0.051)
  g.joint('jaw', skull, 0, 1.601, -0.065)
  g.bone = skull
  if (human) {
    operator(g, clothes)
    headRig(g, stripe)
  } else
    head(
      g,
      role?.face ?? (heavy ? faceC : fast ? faceB : [faceA, faceC, faceB, faceA][v]),
      v,
      heavy || armored,
      kind,
    )
  for (const s of sides)
    arms(g, chest, s, human, uniform, shellTone(kind, v) ?? clothes, stripe, kind, airborne)
  const shape = g.build()
  if (kind !== 'passenger') weathering(shape, human, v)
  const dressed = skinBody(shape, human)
  // Vary the soft contour of the ribcage and abdomen, without scaling
  // the skeleton, weapons or collision envelope. Match both LODs.
  if (!uniform) {
    const contour = dressed.attributes.position
    const waist = [-0.087, 0.122, 0.056, -0.035][v]
    const shoulder = [0.066, -0.037, 0.048, -0.068][v]
    for (let i = 0; i < contour.count; i++) {
      const x = contour.getX(i),
        y = contour.getY(i),
        z = contour.getZ(i)
      if (y < 0.77 || y > 1.49 || Math.abs(x) > 0.31) continue
      const weight = Math.min(1, (0.31 - Math.abs(x)) / 0.109, (y - 0.77) / 0.09, (1.49 - y) / 0.085)
      const curve = Math.max(0, Math.min(1, (y - 1.11) / 0.231))
      const bulk = weight * (waist * (1 - curve) + shoulder * curve)
      contour.setXYZ(i, x * (1 + bulk * 0.69), y, z * (1 + bulk))
    }
    dressed.computeBoundingSphere()
  }
  return dressed
}

// Soft transitions are local to the anatomical joint; webbing, soles and hard
// equipment retain a rigid owner. The jaw pivots below the ear, with a gradual
// lip transition rather than translating the entire head texture.
function skinBody(geometry, human) {
  const { position: p, skinIndex, skinWeight } = geometry.attributes
  const bones = geometry.userData.joints
  const jaw = bones.findIndex((b) => b.name === 'jaw')
  const head = bones[jaw].parent
  const tissues = human ? null : expressionWeights(bones)
  function blend(i, bone, weight) {
    if (weight <= 0) return
    skinIndex.setY(i, bone)
    skinWeight.setXY(i, 1 - weight, weight)
  }
  for (let i = 0; i < p.count; i++) {
    const owner = skinIndex.getX(i)
    const b = bones[owner]
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (owner === head && !human && y < 1.574 && z < -0.081) {
      const chin = Math.min(1, (1.574 - y) / 0.033)
      const width = Math.max(0, Math.min(1, (0.073 - Math.abs(x)) / 0.035))
      blend(i, jaw, chin * width * Math.min(1, (-z - 0.081) / 0.05))
    } else if (owner === head && !human) {
      tissues(i, x, y, z, blend)
    } else if (b.name === 'chest' && y < 1.014) {
      blend(i, b.parent, Math.min(0.94, (1.014 - y) * 8))
    } else if (b.name === 'chest' && y > 1.474 && Math.abs(x) < 0.078 && z < 0.03 && z > -0.138) {
      blend(i, head, Math.min(0.84, (y - 1.474) * 9))
    } else if (
      b.name.startsWith('arm') ||
      b.name.startsWith('elbow') ||
      b.name.startsWith('hand') ||
      b.name.startsWith('knee') ||
      b.name.startsWith('ankle')
    ) {
      const radius = b.name.startsWith('arm') ? 0.108 : b.name.startsWith('hand') ? 0.053 : 0.083
      const d2 = sq(x - b.x) + sq(y - b.y) + sq(z - b.z)
      if (d2 < radius * radius) blend(i, b.parent, 0.52 * (1 - d2 / (radius * radius)))
    }
  }
  return geometry
}
