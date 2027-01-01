import { decal, face } from './city-detail.mjs'

const ink = 0x141819,
  steel = 0x6a7072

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
  for (let i = 1; i < sections.length; i++) {
    const [v0, w0, h0] = sections[i - 1],
      [v1, w1, h1] = sections[i]
    for (const s of [-1, 1]) {
      const row = (v, width, h) => [
        point(s * (width - 0.08), 0.24, v),
        point(s * width, h - 0.18, v),
        point(s * width, h - 0.07, v),
        point(s * (width - 0.05), h, v),
      ]
      const a = row(v0, w0, h0),
        e = row(v1, w1, h1)
      for (let k = 0; k < 3; k++) side(s, [e[k], a[k], a[k + 1], e[k + 1]], 'enamel', tint)
      edge(a[1], e[1], 0.017, steel)
    }
    face(
      b,
      [
        point(-w1 + 0.05, h1, v1),
        point(w1 - 0.05, h1, v1),
        point(w0 - 0.05, h0, v0),
        point(-w0 + 0.05, h0, v0),
      ],
      'enamel',
      tint,
    )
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
      edge(corner[0], corner[1], 0.045, steel)
      edge(corner[1], corner[2], 0.062, tint)
      edge(corner[3], corner[0], 0.064, tint)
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
      for (let j = 0; j < 7; j++) {
        const a = (j * Math.PI) / 7,
          b = ((j + 1) * Math.PI) / 7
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
    edge(point(-0.726, top - 0.045, edgeV), point(0.726, top - 0.045, edgeV), 0.044, tint)
    for (const k of [-1, 1]) {
      edge(point(k * 0.74, top - 0.045, edgeV), point(k * 0.65, top, edgeV - s * 0.08), 0.061, tint)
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
  const ridge = [
    [-0.73, top - 0.044],
    [-0.65, top],
    [0, top + 0.027],
    [0.65, top],
    [0.73, top - 0.044],
  ]
  for (let i = 1; i < ridge.length; i++) {
    const [u, y] = ridge[i - 1],
      [u2, y2] = ridge[i]
    face(
      b,
      [point(u, y, rear), point(u2, y2, rear), point(u2, y2, -0.44), point(u, y, -0.44)],
      'enamel',
      tint,
    )
  }
  if (burnt) {
    panel(0, top + 0.095, 0.45, 1.31, 0.1, 0.24, ink)
    for (const s of [-1, 1]) panel(s * 0.47, top + 0.12, 0.45, 0.32, 0.13, 0.22, 0x443831)
  }
}
