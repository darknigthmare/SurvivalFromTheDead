import { Forge, M, along, matter, steps } from './forge.mjs'

// Ateliers par famille. Repère commun : avant vers -z, sol à y = 0, mètres.
// L, W, H : longueur, largeur, hauteur hors tout. E : empattement. R : roue.

const SHAPES = {
  city: { cowl: 0.19, front: 0.37, back: 0.87, rear: 0.975, hood: 0.66, belt: 0.64, nose: 0.52 },
  hatch: { cowl: 0.25, front: 0.43, back: 0.84, rear: 0.97, hood: 0.65, belt: 0.64, nose: 0.5 },
  sedan: { cowl: 0.28, front: 0.45, back: 0.71, rear: 0.865, hood: 0.66, belt: 0.65, nose: 0.5 },
  coupe: { cowl: 0.32, front: 0.5, back: 0.68, rear: 0.9, hood: 0.66, belt: 0.67, nose: 0.48 },
  sport: { cowl: 0.27, front: 0.47, back: 0.6, rear: 0.88, hood: 0.6, belt: 0.68, nose: 0.44 },
  estate: { cowl: 0.27, front: 0.43, back: 0.9, rear: 0.98, hood: 0.66, belt: 0.65, nose: 0.5 },
  suv: { cowl: 0.255, front: 0.4, back: 0.88, rear: 0.975, hood: 0.62, belt: 0.62, nose: 0.52 },
  offroad: { cowl: 0.27, front: 0.32, back: 0.955, rear: 0.975, hood: 0.6, belt: 0.6, nose: 0.56, square: 1 },
  mpv: { cowl: 0.18, front: 0.38, back: 0.89, rear: 0.975, hood: 0.58, belt: 0.57, nose: 0.46 },
  pickup: { cowl: 0.27, front: 0.39, back: 0.56, rear: 0.6, hood: 0.63, belt: 0.61, nose: 0.53 },
  kei: { cowl: 0.13, front: 0.27, back: 0.95, rear: 0.985, hood: 0.52, belt: 0.53, nose: 0.44, square: 0.7 },
  classic: { cowl: 0.27, front: 0.37, back: 0.7, rear: 0.83, hood: 0.66, belt: 0.63, nose: 0.55, square: 0.5 },
  bubble: { cowl: 0.22, front: 0.37, back: 0.68, rear: 0.965, hood: 0.6, belt: 0.58, nose: 0.44 },
}

// Vitre d'habitacle : ses sept nombres sont les cotes de l'intérieur, lues par
// le matériau de forge-stock. `wall` : cloison pleine derrière les sièges.
const pane = (seat, belt, roof, half, rear, pitch, { wall, right } = {}) => [seat, belt, roof, 0.03, wall ? -half : half, rear, right ? -pitch : pitch]
const righty = (o) => o.narrow || ['jp', 'oc'].includes(o.where?.[0]) || o.deck2 || o.id === 'taxi-noir'
// Cuve ouverte vers le ciel : benne de pick-up, habitacle décapoté.
function tub(f, hull, x, z0, z1, top, floor, mat) {
  const plan = [[-x, z0], [x, z0], [x, z1], [-x, z1]]
  f.cut(hull, 'y+', plan, floor + (top - floor) * 0.6)
  const P = [],
    N = [],
    I = []
  plan.forEach(([a, b], i) => {
    const [c, d] = plan[(i + 1) % 4],
      k = P.length / 3
    P.push(a, top, b, c, top, d, c, floor, d, a, floor, b)
    for (let j = 0; j < 4; j++) N.push([0, -1, 0, 1][i], 0, [1, 0, -1, 0][i])
    I.push(k, k + 1, k + 2, k, k + 2, k + 3)
  })
  const k = P.length / 3
  for (const [a, b] of plan) {
    P.push(a, floor, b)
    N.push(0, 1, 0)
  }
  I.push(k, k + 1, k + 2, k, k + 2, k + 3)
  f.sheet(P, N, I, mat)
}
// Abscisse du flanc à une hauteur donnée, lue sur une demi-section.
const flankOf = (half, y) => {
  for (let i = 3; i < half.length; i++)
    if (half[i][1] >= y) {
      const [[x, a], [u, b]] = [half[i - 1], half[i]]
      return x + (u - x) * Math.max(0, (y - a) / (b - a || 1))
    }
  return half.at(-3)[0]
}
// Passage de roue : la coque est vraiment ouverte, doublée d'une joue sombre et
// bordée d'une lèvre. La roue y tourne au lieu de traverser la tôle.
function well(f, hull, z, y, r, flank, half, lip, sill = 0.2) {
  const n = f.fine ? 12 : 6,
    deep = half - 0.4
  const arc = steps(0, Math.PI, n).map((a) => [z + Math.cos(a) * r, y + Math.sin(a) * r, -Math.cos(a), -Math.sin(a)])
  const rim = [[z + r, sill, -1, 0], ...arc.filter(([, v]) => v > sill), [z - r, sill, 1, 0]]
  both((axis, s) => {
    f.cut(hull, axis, rim.map(([u, v]) => [u, v === sill ? -0.2 : v]), half * 0.5)
    const P = [],
      N = [],
      I = []
    rim.forEach(([u, v, a, b], i) => {
      P.push(s * (flank(u, v) - 0.004), v, u, s * deep, v, u)
      N.push(0, b, a, 0, b, a)
      if (i) I.push(i * 2 - 2, i * 2 - 1, i * 2 + 1, i * 2 - 2, i * 2 + 1, i * 2)
    })
    const k = P.length / 3
    for (const [u, v] of rim) {
      P.push(s * deep, v, u)
      N.push(s, 0, 0)
    }
    for (let i = 2; i < rim.length; i++) I.push(k, k + i - 1, k + i)
    f.sheet(P, N, I, M.seal)
    if (!f.fine) return
    const Q = [],
      O = [],
      J = []
    const wide = lip ? 0.055 : 0.022
    arc.forEach(([u, v, a, b], i) => {
      const [uu, vv] = [u - a * wide, v - b * wide]
      Q.push(s * (flank(u, v) - 0.01), v, u, s * (flank(u, v) + 0.014), v, u, s * (flank(uu, vv) + (lip ? 0.012 : 0.003)), vv, uu)
      O.push(s * 0.3, b, a, s, 0, 0, s * 0.8, -b * 0.6, -a * 0.6)
      if (i) for (const c of [0, 1]) J.push(i * 3 - 3 + c, i * 3 - 2 + c, i * 3 + 1 + c, i * 3 - 3 + c, i * 3 + 1 + c, i * 3 + c)
    })
    f.sheet(Q, O, J, lip ?? M.paint)
  })
}
const glass = (f, hull, axis, poly, seal = 0.018) => {
  const c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0])
  if (f.fine)
    f.decal(
      hull,
      axis,
      poly.map(([x, y]) => {
        const d = Math.hypot(x - c[0], y - c[1]) || 1
        return [x + ((x - c[0]) / d) * seal * 1.5, y + ((y - c[1]) / d) * seal * 1.5]
      }),
      M.seal,
      0.003,
    )
  f.decal(hull, axis, poly, f.pane ?? M.glass, f.fine ? 0.006 : 0.01)
}
const both = (fn) => {
  fn('x+', 1)
  fn('x-', -1)
}
// Inscription peinte sur les deux flancs.
function badge(f, o, flank, z, y, h) {
  f.sides((s) => f.text(o.word, s * (Math.max(flank(z, y), flank(z, y + h / 2), flank(z, y - h / 2)) + 0.008), y, z, h, o.ink ?? M.black, { yaw: (s * Math.PI) / 2, bold: 0.2 }))
}
// Immatriculations fictives, propres à chaque modèle, au format de sa région.
const PLATE = 'ABCDEFGHJKLMNPRSTVWXYZ'
function serial(o) {
  let n = 7
  for (const c of o.id ?? '') n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0
  const L = (k) => PLATE[(n >>> k) % PLATE.length],
    d = String(100 + (n % 900))
  return o.narrow ? `${d.slice(1)}-${10 + ((n >>> 9) % 90)}` : o.where?.[0] === 'na' ? L(3) + L(8) + L(13) + ' ' + d + ((n >>> 7) % 10) : L(3) + L(8) + '-' + d + '-' + L(13) + L(18)
}
// `z` : face de la coque au droit de la plaque, tournée vers l'avant (-1) ou l'arrière.
function plate(f, y, z, s, o = {}, pitch = 0) {
  const na = o.where?.[0] === 'na',
    [w, h] = o.narrow ? [0.33, 0.165] : na ? [0.305, 0.152] : [0.52, 0.11]
  f.at(0, y, z + s * 0.012, () => {
    f.box(0, 0, -0.008, w + 0.02, h + 0.02, 0.012, M.black, { r: 0 })
    f.box(0, 0, 0, w, h, 0.008, M.plate, { r: 0 })
    if (!f.fine) return
    if (!na && !o.narrow) for (const k of [-1, 1]) f.box(k * 0.24, 0, 0.0005, 0.038, h, 0.009, M.blue, { r: 0 })
    f.text(serial(o), 0, o.narrow ? -0.02 : 0, 0.0062, o.narrow ? 0.085 : na ? 0.07 : 0.074, M.black, { slim: na ? 0.68 : 0.72 })
  }, { yaw: s < 0 ? Math.PI : 0, pitch })
}
function handles(f, x, y, zs, mat) {
  if (!f.fine) return
  for (const z of zs) f.sides((s) => f.box(s * x(z), y, z, 0.026, 0.028, 0.16, mat, { r: 0.01 }))
}
function mirror(f, x, y, z, big = 1, mat = M.paint) {
  f.sides((s) => {
    const u = x + 0.07 + 0.06 * big
    f.tube([[s * (x - 0.06), y - 0.05, z + 0.03], [s * u, y - 0.01, z]], 0.02, M.black, 6)
    if (big > 1.4) {
      // Rétroviseur de poids lourd : deux glaces verticales sur un bras.
      f.tube([[s * (x - 0.06), y + 0.3, z + 0.03], [s * u, y + 0.24, z]], 0.014, M.black, 5)
      f.box(s * u, y + 0.1, z, 0.2, 0.42, 0.09, mat, { r: 0.03 })
      if (f.fine) f.box(s * u, y + 0.1, z + 0.048, 0.16, 0.36, 0.008, M.chrome)
      return
    }
    f.box(s * u, y, z, 0.19 * big, 0.125 * big, 0.085 * big, mat, { r: 0.034, yaw: -s * 0.12 })
    if (f.fine) f.box(s * u, y, z + 0.043 * big, 0.155 * big, 0.092 * big, 0.008, M.chrome, { r: 0, yaw: -s * 0.12 })
  })
}
function lightbar(f, y, z, w, left = M.blue, right = left) {
  f.box(0, y + 0.02, z, w, 0.04, 0.26, M.black)
  f.box(-w * 0.27, y + 0.085, z, w * 0.42, 0.1, 0.22, left, { r: 0.03 })
  f.box(w * 0.27, y + 0.085, z, w * 0.42, 0.1, 0.22, right, { r: 0.03 })
  f.box(0, y + 0.08, z, w * 0.11, 0.08, 0.2, M.white)
}
function rack(f, y, z0, z1, w) {
  f.sides((s) => f.tube([[s * w, y, z0], [s * w, y + 0.07, z0 + 0.1], [s * w, y + 0.07, z1 - 0.1], [s * w, y, z1]], 0.014, M.iron, 6))
  for (const t of [0.25, 0.7]) f.box(0, y + 0.075, z0 + (z1 - z0) * t, w * 2, 0.024, 0.045, M.iron)
}

