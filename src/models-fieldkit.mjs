// Port uniforms. The same textile, skin and brushed steel islands are sampled
// across every role, including the silhouettes kept for the distance mesh.
import { faceA, faceB, faceC, nylon, skin, metal, shirt } from './models-surface.mjs'

const sides = [-1, 1]
const coal = 0x333539,
  slate = 0x566270,
  nickel = 0xb6b8ad,
  chalk = 0xe6e1d3
const rescue = 0xf5a041,
  canvas = 0x70695c
export const identities = {
  screamer: { face: faceB, shirt: 0xe8c294, pants: 0x939597, width: 0.91 },
  armored: { face: faceC, shirt: 0x6a7180, pants: 0x656f7a, width: 1.13 },
  sleeper: { face: faceA, shirt: 0xb6c4ac, pants: 0x8e9c9b, width: 0.96 },
  nocturnal: { face: faceB, shirt: 0x39464e, pants: 0x636b71, width: 0.93 },
  climber: { face: faceA, shirt: 0x768c98, pants: 0xc2a188, width: 0.96 },
}

function buckle(g, x, y, z, w = 0.043) {
  g.tile = metal
  g.rail(nickel, x, y, z, w, 0.032, 0.011, 0.004)
  g.rail(coal, x, y, z, w * 0.65, 0.017, 0.013, 0.003)
}

// Open high-visibility rescue vest and a damaged handheld radio.
function rescuer(g) {
  g.tile = nylon
  for (const s of sides) {
    // Sewn plackets follow the front of the ribs.
    g.sleeve(
      rescue,
      [s * 0.104, 1.451, -0.052],
      [s * 0.105, 1.017, -0.09],
      [
        [0, 0.047],
        [0.215, 0.084, 0.013],
        [0.42, 0.09, 0.024],
        [0.71, 0.075, 0.031],
        [1, 0.083, 0.045],
      ],
    )
    g.sleeve(
      rescue,
      [s * 0.117, 1.437, 0.072],
      [s * 0.102, 1.01, 0.087],
      [
        [0, 0.049],
        [0.32, 0.081],
        [1, 0.079],
      ],
      8,
    )
    g.tube(chalk, [s * 0.118, 1.421, -0.135], [s * 0.122, 1.271, -0.172], 0.013, 5)
    g.tube(chalk, [s * 0.122, 1.271, -0.172], [s * 0.111, 1.055, -0.166], 0.013, 5)
    g.tube(chalk, [s * 0.13, 1.42, 0.118], [s * 0.1, 1.06, 0.165], 0.012, 5)
  }
  g.loft(chalk, [
    [0, 1.106, 0, 0.39, 0.359],
    [0, 1.144, 0, 0.392, 0.359],
  ])
  g.tile = skin
  // Exposed larynx and branching tendons under the jaw.
  g.loft(0xcd8977, [
    [0, 1.45, -0.099, 0.059, 0.046],
    [0, 1.487, -0.107, 0.079, 0.066],
    [0, 1.505, -0.103, 0.073, 0.064],
    [0, 1.525, -0.092, 0.06, 0.053],
    [0, 1.543, -0.081, 0.039, 0.037],
  ])
  for (const s of sides)
    g.tube(0xd99584, [s * 0.012, 1.444, -0.117], [s * 0.061, 1.558, -0.074], 0.009, 6, 0.004)
  if (g.distant) return
  g.tile = metal
  g.rail(coal, -0.113, 1.309, -0.183, 0.074, 0.109, 0.043)
  g.tube(coal, [-0.134, 1.354, -0.178], [-0.145, 1.489, -0.157], 0.005, 5)
  for (let i = 0; i < 4; i++) g.box(nickel, -0.11, 1.288 + i * 0.012, -0.207, 0.047, 0.003, 0.004)
}

