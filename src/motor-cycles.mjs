import { M, steps } from './forge.mjs'
import { alu, axial, bolts, burnt, cast, coin, curve, disc, drum, finned, gold, pipe, shock, rod, sipes, skin, slab, studs, tag, tyre, wires } from './motor-parts.mjs'

// Deux et trois roues, quad. Chaque modèle est dessiné dans un repère dont
// l'origine est le point de contact de la roue avant : z = 0 à l'axe avant,
// z = E à l'axe arrière. Profils en [y, z]. Silhouettes génériques, sans
// marque ni dessin de constructeur.

const { PI, sin, cos, tan, abs, min, max } = Math
const arc = (y, z, r, a, b, n) => steps(a, b, n).map((t) => [y + sin(t) * r, z - cos(t) * r])

// Roue à moyeu. style : 'cast' branches coulées, 'wire' rayons, 'steel' voile.
function wheel(f, z, r, w, { x = 0, style = 'cast', tread = 'road', rim = M.black, ratio = 0.7, rotor = 0, both = true, arms = 5, hub = 0.045, cog = 0, seg = f.fine ? 26 : 22, spokes = 32 } = {}) {
  const first = f.work.length
  const thin = w < 0.07
  const base = r - w * (thin ? 0.86 : ratio)
  f.at(x, r, z, () => {
    const at = tyre(f, r - (tread === 'block' ? 0.011 : 0), w, base, { seg, groove: tread === 'road' && !thin ? 0.005 : 0 })
    const h = w * (thin ? 0.36 : 0.34)
    if (style !== 'steel') {
      const d = thin ? 0.013 : 0.022
      const p = [[base + 0.007, -h], [base + 0.007, h], [base - d * 0.3, h * 0.96], [base - d, 0], [base - d * 0.3, -h * 0.96]]
      f.spin(f.fine ? [...p, p[0]] : [p[0], p[1], p[3], p[0]], rim, f.fine ? 24 : 12, 42)
    }
    if (f.fine && tread === 'block') {
      // Pavés en quinconce : centre, puis épaules inclinées.
      const list = [],
        k = Math.round((r * 2 * PI) / 0.075)
      for (let i = 0; i < k; i++)
        for (const [q, wide] of i % 2 ? [[0, 0.3]] : [[-0.62, 0.24], [0.62, 0.24]]) {
          const a = (i / k) * 2 * PI,
            lean = q * 0.9,
            // Pied noyé : plus le pneu est large, plus l'épaule descend.
            deep = 0.017 + max(0, w - 0.13) * 0.3,
            d = r + 0.001 - deep - abs(q) * w * 0.17
          const up = [sin(lean), cos(lean) * cos(a), cos(lean) * sin(a)]
          list.push([[q * w * 0.62, d * cos(a), d * sin(a)], [cos(lean) * w * wide * 0.6, -sin(lean) * cos(a) * w * wide * 0.6, -sin(lean) * sin(a) * w * wide * 0.6], [0, -sin(a) * 0.022, cos(a) * 0.022], up.map((v) => v * deep)])
        }
      studs(f, list, M.rubber)
    } else if (!thin) sipes(f, at, 18)
    const side = max(hub, w * 0.42)
    if (style === 'wire') {
      // Rayons tangents, croisés, de la joue du moyeu à la jante.
      const list = [],
        k = f.fine ? spokes : 10,
        m = thin ? 0.02 : 0.045
      for (let i = 0; i < k; i++) {
        const a = (i / k) * 2 * PI,
          s = i % 2 ? 1 : -1,
          b = a + (i % 4 < 2 ? 1 : -1) * 1.15
        list.push([[s * side * 0.8, m * cos(b), m * sin(b)], [s * h * 0.25, (base - 0.008) * cos(a), (base - 0.008) * sin(a)]])
      }
      wires(f, list, thin ? 0.0011 : 0.0024, M.steel)
      const c = m * 1.15
      if (f.fine) f.spin([[m * 0.5, -side * 1.12], [c, -side * 0.88], [c * 0.94, -side * 0.66], [m * 0.6, -side * 0.5], [m * 0.6, side * 0.5], [c * 0.94, side * 0.66], [c, side * 0.88], [m * 0.5, side * 1.12]], thin ? M.steel : alu, 10)
    } else if (style === 'steel') {
      // Voile embouti en creux, des deux côtés.
      const p = f.fine ? [[base + 0.006, h], [base - 0.01, h * 0.94], [base - 0.02, h * 0.3], [base * 0.74, h * 0.16], [base * 0.56, h * 0.5], [base * 0.3, h * 0.56], [base * 0.26, h * 0.8], [0.004, h * 0.86], [0.004, 0], [base + 0.006, 0]] : [[base, h * 0.8], [base * 0.5, h * 0.3], [0.01, h * 0.4], [0.01, 0], [base, 0]]
      for (const s of f.fine ? [1, -1] : [x < 0 ? -1 : 1]) f.at(0, 0, 0, () => f.spin([...p, p[0]], rim, f.fine ? 24 : 9, 35), { yaw: s > 0 ? 0 : PI })
      f.sides((s) => bolts(f, s * h * 0.56, 0, 0, base * 0.42, 5, 0.007))
    } else if (f.fine) {
      // Branches jumelées : deux profilés par paire, évasés vers la jante.
      const a0 = 0.055,
        a1 = base - 0.016
      for (let i = 0; i < arms; i++)
        for (const s of [-1, 1]) {
          const a = (i / arms) * 2 * PI
          const rings = [[a0, 0.1 * s, 0.014, side * 0.62], [a0 + (a1 - a0) * 0.5, 0.13 * s, 0.0085, h * 0.62], [a1, 0.2 * s, 0.011, h * 0.66]].map(([d, turn, half, t]) => {
            const b = a + turn
            return [[-t * 0.5, -half], [t * 0.5, -half * 0.6], [t * 0.5, half * 0.6], [-t * 0.5, half]].map(([p, q]) => [p, d * cos(b) - q * sin(b), d * sin(b) + q * cos(b)])
          })
          f.loft(rings, rim, { crease: 25, hollow: true })
        }
      f.spin([[0.012, -side * 1.1], [0.034, -side], [0.062, -side * 0.5], [0.062, side * 0.5], [0.034, side], [0.012, side * 1.1]], rim, 16)
    } else {
      wires(f, Array.from({ length: 5 }, (_, i) => [[0, 0, 0], [0, base * cos(i * 1.257), base * sin(i * 1.257)]]), 0.016, rim)
    }
    if (rotor && f.fine)
      for (const s of both ? [-1, 1] : [-1]) {
        const c = s * (side + 0.012)
        const p = [[rotor, c - 0.0025], [rotor, c + 0.0025], [rotor * 0.74, c + 0.0025], [rotor * 0.74, c - 0.0025]]
        f.spin([...p, p[0]], disc, 18, 30)
        wires(f, Array.from({ length: 6 }, (_, i) => [[s * side * 0.8, 0.035 * cos(i * 1.047), 0.035 * sin(i * 1.047)], [c, rotor * 0.76 * cos(i * 1.047 + 0.3), rotor * 0.76 * sin(i * 1.047 + 0.3)]]), 0.006, M.iron)
      }
    if (cog && f.fine) coin(f, -side - 0.018, 0, 0, cog, 0.006, M.steel, 26)
    rod(f, [[-side - 0.03, 0, 0], [side + 0.03, 0, 0]], 0.011, M.steel, 6, true)
  })
  f.hubs.push({ x, y: r, z, r, first, last: f.work.length })
}

// Tout ce qui tourne avec le guidon, dessiné droit devant.
const steered = (f, y, z, rake, angle, fn) => f.at(0, y, z, () => f.at(0, 0, 0, () => f.at(0, 0, 0, () => f.at(0, -y, -z, fn), { pitch: -rake }), { yaw: angle }), { pitch: rake })

// Fourche. `up` : haut des tubes ; `half` : demi-écart. Inversée, classique ou à soufflets.
function fork(f, R, rake, up, half, { type = 'usd', r = 0.027, caliper = true, yoke = M.black, leg } = {}) {
  const at = (y) => (y - R) * tan(rake)
  const mid = R + (up - R) * (type === 'usd' ? 0.38 : 0.44)
  f.sides((s) => {
    const x = s * half
    if (type === 'usd') {
      rod(f, [[x, R - 0.02, at(R)], [x, mid, at(mid)]], r * 0.78, M.chrome, 10)
      rod(f, [[x, mid - 0.02, at(mid - 0.02)], [x, up, at(up)]], r, leg ?? gold, 12, true)
      rod(f, [[x, R - 0.035, at(R) - 0.004], [x, R + 0.09, at(R + 0.09)]], r * 1.05, M.iron, 8)
    } else {
      rod(f, [[x, R - 0.03, at(R)], [x, mid, at(mid)]], [r * 1.02, r * 1.14], leg ?? M.alloy, 10)
      if (type === 'gaiter') {
        const q = steps(0, 1, f.fine ? 14 : 1).map((t) => mid - 0.02 + 0.2 * t)
        rod(f, q.map((y) => [x, y, at(y)]), q.map((_, i) => r * (i % 2 ? 1.5 : 1.22)), M.black, 9)
      }
      rod(f, [[x, mid - 0.01, at(mid)], [x, up, at(up)]], r * 0.82, M.chrome, 10, true)
    }
    if (caliper && f.fine) f.box(s * (half - 0.012), R + 0.07, at(R) + 0.085, 0.045, 0.1, 0.055, M.black, { r: 0.014, pitch: -0.5 })
  })
  for (const y of f.fine ? [up - 0.01, up - 0.16] : []) f.box(0, y, at(y) + 0.012, half * 2 + r * 2.6, 0.03, 0.075, yoke, { r: 0.012, pitch: rake })
  return at
}

// Guidon tubulaire, poignées, leviers, commodos, câbles et rétroviseurs.
function bars(f, y, z, wide, { rise = 0.04, pull = 0.1, r = 0.011, mat = M.black, mirrors = 0.13, guard = false, low = 0, levers = true, clamp = true } = {}) {
  const end = [wide, y + rise - low, z + pull]
  const path = [[0, y, z], [0.06, y, z], [wide * 0.42, y + rise, z + pull * 0.25], [wide * 0.72, y + rise - low * 0.4, z + pull * 0.62], end]
  const whole = [...path.slice(1).reverse().map(([a, b, c]) => [-a, b, c]), ...path]
  pipe(f, whole, r, mat, 6, 4)
  if (clamp) f.box(0, y - 0.012, z, 0.13, 0.04, 0.045, M.iron, { r: 0.012 })
  const near = (t) => path[3].map((v, i) => v + (end[i] - v) * t)
  f.sides((s) => {
    const side = ([a, b, c], dx = 0, dy = 0, dz = 0) => [s * (a + dx), b + dy, c + dz]
    rod(f, [side(near(0.02)), side(near(0.98))], 0.0168, M.black, 8, true)
    if (!f.fine) {
      if (mirrors) f.box(s * (wide - 0.02), y + rise + mirrors, z + 0.01, 0.13, 0.08, 0.03, M.black)
      return
    }
    rod(f, [side(near(0.95)), side(near(1.06))], 0.02, M.iron, 6, true)
    f.box(...side(near(-0.12), 0, 0.002, -0.004), 0.055, 0.04, 0.045, M.black, { r: 0, yaw: -s * 0.2 })
    if (levers) {
      rod(f, [side(near(-0.1), 0, 0, -0.03), side(near(0.15), 0, -0.006, -0.055), side(near(0.9), 0, -0.012, -0.05)], [0.009, 0.006, 0.0055], M.steel, 6)
      f.turn(...side(near(-0.22), 0, 0.012, -0.02), [[0.016, 0], [0.018, 0.035]], M.black, 8)
      pipe(f, [side(near(-0.25), 0, 0.01, -0.03), side(path[2], 0, 0.035, -0.09), [s * 0.05, y - 0.1, z - 0.05], [s * 0.04, y - 0.26, z + 0.02]], 0.0045, M.black, 5, 4)
    }
    if (guard) skin(f, [[y + rise - low + 0.02, z + pull - 0.085, 0.01, 0.05], [y + rise - low + 0.01, z + pull - 0.1, 0.06, 0.055], [y + rise - low, z + pull - 0.02, 0.02, 0.04]], M.black, { n: 8, x: s * (wide - 0.07), flat: true })
    if (mirrors) {
      const a = side(near(-0.2), 0, 0.02, -0.01),
        b = [s * (wide - 0.01), y + rise - low + mirrors, z + pull * 0.6 - 0.02]
      pipe(f, [a, [s * (wide - 0.1), a[1] + mirrors * 0.6, a[2] - 0.02], b], 0.005, M.black, 5, 4)
      f.at(...b, () => {
        f.ball(0, 0, -0.008, 0.072, 0.045, 0.022, M.black, 8)
        f.at(0, 0, 0.0085, () => f.ball(0, 0, 0, 0.064, 0.038, 0.007, M.chrome, 8))
      }, { yaw: s * 0.12 })
    }
  })
}
// Phare rond à cuvelage, cerclage et lentille bombée.
function lamp(f, x, y, z, r, shell = M.black, pitch = 0) {
  axial(f, x, y, z, f.fine ? [[r * 0.2, -r * 1.15], [r * 0.66, -r * 0.95], [r * 0.94, -r * 0.4], [r, 0], [r * 1.04, r * 0.06], [r * 0.95, r * 0.14]] : [[r * 0.5, -r], [r, 0]], shell, 16, pitch)
  axial(f, x, y, z, [[r * 0.95, r * 0.08], [r * 0.7, r * 0.24], [0.002, r * 0.32]], M.lamp, f.fine ? 16 : 8, pitch)
}
function winkers(f, x, y, z, { stem = 0.05, mat = M.amber } = {}) {
  if (!f.fine) return
  f.sides((s) => {
    rod(f, [[s * (x - stem), y, z], [s * x, y, z]], 0.007, M.black, 6)
    f.box(s * x, y, z, 0.05, 0.03, 0.036, mat, { r: 0.011 })
  })
}
// Béquille latérale déployée, côté gauche, pied au sol malgré l'inclinaison.
function stand(f, y, z, lean) {
  const x = -0.13 - y * 0.35
  rod(f, [[-0.09, y, z], [x, 0.016 + x * tan(lean) * -1, z + 0.05]], 0.011, M.iron, 6)
  if (f.fine) f.box(x, 0.012 - x * tan(lean), z + 0.055, 0.045, 0.01, 0.07, M.iron, { r: 0.003 })
}
// Ligne d'échappement et silencieux à embouts.
function exhaust(f, heads, { x = 0.15, can = [], r = 0.02, fat = 0.05, mat = M.chrome, body = M.steel } = {}) {
  if (f.fine) for (const path of heads) pipe(f, path, r, mat, 6, 4)
  if (!can.length) return
  const [a, b] = can
  const at = (t) => a.map((v, i) => v + (b[i] - v) * t)
  rod(f, f.fine ? [at(-0.02), at(0.1), at(0.16), at(0.9), at(0.97), at(1)] : [a, b], f.fine ? [r, fat * 0.72, fat, fat, fat * 0.84, fat * 0.72] : fat, body, f.fine ? 11 : 4, true)
  if (f.fine) rod(f, [at(0.93), at(1.02)], fat * 0.45, M.seal, 10, true)
}
// Chaîne : deux brins et leurs plaquettes autour du pignon.
function chain(f, x, a, b, ra, rb) {
  if (!f.fine) return
  const list = []
  for (const s of [-1, 1]) {
    const p = [x, a[0] + s * ra, a[1]],
      q = [x, b[0] + s * rb, b[1]]
    const d = Math.hypot(q[1] - p[1], q[2] - p[2]),
      u = [0, (q[1] - p[1]) / d, (q[2] - p[2]) / d],
      k = Math.round(d / 0.058)
    for (let i = 0; i < k; i++) list.push([p.map((v, j) => v + u[j] * (i + 0.5) * (d / k) - (j ? 0 : 0.006)), u.map((v) => (v * d) / k / 2.5), [0, -u[2] * 0.0065, u[1] * 0.0065], [0.012, 0, 0]])
  }
  studs(f, list, M.iron, 1)
  coin(f, x, ...a, ra, 0.008, M.steel, 14)
}
const swing = (f, x, a, b, h = 0.03, w = 0.03, mat = M.black) =>
  !f.fine ? f.box(0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, x * 2, h * 1.6, b[1] - a[1], mat, { pitch: Math.atan2(a[0] - b[0], b[1] - a[1]) }) :
  f.sides((s) => skin(f, [[a[0], a[1], w / 2, h], [(a[0] + b[0]) / 2 + 0.012, (a[1] + b[1]) / 2, w / 2, h * 1.05], [b[0], b[1], w / 2, h * 0.75], [b[0], b[1] + 0.05, w / 2, h * 0.5]], mat, { x: s * x, n: 8, m: 2, p: 5 }))
