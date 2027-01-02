import { ShapeUtils, Vector2 } from 'three'
import { M, matter, steps } from './forge.mjs'

// Outillage commun aux deux-roues et aux engins : peaux galbées, plaques
// découpées, vérins, rayons et crampons. Repère de profil : y vers le haut,
// z vers l'arrière ; x est la largeur.

const { PI, sin, cos, abs, hypot, sign, min, max, round } = Math
export const disc = matter(0x9a9da0, 0.3, 0.8)
export const gold = matter(0xa8813c, 0.34, 0.6)
export const burnt = matter(0x6e645b, 0.36, 0.7)
export const cast = matter(0x54585b, 0.5, 0.45)
export const alu = matter(0x8f9497, 0.46, 0.45)

// Vitrage d'habitacle : dossier avant, ceinture, pavillon, demi-largeur, fond,
// pas des rangées. Lu par la matière de la forge.
export const pane = (seat, belt, roof, half, rear, pitch, { wall, right } = {}) => [seat, belt, roof, 0.03, wall ? -half : half, rear, right ? -pitch : pitch]

// Courbe passant par tous les points, quelle que soit la longueur des nombres.
export function curve(points, m = 4) {
  const out = [],
    n = points.length
  for (let i = 0; i < n - 1; i++) {
    const [p, a, b, q] = [points[max(0, i - 1)], points[i], points[i + 1], points[min(n - 1, i + 2)]]
    for (let j = 0; j < m; j++) {
      const t = j / m
      out.push(a.map((v, k) => v + 0.5 * t * (b[k] - p[k] + t * (2 * p[k] - 5 * v + 4 * b[k] - q[k] + t * (3 * (v - b[k]) + q[k] - p[k])))))
    }
  }
  out.push(points[n - 1])
  return out
}
// Tige ou tube dont les bouts disparaissent dans d'autres pièces : ni fond, ni
// soudure, normales radiales. `cap` ferme les deux extrémités.
export function rod(f, path, r, mat, seg = 8, cap = false) {
  if (!f.fine && max(...[r].flat()) < 0.0105) return
  const n = f.fine ? seg : 4,
    P = [],
    N = [],
    I = []
  let side
  const unit = (v) => {
    const l = hypot(...v) || 1
    return v.map((c) => c / l)
  }
  path.forEach((p, i) => {
    const a = path[max(0, i - 1)],
      b = path[min(path.length - 1, i + 1)]
    const t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
    side ??= abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
    const d = side[0] * t[0] + side[1] * t[1] + side[2] * t[2]
    side = unit(side.map((v, k) => v - t[k] * d))
    const up = [t[1] * side[2] - t[2] * side[1], t[2] * side[0] - t[0] * side[2], t[0] * side[1] - t[1] * side[0]]
    const w = Array.isArray(r) ? r[i] : r
    for (let k = 0; k < n; k++) {
      const q = (k / n) * 2 * PI,
        e = side.map((v, j) => v * cos(q) + up[j] * sin(q))
      P.push(p[0] + e[0] * w, p[1] + e[1] * w, p[2] + e[2] * w)
      N.push(...e)
      if (!i) continue
      const o = i * n + k,
        s = i * n + ((k + 1) % n)
      I.push(o - n, s - n, s, o - n, s, o)
    }
    if (cap && (!i || i === path.length - 1)) {
      const o = 1e6 + (i ? n : 0)
      for (let k = 2; k < n; k++) I.push(o, o + k - 1, o + k)
    }
  })
  if (cap) {
    const o = P.length / 3,
      last = (path.length - 1) * n
    const ends = [[0, path[0], path[1]], [last, path.at(-1), path.at(-2)]]
    for (const [at, a, b] of ends) {
      const t = unit([a[0] - b[0], a[1] - b[1], a[2] - b[2]])
      for (let k = 0; k < n; k++) {
        P.push(...P.slice((at + k) * 3, (at + k) * 3 + 3))
        N.push(...t)
      }
    }
    for (let i = 0; i < I.length; i++) if (I[i] >= 1e6) I[i] += o - 1e6
  }
  f.sheet(P, N, I, mat)
}
export const pipe = (f, points, r, mat, seg = 8, m = 4) => {
  const wide = Array.isArray(r)
  const path = points.map((p, i) => [...p, wide ? r[i] : r])
  let q = path
  if (f.fine) {
    // Les points d'une portion droite n'apportent rien : on garde les coudes.
    const all = curve(path, m)
    const turn = (a, b, c) => {
      const u = b.map((v, i) => v - a[i]),
        w = c.map((v, i) => v - b[i])
      return Math.acos(min(1, (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (hypot(u[0], u[1], u[2]) * hypot(w[0], w[1], w[2]) || 1)))
    }
    q = [all[0]]
    for (let i = 1; i < all.length - 1; i++) if (turn(q.at(-1), all[i], all[i + 1]) > (path[0][3] > 0.012 ? 0.1 : 0.18) || (wide && i % m === 0)) q.push(all[i])
    q.push(all.at(-1))
  }
  rod(f, q, q.map((p) => p[3]), mat, seg)
}

// Retire les stations interpolées que leurs voisines décrivent déjà à 2 mm près.
function lean(path, m) {
  const out = [path[0]]
  for (let i = 1; i < path.length - 1; i++) {
    const a = out.at(-1),
      b = path[i + 1],
      c = path[i]
    const t = hypot(c[0] - a[0], c[1] - a[1]) / (hypot(c[0] - a[0], c[1] - a[1]) + hypot(b[0] - c[0], b[1] - c[1]) || 1)
    if (i % m === 0 || c.some((v, k) => k < 5 && abs(v - a[k] - (b[k] - a[k]) * t) > 0.003)) out.push(c)
  }
  out.push(path.at(-1))
  return out
}
// Peau continue. Stations [y, z, demi-largeur, dessus, dessous, exposant] : la
// section, une superellipse, reste perpendiculaire au chemin. `arch` courbe la
// section vers l'intérieur, `blade` en fait une tôle mince.
export function skin(f, stations, mat, { n = 12, m = 2, flat = false, arch = 0, blade = false, x = 0, crease = 62, p: power = 2.4 } = {}) {
  const full = stations.map(([y, z, w, h, low = h, p = power]) => [y, z, w, h, low, p])
  // De loin, les pièces de moins de neuf centimètres disparaissent.
  if (!f.fine && !full.some((s) => max(s[2], s[3]) > 0.045)) return
  const path = f.fine ? lean(curve(full, m), m) : full.length > 4 ? full.filter((_, i) => i % 2 === 0 || i === full.length - 1) : full
  // Une petite pièce se contente de moins de facettes.
  const k = f.fine ? (full.some((s) => max(s[2], s[3]) > 0.125) ? n : min(n, 10)) : blade ? 4 : 6
  const row = steps(-1, 1, (k >> 1) - 1)
  return f.loft(
    path.map(([y, z, w, h, low, p], i) => {
      const a = path[max(0, i - 1)],
        b = path[min(path.length - 1, i + 1)]
      const d = hypot(b[0] - a[0], b[1] - a[1]) || 1
      const [uy, uz] = flat ? [1, 0] : [(b[1] - a[1]) / d, (a[0] - b[0]) / d]
      const at = (q, v) => [x + w * q, y + uy * (v - arch * q * q), z + uz * (v - arch * q * q)]
      w = max(w, 1e-3)
      if (blade) return [...row.map((q) => at(q, h)), ...row.map((q) => at(-q, -low))]
      return Array.from({ length: k }, (_, j) => {
        const t = (j / k) * 2 * PI + (k === 6 ? PI / 6 : 0),
          c = cos(t),
          s = sin(t),
          e = 2 / max(1, p)
        return at(sign(c) * abs(c) ** e, (s > 0 ? max(h, 1e-3) : max(low, 1e-3)) * sign(s) * abs(s) ** e)
      })
    }),
    mat,
    { crease },
  )
}

// Plaque découpée : contour [z, y] extrudé de x0 à x1, arêtes chanfreinées.
export function slab(f, poly, x0, x1, mat, { bevel = 0.012, crease = 32 } = {}) {
  let area = 0
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]
    area += a[0] * b[1] - b[0] * a[1]
  })
  const ring = area < 0 ? poly.slice().reverse() : poly
  const n = ring.length
  const b = f.fine ? min(bevel, abs(x1 - x0) * 0.4) : 0
  const inner = ring.map((p, i) => {
    const a = ring[(i + n - 1) % n],
      c = ring[(i + 1) % n]
    const [l, r] = [hypot(p[0] - a[0], p[1] - a[1]) || 1, hypot(c[0] - p[0], c[1] - p[1]) || 1]
    const u = [-(p[1] - a[1]) / l, (p[0] - a[0]) / l],
      v = [-(c[1] - p[1]) / r, (c[0] - p[0]) / r]
    const k = b / max(0.5, 1 + u[0] * v[0] + u[1] * v[1])
    return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]
  })
  const rings = b
    ? [[x0, inner], [x0 + b, ring], [x1 - b, ring], [x1, inner]]
    : [[x0, ring], [x1, ring]]
  const P = rings.flatMap(([x, q]) => q.flatMap(([z, y]) => [x, y, z])),
    I = []
  for (let i = 1; i < rings.length; i++)
    for (let k = 0; k < n; k++) {
      const [p, q] = [(i - 1) * n + k, (i - 1) * n + ((k + 1) % n)]
      I.push(p, q, q + n, p, q + n, p + n)
    }
  const last = (rings.length - 1) * n
  for (const [i, j, k] of ShapeUtils.triangulateShape((b ? inner : ring).map((p) => new Vector2(...p)), [])) I.push(i, k, j, last + i, last + j, last + k)
  return f.solid(P, I, mat, crease)
}