// A close fitting padded layer stays attached when the protective shell
// tears loose at its left shoulder catch. The plate has its own bone.
function riot(g, chest) {
  g.tile = nylon
  g.loft(
    coal,
    [
      [0, 0.988, 0, 0.398, 0.303],
      [0, 1.234, 0, 0.454, 0.352],
      [0, 1.379, 0, 0.461, 0.353],
      [0, 1.448, 0, 0.31, 0.272],
    ],
    14,
  )
  g.loft(
    slate,
    [
      [0, 1.393, 0, 0.302, 0.276],
      [0, 1.493, 0, 0.313, 0.252],
    ],
    14,
  )
  for (let i = 0; i < 4; i++) g.rail(slate, 0, 1.11 + i * 0.079, 0.132, 0.332, 0.093, 0.13, 0.04)
  g.joint('plates', chest, -0.141, 1.376, -0.169)
  g.tile = metal
  g.rail(0x505962, 0, 1.292, -0.166, 0.377, 0.269, 0.094, 0.059)
  g.rail(0x78828a, 0, 1.31, -0.207, 0.32, 0.196, 0.053, 0.041)
  g.rail(chalk, 0, 1.334, -0.233, 0.15, 0.025, 0.005)
  for (let i = 0; i < 3; i++)
    g.rail(slate, 0, 1.055 + i * 0.051, -0.169, 0.317 + i * 0.014, 0.068, 0.071, 0.019)
  if (!g.distant) {
    for (const s of sides) {
      buckle(g, s * 0.138, 1.393, -0.218)
      for (let j = 0; j < 3; j++)
        g.tube(nickel, [s * 0.136, 1.244 + j * 0.04, -0.23], [s * 0.136, 1.244 + j * 0.04, -0.24], 0.005, 5)
    }
    for (let i = 0; i < 4; i++)
      g.tube(coal, [0.013 * i, 1.308, -0.237], [0.084 + 0.008 * i, 1.373, -0.237], 0.0025, 4)
  }
  g.bone = chest
}

function harness(g) {
  g.tile = nylon
  for (const s of sides) {
    g.tube(coal, [s * 0.122, 1.445, -0.071], [s * 0.149, 1.307, -0.107], 0.024, 6)
    g.tube(coal, [s * 0.149, 1.307, -0.107], [s * 0.08, 1.016, -0.109], 0.023, 6)
    g.tube(rescue, [s * 0.018, 1.234, -0.145], [s * 0.155, 1.327, -0.121], 0.016, 6)
    g.tube(rescue, [s * 0.117, 1.438, 0.066], [s * 0.095, 0.988, 0.109], 0.022, 5)
  }
  g.loft(canvas, [
    [0, 0.946, 0.005, 0.395, 0.294],
    [0, 1.009, 0, 0.379, 0.298],
  ])
  buckle(g, 0, 0.975, -0.153, 0.076)
  // Coil of abseiling rope tied high over one shoulder.
  g.tile = nylon
  const sections = g.distant ? 8 : 16
  for (let j = 0; j < (g.distant ? 1 : 3); j++) {
    function point(i) {
      const theta = (2 * Math.PI * i) / sections
      return [0.102 + 0.148 * Math.sin(theta), 1.209 + 0.259 * Math.cos(theta), 0.143 + j * 0.02]
    }
    for (let i = 0; i < sections; i++) g.tube(j === 1 ? 0x774524 : 0xcd7133, point(i), point(i + 1), 0.015, 5)
  }
  if (!g.distant) {
    g.rail(coal, 0.098, 1.453, 0.165, 0.08, 0.063, 0.078)
    g.tile = metal
    for (const x of [-0.123, -0.079]) {
      g.tube(nickel, [x, 1.002, -0.131], [x + 0.014, 0.917, -0.143], 0.006, 5)
      g.tube(nickel, [x + 0.014, 0.917, -0.143], [x + 0.038, 0.978, -0.143], 0.005, 5)
      g.tube(nickel, [x + 0.038, 0.978, -0.143], [x, 1.002, -0.131], 0.005, 5)
    }
  }
}

