import { M, steps } from './forge.mjs'
import { alu, axial, bolts, cast, coin, curve, drum, pane, pipe, ram, rod, skin, slab, studs, tag, tyre } from './motor-parts.mjs'

// Engins de chantier, agricoles et de piste. Avant vers -z, sol à y = 0.
// Profils en [z, y]. Silhouettes génériques, sans marque.
const { PI, sin, cos, abs, hypot, max, min, round } = Math

// Roue d'engin : pneu à crampons, voile embouti, moyeu et écrous.
function wheel(f, x, z, r, w, { tread = 'ag', base = r * 0.56, rim = M.yellow, dish = 0.1, nuts = 8 } = {}) {
  const out = x < 0 ? -1 : 1
  f.at(x, r, z, () => {
    const lug = tread === 'ag' ? r * 0.055 : tread === 'rock' ? r * 0.035 : 0
    tyre(f, r - lug, w, base, { seg: f.fine ? 30 : 24, flat: 0.55, groove: tread === 'rib' ? 0.014 : 0 })
    if (f.fine && lug) {
      const list = [],
        k = tread === 'ag' ? 20 : 22,
        // Pied noyé dans la gomme : l'épaulement du pneu descend sous le crampon.
        deep = lug * (tread === 'ag' ? 2.9 : 4)
      for (let i = 0; i < k * 2; i++) {
        const s = i % 2 ? 1 : -1,
          a = (i / k / 2) * 2 * PI,
          d = r - deep
        const t = [0, -sin(a), cos(a)],
          n = [0, cos(a) * deep, sin(a) * deep]
        const ag = tread === 'ag'
        const u = ag ? [s * w * 0.25, 0, 0].map((v, j) => v + t[j] * w * 0.2) : [s * w * 0.21, 0, 0]
        const v = ag ? [-s * 0.3, 0, 0].map((q, j) => (q * 0.8 + t[j]) * r * 0.034) : t.map((q) => q * r * 0.1)
        list.push([[s * w * (ag ? 0.215 : 0.245), d * cos(a), d * sin(a)], u, v, n])
      }
      studs(f, list, M.rubber, 0.9)
    }
    const h = w * 0.42,
      q = h - dish * w * 2
    const p = f.fine
      ? [[base + 0.01, h], [base * 0.94, h], [base * 0.9, h * 0.72], [base * 0.84, q], [base * 0.5, q + w * 0.05], [base * 0.42, q + w * 0.14], [base * 0.26, q + w * 0.17], [0.004, q + w * 0.18], [0.004, -h * 0.5], [base + 0.01, -h]]
      : [[base, h], [0.01, q], [0.01, -h]]
    f.spin([...p, p[0]].map(([a, b]) => [a, b * out]), rim, f.fine ? 24 : 10, 34)
    bolts(f, out * (q + w * 0.045), 0, 0, base * 0.6, nuts, max(0.01, r * 0.02), M.steel, out)
  })
}
// Roue jumelée ou pleine des petits engins
const small = (f, x, z, r, w, rim = M.yellow) => wheel(f, x, z, r, w, { tread: 'rib', rim, base: r * 0.6, dish: 0.06, nuts: 6 })

// Train de chenille : patins à arête, chaîne, galets, barbotin, tendeur.
function track(f, x, z, len, high, w, { rubber = false, teeth = 12 } = {}) {
  const r = high / 2 - 0.045,
    half = len / 2 - high / 2
  const loop = (q, k) => [
    ...steps(-PI / 2, PI / 2, k).map((a) => [high / 2 + sin(a) * q, half + cos(a) * q]),
    ...(f.fine ? [[high / 2 + q - 0.02, half * 0.4], [high / 2 + q - 0.02, -half * 0.4]] : []),
    ...steps(PI / 2, PI * 1.5, k).map((a) => [high / 2 + sin(a) * q, -half + cos(a) * q]),
  ]
  f.at(x, 0, z, () => {
    if (!f.fine) {
      const p = loop(high / 2, 3)
      slab(f, p.map(([y, q]) => [q, y]), -w / 2, w / 2, M.iron, { crease: 50 })
      return
    }
    const ring = loop(r, 7)
    ring.push(ring[0])
    f.loft(ring.map(([y, q], i) => {
      const a = ring[max(0, i - 1)],
        b = ring[min(ring.length - 1, i + 1)],
        d = hypot(b[0] - a[0], b[1] - a[1])
      const n = [((b[1] - a[1]) / d) * -0.03, ((b[0] - a[0]) / d) * 0.03]
      const e = rubber ? w / 2 : w * 0.28
      return [[-e, y - n[0], q - n[1]], [e, y - n[0], q - n[1]], [e, y + n[0], q + n[1]], [-e, y + n[0], q + n[1]]]
    }), rubber ? M.rubber : M.iron, { crease: 45, hollow: true })
    // Patins répartis au pas régulier le long de la boucle
    const path = loop(r + 0.012, 10)
    path.push(path[0])
    const dist = [0]
    for (let i = 1; i < path.length; i++) dist.push(dist[i - 1] + hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]))
    const m = round(dist.at(-1) / (rubber ? 0.11 : 0.19)),
      plates = [],
      bars = []
    for (let i = 0, j = 1; i < m; i++) {
      const s = ((i + 0.5) / m) * dist.at(-1)
      while (dist[j] < s) j++
      const t = (s - dist[j - 1]) / (dist[j] - dist[j - 1]),
        [a, b] = [path[j - 1], path[j]]
      const c = [0, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      const d = hypot(b[0] - a[0], b[1] - a[1]),
        u = [0, (b[0] - a[0]) / d, (b[1] - a[1]) / d],
        n = [0, u[2], -u[1]],
        k = (dist.at(-1) / m) * 0.47
      if (!rubber) plates.push([c, [w / 2, 0, 0], u.map((v) => v * k), n.map((v) => v * 0.016)])
      bars.push([c.map((v, q) => v + n[q] * 0.012 - u[q] * k * 0.55), [w * (rubber ? 0.47 : 0.495), 0, 0], u.map((v) => v * (rubber ? 0.026 : 0.014)), n.map((v) => v * 0.024)])
    }
    if (plates.length) studs(f, plates, M.iron, 0.97)
    studs(f, bars, rubber ? M.rubber : M.iron, 0.8)
    const e = w * 0.3
    // Longeron, galets porteurs et supérieurs
    slab(f, [[-half * 0.98, high * 0.34], [-half * 0.9, high * 0.66], [half * 0.9, high * 0.66], [half * 0.98, high * 0.34]], -e, e, M.iron, { bevel: 0.03 })
    const k = rubber ? 4 : 7
    for (let i = 0; i < k; i++) coin(f, 0, 0.045 + high * 0.13, ((i + 0.5) / k - 0.5) * half * 2, high * 0.125, w * 0.74, cast, 12)
    for (const q of [-0.45, 0.45]) coin(f, 0, high * 0.79, q * half, high * 0.085, w * 0.66, cast, 10)
    coin(f, 0, high / 2, -half, r * 0.9, w * 0.5, M.iron, 20)
    coin(f, 0, high / 2, -half, r * 0.42, w * 0.72, cast, 14)
    coin(f, 0, high / 2, half, r * 0.78, w * 0.34, M.iron, 20)
    coin(f, 0, high / 2, half, r * 0.5, w * 0.76, M.paint, 16)
    for (const s of [-1, 1]) bolts(f, s * w * 0.38, high / 2, half, r * 0.36, 8, 0.016, M.steel, s)
    if (!rubber) studs(f, Array.from({ length: teeth }, (_, i) => {
      const a = (i / teeth) * 2 * PI
      return [[0, high / 2 + cos(a) * r * 0.76, half + sin(a) * r * 0.76], [w * 0.1, 0, 0], [0, -sin(a) * 0.045, cos(a) * 0.045], [0, cos(a) * r * 0.2, sin(a) * r * 0.2]]
    }), M.iron, 0.5)
  })
}

// Poutre mécano-soudée : âme haute, semelles débordantes. Points [y, z, demi-hauteur].
function girder(f, x, w, pts, mat = M.paint) {
  const path = f.fine ? curve(pts, 3) : pts
  const ring = (half) => path.map(([y, z, h], i) => {
    const a = path[max(0, i - 1)],
      b = path[min(path.length - 1, i + 1)],
      d = hypot(b[0] - a[0], b[1] - a[1])
    const n = [(-(b[1] - a[1]) / d) * h, ((b[0] - a[0]) / d) * h]
    return [[x - half, y - n[0], z - n[1]], [x + half, y - n[0], z - n[1]], [x + half, y + n[0], z + n[1]], [x - half, y + n[0], z + n[1]]]
  })
  f.loft(ring(w / 2), mat, { crease: 28 })
  // Semelles : deux plats qui dépassent de l'âme.
  if (!f.fine) return
  const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * 0.05)
  const wide = ring(w / 2 + 0.018)
  f.loft(wide.map(([a, b, c, d]) => [a, b, mix(b, c), mix(a, d)]), mat, { crease: 28 })
  f.loft(wide.map(([a, b, c, d]) => [mix(d, a), mix(c, b), c, d]), mat, { crease: 28 })
}
// Godet : tôle cintrée le long de `line` (du bord d'attaque à la charnière), joues et dents.
function scoop(f, x, y, z, line, w, { mat = M.iron, th = 0.035, teeth = 5, edge = M.steel, pitch = 0 } = {}) {
  f.at(x, y, z, () => {
    const pts = f.fine ? curve(line, 3) : line
    const inner = pts.map((p, i) => {
      const a = pts[max(0, i - 1)],
        b = pts[min(pts.length - 1, i + 1)],
        d = hypot(b[0] - a[0], b[1] - a[1])
      return [p[0] - ((b[1] - a[1]) / d) * th, p[1] + ((b[0] - a[0]) / d) * th]
    })
    slab(f, [...pts, ...inner.reverse()], -w / 2, w / 2, mat, { bevel: 0, crease: 40 })
    f.sides((s) => slab(f, pts, s * (w / 2 - 0.01), s * (w / 2 + 0.02), mat, { bevel: 0.006 }))
    if (!f.fine) return
    const [a, b] = [pts[0], pts[1]],
      d = hypot(a[0] - b[0], a[1] - b[1]),
      t = [(a[0] - b[0]) / d, (a[1] - b[1]) / d]
    // Lame d'attaque rapportée puis dents effilées
    studs(f, [[[0, a[1] - t[1] * 0.02, a[0] - t[0] * 0.02], [w / 2 + 0.02, 0, 0], [0, t[0] * th * 0.7, -t[1] * th * 0.7], [0, t[1] * 0.07, t[0] * 0.07]]], edge, 0.94)
    if (teeth) studs(f, Array.from({ length: teeth }, (_, i) => [[(i / (teeth - 1) - 0.5) * (w - 0.08), a[1] + t[1] * 0.02, a[0] + t[0] * 0.02], [0.04, 0, 0], [0, t[0] * 0.035, -t[1] * 0.035], [0, t[1] * 0.17, t[0] * 0.17]]), M.iron, 0.5)
  }, { pitch })
}
// Ouïes d'aération sombres sur un flanc.
const vents = (f, x, z0, z1, y0, y1, n, upright = false) =>
  f.fine && f.sides((s) => studs(f, Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n
    return upright
      ? [[s * x, (y0 + y1) / 2, z0 + (z1 - z0) * t], [0, (y1 - y0) / 2, 0], [0, 0, ((z1 - z0) / n) * 0.3], [s * 0.006, 0, 0]]
      : [[s * x, y0 + (y1 - y0) * t, (z0 + z1) / 2], [0, 0, (z1 - z0) / 2], [0, ((y1 - y0) / n) * 0.3, 0], [s * 0.006, 0, 0]]
  }), M.seal, 1))
