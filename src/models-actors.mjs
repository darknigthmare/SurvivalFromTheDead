import * as THREE from 'three'
import { Assembly, articulate, falloff, shadow, tint } from './models-geometry.mjs'

const ink = 0x171b1c,
  straps = 0x272b27,
  boot = 0x362f27,
  mud = 0x504136
const steel = 0x535e5e,
  bone = 0xd3be96,
  blood = 0x671f19,
  wound = 0xa53520
const glow = tint(0xff7730, 17)
const flash = new THREE.SpriteMaterial({
  map: falloff(3.2),
  color: 0xffb13e,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
})
const rigs = new Map()

// Each face is modelled on the skull, including sockets, a split jaw and teeth.
function infectedHead(g, skin, kind, v) {
  const jaw = tint(skin, 0.69),
    socket = 0x352320
  const gap = kind === 'runner' ? 0.06 : v % 2 ? 0.026 : 0.013
  g.loft(skin, [
    [0, 1.56, -0.075, 0.127, 0.148],
    [0, 1.632, -0.065, 0.209, 0.204],
    [0, 1.705, -0.053, 0.218, 0.221],
    [0, 1.752, -0.039, 0.176, 0.183],
    [0, 1.77, -0.038, 0.106, 0.1],
  ])
  g.oval(socket, 0, 1.559 - gap / 2, -0.144, 0.122, 0.054 + gap, 0.042)
  g.oval(jaw, 0.008, 1.538 - gap, -0.116, 0.122, 0.046, 0.09, 6)
  g.tube(wound, [0.043, 1.58, -0.16], [0.056, 1.548 - gap, -0.156], 0.013, 5)
  for (let i = -2; i <= 2; i++) {
    g.box(bone, i * 0.017, 1.579 - Math.abs(i) * 0.002, -0.166, 0.014, 0.014, 0.01)
    if (i !== 1) g.box(0x9d8b63, i * 0.017 + 0.004, 1.555 - gap, -0.162, 0.014, 0.012, 0.008)
  }
  g.oval(jaw, 0, 1.616, -0.16, 0.038, 0.058, 0.043, 5)
  for (const s of [-1, 1]) {
    g.oval(socket, s * 0.045, 1.656, -0.151, 0.078, 0.052, 0.026, 6)
    g.oval(glow, s * 0.045, 1.654, -0.166, 0.038, 0.018, 0.01, 6)
    g.tube(tint(skin, 0.75), [0.012 * s, 1.668, -0.165], [0.086 * s, 1.693, -0.132], 0.019, 5, 0.026)
    g.tube(jaw, [0.028 * s, 1.623, -0.153], [0.084 * s, 1.633, -0.133], 0.012, 5, 0.019)
    g.tube(skin, [0.084 * s, 1.617, -0.059], [0.112 * s, 1.652, -0.059], 0.017, 6)
  }
  g.tube(blood, [-0.061, 1.617, -0.151], [-0.086, 1.549, -0.112], 0.012, 4, 0.004)
  if (kind === 'brute') {
    // Improvised, damaged riot helmet with an exposed face.
    g.oval(ink, 0, 1.752, -0.04, 0.26, 0.156, 0.27)
    g.rail(steel, 0, 1.712, -0.137, 0.256, 0.028, 0.102)
    for (const s of [-1, 1]) g.box(straps, s * 0.112, 1.656, -0.034, 0.036, 0.14, 0.106)
  } else if (v !== 1) {
    const hair = [0x31251a, 0x211d1e, 0x716253, 0x2d2726][v]
    g.loft(hair, [
      [0, 1.696, -0.012, 0.228, 0.186],
      [0.008, 1.751, -0.039, 0.193, 0.206],
      [0.008, 1.783, -0.044, 0.117, 0.123],
    ])
    if (kind === 'runner') g.tube(hair, [0, 1.72, 0.026], [0, 1.607, 0.158], 0.049, 6, 0.023)
  } else g.tube(blood, [0.02, 1.753, -0.132], [0.066, 1.727, -0.12], 0.019, 5, 0.012)
}