// Feu, clignotants et plaque sous la selle.
function rear(f, y, z, o, { w = 0.06, drop = 0.16, out = 0.13, mud = true } = {}) {
  skin(f, [[y, z - 0.03, w, 0.022], [y, z, w, 0.022], [y, z + 0.016, w * 0.7, 0.012]], M.tail, { n: 10, m: 2, flat: true, p: 4 })
  winkers(f, out, y - 0.05, z - 0.03, { stem: out - 0.03 })
  if (mud) skin(f, [[y - 0.02, z - 0.07, 0.05, 0.008], [y - drop * 0.6, z - 0.01, 0.06, 0.008], [y - drop - 0.07, z + 0.045, 0.06, 0.006]], M.black, { blade: true, n: 8 })
  tag(f, 0, y - drop, z + 0.05, o, -0.3)
}

// Moteurs. Origine : centre du carter, [y, z].
function crankcase(f, y, z, { l = 0.4, h = 0.24, w = 0.3, mat = cast, cover = alu, cog = true } = {}) {
  const poly = [[-l * 0.5, -h * 0.1], [-l * 0.42, h * 0.36], [-l * 0.12, h * 0.5], [l * 0.3, h * 0.44], [l * 0.5, h * 0.12], [l * 0.46, -h * 0.26], [l * 0.16, -h * 0.5], [-l * 0.3, -h * 0.5], [-l * 0.48, -h * 0.34]].map(([a, b]) => [z + a, y + b])
  slab(f, poly, -w / 2, w / 2, mat, { bevel: 0.028 })
  if (!f.fine) return
  f.sides((s) => {
    const r = h * 0.36
    drum(f, s * (w / 2 - 0.004), y - h * 0.02, z + (s > 0 ? l * 0.1 : -l * 0.18), [[r, 0], [r, 0.024], [r * 0.9, 0.035], [r * 0.45, 0.038], [0.002, 0.045]].map(([a, b]) => [a, b * s]), cover, 14)
    bolts(f, s * (w / 2 + 0.018), y - h * 0.02, z + (s > 0 ? l * 0.1 : -l * 0.18), r * 1.04, 5, 0.006, M.steel, s)
    drum(f, s * (w / 2 - 0.004), y + h * 0.04, z + (s > 0 ? -l * 0.28 : l * 0.26), [[r * 0.6, 0], [r * 0.6, 0.02], [r * 0.5, 0.028], [0.002, 0.03]].map(([a, b]) => [a, b * s]), cog ? cover : mat, 12)
  })
}
const barrel = (f, y, z, tilt, { w, d, h, k = 7, head = 0.07, mat = alu, cap = alu }) =>
  f.at(0, y, z, () => {
    finned(f, w, d, h, k, mat)
    f.at(0, h, 0, () => finned(f, w * 1.06, d * 1.08, head, 2, cap, 0.012))
    skin(f, [[h + head + 0.012, -d * 0.52, w * 0.3, 0.02], [h + head + 0.016, -d * 0.4, w * 0.44, 0.03], [h + head + 0.016, d * 0.4, w * 0.44, 0.03], [h + head + 0.012, d * 0.52, w * 0.3, 0.02]], cap, { n: 10, m: 2, p: 4 })
  }, { pitch: -tilt })
const radiator = (f, y, z, w, h, pitch = -0.3) =>
  f.at(0, y, z, () => {
    f.box(0, 0, 0, w, h, 0.035, M.iron, { r: 0.008 })
    if (f.fine) for (let i = 0; i < 9; i++) f.box(0, (i / 8 - 0.5) * h * 0.84, -0.018, w * 0.86, 0.006, 0.006, M.black, { r: 0 })
  }, { pitch })
const pegs = (f, x, y, z, mat = M.iron) => {
  if (!f.fine) return
  f.sides((s) => {
    rod(f, [[s * (x - 0.07), y, z], [s * (x + 0.05), y + 0.004, z + 0.01]], 0.011, M.black, 6)
    rod(f, [[s * (x - 0.05), y + 0.01, z], [s * (x - 0.01), y - 0.005, z - (s < 0 ? 0.15 : 0.14)], [s * (x + 0.03), y - 0.002, z - 0.15]], 0.006, mat, 5)
  })
}
const airbox = (f, z0, z1, y0, y1, w = 0.1) => slab(f, [[z0, y0 + 0.06], [z0 - 0.02, y1], [z1, y1 + 0.02], [z1 + 0.03, y1 - 0.06], [z0 + 0.1, y0]], -w, w, M.black, { bevel: 0.025 })
const gauges = (f, y, z, pitch = 0.6) =>
  f.fine && f.at(0, y, z, () => {
    f.box(0, 0, 0, 0.17, 0.085, 0.03, M.black, { r: 0.012 })
    f.box(0, 0, 0.016, 0.14, 0.06, 0.004, M.housing, { r: 0 })
  }, { pitch: -pitch })
const paintOf = (o) => o.coat ?? M.paint

// Roadster et sportive : cadre périmétrique, moteur en ligne incliné, fourche inversée.
function street(f, o) {
  const { E, R } = o,
    rr = o.rear ?? R + 0.012,
    sport = o.kind === 'sportbike',
    coat = paintOf(o)
  const rake = sport ? 0.415 : 0.43,
    up = sport ? 0.84 : 0.92,
    hz = (up - 0.08 - R) * tan(rake) + 0.035,
    w0 = o.tyre ?? 0.12
  steered(f, up - 0.08, hz, rake, 0.2, () => {
    wheel(f, 0, R, w0, { rotor: 0.155, arms: 5 })
    const at = fork(f, R, rake, up, w0 / 2 + 0.048, { leg: sport ? gold : M.iron })
    skin(f, arc(R, 0, R + 0.028, 0.62, 2.55, 6).map(([y, z], i) => [y, z, [0.03, 0.062, 0.072, 0.074, 0.072, 0.064, 0.045][i], 0.005]), coat, { blade: true, arch: 0.04, n: 10, m: 2 })
    f.sides((s) => skin(f, [[R + 0.25, -0.03, 0.005, 0.05], [R + 0.12, 0.035, 0.006, 0.035], [R + 0.03, 0.03, 0.005, 0.014]], coat, { x: s * (w0 / 2 + 0.022), n: 8 }))
    if (sport) {
      f.sides((s) => rod(f, [[s * 0.11, up + 0.005, at(up)], [s * 0.2, up - 0.005, at(up) + 0.03], [s * 0.33, up - 0.045, at(up) + 0.12]], [0.014, 0.0115, 0.0115], M.black, 8, true))
      bars(f, up - 0.01, at(up) + 0.01, 0.33, { rise: 0.01, low: 0.035, pull: 0.11, mirrors: 0, clamp: false })
    } else {
      bars(f, up + 0.075, at(up) + 0.02, o.wide ?? 0.37, { rise: 0.03, pull: 0.1, mirrors: 0.13 })
      gauges(f, up + 0.08, at(up) - 0.05)
      // Optique triangulaire et sa casquette peinte.
      skin(f, [[up - 0.02, at(up) - 0.06, 0.1, 0.085, 0.11], [up - 0.05, at(up) - 0.12, 0.098, 0.075, 0.1], [up - 0.08, at(up) - 0.17, 0.07, 0.045, 0.07], [up - 0.085, at(up) - 0.185, 0.05, 0.03, 0.05]], M.black, { flat: true, n: 14, m: 2, p: 3 })
      skin(f, [[up - 0.06, at(up) - 0.15, 0.084, 0.05, 0.065], [up - 0.068, at(up) - 0.19, 0.07, 0.036, 0.052], [up - 0.072, at(up) - 0.203, 0.035, 0.016, 0.025]], M.lamp, { flat: true, n: 14, m: 2, p: 3 })
      skin(f, [[up + 0.1, at(up) - 0.04, 0.09, 0.006], [up + 0.055, at(up) - 0.1, 0.1, 0.006], [up + 0.005, at(up) - 0.17, 0.075, 0.005]], coat, { blade: true, arch: 0.035, n: 10 })
      winkers(f, 0.2, up - 0.1, at(up) - 0.06, { stem: 0.1 })
    }
  })
  wheel(f, E, rr, sport ? 0.19 : 0.18, { rotor: 0.11, both: false, arms: 5, cog: 0.1, ratio: 0.55, hub: 0.07 })
  // Poutres du cadre, de la colonne au pivot de bras.
  const pv = [0.42, E * 0.625]
  airbox(f, E * 0.5, E * 0.74, 0.5, (o.seat ?? 0.8) - 0.1)
  f.sides((s) => skin(f, [[up - 0.08, hz + 0.02, 0.014, 0.035], [0.73, hz + 0.17, 0.018, 0.042], [0.61, E * 0.5, 0.018, 0.04], [0.47, E * 0.6, 0.018, 0.045], [0.35, E * 0.63, 0.014, 0.035]], cast, { x: s * 0.125, n: 8, p: 5 }))
  rod(f, [[0, up - 0.02, hz + 0.02], [0, up - 0.18, hz - 0.05]], 0.034, M.iron, 10)
  swing(f, 0.115, pv, [rr, E], 0.036, 0.03, sport ? M.alloy : M.black)
  shock(f, [0.03, 0.66, E * 0.58], [0.03, 0.44, E * 0.66], 0.032, M.red)
  crankcase(f, 0.37, E * 0.43, { l: 0.44, h: 0.26, w: 0.29, cover: burnt })
  barrel(f, 0.46, E * 0.38, 0.42, { w: 0.3, d: 0.15, h: 0.09, k: 3, head: 0.06, mat: cast, cap: M.iron })
  radiator(f, 0.56, hz + 0.055, 0.29, 0.25)
  slab(f, [[E * 0.3, 0.22], [E * 0.34, 0.16], [E * 0.58, 0.15], [E * 0.6, 0.25]], -0.1, 0.1, M.black, { bevel: 0.03 })
  const hx = [-0.1, -0.035, 0.035, 0.1]
  exhaust(f, (f.fine ? hx : [0]).map((x) => [[x, 0.53, hz + 0.16], [x, 0.44, hz + 0.045], [x * 0.9, 0.26, hz + 0.05], [x * 0.5 + 0.03, 0.18, E * 0.36], [0.07, 0.17, E * 0.52]]), { r: 0.018, mat: burnt })
  const can = sport ? [[0.15, 0.27, E * 0.68], [0.17, 0.45, E + 0.14]] : [[0.14, 0.22, E * 0.63], [0.155, 0.34, E + 0.02]]
  exhaust(f, [[[0.06, 0.17, E * 0.48], [0.11, 0.18, E * 0.58], can[0]]], { r: 0.024, fat: 0.052, can, mat: burnt, body: sport ? burnt : M.iron })
  chain(f, -0.1, [0.4, E * 0.57], [rr, E], 0.032, 0.1)
  // Réservoir : épaules larges, creux des genoux, pointe sous la selle.
  const top = sport ? 0.86 : 0.93
  skin(f, [[top - 0.07, hz + 0.01, 0.06, 0.03, 0.06], [top - 0.02, hz + 0.07, 0.125, 0.06, 0.09], [top - 0.01, hz + 0.18, 0.158, 0.075, 0.12], [top - 0.04, hz + 0.31, 0.142, 0.07, 0.12], [top - 0.085, hz + 0.42, 0.095, 0.045, 0.09], [top - 0.12, hz + 0.5, 0.075, 0.02, 0.06]], coat, { flat: true, n: 16, p: 2.7 })
  f.turn(0, top + 0.056, hz + 0.16, [[0.036, 0], [0.036, 0.008], [0.028, 0.012]], M.iron, 14)
  const s0 = hz + 0.4,
    sy = o.seat ?? 0.8
  skin(f, [[sy + 0.0, s0, 0.07, 0.03, 0.05], [sy - 0.018, s0 + 0.09, 0.11, 0.035, 0.05], [sy - 0.018, s0 + 0.24, 0.145, 0.035, 0.05], [sy + 0.01, s0 + 0.34, 0.135, 0.035, 0.05]], M.leather, { flat: true, p: 3.4, n: 14, arch: 0.012 })
  const hump = sport ? 0.1 : 0.06
  skin(f, [[sy + 0.03, s0 + 0.32, 0.1, 0.035, 0.03], [sy + hump, s0 + 0.4, 0.105, 0.03, 0.04], [sy + hump + 0.025, s0 + 0.58, 0.08, 0.025, 0.035]], M.leather, { flat: true, p: 3.4, n: 12, arch: 0.01 })
  skin(f, [[sy - 0.07, s0 + 0.04, 0.085, 0.04, 0.05], [sy - 0.05, s0 + 0.25, 0.125, 0.04, 0.05], [sy + 0.0, s0 + 0.42, 0.115, 0.045, 0.055], [sy + hump - 0.02, s0 + 0.6, 0.078, 0.035, 0.035], [sy + hump + 0.0, s0 + 0.7, 0.045, 0.018, 0.018]], coat, { flat: true, p: 3, n: 14 })
  rear(f, sy + hump - 0.035, s0 + 0.69, o, { w: 0.045, drop: 0.19 })
  pegs(f, 0.17, 0.33, E * 0.66)
  if (sport) {
    // Carénage : coquille avant, flancs et sabot, puis bulle.
    skin(f, [[0.79, -0.06, 0.03, 0.02, 0.03], [0.8, 0.0, 0.12, 0.05, 0.09], [0.82, 0.08, 0.175, 0.075, 0.14], [0.83, 0.2, 0.2, 0.07, 0.2], [0.8, 0.3, 0.2, 0.05, 0.22]], coat, { flat: true, n: 16, p: 2.6 })
    // Flancs moulés autour du moteur, prise d'air sombre et ouïes.
    const shell = skin(f, [[0.57, 0.345, 0.125, 0.2, 0.24], [0.54, 0.42, 0.18, 0.25, 0.34], [0.46, 0.56, 0.196, 0.24, 0.29], [0.34, 0.72, 0.172, 0.16, 0.19], [0.25, 0.88, 0.11, 0.08, 0.1], [0.21, 0.97, 0.05, 0.03, 0.045]], coat, { flat: true, n: 16, p: 3.4 })
    f.box(0, 0.5, 0.349, 0.22, 0.34, 0.012, M.seal, { r: 0 })
    for (const a of ['x+', 'x-']) {
      f.decal(shell, a, [[0.43, 0.69], [0.5, 0.69], [0.82, 0.2], [0.72, 0.2]], M.white, 0.002)
      if (f.fine) for (const d of [0, 0.05]) f.decal(shell, a, [[0.4 + d, 0.46], [0.43 + d, 0.46], [0.53 + d, 0.3], [0.5 + d, 0.3]], M.seal, 0.003)
    }
    f.sides((s) => {
      skin(f, [[0.79, 0.0, 0.028, 0.018], [0.805, -0.02, 0.04, 0.02], [0.8, -0.045, 0.022, 0.012]], M.lamp, { x: s * 0.075, n: 10, flat: true })
      const b = [s * 0.34, 0.97, 0.19]
      pipe(f, [[s * 0.15, 0.88, 0.1], [s * 0.25, 0.94, 0.13], b], 0.009, M.black, 6, 2)
      f.ball(...b, 0.075, 0.042, 0.03, coat, 10)
      f.ball(b[0], b[1], b[2] + 0.014, 0.066, 0.035, 0.02, M.chrome, 12)
    })
    skin(f, [[0.84, 0.01, 0.07, 0.004], [0.93, 0.08, 0.115, 0.004], [1.0, 0.17, 0.125, 0.004], [1.03, 0.25, 0.1, 0.004]], M.film, { blade: true, arch: 0.07, n: 12 })
    winkers(f, 0.215, 0.72, 0.2, { stem: 0.03 })
  }
  return 0.42
}

