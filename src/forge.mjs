import * as T from 'three'
import { creaseNormals } from './smoothing.mjs'

// Forge : chaque véhicule et chaque meuble est un assemblage de modules. Une
// coque est une suite de sections. Vitres, joints, phares et bandes sont
// découpés dans les triangles de cette coque : ils en épousent le galbe.
//
// Une matière tient en sept nombres : couleur linéaire, rugosité, métal, part
// de peinture (teintée par exemplaire) et lueur.
const tone = new T.Color()
export function matter(hex, rough = 0.7, metal = 0, paint = 0, glow = 0) {
  tone.setHex(hex)
  return [tone.r, tone.g, tone.b, rough, metal, paint, glow]
}
export const M = {
  paint: matter(0xffffff, 0.28, 0.12, 1),
  glass: matter(0x10171b, 0.06, 0.3),
  // Vitre mince isolée, vraiment ajourée : métal négatif, lu par la matière.
  film: matter(0x56646a, 0.06, -1),
  chrome: matter(0xc9cdd0, 0.18, 0.9),
  steel: matter(0x8a8f92, 0.42, 0.7),
  alloy: matter(0xb4b8ba, 0.5, 0.15),
  rim: matter(0x777b7d, 0.74, 0.08),
  iron: matter(0x3b3f42, 0.55, 0.55),
  black: matter(0x17181a, 0.62),
  seal: matter(0x0a0b0c, 0.8),
  rubber: matter(0x151515, 0.93),
  lamp: matter(0xd3dadd, 0.08, 0.55),
  // Optique : boîtier sombre, réflecteurs et lentilles posés dedans.
  housing: matter(0x3a4146, 0.1, 0.55),
  ruby: matter(0x4a0908, 0.12, 0.1),
  tail: matter(0x9b1410, 0.16, 0.1),
  amber: matter(0xd9791a, 0.18, 0.1),
  white: matter(0xe8e6df, 0.4, 0.05),
  cream: matter(0xd9ceb4, 0.55),
  plate: matter(0xe4e2d4, 0.45),
  leather: matter(0x2b2522, 0.72),
  canvas: matter(0x6d6a55, 0.94),
  wood: matter(0x8a6442, 0.82),
  plank: matter(0xa98258, 0.86),
  rust: matter(0x6f3f27, 0.9, 0.2),
  red: matter(0xa82a20, 0.4, 0.05),
  yellow: matter(0xe0a51c, 0.42, 0.05),
  orange: matter(0xd2601a, 0.45, 0.05),
  green: matter(0x3c5a44, 0.55, 0.05),
  blue: matter(0x2b5688, 0.4, 0.05),
  olive: matter(0x545a3d, 0.85),
  concrete: matter(0xa9a59b, 0.93),
  stone: matter(0xb9ad99, 0.9),
  paper: matter(0xd8d0bb, 0.95),
  leaf: matter(0x4c6a35, 0.9),
  soil: matter(0x3a2d22, 0.97),
  cloth: matter(0xb04a35, 0.95),
  screen: matter(0x8fd8d0, 0.3, 0, 0, 0.8),
  sign: matter(0xf0d98c, 0.45, 0, 0, 0.18),
  bulb: matter(0xffd9a0, 0.3, 0, 0, 1),
}

// Caractères tracés au trait sur une grille de 4 sur 6 : plaques, enseignes.
// Un angle aigu (N, V, W, 4) se coupe en deux traits : son onglet sortirait de la lettre.
const unfold = (line) => {
  const out = [[line[0]]]
  line.slice(1).forEach((p, i) => {
    out.at(-1).push(p)
    const [a, q] = [line[i], line[i + 2]]
    if (q && (p[0] - a[0]) * (q[0] - p[0]) + (p[1] - a[1]) * (q[1] - p[1]) < -1e-6) out.push([p])
  })
  return out
}
const ROUND = '103041453616050110'
const GLYPHS = Object.fromEntries(
  `A:0004264440,0242 B:00063645443303,3342413000 C:4130100105163645 D:00062644422000 E:40000646,0333 F:000646,0333 G:45361605011030414323 H:0006,4046,0343 I:2026 J:0110304146 K:0006,4602,1340 L:060040 M:0006234640 N:00064046 O:${ROUND} P:00063645443303 Q:${ROUND},2240 R:00063645443303,2340 S:011030414233130405163645 T:2026,0646 U:060110304146 V:062046 W:0610233046 X:0046,0640 Y:0623,4623,2320 Z:06460040 0:${ROUND} 1:052620 2:05163645440040 3:0516364544334241301001,1333 4:30360242 5:460603334241301001 6:4536160501103041423303 7:064610 8:10304142331304051636454433,13020110 9:0110304145361605041343 -:1333`
    .split(' ')
    .map((v) => [v[0], v.slice(2).split(',').map((line) => line.match(/../g).map(([x, y]) => [+x, +y]))]),
)

