import * as T from 'three'
import { batch } from './world-batch.mjs'
import { lofts } from './cabin-finish.mjs'
import { cargo, portholes } from './cargo-layout.mjs'

const sides = [-1, 1]
const tau = Math.PI * 2
const carbon = 0x202729,
  slate = 0x525b5f,
  grey = 0x879497,
  inox = 0xb7bbb8
// Longitudinal stations [z, half beam, half height, centre height].
// The cargo floor and the frame share the same origin, even during the exit.
const frames = [
  [cargo.nose - cargo.length, 0.01, 0.01, 3.54],
  [-15, 0.26, 0.24, 3.5],
  [-13.2, 0.65, 0.56, 3.34],
  [-11.7, 0.87, 0.82, 3.18],
  [-9.1, 1.31, 1.04, 2.91],
  [-7.35, 1.6, 1.27, 2.58],
  [-5.28, 1.88, 1.79, 1.89],
  [cargo.hinge, 1.94, 2.06, 1.45],
  [7.95, 1.94, 2.06, 1.45],
  [9.58, 1.92, 2.02, 1.43],
  [10.67, 1.78, 1.86, 1.34],
  [11.3, 1.59, 1.6, 1.22],
  [11.99, 1.39, 1.22, 1],
  [12.35, 1.31, 1.08, 0.88],
  [13.26, 1.08, 0.91, 0.85],
  [13.93, 0.67, 0.59, 0.79],
  [14.21, 0.33, 0.32, 0.78],
  [cargo.nose, 0.01, 0.01, 0.78],
]
function fuselage(t, a, offset = 0) {
  const i = Math.min(frames.length - 2, Math.floor(t))
  const [z, w, h, c] = frames[i].map((x, k) => T.MathUtils.lerp(x, frames[i + 1][k], t - i))
  const rounded = (x) => Math.sign(x) * Math.abs(x) ** (t > 12 ? 0.97 : 0.82)
  return [rounded(Math.cos(a)) * (w + offset), c + rounded(Math.sin(a)) * (h + offset), z]
}
function nacelle({ surface }, x, y, z, stations, color) {
  surface(
    24,
    stations.length - 1,
    (u, v) => {
      const [dz, w, h, dy = 0] = stations[Math.round(v * (stations.length - 1))]
      return [x + w * Math.cos(u * tau), y + dy + h * Math.sin(u * tau), z + dz]
    },
    color,
  )
}