// Classique à cadre tubulaire : petite cylindrée, utilitaire, side-car.
function classic(f, o) {
  const { E, R } = o,
    rr = o.rear ?? R,
    tw = o.tyre ?? 0.09,
    coat = paintOf(o)
  const rake = 0.47,
    up = o.head ?? 0.86,
    hz = (up - 0.08 - R) * tan(rake) + 0.03,
    boxer = !!o.boxer
  steered(f, up - 0.08, hz, rake, o.twin || o.extra ? 0 : 0.22, () => {
    wheel(f, 0, R, tw, { style: 'wire', rim: M.chrome, rotor: o.twin || boxer ? 0 : 0.12, both: false, spokes: 28 })
    const at = fork(f, R, rake, up, tw / 2 + 0.05, { type: boxer ? 'gaiter' : 'classic', r: 0.021, caliper: !o.twin && !boxer, yoke: M.alloy })
    if (o.twin || boxer) coin(f, 0.02, R, 0, 0.085, 0.07, M.alloy, 20)
    skin(f, arc(R, 0, R + 0.03, 0.42, 3.0, 8).map(([y, z]) => [y, z, tw * 0.62 + 0.014, 0.0035]), boxer ? coat : M.chrome, { blade: true, arch: 0.032, n: 10, m: 2 })
    if (f.fine) f.sides((s) => wires(f, [[[s * (tw / 2 + 0.025), R, 0], [s * (tw / 2 + 0.012), ...arc(R, 0, R + 0.02, 2.55, 2.6, 1)[0]]]], 0.004, M.steel))
    bars(f, up + 0.05, at(up) + 0.01, o.wide ?? 0.36, { rise: 0.075, pull: 0.15, mirrors: 0.12, mat: M.chrome })
    lamp(f, 0, up - 0.05, at(up) - 0.1, 0.085, boxer ? coat : M.chrome)
    f.sides((s) => {
      rod(f, [[s * (tw / 2 + 0.05), up - 0.05, at(up) - 0.01], [s * 0.088, up - 0.05, at(up) - 0.1]], 0.01, M.black, 6)
      axial(f, s * 0.045, up + 0.045, at(up) - 0.045, [[0.032, -0.03], [0.038, 0.02], [0.02, 0.05]].map(([a, b]) => [a, -b]), M.black, 12, -0.7)
    })
    winkers(f, 0.17, up - 0.05, at(up) - 0.06, { stem: 0.08 })
  })
  const seat = o.seat ?? 0.78
  const pv = [0.34, E * 0.64]
  // Berceau simple : poutre supérieure, tube descendant, platine et boucle.
  pipe(f, [[0, up - 0.04, hz], [0, up - 0.13, hz + 0.14], [0, seat - 0.14, E * 0.52], [0, seat - 0.2, E * 0.62]], 0.02, M.black, 7, 4)
  pipe(f, [[0, up - 0.14, hz - 0.02], [0, 0.44, hz + 0.1], [0, 0.2, E * 0.34], [0, 0.17, E * 0.5], [0, 0.24, E * 0.64]], 0.018, M.black, 7, 4)
  f.sides((s) => {
    pipe(f, [[s * 0.05, pv[0], pv[1]], [s * 0.07, 0.5, E * 0.67], [s * 0.1, seat - 0.11, E * 0.78], [s * 0.1, seat - 0.08, E * 1.06]], 0.0125, M.black, 6, 4)
    if (!o.twin) shock(f, [s * (tw / 2 + 0.085), seat - 0.1, E * 0.86], [s * (tw / 2 + 0.08), rr + 0.05, E * 0.985], 0.029, M.chrome)
  })
  if (!o.twin) {
    swing(f, tw / 2 + 0.05, pv, [rr, E], 0.018, 0.022)
    wheel(f, E, rr, tw * 1.15, { style: 'wire', rim: M.chrome, spokes: 28, cog: 0.1 })
    coin(f, 0.03, rr, E, 0.08, 0.08, M.alloy, 20)
    chain(f, -0.085, [0.36, E * 0.56], [rr, E], 0.03, 0.095)
    if (f.fine) slab(f, [[E * 0.6, 0.43], [E * 0.97, rr + 0.11], [E + 0.06, rr + 0.1], [E + 0.06, rr + 0.075], [E * 0.97, rr + 0.075], [E * 0.6, 0.4]], -0.1, -0.075, M.black)
    skin(f, arc(rr, E, rr + 0.045, 0.6, 2.75, 8).map(([y, z]) => [y, z, tw * 0.75 + 0.02, 0.0035]), boxer ? coat : M.chrome, { blade: true, arch: 0.035, n: 10, m: 2 })
    rear(f, rr + sin(2.3) * (rr + 0.06), E - cos(2.3) * (rr + 0.08), o, { w: 0.045, drop: 0.16, mud: false })
  }
  const mz = E * 0.42
  airbox(f, E * 0.55, E * 0.76, 0.42, seat - 0.1, 0.085)
  if (boxer) {
    // Flat-twin : deux cylindres à ailettes dépassent de chaque côté.
    crankcase(f, 0.36, mz, { l: 0.42, h: 0.28, w: 0.2, cover: cast })
    f.sides((s) => {
      f.at(s * 0.1, 0.38, mz - 0.07 * s * 0.3 - 0.03, () => {
        finned(f, 0.15, 0.15, 0.13, 7, alu)
        f.at(0, 0.13, 0, () => finned(f, 0.16, 0.16, 0.05, 2, alu, 0.01))
        f.at(0, 0.18, 0, () => skin(f, [[0.012, -0.075, 0.03, 0.02], [0.02, -0.05, 0.055, 0.03], [0.02, 0.05, 0.055, 0.03], [0.012, 0.075, 0.03, 0.02]], M.alloy, { n: 10 }))
      }, { roll: (-s * PI) / 2 })
      exhaust(f, [[[s * 0.25, 0.37, mz - 0.12], [s * 0.24, 0.25, mz - 0.19], [s * 0.17, 0.19, mz - 0.03], [s * 0.15, 0.2, mz + 0.25]]], { r: 0.019, fat: 0.042, can: [[s * 0.15, 0.2, mz + 0.24], [s * 0.15, 0.27, E + 0.2]], body: M.chrome })
      rod(f, [[s * 0.1, 0.5, mz + 0.14], [s * 0.19, 0.45, mz + 0.02]], 0.026, M.iron, 8)
    })
  } else {
    crankcase(f, 0.31, mz + 0.03, { l: 0.36, h: 0.2, w: 0.2 })
    barrel(f, 0.39, mz - 0.04, 0.2, { w: 0.155, d: 0.165, h: 0.105, k: 6, head: 0.05 })
    rod(f, [[0.02, 0.54, mz + 0.05], [0.02, 0.53, mz + 0.15]], 0.026, M.iron, 8)
    exhaust(f, [[[0.02, 0.51, mz - 0.12], [0.05, 0.47, mz - 0.25], [0.11, 0.27, mz - 0.23], [0.14, 0.2, mz - 0.02], [0.145, 0.22, E * 0.68]]], { r: 0.018, fat: 0.04, can: [[0.145, 0.22, E * 0.66], [0.15, 0.3, E + (o.twin ? -0.15 : 0.22)]], body: M.chrome })
  }
  // Réservoir en goutte, liseré, bouchon ; caches latéraux ; selle longue.
  const t0 = hz + 0.03,
    l = E * 0.36
  const tank = [[up - 0.055, t0, 0.05, 0.035, 0.05], [up - 0.025, t0 + l * 0.16, 0.105, 0.055, 0.085], [up - 0.03, t0 + l * 0.45, 0.128, 0.065, 0.1], [up - 0.055, t0 + l * 0.75, 0.105, 0.055, 0.085], [up - 0.085, t0 + l, 0.06, 0.03, 0.05]]
  skin(f, tank, coat, { flat: true, n: 16, p: 2.5 })
  if (f.fine) f.sides((s) => skin(f, [[up - 0.05, t0 + l * 0.2, 0.004, 0.03], [up - 0.055, t0 + l * 0.45, 0.005, 0.045], [up - 0.07, t0 + l * 0.72, 0.004, 0.03]], M.black, { x: s * 0.124, n: 8 }))
  f.turn(0, up + 0.032, t0 + l * 0.4, [[0.03, 0], [0.03, 0.01], [0.02, 0.016]], M.chrome, 14)
  const s0 = t0 + l - 0.04,
    s1 = o.solo ? s0 + 0.34 : boxer ? s0 + 0.66 : E + 0.1
  skin(f, [[seat - 0.01, s0, 0.06, 0.025, 0.04], [seat - 0.02, s0 + 0.1, 0.115, 0.035, 0.05], [seat - 0.015, s0 + (s1 - s0) * 0.45, 0.135, 0.035, 0.05], [seat + 0.01, s0 + (s1 - s0) * 0.62, 0.125, 0.035, 0.05], [seat + 0.01, s1 - 0.05, 0.11, 0.035, 0.05], [seat + 0.005, s1, 0.08, 0.02, 0.035]], M.leather, { flat: true, p: 3.6, n: 14, arch: 0.008 })
  f.sides((s) => skin(f, [[seat - 0.17, E * 0.58, 0.008, 0.06], [seat - 0.18, E * 0.66, 0.02, 0.085], [seat - 0.17, E * 0.77, 0.012, 0.06]], coat, { x: s * 0.095, n: 10, p: 3 }))
  pegs(f, 0.16, 0.25, E * 0.55)
  if (!o.twin && f.fine) pipe(f, [[-0.1, seat - 0.06, E * 0.94], [-0.11, seat + 0.02, E + 0.13], [0.11, seat + 0.02, E + 0.13], [0.1, seat - 0.06, E * 0.94]], 0.009, M.chrome, 6, 4)
  return 0.24
}