const ease = (t) => t * t * (3 - 2 * t)
export function along(points, x) {
  const n = points.length
  if (x <= points[0][0]) return points[0][1]
  for (let i = 1; i < n; i++)
    if (x <= points[i][0]) {
      const [a, p] = points[i - 1],
        [b, q] = points[i]
      const t = (x - a) / (b - a || 1)
      return p + (q - p) * (points[i][2] === 'line' ? t : ease(t))
    }
  return points[n - 1][1]
}
export const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)

const V = new T.Vector3()
// Retire d'une liste de triangles la part couverte par un polygone convexe.
function pierce(p, n, index, { a, s, poly, depth }) {
  const [u, v] = a === 0 ? [2, 1] : a === 2 ? [0, 1] : [0, 2]
  let area = 0
  poly.forEach((q, i) => {
    const r = poly[(i + 1) % poly.length]
    area += q[0] * r[1] - r[0] * q[1]
  })
  const ring = area < 0 ? poly.slice().reverse() : poly
  const low = [0, 1].map((k) => Math.min(...ring.map((q) => q[k]))),
    high = [0, 1].map((k) => Math.max(...ring.map((q) => q[k])))
  const kept = []
  const vertex = (i) => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2], n[i * 3], n[i * 3 + 1], n[i * 3 + 2]]
  for (let i = 0; i < index.length; i += 3) {
    const tri = [index[i], index[i + 1], index[i + 2]]
    const q = tri.map(vertex)
    if (
      ((q[0][a] + q[1][a] + q[2][a]) / 3) * s < depth ||
      Math.max(...q.map((w) => w[u])) <= low[0] ||
      Math.min(...q.map((w) => w[u])) >= high[0] ||
      Math.max(...q.map((w) => w[v])) <= low[1] ||
      Math.min(...q.map((w) => w[v])) >= high[1]
    ) {
      kept.push(...tri)
      continue
    }
    let inside = q
    const out = []
    for (let k = 0; k < ring.length && inside.length; k++) {
      const [g, h] = [ring[k], ring[(k + 1) % ring.length]]
      const side = (w) => (h[0] - g[0]) * (w[v] - g[1]) - (h[1] - g[1]) * (w[u] - g[0])
      const next = [],
        away = []
      for (let j = 0; j < inside.length; j++) {
        const from = inside[j],
          to = inside[(j + 1) % inside.length]
        const d = side(from),
          e = side(to)
        if (d >= 0) next.push(from)
        if (d <= 0) away.push(from)
        if (d * e < 0) {
          const mid = from.map((value, m) => value + (to[m] - value) * (d / (d - e)))
          next.push(mid)
          away.push(mid)
        }
      }
      if (away.length > 2) out.push(away)
      inside = next
    }
    if (inside.length < 3) {
      kept.push(...tri)
      continue
    }
    for (const shape of out) {
      const base = p.length / 3
      for (const w of shape) {
        p.push(w[0], w[1], w[2])
        n.push(w[3], w[4], w[5])
      }
      for (let k = 2; k < shape.length; k++) kept.push(base, base + k - 1, base + k)
    }
  }
  index.length = 0
  for (const i of kept) index.push(i)
}
export class Forge {
  constructor(fine = true) {
    this.fine = fine
    this.position = []
    this.normal = []
    this.color = []
    this.finish = []
    this.index = []
    this.matrix = new T.Matrix4()
    // Le dessin s'inscrit d'abord, le calcul suit : il peut donc s'étaler sur
    // plusieurs images sans changer le résultat.
    this.work = []
    this.hubs = []
    this.stack = []
  }
  // Repère local d'un module. `fn` y dessine, puis le repère revient.
  at(x, y, z, fn, { yaw = 0, pitch = 0, roll = 0, scale = 1, sx = 1 } = {}) {
    this.stack.push(this.matrix)
    const local = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ')),
      new T.Vector3(scale * sx, scale, scale),
    )
    this.matrix = this.matrix.clone().multiply(local)
    const out = fn()
    this.matrix = this.stack.pop()
    return out
  }
  sides(fn) {
    fn(1)
    fn(-1)
  }
  emit(P, N, I, mat) {
    this.work.push([this.matrix, () => this.write(P, N, I, mat)])
  }
  // Avance jusqu'à l'heure dite. Vrai quand la forme est terminée.
  run(until = Infinity) {
    this.done ??= 0
    while (this.done < this.work.length) {
      const [matrix, job] = this.work[this.done++]
      this.matrix = matrix
      ;(this.marks ??= []).push(this.index.length)
      job()
      if (until < Infinity && performance.now() > until) break
    }
    return this.done >= this.work.length
  }
  write(P, N, I, mat) {
    const base = this.position.length / 3
    const flip = this.matrix.determinant() < 0
    const normal = new T.Matrix3().getNormalMatrix(this.matrix)
    for (let i = 0; i < P.length; i += 3) {
      V.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(this.matrix)
      this.position.push(V.x, V.y, V.z)
      V.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(normal).normalize()
      this.normal.push(V.x, V.y, V.z)
      this.color.push(mat[0], mat[1], mat[2])
      this.finish.push(mat[3], mat[4], mat[5], mat[6])
    }
    for (let i = 0; i < I.length; i += 3)
      this.index.push(base + I[i], base + I[i + (flip ? 2 : 1)], base + I[i + (flip ? 1 : 2)])
  }
  // Nappe libre : chaque triangle est tourné du côté de ses normales.
  sheet(P, N, I, mat) {
    const J = []
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]
      const u = [0, 1, 2].map((k) => P[b + k] - P[a + k]),
        v = [0, 1, 2].map((k) => P[c + k] - P[a + k])
      const face = (u[1] * v[2] - u[2] * v[1]) * N[a] + (u[2] * v[0] - u[0] * v[2]) * N[a + 1] + (u[0] * v[1] - u[1] * v[0]) * N[a + 2]
      J.push(I[i], I[i + (face < 0 ? 2 : 1)], I[i + (face < 0 ? 1 : 2)])
    }
    this.emit(P, N, J, mat)
  }
  // Volume fermé : orienté vers l'extérieur, puis lissé sous l'angle de pli.
  solid(P, I, mat, crease = 40, smooth = true) {
    const shell = { holes: [] }
    this.work.push([this.matrix, () => Object.assign(shell, this.weld(P, I, mat, crease, smooth, shell.holes))])
    return shell
  }
  weld(P, I, mat, crease, smooth, holes = []) {
    let volume = 0
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3]
      volume +=
        P[a] * (P[b + 1] * P[c + 2] - P[b + 2] * P[c + 1]) +
        P[a + 1] * (P[b + 2] * P[c] - P[b] * P[c + 2]) +
        P[a + 2] * (P[b] * P[c + 1] - P[b + 1] * P[c])
    }
    const flat = []
    for (let i = 0; i < I.length; i += 3) {
      const tri = volume < 0 ? [I[i], I[i + 2], I[i + 1]] : [I[i], I[i + 1], I[i + 2]]
      const [a, b, c] = tri.map((k) => [P[k * 3], P[k * 3 + 1], P[k * 3 + 2]])
      const area = Math.hypot(
        (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
        (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
        (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]),
      )
      if (area > 1e-9) flat.push(...a, ...b, ...c)
    }
    const shaded = creaseNormals(flat, null, smooth ? crease : 1)
    const known = new Map(),
      p = [],
      n = [],
      index = []
    for (let i = 0; i < flat.length; i += 3) {
      const key =
        Math.round(flat[i] * 1e4) +
        ',' +
        Math.round(flat[i + 1] * 1e4) +
        ',' +
        Math.round(flat[i + 2] * 1e4) +
        ',' +
        Math.round(shaded[i] * 50) +
        ',' +
        Math.round(shaded[i + 1] * 50) +
        ',' +
        Math.round(shaded[i + 2] * 50)
      let at = known.get(key)
      if (at === undefined) {
        at = p.length / 3
        known.set(key, at)
        p.push(flat[i], flat[i + 1], flat[i + 2])
        n.push(shaded[i], shaded[i + 1], shaded[i + 2])
      }
      index.push(at)
    }
    for (const hole of holes) pierce(p, n, index, hole)
    this.write(p, n, index, mat)
    return { p, n, index }
  }
  // Ouverture réelle dans une coque : tout ce qui se trouve dans le polygone
  // convexe, au-delà de `depth` sur l'axe, est retiré avant l'écriture.
  cut(hull, axis, poly, depth = 0) {
    hull.holes.push({ a: 'xyz'.indexOf(axis[0]), s: axis[1] === '-' ? -1 : 1, poly, depth })
  }
  // Texte plan, lisible depuis +z. `h` : hauteur des capitales.
  text(string, x, y, z, h, mat, { yaw = 0, pitch = 0, bold = 0.15, slim = 1 } = {}) {
    if (!this.fine) return
    const u = h / 6,
      t = (h * bold) / 2
    let width = 0
    const wide = (c) => (c === ' ' || c === '-' ? 3 : c === 'I' ? 2 : 5.4) * u * slim
    for (const c of string) width += wide(c)
    const P = [],
      N = [],
      I = []
    let pen = -width / 2
    for (const c of string) {
      const left = pen + (wide(c) - 4 * u * slim) / 2
      for (const line of (GLYPHS[c] ?? []).flatMap(unfold)) {
        // Trait continu : onglet aux angles, bout carré aux extrémités.
        const q = line.map(([a, b]) => [left + a * u * slim, (b - 3) * u])
        const e = q.length - 1,
          ring = e > 2 && line[0][0] === line[e][0] && line[0][1] === line[e][1]
        const run = q.slice(1).map(([a, b], i) => {
          const d = Math.hypot(a - q[i][0], b - q[i][1])
          return [(a - q[i][0]) / d, (b - q[i][1]) / d]
        })
        const k = P.length / 3
        q.forEach(([a, b], i) => {
          const g = run[i - 1] ?? (ring ? run[e - 1] : run[0]),
            h = run[i] ?? (ring ? run[0] : run[e - 1])
          const s = t / (1 + g[0] * h[0] + g[1] * h[1])
          const mx = -(g[1] + h[1]) * s,
            my = (g[0] + h[0]) * s
          const cap = ring || (i && i < e) ? 0 : (t * (1 - Math.min(Math.abs(h[0]), Math.abs(h[1]))) * (i ? 1 : -1)) / Math.max(Math.abs(h[0]), Math.abs(h[1]))
          const cx = a + h[0] * cap,
            cy = b + h[1] * cap
          P.push(cx + mx, cy + my, 0, cx - mx, cy - my, 0)
          N.push(0, 0, 1, 0, 0, 1)
          if (i) I.push(k + i * 2 - 2, k + i * 2 - 1, k + i * 2 + 1, k + i * 2 - 2, k + i * 2 + 1, k + i * 2)
        })
      }
      pen += wide(c)
    }
    this.at(x, y, z, () => this.emit(P, N, I, mat), { yaw, pitch })
  }
  // Anneaux successifs, même nombre de points, extrémités bouchées.
  loft(rings, mat, { crease = 40, hollow = false } = {}) {
    const P = rings.flat(2),
      I = [],
      n = rings[0].length,
      m = rings.length
    for (let i = 1; i < m; i++)
      for (let k = 0; k < n; k++) {
        const a = (i - 1) * n + k,
          b = (i - 1) * n + ((k + 1) % n)
        I.push(a, b, b + n, a, b + n, a + n)
      }
    for (const [row, turn] of hollow ? [] : [[0, 1], [m - 1, 0]]) {
      const c = P.length / 3
      const centre = [0, 0, 0]
      for (const q of rings[row]) for (let j = 0; j < 3; j++) centre[j] += q[j] / n
      P.push(...centre)
      for (let k = 0; k < n; k++) {
        const a = row * n + k,
          b = row * n + ((k + 1) % n)
        if (turn) I.push(c, b, a)
        else I.push(c, a, b)
      }
    }
    return this.solid(P, I, mat, crease)
  }
  // Demi-anneaux [x, y] miroités autour de x = 0 : toute coque de véhicule.
  hull(stations, mat, options) {
    return this.loft(
      stations.map(([z, half]) => [
        ...half.map(([x, y, d = 0]) => [x, y, z + d]),
        ...half
          .slice()
          .reverse()
          .filter(([x]) => x > 1e-6)
          .map(([x, y, d = 0]) => [-x, y, z + d]),
      ]),
      mat,
      options,
    )
  }
  box(x, y, z, w, h, d, mat, { r = 0.02, yaw = 0, pitch = 0, roll = 0 } = {}) {
    r = Math.min(r, 0.3 * Math.min(w, h, d))
    const P = [],
      N = [],
      I = []
    const half = [w / 2, h / 2, d / 2]
    if (!this.fine) r = 0
    const at = new Map()
    for (let axis = 0; axis < 3; axis++)
      for (const s of [-1, 1]) {
        const u = (axis + 1) % 3,
          v = (axis + 2) % 3
        const base = P.length / 3
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ]) {
          const q = [0, 0, 0],
            n = [0, 0, 0]
          q[axis] = s * half[axis]
          q[u] = a * (half[u] - r)
          q[v] = b * (half[v] - r)
          n[axis] = s
          const sign = [0, 0, 0]
          sign[axis] = s
          sign[u] = a
          sign[v] = b
          at.set(axis + ':' + sign, P.length / 3)
          P.push(...q)
          N.push(...n)
        }
        if (s > 0) I.push(base, base + 1, base + 2, base, base + 2, base + 3)
        else I.push(base, base + 2, base + 1, base, base + 3, base + 2)
      }
    if (r) {
      const tri = (a, b, c) => {
        // Orienter vers l'extérieur par la somme des normales.
        const p = [a, b, c].map((i) => new T.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]))
        const face = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]))
        const out = new T.Vector3()
        for (const i of [a, b, c]) out.add(V.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]))
        if (face.dot(out) < 0) I.push(a, c, b)
        else I.push(a, b, c)
      }
      for (let axis = 0; axis < 3; axis++) {
        const u = (axis + 1) % 3,
          v = (axis + 2) % 3
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            const ends = [-1, 1].map((c) => {
              const sign = [0, 0, 0]
              sign[axis] = c
              sign[u] = a
              sign[v] = b
              return [at.get(u + ':' + sign), at.get(v + ':' + sign)]
            })
            tri(ends[0][0], ends[0][1], ends[1][1])
            tri(ends[0][0], ends[1][1], ends[1][0])
          }
      }
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          for (const c of [-1, 1]) {
            const sign = [a, b, c]
            tri(at.get('0:' + sign), at.get('1:' + sign), at.get('2:' + sign))
          }
    }
    this.at(x, y, z, () => this.emit(P, N, I, mat), { yaw, pitch, roll })
  }
  // Profil [rayon, x] tourné autour de l'axe X local (roues, fûts couchés).
  spin(profile, mat, seg = 18, crease = 40) {
    const n = this.fine ? seg : Math.max(8, Math.round(seg * 0.5))
    // Un profil refermé sur lui-même donne un anneau : pneu, tuyau, bobine.
    const [a, z] = [profile[0], profile.at(-1)]
    const hollow = profile.length > 3 && a[0] === z[0] && a[1] === z[1]
    return this.loft(
      profile.map(([r, x]) =>
        Array.from({ length: n }, (_, i) => {
          const a = (i / n) * 2 * Math.PI
          return [x, Math.max(r, 1e-4) * Math.cos(a), Math.max(r, 1e-4) * Math.sin(a)]
        }),
      ),
      mat,
      { crease, hollow },
    )
  }
  // Même chose debout : profil [rayon, hauteur].
  turn(x, y, z, profile, mat, seg = 18, crease = 40) {
    return this.at(x, y, z, () => this.spin(profile.map(([r, h]) => [r, h]), mat, seg, crease), {
      roll: Math.PI / 2,
    })
  }
  tube(path, r, mat, seg = 8) {
    const n = this.fine ? seg : Math.min(seg, 4)
    const points = path.map((p) => new T.Vector3(...p))
    let side = null
    const rings = points.map((p, i) => {
      const t = (points[i + 1] ?? p).clone().sub(points[i - 1] ?? p).normalize()
      if (!side) side = Math.abs(t.y) < 0.9 ? new T.Vector3(0, 1, 0) : new T.Vector3(1, 0, 0)
      side = side.clone().addScaledVector(t, -side.dot(t)).normalize()
      const up = t.clone().cross(side)
      const radius = Array.isArray(r) ? r[i] : r
      return Array.from({ length: n }, (_, k) => {
        const a = (k / n) * 2 * Math.PI
        return p
          .clone()
          .addScaledVector(side, Math.cos(a) * radius)
          .addScaledVector(up, Math.sin(a) * radius)
          .toArray()
      })
    })
    return this.loft(rings, mat, { crease: n < 6 ? 60 : 50 })
  }
  ball(x, y, z, rx, ry, rz, mat, seg = 14) {
    const n = this.fine ? seg : 8,
      m = this.fine ? Math.max(5, seg >> 1) : 4
    const rings = steps(0.04, Math.PI - 0.04, m).map((a) =>
      Array.from({ length: n }, (_, k) => {
        const b = (k / n) * 2 * Math.PI
        return [x + rx * Math.sin(a) * Math.cos(b), y + ry * Math.cos(a), z + rz * Math.sin(a) * Math.sin(b)]
      }),
    )
    return this.loft(rings, mat, { crease: 70 })
  }
  // Découpe un polygone convexe dans la coque, vu depuis un axe. Les points
  // sont (z, y) depuis ±x, (x, y) depuis ±z et (x, z) depuis le dessus.
  // `steep` : cosinus minimal entre la face et l'axe, pour ne pas déborder
  // sur une face presque parallèle au regard.
  decal(hull, axis, poly, mat, lift = 0.004, steep = 0) {
    this.work.push([this.matrix, () => this.carve(hull, axis, poly, mat, lift, steep)])
  }
  carve(hull, axis, poly, mat, lift, steep) {
    const a = 'xyz'.indexOf(axis[0]),
      s = axis[1] === '-' ? -1 : 1
    const [u, v] = a === 0 ? [2, 1] : a === 2 ? [0, 1] : [0, 2]
    let area = 0
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i],
        q = poly[(i + 1) % poly.length]
      area += p[0] * q[1] - q[0] * p[1]
    }
    const ring = area < 0 ? poly.slice().reverse() : poly
    const low = [0, 1].map((k) => Math.min(...ring.map((q) => q[k]))),
      high = [0, 1].map((k) => Math.max(...ring.map((q) => q[k])))
    const b = (a + 1) % 3,
      c = (a + 2) % 3
    const { p, n, index } = hull
    const P = [],
      N = [],
      I = []
    for (let i = 0; i < index.length; i += 3) {
      const A = index[i] * 3,
        B = index[i + 1] * 3,
        C = index[i + 2] * 3
      // Rejet sur l'encadrement : presque toute la coque est ailleurs.
      if (
        Math.max(p[A + u], p[B + u], p[C + u]) < low[0] ||
        Math.min(p[A + u], p[B + u], p[C + u]) > high[0] ||
        Math.max(p[A + v], p[B + v], p[C + v]) < low[1] ||
        Math.min(p[A + v], p[B + v], p[C + v]) > high[1]
      )
        continue
      const face = (p[B + b] - p[A + b]) * (p[C + c] - p[A + c]) - (p[B + c] - p[A + c]) * (p[C + b] - p[A + b])
      if (face * s <= 1e-7) continue
      if (steep) {
        const tilt = (q, r) => (p[B + q] - p[A + q]) * (p[C + r] - p[A + r]) - (p[B + r] - p[A + r]) * (p[C + q] - p[A + q])
        if (face * s < steep * Math.hypot(face, tilt(c, a), tilt(a, b))) continue
      }
      let shape = [A, B, C].map((j) => [p[j], p[j + 1], p[j + 2], n[j], n[j + 1], n[j + 2]])
      for (let k = 0; k < ring.length && shape.length; k++) {
        const q = ring[k],
          r = ring[(k + 1) % ring.length]
        const side = (w) => (r[0] - q[0]) * (w[v] - q[1]) - (r[1] - q[1]) * (w[u] - q[0])
        const next = []
        for (let j = 0; j < shape.length; j++) {
          const from = shape[j],
            to = shape[(j + 1) % shape.length]
          const d = side(from),
            e = side(to)
          if (d >= 0) next.push(from)
          if (d * e < 0) {
            const t = d / (d - e)
            next.push(from.map((value, m) => value + (to[m] - value) * t))
          }
        }
        shape = next
      }
      if (shape.length < 3) continue
      const base = P.length / 3
      for (const w of shape) {
        const l = Math.hypot(w[3], w[4], w[5]) || 1
        P.push(w[0] + (w[3] / l) * lift, w[1] + (w[4] / l) * lift, w[2] + (w[5] / l) * lift)
        N.push(w[3] / l, w[4] / l, w[5] / l)
      }
      for (let k = 2; k < shape.length; k++) I.push(base, base + k - 1, base + k)
    }
    if (I.length) this.write(P, N, I, mat)
  }
  rect(hull, axis, a, b, c, d, mat, lift) {
    return this.decal(hull, axis, [[a, b], [c, b], [c, d], [a, d]], mat, lift)
  }
  disc(hull, axis, x, y, r, mat, lift, seg = 16, squash = 1) {
    const n = this.fine ? seg : 8
    return this.decal(
      hull,
      axis,
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 2 * Math.PI
        return [x + r * Math.cos(a), y + r * squash * Math.sin(a)]
      }),
      mat,
      lift,
    )
  }
  // Roue complète, axe X. `dual` ajoute la jumelée d'un essieu de camion.
  wheel(x, y, z, r, w, style = 'alloy', out = Math.sign(x) || 1, dual = false) {
    const first = this.work.length,
      hub = new T.Vector3(x, y, z).applyMatrix4(this.matrix)
    this.at(
      x,
      y,
      z,
      () => {
        const h = w / 2,
          rim = r * (style === 'truck' ? 0.6 : style === 'wire' ? 0.84 : style === 'fat' ? 0.5 : 0.66)
        this.spin(
          this.fine
            ? [
                [rim, -h * 0.9],
                [r * 0.93, -h],
                [r, -h * 0.7],
                [r, h * 0.7],
                [r * 0.93, h],
                [rim, h * 0.9],
                [rim * 0.97, h * 0.55],
                [rim, -h * 0.9],
              ]
            : [
                [rim, -h],
                [r, -h * 0.8],
                [r, h * 0.8],
                [rim, h],
                ...(style === 'wire' ? [[rim, -h]] : []),
              ],
          M.rubber,
          style === 'wire' ? 24 : 20,
        )
        if (style === 'wire') {
          this.spin([[0.03, -h * 1.6], [0.03, h * 1.6]], M.steel, 8)
          const k = this.fine ? 9 : 4
          for (let i = 0; i < k; i++) {
            const a = (i / k) * Math.PI
            this.box(0, 0, 0, 0.006, rim * 1.96, 0.006, M.steel, { pitch: a, r: 0 })
          }
          return
        }
        const metal = style === 'steel' || style === 'truck' ? M.rim : style === 'fat' ? M.yellow : M.alloy
        if (!this.fine) {
          this.spin([[rim, h * 0.3], [rim * 0.5, h * 0.96]], metal, 16)
          return
        }
        // Fond de jante sombre, disque de frein, puis le voile ou les branches.
        // Une roue de deux-roues reste ajourée et se voit des deux côtés.
        const thin = x === 0 && w < 0.24
        if (!thin) this.spin([[rim * 0.98, h * 0.1], [rim * 0.98, h * 0.42], [rim * 0.2, h * 0.1]], M.black, 18)
        if (style === 'alloy' || style === 'sport') {
          this.spin([[rim * 0.72, h * 0.14], [rim * 0.72, h * 0.3], [rim * 0.3, h * 0.34]], M.steel, 16)
          const back = thin ? 1.5 : 0.24
          const k = style === 'sport' ? 10 : 5,
            wide = rim * (style === 'sport' ? 0.055 : 0.12)
          // Chaque branche est bombée et s'affine vers le bord.
          const P = [],
            I = []
          for (let i = 0; i < k; i++) {
            const a = (i / k) * 2 * Math.PI,
              c = Math.cos(a),
              q = Math.sin(a)
            const put = (x, r, w) => P.push(x, c * r - q * w, q * r + c * w)
            const o = P.length / 3
            for (const [r, x, w] of [[0.12, 0.8, 1.15], [0.55, 0.84, 1], [0.95, 0.72, style === 'sport' ? 1 : 1.5]])
              for (const e of [-1, 1]) {
                put(h * (x - back), rim * r, wide * w * e * 1.1)
                put(h * x, rim * r, wide * w * e)
              }
            for (const b of [0, 4])
              for (const [l, m, n, r] of [[1, 3, 7, 5], [0, 1, 5, 4], [3, 2, 6, 7], ...(thin ? [[2, 0, 4, 6]] : [])]) I.push(o + b + l, o + b + m, o + b + n, o + b + l, o + b + n, o + b + r)
          }
          this.solid(P, I, metal, 30)
          this.spin([[rim * 1.01, h * 0.86], [rim * 0.93, h * 0.9], [rim * 0.9, h * 0.5], [rim * 1.01, h * 0.86]], metal, 20)
          if (thin) {
            this.spin([[rim * 1.01, -h * 0.86], [rim * 0.9, -h * 0.5], [rim * 0.93, -h * 0.9], [rim * 1.01, -h * 0.86]], metal, 20)
            this.spin([[0.01, -h * 0.88], [rim * 0.2, -h * 0.86], [rim * 0.24, -h * 0.3]], metal, 10)
          }
          this.spin([[rim * 0.24, h * 0.62], [rim * 0.2, h * 0.86], [0.01, h * 0.88]], metal, 10)
        } else {
          this.spin([[rim, h * 0.86], [rim * 0.86, h * 0.5], [rim * 0.5, h * 0.66], [rim * 0.42, h * 0.95], [rim * 0.2, h * 0.98], [0.01, h * 1.02]], metal, 20)
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * 2 * Math.PI
            this.box(h * 0.58, Math.cos(a) * rim * 0.69, Math.sin(a) * rim * 0.69, h * 0.1, rim * 0.17, rim * 0.17, M.seal, { r: 0, pitch: -a })
          }
        }
      },
      { yaw: out > 0 ? 0 : Math.PI },
    )
    this.hubs.push({ x: hub.x, y: hub.y, z: hub.z, r, first, last: this.work.length })
    if (dual) this.wheel(x - out * w * 1.08, y, z, r, w, 'steel', out)
  }
  geometry() {
    this.run()
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.position, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normal, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.color, 3))
    g.setAttribute('finish', new T.Float32BufferAttribute(this.finish, 4))
    g.setIndex(this.index)
    // Triangles de chaque roue au sol, pour les véhicules que l'on conduit.
    g.userData.hubs = this.hubs.filter((h) => h.y < h.r * 1.2).map(({ first, last, ...h }) => ({
      ...h, start: this.marks[first], end: this.marks[last] ?? this.index.length,
    }))
    return g
  }
}
