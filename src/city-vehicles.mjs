import { Color } from 'three'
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
  const stations = detail.fine ? 40 : 14
  const wheelbase = 1.445,
    hub = burnt ? 0.3 : 0.335
  // Contour continu du bas de caisse au capot. Le passage de roue suit le
  // pneu, les flancs sont galbés et le capot porte une légère couronne.
  const rib = (v) => {
    const [width, h] = along(sections, v)
    const reach = 0.385 ** 2 - (Math.abs(v) - wheelbase) ** 2
    const floor = reach > 0 ? Math.max(0.24, hub + Math.sqrt(reach)) : 0.24
    const crown = 0.034 * (1 - (v / 2.3) ** 4)
    // Ailes gonflées autour des roues, taille creusée sous la ligne de caisse.
    const flare = 0.026 * Math.exp(-(((Math.abs(v) - wheelbase) / 0.4) ** 2))
    return [
      [width - 0.1, 0.235],
      [width - 0.034 + flare, 0.3],
      [width - 0.012 + flare, 0.42],
      [width - 0.022 + flare * 1.1, 0.56],
      [width - 0.004 + flare * 0.9, h - 0.2],
      [width + 0.004 + flare * 0.5, h - 0.155],
      [width - 0.014 + flare * 0.2, h - 0.09],
      [width - 0.05, h - 0.03],
      [width - 0.105, h - 0.004],
      [width * 0.66, h + crown * 0.62],
      [width * 0.33, h + crown * 0.94],
      [0, h + crown],
    ].map(([u, y]) => [u, Math.max(y, floor)])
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
  // Rétroviseur : coque ronde, pied et miroir en retrait.
  const mirror = (s) => {
    const n = detail.fine ? 10 : 5,
      m = detail.fine ? 5 : 2
    const at = (i, j) => {
      const a = (i / n) * 2 * Math.PI,
        r = Math.sin(((j / m) * Math.PI) / 2) ** 0.7
      return point(s * (0.965 + 0.085 * r * Math.cos(a)), 0.985 + 0.062 * r * Math.sin(a), -0.83 - 0.085 * Math.cos(((j / m) * Math.PI) / 2))
    }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const quad = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]
        b.quad(s === 1 ? quad : quad.reverse(), tint)
      }
    for (let i = 0; i < n; i++) {
      const quad = [point(s * 0.965, 0.985, -0.836), at(i, m), at(i + 1, m), at(i + 1, m)]
      b.quad(s === 1 ? quad.reverse() : quad, steel)
    }
    edge(point(s * 0.86, 0.94, -0.86), point(s * 0.95, 0.965, -0.86), 0.04, ink)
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
        if (after[k][1] - after[k - 1][1] + before[k][1] - before[k - 1][1] < 1e-4 && k < 6) continue
        // L'ordre des sommets s'inverse à gauche, la hauteur du motif aussi.
        const low = (k - 1) / (after.length - 1),
          high = k / (after.length - 1)
        const from = 1 - i / stations,
          to = 1 - (i - 1) / stations
        if (s === 1) strip(b, quad, 'enamel', tint, [from, low, to, high])
        else strip(b, quad.reverse(), 'enamel', tint, [from, high, to, low])
      }
    }
    before = after
  }
  for (const s of [-1, 1]) {
    // Joints de portes, de capot et de malle : ils suivent le galbe de la tôle.
    const gap = new Color(tint).multiplyScalar(0.16).getHex()
    const seam = (v, from = 1, to = 7) => {
      const r = rib(v)
      for (let k = from; k < to; k++) edge(point(s * (r[k][0] + 0.001), r[k][1], v), point(s * (r[k + 1][0] + 0.001), r[k + 1][1], v), 0.006, gap)
    }
    if (detail.fine) {
      seam(-0.94, 2)
      seam(0.28)
      seam(rear > 1.5 ? 1.02 : 1.04, 5)
      for (const [from, to, n] of [
        [-2.02, -1.26, 7],
        [1.9, 2.14, 3],
      ]) {
        let last
        for (let i = 0; i <= n; i++) {
          const v = from + ((to - from) * i) / n,
            r = rib(v)
          const at = point(s * r[8][0], r[8][1] + 0.001, v)
          if (last) edge(last, at, 0.006, gap)
          last = at
        }
      }
    } else edge(point(0.96 * s, 0.3, 0.28), point(0.965 * s, 0.87, 0.28), 0.018)
    edge(point(s * 0.96, 0.31, -1), point(s * 0.96, 0.31, 1), 0.072)
    for (const v of [0.1, 0.9]) {
      const [u, y] = rib(v)[5]
      panel(s * (u + 0.004), y + 0.012, v, 0.03, 0.032, 0.17, steel)
    }
    mirror(s)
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
  // Habitacle d'une seule peau : pare-brise, montants, vitres et pavillon
  // partagent les mêmes courbes, donc aucun raccord anguleux.
  const roofline = estate
    ? [[-1.25, 0.9, 0.85], [-0.84, 1.18, 0.865], [-0.42, top - 0.035, 0.875], [0, top, 0.88], [0.9, top + 0.005, 0.88], [1.6, top - 0.05, 0.87], [1.8, 1.24, 0.85], [1.92, 0.97, 0.82]]
    : [[-1.25, 0.9, 0.85], [-0.84, 1.16, 0.865], [-0.42, top - 0.04, 0.875], [-0.05, top, 0.88], [0.45, top - 0.004, 0.88], [1.0, top - 0.075, 0.875], [1.44, 1.19, 0.86], [1.87, 0.975, 0.81]]
  const first = roofline[0][0],
    last = roofline.at(-1)[0]
  const belt = (v) => along(sections, v)[1] - 0.012
  const RAIL = detail.fine ? 5 : 2,
    TOP = detail.fine ? 7 : 3
  const shell = (v) => {
    const [h, w] = along(roofline, v)
    const low = belt(v),
      tall = Math.max(0.001, h - low)
    const railY = low + tall * 0.86,
      railU = w - 0.155 * Math.min(1, tall / 0.5)
    const out = []
    for (let k = 0; k <= RAIL; k++) {
      const t = k / RAIL
      out.push([w + (railU - w) * t ** 1.25, low + (railY - low) * t])
    }
    for (let k = 1; k <= TOP; k++) {
      const t = k / TOP
      const a = (t * Math.PI) / 2
      out.push([railU * Math.cos(a) ** 0.8, railY + (h - railY) * Math.sin(a) ** 0.75])
    }
    return out
  }
  // Stations serrées là où la courbe tourne, et posées sur les montants.
  const marks = [first, -0.42, 0.24, 0.32, estate ? 1.0 : 1.02, estate ? 1.08 : 1.1, rear + (estate ? -0.02 : 0.02), last]
  const stops = []
  const fineness = detail.fine ? [9, 4, 1, 5, 1, 4, 7] : [2, 1, 1, 1, 1, 1, 2]
  marks.sort((a, c) => a - c)
  for (let i = 1; i < marks.length; i++)
    for (let n = 0; n < fineness[i - 1]; n++) stops.push(marks[i - 1] + ((marks[i] - marks[i - 1]) * n) / fineness[i - 1])
  stops.push(last)
  const windscreen = -0.42,
    hatch = estate ? 1.62 : 1.04
  for (let i = 1; i < stops.length; i++) {
    const [v0, v1] = [stops[i - 1], stops[i]]
    const a = shell(v0),
      c = shell(v1)
    const mid = (v0 + v1) / 2
    for (const s of [-1, 1])
      for (let k = 1; k < a.length; k++) {
        const quad = [
          point(s * c[k - 1][0], c[k - 1][1], v1),
          point(s * a[k - 1][0], a[k - 1][1], v0),
          point(s * a[k][0], a[k][1], v0),
          point(s * c[k][0], c[k][1], v1),
        ]
        const sideways = k <= RAIL
        const post = (mid > 0.24 && mid < 0.32) || (mid > marks[4] && mid < marks[5])
        const glazed = sideways
          ? k < RAIL && !post && mid > -1.16 && mid < last - (estate ? 0.26 : 0.34)
          : k > RAIL + 1 && (mid < windscreen || mid > hatch)
        const key = glazed ? 'window' : 'enamel',
          color = glazed ? clear : post && k < RAIL ? ink : tint
        const span = [(v0 - first) / (last - first), (v1 - first) / (last - first)]
        const across = [(k - 1) / (a.length - 1), k / (a.length - 1)]
        if (s === 1) strip(b, quad, key, color, [1 - span[1], across[0], 1 - span[0], across[1]])
        else strip(b, quad.reverse(), key, color, [1 - span[1], across[1], 1 - span[0], across[0]])
        // Joint de caoutchouc entre la vitre et la tôle.
        if (detail.fine && sideways && k === RAIL - 1 && glazed)
          edge(point(s * (a[k][0] + 0.002), a[k][1], v0), point(s * (c[k][0] + 0.002), c[k][1], v1), 0.012)
        if (detail.fine && sideways && k === 1 && glazed)
          edge(point(s * (a[0][0] + 0.003), a[0][1] + 0.012, v0), point(s * (c[0][0] + 0.003), c[0][1] + 0.012, v1), 0.016, steel)
      }
  }
  // Volume caché sous la peau : il porte l'ombre du toit.
  panel(0, top - 0.33, (rear - 0.5) / 2, 1.2, 0.36, rear + 0.1, ink)
  if (detail.fine) {
    // Joints du pare-brise et de la lunette.
    for (const v of [stops.find((v) => v >= windscreen - 1e-6), stops.find((v) => v >= hatch - 1e-6)]) {
      const row = shell(v)
      for (const s of [-1, 1])
        for (let k = RAIL + 2; k < row.length; k++)
          edge(point(s * row[k - 1][0], row[k - 1][1] + 0.002, v), point(s * row[k][0], row[k][1] + 0.002, v), 0.013)
    }
    // Essuie-glaces posés sur le pare-brise, antenne et échappement.
    for (const [u, lean] of [
      [-0.62, 0.5],
      [0.02, 0.56],
    ]) {
      const at = (t) => {
        const v = -1.17 + 0.16 * t,
          x0 = u + lean * t
        const row = shell(v)
        let y = row.at(-1)[1]
        for (let k = RAIL + 1; k < row.length; k++)
          if (row[k][0] <= Math.abs(x0)) {
            const [u0, y0] = row[k - 1],
              [u1, y1] = row[k]
            y = y0 + ((y1 - y0) * (u0 - Math.abs(x0))) / (u0 - u1 || 1)
            break
          }
        return point(x0, y + 0.014, v)
      }
      edge(at(0), at(1), 0.016)
    }
    if (!burnt) edge(point(0.66, top - 0.09, -0.34), point(0.5, top + 0.012, 0.3), 0.01, steel)
    beam(...point(-0.5, 0.27, 2.0), ...point(-0.5, 0.265, 2.2), 0.055, 0x4b4742, 0.055, '', true)
  }
  if (burnt) {
    panel(0, top + 0.095, 0.45, 1.31, 0.1, 0.24, ink)
    for (const s of [-1, 1]) panel(s * 0.47, top + 0.12, 0.45, 0.32, 0.13, 0.22, 0x443831)
  }
}