// Trail et routière : bec ou carénage haut, bulle, valises sur supports.
function tourer(f, o) {
  const { E, R } = o,
    rr = o.rear ?? R + 0.012,
    trail = o.kind === 'trail',
    coat = paintOf(o)
  const rake = trail ? 0.45 : 0.43,
    up = trail ? 1.0 : 0.92,
    hz = (up - 0.08 - R) * tan(rake) + 0.035,
    tw = o.tyre ?? 0.12
  steered(f, up - 0.08, hz, rake, 0.16, () => {
    wheel(f, 0, R, tw, trail ? { style: 'wire', tread: 'block', rim: M.iron, rotor: 0.15, spokes: 28 } : { rotor: 0.155, both: false })
    const at = fork(f, R, rake, up, tw / 2 + 0.05, { leg: trail ? gold : M.black, r: 0.028 })
    skin(f, arc(R, 0, R + 0.032, 0.75, 2.6, 6).map(([y, z], i) => [y, z, [0.03, 0.06, 0.07, 0.072, 0.07, 0.064, 0.05][i], 0.005]), trail ? M.black : coat, { blade: true, arch: 0.04, n: 10, m: 2 })
    bars(f, up + 0.1, at(up) + 0.04, o.wide ?? 0.4, { rise: 0.055, pull: 0.12, mirrors: trail ? 0.15 : 0.12, guard: trail })
    gauges(f, up + 0.1, at(up) - 0.06)
  })
  wheel(f, E, rr, 0.165, trail ? { style: 'wire', tread: 'block', rim: M.iron, rotor: 0.11, both: false, cog: 0.1, ratio: 0.66, spokes: 28 } : { rotor: 0.12, both: false, ratio: 0.58, hub: 0.07 })
  const pv = [0.43, E * 0.62]
  // Treillis tubulaire
  f.sides((s) => {
    for (const p of [
      [[0.05, up - 0.05, hz], [0.11, up - 0.16, hz + 0.25], [0.11, 0.68, E * 0.52], [0.1, pv[0], pv[1]]],
      [[0.05, up - 0.16, hz - 0.04], [0.12, 0.6, hz + 0.14], [0.11, 0.5, E * 0.45], [0.1, pv[0], pv[1]]],
      [[0.11, 0.68, E * 0.52], [0.11, 0.76, E * 0.7], [0.1, 0.84, E * 1.02]],
    ])
      pipe(f, p.map(([x, y, z]) => [s * x, y, z]), 0.015, M.iron, 6, 4)
  })
  rod(f, [[0, up - 0.02, hz + 0.02], [0, up - 0.19, hz - 0.05]], 0.034, M.iron, 10)
  swing(f, 0.11, pv, [rr, E], 0.034, 0.03)
  shock(f, [0.03, 0.68, E * 0.6], [0.03, 0.46, E * 0.67], 0.034, M.yellow)
  crankcase(f, 0.42, E * 0.43, { l: 0.44, h: 0.27, w: 0.29, cover: alu })
  barrel(f, 0.52, E * 0.38, 0.3, { w: 0.26, d: 0.15, h: 0.1, k: 4, head: 0.07, mat: cast, cap: M.iron })
  radiator(f, 0.64, hz + 0.06, 0.28, 0.24)
  skin(f, [[0.3, hz + 0.06, 0.1, 0.008], [0.2, hz + 0.18, 0.125, 0.008], [0.19, E * 0.56, 0.12, 0.008]], M.alloy, { blade: true, arch: -0.07, n: 10 })
  const can = [[0.16, 0.34, E * 0.68], [0.19, trail ? 0.58 : 0.42, E + 0.2]]
  exhaust(f, [[[0.06, 0.6, hz + 0.18], [0.08, 0.52, hz + 0.07], [0.1, 0.3, hz + 0.1], [0.12, 0.25, E * 0.45], can[0]], [[-0.06, 0.6, hz + 0.18], [-0.07, 0.5, hz + 0.07], [-0.05, 0.28, hz + 0.13], [0.08, 0.24, E * 0.42]]], { r: 0.021, fat: 0.056, can, mat: burnt, body: M.steel })
  chain(f, -0.1, [0.42, E * 0.57], [rr, E], 0.032, 0.1)
  // Réservoir volumineux, flancs, bec et tête de fourche
  const top = up - 0.02,
    sy = o.seat ?? 0.85
  skin(f, [[top - 0.08, hz + 0.0, 0.07, 0.04, 0.08], [top - 0.03, hz + 0.08, 0.16, 0.07, 0.14], [top - 0.02, hz + 0.2, 0.185, 0.08, 0.17], [top - 0.05, hz + 0.34, 0.15, 0.07, 0.14], [sy - 0.01, hz + 0.47, 0.08, 0.035, 0.08]], coat, { flat: true, n: 16, p: 2.8 })
  f.turn(0, top + 0.05, hz + 0.18, [[0.036, 0], [0.036, 0.008], [0.028, 0.012]], M.iron, 14)
  airbox(f, E * 0.5, E * 0.74, 0.52, sy - 0.1)
  f.sides((s) => {
    if (trail) return skin(f, [[0.78, hz - 0.1, 0.006, 0.05, 0.05], [0.81, hz + 0.0, 0.026, 0.09, 0.11], [0.83, hz + 0.14, 0.03, 0.09, 0.15], [0.87, hz + 0.3, 0.014, 0.04, 0.07]], coat, { x: s * 0.165, flat: true, p: 2.8 })
    skin(f, [[0.84, 0.14, 0.02, 0.07, 0.14], [0.72, hz - 0.01, 0.034, 0.17, 0.24], [0.62, hz + 0.14, 0.034, 0.2, 0.32], [0.52, hz + 0.28, 0.026, 0.18, 0.24], [0.44, hz + 0.38, 0.01, 0.08, 0.1]], coat, { x: s * 0.2, flat: true, p: 2.8 })
  })
  if (trail) skin(f, [[0.96, hz - 0.02, 0.12, 0.03, 0.05], [0.915, 0.05, 0.1, 0.022, 0.04], [0.85, -0.1, 0.055, 0.012, 0.016], [0.8, -0.2, 0.02, 0.005]], coat, { arch: 0.02, n: 12 })
  const nose = trail ? 0.1 : 0.03
  skin(f, trail ? [[up + 0.0, nose - 0.02, 0.08, 0.045, 0.045], [up + 0.0, nose + 0.03, 0.125, 0.065, 0.08], [up + 0.02, nose + 0.12, 0.13, 0.075, 0.1], [up + 0.03, hz + 0.0, 0.1, 0.05, 0.08]] : [[up + 0.0, nose - 0.02, 0.06, 0.05, 0.06], [up + 0.01, nose + 0.03, 0.19, 0.08, 0.13], [up + 0.02, nose + 0.12, 0.235, 0.1, 0.16], [up + 0.02, hz + 0.02, 0.23, 0.08, 0.14]], coat, { flat: true, n: 16, p: 2.7 })
  f.sides((s) => skin(f, [[up + 0.005, nose + 0.01, 0.045, 0.03], [up + 0.005, nose - 0.012, 0.044, 0.028], [up + 0.0, nose - 0.03, 0.02, 0.012]], M.lamp, { x: s * 0.058, n: 12, flat: true, p: 2.8 }))
  skin(f, [[up + 0.07, nose + 0.05, 0.13, 0.004], [up + 0.18, nose + 0.11, 0.155, 0.004], [up + 0.29, nose + 0.18, 0.15, 0.004], [up + 0.38, nose + 0.22, 0.11, 0.004]], M.film, { blade: true, arch: 0.09, n: 12 })
  winkers(f, trail ? 0.23 : 0.245, up - 0.12, trail ? hz - 0.03 : 0.12, { stem: 0.04 })
  skin(f, [[sy + 0.0, hz + 0.42, 0.08, 0.03, 0.05], [sy - 0.02, hz + 0.54, 0.135, 0.04, 0.05], [sy - 0.015, hz + 0.7, 0.16, 0.04, 0.05], [sy + 0.035, hz + 0.8, 0.14, 0.04, 0.06], [sy + 0.045, hz + 1.04, 0.12, 0.035, 0.05]], M.leather, { flat: true, p: 3.6, n: 14, arch: 0.01 })
  skin(f, [[sy - 0.09, hz + 0.5, 0.11, 0.04, 0.05], [sy - 0.06, hz + 0.8, 0.13, 0.05, 0.05], [sy - 0.02, hz + 1.1, 0.07, 0.04, 0.04], [sy + 0.0, hz + 1.18, 0.03, 0.02, 0.02]], coat, { flat: true, n: 12, p: 3 })
  rear(f, sy - 0.03, E + 0.3, o, { drop: 0.2 })
  pegs(f, 0.18, 0.36, E * 0.64)
  // Supports et valises rigides à couvercle
  const box = o.caseMat ?? M.steel
  f.sides((s) => {
    pipe(f, [[s * 0.12, sy - 0.05, E - 0.18], [s * 0.2, sy - 0.08, E - 0.12], [s * 0.2, 0.52, E - 0.1], [s * 0.2, 0.52, E + 0.2], [s * 0.14, sy - 0.05, E + 0.22]], 0.009, M.black, 6, 2)
    const x = s * (trail ? 0.33 : 0.34)
    f.box(x, 0.62, E + 0.05, 0.22, 0.34, 0.44, box, { r: 0.03 })
    f.box(x, 0.8, E + 0.05, 0.226, 0.05, 0.446, trail ? M.iron : box, { r: 0.02 })
    if (f.fine) for (const z of [-0.12, 0.12]) f.box(x + s * 0.114, 0.76, E + 0.05 + z, 0.008, 0.07, 0.035, M.black, { r: 0.003 })
  })
  f.box(0, sy + 0.03, E + 0.19, 0.24, 0.03, 0.3, M.black, { r: 0.01 })
  f.sides((s) => rod(f, [[s * 0.09, sy + 0.03, E + 0.1], [s * 0.1, sy - 0.1, E - 0.05]], 0.011, M.black, 6))
  if (o.extra.includes('top')) {
    skin(f, [[sy + 0.045, E + 0.2, 0.17, 0.17], [sy + 0.17, E + 0.2, 0.205, 0.19], [sy + 0.3, E + 0.2, 0.2, 0.18], [sy + 0.345, E + 0.2, 0.15, 0.13]], M.black, { n: 16, p: 6, m: 2 })
    f.box(0, sy + 0.16, E + 0.392, 0.3, 0.03, 0.008, M.tail, { r: 0.003 })
  }
  if (o.extra.includes('siren')) {
    f.box(0, sy + 0.14, E + 0.2, 0.34, 0.2, 0.28, box, { r: 0.04 })
    rod(f, [[0.1, sy + 0.2, E + 0.34], [0.1, sy + 0.55, E + 0.36]], 0.011, M.chrome, 7)
    f.turn(0.1, sy + 0.54, E + 0.36, [[0.045, 0], [0.045, 0.06], [0.03, 0.085]], M.blue, 14)
    f.sides((s) => f.ball(s * 0.17, up - 0.05, 0.055, 0.036, 0.036, 0.03, M.blue, 10))
  }
  return 0.4
}