const rail = (f, points, mat = M.black, r = 0.017) => f.fine && pipe(f, points, r, mat, 7, 4)
// Échelons entre deux montants
function ladder(f, x, z, y0, y1, n, w = 0.36, out = 0.1) {
  const s = x < 0 ? -1 : 1
  if (!f.fine) return
  for (let i = 0; i < n; i++) f.box(x, y0 + ((y1 - y0) * i) / max(1, n - 1), z, out * 1.6, 0.035, w, M.iron, { r: 0.008 })
  for (const q of [-1, 1]) rod(f, [[x - s * 0.02, y0, z + (q * w) / 2], [x - s * 0.02, y1 + 0.05, z + (q * w) / 2]], 0.014, M.iron, 6)
}
const beacon = (f, x, y, z) => f.turn(x, y, z, f.fine ? [[0.03, 0], [0.03, 0.05], [0.062, 0.055], [0.062, 0.13], [0.045, 0.155]] : [[0.06, 0], [0.05, 0.15]], M.orange, 12)
const work = (f, x, y, z, s = -1) => {
  if (f.fine) f.box(x, y, z, 0.15, 0.1, 0.07, M.black, { r: 0.012 })
  f.box(x, y, z + s * 0.036, 0.125, 0.076, 0.008, M.lamp, { r: 0 })
}
// Échappement vertical à pot et clapet
function stack(f, x, z, y0, y1, r = 0.05, mat = M.iron) {
  const m = y0 + (y1 - y0) * 0.62
  f.turn(x, y0, z, f.fine ? [[r * 0.8, 0], [r * 1.5, 0.05], [r * 1.5, m - y0 - 0.06], [r * 0.8, m - y0], [r * 0.8, y1 - y0], [r * 0.62, y1 - y0], [r * 0.6, m - y0 + 0.05]] : [[r, 0], [r, y1 - y0]], mat, 12)
}

// Cabine vitrée à montants : pare-brise incliné, portes, pavillon débordant.
function cab(f, { x = 0, z0, z1, y0, y1, w, belt = y0 + 0.5, front = 0.12, back = 0.05, mat = M.paint, roof = mat, lights = true, door = -1, post = 0.035, seat = (z0 + z1) / 2 + 0.25, mirrors = 0, top = true }) {
  const h = w / 2,
    yt = y1 - 0.08
  const fore = (y) => z0 + (front * (y - belt)) / (yt - belt),
    aft = (y) => z1 - (back * (y - belt)) / (yt - belt)
  slab(f, [[z0, y0], [z1, y0], [z1, belt], [z0, belt]], x - h, x + h, mat, { bevel: 0.03 })
  slab(f, [[z0 + 0.012, belt - 0.02], [z1 - 0.012, belt - 0.02], [aft(yt) - 0.012, yt], [fore(yt) + 0.012, yt]], x - h * 0.965, x + h * 0.965, pane(seat, belt, yt, abs(x) + h * 0.96, z1, 9), { bevel: 0 })
  f.sides((s) => {
    const e = x + s * (h - post * 0.6)
    const corner = [[e, belt - 0.03, z0 + 0.01], [e, yt + 0.02, fore(yt)], [e, yt + 0.02, aft(yt)], [e, belt - 0.03, z1 - 0.01]]
    rod(f, corner.slice(0, 2), post, M.black, 8)
    rod(f, corner.slice(2), post * 1.15, M.black, 8)
    const b = z0 + (z1 - z0) * 0.64
    rod(f, [[e, belt - 0.02, b], [e, yt, b - front * 0.2]], post * 0.8, M.black, 6)
    if (!f.fine) return
    rod(f, [corner[0], corner[3]], post * 0.55, M.black, 6)
    // Porte : poignée, charnières, main courante
    if (s === door || !door) {
      studs(f, [[[x + s * h, belt - 0.07, b - 0.1], [0, 0, 0.055], [0, 0.014, 0], [s * 0.025, 0, 0]]], M.iron)
      studs(f, [0.16, 0.8].map((t) => [[x + s * h * 0.97, belt + (yt - belt) * t, z0 + 0.06 + front * t], [0, 0, 0.03], [0, 0.03, 0], [s * 0.03, 0, 0]]), M.iron)
      studs(f, [[[x + s * h, (y0 + belt) / 2, b], [0, (belt - y0) / 2 - 0.02, 0], [0, 0, 0.004], [s * 0.002, 0, 0]]], M.seal, 1)
      rail(f, [[x + s * h, belt + 0.02, z1 - 0.02], [x + s * (h + 0.07), belt + 0.05, z1 - 0.02], [x + s * (h + 0.07), yt - 0.35, z1 - 0.05], [x + s * h, yt - 0.32, z1 - 0.05]], M.black, 0.013)
    }
    if (mirrors) {
      const m = [x + s * (h + mirrors), yt - 0.24, fore(yt) - 0.1]
      pipe(f, [[x + s * h, yt - 0.02, fore(yt)], [x + s * (h + mirrors * 0.8), yt - 0.02, fore(yt) - 0.09], [m[0], yt - 0.1, m[2]]], 0.011, M.black, 6, 3)
      f.box(...m, 0.17, 0.27, 0.05, M.black, { r: 0.015 })
      f.box(m[0], m[1], m[2] + 0.028, 0.14, 0.23, 0.005, M.chrome, { r: 0 })
    }
  })
  if (f.fine) {
    for (const [y, z] of [[belt - 0.01, z0], [yt, fore(yt)], [belt - 0.01, z1], [yt, aft(yt)]]) rod(f, [[x - h + 0.03, y, z], [x + h - 0.03, y, z]], post * 0.6, M.black, 6)
    // Essuie-glace
    rod(f, [[x + h * 0.15, belt + 0.02, z0 - 0.02], [x - h * 0.3, belt + (yt - belt) * 0.55, fore(belt + (yt - belt) * 0.55) - 0.025]], 0.007, M.black, 5)
  }
  if (!top) return
  const a = fore(yt) - 0.1,
    b = aft(yt) + 0.07
  skin(f, [[y1 - 0.03, a, h * 0.9, 0.02, 0.04], [y1 - 0.02, a + 0.06, h + 0.03, 0.04, 0.06], [y1 - 0.01, (a + b) / 2, h + 0.045, 0.055, 0.06], [y1 - 0.02, b - 0.06, h + 0.03, 0.04, 0.06], [y1 - 0.03, b, h * 0.9, 0.02, 0.04]], roof, { flat: true, n: 16, p: 7, x })
  if (lights) f.sides((s) => {
    work(f, x + s * h * 0.72, y1 - 0.045, a - 0.02)
    if (f.fine) work(f, x + s * h * 0.72, y1 - 0.045, b + 0.02, 1)
  })
}
// Poste ouvert : siège enveloppant, volant incliné, colonne.
function chair(f, x, y, z, s = 1) {
  f.at(x, y, z, () => {
    f.box(0, 0.04, 0.05, 0.3, 0.14, 0.3, M.iron, { r: 0.02 })
    skin(f, [[0.14, -0.22, 0.17, 0.02, 0.03], [0.16, -0.17, 0.235, 0.045, 0.05], [0.145, 0.06, 0.24, 0.045, 0.05], [0.16, 0.2, 0.22, 0.04, 0.05]], M.black, { flat: true, n: 12, p: 4, arch: -0.02 })
    skin(f, [[0.17, 0.21, 0.2, 0.05], [0.32, 0.25, 0.235, 0.05], [0.52, 0.3, 0.22, 0.045], [0.62, 0.32, 0.15, 0.03]], M.black, { n: 12, p: 4, arch: -0.03 })
  }, { scale: s })
}
function helm(f, x, y, z, r = 0.19, tilt = 0.5) {
  rod(f, [[x, y - 0.42, z - 0.22], [x, y, z]], 0.026, M.black, 8)
  f.at(x, y, z, () => {
    f.at(0, 0, 0, () => {
      const ring = steps(0, 2 * PI, f.fine ? 18 : 8).map((a) => [cos(a) * r, 0, sin(a) * r])
      rod(f, ring, 0.014, M.black, 6)
      if (f.fine) for (const a of [0.5, 2.6, 4.7]) rod(f, [[0, -0.02, 0], [cos(a) * r, 0, sin(a) * r]], 0.01, M.iron, 5)
    }, { pitch: tilt })
  })
}
// Bas de caisse avec passages de roues, de l'arrière vers l'avant.
function sill(z0, z1, y, arches, n) {
  const out = [[z1, y]]
  for (const [z, cy, r] of arches) {
    const a = Math.asin(max(-1, min(1, (y - cy) / r)))
    out.push(...steps(a, PI - a, n).map((t) => [z + cos(t) * r, cy + sin(t) * r]))
  }
  return [...out, [z0, y]]
}
// Aile de tracteur : tôle roulée autour de la roue.
const fender = (f, x, z, r, w, a, b, mat = M.paint, lift = 0.07) =>
  skin(f, steps(a, b, f.fine ? 7 : 4).map((t) => [r + sin(t) * (r + lift), z - cos(t) * (r + lift), w / 2, 0.012]), mat, { blade: true, arch: 0.02, n: 8, x })