function rainShell(g) {
  g.tile = nylon
  g.loft(
    0x38494f,
    [
      [0, 0.767, 0.034, 0.443, 0.324, 0.082],
      [0, 0.933, 0.018, 0.396, 0.291, 0.045],
      [0, 1.145, 0.021, 0.401, 0.289, 0.048],
      [0, 1.291, 0.031, 0.459, 0.321, 0.032],
      [0, 1.394, 0.006, 0.492, 0.315, 0.054],
      [0, 1.474, 0.018, 0.337, 0.289, 0.018],
      [0, 1.512, 0.017, 0.304, 0.278, 0.023],
    ],
    16,
  )
  g.loft(0x6b7974, [
    [0, 1.387, 0.013, 0.502, 0.338, 0.025],
    [0, 1.425, 0.012, 0.443, 0.313, 0.038],
  ])
  for (const s of sides) g.tube(coal, [s * 0.036, 1.456, -0.131], [s * 0.061, 1.2, -0.157], 0.009, 6)
}

function bandage(g) {
  g.tile = shirt
  g.loft(chalk, [
    [0, 0.871, 0.002, 0.401, 0.31, 0.051],
    [0, 1.107, 0, 0.372, 0.296, 0.027],
    [0, 1.35, 0.006, 0.439, 0.321, 0.036],
    [0, 1.439, 0, 0.348, 0.227, 0.03],
  ])
  g.tile = nylon
  // Hospital sling.
  g.tube(0xe4ddbb, [0.135, 1.427, -0.092], [0.047, 1.338, -0.158], 0.033, 6)
  g.tube(0xe4ddbb, [0.047, 1.338, -0.158], [-0.14, 1.136, -0.134], 0.033, 6)
  g.tube(0xe4ddbb, [-0.14, 1.136, -0.134], [-0.182, 1.097, -0.085], 0.033, 6)
  g.tube(0xe4ddbb, [0.135, 1.428, 0.09], [-0.17, 1.067, 0.129], 0.035, 6)
  g.tube(0xc9be98, [0.137, 1.427, -0.104], [0.135, 1.428, 0.09], 0.037, 6)
  if (!g.distant) {
    g.rail(0x4e6d70, -0.121, 1.339, -0.146, 0.092, 0.055, 0.018)
    g.box(chalk, -0.121, 1.339, -0.157, 0.054, 0.013, 0.005)
    g.box(chalk, -0.121, 1.339, -0.157, 0.012, 0.042, 0.006)
  }
}

export function outfit(g, kind, chest) {
  if (kind === 'screamer') rescuer(g)
  if (kind === 'armored') riot(g, chest)
  if (kind === 'climber') harness(g)
  if (kind === 'nocturnal') rainShell(g)
  if (kind === 'sleeper') bandage(g)
}