// Petits pavés droits à cinq faces, tous dans un même envoi : crampons, patins,
// ailettes, boulons. Chaque pavé : centre du pied, demi-axes u et v, hauteur n.
export function studs(f, list, mat, taper = 0.85) {
  const P = [],
    N = [],
    I = []
  const face = (a, b, c, d) => {
    const u = a.map((v, i) => b[i] - v),
      v = a.map((w, i) => d[i] - w)
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      l = hypot(...n) || 1
    const k = P.length / 3
    P.push(...a, ...b, ...c, ...d)
    for (let i = 0; i < 4; i++) N.push(n[0] / l, n[1] / l, n[2] / l)
    I.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  for (const [c, u, v, n] of list) {
    const det = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]
    const at = (a, b, h) => c.map((q, i) => q + (a * u[i] + b * v[i]) * (h ? taper : 1) + h * n[i])
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    if (det < 0) ring.reverse()
    const low = ring.map((q) => at(...q, 0)),
      top = ring.map((q) => at(...q, 1))
    face(...top)
    for (let i = 0; i < 4; i++) face(low[i], low[(i + 1) % 4], top[(i + 1) % 4], top[i])
  }
  f.emit(P, N, I, mat)
}
// Fils droits : un prisme à trois pans chacun, normales arrondies.
export function wires(f, list, r, mat) {
  const P = [],
    N = [],
    I = []
  for (const [a, b] of list) {
    const d = a.map((v, i) => b[i] - v),
      l = hypot(...d)
    const t = d.map((v) => v / l)
    const s = abs(t[0]) < 0.8 ? [0, t[2], -t[1]] : [-t[2], 0, t[0]]
    const k = hypot(...s),
      u = s.map((v) => v / k),
      w = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]]
    const at = P.length / 3
    for (let i = 0; i < 3; i++) {
      const q = (i / 3) * 2 * PI,
        n = u.map((v, j) => v * cos(q) + w[j] * sin(q))
      for (const e of [a, b]) {
        P.push(...e.map((v, j) => v + n[j] * r))
        N.push(...n)
      }
      const j = (i + 1) % 3
      I.push(at + i * 2, at + j * 2, at + j * 2 + 1, at + i * 2, at + j * 2 + 1, at + i * 2 + 1)
    }
  }
  f.sheet(P, N, I, mat)
}
// Couronne de têtes de vis autour d'un axe X.
export const bolts = (f, x, y, z, r, k, size, mat = M.steel, out = sign(x) || 1) =>
  f.fine &&
  studs(
    f,
    Array.from({ length: k }, (_, i) => {
      const a = (i / k) * 2 * PI
      return [[x, y + r * sin(a), z + r * cos(a)], [0, size * cos(a), -size * sin(a)], [0, size * sin(a), size * cos(a)], [out * size, 0, 0]]
    }),
    mat,
  )