function excavator(f, o) {
  const { W, H, mini } = o,
    half = W / 2,
    k = mini ? 0.5 : 1
  const high = 0.9 * k,
    w = mini ? 0.3 : 0.6
  f.sides((s) => track(f, s * (half - w / 2 - 0.0), 0, 3.9 * k, high, w, { rubber: mini }))
  slab(f, [[-0.8 * k, high * 0.35], [-0.55 * k, high * 0.82], [0.55 * k, high * 0.82], [0.8 * k, high * 0.35]], -half + w, half - w, M.iron, { bevel: 0.03 })
  f.turn(0, high * 0.8, 0, [[0.62 * k, 0], [0.62 * k, 0.1 * k], [0.55 * k, 0.1 * k], [0.55 * k, 0.24 * k]], M.iron, 24)
  const y = high + 0.14 * k
  if (mini) {
    // Lame de remblayage
    f.sides((s) => f.box(s * 0.28, 0.24, -1.05, 0.07, 0.1, 0.75, M.paint, { r: 0.01 }))
    slab(f, [[-1.3, 0.05], [-1.38, 0.2], [-1.36, 0.38], [-1.31, 0.38], [-1.33, 0.2], [-1.25, 0.05]], -half, half, M.paint, { bevel: 0.005 })
  }
  // Plateforme, capot moteur, contrepoids arrondi
  slab(f, [[-1.3 * k, y], [-1.3 * k, y + 0.14 * k], [1.95 * k, y + 0.14 * k], [1.95 * k, y]], -half * 0.97, half * 0.97, M.iron, { bevel: 0.02 })
  const y2 = y + 0.14 * k,
    hood = y + 1.12 * k
  slab(f, [[0.32 * k, y2], [0.32 * k, hood - 0.06 * k], [0.42 * k, hood], [1.72 * k, hood - 0.02 * k], [1.95 * k, hood - 0.08 * k], [1.95 * k, y2]], -half * 0.965, half * 0.965, M.paint, { bevel: 0.035 })
  skin(f, [[y - 0.02, 1.9 * k, half * 0.9, 0.05 * k, 0.42 * k], [y + 0.08 * k, 1.9 * k, half * 0.985, 0.05 * k, 0.56 * k], [y + 0.55 * k, 1.9 * k, half * 0.985, 0.05 * k, 0.6 * k], [hood - 0.12 * k, 1.9 * k, half * 0.97, 0.05 * k, 0.52 * k], [hood - 0.05 * k, 1.9 * k, half * 0.9, 0.05 * k, 0.44 * k]], M.iron, { n: 20, p: 3.6, crease: 50 })
  // Coffre et réservoir côté droit, devant le capot
  slab(f, [[-1.05 * k, y2], [-1.05 * k, y + 0.62 * k], [-0.85 * k, y + 0.78 * k], [0.34 * k, y + 0.86 * k], [0.34 * k, y2]], half * 0.3, half * 0.965, M.paint, { bevel: 0.03 })
  vents(f, half * 0.965, 0.6 * k, 1.15 * k, y + 0.45 * k, y + 0.9 * k, mini ? 5 : 9)
  if (f.fine) {
    f.sides((s) => studs(f, [0.5, 1.25, 1.8].map((z) => [[s * half * 0.965, (y2 + hood) / 2, z * k], [0, (hood - y2) / 2 - 0.05 * k, 0], [0, 0, 0.006], [s * 0.002, 0, 0]]), M.seal, 1))
    if (!mini) {
      // Main courante, marchepieds et antidérapant
      const r = half * 0.9
      rail(f, [[r, y + 0.78, -0.9], [r, y + 1.35, -0.85], [r, y + 1.42, -0.2], [r, y + 1.5, 0.3], [r, hood + 0.5, 0.6], [r, hood + 0.5, 1.5], [r, hood, 1.6]], M.yellow, 0.018)
      rod(f, [[r, hood - 0.02, 0.55], [r, hood + 0.5, 0.6]], 0.018, M.yellow, 7)
      for (const z of [-0.75, -0.25]) f.box(half * 0.62, y + 0.83 + (z + 0.75) * 0.05, z, 0.5, 0.02, 0.3, M.black, { r: 0.004 })
      for (const q of [0.34, 0.6]) f.box(half * 0.8, q + 0.3, -0.98, 0.36, 0.03, 0.16, M.iron, { r: 0.006 })
    }
  }
  stack(f, half * 0.35, 1.35 * k, hood - 0.02, hood + 0.42 * k, 0.045 * (mini ? 0.7 : 1))
  // Cabine à gauche de la flèche
  const cw = mini ? 0.72 : 1.0,
    cx = mini ? -half * 0.965 + cw / 2 : -half * 0.965 + cw / 2
  cab(f, { x: cx, z0: mini ? -0.72 : -1.42, z1: mini ? 0.34 : 0.28, y0: y2 - 0.02, y1: H, w: cw, belt: y2 + (mini ? 0.28 : 0.34), front: mini ? 0.12 : 0.24, back: 0.02, mirrors: 0 })
  // Flèche, balancier, vérins
  const bx = mini ? 0.2 : 0.06,
    bw = 0.42 * k,
    P = (yy, z) => [y + (yy - 1.04) * k, z * k]
  const boom = [[1.38, -0.7, 0.2], [2.05, -1.3, 0.3], [2.62, -2.35, 0.34], [2.68, -3.6, 0.27], [2.42, -5.0, 0.15]].map(([a, b, h]) => [...P(a, b), h * k])
  girder(f, bx, bw, boom)
  const stick = [[2.95, -5.0, 0.11], [2.42, -5.05, 0.2], [1.7, -5.3, 0.17], [1.02, -5.55, 0.1]].map(([a, b, h]) => [...P(a, b), h * k])
  girder(f, bx, bw * 0.72, stick)
  for (const [a, b] of [[1.38, -0.7], [2.42, -5.02], [1.02, -5.55]]) coin(f, bx, ...P(a, b), 0.11 * k, bw * 1.2, M.iron, 14)
  for (const s of [-1, 1]) ram(f, [bx + s * (bw / 2 + 0.09 * k), ...P(1.3, -1.28)], [bx + s * (bw / 2 + 0.09 * k), ...P(2.35, -2.2)], 0.075 * k, 0.6, M.paint)
  ram(f, [bx, ...P(3.02, -2.7)], [bx, ...P(2.93, -5.0)], 0.08 * k, 0.62, M.paint)
  if (f.fine) f.box(bx, ...P(2.97, -2.68), 0.16 * k, 0.2 * k, 0.16 * k, M.paint, { r: 0.01 })
  ram(f, [bx, ...P(2.52, -5.32)], [bx, ...P(1.42, -5.78)], 0.062 * k, 0.66, M.paint)
  f.sides((s) => {
    const e = bx + s * bw * 0.42
    slab(f, [P(1.24, -5.42), P(1.3, -5.46), P(1.46, -5.8), P(1.4, -5.84)].map(([a, b]) => [b, a]), e - 0.02 * k, e + 0.02 * k, M.iron, { bevel: 0 })
    slab(f, [P(1.44, -5.8), P(1.4, -5.86), P(1.02, -5.93), P(1.02, -5.86)].map(([a, b]) => [b, a]), e - 0.02 * k, e + 0.02 * k, M.iron, { bevel: 0 })
    // Flexibles le long de la flèche
    if (f.fine) pipe(f, [[bx + s * 0.1 * k, ...P(1.55, -0.95)], [bx + s * 0.13 * k, ...P(2.5, -1.45)], [bx + s * 0.13 * k, ...P(3.0, -2.3)], [bx + s * 0.13 * k, ...P(2.99, -3.5)], [bx + s * 0.13 * k, ...P(2.68, -4.85)], [bx + s * 0.1 * k, ...P(2.62, -5.35)]], 0.02 * k, M.black, 6, 3)
  })
  const [by, bz] = P(1.02, -5.55)
  scoop(f, bx, by, bz, [[0.34, -0.72], [-0.02, -0.92], [-0.42, -0.8], [-0.56, -0.44], [-0.4, -0.06], [0.0, 0.08]].map(([a, b]) => [a * k, b * k]), (mini ? 0.9 : 1.05) * k, { teeth: 5, th: 0.04 * k })
  f.sides((s) => slab(f, [[0.1 * k, 0.1 * k], [-0.1 * k, 0.1 * k], [-0.45 * k, 0.06 * k], [-0.42 * k, -0.1 * k], [0.06 * k, -0.06 * k]].map(([a, b]) => [bz + a, by + b]), bx + s * bw * 0.34, bx + s * bw * 0.42, M.iron, { bevel: 0 }))
  // Phares de flèche et de caisse
  work(f, bx + bw / 2 + 0.08 * k, ...P(2.35, -1.85))
  work(f, half * 0.7, y + 0.68 * k, -1.08 * k)
}