function helmet(g, fabric, stripe) {
  g.oval(ink, 0, 1.641, -0.057, 0.211, 0.27, 0.206)
  g.oval(fabric, 0, 1.731, -0.049, 0.276, 0.185, 0.294, 10)
  g.rail(straps, 0, 1.697, -0.084, 0.271, 0.028, 0.269)
  g.rail(steel, 0, 1.735, -0.188, 0.062, 0.07, 0.051)
  g.box(ink, 0, 1.739, -0.215, 0.041, 0.045, 0.009)
  g.rail(0x282e2b, 0, 1.658, -0.132, 0.222, 0.085, 0.097)
  g.rail(0x1d1921, 0, 1.654, -0.144, 0.211, 0.062, 0.094)
  g.tube(stripe, [-0.087, 1.671, -0.192], [0.08, 1.671, -0.192], 0.004, 4)
  g.oval(0x413e36, 0, 1.579, -0.142, 0.149, 0.113, 0.139)
  g.tube(straps, [0, 1.574, -0.167], [0, 1.574, -0.219], 0.037)
  for (const s of [-1, 1]) {
    g.rail(fabric, s * 0.115, 1.644, -0.041, 0.051, 0.123, 0.088)
    g.tube(ink, [s * 0.033, 1.572, -0.146], [s * 0.085, 1.555, -0.184], 0.036)
    g.tube(steel, [s * 0.085, 1.555, -0.184], [s * 0.091, 1.552, -0.19], 0.029)
  }
}

function vest(g, fabric, stripe) {
  // Plate carrier, radio, three magazines and an evacuation pack.
  const pad = tint(fabric, 0.73)
  g.rail(straps, 0, 1.24, 0, 0.389, 0.39, 0.336, 0.043)
  g.rail(pad, 0, 1.3, -0.148, 0.335, 0.245, 0.088, 0.035)
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.112
    g.rail(fabric, x, 1.146, -0.18, 0.098, 0.155, 0.091)
    g.rail(straps, x, 1.191, -0.213, 0.097, 0.03, 0.044)
    g.box(steel, x, 1.193, -0.236, 0.02, 0.019, 0.008)
    g.box(straps, 0, 1.269 + 0.038 * i, -0.192, 0.316, 0.012, 0.01)
  }
  g.box(stripe, 0, 1.343, -0.201, 0.112, 0.026, 0.008)
  g.rail(pad, 0, 1.241, 0.183, 0.36, 0.469, 0.23, 0.053)
  g.rail(fabric, 0, 1.16, 0.286, 0.309, 0.222, 0.122)
  g.rail(stripe, 0, 1.176, 0.352, 0.166, 0.031, 0.011)
  for (const s of [-1, 1]) {
    g.rail(straps, s * 0.123, 1.407, 0.021, 0.081, 0.132, 0.346)
    g.rail(straps, s * 0.099, 1.27, 0.294, 0.033, 0.325, 0.043)
    g.rail(fabric, s * 0.206, 1.243, 0.203, 0.077, 0.251, 0.11)
  }
  g.tube(ink, [-0.177, 1.33, 0.211], [-0.19, 1.79, 0.245], 0.006, 5)
}

function rifle(g, stripe) {
  g.rail(ink, 0.132, 1.365, -0.327, 0.09, 0.121, 0.62)
  g.rail(steel, 0.132, 1.37, -0.59, 0.094, 0.1, 0.247)
  g.rail(straps, 0.132, 1.45, -0.293, 0.065, 0.09, 0.144)
  g.rail(stripe, 0.132, 1.451, -0.367, 0.044, 0.061, 0.01)
  g.tube(ink, [0.132, 1.36, -0.65], [0.132, 1.36, -0.85], 0.027)
  g.tube(steel, [0.132, 1.36, -0.784], [0.132, 1.36, -0.87], 0.036)
  g.rail(ink, 0.132, 1.242, -0.369, 0.061, 0.18, 0.092)
}