// Pièce tournée autour de l'axe avant-arrière ; x du profil vers l'avant.
export const axial = (f, x, y, z, profile, mat, seg = 16, pitch = 0) => f.at(x, y, z, () => f.spin(profile, mat, seg), { yaw: PI / 2, roll: pitch })
// Pièce tournée autour de l'axe X.
export const drum = (f, x, y, z, profile, mat, seg = 16) => f.at(x, y, z, () => f.spin(profile, mat, seg))
export const coin = (f, x, y, z, r, w, mat, seg = 14) => drum(f, x, y, z, f.fine ? [[r * 0.9, -w / 2], [r, -w * 0.35], [r, w * 0.35], [r * 0.9, w / 2]] : [[r, -w / 2], [r, w / 2]], mat, seg)

// Vérin : fût peint, tige chromée, deux chapes à axe.
export function ram(f, a, b, r, k = 0.55, mat = M.iron) {
  const at = (t) => a.map((v, i) => v + (b[i] - v) * t)
  f.tube([a, at(k)], r, mat, 10)
  f.tube([at(k), b], r * 0.55, M.chrome, 8)
  if (!f.fine) return
  f.tube([at(k - 0.03), at(k + 0.01)], r * 1.15, mat, 10)
  for (const e of [a, b]) coin(f, ...e, r * 1.1, r * 1.9, M.iron, 10)
}
// Amortisseur : corps et ressort hélicoïdal.
export function shock(f, a, b, r, mat = M.iron) {
  f.tube([a, b], r * 0.5, M.steel, 6)
  const k = f.fine ? 11 : 1
  const path = steps(0.14, 0.82, k).map((t) => a.map((v, i) => v + (b[i] - v) * t))
  f.tube(path, path.map((_, i) => (i % 2 || !f.fine ? r : r * 0.74)), mat, 7)
}
// Bloc à ailettes : sections alternées, axe vertical local.
export function finned(f, w, d, h, k, mat = M.alloy, deep = 0.016) {
  const ring = (y, e) => {
    const [a, b] = [w / 2 - e, d / 2 - e],
      c = min(a, b) * 0.3
    return [[a, b - c], [a - c, b], [c - a, b], [-a, b - c], [-a, c - b], [c - a, -b], [a - c, -b], [a, c - b]].map(([x, z]) => [x, y, z])
  }
  if (!f.fine) return f.box(0, h / 2, 0, w, h, d, mat)
  const rings = []
  for (let i = 0; i < k; i++) {
    const y = (h * i) / k,
      t = h / k
    rings.push(ring(y, deep), ring(y + t * 0.55, deep), ring(y + t * 0.55, 0), ring(y + t * 0.95, 0))
  }
  return f.loft(rings, mat, { crease: 20 })
}