function loader(f, o) {
  const { W, H, E, R } = o,
    half = W / 2,
    za = -E / 2,
    zb = E / 2
  f.sides((s) => {
    for (const z of [za, zb]) wheel(f, s * (half - 0.28), z, R, 0.52, { tread: 'rock', nuts: 12 })
    fender(f, s * (half - 0.28), za, R, 0.56, 0.75, 2.5, M.paint, 0.1)
    // Ailes arrière soudées au capot, avec marches
    fender(f, s * (half - 0.28), zb, R, 0.56, 0.5, 2.7, M.paint, 0.1)
  })
  for (const z of [za, zb]) {
    drum(f, 0, R, z, [[0.14, -half + 0.45], [0.2, -0.3], [0.27, -0.12], [0.27, 0.12], [0.2, 0.3], [0.14, half - 0.45]], M.iron, 14)
  }
  // Demi-châssis avant, articulation, arrière
  f.sides((s) => slab(f, [[za - 0.55, 0.5], [za - 0.5, 1.0], [za + 0.35, 1.95], [za + 0.72, 1.95], [za + 0.95, 1.2], [za + 1.0, 0.5]], s * 0.3, s * 0.38, M.paint, { bevel: 0.01 }))
  f.box(0, 0.72, za + 0.2, 0.62, 0.3, 1.3, M.iron, { r: 0.03 })
  f.turn(0, 0.45, -0.25, [[0.14, 0], [0.14, 0.75]], M.iron, 14)
  slab(f, [[-0.2, 0.52], [-0.2, 0.95], [zb + 1.0, 1.0], [zb + 1.0, 0.55]], -0.42, 0.42, M.iron, { bevel: 0.03 })
  // Capot moteur plongeant et contrepoids
  slab(f, [[0.72, 1.0], [0.72, 1.98], [1.1, 2.02], [2.1, 1.92], [2.55, 1.72], [2.72, 1.3], [2.72, 0.95]], -0.78, 0.78, M.paint, { bevel: 0.07 })
  vents(f, 0.78, 1.2, 2.2, 1.35, 1.78, 8)
  if (f.fine) {
    studs(f, Array.from({ length: 7 }, (_, i) => [[0, 1.08 + i * 0.07, 2.722 - max(0, i - 3) * 0.022], [0.55, 0, 0], [0, 0.02, 0], [0, 0, 0.006]]), M.seal, 1)
    studs(f, [-0.25, 0.25].map((x) => [[x, 2.0, 1.45], [0.14, 0, 0], [0, 0, 0.3], [0, 0.03, 0]]), M.black, 0.9)
    f.sides((s) => rail(f, [[s * 0.72, 1.98, 0.9], [s * 0.72, 2.35, 0.95], [s * 0.72, 2.3, 2.0], [s * 0.72, 1.88, 2.1]], M.black, 0.016))
  }
  skin(f, [[0.68, 2.5, 0.95, 0.15, 0.3], [0.78, 2.5, 1.06, 0.18, 0.38], [1.1, 2.5, 1.06, 0.18, 0.4], [1.2, 2.5, 0.98, 0.15, 0.32]], M.iron, { n: 18, p: 4.5 })
  f.sides((s) => f.box(s * 0.86, 1.02, 2.895, 0.2, 0.09, 0.02, M.tail, { r: 0.006 }))
  stack(f, 0.42, 1.25, 1.95, 2.75, 0.055)
  cab(f, { z0: -0.72, z1: 0.66, y0: 1.28, y1: H, w: 1.42, belt: 1.78, front: -0.04, back: 0.14, mirrors: 0.3 })
  beacon(f, 0.45, H + 0.02, 0.35)
  f.box(0, 1.24, 0.0, 1.9, 0.07, 1.35, M.iron, { r: 0.01 })
  f.sides((s) => {
    ladder(f, s * 1.0, -0.02, 0.5, 1.16, 3, 0.42)
    rail(f, [[s * 0.95, 1.26, -0.55], [s * 0.98, 2.1, -0.55], [s * 0.9, 2.15, -0.5]], M.black, 0.016)
  })
  // Bras de levage cintrés, biellette centrale, vérins
  f.sides((s) => {
    slab(f, [[za + 0.42, 1.94], [za + 0.6, 1.78], [za + 0.5, 1.6], [za - 0.3, 1.28], [za - 0.95, 0.72], [za - 1.25, 0.34], [za - 1.4, 0.34], [za - 1.42, 0.56], [za - 1.1, 1.04], [za - 0.4, 1.62], [za + 0.2, 1.9]], s * 0.48, s * 0.62, M.paint, { bevel: 0.012 })
    ram(f, [s * 0.44, 0.78, za + 0.5], [s * 0.44, 1.2, za - 0.45], 0.075, 0.6, M.paint)
    coin(f, s * 0.5, 1.8, za + 0.45, 0.09, 0.36, M.iron, 12)
    coin(f, s * 0.55, 0.46, za - 1.33, 0.07, 0.3, M.iron, 12)
  })
  f.tube([[-0.5, 1.28, za - 0.42], [0.5, 1.28, za - 0.42]], 0.11, M.paint, 10)
  slab(f, [[za - 0.18, 1.95], [za - 0.05, 1.86], [za - 0.34, 1.2], [za - 0.62, 0.78], [za - 0.75, 0.84], [za - 0.52, 1.35]], -0.08, 0.08, M.paint, { bevel: 0.01 })
  ram(f, [0, 1.72, za + 0.62], [0, 1.88, za - 0.12], 0.085, 0.62, M.paint)
  rod(f, [[0, 0.82, za - 0.7], [0, 0.86, za - 1.32]], 0.05, M.paint, 8, true)
  const q = za - 1.34
  scoop(f, 0, 0, q, [[-1.0, 0.035], [-0.5, 0.03], [-0.2, 0.16], [-0.11, 0.55], [-0.24, 0.92], [-0.52, 1.1]], W * 1.02, { teeth: 8, th: 0.045 })
  f.sides((s) => work(f, s * 0.62, 2.12, za + 0.42))
}

