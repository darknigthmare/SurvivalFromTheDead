import { quayDistance, marine } from './earth-coast.mjs'
import { terrain, ground, isStair, flights, span, gallery } from './earth-altitude.mjs'
import { sign } from './paris-street.mjs'

const sides = [-1, 1]
const concrete = 0xa59478
const iron = 0x333f40
const top = (x, z, y = 0) => [x, terrain(x, z) + y, z]
export function hillside(b) {
  // 5 m paving in the survey, 20 m outside. At the change of pitch the
  // coarse edge uses all four fine intervals so no sky leaks between meshes.
  const inside = (x, z) => Math.max(Math.abs(x), Math.abs(z)) <= 680
  function square(x, z, d) {
    const X = x + d / 2,
      Z = z + d / 2
    const dist = quayDistance(X, Z)
    if (dist < d * 0.8 && d > 1.25) {
      for (const i of [0, d / 2]) for (const j of [0, d / 2]) square(x + i, z + j, d / 2)
      return
    }
    if (marine(X, Z)) return
    const point = (u, v) => [u, Math.max(-88.2, terrain(u, v)), v]
    const corners = [
      [x, z + d],
      [x + d, z + d],
      [x + d, z],
      [x, z],
    ]
    if (d === 20 && corners.some((p) => inside(...p))) {
      const centre = point(X, Z)
      for (let j = 0; j < 4; j++) {
        const a = corners[j],
          c = corners[(j + 1) % 4]
        const pieces = inside(...a) && inside(...c) ? 4 : 1
        const at = (i) => point(a[0] + ((c[0] - a[0]) * i) / pieces, a[1] + ((c[1] - a[1]) * i) / pieces)
        for (let i = 0; i < pieces; i++)
          b.quad([at(i), at(i + 1), centre, centre], 0xfff9f0, 'paving', 4 / pieces, 2)
      }
    } else
      b.quad(
        corners.map((p) => point(...p)),
        0xfff9f0,
        'paving',
        d / 5,
        d / 5,
      )
  }
  for (let z = -1520; z < 1520; z += 20)
    for (let x = -1520; x < 1520; x += 20) {
      if (inside(x + 10, z + 10))
        for (let i = 0; i < 20; i += 5) for (let j = 0; j < 20; j += 5) square(x + i, z + j, 5)
      else square(x, z, 20)
    }
}

export function hillsideRoad(b, x, z, u, v, width, asphalt = b, measured = false) {
  if (isStair(x, z, u, v)) return
  const length = Math.hypot(u - x, v - z)
  const dx = (u - x) / length,
    dz = (v - z) / length
  const point = (d, s, up) => top(x + d * dx - s * dz, z + d * dz + s * dx, up)
  const n = Math.max(1, Math.ceil(length / 3))
  const strip = (a, c, l, r, h, color, tex = '') =>
    (width > 2 && tex === 'rough' ? asphalt : b).quad(
      [point(a, r, h), point(c, r, h), point(c, l, h), point(a, l, h)],
      color,
      tex,
      Math.max(0.15, (c - a) / 5),
      Math.max(0.15, (r - l) / 5),
    )
  for (let i = 0; i < n; i++) {
    const a = (length * i) / n,
      c = (length * (i + 1)) / n
    const l = width * 0.5
    strip(
      a - (i ? 0 : 0.32),
      c + (i === n - 1 ? 0.32 : 0),
      -l,
      l,
      width === 2 ? 0.061 : 0.082,
      width === 2 ? 0xa89889 : measured ? 0xe6e1d7 : 0x585756,
      'rough',
    )
    if (width <= 2) continue
    for (const s of sides) strip(a, c, l * s - 0.099, l * s + 0.099, 0.119, 0xd7c9b0)
  }
  if (width > 2) {
    for (let d = 1; d < length - 2; d += 6) strip(d, d + 1.79, -0.062, 0.062, 0.105, 0xe1d7bc)
  }
}