// Voiture : caisse et habitacle, deux coques issues d'une même courbe.
export function car(f, o) {
  const { L, W, H, E } = o
  const R = o.R ?? 0.31
  const s = { ...SHAPES[o.shape ?? 'hatch'], ...o.form }
  const square = s.square ?? 0
  const half = W / 2
  const front = -L / 2,
    at = (t) => front + L * t
  const over = (L - E) * (o.over ?? 0.47)
  const axles = [front + over, front + over + E]
  const lo = o.clear ?? 0.19
  const hood = H * s.hood,
    belt = H * s.belt,
    nose = Math.max(H * s.nose, lo + 0.3)
  const bed = o.bed
  const open = o.open
  const deck = bed ? belt - 0.02 : Math.min(belt + 0.045, hood + 0.04)
  const top = [
    [at(0), nose],
    [at(0.05), nose + (hood - nose) * (0.52 + square * 0.4)],
    [at(s.cowl), hood],
    [at(s.cowl + 0.08), Math.max(hood, belt)],
    [at(Math.min(s.rear, 0.97)), deck],
    [at(1), deck - (s.rear < 0.95 && !bed ? 0.06 : 0.01)],
  ]
  const round = 0.27 * (1 - square * 0.5)
  // Arête du bouclier : au-dessus, calandre et malle sont en retrait.
  const ledge = lo + (nose - lo) * 0.56
  const plan = (z) => {
    const t = Math.min(z - front, L / 2 - z)
    const u = Math.max(0, 1 - t / (L * 0.2))
    return half * (1 - (0.1 - square * 0.06) * u * u)
  }
  const bulge = (z) => Math.max(...axles.map((a) => Math.exp(-(((z - a) / (R * 1.35)) ** 2))))
  const ring = (z) => {
    const t = Math.min(z - front, L / 2 - z)
    const k = t < round ? Math.sqrt(Math.max(0, 1 - (1 - t / round) ** 2)) : 1
    const w = plan(z) - 0.16 * (1 - square * 0.5) * (1 - k)
    const h = along(top, z) - 0.13 * (1 - k)
    const b = lo + 0.1 * (1 - k) + (t < 0.5 ? 0.05 * (1 - t / 0.5) : 0)
    const g = h - b
    const flare = (o.flare ?? 0.022) * bulge(z)
    const e = square * 0.03
    const fore = Math.max(0, 1 - (z - front) / 0.5),
      aft = Math.max(0, 1 - (L / 2 - z) / 0.5)
    const cut = Math.min(Math.max(ledge, b + g * 0.42), b + g * 0.5)
    const lean = ([x, y]) => {
      const up = y > cut + 0.01 ? 0.026 + 0.075 * (1 - square * 0.8) * Math.min(1, (y - cut) / (nose - lo)) : y < b + 0.05 ? 0.03 : 0
      return [x, y, up * fore - up * 0.8 * aft]
    }
    return [
      [0, b],
      [w * 0.62, b],
      [w - 0.06 + e, b + 0.02],
      [w - 0.026 + flare, b + g * 0.16],
      [w - 0.014 + flare, b + g * 0.36],
      [w - 0.016 + flare * 0.9, cut],
      ...(f.fine ? [[w - 0.02 + flare * 0.9, cut + 0.022]] : []),
      [w - 0.022 + e * 0.5 + flare * 0.8, b + g * 0.58],
      [w - 0.004 + flare * 0.4, b + g * 0.74],
      [w - 0.008, b + g * 0.82],
      [w - 0.045 + e, b + g * 0.94],
      [w - 0.11 + e * 2, h],
      [w * 0.55, h + 0.022 * k],
      [0, h + 0.034 * k],
    ].map(lean)
  }
  const flank = (z, y) => flankOf(ring(z), y)
  const ends = f.fine ? [0, 0.008, 0.03, 0.07, 0.13, 0.195, round] : [0, 0.07, round]
  const stations = [
    ...ends.map((d) => front + d),
    ...steps(front + round, L / 2 - round, f.fine ? 24 : 7).slice(1, -1),
    ...ends.map((d) => L / 2 - d).reverse(),
  ]
  const body = f.hull(
    stations.map((z) => [z, ring(z)]),
    M.paint,
    { crease: 38 },
  )

  // Habitacle
  const roofW = half * (0.72 + square * 0.13)
  const shellTop = [
    [at(s.cowl), hood - 0.02],
    [at(s.cowl + (s.front - s.cowl) * 0.5), hood + (H - hood) * (0.6 + square * 0.02)],
    [at(s.front), H - 0.03],
    [at((s.front + s.back) / 2), H],
    [at(s.back), H - (s.rear - s.back > 0.1 ? 0.05 : 0.03)],
    [at(s.back + (s.rear - s.back) * 0.55), belt + (H - belt) * (0.6 + square * 0.1)],
    [at(s.rear), belt - 0.02],
  ]
  const z0 = at(s.cowl),
    z1 = at(s.rear)
  const waist = (z) => Math.min(plan(z) - 0.05 + square * 0.02, half - 0.05)
  let cabin
  const seat = at(s.front) + 0.46
  f.pane = pane(seat, belt + 0.02, open ? H + 3 : H, waist(0) - 0.05, o.blind ? seat + 0.3 : at((s.back + s.rear) / 2), 0.86, { wall: o.blind, right: righty(o) })
  if (!open) {
    const n = f.fine ? 5 : 2,
      m = f.fine ? 7 : 3
    const slice = (z) => {
      const h = along(shellTop, z),
        b = Math.min(belt, along(top, z)) - 0.03,
        tall = Math.max(0.002, h - b)
      const full = Math.min(1, tall / (H - belt))
      const w = waist(z),
        u = w + (roofW - w) * full,
        y = b + tall * (0.84 + square * 0.06)
      const out = [[0, b]]
      for (let i = 0; i <= n; i++) out.push([w + (u - w) * (i / n) ** (1.25 - square * 0.25), b + (y - b) * (i / n)])
      for (let i = 1; i <= m; i++) {
        const a = ((i / m) * Math.PI) / 2
        out.push([u * Math.cos(a) ** (0.8 - square * 0.45), y + (h - y) * Math.sin(a) ** 0.8])
      }
      return out
    }
    const marks = f.fine ? [9, 9, 8] : [3, 2, 3]
    const stops = [
      ...steps(z0, at(s.front), marks[0]),
      ...steps(at(s.front), at(s.back), marks[1]).slice(1),
      ...steps(at(s.back), z1, marks[2]).slice(1),
    ]
    cabin = f.hull(
      stops.map((z) => [z, slice(z)]),
      o.roof ?? M.paint,
      { crease: 50 },
    )
    const line = (z) => along(shellTop, z) - 0.085 - (1 - square) * 0.01
    const low = belt + 0.02
    // Vitres latérales : bas droit, haut qui suit le pavillon.
    const reach = (from, dir) => {
      let z = from
      while (line(z) < low + 0.05 && Math.abs(z - from) < L) z += dir * 0.02
      return z
    }
    const a = reach(z0, 1) + 0.03,
      b = reach(z1, -1) - (s.rear > 0.95 ? 0.1 : 0.05)
    const posts = o.panes ?? (s.back - s.front > 0.42 ? [0.36, 0.72] : s.back - s.front > 0.2 ? [0.47] : [])
    const edges = [a, ...posts.map((t) => a + (b - a) * t), b]
    // Montants noirs : un seul bandeau sombre court derrière toutes les glaces.
    if (f.fine && !o.chrome && !o.blind && !['classic', 'bubble', 'offroad'].includes(o.shape))
      both((axis) => f.decal(cabin, axis, [[a, low - 0.012], [b, low - 0.012], ...steps(a, b, 6).reverse().map((z) => [z, Math.max(low + 0.03, Math.min(H - 0.1, line(z) + 0.012))])], M.seal, 0.0028))
    both((axis) => {
      for (let i = 1; i < edges.length; i++) {
        if (o.blind && i > o.blind) break
        const p = edges[i - 1] + (i > 1 ? 0.035 : 0),
          q = edges[i] - (i < edges.length - 1 ? 0.035 : 0)
        const upper = steps(p, q, f.fine ? 5 : 2)
          .reverse()
          .map((z) => [z, Math.max(low + 0.03, Math.min(H - 0.11, line(z)))])
        glass(f, cabin, axis, [[p, low], [q, low], ...upper])
      }
    })
    const screen = (axis, z, y0, y1) => {
      const w0 = waist(z) - 0.06,
        w1 = roofW - 0.05
      glass(f, cabin, axis, [[-w0, y0], [w0, y0], [w1, y1], [-w1, y1]])
    }
    screen('z-', z0, hood + 0.03, H - 0.085)
    screen('z+', z1, (s.rear > 0.95 ? belt + (H - belt) * 0.12 : belt) + 0.03, H - 0.1)
    if (f.fine && o.sunroof)
      f.rect(cabin, 'y+', -roofW * 0.6, at(s.front) + 0.15, roofW * 0.6, at(s.front) + 0.75, M.glass, 0.005)
  } else {
    // Cabriolet : pare-brise, arceaux et sièges visibles.
    const y = H,
      zf = at(s.front),
      w = waist(z0) - 0.03
    f.tube([[-w, hood, z0], [-w * 0.86, y - 0.05, zf], [w * 0.86, y - 0.05, zf], [w, hood, z0]], 0.024, M.paint, 8)
    f.loft(
      [
        [[-w, hood, z0], [w, hood, z0], [w, hood, z0 + 0.012], [-w, hood, z0 + 0.012]],
        [[-w * 0.86, y - 0.06, zf], [w * 0.86, y - 0.06, zf], [w * 0.86, y - 0.06, zf + 0.012], [-w * 0.86, y - 0.06, zf + 0.012]],
      ],
      f.pane,
    )
    const cloth = o.seat ?? M.leather,
      tail = at(s.front) + (o.back ? 1.75 : 0.95),
      base = belt - 0.42
    tub(f, body, half - 0.17, z0 + 0.34, tail, deck + 0.03, base, M.black)
    const place = (x, z) => {
      f.box(x, base + 0.1, z - 0.3, 0.48, 0.16, 0.5, cloth, { r: 0.05 })
      f.box(x, base + 0.36, z, 0.46, 0.5, 0.12, cloth, { r: 0.05, pitch: 0.2 })
      f.box(x, base + 0.68, z + 0.07, 0.24, 0.13, 0.08, cloth, { r: 0.03, pitch: 0.2 })
    }
    f.sides((k) => place(k * W * 0.2, seat))
    if (o.back) f.sides((k) => place(k * W * 0.2, seat + 0.8))
    f.box(0, belt - 0.1, z0 + 0.45, half * 1.6, 0.2, 0.26, M.black, { r: 0.05 })
    f.at((righty(o) ? 1 : -1) * W * 0.2, belt + 0.02, seat - 0.6, () => {
      f.tube(steps(0, 2 * Math.PI, 14).map((a) => [Math.cos(a) * 0.175, Math.sin(a) * 0.175, 0]), 0.014, M.seal, 5)
      f.box(0, 0, 0, 0.34, 0.03, 0.02, M.seal)
      f.tube([[0, 0, 0], [0, -0.02, -0.25]], 0.025, M.seal, 6)
    }, { pitch: -0.42 })
    if (open === 'roll')
      for (const z of [at(s.front) + 0.95, L / 2 - 0.5])
        f.tube([[-w, deck, z], [-w * 0.92, y, z], [w * 0.92, y, z], [w, deck, z]], 0.03, M.black, 8)
  }

  if (bed) {
    const a = at(s.rear) + 0.06,
      b = L / 2 - 0.05,
      w = half - 0.13
    const floor = Math.max(R * 2 - 0.02, deck - 0.46)
    if (bed === 'cover') f.box(0, deck + 0.05, (a + b) / 2, W - 0.14, 0.05, b - a, M.black, { r: 0.02 })
    else {
      tub(f, body, w - 0.02, a + 0.03, b - 0.05, deck + 0.015, floor, M.iron)
      f.sides((k) => {
        f.box(k * (w - 0.03), floor + 0.13, axles[1], 0.3, 0.26, R * 2, M.iron, { r: 0.05 })
        f.box(k * (half - 0.1), deck + 0.03, (a + b) / 2, 0.07, 0.025, b - a, M.black)
      })
      if (f.fine) for (let i = -3; i <= 3; i++) f.box(i * w * 0.2, floor + 0.008, (a + b) / 2, 0.05, 0.014, b - a - 0.12, M.black, { r: 0 })
    }
    if (bed === 'load')
      for (const [x, z, h] of [[-0.3, a + 0.5, 0.5], [0.3, a + 0.45, 0.36], [0.08, b - 0.55, 0.42]])
        f.box(x, floor + 0.02 + h / 2, z, 0.52, h, 0.5, M.plank, { yaw: x * 0.4 })
  }

  const tyre = o.tyre ?? 0.21
  // Sur une caisse basse, l'arche s'arrête sous le galbe de l'aile.
  for (const z of axles) well(f, body, z, R + 0.01, Math.min(R * 1.14, along(top, z) - R - 0.05), flank, half, o.trim, lo + 0.06)
  for (const z of axles) f.sides((k) => f.wheel(k * (flank(z, R) - 0.018 - tyre / 2), R, z, R, tyre, o.rim ?? 'alloy'))

  // Face avant
  const noseY = along(top, front + 0.06)
  const lamps = o.lamps ?? 'slim'
  const grille = o.grille ?? 'wide'
  const w = plan(front) - 0.04
  const ly = lo + (noseY - lo) * 0.72
  // Prise d'air basse, grille et antibrouillards
  f.decal(body, 'z-', [[-w * 0.6, lo + 0.06], [w * 0.6, lo + 0.06], [w * 0.5, lo + 0.16], [-w * 0.5, lo + 0.16]], M.seal, 0.005)
  const wrap = front + 0.3 * (1 - square * 0.4)
  f.sides((k) => {
    const dz = (y0, y1, x0, x1, m, l) => f.decal(body, 'z-', [[k * w * x0, y0[0]], [k * w * x1, y1[0]], [k * w * x1, y1[1]], [k * w * x0, y0[1]]], m, l)
    if (f.fine) {
      f.rect(body, 'z-', -w * 0.55, lo + (k > 0 ? 0.085 : 0.12), w * 0.55, lo + (k > 0 ? 0.093 : 0.128), M.iron, 0.01)
      dz([lo + 0.06, lo + 0.17], [lo + 0.07, lo + 0.17], 0.68, 0.96, M.seal, 0.005)
      if (!o.bumper) f.disc(body, 'z-', k * w * 0.82, lo + 0.118, 0.036, M.lamp, 0.01, 10)
    }
    if (lamps === 'round') {
      f.disc(body, 'z-', k * w * 0.74, ly, 0.118, M.chrome, 0.006)
      f.disc(body, 'z-', k * w * 0.74, ly, 0.1, M.housing, 0.01)
      f.disc(body, 'z-', k * w * 0.74, ly, 0.084, M.lamp, 0.014)
      if (f.fine) f.disc(body, 'z-', k * w * 0.74, ly, 0.03, M.chrome, 0.018, 8)
    } else if (lamps === 'square') {
      dz([ly - 0.08, ly + 0.07], [ly - 0.08, ly + 0.07], 0.5, 1, M.seal, 0.005)
      dz([ly - 0.062, ly + 0.052], [ly - 0.062, ly + 0.052], 0.53, 0.84, M.lamp, 0.01)
      dz([ly - 0.062, ly + 0.052], [ly - 0.062, ly + 0.052], 0.86, 0.99, M.amber, 0.01)
      if (f.fine) for (const q of [0.6, 0.68, 0.76]) dz([ly - 0.055, ly + 0.045], [ly - 0.055, ly + 0.045], q, q + 0.006, M.steel, 0.013)
    } else {
      // Optique : boîtier sombre qui tourne sur l'aile, deux réflecteurs, un jonc.
      const d = lamps === 'angry' ? 0.045 : 0.012
      const u = [ly - 0.03 - d, ly + 0.038],
        v = [ly - 0.045 + d * 1.6, ly + 0.085 + d]
      dz([u[0] - 0.01, u[1] + 0.01], [v[0] - 0.01, v[1] + 0.01], 0.45, 1.04, M.seal, 0.005)
      dz(u, v, 0.48, 1.04, M.housing, 0.009)
      const side = [[front - 0.02, v[0] + 0.004], [wrap, v[0] + 0.05], [wrap - 0.05, v[1] + 0.012], [front - 0.02, v[1]]]
      f.decal(body, k > 0 ? 'x+' : 'x-', side, M.housing, 0.0085, 0.55)
      if (!f.fine) return dz([u[0] + 0.02, u[1] - 0.01], [v[0] + 0.02, v[1] - 0.02], 0.52, 0.96, M.lamp, 0.014)
      for (const [q, r] of [[0.625, 0.036], [0.83, 0.042]]) {
        const y = ly + 0.006 + d * (q - 0.62) * 1.6
        f.disc(body, 'z-', k * w * q, y, r, M.chrome, 0.012, 14)
        f.disc(body, 'z-', k * w * q, y, r * 0.72, M.lamp, 0.015, 12)
      }
      dz([u[0] + 0.003, u[0] + 0.014], [v[0] + 0.003, v[0] + 0.016], 0.5, 1.02, M.white, 0.014)
      f.decal(body, k > 0 ? 'x+' : 'x-', [[front + 0.2, v[0] + 0.05], [wrap - 0.03, v[0] + 0.062], [wrap - 0.06, v[1] - 0.005], [front + 0.2, v[1] - 0.012]], M.amber, 0.011, 0.55)
    }
  })
  if (grille === 'wide') f.decal(body, 'z-', [[-w * 0.43, ly - 0.06], [w * 0.43, ly - 0.06], [w * 0.45, ly + 0.05], [-w * 0.45, ly + 0.05]], M.seal, 0.005)
  if (grille === 'tall') f.decal(body, 'z-', [[-w * 0.3, lo + 0.2], [w * 0.3, lo + 0.2], [w * 0.36, ly + 0.06], [-w * 0.36, ly + 0.06]], M.seal, 0.005)
  if (grille !== 'none' && f.fine) {
    const tall = grille === 'tall'
    const [g0, g1, gw] = tall ? [lo + 0.21, ly + 0.05, 0.3] : [ly - 0.055, ly + 0.045, 0.43]
    const bars = tall ? 7 : 5
    for (let i = 0; i < bars; i++) {
      const y = g0 + ((g1 - g0) * (i + 0.5)) / bars
      f.rect(body, 'z-', -w * gw, y - 0.004, w * gw, y + 0.004, o.chrome ? M.chrome : M.iron, 0.011)
    }
    if (o.chrome) for (const y of [g0 - 0.012, g1]) f.rect(body, 'z-', -w * (gw + 0.02), y, w * (gw + 0.02), y + 0.014, M.chrome, 0.012)
  }
  plate(f, lo + 0.24, front + (f.fine ? 0.004 : 0), -1, o)

  // Face arrière
  const ry = lo + (along(top, L / 2 - 0.05) - lo) * 0.74
  const upright = s.rear > 0.95 && !bed && !open
  const back = L / 2
  f.sides((k) => {
    const X = k > 0 ? 'x+' : 'x-'
    const quad = (x0, x1, y0, y1, m, l) => f.decal(body, 'z+', [[k * w * x0, y0], [k * w * x1, y0], [k * w * x1, y1], [k * w * x0, y1]], m, l)
    // Feu enveloppant : cabochon rubis, blocs rouges, clignotant et recul.
    if (o.tailStyle === 'bar') {
      quad(0, 1.04, ry - 0.005, ry + 0.065, M.ruby, 0.006)
      quad(0, 1.02, ry + 0.02, ry + 0.045, M.tail, 0.01)
    } else if (upright) {
      quad(0.72, 1.04, ry - 0.17, ry + 0.17, M.ruby, 0.006)
      quad(0.77, 1.02, ry + 0.03, ry + 0.15, M.tail, 0.01)
      quad(0.77, 1.02, ry - 0.035, ry + 0.008, M.amber, 0.01)
      if (f.fine) quad(0.77, 1.02, ry - 0.085, ry - 0.055, M.lamp, 0.01)
      quad(0.77, 1.02, ry - 0.155, ry - 0.115, M.tail, 0.01)
    } else {
      quad(0.48, 1.04, ry - 0.07, ry + 0.08, M.ruby, 0.006)
      quad(0.68, 1.03, ry - 0.005, ry + 0.065, M.tail, 0.01)
      quad(0.68, 1.03, ry - 0.055, ry - 0.018, M.amber, 0.01)
      if (f.fine) quad(0.51, 0.65, ry - 0.055, ry - 0.018, M.lamp, 0.01)
      if (f.fine) quad(0.51, 0.65, ry - 0.005, ry + 0.065, M.tail, 0.01)
    }
    if (o.tailStyle !== 'bar') f.decal(body, X, [[back + 0.02, ry - (upright ? 0.15 : 0.06)], [back - 0.2, ry - (upright ? 0.1 : 0.02)], [back - 0.16, ry + (upright ? 0.16 : 0.07)], [back + 0.02, ry + (upright ? 0.17 : 0.08)]], M.ruby, 0.006, 0.55)
    if (!f.fine) return
    // Catadioptre du bouclier et découpe du hayon ou de la malle.
    quad(0.62, 0.9, lo + 0.19, lo + 0.215, M.tail, 0.008)
    const edge = upright ? 0.69 : 0.46
    quad(edge, edge + 0.009, ledge + 0.02, upright ? belt : ry + 0.1, M.seal, 0.003)
    if (!upright && !bed) f.decal(body, 'y+', [[k * w * 0.78, at(s.rear) + 0.02], [k * w * 0.78 + k * 0.009, at(s.rear) + 0.02], [k * w * 0.72 + k * 0.009, back - 0.1], [k * w * 0.72, back - 0.1]], M.seal, 0.003)
  })
  const py = bed ? ledge - 0.06 : upright ? ry - 0.09 : ry
  f.rect(body, 'z+', -0.31, py - 0.075, 0.31, py + 0.085, M.seal, 0.003)
  if (f.fine) f.rect(body, 'z+', -0.27, py + 0.066, 0.27, py + 0.088, o.chrome ? M.chrome : M.iron, 0.01)
  {
    const probe = ring(back - 0.004)
    let d = 0
    for (let i = 1; i < probe.length; i++) if (probe[i][1] >= py) { d = probe[i][2] ?? 0; break }
    plate(f, py, back + d, 1, o)
  }
  f.decal(body, 'z+', [[-w * 0.9, lo + 0.03], [w * 0.9, lo + 0.03], [w * 0.8, lo + 0.14], [-w * 0.8, lo + 0.14]], M.black, 0.005)
  if (o.bumper)
    for (const k of [-1, 1]) {
      f.box(0, lo + 0.17, k * (L / 2 - 0.015), W * 0.96, 0.11, 0.1, o.bumper, { r: 0.03 })
      f.sides((j) => f.box(j * (half - 0.05), lo + 0.17, k * (L / 2 - 0.18), 0.07, 0.1, 0.34, o.bumper, { r: 0.03 }))
    }

  // Flancs : joints, bas de caisse, poignées
  both((axis) => {
    const y0 = lo + 0.08
    f.decal(body, axis, [[axles[0] + R * 1.25, lo - 0.02], [axles[1] - R * 1.25, lo - 0.02], [axles[1] - R * 1.25, lo + 0.07], [axles[0] + R * 1.25, lo + 0.07]], o.trim ?? M.black, 0.006)
    if (!f.fine) return
    const seam = (z, k = 0.006, high = belt) => f.decal(body, axis, [[z - k, y0], [z + k, y0], [z + k, high], [z - k, high]], M.seal, 0.0025)
    seam(Math.max(axles[0] + R * 1.3, z0 + 0.04))
    const doors = o.doors ?? 4
    const rearLimit = Math.min(axles[1] - R * 0.9, z1 - 0.1)
    const first = Math.max(axles[0] + R * 1.3, z0 + 0.04)
    const mid = doors === 4 ? first + (rearLimit - first) * 0.54 : rearLimit - 0.1
    seam(mid)
    if (doors === 4) seam(rearLimit + 0.06, 0.006, belt)
    if (o.side) f.rect(body, axis, first, lo + (belt - lo) * 0.5, rearLimit, lo + (belt - lo) * 0.5 + 0.05, o.side, 0.008)
    if (o.stripe) f.rect(body, axis, front + 0.1, lo + (belt - lo) * 0.62, L / 2 - 0.1, lo + (belt - lo) * 0.78, o.stripe, 0.0035)
    if (o.checker)
      for (let i = 0; i < 20; i++)
        f.rect(body, axis, front + 0.3 + i * (L - 0.6) * 0.05, lo + (belt - lo) * (i % 2 ? 0.6 : 0.7), front + 0.3 + (i + 1) * (L - 0.6) * 0.05, lo + (belt - lo) * (i % 2 ? 0.7 : 0.8), i % 2 ? M.black : o.checker, 0.004)
  })
  {
    const first = Math.max(axles[0] + R * 1.3, z0 + 0.04),
      last = Math.min(axles[1] - R * 0.9, z1 - 0.1)
    const mid = (o.doors ?? 4) === 4 ? first + (last - first) * 0.54 : last - 0.1
    handles(f, (z) => flank(z, belt - 0.12) + 0.005, belt - 0.11, (o.doors ?? 4) === 4 ? [mid - 0.14, last - 0.1] : [mid - 0.14], o.chrome ? M.chrome : M.paint)
  }
  if (f.fine) {
    const a = front + Math.max(0.1, L * 0.035)
    f.decal(body, 'y+', [[-w * 0.94, a], [w * 0.94, a], [w * 0.94, a + 0.01], [-w * 0.94, a + 0.01]], M.seal, 0.0025)
    f.sides((k) => f.decal(body, 'y+', [[k * w * 0.9, a], [k * w * 0.9 + 0.01, a], [k * (half - 0.15) + 0.01, z0], [k * (half - 0.15), z0]], M.seal, 0.0025))
    if (!open)
      for (const x of [-0.55, 0.05]) f.tube([[x, hood + 0.035, z0 + 0.05], [x + 0.5, hood + 0.085, z0 + 0.13]], 0.007, M.black, 4)
    f.tube([[-half * 0.55, lo + 0.02, L / 2 - 0.3], [-half * 0.55, lo + 0.02, L / 2 + 0.02]], 0.03, M.steel, 8)
    if (o.stripes)
      f.sides((k) => {
        f.rect(body, 'y+', k * 0.08, front, k * 0.3, z0 + 0.1, o.stripes, 0.004)
        if (cabin) f.rect(cabin, 'y+', k * 0.08, at(s.front), k * 0.3, at(s.back), o.stripes, 0.004)
      })
  }
  mirror(f, waist(z0) - 0.02, belt + 0.08, z0 + (at(s.front) - z0) * 0.45, 1, o.chrome ? M.chrome : M.paint)

  // Équipements
  const e = o.extra ?? ''
  const roofZ = (at(s.front) + at(s.back)) / 2
  if (e.includes('taxi')) {
    const z = at(s.front) + 0.32
    f.box(0, H + 0.015, z, 0.44, 0.03, 0.15, M.black)
    f.box(0, H + 0.085, z, 0.4, 0.115, 0.13, M.sign, { r: 0.035 })
    for (const k of [-1, 1]) f.text('TAXI', 0, H + 0.085, z + k * 0.067, 0.068, M.black, { yaw: k < 0 ? Math.PI : 0, bold: 0.2 })
  }
  if (o.word) badge(f, o, flank, (axles[0] + axles[1]) / 2 + 0.1, lo + (belt - lo) * (o.stripe ? 0.5 : 0.62), 0.16)
  if (e.includes('siren')) lightbar(f, H - 0.01, at(s.front) + 0.35, W * 0.62, o.beacon ?? M.blue, o.beacon2 ?? o.beacon ?? M.blue)
  if (e.includes('rack')) rack(f, H - 0.03, at(s.front) + 0.15, at(s.back) - 0.05, roofW - 0.06)
  if (e.includes('box')) f.ball(0, H + 0.19, roofZ, 0.38, 0.17, 0.85, M.black, 12)
  if (e.includes('bags'))
    for (const [x, z, h] of [[-0.25, -0.35, 0.24], [0.28, -0.2, 0.3], [0, 0.35, 0.26]])
      f.box(x, H + 0.06 + h / 2, roofZ + z, 0.48, h, 0.56, [M.leather, M.canvas, M.red][Math.round(h * 50) % 3], { r: 0.05, yaw: z * 0.5 })
  if (e.includes('surf')) f.ball(0.1, H + 0.12, roofZ, 0.28, 0.035, 1.1, M.cream, 14)
  if (e.includes('spare')) {
    f.at(0, belt - 0.02, L / 2 + 0.08, () => f.wheel(0, 0, 0, R * 0.96, 0.2, 'steel', 1), { yaw: -Math.PI / 2 })
  }
  if (e.includes('wing')) {
    f.box(0, deck + 0.2, L / 2 - 0.22, W * 0.86, 0.03, 0.26, M.black, { pitch: -0.08 })
    f.sides((k) => f.box(k * W * 0.3, deck + 0.09, L / 2 - 0.22, 0.03, 0.22, 0.12, M.black))
  }
  if (e.includes('bull')) {
    f.tube([[-half * 0.62, lo + 0.05, front - 0.02], [-half * 0.62, hood - 0.12, front - 0.1], [half * 0.62, hood - 0.12, front - 0.1], [half * 0.62, lo + 0.05, front - 0.02]], 0.03, M.black, 8)
    f.tube([[-half * 0.62, lo + 0.25, front - 0.06], [half * 0.62, lo + 0.25, front - 0.06]], 0.024, M.black, 8)
  }
  if (e.includes('snorkel')) f.tube([[half - 0.06, hood - 0.1, z0 - 0.1], [half - 0.05, hood + 0.12, z0 + 0.04], [roofW + 0.03, H + 0.08, at(s.front) + 0.02]], 0.03, M.black, 8)
  if (e.includes('spots')) for (const x of [-0.42, -0.14, 0.14, 0.42]) f.ball(x, H + 0.07, at(s.front) + 0.06, 0.08, 0.08, 0.06, M.lamp, 10)
  if (e.includes('ladder')) {
    rack(f, H - 0.03, at(s.front) + 0.1, at(s.back) - 0.05, roofW - 0.06)
    f.sides((k) => f.box(0.1 + k * 0.18, H + 0.14, roofZ + 0.1, 0.03, 0.05, L * 0.5, M.steel))
    for (let i = 0; i < 7; i++) f.box(0.1, H + 0.14, roofZ + 0.1 + (i - 3) * 0.3, 0.34, 0.03, 0.03, M.steel)
  }
  if (e.includes('gun')) {
    f.turn(0, H, roofZ, [[0.34, 0], [0.34, 0.07], [0.28, 0.1]], M.olive, 16)
    f.tube([[0, H + 0.34, roofZ + 0.4], [0, H + 0.36, roofZ - 0.95]], 0.03, M.iron, 8)
    f.box(0, H + 0.3, roofZ + 0.05, 0.16, 0.18, 0.5, M.iron)
    f.box(0, H + 0.35, roofZ - 0.22, 0.7, 0.45, 0.03, M.olive)
  }
  if (e.includes('tent')) f.box(0, H + 0.16, roofZ, W * 0.72, 0.26, 1.35, M.canvas, { r: 0.05 })
  return { body, cabin }
}