// Tracteur, tractopelle : capot, pont, cabine ou arceau.
function tractor(f, o) {
  const { L, W, H, E, R, open } = o,
    dig = o.kind === 'backhoe',
    half = W / 2,
    za = -E / 2,
    zb = E / 2,
    rf = o.Rf ?? R * (dig ? 0.68 : 0.66),
    rim = open ? M.cream : dig ? M.white : M.yellow
  const wr = open ? 0.3 : dig ? 0.48 : 0.46,
    wf = open ? 0.17 : dig ? 0.32 : 0.34
  f.sides((s) => {
    wheel(f, s * (half - wr / 2), zb, R, wr, { rim, dish: 0.16 })
    wheel(f, s * (half - (open ? 0.16 : 0.1) - wf / 2), za, rf, wf, { rim, tread: open ? 'rib' : 'ag', dish: 0.02 })
    fender(f, s * (half - wr / 2 - 0.02), zb, R, wr + 0.06, open ? 0.35 : 0.25, 2.5)
    // Joue d'aile, côté poste
    slab(f, [...steps(0.25, 2.5, f.fine ? 8 : 3).map((a) => [zb - cos(a) * (R + 0.07), R + sin(a) * (R + 0.07)]), [zb + R * 0.35, R * 0.95], [zb - R * 0.7, R * 0.8]], s * (half - wr - 0.06), s * (half - wr - 0.04), M.paint, { bevel: 0 })
    rod(f, [[0, rf + 0.03, za], [s * (half - 0.3), rf, za]], open ? 0.045 : 0.07, M.iron, 8)
    drum(f, s * (half - wr) * 0.5, R, zb, [[0.19, -(half - wr) * 0.5], [0.13, -0.05], [0.12, (half - wr) * 0.5]].map(([a, b]) => [a, b * s]), M.iron, 12)
  })
  const nose = za - (open ? 0.5 : dig ? 0.72 : 0.72),
    dash = open ? 0.12 : -0.02,
    top = open ? 1.2 : dig ? 1.62 : 1.68,
    low = open ? 0.78 : 1.0,
    hw = open ? 0.24 : 0.37
  // Bloc moteur et boîte : carter porteur
  slab(f, [[nose + 0.1, rf * 0.9], [nose + 0.1, low + 0.08], [dash + 0.3, low + 0.08], [zb + 0.32, R + 0.28], [zb + 0.38, R - 0.24], [dash, rf * 0.85 + 0.05], [za + 0.4, rf * 0.85]], -hw * 0.62, hw * 0.62, M.iron, { bevel: 0.03 })
  if (f.fine) f.sides((s) => {
    f.box(s * hw * 0.72, low - 0.03, za + 0.55, 0.12, 0.2, 0.5, cast, { r: 0.02 })
    for (let i = 0; i < 3; i++) coin(f, s * hw * 0.84, low - 0.12, za + 0.38 + i * 0.17, 0.045, 0.1, M.iron, 10)
  })
  const hood = open
    ? [[nose, low], [nose, top - 0.05], [nose + 0.1, top], [dash, top + 0.02], [dash, low]]
    : [[nose + 0.02, low - 0.1], [nose - 0.02, low + 0.14], [nose + 0.03, top - 0.34], [nose + 0.16, top - 0.17], [nose + 0.55, top - 0.06], [dash, top + 0.05], [dash, low + 0.02], [za + 0.45, low], [za + 0.3, low - 0.1]]
  slab(f, hood, -hw, hw, M.paint, { bevel: open ? 0.06 : 0.07 })
  if (f.fine) {
    // Calandre, ouïes, jonc de capot
    studs(f, Array.from({ length: open ? 9 : 8 }, (_, i) => open ? [[(i - 4) * 0.042, (low + top) / 2, nose - 0.001], [0.011, 0, 0], [0, (top - low) * 0.38, 0], [0, 0, -0.006]] : [[0, low + 0.0 + i * 0.045, nose - 0.008 + (i > 4 ? (i - 4) * 0.012 : 0)], [hw * 0.66, 0, 0], [0, 0.013, 0], [0, 0, -0.012]]), M.seal, 1)
    vents(f, hw, za + 0.15, dash - 0.35, low + 0.14, top - 0.22, open ? 4 : 6)
  }
  if (open) f.sides((s) => {
    axial(f, s * (hw + 0.09), top - 0.12, nose + 0.16, [[0.03, -0.09], [0.075, -0.03], [0.085, 0.03], [0.08, 0.035]], M.paint, 14)
    axial(f, s * (hw + 0.09), top - 0.12, nose + 0.16, [[0.08, 0.034], [0.05, 0.05], [0.003, 0.055]], M.lamp, 14)
    rod(f, [[s * hw, top - 0.15, nose + 0.18], [s * (hw + 0.09), top - 0.16, nose + 0.18]], 0.014, M.black, 6)
  })
  else f.sides((s) => skin(f, [[top - 0.3, nose + 0.05, 0.085, 0.04], [top - 0.305, nose - 0.0, 0.08, 0.036], [top - 0.31, nose - 0.012, 0.04, 0.015]], M.lamp, { x: s * hw * 0.6, flat: true, n: 12, p: 3.4 }))
  stack(f, open ? 0.09 : hw + 0.13, open ? za + 0.5 : dash - 0.06, open ? top - 0.01 : low + 0.12, open ? H - 0.03 : dig ? top + 0.7 : H - 0.12, open ? 0.032 : 0.052)
  if (open) {
    f.box(0, R + 0.25, zb - 0.45, 1.0, 0.03, 0.75, M.iron, { r: 0.005 })
    f.sides((s) => f.box(s * 0.36, 0.5, 0.05, 0.28, 0.025, 0.4, M.iron, { r: 0.004 }))
    // Siège en tôle emboutie sur lame ressort
    pipe(f, [[0, R + 0.2, zb - 0.1], [0, R + 0.34, zb + 0.14], [0, R + 0.44, zb - 0.06]], 0.018, M.black, 6, 3)
    skin(f, [[1.13, zb - 0.28, 0.14, 0.02], [1.1, zb - 0.16, 0.215, 0.02], [1.11, zb + 0.02, 0.22, 0.02], [1.24, zb + 0.14, 0.2, 0.02], [1.38, zb + 0.18, 0.14, 0.015]], M.black, { blade: true, arch: -0.05, n: 14 })
    helm(f, 0, top + 0.28, dash + 0.38, 0.2, 0.55)
  } else {
    const c0 = dash - 0.06,
      c1 = dig ? zb + 0.42 : zb + 0.3
    cab(f, { z0: c0, z1: c1, y0: dig ? 0.98 : R + 0.32, y1: H, w: dig ? 1.42 : 1.36, belt: dig ? 1.5 : R + 0.62, front: 0.16, back: -0.08, mirrors: 0.26, roof: dig ? M.paint : M.white, door: 0 })
    beacon(f, 0.45, H + 0.01, c1 - 0.3)
    f.sides((s) => ladder(f, s * (half - 0.42), c0 + 0.24, 0.42, dig ? 0.95 : 1.02, 3, 0.34))
    f.box(-(half - 0.5), 0.66, c0 + 0.75, 0.34, 0.42, 0.5, M.black, { r: 0.05 })
  }
  if (!dig) {
    // Attelage trois points, prise de force, masses avant
    f.sides((s) => {
      rod(f, [[s * 0.2, R - 0.2, zb + 0.3], [s * 0.38, 0.42, zb + R + 0.16]], 0.032, M.iron, 7, true)
      rod(f, [[s * 0.3, R + 0.36, zb + 0.22], [s * 0.32, 0.5, zb + R * 0.86]], 0.018, M.iron, 6)
    })
    rod(f, [[0, R + 0.1, zb + 0.34], [0, R + 0.02, zb + R + 0.12]], 0.026, M.red, 7, true)
    f.box(0, 0.38, zb + R * 0.72, 0.1, 0.05, 0.6, M.iron, { r: 0.008 })
    if (!open) {
      if (f.fine) studs(f, Array.from({ length: 8 }, (_, i) => [[(i - 3.5) * 0.088, rf + 0.18, nose + 0.06], [0.038, 0, 0], [0, 0.17, 0], [0, 0, -0.27]]), M.iron, 0.86)
      else f.box(0, rf + 0.18, nose - 0.06, 0.7, 0.34, 0.26, M.iron)
      f.sides((s) => f.box(s * (half - 0.2), R * 2 - 0.05, zb + R * 0.72, 0.16, 0.08, 0.04, M.tail, { r: 0.01 }))
    }
    tag(f, 0, R * 1.35, zb + 0.5, o)
    return
  }
  // Chargeur avant
  const lip = -L / 2 + 0.38 - 0.02
  f.sides((s) => {
    slab(f, [[0.02, 0.9], [-0.12, 1.5], [-0.12, 1.72], [0.1, 1.72], [0.2, 1.3], [0.26, 0.9]], s * 0.56, s * 0.66, M.paint, { bevel: 0.01 })
    girder(f, s * 0.7, 0.11, [[1.64, 0.0, 0.085], [1.52, -0.7, 0.1], [1.2, -1.45, 0.1], [0.5, -2.2, 0.07]])
    ram(f, [s * 0.61, 0.95, -0.05], [s * 0.61, 1.34, -1.05], 0.055, 0.6)
    ram(f, [s * 0.77, 1.46, -1.0], [s * 0.77, 0.86, -2.15], 0.045, 0.55)
    coin(f, s * 0.68, 1.64, 0, 0.07, 0.24, M.iron, 12)
  })
  rod(f, [[-0.7, 1.1, -1.55], [0.7, 1.1, -1.55]], 0.065, M.paint, 10)
  scoop(f, 0, 0, -2.28, [[-0.74, 0.035], [-0.25, 0.03], [0.0, 0.14], [0.06, 0.45], [-0.05, 0.75], [-0.28, 0.9]], W * 1.01, { teeth: 8, th: 0.035 })
  // Pelle arrière repliée et stabilisateurs
  const z = zb + 0.72
  f.box(0, 0.72, z, W * 0.92, 0.3, 0.2, M.paint, { r: 0.02 })
  slab(f, [[zb + 0.3, 0.55], [zb + 0.3, 0.95], [z, 0.95], [z, 0.55]], -0.4, 0.4, M.iron, { bevel: 0.02 })
  f.sides((s) => {
    f.box(s * half * 0.84, 0.72, z + 0.02, 0.17, 1.0, 0.18, M.paint, { r: 0.01 })
    f.box(s * half * 0.84, 0.16, z + 0.02, 0.1, 0.3, 0.1, M.chrome, { r: 0.005 })
    f.box(s * half * 0.84, 0.05, z + 0.02, 0.34, 0.06, 0.34, M.iron, { r: 0.01 })
  })
  f.turn(0, 0.45, z + 0.2, [[0.1, 0], [0.1, 0.7]], M.iron, 12)
  girder(f, 0, 0.24, [[0.72, z + 0.25, 0.1], [1.45, z + 0.34, 0.16], [2.1, z + 0.5, 0.17], [2.72, z + 0.74, 0.1]])
  girder(f, 0, 0.18, [[2.95, z + 0.62, 0.07], [2.66, z + 0.78, 0.12], [1.9, z + 1.05, 0.11], [1.22, z + 1.24, 0.07]])
  ram(f, [0, 1.05, z + 0.55], [0, 2.1, z + 0.72], 0.055, 0.55)
  ram(f, [0, 1.75, z + 0.18], [0, 2.9, z + 0.58], 0.055, 0.6)
  ram(f, [0, 2.5, z + 1.0], [0, 1.45, z + 1.34], 0.045, 0.6)
  scoop(f, 0, 1.2, z + 1.24, [[-0.5, -0.34], [-0.34, -0.62], [-0.02, -0.66], [0.2, -0.42], [0.2, -0.12], [0.0, 0.05]], 0.6, { teeth: 4, th: 0.03 })
  f.sides((s) => f.box(s * half * 0.84, 1.02, z + 0.13, 0.12, 0.16, 0.03, M.tail, { r: 0.008 }))
}

function dozer(f, o) {
  const { L, W, H } = o,
    half = W / 2
  f.sides((s) => track(f, s * (half - 0.28), 0.12, 3.35, 0.95, 0.5))
  slab(f, [[-1.5, 0.45], [-1.5, 0.95], [1.5, 0.95], [1.5, 0.45]], -half + 0.55, half - 0.55, M.iron, { bevel: 0.03 })
  // Capot moteur, calandre perforée, garde-boue de chenille
  slab(f, [[-1.62, 0.78], [-1.62, 1.62], [-1.52, 1.72], [0.0, 1.86], [0.0, 0.9], [-1.0, 0.78]], -0.52, 0.52, M.paint, { bevel: 0.05 })
  if (f.fine) studs(f, Array.from({ length: 10 }, (_, i) => [[0, 0.88 + i * 0.075, -1.622], [0.42, 0, 0], [0, 0.02, 0], [0, 0, -0.006]]), M.seal, 1)
  vents(f, 0.52, -1.2, -0.35, 1.2, 1.6, 6)
  f.sides((s) => {
    f.box(s * 0.84, 1.1, 0.72, 0.62, 0.34, 1.35, M.paint, { r: 0.03 })
    f.box(s * 0.84, 1.28, 0.6, 0.58, 0.02, 1.1, M.black, { r: 0.004 })
  })
  stack(f, 0.3, -0.72, 1.74, 2.6, 0.06)
  f.turn(-0.28, 1.74, -0.8, [[0.05, 0], [0.05, 0.16], [0.11, 0.18], [0.11, 0.3], [0.08, 0.34]], M.black, 14)
  cab(f, { z0: -0.02, z1: 1.25, y0: 1.2, y1: H, w: 1.3, belt: 1.72, front: 0.22, back: 0.06, door: 0 })
  // Arceau de protection au-dessus du pavillon, réservoir arrière
  skin(f, [[1.05, 1.62, 0.56, 0.3, 0.16], [1.4, 1.62, 0.6, 0.3, 0.2], [1.72, 1.6, 0.56, 0.28, 0.14], [1.8, 1.58, 0.45, 0.2, 0.08]], M.paint, { n: 16, p: 5 })
  f.sides((s) => {
    rail(f, [[s * 0.72, 1.28, -0.05], [s * 0.78, 1.95, -0.05], [s * 0.72, 2.0, 0.0]], M.black, 0.016)
    f.box(s * 0.98, 0.99, -0.25, 0.3, 0.03, 0.3, M.iron, { r: 0.006 })
  })
  // Lame cintrée, longerons et vérins
  const z = -L / 2 + 0.06
  const arc = [[0.16, 0.05], [0.04, 0.25], [0.0, 0.55], [0.04, 0.9], [0.16, 1.2]]
  const face = f.fine ? curve(arc, 2) : arc
  slab(f, [...face.map(([a, b]) => [z + a, b]), ...face.map(([a, b]) => [z + a + 0.05, b]).reverse()], -half * 1.03, half * 1.03, M.paint, { bevel: 0 })
  f.sides((s) => {
    slab(f, [...face.map(([a, b]) => [z + a - 0.03, b]), [z + 0.3, 1.1], [z + 0.24, 0.1]], s * half * 1.02, s * half * 1.045, M.paint, { bevel: 0 })
    if (f.fine) studs(f, [-0.8, -0.4, 0.4, 0.8].filter((q) => q * s > 0).map((q) => [[q * 1.1, 0.62, z + 0.06], [0.03, 0, 0], [0, 0.5, 0], [0, 0, 0.13]]), M.paint)
    girder(f, s * (half - 0.0), 0.11, [[0.42, 0.55, 0.11], [0.36, -0.6, 0.12], [0.34, z + 0.2, 0.1]])
    ram(f, [s * 0.44, 1.5, -1.5], [s * 0.5, 0.62, z + 0.22], 0.065, 0.62)
    rod(f, [[s * (half - 0.02), 0.42, -1.1], [s * (half - 0.25), 0.92, z + 0.2]], 0.045, M.paint, 8, true)
    work(f, s * 0.42, 1.78, -1.56)
  })
  f.box(0, 0.06, z + 0.13, W * 1.03, 0.1, 0.03, M.steel, { r: 0 })
  // Défonceuse : poutre et trois dents à pointe
  f.box(0, 0.74, L / 2 - 0.34, W * 0.6, 0.26, 0.24, M.iron, { r: 0.02 })
  f.sides((s) => {
    slab(f, [[1.5, 0.55], [1.5, 0.75], [L / 2 - 0.35, 0.86], [L / 2 - 0.35, 0.66]], s * 0.45, s * 0.55, M.paint, { bevel: 0.01 })
    ram(f, [s * 0.32, 1.25, 1.55], [s * 0.32, 0.88, L / 2 - 0.36], 0.06, 0.55)
  })
  for (const x of [-0.58, 0, 0.58]) slab(f, [[L / 2 - 0.24, 1.0], [L / 2 - 0.1, 1.0], [L / 2 - 0.02, 0.5], [L / 2 - 0.2, 0.1], [L / 2 - 0.26, 0.12], [L / 2 - 0.14, 0.5]], x - 0.035, x + 0.035, M.iron, { bevel: 0.008 })
}