// Custom : bicylindre en V, fourche couchée, selle creusée, garde-boue enveloppants.
function cruiser(f, o) {
  const { E, R } = o,
    rr = o.rear ?? R,
    coat = paintOf(o)
  const rake = 0.56,
    up = 0.86,
    hz = (up - 0.08 - R) * tan(rake) + 0.03
  steered(f, up - 0.08, hz, rake, 0.2, () => {
    wheel(f, 0, R, 0.105, { style: 'wire', rim: M.chrome, rotor: 0.15, both: false, spokes: 40 })
    const at = fork(f, R, rake, up, 0.108, { type: 'classic', r: 0.027, yoke: M.chrome, leg: M.chrome })
    skin(f, arc(R, 0, R + 0.03, 0.62, 2.9, 7).map(([y, z]) => [y, z, 0.082, 0.004]), coat, { blade: true, arch: 0.05, n: 10, m: 2 })
    f.sides((s) => rod(f, [[s * 0.12, up - 0.11, at(up - 0.11) - 0.01], [s * 0.12, up + 0.0, at(up) - 0.01]], 0.033, M.chrome, 10, true))
    bars(f, up + 0.07, at(up) + 0.03, o.wide ?? 0.42, { rise: 0.15, pull: 0.2, mirrors: 0.1, r: 0.0125, mat: M.chrome })
    lamp(f, 0, up - 0.04, at(up) - 0.13, 0.095, M.chrome)
    winkers(f, 0.2, up - 0.08, at(up) - 0.05, { stem: 0.1 })
  })
  wheel(f, E, rr, 0.15, { style: 'wire', rim: M.chrome, rotor: 0.13, both: false, ratio: 0.72, spokes: 40, cog: 0.09 })
  skin(f, arc(rr, E, rr + 0.05, 0.55, 2.85, 7).map(([y, z]) => [y, z, 0.1, 0.004]), coat, { blade: true, arch: 0.06, n: 10, m: 2 })
  // Double berceau bas
  f.sides((s) => {
    pipe(f, [[s * 0.03, up - 0.12, hz - 0.03], [s * 0.1, 0.42, hz + 0.13], [s * 0.11, 0.17, hz + 0.26], [s * 0.11, 0.16, E * 0.66], [s * 0.11, 0.34, E * 0.73]], 0.0165, M.black, 7, 4)
    rod(f, [[s * 0.11, 0.3, E * 0.72], [s * 0.12, rr, E]], 0.017, M.black, 8)
    rod(f, [[s * 0.11, 0.56, E * 0.7], [s * 0.12, rr, E]], 0.015, M.black, 8)
    shock(f, [s * 0.135, 0.6, E * 0.84], [s * 0.135, rr + 0.03, E * 0.97], 0.03, M.chrome)
  })
  pipe(f, [[0, up - 0.06, hz], [0, 0.72, hz + 0.25], [0, 0.56, E * 0.7]], 0.021, M.black, 7, 4)
  rod(f, [[0, 0.56, E * 0.7], [0, 0.56, E * 0.86]], 0.07, M.black, 8, true)
  const mz = E * 0.45
  slab(f, [[mz - 0.2, 0.2], [mz - 0.22, 0.3], [mz - 0.1, 0.4], [mz + 0.1, 0.42], [mz + 0.27, 0.42], [mz + 0.33, 0.32], [mz + 0.28, 0.2], [mz + 0.05, 0.16]], -0.1, 0.1, alu, { bevel: 0.03 })
  coin(f, 0.115, 0.3, mz - 0.03, 0.1, 0.05, M.chrome, 24)
  bolts(f, 0.14, 0.3, mz - 0.03, 0.08, 6, 0.006)
  skin(f, [[0.3, mz - 0.14, 0.028, 0.07], [0.3, mz, 0.03, 0.095], [0.31, mz + 0.2, 0.03, 0.08], [0.31, mz + 0.27, 0.02, 0.05]], M.chrome, { x: -0.12, n: 12, p: 3 })
  for (const a of [-0.42, 0.37])
    f.at(0, 0.36, mz - 0.02, () => {
      f.turn(0, 0.03, 0, f.fine ? steps(0, 13, 13).map((i) => [i % 2 ? 0.066 : 0.084, (i >> 1) * 0.0245 + (i % 2) * 0.012]) : [[0.08, 0], [0.08, 0.17]], alu, 12, 20)
      f.at(0, 0.195, 0, () => finned(f, 0.15, 0.17, 0.06, 3, M.alloy, 0.01))
      skin(f, [[0.27, -0.08, 0.04, 0.02], [0.28, -0.05, 0.062, 0.035], [0.28, 0.05, 0.062, 0.035], [0.27, 0.08, 0.04, 0.02]], M.chrome, { n: 10, m: 2 })
      f.sides((s) => s > 0 && f.fine && wires(f, [[[0.088, 0, -0.02], [0.075, 0.2, -0.03]], [[0.088, 0, 0.02], [0.075, 0.2, 0.03]]], 0.006, M.chrome))
    }, { pitch: a })
  drum(f, 0.1, 0.55, mz - 0.02, [[0.05, 0], [0.085, 0.01], [0.09, 0.05], [0.075, 0.06], [0.002, 0.065]], M.chrome, 20)
  const end = E + 0.24
  exhaust(f, [[[0.08, 0.56, mz - 0.19], [0.13, 0.5, mz - 0.27], [0.16, 0.3, mz - 0.25], [0.165, 0.2, mz - 0.1], [0.165, 0.19, mz + 0.35]]], { r: 0.022, fat: 0.045, can: [[0.165, 0.19, mz + 0.3], [0.17, 0.22, end]], body: M.chrome })
  exhaust(f, [[[0.08, 0.56, mz + 0.15], [0.14, 0.52, mz + 0.2], [0.17, 0.38, mz + 0.18], [0.17, 0.3, mz + 0.3]]], { r: 0.022, fat: 0.045, can: [[0.17, 0.3, mz + 0.27], [0.172, 0.33, end - 0.02]], body: M.chrome })
  skin(f, [[up - 0.1, hz + 0.0, 0.05, 0.03, 0.05], [up - 0.05, hz + 0.08, 0.12, 0.06, 0.09], [up - 0.055, hz + 0.22, 0.165, 0.075, 0.12], [up - 0.1, hz + 0.38, 0.13, 0.055, 0.1], [up - 0.16, hz + 0.52, 0.065, 0.025, 0.05]], coat, { flat: true, n: 16, p: 2.3 })
  skin(f, [[up + 0.01, hz + 0.12, 0.03, 0.012], [up + 0.015, hz + 0.24, 0.045, 0.016], [up - 0.035, hz + 0.4, 0.02, 0.01]], M.chrome, { n: 10 })
  const sy = o.seat ?? 0.68,
    s0 = hz + 0.48
  skin(f, [[sy + 0.03, s0, 0.06, 0.02, 0.04], [sy - 0.02, s0 + 0.1, 0.14, 0.04, 0.05], [sy - 0.025, s0 + 0.24, 0.18, 0.045, 0.05], [sy + 0.06, s0 + 0.37, 0.15, 0.04, 0.09], [sy + 0.065, s0 + 0.45, 0.11, 0.035, 0.06], [sy + 0.06, s0 + 0.62, 0.1, 0.03, 0.05]], M.leather, { flat: true, p: 3, n: 16, arch: 0.014 })
  f.sides((s) => {
    rod(f, [[s * 0.1, 0.25, mz - 0.21], [s * 0.25, 0.26, mz - 0.23]], 0.016, M.chrome, 8)
    // Sacoches en cuir à rabat et sangles
    skin(f, [[0.4, E + 0.04, 0.05, 0.16], [0.46, E + 0.04, 0.075, 0.19], [0.62, E + 0.04, 0.075, 0.19], [0.66, E + 0.04, 0.05, 0.17]], M.leather, { x: s * 0.215, n: 12, p: 5, m: 2 })
    if (f.fine) for (const z of [-0.09, 0.09]) f.box(s * 0.293, 0.53, E + 0.04 + z, 0.006, 0.2, 0.024, M.black, { r: 0 })
    f.box(s * 0.25, 0.6, E + 0.04, 0.09, 0.1, 0.385, M.leather, { r: 0.02 })
  })
  rear(f, rr + 0.05 + sin(2.45) * (rr + 0.05), E - cos(2.45) * (rr + 0.07), o, { w: 0.05, drop: 0.16, mud: false })
  return 0.22
}

// Tout-terrain : garde-boue haut, plaques, ligne relevée, pneus à pavés.
function cross(f, o) {
  const { E, R } = o,
    rr = o.rear ?? R,
    coat = paintOf(o)
  const rake = 0.47,
    up = 0.99,
    hz = (up - 0.08 - R) * tan(rake) + 0.03
  steered(f, up - 0.08, hz, rake, 0.24, () => {
    wheel(f, 0, R, 0.085, { style: 'wire', tread: 'block', rim: M.black, rotor: 0.13, both: false, spokes: 28 })
    const at = fork(f, R, rake, up, 0.1, { leg: M.alloy, r: 0.027 })
    bars(f, up + 0.06, at(up) + 0.02, o.wide ?? 0.4, { rise: 0.09, pull: 0.07, mirrors: 0, guard: true })
    rod(f, [[-0.15, up + 0.13, at(up) + 0.03], [0.15, up + 0.13, at(up) + 0.03]], 0.017, M.yellow, 8, true)
    skin(f, [[0.79, 0.3, 0.05, 0.005], [0.84, 0.14, 0.075, 0.006], [0.85, -0.05, 0.08, 0.006], [0.8, -0.24, 0.06, 0.005], [0.77, -0.33, 0.03, 0.004]], coat, { blade: true, arch: 0.03, n: 10 })
    skin(f, [[0.84, at(0.84) - 0.07, 0.07, 0.008], [0.94, at(0.94) - 0.075, 0.1, 0.009], [1.06, at(1.06) - 0.085, 0.085, 0.008]], M.white, { blade: true, arch: -0.03, n: 10 })
  })
  wheel(f, E, rr, 0.115, { style: 'wire', tread: 'block', rim: M.black, rotor: 0.1, both: false, ratio: 0.72, spokes: 28, cog: 0.11 })
  const pv = [0.42, E * 0.62]
  f.sides((s) => {
    skin(f, [[up - 0.1, hz + 0.01, 0.012, 0.04], [0.74, hz + 0.22, 0.014, 0.04], [0.6, E * 0.56, 0.014, 0.035], [0.4, E * 0.62, 0.014, 0.032]], M.alloy, { x: s * 0.075, n: 8, p: 5 })
    pipe(f, [[s * 0.02, up - 0.16, hz - 0.03], [s * 0.045, 0.45, hz + 0.1], [s * 0.06, 0.27, E * 0.38], [s * 0.065, 0.25, E * 0.55], [s * 0.065, 0.38, E * 0.62]], 0.0145, M.alloy, 7, 3)
    rod(f, [[s * 0.06, 0.74, E * 0.5], [s * 0.05, 0.85, E * 0.9]], 0.011, M.alloy, 6)
  })
  swing(f, 0.085, pv, [rr, E], 0.03, 0.024, M.alloy)
  shock(f, [0, 0.72, E * 0.56], [0, 0.44, E * 0.64], 0.034, M.red)
  crankcase(f, 0.39, E * 0.44, { l: 0.34, h: 0.22, w: 0.19, cover: gold })
  barrel(f, 0.47, E * 0.4, 0.1, { w: 0.14, d: 0.16, h: 0.12, k: 5, head: 0.06, mat: cast, cap: M.iron })
  exhaust(f, [[[0.02, 0.62, hz + 0.16], [0.04, 0.54, hz + 0.05], [0.11, 0.46, hz + 0.12], [0.12, 0.6, E * 0.52], [0.11, 0.72, E * 0.68]]], { r: 0.02, fat: 0.048, can: [[0.11, 0.7, E * 0.66], [0.12, 0.82, E * 1.02]], body: M.alloy })
  chain(f, -0.075, [0.38, E * 0.56], [rr, E], 0.028, 0.11)
  f.sides((s) => {
    f.box(s * 0.1, 0.72, hz + 0.1, 0.085, 0.22, 0.04, M.iron, { r: 0.008, pitch: -0.25 })
    // Ouïes de réservoir et plaques latérales
    skin(f, [[0.78, hz - 0.03, 0.006, 0.08], [0.84, hz + 0.12, 0.016, 0.1], [0.87, hz + 0.3, 0.012, 0.055], [0.9, hz + 0.42, 0.006, 0.02]], coat, { x: s * 0.145, n: 10, p: 3 })
    skin(f, [[0.76, E * 0.62, 0.005, 0.1], [0.79, E * 0.8, 0.01, 0.09], [0.84, E * 1.0, 0.005, 0.03]], M.white, { x: s * 0.095, n: 10, p: 3 })
  })
  skin(f, [[up - 0.08, hz + 0.05, 0.05, 0.03, 0.05], [up - 0.05, hz + 0.16, 0.12, 0.05, 0.12], [up - 0.06, hz + 0.3, 0.09, 0.04, 0.12]], coat, { flat: true, n: 14 })
  const sy = (o.seat ?? 0.94) - 0.02
  skin(f, [[sy + 0.0, hz + 0.14, 0.05, 0.03, 0.03], [sy - 0.015, hz + 0.3, 0.075, 0.035, 0.05], [sy - 0.02, hz + 0.6, 0.085, 0.035, 0.05], [sy + 0.0, hz + 0.88, 0.07, 0.03, 0.04]], M.leather, { flat: true, p: 3.2, n: 12 })
  skin(f, [[sy - 0.07, hz + 0.55, 0.08, 0.005], [sy - 0.03, hz + 0.85, 0.085, 0.006], [sy - 0.01, hz + 1.08, 0.075, 0.006], [sy - 0.03, hz + 1.24, 0.045, 0.004]], coat, { blade: true, arch: 0.04, n: 10 })
  f.box(0, sy - 0.05, hz + 1.14, 0.06, 0.03, 0.03, M.tail, { r: 0.01 })
  pegs(f, 0.15, 0.38, E * 0.58)
  return 0.3
}