// Caisse haute : fourgon, minibus, cabine de camion, bus. `nose` décrit la
// ligne supérieure depuis l'avant : [distance, hauteur].
export function monocoque(f, { L, W, H, lo, z = 0, nose, rear = 0.12, tuck = 0.07, mat = M.paint, corner = 0.13, plan = 0.08, floor = 0.9 }) {
  const front = z - L / 2,
    end = z + L / 2,
    half = W / 2
  const line = nose.map(([d, y, mode]) => [front + d, y, mode])
  const section = (at) => {
    const a = at - front,
      b = end - at
    const k = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - a / 0.14) ** 2)),
      q = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - b / rear) ** 2))
    const w = half - plan * Math.max(0, 1 - a / 0.6) ** 2 - 0.06 * (1 - k) - 0.035 * (1 - q)
    const h = along(line, at) - 0.05 * (1 - k) - 0.03 * (1 - q)
    const b0 = lo + 0.06 * (1 - k) + 0.03 * (1 - q)
    const g = h - b0
    const full = Math.min(1, Math.max(0, (h - floor) / Math.max(0.1, H - floor)))
    const up = w - tuck * full
    const r = Math.min(corner, g * 0.3)
    const out = [
      [0, b0],
      [w - 0.05, b0],
      [w - 0.012, b0 + 0.035],
      [w, b0 + g * 0.24],
      [w + 0.006, b0 + g * 0.42],
      [w - (w - up) * 0.3, b0 + g * 0.62],
      [up, h - r],
    ]
    const n = f.fine ? 5 : 2
    for (let i = 1; i <= n; i++) {
      const a = ((i / n) * Math.PI) / 2
      out.push([up - r + r * Math.cos(a), h - r + r * Math.sin(a)])
    }
    out.push([(up - r) * 0.5, h + 0.02 * full], [0, h + 0.028 * full])
    return out
  }
  const last = line.at(-1)[0]
  const stops = [
    ...(f.fine ? [0, 0.01, 0.035, 0.08, 0.14] : [0, 0.05, 0.14]).map((d) => front + d),
    ...steps(front + 0.14, Math.max(last, front + 0.3), f.fine ? 11 : 4).slice(1),
    ...steps(Math.max(last, front + 0.3), end - rear, f.fine ? Math.max(3, Math.round(L * 0.9)) : 2).slice(1),
    ...(f.fine ? [0.06, 0.025, 0.006, 0] : [0.03, 0]).map((d) => end - d),
  ]
  const hull = f.hull(
    stops.map((at) => [at, section(at)]),
    mat,
    { crease: 36 },
  )
  const flank = (at, y) => flankOf(section(at), y)
  return { hull, section, flank, front, end, half, line }
}
const windows = (f, hull, zs, y0, y1, slant = 0) =>
  both((axis) => {
    for (const [a, b] of zs) glass(f, hull, axis, [[a, y0], [b, y0], [b, y1], [a + slant, y1]])
  })
function face(f, hull, w, y, { shape = 'square', size = 0.13, grille } = {}) {
  f.sides((k) => {
    if (shape === 'round') {
      f.disc(hull, 'z-', k * w * 0.74, y, size, M.chrome, 0.006)
      f.disc(hull, 'z-', k * w * 0.74, y, size * 0.86, M.housing, 0.01)
      f.disc(hull, 'z-', k * w * 0.74, y, size * 0.74, M.lamp, 0.014)
      if (f.fine) f.disc(hull, 'z-', k * w * 0.74, y, size * 0.26, M.chrome, 0.018, 8)
    } else {
      const quad = (x0, x1, y0, y1, m, l) => f.rect(hull, 'z-', k * w * x0, y + size * y0, k * w * x1, y + size * y1, m, l)
      quad(0.52, 1.02, -0.8, 0.8, M.seal, 0.005)
      quad(0.55, 0.93, -0.64, 0.64, M.housing, 0.009)
      quad(0.945, 1.01, -0.64, 0.5, M.amber, 0.01)
      if (!f.fine) return quad(0.58, 0.85, -0.5, 0.5, M.lamp, 0.012)
      for (const q of [0.645, 0.825]) {
        f.disc(hull, 'z-', k * w * q, y, size * 0.5, M.chrome, 0.012, 14)
        f.disc(hull, 'z-', k * w * q, y, size * 0.38, M.lamp, 0.015, 12)
      }
    }
  })
  if (grille) {
    const [gw, y0, y1, bars = 4] = grille
    f.rect(hull, 'z-', -w * gw, y0, w * gw, y1, M.seal, 0.006)
    if (f.fine) for (let i = 0; i < bars; i++) {
      const y2 = y0 + ((i + 0.5) * (y1 - y0)) / bars
      f.rect(hull, 'z-', -w * gw * 0.96, y2 - 0.008, w * gw * 0.96, y2 + 0.008, M.steel, 0.012)
    }
  }
}
const tails = (f, hull, w, y0, y1, wide = 0.13) =>
  f.sides((k) => {
    const band = (a, b, m, l) => f.rect(hull, 'z+', k * (w - wide - 0.03), y0 + (y1 - y0) * a, k * (w - 0.03), y0 + (y1 - y0) * b, m, l)
    band(-0.03, 1.03, M.ruby, 0.007)
    band(0.66, 0.97, M.tail, 0.012)
    band(0.42, 0.62, M.amber, 0.012)
    if (f.fine) band(0.26, 0.38, M.lamp, 0.012)
    band(0.03, 0.22, M.tail, 0.012)
  })

export function van(f, o) {
  const { L, W, H, E } = o
  const R = o.R ?? 0.34,
    lo = o.clear ?? 0.24
  const snub = o.snub ?? 0.5,
    waist = o.waist ?? Math.min(1.2, H * 0.57)
  const nose = o.flat
    ? [[0, waist], [0.1, waist + 0.06], [0.34, H - 0.16], [0.75, H]]
    : [[0, waist - 0.36], [snub * 0.45, waist - 0.16], [snub, waist], [snub + (H - waist) * 0.72, H - 0.1], [snub + (H - waist) * 0.72 + 0.6, H]]
  const { hull, flank, front, end, half } = monocoque(f, { L, W, H, lo, nose, floor: waist, tuck: o.tuck ?? 0.08, corner: o.corner ?? 0.14 })
  const over = o.over ?? (o.flat ? 0.62 : Math.min(0.95, (L - E) * 0.45))
  const axles = [front + over, front + over + E]
  const y0 = waist + 0.05,
    y1 = Math.min(H - 0.24, waist + 0.66)
  const a = front + (o.flat ? 0.34 : snub + 0.38),
    b = a + (o.cab ?? 0.82)
  const w = half - 0.07
  const slant = o.flat ? 0.1 : 0.36
  const closed = !o.panes && !o.rearGlass
  f.pane = pane(b + 0.06, waist + 0.03, H - 0.06, half - 0.13, closed ? b + 0.35 : end - 0.2, 0.92, { wall: closed, right: righty(o) })
  both((axis) => {
    glass(f, hull, axis, [[a - (o.flat ? 0.05 : 0.14), y0], [b, y0], [b, y1], [a + slant, y1]])
  })
  glass(f, hull, 'z-', [[-w + 0.05, waist + 0.05], [w - 0.05, waist + 0.05], [w - 0.15, H - (o.high ?? 0.26)], [-w + 0.15, H - (o.high ?? 0.26)]])
  if (o.panes) {
    const s = b + 0.1,
      room = end - 0.25 - s
    windows(f, hull, Array.from({ length: o.panes }, (_, i) => [s + (room * i) / o.panes + 0.03, s + (room * (i + 1)) / o.panes - 0.03]), y0, y1)
  }
  face(f, hull, w, lo + 0.42, { shape: o.lamps, grille: [0.46, lo + 0.34, lo + 0.5] })
  f.rect(hull, 'z-', -w, lo + 0.03, w, lo + 0.2, o.bumper ?? M.black, 0.02)
  f.rect(hull, 'z+', -w, lo + 0.02, w, lo + 0.17, o.bumper ?? M.black, 0.02)
  tails(f, hull, half, lo + 0.4, lo + 0.86)
  plate(f, lo + 0.24, front + 0.012, -1, o)
  plate(f, lo + 0.3, end, 1, o)
  for (const z of axles) well(f, hull, z, R + 0.02, R * 1.16, flank, half, o.trim, lo + 0.05)
  for (const z of axles) f.sides((k) => f.wheel(k * (flank(z, R) - 0.135), R, z, R, 0.23, o.rim ?? 'steel'))
  if (o.glazed !== false) {
    const top = o.panes || o.rearGlass ? y1 : 0
    if (top) f.sides((k) => glass(f, hull, 'z+', [[k * 0.05, y0], [k * (w - 0.1), y0], [k * (w - 0.14), top], [k * 0.05, top]]))
  }
  if (f.fine) {
    f.rect(hull, 'z+', -0.006, lo + 0.18, 0.006, H - 0.16, M.seal, 0.003)
    both((axis) => {
      for (const z of [a - 0.16, b + 0.06, b + 1.15]) if (z < end - 0.3 && (z < b + 1 || !o.solid)) f.rect(hull, axis, z - 0.006, lo + 0.12, z + 0.006, z < b ? y0 : H - 0.2, M.seal, 0.003)
      if (!o.panes) f.rect(hull, axis, b + 0.1, waist + 0.025, end - 0.2, waist + 0.037, M.seal, 0.003)
      f.rect(hull, axis, axles[0] + R * 1.3, lo + 0.16, axles[1] - R * 1.3, lo + 0.24, o.trim ?? M.black, 0.008)
      if (o.stripe) f.rect(hull, axis, front + 0.25, waist - 0.32, end - 0.05, waist - 0.16, o.stripe, 0.004)
      if (o.stripe2) f.rect(hull, axis, front + 0.25, waist - 0.42, end - 0.05, waist - 0.34, o.stripe2, 0.004)
    })
    handles(f, () => half + 0.005, waist - 0.1, [b - 0.12, b + 0.2], M.black)
  }
  mirror(f, half - 0.03, waist + 0.18, a + 0.02, 1.25, M.black)
  const e = o.extra ?? ''
  if (o.word) badge(f, o, flank, (b + end) / 2 - 0.45, o.panes ? waist - 0.52 : waist + 0.42, 0.19)
  if (e.includes('siren')) {
    lightbar(f, H, front + snub + 1.1, W * 0.66, o.beacon ?? M.blue)
    if (e.includes('medic')) {
      both((axis) => {
        const c = end - 1.3
        f.rect(hull, axis, c - 0.07, waist + 0.18, c + 0.07, waist + 0.62, M.red, 0.005)
        f.rect(hull, axis, c - 0.22, waist + 0.33, c + 0.22, waist + 0.47, M.red, 0.0055)
      })
    }
  }
  if (e.includes('rack')) rack(f, H, b, end - 0.4, half * 0.72)
  if (e.includes('ladder')) {
    rack(f, H, b, end - 0.3, half * 0.72)
    f.sides((k) => f.box(0.2 + k * 0.2, H + 0.12, (b + end) / 2, 0.035, 0.06, (end - b) * 0.9, M.steel))
    for (let i = 0; i < 8; i++) f.box(0.2, H + 0.12, b + ((i + 1) * (end - b)) / 9, 0.38, 0.03, 0.03, M.steel)
  }
  if (e.includes('hatch')) {
    // Camion-comptoir : volet relevé, tablette et auvent.
    f.rect(hull, 'x+', b + 0.35, 1.15, end - 0.45, H - 0.3, M.black, 0.006)
    f.box(half + 0.42, H - 0.2, (b + end) / 2, 0.9, 0.04, end - b - 0.75, M.red, { roll: 0.28 })
    f.box(half + 0.16, 1.12, (b + end) / 2, 0.34, 0.05, end - b - 0.75, M.steel)
    for (let i = 0; i < 4; i++) f.turn(half + 0.14, 1.15, b + 0.7 + i * 0.28, [[0.035, 0], [0.035, 0.15], [0.014, 0.2]], [M.red, M.yellow, M.white, M.green][i], 8)
  }
  if (e.includes('pop')) {
    f.box(0, H + 0.1, (b + end) / 2, W * 0.74, 0.16, end - b - 0.35, M.white, { r: 0.05 })
    f.box(half + 0.12, H - 0.16, (b + end) / 2, 0.14, 0.13, end - b - 0.5, M.white)
  }
  if (e.includes('cooler')) f.box(0, H + 0.1, front + snub + 1.2, W * 0.6, 0.24, 0.6, M.white, { r: 0.05 })
  if (e.includes('dish')) {
    f.turn(0, H, end - 1, [[0.09, 0], [0.07, 0.35]], M.steel, 10)
    f.at(0, H + 0.62, end - 1, () => f.spin([[0.5, 0.1], [0.3, 0.02], [0.01, 0], [0.28, -0.02], [0.5, 0.07]], M.white, 18), { roll: 0.9 })
  }
  if (e.includes('spare')) f.at(0, waist - 0.1, end + 0.1, () => f.wheel(0, 0, 0, R * 0.95, 0.2, 'steel', 1), { yaw: -Math.PI / 2 })
  return { hull, axles, end }
}