function engine(root, b, metal, x, y, z) {
  // Turboprop nacelle, chin intake, flared exhaust and reduction gearbox.
  nacelle(
    metal,
    x,
    y,
    z,
    [
      [-5.85, 0.08, 0.08, 0.7],
      [-4, 0.68, 0.69, 0.32],
      [-2.2, 0.76, 0.89, 0.06],
      [-0.65, 0.71, 0.83, -0.06],
      [-0.42, 0.54, 0.56],
      [-0.33, 0.34, 0.36],
    ],
    grey,
  )
  nacelle(
    metal,
    x,
    y,
    z,
    [
      [-1.28, 0.6, 0.51, -0.42],
      [-0.73, 0.63, 0.36, -0.62],
      [-0.37, 0.51, 0.245, -0.61],
      [-0.32, 0.46, 0.206, -0.61],
    ],
    slate,
  )
  nacelle(
    metal,
    x,
    y,
    z,
    [
      [-0.323, 0.466, 0.205, -0.61],
      [-0.303, 0.01, 0.005, -0.61],
    ],
    0x111618,
  )
  nacelle(
    metal,
    x,
    y,
    z,
    [
      [-4.74, 0.01, 0.01, -0.11],
      [-4.69, 0.34, 0.26, -0.11],
      [-3.38, 0.36, 0.33, -0.18],
      [-3.07, 0.23, 0.22, -0.23],
    ],
    carbon,
  )
  nacelle(
    metal,
    x,
    y,
    z,
    [
      [-4.34, 0.355, 0.265, -0.13],
      [-3.66, 0.374, 0.28, -0.163],
    ],
    0x776e59,
  )
  const rotor = new T.Group()
  rotor.name = 'Hélice à six pales'
  rotor.position.set(x, y, z)
  root.add(rotor)
  const blades = lofts(rotor, null, 0x494647)
  nacelle(
    blades,
    0,
    0,
    0,
    [
      [-0.36, 0.27, 0.27],
      [-0.22, 0.39, 0.39],
      [0.12, 0.366, 0.366],
      [0.31, 0.284, 0.284],
      [0.5, 0.14, 0.14],
      [0.56, 0.002, 0.002],
    ],
    slate,
  )
  nacelle(
    blades,
    0,
    0,
    0,
    [
      [0.27, 0.312, 0.312],
      [0.31, 0.293, 0.293],
    ],
    inox,
  )
  for (let n = 0; n < 6; n++) {
    const a = (n * tau) / 6
    // Separate pitch, taper and sweep along each blade. White end bands
    // remain visible at low angular velocity and in short exposures.
    function at(u, r) {
      const radius = 0.32 + r * (cargo.propeller / 2 - 0.32)
      const chord = 0.05 + 0.104 * Math.sin(Math.PI * (0.17 + 0.77 * r))
      const q = chord * Math.cos(tau * u)
      const side = 0.22 * r ** 3 + q * Math.cos(0.98 - 0.68 * r)
      const along = Math.sqrt(radius * radius - side * side)
      return [
        Math.sin(a) * along + Math.cos(a) * side,
        Math.cos(a) * along - Math.sin(a) * side,
        q * Math.sin(0.98 - 0.68 * r) + 0.022 * Math.sin(tau * u),
      ]
    }
    for (const [lo, hi, color] of [
      [0, 0.915, 0x151d20],
      [0.915, 0.943, 0xece7c9],
      [0.943, 0.97, 0x292e31],
      [0.97, 1, 0xead8a1],
    ])
      blades.surface(8, lo ? 1 : 9, (u, t) => at(u, lo + (hi - lo) * t), color)
  }
  blades.flush()
  // A faint integrated disc softens aliasing at 30 and 60 Hz.
  const blur = new T.Mesh(
    new T.RingGeometry(0.45, cargo.propeller / 2, 64),
    new T.MeshBasicMaterial({
      color: 0x15181c,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.11,
      depthWrite: false,
    }),
  )
  rotor.add(blur)
  for (const dz of [-1.34, -2.36]) {
    nacelle(
      metal,
      x,
      y,
      z,
      [
        [dz - 0.047, 0.758, 0.896, 0.013],
        [dz, 0.758, 0.896, 0.013],
      ],
      slate,
    )
    for (const s of sides) b.box(x + s * 0.751, y + 0.04, z + dz + 0.356, 0.019, 0.082, 0.327, carbon)
  }
  nacelle(
    metal,
    x,
    y,
    z,
    [
      [-4.17, 0.54, 0.24, 0.673],
      [-3.18, 0.645, 0.352, 0.685],
      [-2.15, 0.539, 0.311, 0.635],
      [-1.38, 0.05, 0.13, 0.551],
    ],
    slate,
  )
  return rotor
}