// Scooter : tablier, plancher plat, coque arrière, groupe oscillant.
function scooter(f, o) {
  const { E, R } = o,
    retro = o.style === 'retro',
    maxi = o.style === 'maxi',
    coat = paintOf(o),
    k = maxi ? 1.18 : 1
  const rake = 0.46,
    up = o.head ?? 0.84,
    hz = (up - 0.06 - R) * tan(rake) + 0.03,
    tw = o.tyre ?? 0.11,
    seat = o.seat ?? 0.78,
    bar = o.bar ?? 1.0
  steered(f, up - 0.06, hz, rake, 0.28, () => {
    wheel(f, 0, R, tw, retro ? { style: 'steel', rim: alu, seg: 28, ratio: 0.84 } : { ratio: 0.74, rotor: 0.1, both: false, arms: 5, seg: 26, rim: maxi ? M.black : M.iron })
    f.sides((s) => {
      const x = s * (tw / 2 + 0.035)
      rod(f, [[x, R, 0], [x, R + 0.24, 0.24 * tan(rake)], [s * 0.03, R + 0.36, 0.36 * tan(rake)]], [0.02, 0.021, 0.024], maxi ? M.alloy : M.iron, 8)
    })
    rod(f, [[0, R + 0.34, 0.34 * tan(rake)], [0, bar - 0.06, (bar - 0.06 - R) * tan(rake)]], f.fine ? [0.024, 0.055] : 0.04, M.black, 8)
    skin(f, arc(R + 0.01, 0, R + 0.035, 0.35, 2.75, 8).map(([y, z], i) => [y, z, [0.05, 0.075, 0.088, 0.092, 0.092, 0.09, 0.085, 0.075, 0.055][i] * k * (retro ? 1.08 : 1), 0.005]), coat, { blade: true, arch: retro ? 0.075 : 0.05, n: 14, m: 2 })
    const bz = (bar - R) * tan(rake)
    // Couvre-guidon, compteur, phare intégré
    skin(f, [[bar - 0.03, bz - 0.12, 0.07, 0.05, 0.06], [bar - 0.01, bz - 0.08, 0.1, 0.07, 0.085], [bar + 0.0, bz + 0.0, 0.12, 0.055, 0.08], [bar - 0.005, bz + 0.07, 0.1, 0.035, 0.05]], coat, { flat: true, n: 16 })
    f.sides((s) => skin(f, [[bar - 0.015, bz - 0.03, 0.09, 0.03], [bar - 0.005, bz + 0.03, 0.08, 0.03]], coat, { x: s * 0.13, n: 10, flat: true }))
    f.at(0, bar + 0.045, bz + 0.035, () => f.box(0, 0, 0, 0.13, 0.065, 0.02, M.housing, { r: 0.008 }), { pitch: -1.0 })
    bars(f, bar, bz + 0.02, o.wide ?? 0.33, { rise: 0.0, pull: 0.07, mirrors: 0.15, clamp: false })
    if (retro) {
      lamp(f, 0, bar - 0.02, bz - 0.12, 0.072, M.chrome)
    } else if (!maxi) {
      skin(f, [[bar - 0.025, bz - 0.1, 0.082, 0.045], [bar - 0.03, bz - 0.135, 0.07, 0.036], [bar - 0.034, bz - 0.148, 0.035, 0.018]], M.lamp, { flat: true, n: 14, p: 3, m: 2 })
    }
  })
  const fl = maxi ? 0.3 : 0.27,
    wide = (retro ? 0.21 : maxi ? 0.24 : 0.19)
  // Tablier : tôle galbée qui enveloppe les jambes, du plancher au guidon.
  skin(f, [[fl - 0.03, 0.43, wide * 0.78, 0.012], [fl + 0.06, 0.375, wide * 0.9, 0.014], [fl + 0.22, 0.345, wide, 0.015], [fl + 0.42, 0.35, wide * 1.0, 0.015], [up + 0.01, hz + 0.1, wide * 0.82, 0.013], [up + 0.085, hz + 0.13, wide * 0.42, 0.01]], coat, { blade: true, arch: maxi ? 0.12 : 0.07, n: 16 })
  // Face avant : nez en relief qui habille la colonne, grille et clignotants.
  const nw = maxi ? 0.165 : retro ? 0.1 : 0.125
  skin(f, [[R + 0.21, 0.27, nw * 0.5, 0.03, 0.09], [R + 0.29, 0.235, nw * 0.85, 0.055, 0.1], [(R + up) / 2 + 0.14, hz - 0.01, nw, 0.07, 0.1], [up - 0.05, hz + 0.03, nw * 0.9, 0.06, 0.08], [up + 0.05, hz + 0.1, nw * 0.5, 0.025, 0.04]], coat, { n: 16, p: 2.7, arch: 0.03 })
  if (retro) skin(f, [[R + 0.3, 0.19, 0.014, 0.012], [(R + up) / 2 + 0.14, hz - 0.075, 0.024, 0.012], [up + 0.0, hz + 0.01, 0.014, 0.01]], M.chrome, { n: 8 })
  if (f.fine && !retro) for (let i = 0; i < 3; i++) f.box(0, R + 0.31 + i * 0.028, 0.177 + i * 0.002, 0.11 + i * 0.012, 0.011, 0.02, M.seal, { r: 0 })
  f.sides((s) => skin(f, [[up - 0.17, hz + 0.045, 0.014, 0.01], [up - 0.11, hz + 0.05, 0.026, 0.016], [up - 0.05, hz + 0.075, 0.014, 0.01]], M.amber, { x: s * wide * 0.66, n: 8 }))
  // Dos du tablier, vide-poches, crochet
  f.box(0, fl + 0.3, 0.42, wide * 1.3, 0.4, 0.05, M.black, { r: 0.02, pitch: 0.06 })
  // Plancher et bas de caisse
  skin(f, [[fl - 0.035, 0.38, wide * 0.7, 0.03, 0.05], [fl - 0.04, 0.5, wide * 0.9, 0.035, 0.05], [fl - 0.04, E * 0.6, wide * 0.92, 0.035, 0.05], [fl - 0.02, E * 0.68, wide * 0.8, 0.03, 0.05]], coat, { flat: true, p: 4, n: 12 })
  if (f.fine) for (let i = -2; i <= 2; i++) f.box(i * 0.055 * k, fl + 0.002, E * 0.47, 0.028, 0.012, 0.26, M.black, { r: 0.003 })
  if (maxi) skin(f, [[fl + 0.06, 0.4, 0.07, 0.07, 0.09], [fl + 0.12, 0.62, 0.08, 0.07, 0.1], [fl + 0.22, 0.8, 0.1, 0.08, 0.1]], coat, { flat: true, p: 3, n: 12 })
  // Coque arrière : dessous de selle évasé, pincé vers le feu.
  const z0 = E * 0.58,
    z1 = E + (retro ? 0.2 : 0.3)
  const cw = (retro ? 0.165 : 0.15) * k
  skin(f, [[fl + 0.18, z0, cw * 0.72, seat - fl - 0.24, 0.18], [fl + 0.2, z0 + 0.05, cw * 0.9, seat - fl - 0.27, 0.19], [fl + 0.25, z0 + 0.2, cw * 1.16, seat - fl - 0.32, 0.17], [fl + 0.3, E - 0.06, cw * 1.2, seat - fl - 0.36, 0.13], [seat - 0.18, E + 0.14, cw * 0.95, 0.11, 0.1], [seat - 0.13, z1, cw * 0.5, 0.055, 0.045]], coat, { flat: true, n: 16, p: 2.9 })
  if (retro) {
    // Ailes rondes et joncs chromés
    f.sides((s) => {
      f.ball(s * 0.135, 0.46, E - 0.06, 0.09, 0.17, 0.27, coat, 18)
      if (f.fine) pipe(f, [[s * 0.205, 0.38, E - 0.26], [s * 0.229, 0.45, E - 0.06], [s * 0.205, 0.5, E + 0.13]], 0.005, M.chrome, 5, 4)
    })
  } else
    f.sides((s) => {
      skin(f, [[seat - 0.27, z0 + 0.14, 0.004, 0.02], [seat - 0.24, E - 0.08, 0.006, 0.035], [seat - 0.17, E + 0.18, 0.003, 0.012]], M.black, { x: s * cw * 1.17, n: 8 })
    })
  if (f.fine) pipe(f, [[wide * 0.9, up - 0.06, hz + 0.17], [wide * 1.02, fl + 0.3, 0.46], [wide * 0.9, fl + 0.02, 0.5]], 0.006, retro ? M.chrome : M.black, 5, 4)
  // Selle biplace à bourrelet
  skin(f, [[seat - 0.06, z0 - 0.035, 0.03, 0.008, 0.01], [seat - 0.045, z0 - 0.01, 0.09, 0.03, 0.03], [seat - 0.035, z0 + 0.06, 0.125 * k, 0.04, 0.04], [seat - 0.03, z0 + 0.24, 0.15 * k, 0.042, 0.045], [seat + 0.005, z0 + 0.38, 0.145 * k, 0.04, 0.06], [seat + 0.01, E + 0.06, 0.125 * k, 0.038, 0.06], [seat + 0.0, E + 0.16, 0.07, 0.022, 0.035]], retro ? matterTan : M.leather, { flat: true, p: 3.2, n: 16, arch: 0.01 })
  // Groupe moteur : carter de variateur à gauche, silencieux à droite.
  slab(f, [[E * 0.62, 0.3], [E * 0.66, 0.36], [E - 0.03, R + 0.1], [E + 0.08, R + 0.055], [E + 0.09, R - 0.05], [E - 0.02, R - 0.085], [E * 0.68, 0.19], [E * 0.62, 0.22]], -0.145, -0.075, M.alloy, { bevel: 0.02 })
  if (f.fine) {
    coin(f, -0.15, 0.265, E * 0.71, 0.055, 0.02, M.iron, 18)
    bolts(f, -0.145, 0.265, E * 0.71, 0.078, 7, 0.006, M.steel, -1)
    for (let i = 0; i < 5; i++) f.box(-0.148, R + 0.03 - i * 0.018, E - 0.1, 0.008, 0.007, 0.15, M.iron, { r: 0, pitch: 0.12 })
  }
  f.box(0, 0.27, E * 0.67, 0.17, 0.17, 0.24, M.iron, { r: 0.04 })
  wheel(f, E, R, tw * (maxi ? 1.18 : 1.05), retro ? { style: 'steel', rim: alu, seg: 28, ratio: 0.84 } : { ratio: 0.74, seg: 26, rim: maxi ? M.black : M.iron, arms: 5 })
  shock(f, [-0.115, seat - 0.24, E - 0.05], [-0.115, R + 0.09, E + 0.03], 0.028, M.red)
  exhaust(f, [[[0.06, 0.24, E * 0.64], [0.12, 0.17, E * 0.7], [0.14, 0.2, E * 0.82]]], { r: 0.014, fat: 0.055, can: [[0.15, 0.2, E * 0.8], [0.16, 0.3, E + 0.2]], mat: M.iron, body: M.iron })
  if (f.fine) slab(f, [[E * 0.86, 0.3], [E + 0.12, 0.36], [E + 0.14, 0.3], [E * 0.88, 0.23]], 0.205, 0.213, M.steel, { bevel: 0.003 })
  skin(f, arc(R, E, R + 0.03, 1.5, 2.75, 4).map(([y, z]) => [y, z, 0.065, 0.004]), M.black, { blade: true, arch: 0.02, n: 8 })
  rear(f, seat - 0.13, z1 - 0.0, o, { w: 0.055, drop: 0.15, out: cw * 0.95 })
  // Porte-paquet et béquille centrale
  const top = o.extra ?? ''
  pipe(f, [[-0.1, seat - 0.06, E + 0.08], [-0.1, seat + 0.03, E + 0.22], [-0.06, seat + 0.035, E + 0.3], [0.06, seat + 0.035, E + 0.3], [0.1, seat + 0.03, E + 0.22], [0.1, seat - 0.06, E + 0.08]], 0.01, retro ? M.chrome : M.black, 6, 4)
  f.sides((s) => rod(f, [[s * 0.06, 0.2, E * 0.68], [s * 0.14, 0.012, E * 0.74]], 0.011, M.iron, 6))
  if (top.includes('pizza')) {
    f.box(0, seat + 0.06, E + 0.1, 0.4, 0.02, 0.42, M.iron, { r: 0.005 })
    f.box(0, seat + 0.3, E + 0.09, 0.46, 0.46, 0.45, o.caseMat ?? M.red, { r: 0.03 })
    f.box(0, seat + 0.5, E + 0.09, 0.475, 0.07, 0.465, o.caseMat ?? M.red, { r: 0.025 })
    if (f.fine) {
      f.box(0, seat + 0.44, E + 0.318, 0.1, 0.07, 0.012, M.black, { r: 0.004 })
      f.sides((s) => f.box(s * 0.17, seat + 0.16, E + 0.317, 0.05, 0.05, 0.006, M.tail, { r: 0 }))
    }
  }
  if (maxi) {
    skin(f, [[seat + 0.045, E + 0.18, 0.17, 0.17], [seat + 0.16, E + 0.18, 0.21, 0.2], [seat + 0.29, E + 0.18, 0.2, 0.185], [seat + 0.34, E + 0.18, 0.14, 0.12]], M.black, { n: 16, p: 5, m: 2 })
    f.box(0, seat + 0.15, E + 0.382, 0.3, 0.03, 0.01, M.tail, { r: 0.003 })
    f.sides((s) => skin(f, [[up - 0.05, hz - 0.055, 0.05, 0.02], [up - 0.045, hz - 0.085, 0.055, 0.026], [up - 0.055, hz - 0.1, 0.03, 0.012]], M.lamp, { x: s * 0.075, n: 12, flat: true }))
    skin(f, [[up + 0.02, hz + 0.0, 0.15, 0.004], [up + 0.18, hz + 0.05, 0.2, 0.004], [up + 0.36, hz + 0.13, 0.2, 0.004], [up + 0.5, hz + 0.2, 0.14, 0.004]], M.film, { blade: true, arch: 0.1, n: 12 })
  }
  return 0
}