function tractor(f, o, z, length, cabW, H) {
  // Cabine avancée ou à capot.
  const lo = o.clear ?? 0.5
  if (o.bonnet) {
    const waist = lo + 1.0
    const m = monocoque(f, { L: length, W: cabW, H, lo, z, floor: waist, tuck: 0.08, corner: 0.12, nose: [[0, waist - 0.1], [0.2, waist], [o.bonnet, waist + 0.1], [o.bonnet + 0.35, H - 0.16], [o.bonnet + 0.7, H]] })
    const a = m.front + o.bonnet + 0.2
    f.pane = pane(a + 0.85, waist + 0.14, H - 0.06, cabW / 2 - 0.12, m.end - 0.1, 9, { wall: true, right: righty(o) })
    windows(f, m.hull, [[a, a + 0.85]], waist + 0.16, H - 0.28, 0.14)
    glass(f, m.hull, 'z-', [[-cabW * 0.42, waist + 0.2], [cabW * 0.42, waist + 0.2], [cabW * 0.39, H - 0.24], [-cabW * 0.39, H - 0.24]])
    face(f, m.hull, cabW / 2 - 0.06, lo + 0.42, { shape: 'round', size: 0.12, grille: [0.4, lo + 0.2, waist - 0.16, 6] })
    f.sides((s) => f.tube([[s * (cabW / 2 - 0.03), lo + 0.5, a + 1.02], [s * (cabW / 2 - 0.03), H + 0.35, a + 1.02]], 0.06, M.chrome, 10))
    mirror(f, cabW / 2, waist + 0.4, a + 0.05, 1.5, M.chrome)
    return m
  }
  const waist = lo + (H - lo) * 0.47
  const m = monocoque(f, { L: length, W: cabW, H, lo, z, floor: waist, tuck: 0.05, corner: 0.16, nose: [[0, waist], [0.07, waist + 0.15], [0.2, H - 0.25], [0.5, H]] })
  const a = m.front + 0.24
  f.pane = pane(a + 0.92, waist + 0.03, H - 0.1, cabW / 2 - 0.12, Math.max(a + 1.05, m.end - 0.1), 9, { wall: true, right: righty(o) })
  windows(f, m.hull, [[a, a + Math.min(0.85, length - 0.6)]], waist + 0.04, H - 0.36, 0.1)
  glass(f, m.hull, 'z-', [[-cabW * 0.44, waist], [cabW * 0.44, waist], [cabW * 0.41, H - 0.34], [-cabW * 0.41, H - 0.34]])
  face(f, m.hull, cabW / 2 - 0.05, lo + 0.2, { size: 0.13, grille: [0.62, lo + 0.38, waist - 0.14, 5] })
  f.box(0, lo + 0.02, m.front - 0.02, cabW * 0.98, 0.24, 0.16, M.iron, { r: 0.05 })
  plate(f, lo + 0.02, m.front - 0.1, -1, o)
  mirror(f, cabW / 2, waist + (cabW < 2 ? 0.25 : 0.45), a - 0.1, cabW < 2 ? 0.85 : 1.6, M.black)
  if (f.fine) {
    both((axis) => {
      f.rect(m.hull, axis, a - 0.05, lo + 0.1, a - 0.038, waist + 0.02, M.seal, 0.003)
      f.rect(m.hull, axis, a + 0.92, lo + 0.1, a + 0.932, H - 0.3, M.seal, 0.003)
    })
    handles(f, () => cabW / 2 + 0.006, waist - 0.12, [a + 0.78], M.black)
    f.sides((s) => f.box(s * (cabW / 2 - 0.06), lo - 0.12, a + 0.25, 0.16, 0.05, 0.5, M.steel))
  }
  if (o.fairing) {
    const q = m.end - length * 0.36
    f.loft(
      [[-0.42, 0.04], [0, 0.34], [0.4, 0.62]].map(([d, h]) => [[-cabW * 0.4, H - 0.02, q + d], [cabW * 0.4, H - 0.02, q + d], [cabW * 0.34, H + h, q + d], [-cabW * 0.34, H + h, q + d]]),
      M.paint,
    )
  }
  return m
}
const PI2 = Math.PI * 2
const BOXES = {
  // Caisses et outils posés sur un châssis : (f, o, avant, arrière, plancher, largeur)
  box(f, o, a, b, y, w) {
    const h = o.H - y
    f.box(0, y + h / 2, (a + b) / 2, w, h, b - a, o.boxMat ?? M.white, { r: 0.03 })
    f.sides((s) => {
      f.box(s * (w / 2 - 0.02), y + h - 0.04, (a + b) / 2, 0.08, 0.09, b - a + 0.02, M.steel)
      f.box(s * (w / 2 - 0.02), y + 0.05, (a + b) / 2, 0.08, 0.1, b - a + 0.02, M.steel)
      if (o.band) f.box(s * (w / 2 + 0.004), y + h * 0.45, (a + b) / 2, 0.01, h * 0.22, b - a - 0.3, o.band, { r: 0 })
      if (f.fine) f.box(s * w * 0.25, y + h / 2, b + 0.01, w * 0.46, h - 0.14, 0.02, M.white)
      f.box(s * 0.05, y + h / 2, b + 0.03, 0.025, h - 0.2, 0.025, M.steel)
    })
    if (o.cooler) f.box(0, y + h * 0.78, a - 0.16, w * 0.74, 0.5, 0.34, M.white, { r: 0.05 })
  },
  curtain(f, o, a, b, y, w) {
    const h = o.H - y
    f.box(0, y + h / 2, (a + b) / 2, w - 0.05, h, b - a, M.paint, { r: 0.03 })
    const n = Math.round((b - a) / 0.55)
    f.sides((s) => {
      for (let i = 0; i <= n; i++) {
        const z = a + 0.04 + ((b - a - 0.08) * i) / n
        f.box(s * (w / 2 - 0.022), y + h / 2, z, 0.012, h - 0.12, 0.045, M.iron, { r: 0 })
        if (f.fine) f.box(s * (w / 2 - 0.012), y + 0.2, z, 0.02, 0.14, 0.055, M.steel, { r: 0 })
      }
      f.box(s * (w / 2 - 0.015), y + h - 0.07, (a + b) / 2, 0.05, 0.14, b - a, M.white)
      f.box(s * (w / 2 - 0.02), y + 0.05, (a + b) / 2, 0.07, 0.12, b - a, M.steel)
    })
    f.box(0, y + h / 2, b + 0.01, w * 0.94, h - 0.1, 0.03, M.white)
  },
  flat(f, o, a, b, y, w) {
    f.box(0, y + 0.05, (a + b) / 2, w, 0.12, b - a, M.plank)
    f.box(0, y + 0.3 + w * 0.11, a + 0.04, w, 0.4 + w * 0.22, 0.08, M.steel)
    f.sides((s) => f.box(s * (w / 2 - 0.02), y + 0.05, (a + b) / 2, 0.06, 0.16, b - a, M.iron))
    if (o.load === 'pipes') for (let i = 0; i < 9; i++) f.tube([[-0.8 + (i % 5) * 0.38 + (i > 4 ? 0.19 : 0), y + 0.29 + (i > 4 ? 0.33 : 0), a + 0.3], [-0.8 + (i % 5) * 0.38 + (i > 4 ? 0.19 : 0), y + 0.29 + (i > 4 ? 0.33 : 0), b - 0.1]], 0.18, M.concrete, 12)
    if (o.load === 'crates') for (let i = 0; i < 4; i++) f.box((i % 2 ? 1 : -1) * w * 0.23, y + 0.11 + (b - a) * (i ? 0.11 : 0.15), a + (b - a) * (0.3 + (i >> 1) * 0.42), w * 0.38, (b - a) * (i ? 0.22 : 0.3), (b - a) * 0.34, i % 3 ? M.plank : M.olive)
    if (o.load === 'logs') for (let i = 0; i < 10; i++) f.tube([[-0.78 + (i % 5) * 0.39 + (i > 4 ? 0.2 : 0), y + 0.3 + (i > 4 ? 0.34 : 0), a + 0.25], [-0.78 + (i % 5) * 0.39 + (i > 4 ? 0.2 : 0), y + 0.3 + (i > 4 ? 0.34 : 0), b + 0.2]], 0.19, M.wood, 10)
  },
  tipper(f, o, a, b, y, w) {
    const h = o.bedH ?? 1.1
    f.loft(
      [[a, 0.94], [a + 0.06, 1], [b - 0.1, 1], [b, 0.97]].map(([z, k]) => [[-w * 0.44, y + 0.1, z], [w * 0.44, y + 0.1, z], [(w / 2) * k, y + h * 0.5, z], [(w / 2) * k, y + h, z], [-(w / 2) * k, y + h, z], [-(w / 2) * k, y + h * 0.5, z]]),
      M.paint,
      { crease: 20 },
    )
    f.box(0, y + h - 0.03, (a + b) / 2, w * 0.9, 0.1, b - a - 0.16, M.soil, { r: 0.03 })
    f.ball(0, y + h - 0.03, (a + b) / 2, w * 0.42, 0.26, (b - a) * 0.45, M.soil, 14)
    for (let i = 0; i < 9; i++) f.ball(Math.sin(i * 2.4) * w * 0.24, y + h + 0.12 - Math.abs(i - 4) * 0.02, (a + b) / 2 + (b - a) * (i - 4) * 0.075, 0.12 + (i % 3) * 0.05, 0.08, 0.13 + (i % 2) * 0.05, M.soil, 7)
    f.sides((s) => {
      for (const t of [0.15, 0.4, 0.65, 0.9]) f.box(s * (w / 2 + 0.01), y + h * 0.72, a + (b - a) * t, 0.06, h * 0.5, 0.09, M.paint)
    })
    f.box(0, y + h + 0.05, a - 0.35, w * 0.9, 0.05, 0.8, M.paint)
  },
  tank(f, o, a, b, y, w) {
    const r = Math.min(w / 2, (o.H - y) / 2) * 0.98
    f.at(0, y + r, 0, () => f.at(0, 0, 0, () => f.spin([[0.01, a - 0.02], [r * 0.7, a + 0.03], [r * 0.95, a + 0.14], [r, a + 0.3], [r, b - 0.3], [r * 0.95, b - 0.14], [r * 0.7, b - 0.03], [0.01, b + 0.02]].map(([q, z]) => [q, -z]), o.tank ?? M.chrome, 24), { yaw: Math.PI / 2 }))
    for (const t of [0.2, 0.5, 0.8]) {
      f.turn(0, y + r * 2 - 0.03, a + (b - a) * t, [[0.24, 0], [0.24, 0.1], [0.2, 0.13]], M.steel, 12)
      f.at(0, y + r, a + (b - a) * (t - 0.1), () => f.spin([[r + 0.015, -0.03], [r + 0.015, 0.03]], M.steel, 24), { yaw: Math.PI / 2 })
    }
    f.box(0, y + r * 2 + 0.02, (a + b) / 2, 0.5, 0.03, (b - a) * 0.8, M.iron)
    f.sides((s) => f.box(s * w * 0.35, y + 0.12, (a + b) / 2, 0.2, 0.3, (b - a) * 0.8, M.iron))
  },
  mixer(f, o, a, b, y, w) {
    f.at(0, y + 1.25, (a + b) / 2, () => f.at(0, 0, 0, () => f.spin([[0.3, -2.0], [0.72, -1.75], [1.12, -0.75], [1.14, 0.25], [0.86, 1.2], [0.5, 1.85], [0.5, 1.95]].map(([r, z]) => [r * 0.97, (z * (b - a)) / 4.2]), M.paint, 22), { yaw: -Math.PI / 2 }), { pitch: 0.2 })
    f.box(0, y + 0.5, a + 0.25, 0.7, 1.1, 0.35, M.iron)
    f.box(0, y + 1, b - 0.35, 0.5, 2, 0.3, M.iron)
    f.at(0, y + 1.2, b - 0.12, () => f.box(0, 0, 0.1, 0.5, 0.06, 0.7, M.steel), { pitch: 0.9 })
  },
  garbage(f, o, a, b, y, w) {
    // Caisse de compaction nervurée, puis trémie relevable aux flancs sombres.
    const h = o.H - y,
      c = b - 1.15
    f.hull([[a, 0.97], [a + 0.08, 1], [c, 1]].map(([z, k]) => [z, [[0, y], [w / 2 - 0.1, y], [(w / 2 - 0.04) * k, y + h * 0.25], [(w / 2 - 0.03) * k, y + h * 0.8], [w / 2 - 0.2, y + h], [0, y + h + 0.03]]]), M.paint, { crease: 25 })
    f.sides((s) => {
      const n = f.fine ? 6 : 3
      for (let i = 0; i < n; i++) f.box(s * (w / 2 - 0.02), y + h * 0.48, a + 0.35 + (i * (c - a - 0.6)) / (n - 1), 0.05, h * 0.8, 0.09, M.paint)
      for (const t of [0.05, 0.86]) f.box(s * (w / 2 - 0.02), y + h * t, (a + c) / 2, 0.05, 0.1, c - a, M.paint)
      // Joues de la trémie, feux et marchepied des ripeurs.
      f.at(s * (w / 2 - 0.05), 0, 0, () => f.loft([-0.045, 0.045].map((x) => [[x, y - 0.3, c + 0.05], [x, y + h, c + 0.05], [x, y + h, c + 0.55], [x, y + h * 0.72, b + 0.1], [x, y + 0.2, b + 0.18], [x, y - 0.3, b - 0.15]]), M.paint, { crease: 20 }))
      f.box(s * (w / 2 - 0.13), y + h * 0.5, b + 0.16, 0.12, 0.42, 0.05, M.ruby)
      f.box(s * (w / 2 - 0.13), y + h * 0.58, b + 0.19, 0.09, 0.11, 0.02, M.tail)
      f.box(s * (w / 2 - 0.13), y + h * 0.44, b + 0.19, 0.09, 0.11, 0.02, M.amber)
      f.tube([[s * (w / 2 + 0.03), y + 0.4, b + 0.1], [s * (w / 2 + 0.05), y + 0.9, b + 0.16], [s * (w / 2 + 0.03), y + 1.3, b + 0.05]], 0.018, M.yellow, 6)
      f.box(s * (w / 2 - 0.16), y - 0.42, b + 0.14, 0.3, 0.04, 0.34, M.iron)
      for (let i = 0; i < 4; i++) f.box(s * (w / 2 - 0.27 - i * 0.16), y + 0.12, b + 0.195, 0.08, 0.16, 0.01, i % 2 ? M.white : M.red, { r: 0, roll: s * 0.5 })
    })
    f.box(0, y + h - 0.06, c + 0.3, w - 0.14, 0.12, 0.5, M.paint)
    f.at(0, y + h * 0.83, c + 0.86, () => f.box(0, 0, 0, w - 0.14, h * 0.4, 0.07, M.paint), { pitch: -0.72 })
    f.box(0, y + h * 0.36, c + 0.32, w - 0.14, h * 0.78, 0.1, M.seal)
    f.box(0, y + 0.1, b + 0.12, w - 0.14, 0.34, 0.14, M.iron)
    f.at(0, y + 0.02, c + 0.75, () => f.box(0, 0, 0, w - 0.14, 0.06, 0.85, M.iron), { pitch: 0.2 })
    f.box(0, y + 0.95, b - 0.05, w - 0.14, 0.09, 0.09, M.yellow)
    f.sides((s) => f.tube([[s * 0.7, y + h - 0.1, c - 0.3], [s * 0.7, y + h * 0.75, b - 0.1]], 0.045, M.steel, 8))
  },
  fire(f, o, a, b, y, w) {
    const h = o.H - y - (o.ladder ? 0.6 : 0.2)
    f.box(0, y + h / 2, (a + b) / 2, w, h, b - a, M.paint, { r: 0.04 })
    f.sides((s) => {
      for (let i = 0; i < 3; i++) {
        const z = a + 0.2 + ((b - a - 0.4) * (i + 0.5)) / 3
        f.box(s * (w / 2 + 0.005), y + h * 0.46, z, 0.02, h * 0.72, (b - a) / 3 - 0.2, M.alloy)
        if (f.fine) for (let j = 1; j < 9; j++) f.box(s * (w / 2 + 0.016), y + h * (0.1 + j * 0.08), z, 0.006, 0.009, (b - a) / 3 - 0.2, M.steel, { r: 0 })
        f.box(s * (w / 2 + 0.022), y + h * 0.14, z, 0.02, 0.035, (b - a) / 3 - 0.5, M.black)
      }
      f.box(s * (w / 2 + 0.006), y + h * 0.9, (a + b) / 2, 0.02, 0.1, b - a, M.yellow, { r: 0 })
    })
    if (o.word) f.sides((s) => f.text(o.word, s * 1.25, o.cabH ? 1.3 : 1.28, -o.L / 2 + 1.2, 0.2, M.white, { yaw: (s * PI2) / 4, bold: 0.2 }))
    if (o.ladder) {
      f.turn(0, y + h, b - 0.9, [[0.7, 0], [0.7, 0.2], [0.55, 0.32]], M.iron, 18)
      f.at(0, y + h + 0.34, (a + b) / 2 - 0.45, () => {
        f.sides((s) => {
          f.box(s * 0.36, 0.14, 0, 0.05, 0.06, b - a + 1.5, M.steel)
          f.box(s * 0.36, -0.08, 0, 0.06, 0.07, b - a + 1.5, M.steel)
        })
        const n = f.fine ? 20 : 8
        for (let i = 0; i < n; i++) f.box(0, -0.08, (i / (n - 1) - 0.5) * (b - a + 1.3), 0.7, 0.035, 0.035, M.steel, { r: 0 })
        // Nacelle repliée : plancher, garde-corps et montants.
        const q = -(b - a + 1.5) / 2 - 0.3
        f.box(0, -0.08, q, 1.3, 0.05, 0.7, M.iron)
        for (const t of [-1, 1]) {
          f.box(0, 0.32, q + t * 0.33, 1.3, 0.04, 0.04, M.steel)
          f.sides((s) => f.box(s * 0.63, 0.12, q + t * 0.33, 0.04, 0.42, 0.04, M.steel))
        }
      })
    } else {
      f.box(0.3, y + h + 0.14, (a + b) / 2, 0.45, 0.16, b - a - 0.5, M.steel)
      for (let i = 0; i < 2; i++) f.at(-0.55, y + h + 0.2, a + 0.9 + i * 1.1, () => f.spin([[0.16, -0.3], [0.16, 0.3]], M.red, 14))
    }
  },
  tow(f, o, a, b, y, w) {
    f.box(0, y + 0.06, (a + b) / 2, w, 0.12, b - a, M.iron)
    f.sides((s) => f.box(s * (w / 2 - 0.05), y + 0.16, (a + b) / 2, 0.1, 0.12, b - a, M.yellow))
    f.box(0, y + 0.5, a + 0.25, w * 0.8, 0.9, 0.3, M.paint)
    f.tube([[0, y + 0.3, a + 0.6], [0, y + 1.5, b - 0.5]], 0.1, M.yellow, 8)
    f.tube([[0, y + 1.5, b - 0.5], [0, y + 0.5, b - 0.3]], 0.02, M.iron, 5)
    f.box(0, y - 0.15, b + 0.25, w * 0.75, 0.1, 0.12, M.iron)
  },
  carrier(f, o, a, b, y, w) {
    f.at(0, y + 0.12, (a + b) / 2, () => f.sides((s) => f.box(s * w * 0.3, 0, 0.1, w * 0.34, 0.08, b - a + 0.4, M.steel)), { pitch: 0.03 })
    for (const t of [0.05, 0.5, 0.95]) f.box(0, y + 0.06, a + (b - a) * t, w, 0.1, 0.12, M.iron)
  },
  crane(f, o, a, b, y, w) {
    f.box(0, y + 0.1, (a + b) / 2, w, 0.22, b - a, M.iron)
    f.turn(0, y + 0.2, a + 1.2, [[0.7, 0], [0.7, 0.22], [0.6, 0.3]], M.iron, 18)
    f.box(0, y + 1, a + 1.5, 1.5, 1.1, 1.8, M.paint, { r: 0.08 })
    f.box(-0.72, y + 1.2, a + 0.6, 0.75, 1.3, 1.1, pane(a + 0.9, y + 1.05, y + 1.85, 1.09, a + 1.14, 9), { r: 0.08 })
    // Flèche télescopique repliée au-dessus de la cabine, comme sur route.
    const len = b - a + 1.9
    f.at(0.1, y + 1.42, b - 0.2 - len / 2, () => {
      f.box(0, 0, 0, 0.62, 0.66, len, M.paint, { r: 0.05 })
      for (const q of [0.06, 0.13]) f.box(0, 0, -len * 0.5 - q * 1.4, 0.56 - q, 0.58 - q, 0.2, M.steel)
      f.box(0, -0.1, -len * 0.5 - 0.3, 0.3, 0.7, 0.16, M.iron)
    })
    f.sides((s) => {
      for (const z of [a + 0.15, b - 0.2]) f.box(s * (w / 2 + 0.1), y - 0.28, z, 0.3, 0.7, 0.26, M.yellow)
    })
  },
  lift(f, o, a, b, y, w) {
    f.box(0, y + 0.3, (a + b) / 2, w, 0.6, b - a, M.white)
    f.turn(0, y + 0.6, b - 0.8, [[0.4, 0], [0.34, 0.5]], M.iron, 14)
    f.tube([[0, y + 1.1, b - 0.8], [0, y + 1.55, a - 0.4]], 0.12, M.paint, 8)
    f.tube([[0.18, y + 1.55, a - 0.4], [0.18, y + 1.8, b - 0.4]], 0.09, M.paint, 8)
    f.box(0.18, y + 1.7, b + 0.1, 0.9, 1, 0.8, M.white)
    f.box(0.18, y + 2.0, b + 0.1, 0.8, 0.45, 0.7, M.seal)
  },
  container(f, o, a, b, y, w) {
    container(f, 0, y, (a + b) / 2, w, 2.59, b - a, M.paint)
  },
  canvas(f, o, a, b, y, w) {
    const h = o.H - y
    f.box(0, y + 0.35, (a + b) / 2, w, 0.7, b - a, M.paint, { r: 0.03 })
    f.hull([[a, 0.98], [a + 0.05, 1], [b - 0.05, 1], [b, 0.98]].map(([z, k]) => [z, [[0, y + 0.66], [(w / 2 - 0.02) * k, y + 0.66], [(w / 2) * k, y + h * 0.78], [(w / 2 - 0.22) * k, y + h - 0.06], [0, y + h * k]]]), M.canvas, { crease: 55 })
    for (let i = 0; i < 5; i++) f.sides((s) => f.box(s * (w / 2 + 0.01), y + h * 0.52, a + 0.1 + ((b - a - 0.2) * i) / 4, 0.03, h * 0.5, 0.05, M.olive, { r: 0 }))
    f.box(0, y + 1.25, b + 0.005, w * 0.7, h - 1.4, 0.02, M.seal)
  },
  cage(f, o, a, b, y, w) {
    const h = o.bedH ?? 1.3
    f.box(0, y + 0.05, (a + b) / 2, w, 0.1, b - a, M.plank)
    f.sides((s) => {
      for (let j = 0; j < 4; j++) f.box(s * (w / 2 - 0.02), y + 0.2 + (j * h) / 3.6, (a + b) / 2, 0.03, 0.1, b - a, M.plank)
      for (const t of [0.02, 0.35, 0.67, 0.98]) f.box(s * (w / 2 - 0.02), y + h / 2, a + (b - a) * t, 0.06, h, 0.06, M.iron)
    })
    for (const z of [a + 0.03, b - 0.03]) for (let j = 0; j < 4; j++) f.box(0, y + 0.2 + (j * h) / 3.6, z, w, 0.1, 0.03, M.plank)
    for (const [x, z, t] of [[-0.3, 0.3, 0.5], [0.34, 0.45, 0.42], [-0.1, 0.72, 0.55]]) f.ball(x * w, y + 0.35, a + (b - a) * z, 0.38, t * 0.75, 0.42, M.canvas, 8)
  },
}
export function container(f, x, y, z, w, h, d, mat) {
  // Tôle réellement ondulée : une nervure tous les 28 cm.
  f.at(x, y, z, () => {
    const n = f.fine ? Math.round((d - 0.3) / 0.28) : 0
    f.box(0, h / 2, 0, w - 0.1, h - 0.06, d - 0.06, mat, { r: 0 })
    f.sides((s) => {
      for (let i = 0; i < n; i++) f.box(s * (w / 2 - 0.045), h / 2, ((i + 0.5) / n - 0.5) * (d - 0.3), 0.06, h - 0.28, 0.14, mat, { r: 0.02 })
      for (const t of [-1, 1]) f.box(s * (w / 2 - 0.06), h / 2, t * (d / 2 - 0.06), 0.14, h, 0.14, mat)
      for (const t of [0.07, h - 0.06]) f.box(s * (w / 2 - 0.05), t, 0, 0.1, 0.13, d, mat)
    })
    for (const t of [-1, 1]) for (const q of [0.07, h - 0.06]) f.box(0, q, t * (d / 2 - 0.05), w, 0.13, 0.1, mat)
    const m = f.fine ? Math.round((w - 0.3) / 0.28) : 0
    for (let i = 0; i < m; i++) f.box(((i + 0.5) / m - 0.5) * (w - 0.3), h / 2, -d / 2 + 0.045, 0.14, h - 0.28, 0.06, mat)
    f.sides((s) => {
      f.box(s * (w / 4), h / 2, d / 2 - 0.02, w / 2 - 0.1, h - 0.24, 0.05, mat)
      for (const k of [0.13, 0.37]) {
        f.tube([[s * w * k, 0.12, d / 2 + 0.035], [s * w * k, h - 0.12, d / 2 + 0.035]], 0.02, M.steel, 6)
        f.box(s * w * k, h * 0.42, d / 2 + 0.05, 0.24, 0.035, 0.03, M.steel)
      }
    })
  })
}