function rig(kind, v) {
  const g = new Assembly()
  const human = kind === 'player' || kind === 'rival'
  const fast = kind === 'runner',
    brute = kind === 'brute'
  const stripe = kind === 'player' ? tint(0x43dbdf, 2) : tint(0xff6122, 3)
  const skin = [0x969174, 0xb6ab91, 0x827768, 0xb1a389][v]
  const shirt = human
    ? [0x5b5944, 0x414941, 0x575041, 0x605b45][v]
    : fast
      ? 0x9d4330
      : brute
        ? 0x474a48
        : [0x576a68, 0x786052, 0x75653f, 0x56606d][v]
  const pants = human ? 0x494739 : [0x3c434b, 0x50483d, 0x3a4040, 0x3f4540][v]
  const root = g.joint('root', null, 0, 0, 0)
  const hips = g.joint('hips', root, 0, 0.87, 0)
  g.oval(pants, 0, 0.878, 0.008, 0.406, 0.217, 0.28)
  g.loft(straps, [
    [0, 0.906, 0, 0.387, 0.249],
    [0, 0.95, 0, 0.409, 0.272],
    [0, 1.021, 0, 0.417, 0.297],
  ])
  g.rail(steel, 0, 0.983, -0.135, 0.088, 0.056, 0.031)
  for (const s of [-1, 1]) {
    const x = s * 0.104
    const thigh = g.joint('leg' + s, hips, x, 0.869, 0)
    g.loft(pants, [
      [x, 0.473, -0.031, 0.153, 0.179],
      [x, 0.682, 0, 0.201, 0.226],
      [x, 0.855, 0, 0.21, 0.252],
    ])
    g.oval(tint(pants, 0.85), x, 0.471, -0.04, 0.166, 0.154, 0.18, 6)
    if (human || brute) {
      g.rail(boot, x, 0.483, -0.117, 0.145, 0.165, 0.075, 0.035)
      g.box(straps, s * 0.193, 0.732, 0, 0.072, 0.149, 0.156)
      g.box(shirt, s * 0.214, 0.755, 0, 0.055, 0.073, 0.15)
    } else {
      g.tube(mud, [x, 0.622, -0.006], [x, 0.644, -0.006], 0.112)
      if (s > 0) g.oval(blood, x, 0.5, -0.116, 0.076, 0.119, 0.039, 5)
    }
    g.joint('knee' + s, thigh, x, 0.465, -0.041)
    g.loft(pants, [
      [x, 0.166, 0.015, 0.131, 0.142],
      [x, 0.345, 0.015, 0.172, 0.181],
      [x, 0.46, -0.032, 0.155, 0.187],
    ])
    g.loft(boot, [
      [x, 0.065, 0, 0.157, 0.181],
      [x, 0.223, 0.009, 0.151, 0.166],
    ])
    g.rail(boot, x, 0.079, -0.056, 0.154, 0.124, 0.301, 0.03)
    g.rail(ink, x, 0.024, -0.056, 0.155, 0.048, 0.314, 0.01)
    g.box(mud, x, 0.158, -0.074, 0.12, 0.028, 0.05)
  }
  const chest = g.joint('chest', hips, 0, 1.009, 0)
  g.loft(shirt, [
    [0, 0.987, 0.002, 0.387, 0.267, human ? null : [-0.073, 0, -0.116, -0.036, 0, -0.099, -0.003, -0.036]],
    [0, 1.086, 0.008, 0.379, 0.258],
    [0, 1.325, -0.005, 0.517, 0.342],
    [0, 1.41, 0.006, 0.508, 0.26],
    [0, 1.473, 0, 0.241, 0.179],
  ])
  g.tube(human ? straps : skin, [0, 1.396, 0], [0, 1.594, -0.043], 0.093)
  if (human) {
    vest(g, shirt, stripe)
    rifle(g, stripe)
  } else {
    // Dark dried patches, torn open collar, ribbing and off-center seams.
    g.oval(blood, -0.054, 1.394, -0.114, 0.188, 0.139, 0.064, 6)
    g.tube(0x4e2721, [-0.092, 1.417, -0.128], [0.014, 1.17, -0.141], 0.038, 5, 0.009)
    g.tube(blood, [0.028, 1.426, -0.103], [0.103, 1.315, -0.149], 0.026, 5, 0.006)
    g.oval(0x492820, 0.105, 1.166, -0.099, 0.123, 0.166, 0.071, 6)
    for (let i = 0; i < 3; i++)
      g.tube(0xa18665, [0.065, 1.18 - i * 0.03, -0.134], [0.146, 1.197 - i * 0.03, -0.1], 0.008, 5)
    g.tube(blood, [0.162, 1.372, 0.11], [-0.013, 1.251, 0.152], 0.018, 5, 0.005)
    if (brute) {
      g.rail(straps, 0, 1.247, -0.115, 0.402, 0.26, 0.158, 0.062)
      for (let i = 0; i < 3; i++) g.box(steel, 0, 1.163 + i * 0.072, -0.194, 0.322, 0.032, 0.018)
      g.rail(straps, 0, 1.271, 0.124, 0.39, 0.299, 0.163)
    } else if (v === 2) {
      for (const s of [-1, 1])
        g.tube(0xb38a43, [s * 0.18, 1.415, -0.071], [s * 0.145, 1.027, -0.083], 0.029, 4)
    }
  }
  g.joint('head', chest, 0, 1.538, -0.051)
  if (human) helmet(g, shirt, stripe)
  else infectedHead(g, skin, kind, v)
  for (const s of [-1, 1]) {
    const x = s * 0.244
    const shoulder = [x, 1.366, -0.004]
    const elbow = human
      ? s < 0
        ? [-0.132, 1.157, -0.285]
        : [0.297, 1.123, -0.116]
      : [s * 0.297, 1.048, 0.035]
    const wrist = human
      ? s < 0
        ? [0.104, 1.307, -0.528]
        : [0.127, 1.26, -0.252]
      : [s * 0.281, 0.777, -0.093]
    const upper = g.joint('arm' + s, chest, ...shoulder)
    g.oval(shirt, ...shoulder, 0.218, 0.222, 0.22, 6)
    if (human || brute) {
      g.tube(shirt, shoulder, elbow, 0.105, 7, 0.081)
      g.rail(straps, x, 1.412, -0.001, 0.176, 0.147, 0.236, 0.041)
      g.box(brute ? steel : stripe, s * 0.332, 1.373, 0, 0.018, 0.041, 0.154)
    } else {
      g.tube(skin, shoulder, elbow, 0.069, 7, 0.06)
      g.loft(
        shirt,
        [
          [s * 0.277, 1.172, 0.019, 0.168, 0.184, [0, -0.047, -0.019, -0.084, -0.006, 0.04]],
          [x, 1.374, -0.005, 0.216, 0.204],
        ],
        6,
      )
      g.tube(blood, [s * 0.289, 1.088, 0.03], [s * 0.294, 1.066, 0.034], 0.072, 6)
    }
    g.joint('elbow' + s, upper, ...elbow)
    g.oval(human ? straps : skin, ...elbow, 0.139, 0.145, 0.15, 6)
    g.tube(human ? shirt : skin, elbow, wrist, human ? 0.086 : 0.07, 7, 0.047)
    if (human) {
      g.oval(ink, ...wrist, 0.121, 0.116, 0.135)
      g.rail(boot, wrist[0], wrist[1] - 0.027, wrist[2], 0.109, 0.109, 0.13)
    } else {
      const claw = s === 1 ? 0x682f23 : tint(skin, 0.64)
      g.tube(blood, [s * 0.287, 0.875, -0.05], wrist, 0.053, 6, 0.043)
      g.oval(claw, s * 0.277, 0.748, -0.109, 0.089, 0.129, 0.11, 6)
      for (let i = 0; i < 4; i++) {
        const d = i * 0.024
        g.tube(
          claw,
          [s * 0.278, 0.71, -0.146 + d],
          [s * (0.244 + i * 0.006), 0.653 + Math.abs(i - 1) * 0.014, -0.183 + d],
          0.014,
          4,
          0.01,
        )
      }
      g.tube(claw, [s * 0.262, 0.762, -0.133], [s * 0.222, 0.712, -0.176], 0.022, 5, 0.012)
    }
  }
  return g.build()
}