function stairs(b) {
  for (const a of flights) {
    const len = a.length / a.count
    for (let i = 0; i < a.count; i++) {
      const [x, z] = a.pt((i + 0.5) * len, 0)
      const y = terrain(x, z) + 0.065
      b.box(x, y - 0.237, z, len + 0.015, 0.475, a.width, 0xc0ad98, a.yaw, 0, 0, 'rough')
      if (i % 4 === 0) b.box(x, y + 0.008, z, 0.062, 0.012, a.width, 0xe5ca84, a.yaw)
    }
    if (a.brace)
      for (let k = 0; k < a.panels; k++) {
        const d = 0.8 + (k + 0.5) * a.run
        const [x, z] = a.pt(d, a.brace * (a.width * 0.5 + 0.065))
        const y = terrain(x, z)
        b.box(x, y - 0.15, z, a.run + 0.025, 2.78, 0.41, 0x927c65, a.yaw, 0, 0, 'rough')
        b.box(x, y + 1.24, z, a.run + 0.038, 0.144, 0.49, 0xead8b2, a.yaw, 0, 0, 'rough')
        if (k % 3 === 0) {
          const [u, v] = a.pt(d, a.brace * (a.width * 0.5 - 0.151))
          b.box(u, y + 0.64, v, 0.19, 0.174, 0.064, iron, a.yaw)
          b.box(u, y + 0.62, v, 0.204, 0.059, 0.071, 0xffcf78, a.yaw, 0, 0, 'lit')
        }
      }
    const n = Math.ceil(a.length / 1.82)
    for (const s of sides) {
      if (s === a.brace) continue
      let last
      for (let k = 0; k <= n; k++) {
        const [x, z] = a.pt((k * a.length) / n, s * (a.width * 0.5 + 0.058))
        const y = terrain(x, z)
        b.pipe(x, y + 0.5, z, 0.063, 1.08, iron)
        if (last) {
          b.beam(...last, x, y + 1, z, 0.078, 0x846737, 0.078, '', true)
          b.beam(last[0], last[1] - 0.92, last[2], x, y + 0.08, z, 0.15, concrete, 0.16)
        }
        last = [x, y + 1, z]
      }
    }
  }
}

function viaduct(b) {
  const n = 20
  for (let j = 0; j < n; j++) {
    const start = (span.length * j) / n,
      end = (span.length * (j + 1)) / n
    const at = (d, s, h) => {
      const [x, z] = span.pt(d, s)
      return [x, ground(x, z) + h, z]
    }
    for (let i = -4; i < 4; i++) {
      const l = (i * span.width) / 8,
        r = l + span.width / 8
      b.quad([at(start, r, 0.12), at(end, r, 0.12), at(end, l, 0.12), at(start, l, 0.12)], 0x656467, 'rough')
    }
    if (j % 4 <= 1)
      b.quad(
        [at(start, 0.093, 0.147), at(end, 0.093, 0.147), at(end, -0.093, 0.147), at(start, -0.093, 0.147)],
        0xdbcb94,
      )
    for (const s of sides) {
      const a = s * (span.width * 0.5 - 0.05)
      const [x, y, z] = at((start + end) / 2, a, 0)
      b.box(x, y - 1.11, z, end - start + 0.055, 2.51, 0.44, concrete, span.yaw, 0, 0, 'rough')
      b.pipe(x, y + 0.6, z, 0.11, 1.16, iron)
      if (j % 6 === 0) b.pipe(x, y + 1.21, z, 0.213, 0.17, 0xe4bb83, 'lit')
      for (const h of [0.59, 1.074]) b.beam(...at(start, a, h), ...at(end, a, h), 0.095, iron)
    }
  }
}
function tunnel(parent, b) {
  const n = 22,
    len = (gallery.length - 3.6) / n
  for (let j = 0; j < n; j++) {
    const d = 1.8 + (j + 0.5) * len
    const [X, Z] = gallery.pt(d, 0)
    const y = terrain(X, Z)
    b.box(X, y + 4.16, Z, len + 0.083, 0.66, 8.36, concrete, gallery.yaw, 0, 0, 'rough')
    if (j % 3 === 0) {
      b.box(X, y + 3.806, Z, 0.19, 0.24, 7.61, iron, gallery.yaw)
      b.box(X, y + 3.64, Z, 0.34, 0.102, 2.29, 0xffdc98, gallery.yaw, 0, 0, 'lit')
    }
    for (const s of sides) {
      const [x, z] = gallery.pt(d, s * gallery.width * 0.5)
      b.box(x, y + 1.39, z, len + 0.068, 5.1, 0.582, 0x998473, gallery.yaw, 0, 0, 'rough')
      const [x1, z1] = gallery.pt(d, s * (gallery.width * 0.5 - 0.3))
      b.box(x1, y + 1.1, z1, len + 0.014, 0.167, 0.083, 0xc88b48, gallery.yaw)
      b.box(x1, y + 4.83, z1, len + 0.014, 0.082, 0.083, iron, gallery.yaw)
      b.box(x1, y + 5.41, z1, len + 0.014, 0.082, 0.083, iron, gallery.yaw)
      b.pipe(x1, y + 4.91, z1, 0.11, 1.08, iron)
      if (j % 4 === 0) b.pipe(x1, y + 1.31, z1, 0.093, 0.19, 0xfce6ae, 'lit')
    }
  }
  for (const side of sides) {
    const [x, z] = gallery.pt(side < 0 ? 1.67 : gallery.length - 1.67, 0)
    const yaw = gallery.yaw + (side * Math.PI) / 2
    sign(
      parent,
      x,
      terrain(x, z) + 4.22,
      z,
      yaw,
      5.46,
      'ABRI ROUTIER',
      'M',
      '#155655',
      side < 0 ? 'VERS LE NORD · C' : 'VERS LE QUAI · X',
    )
  }
}
export function reliefScene(parent, b) {
  stairs(b)
  viaduct(b)
  tunnel(parent, b)
}