export function truck(f, o) {
  const { L, W, H, E } = o
  const R = o.R ?? 0.48
  const cabH = o.cabH ?? Math.min(H, 2.9)
  const length = o.cab ?? 2.05
  const front = -L / 2
  const clear = o.clear ?? (R > 0.45 ? 0.5 : 0.36)
  const cabW = Math.min(W, 2.48)
  const m = tractor(f, { ...o, clear }, front + length / 2, length, cabW, cabH)
  const a = m.end + 0.1,
    b = L / 2
  const deck = o.deck ?? R * 2 + 0.12
  f.sides((s) => f.box(s * 0.42, deck - 0.16, (front + 0.4 + b) / 2, 0.09, 0.22, b - front - 0.5, M.iron))
  const over = o.over ?? (o.bonnet ? 0.95 : R > 0.45 ? 1.35 : 1.05)
  const axles = [front + over, front + over + E]
  for (let i = 1; i < (o.axles ?? 2) - 1; i++) axles.push(front + over + E + i * (R * 2 + 0.25) * (o.axles === 3 && E > 5 ? -1 : 1))
  well(f, m.hull, axles[0], R, R * 1.14, m.flank, cabW / 2, null, clear + 0.05)
  axles.forEach((z, i) => {
    f.sides((s) => f.wheel(s * (cabW / 2 - 0.16), R, z, R, i ? 0.26 : 0.3, 'truck', s, i > 0 && !o.single))
    f.tube([[-cabW / 2 + 0.3, R, z], [cabW / 2 - 0.3, R, z]], 0.07, M.iron, 6)
    if (i) f.sides((s) => f.box(s * (cabW / 2 - 0.2), R * 2 + 0.03, z, 0.5, 0.025, R * 1.7, M.black))
  })
  // Un camion de pompiers descend ses coffres entre les roues, avec un
  // passage de roue découpé au droit de chaque essieu arrière.
  if (o.body === 'fire') {
    const stops = axles.slice(1).sort((p, q) => p - q)
    const cuts = [a, ...stops.flatMap((z) => [z - R - 0.12, z + R + 0.12]), b]
    for (let i = 0; i < cuts.length; i += 2) {
      const d = cuts[i + 1] - cuts[i]
      if (d < 0.25) continue
      f.sides((s) => {
        f.box(s * (W / 2 - 0.26), (deck + 0.42) / 2 + 0.01, (cuts[i] + cuts[i + 1]) / 2, 0.52, deck - 0.4, d, M.paint, { r: 0.03 })
        f.box(s * (W / 2 + 0.002), (deck + 0.42) / 2 + 0.01, (cuts[i] + cuts[i + 1]) / 2, 0.02, deck - 0.56, d - 0.14, M.steel)
      })
    }
  }
  if (o.body) BOXES[o.body](f, { ...o }, a, b, deck, W)
  f.sides((s) => {
    f.box(s * (cabW / 2 - 0.3), R + 0.1, a + 0.75, 0.5, 0.5, 0.9, s > 0 ? M.chrome : M.iron, { r: 0.1 })
    f.box(s * (W / 2 - 0.3), deck - 0.2, b - 0.02, W * 0.136, 0.12, 0.06, M.tail)
  })
  f.box(0, deck - (o.single ? 0.34 : 0.42), b - 0.06, W * 0.9, 0.12, 0.1, M.iron)
  plate(f, deck - 0.24, b + 0.01, 1, o)
  if (o.siren) lightbar(f, cabH, m.front + 0.7, cabW * 0.7, o.beacon ?? M.blue)
  if (o.beacon === M.orange) f.turn(0.6, cabH, m.front + 0.7, [[0.1, 0], [0.1, 0.14], [0.05, 0.19]], M.orange, 12)
  if (o.trailer) {
    // Semi-remorque : sellette, béquilles et trois essieux.
    const t = o.trailer
    const ta = a + 0.3
    f.box(0, deck + 0.02, ta + 0.6, 1, 0.1, 1, M.iron)
  }
  return m
}

// Ensemble articulé : tracteur et remorque en une seule pièce immobilisée.
export function semi(f, o) {
  const { L, W, H } = o
  const front = -L / 2,
    R = 0.5
  const length = o.cab ?? 2.3
  const m = tractor(f, { ...o, clear: 0.5, fairing: !o.bonnet && H > 3.7 }, front + length / 2, length, 2.48, o.cabH ?? 3.3)
  well(f, m.hull, front + (o.bonnet ? 1 : 1.4), R, R * 1.14, m.flank, 1.24, null, 0.55)
  const ta = m.end + 0.55,
    b = L / 2
  const drive = ta + 0.9
  const wheels = [front + (o.bonnet ? 1 : 1.4), drive, drive + (o.bonnet ? 1.3 : 99), b - 3.6, b - 2.3, b - 1.0].filter((z) => z < b)
  wheels.forEach((z, i) => f.sides((s) => f.wheel(s * 1.06, R, z, R, 0.3, 'truck', s, i > 0 && i < wheels.length - 3)))
  f.sides((s) => {
    f.box(s * 0.42, 0.96, (m.end + drive) / 2 + 0.4, 0.1, 0.22, drive - m.end + 2, M.iron)
    f.box(s * 0.5, 1.12, (ta + b) / 2, 0.12, 0.24, b - ta, M.iron)
    f.box(s * 0.75, 0.62, drive + 2.3, 0.12, 1.1, 0.14, M.steel)
    f.box(s * (W / 2 - 0.3), 1, b + 0.02, 0.36, 0.13, 0.05, M.tail)
    f.box(s * (W / 2 - 0.04), 0.78, (drive + b) / 2 + 0.2, 0.04, 0.38, b - drive - 6, M.steel)
    f.turn(s * 1, 0.55, m.end - 0.1, [[0.3, 0], [0.3, 0.55]], M.chrome, 14)
  })
  f.box(0, 0.62, b - 0.03, W * 0.92, 0.12, 0.1, M.iron)
  BOXES[o.body ?? 'box'](f, { ...o, H }, ta, b, 1.24, W)
}

export function bus(f, o) {
  const { L, W, H, E } = o
  const R = o.R ?? 0.48,
    lo = o.clear ?? 0.3
  const waist = o.waist ?? 1.15
  const nose = o.bonnet
    ? [[0, lo + 0.85], [0.3, lo + 0.95], [o.bonnet, lo + 1.05], [o.bonnet + 0.3, H - 0.35], [o.bonnet + 0.7, H]]
    : [[0, waist], [0.08, waist + 0.2], [0.24, H - 0.35], [0.6, H]]
  const m = monocoque(f, { L, W, H, lo, nose, rear: 0.2, floor: waist, tuck: 0.05, corner: 0.2, plan: 0.1 })
  const { hull, front, end, half } = m
  const w = half - 0.05
  const y0 = waist + 0.02,
    y1 = (o.deck2 ? H * 0.5 : H) - 0.42
  const a = front + (o.bonnet ? o.bonnet + 0.4 : 0.32),
    n = o.panes ?? Math.max(4, Math.round((end - a) / 1.35))
  f.pane = pane(a + 1, waist + 0.06, (o.deck2 ? H * 0.52 : H) - 0.14, half - 0.1, end - 0.2, 0.84, { right: righty(o) })
  const bay = (end - 0.35 - a) / n
  for (const [u, v] of o.deck2 ? [[y0, y1], [H * 0.56, H - 0.4]] : [[y0, y1]])
    windows(f, hull, Array.from({ length: n }, (_, i) => [a + i * bay + 0.035, a + (i + 1) * bay - 0.035]), u, v)
  // Bande vitrée continue : les trumeaux sont noirs, pas peints.
  if (f.fine && !o.bonnet) for (const [u, v] of o.deck2 ? [[y0, y1], [H * 0.56, H - 0.4]] : [[y0, y1]]) both((axis) => f.rect(hull, axis, a, u - 0.02, end - 0.32, v + 0.03, M.seal, 0.0028))
  const top = o.bonnet ? lo + 1.12 : waist - 0.1
  glass(f, hull, 'z-', [[-w + 0.06, top], [w - 0.06, top], [w - 0.12, y1 + 0.02], [-w + 0.12, y1 + 0.02]])
  if (o.deck2) glass(f, hull, 'z-', [[-w + 0.1, H * 0.56], [w - 0.1, H * 0.56], [w - 0.14, H - 0.4], [-w + 0.14, H - 0.4]])
  glass(f, hull, 'z+', [[-w * 0.8, waist + 0.15], [w * 0.8, waist + 0.15], [w * 0.76, y1], [-w * 0.76, y1]])
  if (!o.bonnet) f.rect(hull, 'z-', -w * 0.72, H - 0.33, w * 0.72, H - 0.12, M.seal, 0.006)
  if (!o.bonnet) f.rect(hull, 'z-', -w * 0.62, H - 0.29, w * 0.62, H - 0.16, o.dark ? M.black : M.bulb, 0.011)
  face(f, hull, w, lo + 0.32, { shape: o.lamps, size: 0.12, grille: o.bonnet ? [0.45, lo + 0.25, lo + 0.75, 6] : undefined })
  f.rect(hull, 'z-', -w, lo, w, lo + 0.16, M.black, 0.02)
  tails(f, hull, half, lo + 0.35, lo + 0.95, 0.16)
  f.rect(hull, 'z+', -w * 0.55, lo + 0.2, w * 0.55, lo + 0.62, M.seal, 0.006)
  plate(f, lo + 0.1, front - 0.012, -1, o)
  plate(f, lo + 0.12, end, 1, o)
  const over = o.over ?? (o.bonnet ? 1 : 2.5)
  const axles = [front + over, front + over + E, ...(o.axles === 3 ? [front + over + E + 1.35] : [])]
  for (const z of axles) well(f, hull, z, R, R * 1.14, m.flank, half, null, lo + 0.05)
  axles.forEach((z, i) => f.sides((s) => f.wheel(s * (m.flank(z, R) - 0.16), R, z, R, 0.28, 'truck', s, i > 0)))
  // Portes sur le côté du trottoir
  const side = o.left ? 'x-' : 'x+'
  for (const z of o.doors ?? [front + 0.95, front + over + E * 0.5])
    for (const k of [-1, 1]) {
      f.rect(hull, side, z + k * 0.33 - 0.31, lo + 0.06, z + k * 0.33 + 0.31, y1 + 0.03, M.seal, 0.01)
      f.rect(hull, side, z + k * 0.33 - 0.25, lo + 0.14, z + k * 0.33 + 0.25, y1 - 0.02, f.pane, 0.015)
    }
  if (f.fine)
    both((axis) => {
      if (o.stripe) f.rect(hull, axis, front + 0.3, lo + 0.35, end - 0.1, lo + 0.6, o.stripe, 0.004)
      for (let i = 1; i < n; i++) f.rect(hull, axis, a + i * bay - 0.005, lo + 0.05, a + i * bay + 0.005, waist, M.seal, 0.003)
    })
  mirror(f, half, H - 0.75, front + 0.05, 1.7, M.black)
  if (o.ac !== false) f.box(0, H + 0.1, end - L * 0.3, W * 0.66, 0.24, Math.min(2.6, L * 0.25), M.white, { r: 0.07 })
  if (o.ac !== false) f.box(0, H + 0.06, front + L * 0.3, W * 0.4, 0.13, 0.8, M.white, { r: 0.05 })
  if (o.bellows) {
    const z = o.bellows
    for (let i = 0; i < (f.fine ? 9 : 3); i++) f.box(0, (lo + H) / 2 + 0.06, z + (i / (f.fine ? 8 : 2) - 0.5) * 1.1, W + (i % 2 ? 0.02 : 0.07), H - lo + (i % 2 ? 0.04 : 0.1), 0.1, M.black, { r: 0.03 })
  }
  if (o.word) badge(f, o, m.flank, 0.3, H - 0.28, 0.17)
  if (o.pole)
    f.sides((s) => f.tube([[s * 0.35, H, 0], [s * 0.35, H + 0.9, 2.6], [s * 0.35, H + 1.6, 5]], 0.03, M.iron, 6))
  if (o.pantograph) {
    f.tube([[-0.5, H + 0.1, 0], [-0.4, H + 0.6, 0.9], [-0.6, H + 1.2, 0], [0.6, H + 1.2, 0], [0.4, H + 0.6, 0.9], [0.5, H + 0.1, 0]], 0.03, M.iron, 6)
  }
  return m
}

