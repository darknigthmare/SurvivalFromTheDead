import * as T from 'three'
import { batch } from './world-batch.mjs'
import { lofts, finishMetal } from './cabin-finish.mjs'

const ink = 0x171f24,
  steel = 0x424e50,
  orange = 0xf87921,
  windowTint = 0x233d48

export function airdrop(plane, textures) {
  const cargo = new T.Group()
  const b = batch(cargo, textures)
  b.box(0, 0, 0, 1.3, 1.16, 1.28, 0x645c39, 0, 0, 0, 'rough')
  for (const s of [-1, 1]) {
    b.box(0.4 * s, 0, 0, 0.12, 1.2, 1.31, ink)
    b.box(0, 0, 0.4 * s, 1.32, 1.2, 0.12, ink)
  }
  for (let i = 0; i < 16; i++) {
    const a = (2 * Math.PI * i) / 16
    const point = (angle, k) => [Math.cos(angle) * k, 5.6 + 1.6 * Math.cos(k * 0.56), Math.sin(angle) * k]
    const alt = a + Math.PI / 8
    b.beam(...point(a, 3), 0, 0.6, 0, 0.036, ink)
    for (let k = 0; k < 3; k++) {
      const corners = [point(a, k), point(alt, k), point(alt, k + 1), point(a, k + 1)]
      const color = i % 4 < 2 ? 0xa35d30 : 0x544d37
      b.quad(corners, color)
      b.quad(corners.reverse(), color)
    }
  }
  b.flush()
  const other = cargo.clone()
  plane.add(cargo, other)
  return (time) => {
    const f = (time * 1.25) % 31
    cargo.position.set(-5.4 - f * 0.21, -5.4 - f * 0.92, -36 + f * 0.08)
    cargo.rotation.set(0, time * 0.33, Math.sin(time) * 0.15)
    other.position.set(6 + f * 0.044, 1.35 - f * 0.85, -46 + f * 0.17)
    other.rotation.set(0, -time * 0.18, Math.cos(time) * 0.17)
  }
}