// Vélos : cadre à tubes, transmission, freins, selle et porte-bagages.
function bicycle(f, o) {
  const { E, R } = o,
    rr = o.rear ?? R,
    tw = o.tyre ?? 0.036,
    coat = paintOf(o),
    race = o.fenders === false,
    cargo = !!o.cargo
  const seat = o.seat ?? 0.95
  const bb = [race ? 0.27 : 0.28, E - (race ? 0.41 : 0.46)]
  const st = (y) => bb[1] + (y - bb[0]) * 0.3
  const rake = cargo ? 0.32 : race ? 0.29 : 0.33,
    at = (y) => 0.05 + (y - R) * tan(rake)
  const head = cargo ? [0.84, E * 0.56] : [(o.bar ?? 1.05) - (race ? 0.06 : 0.14), 0]
  if (!cargo) head[1] = at(head[0])
  const low = cargo ? [R * 2 + 0.13, at(R * 2 + 0.13)] : [R * 2 + 0.05, at(R * 2 + 0.05)]
  const wheelAt = (z, r, mark) => wheel(f, z, r, tw, { style: 'wire', rim: race ? M.black : M.alloy, spokes: race ? 24 : 32, hub: 0.035, seg: 36, rotor: o.battery ? 0.08 : 0, both: false, cog: mark ? 0.042 : 0 })
  const steer = () => {
    wheelAt(0, R)
    const crown = R * 2 + 0.035,
      cz = at(crown)
    f.sides((s) => {
      const x = s * (tw / 2 + 0.028)
      pipe(f, [[s * 0.048, R, 0], [x, R + 0.14, 0.14 * tan(rake) + 0.012], [x, crown - 0.03, cz - 0.01], [x * 0.6, crown, cz]], [0.008, 0.011, 0.014, 0.014], coat, 7, 4)
      if (!o.battery && f.fine) {
        // Étriers à tirage latéral
        f.box(s * (tw / 2 + 0.014), R * 2 - 0.016, cz - 0.055, 0.01, 0.014, 0.045, M.black, { r: 0.002 })
        rod(f, [[s * (tw / 2 + 0.014), R * 2 - 0.01, cz - 0.045], [s * (tw / 2 + 0.02), R * 2 + 0.03, cz - 0.04], [0, R * 2 + 0.045, cz - 0.035]], 0.006, M.steel, 6)
      }
    })
    rod(f, [[-tw / 2 - 0.02, crown, cz], [tw / 2 + 0.02, crown, cz]], 0.015, coat, 8)
    if (!race && !cargo) mud(0, R, 0.55, 3.15)
  }
  const mud = (z, r, a, b) => {
    skin(f, arc(r, z, r + 0.014, a, b, 8).map(([y, q]) => [y, q, tw / 2 + 0.007, 0.0012]), coat, { blade: true, arch: 0.012, n: 8, m: 2 })
    if (f.fine) f.sides((s) => wires(f, [[[s * 0.05, r, z], [s * (tw / 2 + 0.006), ...arc(r, z, r + 0.01, 2.75, 2.8, 1)[0]]]], 0.002, M.steel))
  }
  // Cintre : ville relevé vers l'arrière, course à crosses basses.
  const hands = () => {
    const y = o.bar ?? 1.05,
      hy = head[0],
      hz = head[1],
      w = o.wide ?? 0.28
    rod(f, [[0, low[0] - 0.005, low[1] - 0.002], [0, hy + 0.01, hz + 0.003]], 0.021, M.black, 10, true)
    if (race) {
      rod(f, [[0, hy + 0.03, hz + 0.01], [0, y, hz - 0.085]], 0.016, M.black, 8)
      const d = hz - 0.085
      const half = [[0, y, d], [0.14, y, d], [w - 0.02, y - 0.002, d - 0.01], [w, y - 0.01, d - 0.075], [w, y - 0.07, d - 0.105], [w, y - 0.125, d - 0.06], [w, y - 0.13, d + 0.02]]
      pipe(f, [...half.slice(1).reverse().map(([a, b, c]) => [-a, b, c]), ...half], 0.0125, M.black, 7, 3)
      f.sides((s) => {
        skin(f, [[y + 0.0, d - 0.06, 0.014, 0.016], [y + 0.02, d - 0.11, 0.016, 0.022], [y + 0.045, d - 0.135, 0.01, 0.012]], M.black, { x: s * w, n: 8, flat: true })
        rod(f, [[s * w, y - 0.0, d - 0.13], [s * w, y - 0.06, d - 0.145], [s * (w + 0.01), y - 0.11, d - 0.125]], [0.008, 0.006, 0.005], M.steel, 5)
      })
      return
    }
    rod(f, [[0, hy, hz], [0, y - 0.01, hz + 0.02], [0, y, hz - 0.04]], 0.0145, M.alloy, 8)
    bars(f, y, hz - 0.04, w, { rise: 0.035, pull: cargo ? 0.18 : 0.16, r: 0.0105, mat: M.alloy, mirrors: 0, clamp: false })
    if (!f.fine) return
    f.ball(-0.1, y + 0.05, hz - 0.02, 0.024, 0.016, 0.024, M.chrome, 10)
    if (!o.basket) lamp(f, 0, hy - 0.05, hz - 0.085, 0.028, M.black)
  }
  if (cargo) {
    // Biporteur : direction renvoyée sous la caisse par une bielle.
    f.at(0, 0, 0, steer)
    hands()
    rod(f, [[0, R * 2 + 0.02, at(R * 2 + 0.02)], [0, low[0] + 0.05, low[1] + 0.02]], 0.022, coat, 10)
    pipe(f, [[0, low[0] - 0.02, low[1] - 0.005], [0, R + 0.16, 0.37], [0, 0.27, 0.52], [0, 0.26, E * 0.55], [0, bb[0], bb[1]]], 0.027, coat, 10, 4)
    rod(f, [[0, 0.28, E * 0.5], [0, head[0] - 0.02, head[1]]], 0.019, coat, 8)
    rod(f, [[0, head[0] - 0.2, head[1] + 0.0], [0, 0.56, st(0.56)]], 0.019, coat, 8)
    const z0 = 0.4,
      z1 = E * 0.53
    f.box(0, 0.32, (z0 + z1) / 2, 0.5, 0.025, z1 - z0, M.plank, { r: 0.004 })
    f.sides((s) => {
      slab(f, [[z0 + 0.06, 0.31], [z0 - 0.06, 0.68], [z1 + 0.02, 0.76], [z1, 0.31]], s * 0.25, s * 0.268, M.plank, { bevel: 0.004 })
      rod(f, [[s * 0.262, 0.685, z0 - 0.065], [s * 0.262, 0.765, z1 + 0.02]], 0.011, M.black, 6)
    })
    f.at(0, 0.495, z0 + 0.0, () => f.box(0, 0, 0, 0.5, 0.38, 0.018, M.plank, { r: 0.003 }), { pitch: -0.31 })
    f.box(0, 0.53, z1 + 0.005, 0.5, 0.45, 0.018, M.plank, { r: 0.003 })
    f.box(0, 0.45, (z0 + z1) / 2 + 0.16, 0.48, 0.03, 0.24, M.wood, { r: 0.004 })
    mud(0, R, 0.45, 2.6)
  } else
    steered(f, low[0], low[1], rake, race ? 0.1 : 0.3, () => {
      steer()
      hands()
      if (o.basket) {
        // Panier en fil sur platine avant
        const y = R * 2 + 0.11,
          z = -0.05
        const ring = (h, a, b) => [[-a, h, z - b], [a, h, z - b], [a, h, z + b], [-a, h, z + b], [-a, h, z - b]]
        for (const [h, a, b, r] of [[y, 0.13, 0.09, 0.003], [y + 0.09, 0.155, 0.11, 0.0025], [y + 0.2, 0.18, 0.13, 0.005]]) rod(f, ring(h, a, b), r, M.iron, 4)
        const list = []
        const n = f.fine ? 7 : 2
        for (let i = 0; i <= n; i++) {
          const t = (i / n) * 2 - 1
          for (const s of [-1, 1]) {
            list.push([[t * 0.13, y, z + s * 0.09], [t * 0.18, y + 0.2, z + s * 0.13]], [[s * 0.13, y, z + t * 0.09], [s * 0.18, y + 0.2, z + t * 0.13]])
          }
          list.push([[t * 0.13, y, z - 0.09], [t * 0.13, y, z + 0.09]])
        }
        wires(f, list, 0.0022, M.iron)
        f.sides((s) => rod(f, [[s * 0.05, R, 0], [s * 0.1, y, z]], 0.004, M.steel, 5))
      }
    })
  wheelAt(E, rr, true)
  if (!cargo) rod(f, [[0, low[0] - 0.01, low[1] - 0.003], [0, head[0] - 0.005, head[1]]], 0.0235, coat, 10, true)
  // Triangle avant
  const top = o.step ? 0.62 : race ? 0.79 : 0.74
  const fat = o.battery ? 0.026 : race ? 0.0225 : 0.0175
  const lug = seat - (race ? 0.19 : 0.17)
  rod(f, [[0, bb[0], bb[1]], [0, lug, st(lug)]], race ? 0.0165 : 0.0175, coat, 10)
  if (!cargo) {
    if (o.step) {
      // Col de cygne : deux tubes parallèles en arc.
      const d = (k) => [[0, low[0] + 0.02 + k * 0.5, low[1] + 0.012], [0, 0.55 + k, low[1] + 0.13], [0, 0.38 + k, bb[1] - 0.17], [0, 0.31 + k * 1.3, st(0.31 + k * 1.3) - 0.02]]
      pipe(f, d(0), 0.019, coat, 9, 4)
      pipe(f, d(0.13), 0.0125, coat, 8, 4)
    } else {
      rod(f, [[0, low[0] + 0.02, low[1] + 0.008], [0, bb[0], bb[1]]], fat, coat, 10)
      rod(f, [[0, head[0] - 0.03, head[1] - 0.008], [0, lug - (race ? 0.045 : 0.03), st(lug) - 0.008]], race ? 0.016 : 0.0155, coat, 10)
      if (race && f.fine)
        for (const [y, z, a] of [[0.46, bb[1] - 0.085, -0.73], [0.5, st(0.5) - 0.045, 0.29]])
          f.at(0, y, z, () => f.turn(0, -0.09, 0, [[0.034, 0], [0.036, 0.02], [0.036, 0.13], [0.02, 0.155], [0.016, 0.18]], M.black, 12), { pitch: a })
    }
  }
  // Triangle arrière
  const join = [top + (cargo ? 0.02 : 0.06), st(top + (cargo ? 0.02 : 0.06))]
  f.sides((s) => {
    pipe(f, [[s * 0.018, join[0], join[1]], [s * (tw / 2 + 0.022), rr * 1.55, E - 0.08 - (rr * 0.55 - 0.1) * 0.3], [s * 0.055, rr, E]], 0.0075, coat, 7, 2)
    pipe(f, [[s * 0.022, bb[0], bb[1] + 0.02], [s * (tw / 2 + 0.018), (bb[0] + rr) / 2, bb[1] + 0.13], [s * 0.055, rr, E]], 0.0085, coat, 7, 2)
  })
  // Pédalier, pédales, chaîne et dérailleur
  drum(f, 0, ...bb, [[0.02, -0.036], [0.02, 0.036]], coat, 10)
  const cr = race ? 0.1 : 0.085
  if (f.fine) {
    const cx = 0.05
    drum(f, cx, ...bb, [[cr, -0.002], [cr, 0.002], [cr - 0.014, 0.002], [cr - 0.014, -0.002], [cr, -0.002]], race ? M.black : M.steel, 32)
    wires(f, Array.from({ length: 5 }, (_, i) => [[cx, ...bb], [cx, bb[0] + cos(i * 1.257) * (cr - 0.01), bb[1] + sin(i * 1.257) * (cr - 0.01)]]), 0.0055, M.steel)
    for (const r of [0.036, 0.03, 0.024]) coin(f, 0.052 - (0.036 - r) * 1.2, rr, E, r, 0.004, M.steel, 16)
    rod(f, [[0.055, rr - 0.005, E], [0.06, rr - 0.06, E + 0.008], [0.05, rr - 0.11, E - 0.012]], 0.006, M.black, 6)
    const list = []
    const dz = E - bb[1],
      n = Math.round(dz / 0.0125)
    for (const [a, b] of [[bb[0] + cr, rr + 0.034], [bb[0] - cr, rr - 0.125]])
      for (let i = 0; i < n; i += 1) {
        const t = (i + 0.5) / n
        list.push([[cx - 0.003, a + (b - a) * t, bb[1] + dz * t], [0, (b - a) / n / 2.3, dz / n / 2.3], [0, 0.0032, 0], [0.006, 0, 0]])
      }
    studs(f, list, M.iron, 1)
  } else coin(f, 0.05, ...bb, cr, 0.006, M.steel, 10)
  f.sides((s) => {
    const a = 0.5,
      e = [bb[0] + s * 0.17 * cos(a), bb[1] - s * 0.17 * sin(a)]
    rod(f, [[s * 0.06, ...bb], [s * 0.072, ...e]], [0.011, 0.008], race ? M.black : M.alloy, 7)
    f.box(s * 0.12, e[0], e[1], 0.085, 0.018, 0.065, M.black, { r: 0.006 })
  })
  // Selle : bec effilé, assise large, rails et tige
  const sz = st(seat - 0.05) + 0.02,
    sw = race ? 0.068 : 0.085
  rod(f, [[0, lug - 0.02, st(lug - 0.02)], [0, seat - 0.055, st(seat - 0.055)]], 0.0135, M.steel, 8)
  skin(f, [[seat - 0.012, sz - 0.16, 0.012, 0.012, 0.02], [seat - 0.006, sz - 0.1, 0.021, 0.014, 0.022], [seat - 0.008, sz - 0.01, 0.034, 0.016, 0.024], [seat - 0.002, sz + 0.07, sw, 0.018, 0.026], [seat + 0.0, sz + 0.11, sw * 0.86, 0.014, 0.022], [seat - 0.004, sz + 0.125, sw * 0.4, 0.006, 0.01]], M.leather, { flat: true, n: 14, arch: 0.018 })
  if (f.fine) f.sides((s) => rod(f, [[s * 0.01, seat - 0.02, sz - 0.12], [s * 0.022, seat - 0.045, sz - 0.03], [s * 0.022, seat - 0.045, sz + 0.04], [s * 0.035, seat - 0.025, sz + 0.09]], 0.0035, M.steel, 5))
  if (!race) {
    mud(E, rr, 0.25, 2.95)
    // Porte-bagages et feu
    const y = rr * 2 + 0.05
    f.sides((s) => {
      rod(f, [[s * 0.055, y - 0.02, join[1] + 0.03], [s * 0.06, y, E - 0.16], [s * 0.06, y, E + 0.17]], 0.0055, M.black, 6)
      wires(f, [[[s * 0.058, rr, E], [s * 0.06, y, E - 0.03]], [[s * 0.058, rr, E], [s * 0.06, y, E + 0.14]]], 0.0045, M.black)
    })
    if (f.fine) for (const z of [-0.15, 0, 0.16]) rod(f, [[-0.06, y, E + z], [0.06, y, E + z]], 0.0045, M.black, 5)
    f.box(0, y - 0.035, E + 0.185, 0.07, 0.03, 0.02, M.tail, { r: 0.006 })
    if (o.rackBox) {
      f.box(0, y + 0.02, E - 0.0, 0.34, 0.012, 0.36, M.black, { r: 0.003 })
      f.box(0, y + 0.24, E - 0.0, 0.42, 0.42, 0.4, o.rackBox, { r: 0.03 })
      if (f.fine) {
        f.box(0, y + 0.44, E - 0.0, 0.43, 0.035, 0.41, M.black, { r: 0.012 })
        for (const s of [-1, 1]) f.box(s * 0.13, y + 0.24, E + 0.202, 0.025, 0.4, 0.006, M.black, { r: 0 })
        f.box(0, y + 0.14, E + 0.202, 0.42, 0.03, 0.005, M.plate, { r: 0 })
      }
    }
  }
  if (o.battery) {
    if (cargo) f.box(0, 0.44, st(0.44) + 0.08, 0.085, 0.3, 0.09, M.black, { r: 0.02, pitch: 0.29 })
    else skin(f, [[0.12, 0.034, 0.03], [0.17, 0.04, 0.036], [0.4, 0.04, 0.036], [0.45, 0.03, 0.025]].map(([t, w, h]) => [bb[0] + t * 0.646 + 0.045, bb[1] - t * 0.763 + 0.038, w, h]), M.black, { n: 10, p: 4, m: 2 })
    coin(f, 0, rr, E, 0.075, 0.09, M.black, 20)
  }
  return race ? 0 : cargo ? 0 : 0.3
}
const matterTan = [0.14, 0.07, 0.035, 0.68, 0, 0, 0]