function roller(f, o) {
  const { W, H, E } = o,
    half = W / 2,
    za = -E / 2,
    zb = E / 2
  // Bille vibrante, cadre et racloirs
  f.at(0, 0.66, za, () => {
    f.spin(f.fine ? [[0.655, -half * 0.9], [0.66, -half * 0.88], [0.66, half * 0.88], [0.655, half * 0.9], [0.62, half * 0.9], [0.6, half * 0.72], [0.22, half * 0.7], [0.2, half * 0.86], [0.01, half * 0.86]] : [[0.66, -half * 0.9], [0.66, half * 0.9]], M.steel, 36)
    f.spin([[0.01, -half * 0.86], [0.2, -half * 0.86], [0.22, -half * 0.89], [0.64, -half * 0.895]].reverse(), M.iron, f.fine ? 24 : 12)
  })
  f.sides((s) => {
    slab(f, [[za - 0.84, 0.56], [za - 0.84, 0.84], [za + 0.9, 0.88], [za + 0.9, 0.56]], s * half * 0.93, s * half, M.paint, { bevel: 0.015 })
    coin(f, s * half * 0.97, 0.66, za, 0.2, 0.12, M.iron, 18)
    bolts(f, s * half * 1.02, 0.66, za, 0.14, 8, 0.016, M.steel, s)
    wheel(f, s * (half - 0.26), zb, 0.66, 0.5, { nuts: 8 })
    fender(f, s * (half - 0.26), zb, 0.66, 0.52, 0.3, 1.9, M.paint, 0.08)
  })
  for (const z of [za - 0.78, za + 0.84]) f.box(0, 0.7, z, W * 0.96, 0.24, 0.14, M.paint, { r: 0.02 })
  f.box(0, 0.5, za + 0.72, W * 0.84, 0.05, 0.03, M.black, { r: 0 })
  f.turn(0, 0.45, -0.15, [[0.13, 0], [0.13, 0.55]], M.iron, 12)
  slab(f, [[-0.1, 0.5], [-0.1, 0.95], [1.9, 0.95], [1.9, 0.5]], -0.36, 0.36, M.iron, { bevel: 0.03 })
  // Poste de conduite : plateforme, pupitre, siège, arceau
  f.box(0, 0.98, 0.42, W * 0.78, 0.07, 1.2, M.iron, { r: 0.01 })
  slab(f, [[-0.16, 1.0], [-0.12, 1.5], [0.0, 1.6], [0.1, 1.52], [0.06, 1.0]], -0.3, 0.3, M.paint, { bevel: 0.03 })
  f.box(0, 1.585, 0.045, 0.4, 0.02, 0.1, M.black, { r: 0, pitch: -0.5 })
  helm(f, 0, 1.72, 0.2, 0.19, 0.45)
  chair(f, 0, 1.06, 0.62)
  // Capot arrière incliné
  slab(f, [[1.0, 0.95], [1.0, 1.62], [1.15, 1.68], [1.95, 1.56], [2.3, 1.32], [2.36, 0.82], [2.2, 0.72], [1.9, 0.9]], -0.56, 0.56, M.paint, { bevel: 0.06 })
  vents(f, 0.56, 1.3, 1.95, 1.1, 1.45, 7)
  f.box(0, 0.7, 2.28, W * 0.7, 0.24, 0.22, M.iron, { r: 0.03 })
  f.sides((s) => {
    rod(f, [[s * 0.66, 1.0, -0.02], [s * 0.66, H - 0.06, 0.08]], 0.034, M.black, 8)
    rod(f, [[s * 0.66, 1.0, 1.0], [s * 0.66, H - 0.06, 0.92]], 0.04, M.black, 8)
    rail(f, [[s * 0.7, 1.02, 0.1], [s * 0.72, 1.55, 0.1], [s * 0.72, 1.55, 0.85], [s * 0.7, 1.02, 0.9]], M.yellow, 0.016)
    ladder(f, s * 0.78, 0.42, 0.45, 0.85, 2, 0.36)
    work(f, s * 0.5, H - 0.08, -0.14)
    work(f, s * 0.5, 0.78, za - 0.87)
    f.box(s * 0.42, 1.18, 2.345, 0.1, 0.08, 0.02, M.tail, { r: 0.006 })
  })
  skin(f, [[H - 0.04, -0.14, 0.66, 0.02], [H - 0.02, -0.06, 0.74, 0.035], [H - 0.01, 0.5, 0.76, 0.045], [H - 0.02, 1.04, 0.74, 0.035], [H - 0.04, 1.12, 0.66, 0.02]], M.paint, { flat: true, n: 14, p: 6 })
  beacon(f, 0.4, H + 0.02, 0.85)
  stack(f, 0.38, 1.35, 1.6, 2.05, 0.035)
}