export function rescue(city, textures) {
  const helicopter = new T.Group(),
    rotor = new T.Group(),
    tail = new T.Group()
  city.add(helicopter)
  const b = batch(helicopter, textures)
  const { box, beam, pipe } = b
  const hull = lofts(helicopter, textures.rough, 0x444546)
  const panes = lofts(helicopter, null, 0x9ba5a6)
  const silver = 0x9d9e91,
    tau = Math.PI * 2
  // Stations define z, half width, roof radius and centreline height.
  const stations = [
    [-8.28, 0.012, 0.042, 1.42],
    [-7.91, 0.132, 0.15, 1.41],
    [-6.93, 0.155, 0.182, 1.32],
    [-4.12, 0.32, 0.294, 0.98],
    [-3.14, 0.42, 0.49, 0.79],
    [-2.81, 0.68, 0.67, 0.55],
    [-2.32, 1.02, 0.92, 0.28],
    [-1.71, 1.17, 1.02, 0.18],
    [-0.34, 1.22, 1.08, 0.12],
    [1.32, 1.19, 1.1, 0.12],
    [2.12, 1.1, 1.05, 0.08],
    [2.7, 0.98, 0.92, 0.02],
    [3.24, 0.81, 0.65, -0.13],
    [3.57, 0.58, 0.41, -0.26],
    [3.74, 0.34, 0.23, -0.27],
    [3.81, 0.015, 0.013, -0.27],
  ]
  function shape(index, a, offset = 0) {
    const i = Math.min(Math.floor(index), stations.length - 2)
    const [z, w, h, y] = stations[i].map((n, k) => n + (stations[i + 1][k] - n) * (index - i))
    const term = (x) => Math.sign(x) * Math.abs(x) ** 0.72
    return [(w + offset) * term(Math.cos(a)), y + (h + offset) * term(Math.sin(a)), z]
  }
  hull.surface(32, stations.length - 1, (u, v) => shape(v * (stations.length - 1), u * tau), 0x6a7165, 2)
  hull.surface(32, 1, (u, v) => shape(6.7 + v * 0.45, u * tau, 0.014), orange)
  hull.surface(32, 1, (u, v) => shape(1.44 + v * 0.25, u * tau, 0.014), 0xffbd49)
  hull.surface(32, 1, (u, v) => shape(1.8 + v * 0.22, u * tau, 0.014), 0xd3cbb9)
  // Cockpit glazing follows the nose curve. Segment seams double as mullions.
  for (const s of [-1, 1]) {
    const pt = (i, a, r) => {
      const [x, y, z] = shape(i, a, r)
      return [x * s, y, z]
    }
    for (const [lo, hi] of [
      [8.9, 9.78],
      [9.88, 10.88],
      [10.98, 12.85],
    ]) {
      const windshield = (u, v, r = 0.022) => pt(lo + (hi - lo) * u, -0.191 + 1.71 * v, r)
      panes.surface(6, 10, (u, v) => [...windshield(u, v), 0.52 + v * 0.94], windowTint)
      for (const v of [0, 1]) {
        for (let i = 0; i < 5; i++)
          beam(...windshield(i / 5, v, 0.038), ...windshield((i + 1) / 5, v, 0.038), 0.047, ink)
        for (let i = 0; i < 7; i++)
          beam(...windshield(v, i / 7, 0.038), ...windshield(v, (i + 1) / 7, 0.038), 0.057, ink)
      }
    }
    for (let i = 0; i < 12; i++) {
      const a = i / 12,
        b = a + 1 / 12
      beam(...pt(6.3 + 6.85 * a, -0.48, 0.018), ...pt(6.3 + 6.85 * b, -0.48, 0.018), 0.072, orange)
    }
    // Skids and step.
    for (const z of [-1.4, 1.35]) {
      beam(s * 0.69, -0.61, z, s * 1.35, -1.47, z * 0.82, 0.089, silver, 0.089, '', true)
      beam(s * 0.62, -0.69, z - 0.29, s * 1.25, -1.31, z * 0.82, 0.077, ink, 0.077, '', true)
    }
    const skid = [
      [-2.52, -1.39],
      [-2.28, -1.48],
      [1.81, -1.48],
      [2.19, -1.42],
      [2.42, -1.22],
    ]
    for (let i = 1; i < skid.length; i++) {
      const p = ([z, y]) => [s * 1.35, y, z]
      beam(...p(skid[i - 1]), ...p(skid[i]), 0.115, ink, 0.115, '', true)
    }
    beam(s * 1.22, -0.96, -1.51, s * 1.22, -0.96, 1.31, 0.106, steel, 0.14)
    // Sliding door, lock bar and safety grab rails.
    box(s * 1.23, 0.09, -0.26, 0.036, 1.49, 2.1, ink)
    box(s * 1.253, 0.14, -0.27, 0.011, 1.29, 1.97, 0x0c1110)
    for (const n of [-1, 1]) {
      beam(
        s * 1.28,
        -0.45,
        -0.26 + n * 0.86,
        s * 1.28,
        0.61,
        -0.26 + n * 0.86,
        0.039,
        0xdb9124,
        0.039,
        '',
        true,
      )
      box(s * 1.27, 0.09 + n * 0.8, -0.25, 0.085, 0.065, 2.39, steel)
    }
    for (let i = 0; i < 13; i++) box(s * 1.28, -0.71, -1.36 + i * 0.173, 0.016, 0.047, 0.048, silver)
    // Twin turbine nacelles, cowl vents and exhaust collars.
    const nacelle = (u, v, offset = 0) => [
      s * (0.53 + (0.49 + offset) * Math.cos(u * tau)),
      1.28 + (0.46 + offset) * Math.sin(u * tau),
      -2.25 + 3.23 * v,
    ]
    hull.surface(20, 3, (u, v) => nacelle(u, v), steel)
    for (const v of [0, 1]) {
      hull.surface(20, 1, (u, t) => nacelle(u, v, -0.46 * t), ink)
      hull.surface(20, 1, (u, t) => nacelle(u, v + 0.03 * t, 0.018), silver)
    }
    for (let j = 0; j < 7; j++) box(s * 1.025, 1.28, -1.97 + j * 0.13, 0.09, 0.38, 0.07, ink, 0, -0.21)
    beam(s * 0.48, 1.39, -2.16, s * 0.51, 1.5, -2.72, 0.51, steel, 0.51, '', true)
    beam(s * 0.51, 1.5, -2.72, s * 0.51, 1.52, -2.8, 0.401, ink, 0.401, '', true)
    box(s * 1.24, 1.05, 1, 0.08, 0.14, 0.12, s === 1 ? 0x59ff88 : 0xff2311, 0, 0, 0, 'lit')
    beam(s * 0.68, -0.58, 2.76, s * 0.68, -0.8, 2.95, 0.265, ink, 0.265, '', true)
    beam(s * 0.68, -0.8, 2.95, s * 0.68, -0.83, 2.98, 0.214, 0xfffae7, 0.214, 'lit', true)
  }
  // Rotor transmission, swashplate and pitch links.
  pipe(0, 1.81, 0, 0.26, 1.23, ink)
  for (const y of [1.79, 1.95, 2.28, 2.43]) pipe(0, y, 0, 0.59, 0.096, steel)
  for (let i = 0; i < 6; i++)
    beam(
      Math.cos(i) * 0.27,
      1.65,
      Math.sin(i) * 0.27,
      Math.cos(i + 0.24) * 0.27,
      2.46,
      Math.sin(i + 0.24) * 0.27,
      0.06,
      silver,
      0.06,
      '',
      true,
    )
  beam(0, 1.29, -7.3, 0, 2.99, -8.25, 0.22, steel, 0.87)
  beam(0, 2.93, -8.18, 0, 3.16, -8.32, 0.22, orange, 0.89)
  beam(0, 1.49, -7.77, 0, 0.51, -8.03, 0.22, steel, 0.47)
  box(0, 1.18, -6.76, 3.49, 0.12, 0.87, steel)
  for (const s of [-1, 1]) box(s * 1.68, 1.33, -6.76, 0.08, 0.46, 0.85, orange)
  pipe(0, 3.16, -8.32, 0.14, 0.15, 0xff3411, 'lit')
  b.flush()
  finishMetal(helicopter, textures)
  hull.flush()
  panes.flush()
  const shadow = new T.Mesh(
    new T.PlaneGeometry(10.2, 15),
    new T.MeshBasicMaterial({
      map: textures.flare,
      color: 0x101923,
      transparent: true,
      opacity: 0.59,
      depthWrite: false,
    }),
  )
  city.add(shadow)
  shadow.rotation.x = -Math.PI * 0.5
  shadow.visible = false
  const rotors = batch(rotor, textures),
    rudder = batch(tail, textures)
  for (const s of [-1, 1]) {
    for (const angle of [0, Math.PI / 2]) {
      rotors.box(s * 3.48 * Math.cos(angle), 0, s * 3.48 * Math.sin(angle), 6.64, 0.065, 0.28, ink, -angle)
      rotors.box(s * 6.86 * Math.cos(angle), 0, s * 6.86 * Math.sin(angle), 0.33, 0.066, 0.29, orange, -angle)
      if (s > 0) rudder.box(0, 0, 0, 0.085, 2.5, 0.18, ink, 0, angle)
    }
  }
  rotors.flush()
  rudder.flush()
  rotor.position.set(0, 2.44, 0)
  tail.position.set(0.28, 1.76, -7.84)
  helicopter.add(rotor, tail)
  helicopter.visible = false
  return (time, extraction) => {
    shadow.visible = helicopter.visible = !!extraction
    if (!extraction) return
    const {
      exit: { x, z },
      progress,
    } = extraction
    const a = (1 - progress) ** 2
    helicopter.position.set(x + 4 * a, 4.2 + 14 * a + 0.2 * Math.sin(time * 4), z - 4.8 - 68 * a)
    helicopter.rotation.set(0.16 * a, 0.3 + 0.81 * (1 - a), 0.045 * Math.sin(time * 2.7))
    shadow.position.set(helicopter.position.x + 1.15, 0.048, helicopter.position.z + 2.35)
    shadow.rotation.z = helicopter.rotation.y
    shadow.material.opacity = 0.7 * (1 - a)
    rotor.rotation.y = time * 41
    tail.rotation.x = -time * 62
  }
}