// Immatriculations fictives, propres à chaque modèle, au format de sa région.
const PLATE = 'ABCDEFGHJKLMNPRSTVWXYZ'
export function serial(o) {
  let n = 7
  for (const c of o.id ?? '') n = (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0
  const L = (k) => PLATE[(n >>> k) % PLATE.length],
    d = String(100 + (n % 900))
  return o.narrow ? `${d.slice(1)}-${10 + ((n >>> 9) % 90)}` : o.where?.[0] === 'na' ? L(3) + L(8) + L(13) + ' ' + d + ((n >>> 7) % 10) : L(3) + L(8) + '-' + d + '-' + L(13) + L(18)
}
// Plaque de deux-roues et d'engin, sur deux lignes, tournée vers l'arrière.
export function tag(f, x, y, z, o, pitch = 0) {
  f.at(x, y, z, () => {
    f.box(0, 0, -0.006, 0.222, 0.152, 0.008, M.black, { r: 0 })
    f.box(0, 0, 0, 0.21, 0.14, 0.008, M.plate, { r: 0 })
    const [a, ...b] = serial(o).split(/[- ]/)
    f.text(a, 0, 0.033, 0.0062, 0.05, M.black, { slim: 0.8 })
    f.text(b.join('-'), 0, -0.033, 0.0062, 0.05, M.black, { slim: 0.8 })
  }, { pitch })
}

// Pneu lisse ou sculpté, axe X, flancs bombés. `base` : rayon de jante.
export function tyre(f, r, w, base, { seg = 26, flat = 0, groove = 0, mat = M.rubber } = {}) {
  const rm = (base + 0.342 * r) / 1.342
  const at = (t) => {
    const a = t * 1.92
    return [rm + (r - rm) * abs(cos(a)) ** (flat && abs(a) < PI / 2 ? 1 - flat : 1) * sign(cos(a)), (w / 2) * sign(a) * abs(sin(a)) ** (1 - flat * 0.55)]
  }
  const list = f.fine ? (groove ? [-1, -0.7, -0.45, -0.22, -0.08, 0.08, 0.22, 0.45, 0.7, 1] : [-1, -0.66, -0.38, -0.13, 0.13, 0.38, 0.66, 1]) : [-1, -0.5, 0.5, 1]
  const profile = list.map(at)
  if (groove && f.fine) profile.splice(5, 0, [r - groove, -w * 0.035], [r - groove, w * 0.035])
  // Forme simple : le cercle inscrit garderait un pneu trop petit.
  if (!f.fine) for (const p of profile) p[0] = p[0] > rm ? r : p[0]
  f.spin([...profile, profile[0]], mat, seg, 50)
  return at
}
// Sculptures obliques plaquées sur la bande de roulement, sans épaisseur.
export function sipes(f, at, k, mat = M.seal) {
  if (!f.fine) return
  const P = [],
    N = [],
    I = []
  for (let i = 0; i < k * 2; i++) {
    const s = i % 2 ? 1 : -1,
      a = (i / k / 2) * 2 * PI,
      o = P.length / 3
    for (const [t, d] of [[0.14, 0], [0.3, 0.05], [0.5, 0.13]])
      for (const e of [-1, 1]) {
        const [r, x] = at(t * s),
          b = a + d + e * 0.011 * (1.2 - t),
          lean = t * 1.5 * s
        P.push(x + sin(lean) * 0.0012, (r + 0.0012) * cos(b), (r + 0.0012) * sin(b))
        N.push(sin(lean), cos(lean) * cos(b), cos(lean) * sin(b))
      }
    I.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 5, o + 2, o + 5, o + 4)
  }
  f.sheet(P, N, I, mat)
}
