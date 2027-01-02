import * as T from 'three'
import { Surface, nylon, surfaceMap } from './models-surface.mjs'

let cloth
export function fieldGloveMaterial() {
  if (cloth) return cloth
  const loader = typeof document === 'undefined' ? null : new T.TextureLoader()
  const normal = loader?.load(new URL('./art/fabric-07-normal.webp', import.meta.url).href) ?? null
  const arm = loader?.load(new URL('./art/fabric-07-arm.webp', import.meta.url).href) ?? null
  for (const tex of [normal, arm])
    if (tex) {
      tex.wrapS = tex.wrapT = T.RepeatWrapping
      tex.repeat.set(1.7, 1.7)
      tex.anisotropy = 4
      tex.name = 'Gants · Fabric Pattern 07 ' + (tex === normal ? 'OpenGL' : 'ARM')
    }
  cloth = new T.MeshStandardMaterial({
    vertexColors: true,
    map: surfaceMap(),
    normalMap: normal,
    normalScale: new T.Vector2(0.45, 0.45),
    color: new T.Color(1.94, 1.98, 2.1),
    aoMap: arm,
    roughnessMap: arm,
    metalnessMap: arm,
    metalness: 0,
    roughness: 0.93,
    fog: false,
  })
  return cloth
}

// Sections of a gloved finger. The guide vector stays perpendicular to the
// plane of flexion, so the cross section cannot flip around a curved joint.
const lining = 0x424139,
  gusset = 0x292b27,
  welt = 0x837959
function digit(g, profile, guide, shade = lining) {
  const axis = new T.Vector3(...guide).normalize()
  const rows = profile.map(([x, y, z, r], i) => {
    const a = profile[Math.max(0, i - 1)],
      b = profile[Math.min(profile.length - 1, i + 1)]
    const tangent = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize()
    const out = new T.Vector3().crossVectors(axis, tangent).normalize()
    const side = new T.Vector3().crossVectors(tangent, out).normalize()
    return { center: new T.Vector3(x, y, z), side, out, r }
  })
  const at = (row, u, offset = 0) => {
    const a = u * Math.PI * 2
    const radius = row.r + offset
    return row.center
      .clone()
      .addScaledVector(row.side, Math.cos(a) * radius * 0.91)
      .addScaledVector(row.out, Math.sin(a) * radius)
      .toArray()
  }
  g.sweep(shade, rows, 12, (row, u, i) => {
    const p = at(row, u)
    p.uv = [u, i / (rows.length - 1)]
    p.shade = (i === 3 || i === 7 ? 0.72 : 1) * (1 - 0.32 * Math.sin(Math.PI * u * 2) ** 4)
    return p
  })
  for (const u of [0.035, 0.465]) {
    for (let j = 1; j < rows.length - 2; j++) {
      const a = at(rows[j], u),
        b = at(rows[j + 1], u)
      g.tube(gusset, a, b, 0.00104, 5)
      if (j % 2) g.tube(welt, at(rows[j], u, 0.00086), at(rows[j + 1], u, 0.00086), 0.00042, 4)
    }
  }
}

export function supportDigits(g, z) {
  const starts = [g.vertices.length]
  digit(
    g,
    [
      [-0.073, -0.064, z + 0.018, 0.019],
      [-0.067, -0.047, z + 0.03, 0.021],
      [-0.06, -0.032, z + 0.041, 0.019],
      [-0.056, -0.024, z + 0.046, 0.016],
      [-0.054, -0.018, z + 0.051, 0.0165],
      [-0.049, -0.007, z + 0.057, 0.015],
      [-0.043, 0.001, z + 0.061, 0.012],
      [-0.039, 0.005, z + 0.063, 0.008],
      [-0.037, 0.007, z + 0.064, 0.003],
    ],
    [0, -0.55, 0.84],
  )
  for (let i = 0; i < 4; i++) {
    starts.push(g.vertices.length)
    const p = z + 0.035 - i * 0.023
    const w = [0.9, 1, 1, 0.96][i],
      reach = [0.79, 0.93, 1, 0.95][i]
    const profile = [
      [-0.056, -0.065, 0.014],
      [-0.039, -0.074, 0.0135],
      [-0.017, -0.078, 0.0125],
      [-0.011, -0.078, 0.0114],
      [-0.007, -0.078, 0.0126],
      [0.013, -0.076, 0.012],
      [0.025, -0.071, 0.0119],
      [0.03, -0.068, 0.0109],
      [0.036, -0.062, 0.0118],
      [0.042, -0.05, 0.011],
      [0.043, -0.041, 0.0103],
      [0.042, -0.034, 0.0081],
      [0.041, -0.031, 0.003],
    ].map(([x, y, r]) => [-0.056 + (x + 0.056) * reach, y - (1 - reach) * 0.038, p, r * w])
    digit(g, profile, [0, 0, 1], i % 2 ? 0x575041 : 0x514d40)
  }
  starts.push(g.vertices.length)
  return starts
}