// Deux et trois roues
export function bike(f, o) {
  const { L, E, R } = o
  const kind = o.kind
  const za = -E / 2 - (o.shift ?? 0),
    zb = za + E
  const rr = o.rear ?? R
  const tw = o.tyre ?? 0.13
  const rim = o.rim ?? 'sport'
  const seat = o.seat ?? 0.8
  const paint = M.paint
  f.wheel(0, R, za, R, tw, rim, 1)
  if (!o.twin) f.wheel(0, rr, zb, rr, tw * (kind === 'bicycle' ? 1 : 1.25), rim, 1)
  const head = [0, o.head ?? seat + 0.12, za + (o.rake ?? 0.36)]
  const bar = [0, o.bar ?? head[1] + 0.14, head[2] + 0.06]
  f.sides((s) => {
    const x = s * (tw / 2 + (kind === 'bicycle' ? 0.025 : 0.045))
    f.tube([[x, R, za], [x, head[1], head[2] - 0.02]], kind === 'bicycle' ? 0.012 : 0.026, kind === 'bicycle' ? paint : M.chrome, 8)
  })
  f.box(0, head[1] - 0.04, head[2] - 0.02, tw + 0.12, 0.05, 0.08, M.iron)
  const wide = o.wide ?? 0.36
  f.tube([[-wide, bar[1] - 0.02, bar[2] + 0.13], [-wide * 0.45, bar[1], bar[2]], [wide * 0.45, bar[1], bar[2]], [wide, bar[1] - 0.02, bar[2] + 0.13]], 0.013, M.iron, 7)
  f.sides((s) => f.tube([[s * wide, bar[1] - 0.02, bar[2] + 0.13], [s * (wide - 0.13), bar[1] - 0.012, bar[2] + 0.085]], 0.02, M.black, 7))

  if (kind === 'bicycle') {
    const bb = [0, 0.29, za + E * 0.57],
      st = [0, seat - 0.12, bb[2] + 0.17]
    const hd = [0, head[1] - 0.05, head[2]]
    const low = o.step ? [0, 0.42, za + E * 0.42] : null
    f.tube(low ? [hd, low, bb] : [[0, hd[1] - 0.1, hd[2]], bb], 0.02, paint, 8)
    if (!low) f.tube([hd, st], 0.017, paint, 8)
    f.tube([bb, [0, seat - 0.05, st[2] + 0.03]], 0.016, paint, 8)
    f.sides((s) => {
      f.tube([[s * 0.02, st[1], st[2]], [s * 0.05, rr, zb]], 0.009, paint, 6)
      f.tube([[s * 0.02, bb[1], bb[2]], [s * 0.05, rr, zb]], 0.01, paint, 6)
      f.box(s * 0.13, bb[1] + s * 0.16, bb[2], 0.09, 0.02, 0.07, M.black)
      f.box(s * 0.07, bb[1] + s * 0.08, bb[2], 0.014, 0.17, 0.02, M.steel)
    })
    f.at(0.045, bb[1], bb[2], () => f.spin([[0.09, -0.004], [0.09, 0.004]], M.iron, 14))
    f.ball(0, seat, st[2] + 0.06, 0.07, 0.03, 0.13, M.black, 10)
    if (o.fenders !== false)
      for (const [z, r] of [[za, R], [zb, rr]])
        f.tube(steps(0.15, 2.3, 7).map((a) => [0, r + Math.sin(a) * (r + 0.03), z + Math.cos(a) * (r + 0.03)]), 0.018, paint, 5)
    if (o.basket) {
      f.box(0, bar[1] - 0.13, za + 0.06, 0.34, 0.03, 0.26, M.wood)
      for (const [x, z, w, d] of [[0, -0.07, 0.36, 0.02], [0, 0.19, 0.36, 0.02], [0.17, 0.06, 0.02, 0.27], [-0.17, 0.06, 0.02, 0.27]]) f.box(x, bar[1] - 0.02, za + z, w, 0.22, d, M.wood)
    }
    if (o.rackBox) f.box(0, rr * 2 + 0.28, zb - 0.02, 0.42, 0.4, 0.42, o.rackBox, { r: 0.04 })
    if (o.cargo) {
      // Biporteur : caisse en bois entre la roue avant et la selle.
      const z = za + 0.72
      f.box(0, 0.3, z, 0.6, 0.05, 0.85, M.plank)
      f.sides((s) => f.box(s * 0.3, 0.52, z, 0.03, 0.44, 0.86, M.plank))
      for (const t of [-0.42, 0.42]) f.box(0, 0.52, z + t, 0.6, 0.44, 0.03, M.plank)
      f.tube([[0, R + 0.15, za + 0.16], [0, 0.26, z - 0.42], [0, 0.26, z + 0.5], bb], 0.03, paint, 8)
    }
    if (o.battery) f.box(0, 0.5, st[2] - 0.15, 0.08, 0.32, 0.11, M.black, { pitch: -0.2 })
    return
  }
  if (kind === 'kick') return

  if (kind === 'scooter') {
    const floor = 0.27
    // Tablier, plancher, coque arrière
    f.loft(steps(0, 1, f.fine ? 7 : 3).map((t) => {
      const y = floor + (head[1] + 0.02 - floor) * t,
        z = za + 0.34 + 0.09 * t - 0.06 * Math.sin(t * Math.PI),
        w = (0.2 + 0.04 * Math.sin(t * Math.PI)) * (o.fat ?? 1)
      return [[-w, y, z + 0.1], [-w * 0.6, y, z], [0, y, z - 0.05], [w * 0.6, y, z], [w, y, z + 0.1], [w * 0.5, y, z + 0.13], [-w * 0.5, y, z + 0.13]]
    }), paint, { crease: 60 })
    f.box(0, floor, za + E * 0.47, 0.36 * (o.fat ?? 1), 0.07, 0.42, M.black, { r: 0.03 })
    f.loft(steps(0, 1, f.fine ? 9 : 4).map((t) => {
      const z = za + E * 0.56 + t * (L / 2 + 0.02 - (za + E * 0.56) - 0.08)
      const h = seat - 0.06 - 0.05 * t,
        b = floor + 0.02 + 0.3 * t,
        w = (0.17 + 0.05 * Math.sin(Math.min(1, t * 1.3) * Math.PI)) * (o.fat ?? 1) * (t > 0.9 ? 0.7 : 1)
      return [[-w * 0.7, b, z], [w * 0.7, b, z], [w, (b + h) / 2, z], [w * 0.75, h, z], [-w * 0.75, h, z], [-w, (b + h) / 2, z]]
    }), paint, { crease: 60 })
    f.box(0, seat - 0.02, za + E * 0.56 + 0.38, 0.3, 0.1, 0.72, M.leather, { r: 0.045 })
    f.ball(0, head[1] + 0.06, head[2] - 0.02, 0.15, 0.11, 0.13, paint, 12)
    f.ball(0, head[1] + 0.06, head[2] - 0.11, 0.075, 0.065, 0.05, M.lamp, 10)
    f.tube(steps(0.5, 2.5, 6).map((a) => [0, R + Math.sin(a) * (R + 0.03), za + Math.cos(a) * (R + 0.03)]), 0.065, paint, 8)
    f.box(0, seat - 0.16, L / 2 - 0.02, 0.14, 0.07, 0.05, M.tail)
    f.at(0.14, rr + 0.02, zb - 0.05, () => f.spin([[0.11, -0.05], [0.11, 0.05]], M.iron, 12))
    f.tube([[0.16, 0.24, zb - 0.3], [0.17, 0.28, zb + 0.2]], [0.03, 0.05], M.steel, 8)
  } else {
    // Moto : bloc-moteur, réservoir, selle, échappement
    const mid = (za + zb) / 2 - 0.02
    f.box(0, 0.36, mid, 0.26, 0.28, 0.36, M.iron, { r: 0.05 })
    f.sides((s) => f.at(s * 0.14, 0.36, mid + 0.06, () => f.spin([[0.11, -0.03], [0.11, 0.025], [0.07, 0.04]], M.steel, 14)))
    const v = o.vee ? [-0.5, 0.42] : [-0.28]
    for (const a of v)
      f.at(0, 0.5, mid - 0.04, () => {
        for (let i = 0; i < (f.fine ? 6 : 2); i++) f.box(0, 0.05 + i * (f.fine ? 0.035 : 0.1), 0, o.vee ? 0.17 : 0.3, 0.016, 0.19, M.steel, { r: 0 })
        f.box(0, 0.14, 0, o.vee ? 0.12 : 0.24, 0.24, 0.14, M.iron)
        f.box(0, 0.27, 0, o.vee ? 0.16 : 0.27, 0.07, 0.17, M.steel, { r: 0.02 })
      }, { pitch: -a })
    f.tube([[0, head[1] - 0.05, head[2]], [0, 0.44, mid - 0.24], [0, 0.22, mid - 0.06], [0, 0.24, mid + 0.24], [0, seat - 0.12, mid + 0.34]], 0.022, o.frame ?? M.black, 8)
    f.sides((s) => f.tube([[s * 0.09, 0.36, mid + 0.2], [s * (tw * 0.7 + 0.05), rr, zb]], 0.03, M.iron, 8))
    const t0 = head[2] + 0.06,
      t1 = mid + 0.16
    const k = o.tank ?? 1
    f.loft(steps(0, 1, f.fine ? 9 : 4).map((t) => {
      const z = t0 + (t1 - t0) * t,
        r = Math.sin(Math.min(1, 0.12 + t * 1.02) * Math.PI * 0.86) ** 0.6
      const top = head[1] + 0.03 * k + 0.09 * k * r - 0.1 * t,
        b = seat - 0.06 - 0.03 * r,
        w = 0.16 * r * k + 0.02
      return Array.from({ length: f.fine ? 12 : 6 }, (_, i) => {
        const a = (i / (f.fine ? 12 : 6)) * 2 * Math.PI
        return [w * Math.cos(a), (top + b) / 2 + ((top - b) / 2) * Math.sin(a), z]
      })
    }), paint, { crease: 70 })
    const s1 = o.solo ? t1 + 0.38 : Math.min(zb + 0.18, L / 2 - 0.15)
    const kick = o.kick ?? 0.05
    f.loft(steps(0, 1, f.fine ? 7 : 3).map((t) => {
      const z = t1 - 0.05 + (s1 - t1 + 0.05) * t,
        y = seat - 0.03 + kick * t * t,
        w = (0.11 + 0.05 * Math.sin(Math.min(1, t * 1.4) * Math.PI)) * (t > 0.95 ? 0.6 : 1)
      return [[-w, y - 0.05, z], [w, y - 0.05, z], [w * 0.95, y + 0.02, z], [w * 0.4, y + 0.045, z], [-w * 0.4, y + 0.045, z], [-w * 0.95, y + 0.02, z]]
    }), M.leather, { crease: 60 })
    f.loft(steps(0, 1, f.fine ? 5 : 2).map((t) => {
      const z = t1 + 0.1 + (Math.max(s1, zb) + 0.12 - t1 - 0.1) * t,
        y = seat - 0.1 + kick * t,
        w = 0.12 - 0.07 * t
      return [[-w, y - 0.07 + 0.05 * t, z], [w, y - 0.07 + 0.05 * t, z], [w, y + 0.03, z], [-w, y + 0.03, z]]
    }), paint, { crease: 50 })
    for (const [z, r, a0, a1, w] of [[za, R, 0.7, 2.5, tw * 0.55], [zb, rr, 0.5, o.fender ? 2.4 : 1.3, tw * 0.72]])
      if (kind !== 'cross' || z === zb) f.tube(steps(a0, a1, 6).map((a) => [0, r + Math.sin(a) * (r + 0.025), z + Math.cos(a) * (r + 0.025)]), w, paint, 7)
    if (kind === 'cross') f.box(0, R * 2 + 0.14, za - 0.02, 0.16, 0.025, 0.62, paint, { pitch: -0.12 })
    f.box(0, seat - 0.07 + kick, Math.max(s1, zb) + 0.13, 0.14, 0.055, 0.05, M.tail)
    const px = 0.17
    f.tube([[px * 0.6, 0.52, mid - 0.26], [px, 0.26, mid - 0.16], [px, 0.24, mid + 0.24], [px + 0.02, o.pipe ?? 0.32, zb - 0.05], [px + 0.02, (o.pipe ?? 0.32) + 0.05, zb + 0.24]], [0.025, 0.025, 0.028, 0.05, 0.05], M.chrome, 10)
    const front = [0, head[1] - 0.02, head[2] - 0.13]
    if (kind === 'sportbike' || o.fairing) {
      const tall = o.fairing ?? 1
      f.loft(steps(0, 1, f.fine ? 8 : 4).map((t) => {
        const z = za + 0.06 + 0.6 * t,
          e = Math.sin(Math.min(1, t * 1.5 + 0.1) * Math.PI * 0.5)
        const top = head[1] + 0.02 + 0.13 * e * tall,
          b = head[1] - 0.06 - (kind === 'sportbike' ? 0.52 : 0.22) * e
        const w = 0.07 + 0.17 * e
        return [[-w * 0.45, b, z], [w * 0.45, b, z], [w, (b + top) * 0.5, z], [w * 0.7, top, z], [-w * 0.7, top, z], [-w, (b + top) * 0.5, z]]
      }), paint, { crease: 45 })
      f.at(0, head[1] + 0.2 * tall, za + 0.32, () => f.box(0, 0, 0, 0.32, 0.02, 0.36 * tall, M.film, { r: 0.01 }), { pitch: 0.85 })
      f.sides((s) => f.ball(s * 0.075, head[1] - 0.01, za + 0.09, 0.05, 0.035, 0.05, M.lamp, 8))
    } else {
      f.ball(0, front[1], front[2], 0.1, 0.1, 0.1, o.chrome ? M.chrome : M.black, 12)
      f.ball(0, front[1], front[2] - 0.05, 0.085, 0.085, 0.06, M.lamp, 12)
      f.box(0, front[1] + 0.13, front[2] + 0.06, 0.16, 0.07, 0.06, M.black)
    }
  }
  f.sides((s) => {
    f.tube([[s * (wide - 0.16), bar[1], bar[2] + 0.06], [s * (wide - 0.08), bar[1] + 0.09, bar[2] + 0.02]], 0.007, M.iron, 5)
    f.ball(s * (wide - 0.05), bar[1] + 0.12, bar[2] + 0.02, 0.075, 0.045, 0.018, M.black, 8)
    f.ball(s * 0.17, head[1] - 0.08, head[2] - 0.06, 0.03, 0.022, 0.03, M.amber, 6)
  })
  f.tube([[-0.1, 0.24, 0.05], [-0.25, 0.02, 0.12]], 0.011, M.iron, 5)
  const e = o.extra ?? ''
  const back = Math.max(zb, 0.3)
  if (e.includes('cases')) f.sides((s) => f.box(s * 0.33, 0.62, back - 0.02, 0.2, 0.36, 0.48, o.caseMat ?? M.steel, { r: 0.04 }))
  if (e.includes('top')) f.box(0, seat + 0.27, back + 0.14, 0.42, 0.3, 0.38, o.caseMat ?? M.black, { r: 0.06 })
  if (e.includes('pizza')) f.box(0, seat + 0.32, back + 0.08, 0.5, 0.48, 0.48, o.caseMat ?? M.red, { r: 0.03 })
  if (e.includes('siren')) {
    f.box(0, seat + 0.5, back + 0.3, 0.1, 0.12, 0.1, M.blue)
    f.tube([[0, seat + 0.05, back + 0.3], [0, seat + 0.45, back + 0.3]], 0.012, M.iron, 5)
  }
  if (e.includes('screen')) f.at(0, bar[1] + 0.24, bar[2] - 0.05, () => f.box(0, 0, 0, 0.42, 0.5, 0.012, M.film), { pitch: -0.35 })
  if (e.includes('bags')) f.sides((s) => f.box(s * 0.25, 0.55, back - 0.1, 0.16, 0.3, 0.42, M.leather, { r: 0.05 }))
  if (e.includes('sidecar')) {
    f.at(0.92, 0, 0.05, () => {
      f.loft(steps(0, 1, f.fine ? 10 : 5).map((t) => {
        const r = Math.sin((0.08 + t * 0.84) * Math.PI) ** 0.45
        return [[-0.27 * r, 0.3, -0.95 + 1.9 * t], [0.27 * r, 0.3, -0.95 + 1.9 * t], [0.32 * r, 0.52, -0.95 + 1.9 * t], [0.26 * r, 0.3 + 0.48 * r, -0.95 + 1.9 * t], [-0.26 * r, 0.3 + 0.48 * r, -0.95 + 1.9 * t], [-0.32 * r, 0.52, -0.95 + 1.9 * t]]
      }), paint, { crease: 60 })
      f.box(0, 0.79, 0.2, 0.46, 0.05, 0.6, M.leather)
      f.box(0, 0.98, 0.5, 0.44, 0.36, 0.08, M.leather)
      f.at(0, 0.95, -0.2, () => f.box(0, 0, 0, 0.44, 0.3, 0.012, M.film), { pitch: -0.4 })
      f.wheel(0.42, R, 0.35, R, tw, rim, 1)
    })
    for (const z of [-0.3, 0.4]) f.tube([[0.1, 0.34, z], [0.7, 0.34, z]], 0.02, M.iron, 6)
  }
  if (o.twin) {
    // Triporteur ou trike : essieu arrière double et benne.
    f.sides((s) => f.wheel(s * o.twin, rr, zb, rr, tw * 1.2, rim, s))
    f.tube([[-o.twin, rr, zb], [o.twin, rr, zb]], 0.03, M.iron, 6)
    if (o.tray) {
      f.box(0, rr * 2 + 0.1, zb, o.twin * 2 + 0.22, 0.06, o.tray, M.plank)
      f.sides((s) => f.box(s * (o.twin + 0.1), rr * 2 + 0.27, zb, 0.03, 0.34, o.tray, paint))
      for (const t of [-1, 1]) f.box(0, rr * 2 + 0.27, zb + (t * o.tray) / 2, o.twin * 2 + 0.2, 0.34, 0.03, paint)
      for (const [x, z, h] of [[-0.25, -0.2, 0.34], [0.28, 0.12, 0.42]]) f.box(x, rr * 2 + 0.13 + h / 2, zb + z, 0.42, h, 0.4, M.canvas, { r: 0.05, yaw: x })
    }
  }
}