export function headgear(g, kind) {
  if (kind === 'climber') {
    g.tile = metal
    g.loft(
      rescue,
      [
        [0, 1.658, -0.053, 0.212, 0.242],
        [0, 1.684, -0.056, 0.228, 0.255],
        [0, 1.737, -0.054, 0.211, 0.242],
        [0, 1.775, -0.05, 0.159, 0.18],
        [0, 1.79, -0.05, 0.09, 0.112],
      ],
      16,
    )
    g.loft(
      coal,
      [
        [0, 1.679, -0.054, 0.232, 0.264],
        [0, 1.702, -0.054, 0.23, 0.262],
      ],
      16,
    )
    g.rail(coal, 0, 1.692, -0.182, 0.082, 0.046, 0.039)
    g.tube(nickel, [0, 1.692, -0.2], [0, 1.692, -0.214], 0.018)
    for (const s of sides) g.tube(canvas, [s * 0.093, 1.68, -0.042], [s * 0.062, 1.528, -0.077], 0.007, 5)
  }
  if (kind === 'nocturnal') {
    g.tile = nylon
    // Open hood, cut back around the face. The top projects over the brow.
    g.sweep(
      0x46535a,
      [0, 0.075, 0.29, 0.45, 0.56, 0.67, 0.78, 0.87, 0.94, 0.986, 1],
      24,
      (t, u) => {
        const a = Math.PI * 2 * (u - 0.5),
          f = Math.cos(a),
          wave = Math.sin(a * 7 + t)
        const hem = 1.439 + 0.246 * Math.max(0, f) ** 0.55
        const y = hem + (1.795 - hem) * t + 0.005 * wave
        const fall = Math.max(0, y - 1.662) / 0.143
        const r = Math.sqrt(1 - 0.99 * fall * fall) + 0.029 * wave
        const p = [Math.sin(a) * (0.149 - 0.026 * t) * r, y, -0.04 - (0.159 + 0.008 * f) * f * r]
        p.uv = [u, 1 - t]
        p.shade = 0.67 + 0.26 * t + 0.1 * wave
        return p
      },
      false,
    )
  }
  if (kind === 'armored') {
    g.tile = metal
    // A broken visor is raised above the eyebrows, leaving the face exposed.
    g.rail(slate, 0, 1.741, -0.175, 0.244, 0.106, 0.049, 0.021)
    for (const s of sides) {
      g.rail(coal, s * 0.112, 1.686, -0.111, 0.026, 0.072, 0.149)
      g.tube(nickel, [0.104 * s, 1.68, -0.069], [0.132 * s, 1.68, -0.069], 0.017, 8)
    }
    g.box(nickel, 0, 1.691, -0.201, 0.212, 0.008, 0.005)
  }
}

export function shoulderKit(g, kind, s, shoulder, elbow) {
  g.tile = nylon
  if (kind === 'armored') {
    g.tile = metal
    g.oval(slate, ...shoulder, 0.218, 0.221, 0.261, 10)
    g.sleeve(
      0x616d77,
      shoulder,
      elbow,
      [
        [0.18, 0.106],
        [0.39, 0.101],
        [0.51, 0.091],
      ],
      10,
    )
    g.sleeve(
      nickel,
      shoulder,
      elbow,
      [
        [0.39, 0.104],
        [0.437, 0.102],
      ],
      10,
    )
  }
  if (kind === 'screamer')
    g.sleeve(
      rescue,
      shoulder,
      elbow,
      [
        [0.255, 0.087],
        [0.495, 0.082],
      ],
      10,
    )
  if (kind === 'sleeper' && s === 1)
    g.sleeve(
      chalk,
      shoulder,
      elbow,
      [
        [0.21, 0.087],
        [0.418, 0.085],
      ],
      10,
    )
  if (kind === 'nocturnal')
    g.sleeve(
      0x45565a,
      shoulder,
      elbow,
      [
        [0, 0.094],
        [0.19, 0.107, 0.04],
        [0.54, 0.088, 0.061],
        [0.8, 0.076, 0.036],
        [1, 0.06],
      ],
      12,
    )
}

export function forearmKit(g, kind, s, elbow, wrist) {
  g.tile = nylon
  if (kind === 'climber' || kind === 'sleeper') {
    g.sleeve(
      kind === 'climber' ? chalk : 0x639697,
      elbow,
      wrist,
      [
        [0.709, 0.042],
        [0.778, 0.044],
        [0.914, 0.037],
      ],
      10,
    )
    if (kind === 'climber')
      g.sleeve(
        coal,
        elbow,
        wrist,
        [
          [0.83, 0.043],
          [0.865, 0.042],
        ],
        10,
      )
  }
  if (kind === 'armored') {
    g.tile = metal
    g.sleeve(
      slate,
      elbow,
      wrist,
      [
        [0.121, 0.072],
        [0.38, 0.074],
        [0.87, 0.054],
      ],
      10,
    )
    g.sleeve(
      coal,
      elbow,
      wrist,
      [
        [0.641, 0.068],
        [0.77, 0.063],
      ],
      10,
    )
  }
  if (kind === 'screamer' && s === -1)
    g.sleeve(
      canvas,
      elbow,
      wrist,
      [
        [0.59, 0.05],
        [0.75, 0.043],
      ],
      10,
    )
}