export function firingDigits(g) {
  // Reinforced back, thumb opposite the other fingers and a separate index.
  for (let i = 0; i < 4; i++) {
    const y = -0.058 - i * 0.021
    const x = [0.061, 0.066, 0.067, 0.062][i]
    const z = 0.087 + i * 0.003
    g.oval(gusset, x, y, z, 0.021, 0.02, 0.038, 14)
    // Raised protection with recessed seams across the back of each joint.
    for (let n = 0; n < 3; n++) {
      const depth = z - 0.008 + n * 0.006
      g.tube(0x585445, [x + 0.0087, y - 0.006, depth], [x + 0.0095, y + 0.006, depth - 0.001], 0.00115, 6)
    }
    for (let n = 0; n < 5; n++) {
      const d = n * 0.006
      const edge = [x + 0.009 - Math.max(0, d - 0.012) * 0.46, y - 0.009, z + 0.007 + d]
      g.tube(welt, edge, [edge[0] - 0.0008, edge[1], edge[2] + 0.0035], 0.00069, 4)
    }
  }
  digit(
    g,
    [
      [0.034, -0.074, 0.134, 0.017],
      [0.02, -0.061, 0.132, 0.018],
      [-0.006, -0.051, 0.122, 0.016],
      [-0.024, -0.05, 0.115, 0.014],
      [-0.035, -0.054, 0.102, 0.014],
      [-0.04, -0.059, 0.082, 0.01],
      [-0.04, -0.06, 0.076, 0.003],
    ],
    [0, 1, 0],
  )
  for (let i = 0; i < 3; i++) {
    const y = -0.082 - i * 0.023
    digit(
      g,
      [
        [0.054, y, 0.094, 0.013],
        [0.05, y, 0.076, 0.0125],
        [0.037, y, 0.062, 0.012],
        [0.018, y, 0.059, 0.011],
        [0.011, y, 0.057, 0.0118],
        [-0.011, y, 0.057, 0.011],
        [-0.023, y, 0.062, 0.011],
        [-0.029, y, 0.069, 0.0097],
        [-0.03, y, 0.081, 0.009],
        [-0.028, y, 0.086, 0.004],
      ],
      [0, 1, 0],
    )
  }
  const start = g.vertices.length
  digit(
    g,
    [
      [0.06, -0.062, 0.096, 0.014],
      [0.056, -0.059, 0.075, 0.013],
      [0.043, -0.056, 0.058, 0.012],
      [0.043, -0.056, 0.053, 0.011],
      [0.043, -0.056, 0.049, 0.012],
      [0.042, -0.056, 0.032, 0.0115],
      [0.04, -0.057, 0.024, 0.011],
      [0.039, -0.057, 0.019, 0.01],
      [0.038, -0.057, 0.013, 0.011],
      [0.036, -0.057, 0.006, 0.009],
      [0.035, -0.057, 0.002, 0.003],
    ],
    [0, 1, 0],
  )
  return start
}

// The index rests alongside the receiver while the player is moving.
// Only the two distal sections flex. The proximal one stays on the fist.
export function animateIndex(mesh, start) {
  const geo = mesh.geometry,
    rest = geo.attributes.position
  const bend = new T.BufferAttribute(new Float32Array(rest.count * 3), 3)
  for (let k = start; k < geo.index.count; k++) {
    const i = geo.index.getX(k),
      z = rest.getZ(i)
    const t = T.MathUtils.smoothstep(0.058 - z, 0, 0.057)
    bend.setXYZ(i, -0.034 * t, -0.006 * t, 0.017 * t * t)
  }
  bend.name = 'flexion'
  geo.morphTargetsRelative = true
  geo.morphAttributes.position = [bend]
  mesh.updateMorphTargets()
}