// Petits véhicules ouverts : tuk-tuk, voiturette, quad, buggy.
export function light(f, o) {
  const { L, W, H, E, kind } = o
  const R = o.R ?? 0.24
  const za = -E / 2,
    zb = E / 2,
    half = W / 2
  if (kind === 'quad') {
    for (const z of [za, zb]) f.sides((s) => f.wheel(s * (half - 0.13), R, z, R, 0.24, 'fat', s))
    f.box(0, R + 0.08, 0, 0.34, 0.26, E * 0.9, M.iron, { r: 0.05 })
    f.ball(0, R + 0.36, -0.15, 0.2, 0.16, 0.38, M.paint, 12)
    f.box(0, R + 0.44, 0.35, 0.3, 0.12, 0.7, M.leather, { r: 0.05 })
    for (const z of [za, zb]) f.sides((s) => f.loft(steps(0.25, 2.9, 6).map((a) => [[s * 0.14, R + Math.sin(a) * (R + 0.06), z + Math.cos(a) * (R + 0.08)], [s * (half - 0.01), R + Math.sin(a) * (R + 0.05), z + Math.cos(a) * (R + 0.08)], [s * (half - 0.01), R + 0.03 + Math.sin(a) * (R + 0.06), z + Math.cos(a) * (R + 0.1)], [s * 0.14, R + 0.03 + Math.sin(a) * (R + 0.07), z + Math.cos(a) * (R + 0.1)]]), M.paint, { crease: 60 }))
    f.tube([[-0.38, R + 0.86, -0.16], [0, R + 0.8, -0.26], [0.38, R + 0.86, -0.16]], 0.016, M.black, 7)
    f.tube([[0, R + 0.2, -0.45], [0, R + 0.8, -0.26]], 0.03, M.iron, 6)
    for (const z of [za - 0.05, zb + 0.08]) for (let i = -2; i <= 2; i++) f.box(i * 0.13, R * 2 + 0.16, z, 0.02, 0.02, 0.42, M.black, { r: 0 })
    f.sides((s) => f.ball(s * 0.16, R + 0.3, za - 0.24, 0.07, 0.055, 0.05, M.lamp, 8))
    return
  }
  if (kind === 'buggy') {
    for (const z of [za, zb]) f.sides((s) => f.wheel(s * (half - 0.14), R, z, R, 0.26, 'fat', s))
    f.box(0, R + 0.02, 0, W * 0.5, 0.1, E, M.iron)
    f.loft([[-L / 2 + 0.05, 0.14, 0.12], [za + 0.2, 0.34, 0.3], [-0.25, 0.44, 0.36]].map(([z, w, h]) => [[-w, R, z], [w, R, z], [w * 0.8, R + h, z], [-w * 0.8, R + h, z]]), M.paint, { crease: 50 })
    f.sides((s) => {
      f.tube([[s * 0.44, R, -0.5], [s * 0.5, R + 0.5, -0.45], [s * 0.42, H, 0.1], [s * 0.42, H, 0.55], [s * 0.4, R + 0.3, zb + 0.15]], 0.026, M.black, 8)
      f.tube([[s * 0.5, R + 0.48, -0.45], [s * 0.48, R + 0.42, 0.6]], 0.022, M.black, 7)
      f.box(s * 0.24, R + 0.22, 0.2, 0.36, 0.12, 0.42, M.leather, { r: 0.04 })
      f.box(s * 0.24, R + 0.52, 0.44, 0.34, 0.55, 0.1, M.leather, { r: 0.04, pitch: 0.15 })
      f.ball(s * 0.16, R + 0.3, -L / 2 + 0.3, 0.07, 0.07, 0.05, M.lamp, 8)
    })
    for (const z of [0.1, 0.55]) f.tube([[-0.42, H, z], [0.42, H, z]], 0.024, M.black, 7)
    f.box(0, R + 0.25, zb, 0.5, 0.34, 0.45, M.iron)
    return
  }
  if (kind === 'golf') {
    for (const z of [za, zb]) f.sides((s) => f.wheel(s * (half - 0.1), R, z, R, 0.18, 'alloy', s))
    f.box(0, R + 0.08, 0, W * 0.9, 0.1, L * 0.92, M.iron)
    f.loft([[-L / 2, 0.3, 0.3], [-L / 2 + 0.15, 0.48, 0.42], [-L / 2 + 0.5, 0.55, 0.6]].map(([z, w, h]) => [[-w, R + 0.05, z], [w, R + 0.05, z], [w, R + h * 0.7, z], [w * 0.85, R + h, z], [-w * 0.85, R + h, z], [-w, R + h * 0.7, z]]), M.paint, { crease: 50 })
    f.box(0, R + 0.32, 0.25, W * 0.86, 0.42, 0.55, M.paint, { r: 0.05 })
    f.box(0, R + 0.58, 0.22, W * 0.84, 0.12, 0.5, M.cream, { r: 0.05 })
    f.box(0, R + 0.88, 0.46, W * 0.84, 0.44, 0.1, M.cream, { r: 0.05 })
    if (o.rows) {
      f.box(0, R + 0.58, 1.0, W * 0.84, 0.12, 0.5, M.cream, { r: 0.05 })
      f.box(0, R + 0.88, 1.24, W * 0.84, 0.44, 0.1, M.cream, { r: 0.05 })
    } else f.box(0, R + 0.32, L / 2 - 0.3, W * 0.8, 0.3, 0.55, M.black)
    f.sides((s) => {
      f.tube([[s * (half - 0.1), R + 0.5, -L / 2 + 0.45], [s * (half - 0.12), H - 0.03, -L / 2 + 0.85]], 0.018, M.iron, 6)
      f.tube([[s * (half - 0.1), R + 0.4, L / 2 - 0.25], [s * (half - 0.12), H - 0.03, L / 2 - 0.3]], 0.018, M.iron, 6)
      f.ball(s * 0.36, R + 0.28, -L / 2 + 0.03, 0.08, 0.05, 0.04, M.lamp, 8)
    })
    f.box(0, H, 0.15, W * 0.98, 0.06, L - 0.75, M.white, { r: 0.03 })
    f.tube([[-0.25, R + 0.6, -L / 2 + 0.55], [-0.25, R + 0.85, -L / 2 + 0.72]], 0.02, M.black, 6)
    return
  }
  // Tuk-tuk : cabine en toile, trois roues.
  f.wheel(0, R, za, R, 0.1, 'steel', 1)
  f.sides((s) => f.wheel(s * (half - 0.08), R, zb, R, 0.12, 'steel', s))
  f.box(0, 0.33, 0.1, W * 0.86, 0.08, L * 0.8, M.iron)
  f.loft(steps(0, 1, f.fine ? 6 : 3).map((t) => {
    const y = 0.34 + 0.72 * t,
      w = 0.26 + (half - 0.3) * t ** 0.7,
      z = za - 0.12 + 0.3 * t
    return [[-w, y, z + 0.2], [-w * 0.5, y, z], [w * 0.5, y, z], [w, y, z + 0.2], [w, y, z + 0.26], [-w, y, z + 0.26]]
  }), M.paint, { crease: 55 })
  const w = half - 0.05
  f.at(0, 1.33, za + 0.36, () => f.box(0, 0, 0, w * 1.9, 0.52, 0.012, M.film), { pitch: -0.3 })
  if (o.cargo) {
    f.box(0, 0.62, zb * 0.55, W, 0.06, L * 0.5, M.plank)
    f.sides((s) => f.box(s * w, 0.8, zb * 0.55, 0.03, 0.34, L * 0.5, M.paint))
    for (const t of [-0.25, 0.25]) f.box(0, 0.8, zb * 0.55 + t * L, W, 0.34, 0.03, M.paint)
    for (const [x, z, h] of [[-0.25, 0.1, 0.5], [0.28, 0.5, 0.36], [-0.2, 0.85, 0.4]]) f.box(x, 0.66 + h / 2, z, 0.5, h, 0.42, M.canvas, { r: 0.05, yaw: x * 0.4 })
    f.box(0, H - 0.02, za + 0.65, W * 0.94, 0.05, 0.95, M.paint, { r: 0.02 })
    f.box(0, 1.1, -0.1, W * 0.9, 1.3, 0.04, M.paint)
  } else {
    f.sides((s) => {
      f.box(s * w, 0.62, zb - 0.1, 0.05, 0.56, 1, M.paint, { r: 0.02 })
      for (const z of [za + 0.42, 0.18, zb + 0.35]) f.tube([[s * w, 0.55, z], [s * (w - 0.04), H - 0.04, z]], 0.018, M.iron, 6)
    })
    f.box(0, 0.68, zb + 0.38, W * 0.92, 0.72, 0.05, M.paint)
    f.box(0, 0.62, zb + 0.02, W * 0.86, 0.14, 0.48, M.leather, { r: 0.05 })
    f.box(0, 0.92, zb + 0.28, W * 0.86, 0.5, 0.1, M.leather, { r: 0.05 })
    f.hull([[za + 0.3, 0.9], [za + 0.5, 1], [zb + 0.25, 1], [zb + 0.42, 0.9]].map(([z, k]) => [z, [[0, H - 0.12], [(w + 0.02) * k, H - 0.12], [(w - 0.04) * k, H - 0.03], [0, H * (0.97 + 0.03 * k)]]]), o.top ?? M.black, { crease: 60 })
  }
  f.box(-0.02, 0.66, za + 0.78, 0.42, 0.12, 0.38, M.leather, { r: 0.05 })
  f.tube([[-0.28, 1.02, za + 0.5], [0, 0.98, za + 0.42], [0.28, 1.02, za + 0.5]], 0.014, M.black, 6)
  f.ball(0, 0.78, za - 0.03, 0.09, 0.09, 0.05, M.lamp, 10)
  f.sides((s) => f.box(s * (half - 0.14), 0.6, zb + 0.42, 0.1, 0.14, 0.03, M.tail))
}