function harvester(f, o) {
  const { L, W, H, E } = o,
    half = W / 2,
    za = -E / 2,
    zb = E / 2
  f.sides((s) => {
    wheel(f, s * (half - 0.36), za, 0.88, 0.66, { dish: 0.14, nuts: 12 })
    wheel(f, s * (half - 0.32), zb, 0.56, 0.42, { dish: 0.04 })
    rod(f, [[0, 0.88, za], [s * (half - 0.6), 0.88, za]], 0.16, M.iron, 10)
    rod(f, [[0, 0.62, zb], [s * (half - 0.45), 0.56, zb]], 0.08, M.iron, 8)
  })
  // Caisse à flancs plongeants, panneaux latéraux et capot à paille
  const hull = [[za - 0.55, 1.3], [za - 0.55, 2.55], [za - 0.35, 2.78], [zb - 0.2, 2.78], [zb + 1.0, 2.55], [zb + 1.75, 1.95], [zb + 1.95, 1.35], [zb + 1.7, 0.95], [zb + 1.1, 0.95], [zb + 0.72, 1.3], [zb - 0.75, 1.3], [zb - 1.1, 1.05], [za + 1.35, 1.05], [za + 1.0, 1.75], [za - 0.2, 1.85]]
  slab(f, hull, -half * 0.84, half * 0.84, M.paint, { bevel: 0.07 })
  f.box(0, 1.25, 0.1, W * 0.5, 0.7, 4.6, M.iron, { r: 0.03 })
  f.sides((s) => {
    slab(f, [[-0.7, 1.15], [-0.75, 2.2], [0.9, 2.2], [0.95, 1.35]], s * half * 0.84, s * half * 0.875, M.paint, { bevel: 0.02 })
    slab(f, [[1.0, 1.4], [0.98, 2.25], [2.35, 2.25], [2.5, 1.5]], s * half * 0.84, s * half * 0.875, M.paint, { bevel: 0.02 })
    if (f.fine) {
      coin(f, s * half * 0.89, 1.4, -0.25, 0.26, 0.05, M.iron, 20)
      coin(f, s * half * 0.89, 1.7, 0.55, 0.14, 0.05, M.iron, 16)
      studs(f, [[[s * half * 0.84, 2.48, 0.1], [0, 0, 1.9], [0, 0.05, 0], [s * 0.012, 0, 0]]], M.white, 1)
    }
    f.box(s * half * 0.72, 1.55, zb + 1.9, 0.16, 0.22, 0.05, M.tail, { r: 0.012 })
  })
  vents(f, half * 0.878, 1.25, 2.1, 1.65, 2.1, 7)
  // Trémie à grain évasée, moteur, filtre rotatif
  const bin = (y, w, a, b) => [[-w, y, a], [w, y, a], [w, y, b], [-w, y, b]]
  f.loft([bin(2.74, half * 0.74, -1.9, 0.5), bin(3.22, half * 0.92, -2.05, 0.65)], M.paint, { crease: 20 })
  f.loft([bin(3.2, half * 0.87, -1.98, 0.58), bin(3.235, half * 0.87, -1.98, 0.58)], M.seal, { crease: 20 })
  f.box(0, 2.95, 1.35, W * 0.66, 0.42, 1.35, M.paint, { r: 0.05 })
  coin(f, half * 0.68, 2.72, 1.3, 0.36, 0.1, M.black, 22)
  stack(f, -0.5, 1.9, 3.1, 3.55, 0.06)
  // Vis de vidange repliée le long du flanc gauche
  pipe(f, [[-half * 0.72, 2.5, -1.15], [-half * 0.9, 3.05, -0.95], [-half * 0.98, 3.18, -0.5], [-half * 0.98, 3.0, 3.55]], 0.155, M.paint, 14, 4)
  rod(f, [[-half * 0.98, 3.01, 3.45], [-half * 0.98, 2.86, 3.72]], 0.19, M.black, 12)
  cab(f, { z0: za - 1.62, z1: za - 0.5, y0: 1.85, y1: H, w: 1.66, belt: 2.1, front: 0.2, back: 0.0, mirrors: 0.5, roof: M.paint })
  f.sides((s) => work(f, s * 0.28, H - 0.045, za - 1.54))
  beacon(f, -0.55, H + 0.02, za - 0.75)
  // Plateforme et échelle d'accès
  f.box(-half * 0.78, 1.82, za - 0.95, 0.62, 0.05, 1.3, M.iron, { r: 0.008 })
  ladder(f, -half * 0.99, za - 1.25, 0.55, 1.75, 5, 0.42, 0.12)
  rail(f, [[-half * 1.0, 1.84, za - 1.55], [-half * 1.0, 2.75, za - 1.55], [-half * 1.0, 2.75, za - 0.5], [-half * 1.0, 1.84, za - 0.45]], M.black, 0.018)
  // Convoyeur, barre de coupe, diviseurs, vis et rabatteur
  slab(f, [[za + 0.1, 1.55], [za + 0.2, 1.0], [za - 1.35, 0.3], [za - 1.4, 0.9]], -0.62, 0.62, M.paint, { bevel: 0.03 })
  const z = -L / 2 + 0.95,
    hw = W * 0.585
  slab(f, [[z + 0.35, 0.18], [z + 0.35, 1.12], [z + 0.26, 1.16], [z + 0.22, 0.34], [z - 0.35, 0.12], [z - 0.35, 0.08]], -hw, hw, M.paint, { bevel: 0.008 })
  f.sides((s) => slab(f, [[z + 0.36, 0.15], [z + 0.36, 1.1], [z + 0.05, 0.95], [z - 0.45, 0.42], [z - 0.85, 0.1]], s * hw, s * (hw + 0.05), M.paint, { bevel: 0.012 }))
  drum(f, 0, 0.44, z + 0.02, [[0.15, -hw], [0.15, hw]], M.steel, 12)
  if (f.fine) {
    for (const s of [-1, 1]) {
      const list = []
      for (let i = 0; i < 30; i++) {
        const a = i * 0.7 * s
        list.push([[s * (0.3 + (i / 30) * (hw - 0.34)), 0.44 + cos(a) * 0.15, z + 0.02 + sin(a) * 0.15], [0.035, 0, 0], [0, -sin(a) * 0.09, cos(a) * 0.09], [0, cos(a) * 0.12, sin(a) * 0.12]])
      }
      studs(f, list, M.steel, 1)
    }
    studs(f, Array.from({ length: 34 }, (_, i) => [[((i + 0.5) / 34 - 0.5) * hw * 2, 0.1, z - 0.34], [0.016, 0, 0], [0, 0.016, 0], [0, 0, -0.13]]), M.iron, 0.2)
  }
  const ry = 1.0,
    rz = z - 0.22,
    rr = 0.5
  rod(f, [[-hw, ry, rz], [hw, ry, rz]], 0.05, M.iron, 8)
  const tines = []
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 2 * PI + 0.3,
      y = ry + cos(a) * rr,
      q = rz + sin(a) * rr
    rod(f, [[-hw + 0.04, y, q], [hw - 0.04, y, q]], 0.019, M.yellow, 6)
    for (let j = 0; j < (f.fine ? 15 : 0); j++) tines.push([[((j + 0.5) / 15 - 0.5) * hw * 1.9, y, q], [0.006, 0, 0], [0, 0, 0.006], [0, -0.2, 0.03]])
    for (const x of f.fine ? [-hw + 0.05, 0, hw - 0.05] : [-hw + 0.05, hw - 0.05]) rod(f, [[x, ry, rz], [x, y, q]], 0.016, M.iron, 5)
  }
  studs(f, tines, M.iron, 0.6)
  f.sides((s) => {
    rod(f, [[s * (hw + 0.04), 1.1, z + 0.35], [s * (hw + 0.04), ry, rz - 0.1]], 0.04, M.paint, 8, true)
    ram(f, [s * 0.5, 0.95, za - 0.3], [s * 0.5, 0.42, za - 1.1], 0.06, 0.55)
  })
}

function forklift(f, o) {
  const { W, H, E } = o,
    half = W / 2,
    za = -E / 2,
    zb = E / 2
  f.sides((s) => {
    small(f, s * (half - 0.12), za, 0.33, 0.23)
    small(f, s * (half - 0.13), zb, 0.25, 0.18)
  })
  // Châssis à passages de roues, marchepied, contrepoids galbé
  const n = f.fine ? 7 : 3
  slab(f, [[za - 0.1, 0.72], [za + 0.42, 0.72], [za + 0.5, 0.4], [za + 0.98, 0.4], [za + 1.04, 0.86], [zb + 0.24, 0.9], ...sill(za - 0.1, zb + 0.24, 0.2, [[zb, 0.26, 0.29], [za, 0.34, 0.37]], n)], -half * 0.95, half * 0.95, M.paint, { bevel: 0.025 })
  skin(f, [[0.22, zb + 0.2, half * 0.6, 0.02, 0.08], [0.34, zb + 0.2, half * 0.7, 0.02, 0.17], [0.5, zb + 0.16, half * 0.8, 0.04, 0.24], [0.62, zb + 0.06, half * 0.99, 0.1, 0.34], [0.98, zb + 0.05, half * 0.95, 0.14, 0.28], [1.1, zb + 0.02, half * 0.82, 0.1, 0.2]], M.iron, { n: 20, p: 3.4 })
  f.box(0, 0.92, za + 1.06 + 0.1, W * 0.74, 0.18, 0.62, M.paint, { r: 0.04 })
  f.box(0, 0.4, za + 0.72, W * 0.9, 0.03, 0.5, M.black, { r: 0.005 })
  // Tableau, volant, leviers, siège, bouteille de gaz
  slab(f, [[za + 0.12, 0.7], [za + 0.14, 1.06], [za + 0.3, 1.16], [za + 0.4, 1.08], [za + 0.36, 0.7]], -half * 0.72, half * 0.72, M.paint, { bevel: 0.03 })
  helm(f, 0, 1.3, za + 0.52, 0.17, 0.5)
  if (f.fine) for (let i = 0; i < 3; i++) {
    rod(f, [[0.26 + i * 0.07, 1.08, za + 0.34], [0.26 + i * 0.07, 1.24, za + 0.4]], 0.008, M.iron, 5)
    f.ball(0.26 + i * 0.07, 1.25, za + 0.4, 0.02, 0.02, 0.02, M.black, 8)
  }
  chair(f, 0, 0.98, za + 1.08, 0.95)
  drum(f, 0, 1.28, zb + 0.14, f.fine ? [[0.05, -0.36], [0.13, -0.3], [0.155, -0.22], [0.155, 0.22], [0.13, 0.3], [0.05, 0.36]] : [[0.15, -0.3], [0.15, 0.3]], M.white, 16)
  for (const x of f.fine ? [-0.17, 0.17] : []) f.at(x, 1.28, zb + 0.14, () => f.spin([[0.16, -0.02], [0.163, 0.0], [0.16, 0.02]], M.black, 16))
  // Protège-conducteur à barreaux
  f.sides((s) => {
    const x = s * half * 0.82
    pipe(f, [[x, 0.95, za + 0.14], [x, 1.5, za + 0.2], [x * 0.98, H - 0.06, za + 0.52], [x * 0.98, H - 0.04, zb - 0.16], [x, 1.7, zb + 0.08], [x, 1.0, zb + 0.16]], 0.034, M.black, 8, 4)
    work(f, s * half * 0.72, H - 0.18, za + 0.42)
    f.box(s * half * 0.7, H - 0.2, zb - 0.02, 0.1, 0.16, 0.05, M.tail, { r: 0.01 })
  })
  for (let i = 0; i < (f.fine ? 8 : 3); i++) {
    const t = i / (f.fine ? 7 : 2)
    f.box(0, H - 0.04, za + 0.54 + t * (zb - 0.2 - za - 0.54), half * 1.6, 0.03, 0.045, M.black, { r: 0 })
  }
  beacon(f, 0.3, H - 0.02, zb - 0.25)
  // Mât duplex : profilés en U, vérins, chaînes, tablier, dosseret
  const mz = za - 0.42
  f.sides((s) => {
    slab(f, [[mz - 0.07, 0.1], [mz - 0.07, H + 0.02], [mz + 0.09, H + 0.02], [mz + 0.09, 0.1]], s * 0.34, s * 0.4, M.iron, { bevel: 0.006 })
    slab(f, [[mz - 0.09, 0.14], [mz - 0.09, H - 0.02], [mz + 0.02, H - 0.02], [mz + 0.02, 0.14]], s * 0.27, s * 0.32, cast, { bevel: 0.006 })
    ram(f, [s * 0.225, 0.15, mz + 0.06], [s * 0.225, H - 0.08, mz + 0.06], 0.033, 0.62)
    if (f.fine) studs(f, [[[s * 0.1, 1.1, mz - 0.02], [0.018, 0, 0], [0, 0.88, 0], [0, 0, -0.012]]], M.iron, 1)
    ram(f, [s * 0.36, 0.62, za - 0.02], [s * 0.36, 0.95, mz + 0.1], 0.035, 0.6)
    // Fourche forgée en L, effilée
    slab(f, [[mz - 0.17, 0.75], [mz - 0.12, 0.75], [mz - 0.12, 0.05], [mz - 1.3, 0.035], [mz - 1.3, 0.05], [mz - 0.24, 0.1], [mz - 0.17, 0.16]], s * 0.22, s * 0.34, M.steel, { bevel: 0.005 })
    f.box(s * 0.5, 0.52, mz - 0.13, 0.03, 0.5, 0.03, M.iron, { r: 0 })
  })
  for (const y of [0.2, 1.1, H - 0.02]) f.box(0, y, mz + 0.04, 0.7, 0.09, 0.05, M.iron, { r: 0.006 })
  for (const y of [0.34, 0.7]) f.box(0, y, mz - 0.11, 1.0, 0.09, 0.04, M.iron, { r: 0.006 })
  for (let i = 0; i < (f.fine ? 7 : 3); i++) f.box((i / (f.fine ? 6 : 2) - 0.5) * 0.96, 0.98, mz - 0.11, 0.022, 0.5, 0.022, M.iron, { r: 0 })
  f.box(0, 1.23, mz - 0.11, 1.0, 0.03, 0.03, M.iron, { r: 0 })
}