function aerofoil(foil, b, s, tail) {
  // Elliptical sections with a round leading edge and pinched trailing edge.
  function profile(t, u) {
    const x = (tail ? 6.66 : cargo.span / 2) * t
    const outer = Math.max(0, (t - 0.23) / 0.77)
    const chord = tail ? 3.12 - 1.6 * t : 5.48 - 3.68 * outer
    const center = tail ? -11.56 - 2.18 * t : 1.55 - 0.48 * outer
    const a = tau * u
    const thick = chord * (tail ? 0.056 : 0.078) * Math.sin(a) * (1 + 0.46 * Math.cos(a))
    return [
      s * x,
      (tail ? 3.28 : 3.18) + thick + (tail ? 0.09 : 0.38) * outer,
      center + Math.cos(a) * chord * 0.5,
    ]
  }
  foil.surface(22, 24, profile, tail ? 0x868f93 : 0xbac7c7)
  foil.surface(
    1,
    24,
    (t, u) => profile(1, u).map((v, i) => (i === 0 ? v : T.MathUtils.lerp(v, profile(1, 0.25)[i], t))),
    slate,
  )
  for (const a of [0.331, 0.415, 0.638]) {
    foil.surface(
      22,
      1,
      (t, v) => {
        const p = profile(t, a + v * 0.003)
        p[1] += a < 0.5 ? 0.012 : -0.012
        return p
      },
      0x4c575c,
    )
  }
  for (const a of [0.23, 0.32, 0.4, 0.48, 0.56, 0.64, 0.706, 0.764, 0.86, 0.956]) {
    foil.surface(
      1,
      24,
      (v, u) => {
        const p = profile(a + v * 0.0013, u)
        p[1] += u < 0.5 ? 0.012 : -0.012
        return p
      },
      slate,
    )
    if (!tail && a < 0.71) {
      const [x, y, z] = profile(a, 0.39)
      b.beam(x, y - 0.143, z + 0.38, x, y - 0.226, z - 0.566, 0.16, slate, 0.16, '', true)
      b.beam(x, y - 0.221, z - 0.543, x, y - 0.194, z - 0.822, 0.082, slate, 0.082, '', true)
    }
  }
  if (!tail) {
    const pt = (t) => profile(t, 0.027)
    b.beam(...pt(0.6), ...pt(0.997), 0.115, carbon, 0.115, '', true)
  }
}
function empennage(metal, f) {
  const top = cargo.fin
  for (const s of sides) {
    const fin = (u, t) => {
      const leading = -5.1 - 3.28 * Math.min(1, t * 5.7) - 4.5 * t
      const trailing = -13.36 - 1.83 * t
      return [
        s * (0.22 - 0.14 * t) * (0.31 + 0.69 * Math.sin(Math.PI * u)),
        3.48 + (top - 3.48) * t,
        T.MathUtils.lerp(leading, trailing, u),
      ]
    }
    metal.surface(12, 18, fin, grey)
    for (const [lo, hi, c] of [
      [0.82, 0.9, slate],
      [0.91, 0.944, 0xc96b37],
      [0.95, 1, carbon],
    ]) {
      metal.surface(
        12,
        1,
        (u, t) => {
          const p = fin(u, lo + (hi - lo) * t)
          p[0] += s * 0.008
          return p
        },
        c,
      )
    }
    for (const t of [0.28, 0.48, 0.7]) {
      f.beam(...fin(0.77, t), ...fin(0.77, t + 0.2), 0.043, slate)
    }
    for (const n of [0, 1]) {
      const z = -12.63 - n * 0.84
      for (const [dz, h] of n
        ? [
            [0.53, 7.99],
            [0.265, 8.48],
          ]
        : [
            [0, 7.99],
            [0.53, 7.99],
            [0.265, 8.48],
            [0.265, 7.5],
          ])
        f.box(s * 0.157, h, z - dz, 0.012, h === 7.99 ? 1.06 : 0.109, h === 7.99 ? 0.11 : 0.64, carbon)
    }
    if (s === 1)
      for (const side of [0, 1])
        metal.surface(3, 14, (u, t) => fin(side, t).map((v, i) => (i === 0 ? v * (1 - 2 * u) : v)), slate)
  }
}