export function createActor(kind, variant = 0) {
  // Bot ids can also arrive as strings such as "ia-2".
  const serial = Number.isFinite(variant) ? variant : parseInt(String(variant).split('-').at(-1), 10) || 0
  const v = serial & 3
  const key = kind + v
  if (!rigs.has(key)) rigs.set(key, rig(kind, v))
  const material = new THREE.MeshLambertMaterial({ vertexColors: true })
  const [mesh, b] = articulate(rigs.get(key), material)
  const actor = new THREE.Group()
  const human = kind === 'rival' || kind === 'player',
    fast = kind === 'runner',
    brute = kind === 'brute'
  const size = brute ? 1.17 : fast ? 0.968 : 1
  const shade = shadow(1.37, 1.11)
  actor.scale.set(brute ? 1.37 : fast ? 0.91 : 1, size, size)
  actor.add(mesh, shade)
  const spark = human ? new THREE.Sprite(flash) : null
  if (spark) {
    spark.position.set(0.132, 0.351, -0.906)
    spark.scale.setScalar(0.54)
    b.chest.add(spark)
  }
  actor.userData.dispose = () => {
    mesh.skeleton.dispose()
    material.dispose()
  }
  const seed = serial * 1.91
  const hurt = new THREE.Color(0xff5135)
  actor.userData.animate = ({ time = 0, speed = 0, attack = 0, hit = 0, dead = 0 } = {}) => {
    if (spark) spark.visible = attack > 0.76 && !dead
    const pace = Math.min(1, speed * 0.52) * (1 - dead)
    const phase = time * (fast ? 12.8 : brute ? 5.7 : human ? 9.5 : 6.7) + seed
    const breath = Math.sin(time * 2.7 + seed),
      walk = Math.sin(phase) * pace
    const fall = dead * dead * (3 - 2 * dead)
    b.root.rotation.x = fall * 1.55
    b.root.position.y = fall * (human ? 0.21 : 0.17)
    b.hips.position.y = 0.87 + Math.abs(walk) * 0.036 + breath * 0.004 - pace * 0.037
    b.hips.rotation.y = walk * 0.113
    b.chest.rotation.x =
      ((human ? -0.047 : fast ? -0.305 : -0.163) -
        pace * 0.066 -
        attack * (human ? 0.03 : 0.24) +
        hit * 0.178) *
      (1 - fall)
    b.chest.rotation.z = human ? 0 : walk * 0.073 + breath * 0.023
    b.chest.rotation.y = walk * (human ? -0.09 : -0.24) + fall * (human ? 0.54 : 0.24)
    b.head.rotation.x = human ? 0.037 : 0.112 + breath * 0.072 + attack * 0.19
    b.head.rotation.z = human ? walk * 0.01 : Math.sin(seed) * 0.207 + breath * 0.047 + hit * 0.27
    b.head.rotation.y = human ? 0 : Math.sin(time * 1.47 + seed) * 0.117
    for (const s of [-1, 1]) {
      const stride = s * walk
      const bend = fall * (s === 1 ? 0.41 : 0.078)
      const leg = b['leg' + s]
      leg.rotation.x = stride * (fast ? 0.74 : 0.53) + pace * 0.179 + bend
      leg.rotation.z = s * fall * (s === 1 ? 0.25 : 0.13)
      leg.rotation.y = -s * fall * 0.44
      b['knee' + s].rotation.x = -Math.max(0, -s * Math.cos(phase)) * pace * 0.78 - pace * 0.114 - bend * 2.15
      const arm = b['arm' + s],
        forearm = b['elbow' + s]
      if (!human) {
        const reach = fast ? 0.66 : 0.91 + 0.23 * Math.sin(seed + s)
        arm.rotation.x =
          reach +
          breath * 0.091 -
          stride * (fast ? 0.78 : 0.29) +
          attack * (s === 1 ? 1.07 : 0.63) -
          fall * 1.04
        arm.rotation.z = s * (0.098 + breath * 0.061 + attack * 0.139 + fall * 0.571)
        forearm.rotation.x = 0.18 + 0.133 * s + (fast ? 0.39 : 0.018) + attack * 0.12
        forearm.rotation.y = 0.064 * s
      } else {
        arm.rotation.x = attack * 0.082
        forearm.rotation.x = -attack * 0.092
      }
    }
    material.emissive.copy(hurt).multiplyScalar(hit * 0.7)
    shade.scale.y = 1.11 + fall * 1.54
    shade.position.z = fall * 0.86
  }
  actor.userData.animate()
  return actor
}