// Tracteurs de piste et de terminal : caisse basse à passages de roues.
function tug(f, o) {
  const { L, W, H, E } = o,
    half = W / 2,
    za = -E / 2,
    zb = E / 2,
    R = o.cab ? 0.42 : 0.36
  f.sides((s) => {
    for (const z of [za, zb]) small(f, s * (half - 0.13), z, R, 0.24, M.white)
  })
  const n = f.fine ? 8 : 3,
    top = o.cab ? 1.02 : 0.92
  const body = sill(-L / 2 + 0.06, L / 2 - 0.05, 0.3, [[zb, R, R + 0.07], [za, R, R + 0.07]], n)
  const deck = o.cab
    ? [[-L / 2 + 0.03, 0.72], [-L / 2 + 0.1, 0.96], [-L / 2 + 0.3, top], [-0.85, top + 0.03], [-0.8, 0.9], [0.5, 0.9], [0.55, top - 0.06], [L / 2 - 0.1, top - 0.1], [L / 2 - 0.05, 0.85]]
    : [[-L / 2 + 0.03, 0.62], [-L / 2 + 0.1, 0.8], [-L / 2 + 0.3, 0.87], [-0.42, top], [-0.34, 0.6], [0.2, 0.6], [0.24, top - 0.02], [L / 2 - 0.16, top - 0.06], [L / 2 - 0.05, 0.78]]
  slab(f, [...deck, ...body], -half * 0.97, half * 0.97, M.paint, { bevel: 0.045 })
  f.box(0, 0.46, 0, W * 0.7, 0.3, L * 0.9, M.iron, { r: 0.03 })
  // Pare-chocs caoutchouc, calandre, attelage
  f.box(0, 0.44, -L / 2 + 0.03, W * 0.985, 0.2, 0.16, M.black, { r: 0.045 })
  f.box(0, 0.42, L / 2 - 0.02, W * 0.92, 0.2, 0.12, M.black, { r: 0.03 })
  f.box(0, 0.46, L / 2 + 0.06, 0.24, 0.06, 0.16, M.iron, { r: 0.01 })
  f.turn(0, 0.36, L / 2 + 0.07, [[0.026, 0], [0.026, 0.26], [0.04, 0.27], [0.04, 0.3]], M.steel, 10)
  if (f.fine) studs(f, Array.from({ length: 5 }, (_, i) => [[0, 0.64 + i * 0.035, -L / 2 + 0.034 + max(0, i - 1) * 0.012], [half * 0.42, 0, 0], [0, 0.01, 0], [0, 0, -0.006]]), M.seal, 1)
  f.sides((s) => {
    skin(f, [[0.7, -L / 2 + 0.07, 0.1, 0.06], [0.7, -L / 2 + 0.03, 0.095, 0.055], [0.7, -L / 2 + 0.01, 0.05, 0.025]], M.lamp, { x: s * half * 0.72, flat: true, n: 14, p: 3 })
    f.box(s * half * 0.8, 0.7, L / 2 - 0.045, 0.13, 0.09, 0.03, M.tail, { r: 0.01 })
    f.box(s * half * 0.56, 0.7, L / 2 - 0.045, 0.08, 0.09, 0.03, M.amber, { r: 0.01 })
    if (f.fine) studs(f, [[[s * half * 0.97, 0.76, (za + zb) / 2 - (o.cab ? 0.1 : 0.35)], [0, 0, 0.02], [0, 0.12, 0], [s * 0.003, 0, 0]]], M.seal, 1)
  })
  vents(f, half * 0.97, o.cab ? 0.72 : 0.48, L / 2 - 0.35, top - 0.16, top - 0.06, 3)
  if (o.cab) {
    cab(f, { x: 0, z0: -0.82, z1: 0.46, y0: 0.86, y1: H, w: W * 0.8, belt: 1.3, front: 0.24, back: 0.04, mirrors: 0.24, door: 0 })
    beacon(f, 0.4, H + 0.01, 0.1)
    f.sides((s) => ladder(f, s * (half - 0.06), -0.2, 0.36, 0.62, 2, 0.4, 0.07))
  } else {
    f.sides((s) => chair(f, s * 0.36, 0.72, -0.02 + 0.12, 0.92))
    helm(f, -0.36, 1.14, -0.3, 0.18, 0.55)
    f.box(-0.36, 0.97, -0.5, 0.4, 0.1, 0.12, M.black, { r: 0.02, pitch: 0.3 })
    rod(f, [[0.5, 0.85, 0.5], [0.5, H - 0.12, 0.5]], 0.018, M.iron, 7)
    beacon(f, 0.5, H - 0.13, 0.5)
    f.sides((s) => rail(f, [[s * half * 0.86, 0.86, 0.5], [s * half * 0.86, 1.12, 0.5], [s * half * 0.86, 1.12, L / 2 - 0.4], [s * half * 0.86, 0.84, L / 2 - 0.3]], M.black, 0.016))
  }
}

function sweeper(f, o) {
  const { L, W, H, E } = o,
    half = W / 2,
    za = -E / 2,
    zb = E / 2,
    R = 0.36
  f.sides((s) => {
    for (const z of [za, zb]) small(f, s * (half - 0.13), z + 0.18, R, 0.23, M.white)
    // Balais latéraux inclinés à brins, sur bras articulés
    const x = s * half * 0.62,
      z = -L / 2 + 0.24
    f.at(x, 0.0, z, () => {
      f.turn(0, 0.13, 0, [[0.2, 0], [0.22, 0.05], [0.1, 0.08], [0.07, 0.2]], M.orange, 18)
      f.turn(0, 0.0, 0, f.fine ? [[0.39, 0], [0.3, 0.09], [0.2, 0.14], [0.02, 0.14]] : [[0.38, 0], [0.2, 0.14]], M.black, 24)
      if (f.fine) studs(f, Array.from({ length: 32 }, (_, i) => {
        const a = (i / 32) * 2 * PI,
          t = [cos(a), 0, sin(a)]
        return [[t[0] * 0.21, 0.15, t[2] * 0.21], [-t[2] * 0.014, 0, t[0] * 0.014], [0, 0.01, 0], [t[0] * 0.2, -0.145, t[2] * 0.2]]
      }), M.iron, 0.8)
    })
    pipe(f, [[x, 0.34, z], [x * 0.8, 0.46, z + 0.2], [s * half * 0.4, 0.42, z + 0.62]], 0.035, M.iron, 8, 3)
  })
  f.box(0, 0.42, 0.1, W * 0.5, 0.2, L * 0.72, M.iron, { r: 0.02 })
  // Buse d'aspiration et conduit
  f.box(0, 0.14, -0.2, W * 0.66, 0.18, 0.34, M.black, { r: 0.03 })
  pipe(f, [[0, 0.2, -0.16], [0, 0.55, 0.02], [0, 0.9, 0.12]], 0.14, M.black, 12, 3)
  const n = f.fine ? 7 : 3
  // Trémie à pans coupés, passages de roues, trappes
  slab(f, [[-0.14, 0.62], [-0.14, 1.72], [0.02, 1.9], [1.35, 1.9], [1.72, 1.66], [1.84, 1.05], ...sill(-0.14, 1.8, 0.5, [[zb + 0.18, R, R + 0.09]], n)], -half * 0.95, half * 0.95, M.paint, { bevel: 0.06 })
  vents(f, half * 0.95, 0.95, 1.55, 1.25, 1.65, 7)
  if (f.fine) f.sides((s) => studs(f, [0.42, 0.8].map((z) => [[s * half * 0.95, 1.2, z], [0, 0.55, 0], [0, 0, 0.005], [s * 0.002, 0, 0]]), M.seal, 1))
  f.sides((s) => {
    f.box(s * half * 0.74, 0.92, 1.85, 0.16, 0.2, 0.03, M.tail, { r: 0.01 })
    f.box(s * half * 0.74, 0.76, 1.85, 0.16, 0.08, 0.03, M.amber, { r: 0.01 })
  })
  cab(f, { z0: -L / 2 + 0.42, z1: -0.2, y0: 0.5, y1: H, w: W * 0.92, belt: 0.9, front: 0.2, back: 0.0, mirrors: 0.16, door: 0 })
  f.sides((s) => skin(f, [[0.7, -L / 2 + 0.44, 0.09, 0.055], [0.7, -L / 2 + 0.41, 0.085, 0.05], [0.7, -L / 2 + 0.395, 0.04, 0.02]], M.lamp, { x: s * half * 0.64, flat: true, n: 14, p: 3 }))
  beacon(f, 0, 1.89, 1.1)
  tag(f, 0, 0.62, 1.86, o)
}

const KINDS = { forklift, excavator, loader, backhoe: tractor, tractor, dozer, roller, harvester, tug, sweeper }
export const plant = (f, o) => KINDS[o.kind](f, o)