// Engins de chantier, agricoles et de piste.
export function plant(f, o) {
  const { L, W, H, E, kind } = o
  const half = W / 2
  const cab = (x, y, z, w, h, d) => {
    f.box(x, y + h / 2, z, w * 0.94, h - 0.12, d * 0.94, pane(z + d * 0.22, y + 0.42, y + h, Math.abs(x) + w * 0.47, z + d * 0.47, 9), { r: 0.05 })
    for (const s of [-1, 1]) for (const t of [-1, 1]) f.box(x + s * (w / 2 - 0.03), y + h / 2, z + t * (d / 2 - 0.03), 0.07, h, 0.07, M.black)
    f.box(x, y + h, z, w + 0.08, 0.09, d + 0.1, M.paint, { r: 0.04 })
    f.box(x, y + 0.18, z, w, 0.4, d, M.paint, { r: 0.04 })
  }
  const tracks = (len, r, w, x) =>
    f.sides((s) => {
      const n = f.fine ? 9 : 5
      const path = [...steps(-Math.PI / 2, Math.PI / 2, n).map((a) => [r + Math.sin(a) * r, len / 2 - r + Math.cos(a) * r]), ...steps(Math.PI / 2, 1.5 * Math.PI, n).map((a) => [r + Math.sin(a) * r, -len / 2 + r + Math.cos(a) * r])]
      f.loft([-0.5, 0.5].map((k) => path.map(([y, z]) => [s * x + k * w, y, z])), M.rubber, { crease: 40 })
      f.box(s * x, r, 0, w + 0.03, r * 0.9, len - r * 2, M.iron, { r: 0.05 })
      if (f.fine) {
        for (let i = 0; i < 5; i++) f.at(s * (x + w / 2), r * 0.6, (i / 4 - 0.5) * (len - r * 2.2), () => f.spin([[r * 0.34, -0.03], [r * 0.34, 0.04]], M.steel, 12))
        const m = Math.round(len / 0.19)
        for (let i = 0; i < m; i++) for (const y of [0.01, r * 2]) f.box(s * x, y, ((i + 0.5) / m - 0.5) * (len - r * 1.7), w + 0.02, 0.05, 0.07, M.iron, { r: 0 })
      }
    })
  const bucket = (y, z, w, d, turn = 0) =>
    f.at(0, y, z, () => f.loft([-1, 1].map((s) => [[0.0, 0.45], [-0.15, 0.1], [-0.05, -0.2], [0.3, -0.3], [-0.72, -0.32], [-0.38, 0.05], [-0.2, 0.5]].slice(0, 7).map(([q, h]) => [(s * w) / 2, h * d, q * d])), M.iron, { crease: 30 }), { pitch: turn })
  if (kind === 'forklift') {
    f.sides((s) => {
      f.wheel(s * (half - 0.12), 0.32, -E / 2, 0.32, 0.22, 'fat', s)
      f.wheel(s * (half - 0.14), 0.24, E / 2, 0.24, 0.18, 'fat', s)
      for (const z of [-0.35, 0.55]) f.tube([[s * (half - 0.1), 0.8, z], [s * (half - 0.14), H, z * 0.8]], 0.035, M.black, 7)
      f.box(s * 0.28, 1.05, -E / 2 - 0.34, 0.09, 1.95, 0.12, M.iron)
      f.box(s * 0.26, 0.07, -E / 2 - 0.95, 0.12, 0.045, 1.05, M.steel)
      f.box(s * 0.26, 0.35, -E / 2 - 0.44, 0.12, 0.6, 0.05, M.steel)
    })
    f.box(0, 0.5, 0.05, W * 0.92, 0.5, E * 1.05, M.paint, { r: 0.07 })
    f.box(0, 0.72, E / 2 + 0.12, W * 0.94, 0.72, 0.5, M.iron, { r: 0.14 })
    f.box(0, H, 0.08, W * 0.86, 0.06, 1.05, M.black)
    f.box(0, 0.86, 0.3, 0.5, 0.14, 0.5, M.leather, { r: 0.05 })
    f.box(0, 1.15, 0.54, 0.48, 0.5, 0.1, M.leather, { r: 0.05 })
    for (const y of [0.55, 1.3, 1.98]) f.box(0, y, -E / 2 - 0.34, 0.6, 0.08, 0.08, M.iron)
  } else if (kind === 'excavator') {
    const r = o.mini ? 0.24 : 0.44
    tracks(o.mini ? 1.6 : 3.7, r, o.mini ? 0.26 : 0.55, half - (o.mini ? 0.13 : 0.28))
    const y = r * 2 + 0.18
    f.turn(0, r * 2 - 0.05, 0, [[half * 0.55, 0], [half * 0.55, 0.22]], M.iron, 18)
    const k = o.mini ? 0.5 : 1
    f.box(0, y + 0.45 * k, 0.75 * k, W * 0.94, 0.95 * k, 2.7 * k, M.paint, { r: 0.1 })
    f.box(0, y + 0.45 * k, 2.2 * k, W * 0.9, 0.85 * k, 0.5 * k, M.iron, { r: 0.12 })
    cab(-half * 0.5, y, -0.7 * k, 0.95 * (o.mini ? 0.75 : 1), H - y - 0.1, 1.4 * (o.mini ? 0.6 : 1))
    const a = [0.32 * k, y + 0.4 * k, -0.9 * k],
      b = [0.32 * k, y + 1.72 * k, -3.0 * k],
      c = [0.32 * k, y + 1.25 * k, -5.6 * k],
      d = [0.32 * k, y - (o.mini ? 0.62 : 0.4) * k, -5.4 * k]
    f.tube([a, [0.32 * k, y + 1.35 * k, -1.7 * k], b, c], [0.2 * k, 0.25 * k, 0.24 * k, 0.16 * k], M.paint, 4)
    f.tube([[c[0], c[1] + 0.35 * k, c[2] - 0.3 * k], c, d], [0.1 * k, 0.17 * k, 0.11 * k], M.paint, 4)
    f.tube([[0.32 * k, y + 0.5 * k, -1.35 * k], [0.32 * k, y + 1.45 * k, -2.5 * k]], 0.06 * k, M.chrome, 8)
    f.tube([[0.32 * k, y + 2.0 * k, -3.2 * k], [0.32 * k, y + 1.65 * k, -5.75 * k]], 0.055 * k, M.chrome, 8)
    f.at(0.32 * k, 0, 0, () => bucket(d[1] - 0.25 * k, d[2] + 0.1 * k, 0.9 * k, 0.95 * k, 0.6))
  } else if (kind === 'loader' || kind === 'backhoe' || kind === 'tractor') {
    const big = o.R ?? 0.72,
      small = kind === 'loader' ? big : (o.Rf ?? big * 0.66)
    f.sides((s) => {
      f.wheel(s * (half - 0.2), small, -E / 2, small, kind === 'loader' ? 0.45 : 0.28, 'fat', s)
      f.wheel(s * (half - 0.22), big, E / 2, big, 0.45, 'fat', s)
      if (kind !== 'loader') f.loft(steps(0.1, 2.6, 7).map((a) => [half - 0.46, half].flatMap((x) => [[s * x, big + Math.sin(a) * (big + 0.07), E / 2 + Math.cos(a) * (big + 0.07)], [s * x, big + Math.sin(a) * (big + 0.12), E / 2 + Math.cos(a) * (big + 0.12)]]).map((p, i, q) => q[[0, 1, 3, 2][i]])), M.paint, { crease: 60 })
    })
    const y = small + 0.25
    const nose = -E / 2 - 0.72
    if (kind === 'loader') {
      f.box(0, big + 0.55, E / 2 + 0.25, W * 0.56, 0.9, 2.3, M.paint, { r: 0.12 })
      f.box(0, big + 0.15, E / 2 + 1.3, W * 0.6, 0.5, 0.3, M.iron, { r: 0.06 })
      f.box(0, big + 0.1, -E / 4, W * 0.34, 0.5, E * 0.7, M.iron)
      cab(0, big + 0.5, -0.1, W * 0.5, H - big - 0.6, 1.3)
    } else {
      f.box(0, y + 0.35, (nose + 0.25) / 2, W * 0.34, 0.68, 0.25 - nose, M.paint, { r: 0.09 })
      f.box(0, y + 0.35, nose - 0.01, W * 0.29, 0.56, 0.05, M.seal)
      f.sides((s) => f.ball(s * W * 0.11, y + 0.52, nose - 0.02, 0.07, 0.06, 0.04, M.lamp, 8))
      f.box(0, big * 0.9, E / 2 - 0.2, W * 0.4, 0.6, 1.4, M.iron)
      f.tube([[0.28, y + 0.6, nose + 0.6], [0.28, y + 1.25, nose + 0.6]], 0.04, M.black, 8)
      if (o.open) {
        f.box(0, big * 1.55, E / 2 - 0.1, 0.46, 0.1, 0.42, M.black, { r: 0.04 })
        f.box(0, big * 1.55 + 0.26, E / 2 + 0.14, 0.44, 0.42, 0.08, M.black, { r: 0.04 })
        f.tube([[0, y + 0.62, 0.15], [0, y + 0.95, 0.42]], 0.022, M.black, 6)
        f.at(0, y + 0.97, 0.43, () => f.spin([[0.2, -0.014], [0.2, 0.014]], M.black, 14), { roll: Math.PI / 2, pitch: 0.5 })
      } else cab(0, big * 1.25, E / 2 - 0.3, W * 0.58, H - big * 1.25, 1.25)
    }
    if (kind !== 'tractor' || o.bucket) {
      const z = -E / 2 - small - (kind === 'loader' ? 0.8 : 1)
      f.sides((s) => f.tube([[s * W * 0.24, y + 0.75, kind === 'loader' ? -0.75 : -0.1], [s * W * 0.3, y + 0.55, -E / 2 - 0.35], [s * W * 0.3, 0.45, z + 0.1]], 0.085, M.paint, 4))
      bucket(0.36, z + 0.1, W * 1.02, kind === 'loader' ? 1.1 : 0.85, 0)
    }
    if (kind === 'backhoe') {
      const z = E / 2 + big + 0.25
      f.tube([[0, 1, z], [0, 2.75, z + 0.6], [0, 2.2, z + 1.35], [0, 0.9, z + 1.4]], [0.16, 0.15, 0.13, 0.1], M.paint, 4)
      f.at(0, 0, 0, () => bucket(0.6, z + 1.3, 0.6, 0.65, 2.6))
      f.sides((s) => f.box(s * half * 0.8, 0.6, z - 0.05, 0.2, 1.1, 0.2, M.paint))
    }
  } else if (kind === 'dozer') {
    tracks(o.L * 0.66, 0.42, 0.5, half - 0.3)
    f.box(0, 1.15, -0.65, W * 0.4, 0.8, 1.9, M.paint, { r: 0.08 })
    f.box(0, 1.15, -1.62, W * 0.36, 0.7, 0.05, M.seal)
    f.box(0, 0.95, 0.7, W * 0.62, 0.7, 1.3, M.paint, { r: 0.08 })
    cab(0, 1.3, 0.45, 1.25, H - 1.3, 1.3)
    f.tube([[0.3, 1.5, -0.9], [0.3, 2.2, -0.9]], 0.05, M.black, 8)
    f.loft([-1, 1].map((s) => [[0.35, 0.05], [0.08, 0.3], [0, 0.65], [0.12, 1.15], [0.2, 1.15], [0.1, 0.65], [0.2, 0.25], [0.42, 0.05]].map(([z, y]) => [s * half * 1.03, y, z - L / 2])), M.paint, { crease: 50 })
    f.sides((s) => f.tube([[s * half * 0.9, 0.45, 0.3], [s * half * 0.9, 0.5, -L / 2 + 0.3]], 0.09, M.paint, 4))
    // Défonceuse arrière : poutre et trois dents.
    f.box(0, 0.72, L / 2 - 0.35, W * 0.56, 0.24, 0.26, M.iron, { r: 0.04 })
    f.box(0, 0.72, 1.6, W * 0.3, 0.2, 0.7, M.paint)
    for (const x of [-0.5, 0, 0.5]) f.tube([[x, 0.85, L / 2 - 0.22], [x, 0.45, L / 2 - 0.08], [x, 0.12, L / 2 - 0.24]], [0.06, 0.06, 0.03], M.iron, 5)
  } else if (kind === 'roller') {
    f.at(0, 0.62, -E / 2, () => f.spin([[0.58, -half * 0.96], [0.62, -half * 0.94], [0.62, half * 0.94], [0.58, half * 0.96], [0.1, half * 0.93]], M.steel, 26))
    f.sides((s) => {
      f.box(s * half * 0.98, 0.72, -E / 2 + 0.25, 0.09, 0.34, 1.35, M.paint)
      f.wheel(s * (half - 0.28), 0.62, E / 2, 0.62, 0.5, 'fat', s)
    })
    f.box(0, 0.78, -E / 2 - 0.84, W, 0.32, 0.14, M.paint)
    f.sides((s) => f.box(s * half * 0.98, 0.78, -E / 2 - 0.55, 0.09, 0.2, 0.6, M.paint))
    f.box(0, 1.1, E / 2 + 0.16, W * 0.62, 0.75, 1.95, M.paint, { r: 0.1 })
    f.box(0, 0.66, E / 2 + 1, W * 0.66, 0.3, 0.3, M.iron, { r: 0.05 })
    f.box(0, 0.95, 0, W * 0.5, 0.4, 0.9, M.iron)
    f.box(0, 1.35, 0.1, 0.5, 0.12, 0.45, M.black)
    f.sides((s) => f.tube([[s * 0.6, 1.1, -0.2], [s * 0.6, H, -0.1]], 0.03, M.black, 7))
    f.sides((s) => f.tube([[s * 0.6, 1.1, 0.75], [s * 0.6, H, 0.7]], 0.03, M.black, 7))
    f.box(0, H, 0.3, W * 0.72, 0.06, 1.3, M.paint)
  } else if (kind === 'harvester') {
    f.sides((s) => {
      f.wheel(s * (half - 0.35), 0.85, -E / 2, 0.85, 0.6, 'fat', s)
      f.wheel(s * (half - 0.3), 0.55, E / 2, 0.55, 0.4, 'fat', s)
    })
    f.hull([[-E / 2 - 0.5, 0.9], [-E / 2, 1], [E / 2 + 0.9, 1], [E / 2 + 1.95, 0.78]].map(([z, k]) => [z, [[0, 1.1], [half * 0.8, 1.1], [half * 0.92, 1.9], [half * 0.9 * k, 2.9 * k], [half * 0.7 * k, 3.1 * k], [0, 3.15 * k]]]), M.paint, { crease: 35 })
    cab(0, 1.9, -E / 2 - 0.9, 1.7, H - 2, 1.5)
    f.box(0, 1, -E / 2 - 1.5, 1.2, 0.7, 1.6, M.iron, { pitch: 0.3 })
    const z = -L / 2 + 0.55
    f.box(0, 0.5, z + 0.35, W * 1.16, 0.8, 0.12, M.paint)
    f.at(0, 0.95, z, () => {
      for (let i = 0; i < 6; i++) f.box(0, Math.cos((i * Math.PI) / 3) * 0.5, Math.sin((i * Math.PI) / 3) * 0.5, W * 1.12, 0.05, 0.05, M.yellow)
      f.sides((s) => f.at(s * W * 0.56, 0, 0, () => f.spin([[0.52, -0.02], [0.52, 0.02]], M.iron, 6)))
    })
    f.tube([[half * 0.9, 2.9, 0], [half * 1.02, 3.2, 1.8], [half * 1.02, 3.1, 3]], 0.16, M.paint, 10)
  } else if (kind === 'tug') {
    f.sides((s) => {
      f.wheel(s * (half - 0.14), 0.36, -E / 2, 0.36, 0.26, 'truck', s)
      f.wheel(s * (half - 0.14), 0.36, E / 2, 0.36, 0.26, 'truck', s)
    })
    f.box(0, 0.58, 0, W * 0.96, 0.55, L * 0.96, M.paint, { r: 0.08 })
    f.box(0, 0.62, L / 2 - 0.02, W * 0.9, 0.2, 0.06, M.seal)
    f.box(0, 0.4, -L / 2 - 0.02, W * 0.9, 0.22, 0.14, M.black)
    f.box(0, 0.98, 0.25, W * 0.8, 0.14, 0.6, M.black, { r: 0.04 })
    f.box(0, 1.22, 0.58, W * 0.8, 0.44, 0.1, M.black, { r: 0.04 })
    if (o.cab) cab(0, 0.85, 0.1, W * 0.84, H - 0.9, 1.3)
    f.sides((s) => f.ball(s * half * 0.66, 0.66, -L / 2 - 0.01, 0.09, 0.07, 0.04, M.lamp, 8))
    f.turn(0.35, o.cab ? H - 0.02 : 0.85, o.cab ? 0.1 : L / 2 - 0.3, [[0.06, 0], [0.06, 0.12]], M.orange, 10)
  } else if (kind === 'sweeper') {
    f.sides((s) => {
      f.wheel(s * (half - 0.14), 0.36, -E / 2, 0.36, 0.24, 'steel', s)
      f.wheel(s * (half - 0.14), 0.36, E / 2, 0.36, 0.24, 'steel', s)
      f.turn(s * half * 0.58, 0.02, -L / 2 + 0.25, [[0.36, 0], [0.3, 0.1], [0.1, 0.14], [0.08, 0.22]], M.black, 16)
      f.tube([[s * half * 0.58, 0.2, -L / 2 + 0.25], [s * half * 0.4, 0.42, -L / 2 + 0.6]], 0.035, M.yellow, 6)
    })
    f.box(0, 1.15, 0.55, W * 0.94, 1.35, L * 0.6, M.paint, { r: 0.12 })
    cab(0, 0.5, -L / 2 + 0.75, W * 0.92, H - 0.55, 1.2)
    f.turn(0, 1.8, 1, [[0.1, 0], [0.1, 0.14]], M.orange, 10)
  }
}

export function trailer(f, o) {
  const { L, W, H } = o
  const R = o.R ?? 0.33
  const y = R + 0.28
  const axle = o.axles === 2 ? [0.1, 0.1 + R * 2.2] : [L * 0.08]
  for (const z of axle) f.sides((s) => f.wheel(s * (W / 2 - 0.1), R, z, R, 0.2, 'steel', s))
  f.sides((s) => f.tube([[s * W * 0.4, y - 0.06, -L / 2 + 0.9], [0, y - 0.1, -L / 2]], 0.04, M.steel, 6))
  f.tube([[0, y - 0.1, -L / 2 + 0.25], [0, 0.02, -L / 2 + 0.25]], 0.03, M.steel, 6)
  const a = -L / 2 + 0.95
  if (o.kind === 'caravan') {
    f.pane = pane(L / 2 - 1.1, 1.18, H - 0.1, W / 2 - 0.1, L / 2 - 0.1, 9)
    const m = monocoque(f, { L: L - 0.95, W, H, lo: R + 0.05, z: 0.475, rear: 0.3, floor: 1, tuck: 0.05, corner: 0.25, nose: [[0, 1.3], [0.1, 1.75], [0.35, H - 0.2], [0.9, H]] })
    windows(f, m.hull, [[a + 0.5, a + 1.4], [L / 2 - 1.5, L / 2 - 0.5]], 1.2, 1.8)
    glass(f, m.hull, 'z-', [[-W * 0.36, 1.2], [W * 0.36, 1.2], [W * 0.34, 1.75], [-W * 0.34, 1.75]])
    f.rect(m.hull, 'x+', -0.35 + 0.5, R + 0.12, 0.35 + 0.5, H - 0.35, M.seal, 0.003)
    f.rect(m.hull, 'x+', -0.34 + 0.5, R + 0.13, 0.34 + 0.5, H - 0.36, M.cream, 0.006)
    both((axis) => f.rect(m.hull, axis, a, 0.85, L / 2, 1, o.stripe ?? M.blue, 0.004))
    tails(f, m.hull, W / 2, 0.6, 0.85)
    f.turn(0, 0.45, -L / 2 + 0.55, [[0.17, 0], [0.17, 0.5], [0.08, 0.58]], M.white, 12)
  } else if (o.kind === 'boat') {
    f.sides((s) => f.box(s * W * 0.25, y, 0.3, 0.1, 0.1, L - 1.4, M.steel))
    f.hull([[a - 0.3, 0.05, 1], [a + 0.5, 0.55, 0.9], [a + 1.6, 0.95, 0.8], [L / 2 - 0.1, 1, 0.78]].map(([z, k, t]) => [z, [[0, y + 0.08 + (1 - k) * 0.5], [W * 0.3 * k, y + 0.28 + (1 - k) * 0.35], [W * 0.5 * k, y + t], [W * 0.5 * k + 0.02, y + t + 0.06], [0, y + t + 0.07]]]), M.paint, { crease: 40 })
    f.box(0, y + 0.92, 0.9, W * 0.6, 0.12, 1.4, M.cream)
    f.at(0, y + 1.12, 0.1, () => f.box(0, 0, 0, W * 0.72, 0.4, 0.02, M.film), { pitch: -0.5 })
    f.box(0, y + 0.95, L / 2 + 0.02, 0.32, 0.6, 0.35, M.black, { r: 0.08 })
  } else if (o.kind === 'generator') {
    f.box(0, y + 0.72, 0.4, W * 0.86, 1.3, L - 1.4, M.paint, { r: 0.07 })
    f.sides((s) => {
      for (let i = 0; i < 7; i++) f.box(s * W * 0.432, y + 0.5 + i * 0.1, 0.9, 0.02, 0.03, 0.9, M.seal, { r: 0 })
    })
    f.tube([[0.3, y + 1.35, 0.9], [0.3, y + 1.62, 0.9]], 0.05, M.black, 8)
    f.box(W * 0.433, y + 0.9, -0.3, 0.02, 0.4, 0.5, M.screen)
  } else if (o.kind === 'light') {
    f.box(0, y + 0.35, 0.2, W * 0.7, 0.7, 1.4, M.paint, { r: 0.06 })
    f.tube([[0, y + 0.6, 0.2], [0, H, 0.2]], [0.07, 0.04], M.steel, 8)
    for (const x of [-0.45, 0.45]) for (const q of [-0.2, 0.2]) f.box(x, H + q, 0.12, 0.5, 0.3, 0.14, M.bulb)
    f.sides((s) => f.box(s * W * 0.46, 0.34, 0.9, 0.08, 0.5, 0.08, M.steel))
  } else {
    f.box(0, y, 0.45, W, 0.08, L - 0.95, M.plank)
    f.sides((s) => f.box(s * W * 0.5, y + 0.22, 0.45, 0.05, 0.42, L - 0.95, M.paint))
    for (const z of [a, L / 2]) f.box(0, y + 0.22, z, W, 0.42, 0.05, M.paint)
    if (o.cover) f.box(0, y + 0.44, 0.45, W * 1.02, 0.16, L - 0.9, M.canvas, { r: 0.07 })
  }
  f.box(0, y - 0.05, L / 2, W * 0.96, 0.07, 0.06, M.steel)
  f.sides((s) => f.box(s * W * 0.3, y - 0.06, 0.35, 0.07, 0.08, L - 0.75, M.steel))
  f.sides((s) => f.box(s * W * 0.42, y - 0.02, L / 2 + 0.03, 0.18, 0.1, 0.04, M.tail))
}

const SHOPS = { car, van, truck, semi, bus, bike, light, plant, trailer }
export function forgeVehicle(spec, fine = true) {
  const f = new Forge(fine)
  SHOPS[spec.build](f, spec)
  return f
}
export { matter, M }