function cockpit(glass, f) {
  // Intersect horizontal window rows with the lofted nose. The two
  // windscreen halves meet where each row crosses the crown.
  function point(index, y) {
    const i = Math.floor(index)
    const [z, w, h, c] = frames[i].map((x, k) => T.MathUtils.lerp(x, frames[i + 1][k], index - i))
    const n = index > 12 ? 0.97 : 0.82
    const ratio = T.MathUtils.clamp((y - c) / h, 0, 1)
    const x = (w + 0.046) * Math.pow(1 - Math.pow(ratio, 2 / n), n / 2)
    return [x, y, z + 0.063]
  }
  function crown(y) {
    const alt = (i) => frames[i][2] + frames[i][3]
    let i = 10
    while (alt(i + 1) > y) i++
    return i + (alt(i) - y) / (alt(i) - alt(i + 1))
  }
  for (const s of sides) {
    for (const [lo, hi] of [
      [8.93, 9.64],
      [9.69, 10.06],
      [10.13, 10.68],
      [10.74, 11.24],
      [11.3, null],
    ]) {
      const at = (u, v) => {
        const y = 1.86 + v * 0.697
        const start = lo - v * 0.13
        const t = hi
          ? T.MathUtils.lerp(start, hi - v * 0.13, u)
          : T.MathUtils.lerp(start, crown(y), 1 - (1 - u) ** 1.85)
        const [x, , z] = point(t, y)
        return [s * x, y, z]
      }
      glass.surface(
        14,
        8,
        (u, v) => [...at(u, v), 0.52 + 0.58 * v + 0.24 * Math.exp(-((v - 0.7) ** 2) * 76)],
        0x273b47,
      )
      for (const end of [0, 1]) {
        for (let i = 0; i < 8; i++) {
          f.beam(...at(end, i / 8), ...at(end, (i + 1) / 8), 0.048, carbon)
          f.beam(...at(i / 8, end), ...at((i + 1) / 8, end), 0.046, slate)
        }
      }
      if (!hi) f.beam(...at(0.22, 0.06), ...at(0.56, 0.69), 0.026, carbon)
    }
  }
}

