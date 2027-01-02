import { decal, face, strip } from './city-detail.mjs'
import { detail } from './smoothing.mjs'

const ink = 0x141819,
  steel = 0x6a7072

// Interpolation cubique monotone à l'œil entre les gabarits de carrosserie.
function along(rows, v) {
  let i = 1
  while (i < rows.length - 1 && rows[i][0] < v) i++
  const at = (n) => rows[Math.max(0, Math.min(rows.length - 1, n))]
  const a = at(i - 1),
    b = at(i)
  const t = Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0])))
  const slope = (n, k) => (at(n + 1)[k] - at(n - 1)[k]) / (at(n + 1)[0] - at(n - 1)[0])
  const span = b[0] - a[0]
  return [1, 2].map(
    (k) =>
      a[k] * (1 + 2 * t) * (1 - t) ** 2 +
      slope(i - 1, k) * span * t * (1 - t) ** 2 +
      b[k] * t * t * (3 - 2 * t) +
      slope(i, k) * span * t * t * (t - 1),
  )
}

// Carrosseries par sections transversales. Le volume de collision reste celui du plan.
export function car(b, { x, z, w, d, style }, random) {
  const { box, beam } = b
  const burnt = style === 2
  const estate = style === 1
  const yaw = (w > d ? Math.PI / 2 : 0) + (random() - 0.5) * 0.018 + (random() < 0.4 ? Math.PI : 0)
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw)
  const point = (u, y, v) => [x + dz * u + dx * v, y, z + dz * v - dx * u]
  const panel = (u, y, v, a, b, c, color, key = '') => box(...point(u, y, v), a, b, c, color, yaw, 0, 0, key)
  const edge = (a, b, width, tint = ink) => beam(...a, ...b, width, tint)
  const pillar = (a, b, width, tint) => beam(...a, ...b, width, tint, width, '', true)
  const clear = burnt ? 0x4b4945 : 0xbfc6cc
  const tint = burnt ? 0x444441 : estate ? 0xd4d0b9 : random() < 0.4 ? 0x6d7f89 : 0x9d4731
  const side = (s, corners, key, color) => face(b, s === 1 ? corners : corners.reverse(), key, color)
  const rear = estate ? 1.66 : 1.04
  const top = estate ? 1.51 : 1.43
  // Sous-bassement sombre, rocker, tôle et arête du capot.
  panel(0, 0.35, 0, 1.63, 0.32, 4.16, ink)
  const sections = [
    [-2.2, 0.72, 0.74],
    [-1.95, 0.915, 0.82],
    [-1.22, 0.96, 0.89],
    [0.28, 0.96, 0.93],
    [1.84, 0.93, 0.97],
    [2.18, 0.78, 0.9],
  ]
  const stations = detail.fine ? 44 : 14
  const wheelbase = 1.445,
    hub = burnt ? 0.3 : 0.335
  // Contour continu du bas de caisse au capot. Le passage de roue suit le
  // pneu, les flancs sont galbés et le capot porte une légère couronne.
  const rib = (v) => {
    const [width, h] = along(sections, v)
    const reach = 0.385 ** 2 - (Math.abs(v) - wheelbase) ** 2
    const floor = reach > 0 ? Math.max(0.24, hub + Math.sqrt(reach)) : 0.24
    const crown = 0.026 * (1 - (v / 2.3) ** 4)
    return [
      [width - 0.085, 0.24],
      [width - 0.022, 0.34],
      [width - 0.002, 0.5],
      [width, h - 0.22],
      [width - 0.012, h - 0.12],
      [width - 0.045, h - 0.045],
      [width - 0.11, h - 0.006],
      [width * 0.62, h + crown * 0.7],
      [0, h + crown],
    ].map(([u, y]) => [u, Math.max(y, floor)])
  }
  // Vitre bombée. Coins locaux : bas, bas, haut, haut, puis flèche du galbe.
  const pane = (s, [a, c, d, e], [bu, bv]) => {
    const nx = detail.fine ? 8 : 1,
      ny = detail.fine ? 5 : 1
    const at = (i, j) => {
      const t = i / nx,
        k = j / ny,
        arch = (1 - (2 * t - 1) ** 2) * (0.35 + 0.65 * (1 - (2 * k - 1) ** 2))
      const [u, y, v] = [0, 1, 2].map(
        (n) => (a[n] * (1 - t) + c[n] * t) * (1 - k) + (e[n] * (1 - t) + d[n] * t) * k,
      )
      return point(u + bu * arch, y, v + bv * arch)
    }
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++) {
        const quad = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
        const [u0, v0, u1, v1] = [i / nx, j / ny, (i + 1) / nx, (j + 1) / ny]
        if (s === 1) strip(b, quad, 'window', clear, [u0, v0, u1, v1])
        else strip(b, quad.reverse(), 'window', clear, [u0, v1, u1, v0])
      }
  }
  // Face avant et arrière cintrées en plan.
  const bow = (u) => (detail.fine ? 0.05 * (1 - Math.min(1, Math.abs(u) / 0.76) ** 2) : 0)
  // Bouclier à section ronde qui s'enroule sur les ailes.
  const bumper = (s, v, y, height, depth, half, color) => {
    const steps = detail.fine ? 16 : 4,
      folds = detail.fine ? 6 : 2
    const at = (i, j) => {
      const u = half * ((2 * i) / steps - 1),
        a = ((j / folds) * 2 - 1) * (Math.PI / 2)
      const wrap = 0.3 * Math.max(0, (Math.abs(u) - half + 0.24) / 0.24) ** 2.4
      return point(u, y + (Math.sin(a) * height) / 2, v + s * (bow(u) + Math.cos(a) * depth - wrap))
    }
    for (let i = 0; i < steps; i++)
      for (let j = 0; j < folds; j++) {
        const quad = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
        b.quad(s === 1 ? quad : quad.reverse(), color)
      }
  }
  // Pneu bombé, jante creusée, cinq branches et moyeu : rien n'est peint.
  const wheel = (s, v, y) => {
    const n = 22,
      alloy = burnt ? 0x5b5148 : 0xa9adad
    const ring = (i, r, u) => {
      const a = (i / n) * 2 * Math.PI
      const sag = Math.sin(a) < -0.9 && !burnt ? 0.985 : 1
      return point(s * u, y + Math.sin(a) * r * sag, v + Math.cos(a) * r)
    }
    const profile = [
      [0.3, 0.72, 0x17191a],
      [0.325, 0.755, 0x1d1f20],
      [0.337, 0.8, 0x232526],
      [0.337, 0.93, 0x232526],
      [0.325, 0.975, 0x1b1d1e],
      [0.285, 0.995, 0x242627],
      [0.222, 0.985, 0x1a1c1d],
      [0.216, 0.995, alloy],
      [0.2, 0.985, alloy],
      [0.192, 0.9, 0x2d3031],
      [0.04, 0.885, 0x232627],
    ]
    for (let k = 1; k < profile.length; k++)
      for (let i = 0; i < n; i++) {
        const [r0, u0] = profile[k - 1],
          [r1, u1, color] = profile[k]
        const quad = [ring(i, r0, u0), ring(i + 1, r0, u0), ring(i + 1, r1, u1), ring(i, r1, u1)]
        b.quad(s === 1 ? quad.reverse() : quad, color)
      }
    const disc = (r, u, color) => {
      for (let i = 0; i < n; i += 2) {
        const quad = [point(s * u, y, v), ring(i, r, u), ring(i + 1, r, u), ring(i + 2, r, u)]
        b.quad(s === 1 ? quad.reverse() : quad, color)
      }
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * 2 * Math.PI + v
      const at = (r, w, u) => point(s * u, y + Math.sin(a) * r + Math.cos(a) * w, v + Math.cos(a) * r - Math.sin(a) * w)
      const spoke = [at(0.04, -0.034, 0.975), at(0.2, -0.024, 0.965), at(0.2, 0.024, 0.965), at(0.04, 0.034, 0.975)]
      b.quad(s === 1 ? spoke.slice().reverse() : spoke, alloy)
      for (const w of [-1, 1]) {
        const wall = [at(0.04, 0.034 * w, 0.975), at(0.2, 0.024 * w, 0.965), at(0.2, 0.024 * w, 0.9), at(0.04, 0.034 * w, 0.9)]
        b.quad(s * w === 1 ? wall.reverse() : wall, 0x6c7072)
      }
    }
    disc(0.056, 0.985, burnt ? 0x40392f : 0x7b8082)
  }
  let before = rib(-2.2)
  for (let i = 1; i <= stations; i++) {
    const v0 = -2.2 + (4.38 * (i - 1)) / stations,
      v1 = -2.2 + (4.38 * i) / stations
    const after = rib(v1)
    for (const s of [-1, 1]) {
      for (let k = 1; k < after.length; k++) {
        const quad = [
          point(s * after[k - 1][0], after[k - 1][1], v1),
          point(s * before[k - 1][0], before[k - 1][1], v0),
          point(s * before[k][0], before[k][1], v0),
          point(s * after[k][0], after[k][1], v1),
        ]
        // Une bande écrasée dans le passage de roue n'a aucune surface.
        if (after[k][1] - after[k - 1][1] + before[k][1] - before[k - 1][1] < 1e-4 && k < 5) continue
        // L'ordre des sommets s'inverse à gauche, la hauteur du motif aussi.
        const low = (k - 1) / (after.length - 1),
          high = k / (after.length - 1)
        const from = 1 - i / stations,
          to = 1 - (i - 1) / stations
        if (s === 1) strip(b, quad, 'enamel', tint, [from, low, to, high])
        else strip(b, quad.reverse(), 'enamel', tint, [from, high, to, low])
      }
      edge(
        point(s * (before[3][0] + 0.001), before[3][1], v0),
        point(s * (after[3][0] + 0.001), after[3][1], v1),
        0.013,
        steel,
      )
    }
    before = after
  }
  for (const s of [-1, 1]) {
    // Colonne centrale, porte arrière, rétroviseurs et bas de caisse.
    const windows = [
      [-1.22, -0.44, 0.24, 0.89, 0.92],
      [0.32, 0.32, rear, 0.92, 0.97],
    ]
    for (const [i, [start, high, end, y0, y1]] of windows.entries()) {
      const local = [
        [s * 0.88, y1 - 0.012, i === 1 ? 1.85 : end],
        [s * 0.88, y0 - 0.012, start],
        [s * 0.72, top - 0.045, high],
        [s * 0.72, top - 0.045, end],
      ]
      const corner = local.map((c) => point(...c))
      pane(s, local, [s * 0.022, 0])
      pillar(corner[0], corner[1], 0.022, ink)
      pillar(corner[1], corner[2], 0.054, tint)
      pillar(corner[3], corner[0], 0.056, tint)
    }
    side(
      s,
      [
        point(s * 0.88, 0.928, 0.32),
        point(s * 0.88, 0.913, 0.24),
        point(s * 0.72, top - 0.038, 0.24),
        point(s * 0.72, top - 0.038, 0.32),
      ],
      'enamel',
      ink,
    )
    edge(point(0.96 * s, 0.3, 0.28), point(0.965 * s, 0.87, 0.28), 0.018)
    edge(point(s * 0.96, 0.31, -1), point(s * 0.96, 0.31, 1), 0.072)
    panel(s * 0.97, 0.785, 0.02, 0.036, 0.04, 0.18, steel)
    panel(s * 0.96, 0.815, 1.15, 0.036, 0.04, 0.18, steel)
    panel(s * 0.933, 0.962, -0.895, 0.21, 0.115, 0.145, tint)
    panel(s * 0.935, 0.965, -0.821, 0.155, 0.076, 0.02, steel)
    if (estate) edge(point(0.65 * s, top + 0.035, -0.23), point(0.65 * s, top + 0.035, 1.45), 0.06, ink)
    // Pneus crevés et jantes embouties.
    for (const k of [-1, 1]) {
      const v = k * 1.445
      const wheelY = burnt ? 0.3 : 0.335
      if (detail.fine) wheel(s, v, wheelY)
      else {
        beam(...point(s * 0.74, wheelY, v), ...point(s * 1.013, wheelY, v), 0.675, ink, 0.675, '', true)
        decal(b, 'wheel', ...point(s * 1.015, wheelY, v), 0.68, 0.68, yaw + (s * Math.PI) / 2, burnt ? 0x998e7c : 0xe9e5e0)
      }
      const steps = detail.fine ? 18 : 7
      for (let j = 0; j < steps; j++) {
        const a = (j * Math.PI) / steps,
          b = ((j + 1) * Math.PI) / steps
        const arc = (angle, r) => point(s * 0.968, wheelY + Math.sin(angle) * r, v + Math.cos(angle) * r)
        side(s, [arc(a, 0.33), arc(b, 0.33), arc(b, 0.383), arc(a, 0.383)], 'enamel', ink)
      }
    }
  }
  // Pavillon bombé, pare-brise incliné et déflecteurs.
  for (const s of [-1, 1]) {
    const base = s > 0 ? 1.85 : -1.22,
      edgeV = s > 0 ? rear : -0.44
    const baseY = s > 0 ? 0.97 : 0.89
    pane(
      s,
      [
        [-0.88, baseY - 0.01, base],
        [0.88, baseY - 0.01, base],
        [0.72, top - 0.045, edgeV],
        [-0.72, top - 0.045, edgeV],
      ],
      [0, s * 0.085],
    )
    pillar(point(-0.726, top - 0.045, edgeV), point(0.726, top - 0.045, edgeV), 0.044, tint)
    for (const k of [-1, 1]) {
      edge(
        point(k * 0.1, baseY + 0.012, base - 0.023 * s),
        point(k * 0.69, baseY + 0.054, base - 0.068 * s),
        0.021,
      )
    }
    const front = s === -1
    const v = s * (front ? 2.206 : 2.186),
      height = front ? 0.74 : 0.89
    const facets = detail.fine ? 12 : 1
    for (let i = 0; i < facets; i++) {
      const [u0, u1] = [i, i + 1].map((n) => (2 * n) / facets - 1)
      const quad = [
        [u0 * 0.76, 0.22],
        [u1 * 0.76, 0.22],
        [u1 * 0.726, height],
        [u0 * 0.726, height],
      ].map(([u, y]) => point(u, y, v + s * bow(u)))
      const from = i / facets,
        to = (i + 1) / facets
      if (s === 1) strip(b, quad, 'enamel', tint, [from, 0, to, 1])
      else strip(b, quad.reverse(), 'enamel', tint, [from, 1, to, 0])
    }
    bumper(s, v, 0.34, 0.2, 0.052, 0.93, ink)
    bumper(s, v, 0.435, 0.035, 0.06, 0.935, steel)
    if (front) decal(b, 'grille', ...point(0, 0.61, v - 0.013 - bow(0)), 0.82, 0.198, yaw + Math.PI)
    decal(
      b,
      'plate',
      ...point(0, front ? 0.39 : 0.613, v + s * (bow(0) + (front ? 0.066 : 0.02))),
      0.514,
      0.116,
      yaw + (front ? Math.PI : 0),
    )
    for (const k of [-1, 1]) {
      const l = (u, y, vv) => point(u * k, y, v - s * (vv - bow(u) - (detail.fine ? 0.008 : 0)))
      const lh = front ? 0.689 : 0.813
      const verts = [
        l(0.389, lh - 0.18, -0.019),
        l(0.809, lh - 0.165, 0.024),
        l(0.805, lh, 0.063),
        l(0.39, lh, -0.025),
      ]
      side(s * k, verts, front ? 'front' : 'rear', burnt ? 0x48433f : 0xf9ead9)
    }
  }
  // Pavillon galbé dans les deux sens, raccordé aux montants.
  const across = detail.fine ? 12 : 5,
    length = detail.fine ? 8 : 3
  const roof = (i, j) => {
    const u = (2 * i) / across - 1,
      t = (2 * j) / length - 1
    const y = top + 0.027 * (1 - u * u) - 0.046 * Math.max(Math.abs(u) ** 7, Math.abs(t) ** 7)
    return point(u * 0.745, y, -0.45 + ((t + 1) / 2) * (rear + 0.46))
  }
  for (let i = 0; i < across; i++)
    for (let j = 0; j < length; j++)
      strip(b, [roof(i, j + 1), roof(i + 1, j + 1), roof(i + 1, j), roof(i, j)], 'enamel', tint, [
        i / across,
        1 - (j + 1) / length,
        (i + 1) / across,
        1 - j / length,
      ])
  if (burnt) {
    panel(0, top + 0.095, 0.45, 1.31, 0.1, 0.24, ink)
    for (const s of [-1, 1]) panel(s * 0.47, top + 0.12, 0.45, 0.32, 0.13, 0.22, 0x443831)
  }
}