// Three movable segments turn around their own pivots under the canopy.
export function flightGrip(side) {
  const root = new T.Group(),
    palm = new Surface(nylon)
  const wrist = [0, -0.01, 0.026]
  palm.sleeve(
    0x787057,
    wrist,
    [side * 0.132, -0.208, 0.263],
    [
      [0, 0.042],
      [0.1, 0.048, 0.045],
      [0.14, 0.055, 0.05],
      [0.21, 0.051],
      [0.24, 0.059, 0.01],
      [0.28, 0.054],
      [0.49, 0.062, 0.055],
      [0.56, 0.075, 0.078],
      [0.63, 0.068, 0.075],
      [1, 0.082],
    ],
    18,
  )
  palm.tube(gusset, wrist, [side * 0.022, -0.043, 0.065], 0.049, 18, 0.056)
  palm.oval(lining, 0, 0, -0.013, 0.105, 0.066, 0.12, 18)
  palm.oval(gusset, 0, 0.021, -0.025, 0.081, 0.026, 0.073, 14)
  for (const s of [-1, 1])
    for (let i = 0; i < 8; i++) {
      palm.tube(
        welt,
        [s * 0.033, 0.027, -0.045 + i * 0.006],
        [s * 0.033, 0.027, -0.041 + i * 0.006],
        0.00072,
        4,
      )
    }
  const mesh = new T.Mesh(palm.build(), fieldGloveMaterial())
  mesh.name = 'Poignet HALO'
  root.add(mesh)
  // Two extra draw calls per closed hand. The target uses the same continuous
  // surface; base, middle and tip have different accumulated flexion.
  const fingers = new Surface(nylon)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.022 * side,
      len = [0.087, 0.095, 0.086, 0.072][i]
    fingers.oval(gusset, x, 0.018, -0.044, 0.022, 0.021, 0.032, 10)
    const r = [0.012, 0.0116, 0.0112, 0.0099][i]
    digit(
      fingers,
      [0, 0.08, 0.28, 0.37, 0.45, 0.6, 0.67, 0.72, 0.81, 0.9, 0.962, 1].map((s, j) => [
        x * (1 + 0.48 * s),
        -0.003 + 0.005 * Math.sin(s * 3),
        -0.041 - len * s,
        r * [1.1, 1, 0.99, 0.92, 1, 0.92, 0.89, 0.82, 0.92, 0.88, 0.61, 0.21][j],
      ]),
      [1, 0, 0],
    )
  }
  const first = fingers.vertices.length
  digit(
    fingers,
    [
      [0, 0, 0, 0.021],
      [-side * 0.033, -0.006, -0.016, 0.02],
      [-side * 0.046, -0.009, -0.025, 0.017],
      [-side * 0.054, -0.013, -0.031, 0.015],
      [-side * 0.059, -0.014, -0.04, 0.015],
      [-side * 0.068, -0.014, -0.053, 0.014],
      [-side * 0.072, -0.013, -0.063, 0.01],
      [-side * 0.072, -0.013, -0.067, 0.003],
    ],
    [0, 1, 0],
  )
  const geo = fingers.build(),
    rest = geo.attributes.position
  const base = geo.index.getX(first)
  const curl = new T.BufferAttribute(new Float32Array(rest.count * 3), 3)
  const v = new T.Vector3()
  for (let i = 0; i < rest.count; i++) {
    v.fromBufferAttribute(rest, i)
    if (i >= base) {
      const t = T.MathUtils.smoothstep(-v.z, 0.009, 0.067)
      v.x += side * 0.056 * t
      v.y -= 0.036 * t
    } else {
      for (const [z, angle] of [
        [-0.102, -0.83],
        [-0.075, -1.27],
        [-0.046, -0.83],
      ]) {
        const a = angle * T.MathUtils.smoothstep(z - v.z, -0.009, 0.012)
        const y = v.y,
          f = v.z - z
        v.y = y * Math.cos(a) - f * Math.sin(a)
        v.z = z + y * Math.sin(a) + f * Math.cos(a)
      }
    }
    curl.setXYZ(i, v.x - rest.getX(i), v.y - rest.getY(i), v.z - rest.getZ(i))
  }
  geo.morphTargetsRelative = true
  geo.morphAttributes.position = [curl]
  const hand = new T.Mesh(geo, fieldGloveMaterial())
  hand.name = 'Doigts HALO'
  root.add(hand)
  const line = new Surface(nylon)
  line.tube(0xc39941, [-0.055, -0.032, -0.059], [0.055, -0.032, -0.059], 0.008, 10)
  for (const s of [-1, 1])
    line.tube(0x39362e, [s * 0.052, -0.032, -0.059], [s * 0.021, -0.046, -0.141], 0.004, 7)
  const toggle = new T.Mesh(line.build(), fieldGloveMaterial())
  toggle.name = 'Commande de frein'
  root.add(toggle)
  root.userData.hold = (k) => {
    hand.morphTargetInfluences[0] = T.MathUtils.smoothstep(k, 0.05, 0.84)
    toggle.visible = k > 0.08
    toggle.scale.setScalar(T.MathUtils.smoothstep(k, 0.08, 0.48))
  }
  return root
}