export function hercules(parent, textures, paint, wingMap = null) {
  const root = new T.Group(),
    shell = new T.Group()
  root.name = 'AC-130J · LQ-07'
  shell.name = 'Cellule extérieure'
  root.add(shell)
  parent.add(root)
  const hull = lofts(shell, paint, 0x434751)
  const metal = lofts(shell, null, 0x42484a)
  const glass = lofts(shell, null, 0xb0cad4)
  const foil = lofts(root, null, 0x42494d)
  const wings = lofts(root, wingMap, 0x444749)
  const f = batch(shell, textures),
    b = batch(root, textures)
  const propellers = [],
    strobes = []
  const end = frames.length - 1
  // Leave the rear bay open between the hinge and the upper tail cone.
  hull.surface(
    56,
    end,
    (u, t) => fuselage(t * end, (u - 0.25) * tau),
    0xe6edf2,
    (u, t) => [(fuselage(t * end, 0)[2] + 15.51) / cargo.length, u],
    (u, t) => t * end >= 4 && t * end < 7 && Math.sin((u - 0.25) * tau) < 0.06 + (t * end - 4) * 0.175,
  )
  metal.surface(56, 8, (u, t) => fuselage(13 + 4 * t, tau * u, 0.018), 0x363e41)
  cockpit(glass, f)
  empennage(metal, f)
  f.box(0, -0.14, (cargo.hinge + cargo.lip) / 2, cargo.width, 0.28, cargo.ramp, slate)
  f.box(0, 1.33, cargo.hinge + 0.04, 3.27, 2.83, 0.07, 0x11191e)
  f.box(0, 2.85, -6.69, 2.4, 0.074, 5.51, 0x42494c, 0, 0.108)
  for (const s of sides) {
    f.beam(s * 1.35, 1.87, cargo.hinge, s * 1.47, 0.098, cargo.lip + 0.31, 0.117, slate, 0.117, '', true)
    f.beam(s * 1.392, 1.217, -5.27, s * 1.47, 0.098, cargo.lip + 0.31, 0.077, inox, 0.077, '', true)
    f.box(s * 1.5, 0.077, (cargo.hinge + cargo.lip) / 2, 0.116, 0.174, cargo.ramp, slate)
    f.box(s * 0.66, 0.017, (cargo.hinge + cargo.lip) / 2, 0.159, 0.05, cargo.ramp, carbon)
    f.box(s * 1.286, 1.788, cargo.hinge - 0.031, 0.18, 0.18, 0.11, 0x68ffbe, 0, 0, 0, 'lit')
  }
  f.box(0, 0.012, cargo.lip + 0.11, 3.08, 0.025, 0.165, 0xc88635)
  // Nose sensor ball in its fairing.
  f.pipe(0, -0.25, 11.84, 0.85, 0.39, slate)
  nacelle(
    metal,
    0,
    -0.53,
    11.81,
    [
      [-0.42, 0.06, 0.05],
      [-0.26, 0.34, 0.28],
      [0, 0.415, 0.38],
      [0.28, 0.31, 0.29],
      [0.34, 0.19, 0.19],
    ],
    grey,
  )
  nacelle(
    glass,
    0,
    -0.53,
    11.81,
    [
      [0.34, 0.189, 0.189],
      [0.384, 0.01, 0.01],
    ],
    0x16252b,
  )
  f.box(0, 3.52, 6.43, 0.31, 0.18, 2.46, slate)
  for (const z of [-3.23, 7.6]) {
    const light = new T.Mesh(new T.SphereGeometry(0.109, 12, 8), new T.MeshBasicMaterial({ color: 0xff2010 }))
    light.position.set(0, 3.574, z)
    shell.add(light)
    strobes.push(light)
  }
  f.beam(0, 3.52, 6.4, 0, 4.22, 6.16, 0.058, carbon, 0.35)
  f.beam(0, 3.52, -2.14, 0, 4.08, -2.39, 0.06, slate, 0.21)
  for (const s of sides) {
    aerofoil(wings, b, s, false)
    aerofoil(metal, f, s, true)
    // Sponsons, retracted gear doors, side observation windows.
    nacelle(
      metal,
      s * 1.7,
      0.18,
      0,
      [
        [-4.21, 0.07, 0.07],
        [-3.3, 0.57, 0.53],
        [-2.63, 0.69, 0.69],
        [3.16, 0.7, 0.69],
        [3.97, 0.57, 0.58],
        [4.51, 0.13, 0.32],
      ],
      0x778389,
    )
    f.box(s * 1.79, -0.475, 0.54, 0.583, 0.084, 4.88, slate)
    for (let i = -2; i <= 3; i++) f.box(s * 2.39, 0.24, i, 0.035, 0.25, 0.64, slate)
    for (const i of portholes) {
      const z = cargo.hinge + ((i + 0.5) * cargo.floor) / 12
      f.beam(s * 1.9, 1.52, z, s * 1.978, 1.52, z, 0.58, slate, 0.58, '', true)
      f.beam(s * 1.93, 1.52, z, s * 1.989, 1.52, z, 0.45, 0x202c33, 0.45, '', true)
    }
    for (const x of [5.26, 10.44])
      propellers.push(engine(root, b, foil, s * x, x > 6 ? 2.54 : 2.48, x > 6 ? 5.46 : 6.16))
    const nav = new T.Mesh(
      new T.SphereGeometry(0.103, 10, 7),
      new T.MeshBasicMaterial({ color: s === 1 ? 0xff2411 : 0x25ffbf }),
    )
    nav.position.set(s * (cargo.span / 2 - 0.154), 3.64, 1.25)
    root.add(nav)
    strobes.push(nav)
  }
  // The retired port-side fittings are silhouettes only.
  for (const [z, y, w, len] of [
    [4.13, 1.34, 0.14, 1.59],
    [-2.98, 1.36, 0.24, 2.53],
  ]) {
    f.box(1.95, y, z, 0.48, 0.84, 1.05, slate)
    for (const [a, c, k, color] of [
      [0, 1, 1, carbon],
      [0, 0.27, 2.19, grey],
      [0.27, 0.49, 1.32, slate],
      [0.92, 1, 1.34, slate],
    ]) {
      const point = (u) => [2.12 + u * len, y - u * 0.49, z - 0.25 * u]
      f.beam(...point(a), ...point(c), w * k, color, w * k, '', true)
    }
  }
  for (const part of [hull, glass, metal, wings, foil, b, f]) part.flush()
  return {
    root,
    update(t, external) {
      shell.visible = external
      // A small offset decorrelates the four propeller phases.
      propellers.forEach((rotor, i) => (rotor.rotation.z = 83.2 * t + 0.492 * i))
      for (const nav of strobes) nav.scale.setScalar(t % 1.14 < 0.088 ? 1.35 : 0.65)
    },
  }
}