const KINDS = { scooter, naked: street, sportbike: street, classic, trail: tourer, touring: tourer, cruiser, cross, bicycle }
export function bike(f, o) {
  const { E, R } = o
  // Un deux-roues garé penche sur sa béquille ; les scooters ont une centrale.
  const upright = o.twin || o.extra?.includes('sidecar') || ['scooter'].includes(o.kind) || o.fenders === false || o.cargo
  const lean = upright ? 0 : o.kind === 'bicycle' ? 0.075 : 0.13
  const za = -E / 2 - (o.shift ?? 0)
  f.at(lean * 0.45, 0, za, () => {
    const foot = KINDS[o.kind](f, o)
    if (foot && lean) stand(f, foot, E * (o.kind === 'bicycle' ? 0.74 : 0.58), lean)
  }, { roll: lean })
  f.at(0, 0, za, () => {
    if (o.extra?.includes('sidecar')) sidecar(f, o)
    if (o.twin) tray(f, o)
  })
}
function sidecar(f, o) {
  const { E, R } = o,
    coat = paintOf(o),
    x = 0.86
  // Nacelle en cigare, ouverture bordée, marchepied et roue porteuse.
  const s0 = [[0.46, 0.0, 0.03, 0.03], [0.47, 0.06, 0.13, 0.1, 0.11], [0.48, 0.28, 0.22, 0.17, 0.17], [0.49, 0.62, 0.285, 0.24, 0.2], [0.5, 1.0, 0.3, 0.27, 0.21], [0.51, 1.38, 0.28, 0.27, 0.2], [0.51, 1.68, 0.2, 0.2, 0.15], [0.5, 1.84, 0.07, 0.08, 0.06]]
  skin(f, s0, coat, { flat: true, n: 20, p: 2.7, x })
  skin(f, [[0.765, 0.78, 0.15, 0.012], [0.79, 0.9, 0.215, 0.014], [0.79, 1.2, 0.22, 0.014], [0.775, 1.36, 0.17, 0.012]], M.seal, { n: 14, x, p: 3 })
  skin(f, [[0.74, 1.3, 0.2, 0.05], [0.92, 1.37, 0.205, 0.045], [1.06, 1.41, 0.16, 0.03]], M.leather, { n: 12, p: 4, x })
  skin(f, [[0.78, 0.93, 0.17, 0.045], [0.79, 1.12, 0.19, 0.05], [0.79, 1.28, 0.18, 0.04]], M.leather, { n: 12, p: 4, x, flat: true })
  skin(f, [[0.74, 0.66, 0.2, 0.004], [0.88, 0.72, 0.21, 0.004], [1.02, 0.8, 0.17, 0.004]], M.film, { blade: true, arch: 0.06, n: 12, x })
  pipe(f, [[x - 0.21, 0.735, 0.72], [x - 0.215, 0.86, 0.77], [x - 0.165, 1.02, 0.855], [x, 1.03, 0.8], [x + 0.165, 1.02, 0.855], [x + 0.215, 0.86, 0.77], [x + 0.21, 0.735, 0.72]], 0.007, M.iron, 6, 4)
  for (const z of [0.3, 0.72, 1.35]) rod(f, [[0.08, 0.3, z * 0.9 + 0.1], [x + 0.16, 0.28, z]], 0.02, M.black, 8)
  f.sides((s) => pipe(f, [[x + s * 0.18, 0.27, 0.16], [x + s * 0.2, 0.26, 0.5], [x + s * 0.2, 0.26, 1.55]], 0.019, M.black, 8, 2))
  const wx = x + 0.45
  wheel(f, 1.12, R, o.tyre, { x: wx, style: 'wire', rim: M.chrome, spokes: 28 })
  rod(f, [[x + 0.15, 0.28, 1.12], [wx, R, 1.12]], 0.022, M.black, 8)
  skin(f, arc(R, 1.12, R + 0.045, 0.3, 2.9, 8).map(([y, z]) => [y, z, 0.085, 0.004]), coat, { blade: true, arch: 0.05, n: 12, x: wx, m: 2 })
  lamp(f, wx, R * 2 + 0.11, 0.98, 0.032, coat)
  // Roue de secours derrière la nacelle
  f.at(x, 0.58, 1.9, () => {
    f.at(0, 0, 0, () => {
      tyre(f, 0.26, 0.09, 0.19, { seg: 28, groove: 0.005 })
      f.spin([[0.195, 0.03], [0.1, 0.01], [0.03, 0.035], [0.002, 0.036]], M.chrome, 20)
    }, { yaw: -PI / 2 })
  }, { pitch: -0.12 })
}
function tray(f, o) {
  const { E, R } = o,
    rr = o.rear ?? R,
    coat = paintOf(o),
    w = o.twin + 0.08
  f.sides((s) => {
    wheel(f, E, rr, o.tyre * 1.2, { x: s * o.twin, style: 'wire', rim: M.steel, spokes: 28 })
    // Ressorts à lames et longerons
    for (let i = 0; i < (f.fine ? 3 : 1); i++) pipe(f, [[s * 0.3, rr + 0.11 - i * 0.018, E - 0.32 + i * 0.08], [s * 0.3, rr + 0.02 - i * 0.012, E], [s * 0.3, rr + 0.11 - i * 0.018, E + 0.32 - i * 0.08]], 0.011, M.iron, 4, 3)
    rod(f, [[s * 0.06, 0.4, E * 0.6], [s * 0.3, rr * 2 + 0.03, E - o.tray / 2 + 0.05], [s * 0.3, rr * 2 + 0.03, E + o.tray / 2]], 0.021, M.black, 8)
  })
  rod(f, [[-o.twin, rr, E], [o.twin, rr, E]], 0.024, M.iron, 8)
  f.ball(0, rr, E, 0.085, 0.085, 0.075, M.iron, 12)
  rod(f, [[0, 0.34, E * 0.62], [0, rr, E]], 0.016, M.iron, 7)
  const y = rr * 2 + 0.08,
    d = o.tray
  f.box(0, y, E, w * 2, 0.04, d, M.plank, { r: 0.004 })
  f.sides((s) => {
    f.box(s * w, y + 0.19, E, 0.02, 0.34, d, coat, { r: 0.004 })
    if (f.fine) for (const t of [-0.5, -0.17, 0.17, 0.5]) f.box(s * (w + 0.016), y + 0.18, E + t * d * 0.97, 0.022, 0.38, 0.045, coat, { r: 0.004 })
    rod(f, [[s * w, y + 0.37, E - d / 2], [s * w, y + 0.37, E + d / 2]], 0.016, coat, 6, true)
  })
  for (const t of [-1, 1]) f.box(0, y + 0.19, E + (t * d) / 2, w * 2, 0.34, 0.02, coat, { r: 0.004 })
  // Sacs de jute couchés
  for (const [x, z, h, yaw] of [[-0.25, -0.24, 0.11, 0.1], [0.25, -0.2, 0.12, -0.15], [-0.2, 0.25, 0.12, 1.5], [0.24, 0.26, 0.1, 0.2], [0.02, -0.05, 0.3, 0.9]])
    f.at(x, y + h, E + z, () => skin(f, [[0, -0.27, 0.13, 0.015], [0, -0.22, 0.17, 0.07], [0.01, 0, 0.19, 0.11, 0.1], [0, 0.22, 0.17, 0.07], [0, 0.27, 0.13, 0.015]], M.canvas, { n: 12, flat: true, p: 2.8 }), { yaw })
  f.sides((s) => f.box(s * (w - 0.1), y - 0.04, E + d / 2 + 0.012, 0.11, 0.05, 0.025, M.tail, { r: 0.006 }))
  tag(f, 0, y - 0.06, E + d / 2 + 0.03, o)
}

// Quad utilitaire : pneus ballon, ailes larges, porte-bagages tubulaires.
export function quad(f, o) {
  const { W, E, R } = o,
    half = W / 2,
    za = -E / 2,
    zb = E / 2,
    coat = M.paint
  for (const z of [za, zb]) {
    const w = z < 0 ? 0.21 : 0.26
    f.sides((s) => {
      wheel(f, z, R, w, { x: s * (half - w / 2), style: 'steel', tread: 'block', rim: cast, ratio: 0.56, seg: f.fine ? 28 : 22 })
      rod(f, [[s * 0.1, R + 0.05, z], [s * (half - w * 0.7), R, z]], 0.017, M.iron, 7)
      for (const d of [-0.11, 0.11]) rod(f, [[s * 0.11, R - 0.03, z + d], [s * (half - w - 0.01), R - 0.03, z]], 0.014, M.black, 6)
      for (const d of [-0.1, 0.1]) rod(f, [[s * 0.13, R + 0.13, z + d], [s * (half - w - 0.01), R + 0.07, z]], 0.013, M.black, 6)
      shock(f, [s * 0.16, R + 0.36, z + 0.05], [s * (half - w - 0.1), R + 0.02, z + 0.02], 0.033, M.red)
    })
  }
  slab(f, [[-0.1, R + 0.14], [-0.02, R + 0.42], [zb, R + 0.4], [zb - 0.02, R + 0.16]], -0.12, 0.12, M.black, { bevel: 0.03 })
  f.sides((s) => {
    pipe(f, [[s * 0.1, R + 0.34, za - 0.18], [s * 0.13, R - 0.04, za - 0.1], [s * 0.14, R - 0.07, 0], [s * 0.13, R - 0.04, zb + 0.05], [s * 0.1, R + 0.3, zb + 0.22]], 0.017, M.black, 7, 4)
    f.box(s * 0.33, R - 0.05, 0.02, 0.24, 0.03, 0.42, M.black, { r: 0.01 })
    if (f.fine) for (let i = 0; i < 4; i++) f.box(s * 0.33, R - 0.03, -0.12 + i * 0.09, 0.2, 0.012, 0.018, M.iron, { r: 0 })
  })
  crankcase(f, R + 0.05, 0.02, { l: 0.42, h: 0.24, w: 0.24 })
  barrel(f, R + 0.13, -0.05, 0.1, { w: 0.15, d: 0.16, h: 0.1, k: 5 })
  exhaust(f, [[[0.05, R + 0.2, -0.16], [0.16, R + 0.18, -0.12], [0.18, R + 0.16, 0.2], [0.17, R + 0.2, 0.4]]], { r: 0.018, fat: 0.055, can: [[0.17, R + 0.2, 0.38], [0.18, R + 0.28, zb + 0.24]], mat: M.iron, body: M.iron })
  // Nez, réservoir et ailes d'un seul galbe
  skin(f, [[R + 0.3, za - 0.25, 0.11, 0.05, 0.07], [R + 0.36, za - 0.16, 0.2, 0.08, 0.12], [R + 0.42, za + 0.02, 0.22, 0.09, 0.14], [R + 0.46, za + 0.25, 0.17, 0.085, 0.14], [R + 0.44, za + 0.45, 0.13, 0.06, 0.1], [R + 0.4, za + 0.6, 0.1, 0.03, 0.08]], coat, { flat: true, n: 16, p: 2.9 })
  for (const [z, a, b] of [[za, 0.25, 2.55], [zb, 0.5, 2.8]])
    f.sides((s) => skin(f, arc(R - 0.02, z, R + 0.1, a, b, 7).map(([y, q], i) => [y, q, [0.17, 0.19, 0.2, 0.2, 0.2, 0.2, 0.19, 0.17][i], 0.006]), coat, { blade: true, arch: 0.045, n: 12, x: s * (half - 0.2), m: 2 }))
  skin(f, [[R + 0.36, 0.2, 0.14, 0.05, 0.1], [R + 0.38, zb - 0.1, 0.22, 0.06, 0.1], [R + 0.38, zb + 0.16, 0.24, 0.05, 0.08], [R + 0.36, zb + 0.28, 0.18, 0.03, 0.04]], coat, { flat: true, n: 14, p: 3.4 })
  skin(f, [[R + 0.49, -0.13, 0.08, 0.03, 0.06], [R + 0.47, 0.02, 0.13, 0.05, 0.08], [R + 0.47, 0.26, 0.165, 0.05, 0.08], [R + 0.52, 0.44, 0.16, 0.05, 0.1], [R + 0.52, 0.6, 0.12, 0.035, 0.06]], M.leather, { flat: true, n: 16, p: 3.4, arch: 0.012 })
  // Colonne, guidon, optiques
  rod(f, [[0, R + 0.35, za + 0.12], [0, R + 0.74, za + 0.3]], 0.022, M.iron, 8)
  f.box(0, R + 0.77, za + 0.28, 0.16, 0.07, 0.11, M.black, { r: 0.025 })
  bars(f, R + 0.77, za + 0.32, 0.38, { rise: 0.06, pull: 0.12, mirrors: 0 })
  f.sides((s) => skin(f, [[R + 0.33, za - 0.16, 0.065, 0.036], [R + 0.325, za - 0.225, 0.055, 0.032], [R + 0.32, za - 0.245, 0.03, 0.014]], M.lamp, { x: s * 0.145, n: 12, flat: true, p: 2.8 }))
  pipe(f, [[-0.2, R + 0.05, za - 0.2], [-0.19, R + 0.24, za - 0.33], [0.19, R + 0.24, za - 0.33], [0.2, R + 0.05, za - 0.2]], 0.017, M.black, 7, 4)
  f.sides((s) => rod(f, [[s * 0.1, R + 0.24, za - 0.33], [s * 0.12, R + 0.58, za - 0.24]], 0.012, M.black, 6))
  // Porte-bagages
  for (const [z0, z1] of [[za - 0.26, za + 0.12], [zb - 0.1, zb + 0.32]]) {
    const y = R + 0.56,
      a = 0.36
    rod(f, [[-a, y, z0], [a, y, z0], [a, y, z1], [-a, y, z1], [-a, y, z0]], 0.011, M.black, 6)
    for (let i = 1; i < (f.fine ? 6 : 2); i++) rod(f, [[-a + (i * a * 2) / 6, y, z0], [-a + (i * a * 2) / 6, y, z1]], 0.008, M.black, 5)
    f.sides((s) => rod(f, [[s * 0.24, y, (z0 + z1) / 2], [s * 0.2, R + 0.32, (z0 + z1) / 2]], 0.01, M.black, 5))
  }
  f.sides((s) => f.box(s * 0.25, R + 0.34, zb + 0.3, 0.08, 0.045, 0.02, M.tail, { r: 0.008 }))
  tag(f, 0, R + 0.2, zb + 0.27, o)
}
export { wheel as cycleWheel }
