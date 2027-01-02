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
  const stations = detail.fine ? 32 : 14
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
      const corner = [
        point(s * 0.88, y1 - 0.012, i === 1 ? 1.85 : end),
        point(s * 0.88, y0 - 0.012, start),
        point(s * 0.72, top - 0.045, high),
        point(s * 0.72, top - 0.045, end),
      ]
      side(s, corner, 'window', clear)
      pillar(corner[0], corner[1], 0.03, steel)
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
      beam(...point(s * 0.74, wheelY, v), ...point(s * 1.013, wheelY, v), 0.675, ink, 0.675, '', true)
      decal(
        b,
        'wheel',
        ...point(s * 1.015, wheelY, v),
        0.68,
        0.68,
        yaw + (s * Math.PI) / 2,
        burnt ? 0x998e7c : 0xe9e5e0,
      )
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
    side(
      s,
      [
        point(-0.88, baseY - 0.01, base),
        point(0.88, baseY - 0.01, base),
        point(0.72, top - 0.045, edgeV),
        point(-0.72, top - 0.045, edgeV),
      ],
      'window',
      clear,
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
    side(
      s,
      [point(-0.76, 0.22, v), point(0.76, 0.22, v), point(0.726, height, v), point(-0.726, height, v)],
      'enamel',
      tint,
    )
    panel(0, 0.34, v, 1.52, 0.185, 0.092, ink)
    panel(0, 0.435, v, 1.55, 0.041, 0.093, steel)
    if (front) decal(b, 'grille', ...point(0, 0.61, v - 0.013), 0.82, 0.198, yaw + Math.PI)
    decal(
      b,
      'plate',
      ...point(0, front ? 0.39 : 0.613, v + s * 0.054),
      0.514,
      0.116,
      yaw + (front ? Math.PI : 0),
    )
    for (const k of [-1, 1]) {
      const l = (u, y, vv) => point(u * k, y, v - s * vv)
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
