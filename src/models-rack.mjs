import * as T from 'three'
import { tint } from './models-geometry.mjs'
import { Surface, metal, nylon } from './models-surface.mjs'
import { collar } from './models-accessories.mjs'
import { pulse, ramp } from './models-motion.mjs'
import { isHandgun } from './weapon-catalog.mjs'

// Revolvers, carabines à levier, juxtaposés et arbalètes. Formes originales,
// tracées ici en sections lissées : aucun modèle extérieur, aucune marque.
const black = 0x15191c,
  iron = 0x30383d,
  steel = 0x56616a,
  wear = 0x9aa09a,
  brass = 0xb98a48,
  rubber = 0x222526,
  orange = 0xdc6320,
  cord = 0xcfc7ae
const sides = [-1, 1]
const V = (a) => new T.Vector3(...a)
const bend = (t, k) => Math.sign(t) * Math.abs(t) ** k

// Section en superellipse menée le long d'une courbe. Chaque ligne donne le
// centre, la demi-largeur, la demi-hauteur et le carré des flancs.
export function spar(g, c, rows, { right = [1, 0, 0], n = 22, square = 1, shape } = {}) {
  const axis = V(right)
  const points = rows.map((r) => V(r))
  const frames = points.map((p, i) => {
    const t = points[Math.min(points.length - 1, i + 1)].clone().sub(points[Math.max(0, i - 1)]).normalize()
    const side = axis.clone().addScaledVector(t, -axis.dot(t)).normalize()
    return { p, side, up: t.clone().cross(side) }
  })
  g.sweep(c, rows, n, (row, u, i) => {
    const a = -u * Math.PI * 2,
      { p, side, up } = frames[i]
    const k = shape?.(a, i) ?? 1
    const s = row[5] ?? square
    return p
      .clone()
      .addScaledVector(side, bend(Math.cos(a), s) * row[3] * k)
      .addScaledVector(up, bend(Math.sin(a), s) * row[4] * k)
      .toArray()
  })
}
// Volume aux bouts arrondis, d'avant en arrière.
function block(g, c, x, y, z0, z1, w, h, square = 0.42, r = 0.006) {
  const k = (v) => Math.max(0.5, 1 - r / v)
  spar(
    g,
    c,
    [
      [x, y, z0, w * k(w), h * k(h)],
      [x, y, z0 + r * 0.35, w * (0.45 + 0.55 * k(w)) , h * (0.45 + 0.55 * k(h))],
      [x, y, z0 + r, w, h],
      [x, y, z1 - r, w, h],
      [x, y, z1 - r * 0.35, w * (0.45 + 0.55 * k(w)), h * (0.45 + 0.55 * k(h))],
      [x, y, z1, w * k(w), h * k(h)],
    ],
    { square },
  )
}
// Tige courbe : pontet, boucle de levier, étrier.
function rod(g, c, points, w, h = w, n = 12) {
  const curve = new T.CatmullRomCurve3(points.map(V), false, 'centripetal')
  const rows = curve.getPoints(points.length * 5).map((p) => [p.x, p.y, p.z, w, h])
  const flat = points.every((p) => p[0] === points[0][0])
  spar(g, c, rows, { right: flat ? [1, 0, 0] : [0, 0, 1], n })
}
function pin(g, y, z, x, r = 0.0045) {
  for (const s of sides) {
    g.tube(iron, [s * (x - 0.004), y, z], [s * (x + 0.0006), y, z], r, 14)
    g.tube(wear, [s * x, y, z], [s * (x + 0.0012), y, z], r * 0.72, 14)
    g.box(black, s * (x + 0.0013), y, z, 0.0005, 0.0009, r * 1.1)
  }
}
// Cannelures fines sur un flanc : bois quadrillé ou plaquette striée.
function checker(g, c, x, y, z, height, depth, slope = 0) {
  for (const s of sides)
    for (let i = 0; i < 9; i++) {
      const t = (i / 8 - 0.5) * height
      g.rail(c, s * x, y + t, z - slope * t, 0.0024, height / 15, depth, 0.0008)
    }
}
function bore(g, x, y, z, r) {
  g.tube(black, [x, y, z + 0.012], [x, y, z - 0.0004], r, 18)
}
// Cran de mire arrière et grain d'orge : le grain sert de réticule en visée.
function bead(g, gun, axis, front, rear, m, base) {
  g.rail(iron, 0, (axis + base) / 2 - 0.004, front, 0.005, axis - base - 0.003, 0.014, 0.0015)
  for (const s of sides) g.rail(iron, s * 0.0085, axis - 0.004, rear, 0.009, 0.012, 0.008, 0.0016)
  g.rail(iron, 0, axis - 0.012, rear, 0.026, 0.007, 0.012, 0.002)
  const dot = new T.Mesh(new T.CircleGeometry(0.0021, 18), m.indicator)
  dot.position.set(0, axis, front + 0.0075)
  gun.add(dot)
  return dot
}

// Crosse à poignée fermée : la main de tir garde sa position sur toute la gamme.
function woodStock(g, c, spec, { start = 0.085, drop = 0.03, comb = 0.0 } = {}) {
  const end = [0.43, 0.455, 0.385, 0.465, 0.475, 0.405][spec.stock]
  const w = 0.0225
  spar(
    g,
    c,
    [
      [0, -0.006, start, 0.0185, 0.034],
      [0, -0.012, start + 0.02, 0.0205, 0.035],
      [0, -0.022, start + 0.06, 0.0225, 0.031],
      [0, -0.032 - drop * 0.3, start + 0.115, 0.022, 0.033],
      [0, -0.036 - drop * 0.6, end - 0.13, w, 0.045],
      [0, -0.04 - drop, end - 0.05, w + 0.001, 0.056],
      [0, -0.042 - drop, end - 0.004, w, 0.06],
      [0, -0.042 - drop, end, w * 0.94, 0.0585],
    ],
    { square: 0.78 },
  )
  // Poignée, fondue dans la crosse par l'arrière.
  spar(
    g,
    c,
    [
      [0, -0.02, 0.083, 0.021, 0.03],
      [0, -0.05, 0.088, 0.0225, 0.0305],
      [0, -0.09, 0.101, 0.0235, 0.028],
      [0, -0.13, 0.115, 0.0235, 0.028],
      [0, -0.15, 0.122, 0.0225, 0.0275],
      [0, -0.157, 0.1245, 0.018, 0.022],
    ],
    { square: 0.82 },
  )
  checker(g, tint(c, 0.62), 0.0232, -0.1, 0.104, 0.07, 0.034, 0.33)
  g.tile = nylon
  spar(
    g,
    rubber,
    [
      [0, -0.042 - drop, end - 0.001, w * 1.02, 0.061],
      [0, -0.042 - drop, end + 0.009, w * 1.03, 0.0615],
      [0, -0.042 - drop, end + 0.016, w * 0.94, 0.058],
    ],
    { square: 0.78 },
  )
  g.tile = metal
  if (spec.stock === 1 || spec.stock === 3)
    spar(
      g,
      spec.stock === 1 ? 0x4a4438 : tint(c, 1.18),
      [
        [0, 0.008, end - 0.17, 0.014, 0.008],
        [0, 0.012 - drop * 0.4, end - 0.15, 0.021, 0.016],
        [0, 0.012 - drop * 0.8, end - 0.05, 0.021, 0.016],
        [0, 0.006 - drop, end - 0.03, 0.015, 0.008],
      ],
      { square: 0.8 },
    )
  if (spec.stock === 5) for (let i = 0; i < 5; i++) g.rail(black, 0, -0.042 - drop, end - 0.006 - i * 0.009, 0.05, 0.124, 0.003, 0.01)
  if (spec.stock === 4) g.rail(steel, 0, -0.1 - drop, end - 0.05, 0.03, 0.012, 0.06, 0.004)
  // Anneau de bretelle.
  rod(g, steel, [[-0.012, -0.101 - drop, end - 0.07], [-0.013, -0.116 - drop, end - 0.07], [0, -0.123 - drop, end - 0.07], [0.013, -0.116 - drop, end - 0.07], [0.012, -0.101 - drop, end - 0.07]], 0.0018)
}
function guard(g, z = 0.058) {
  rod(
    g,
    iron,
    [
      [0, -0.046, z - 0.056],
      [0, -0.066, z - 0.054],
      [0, -0.083, z - 0.038],
      [0, -0.088, z - 0.01],
      [0, -0.084, z + 0.016],
      [0, -0.062, z + 0.028],
    ],
    0.0075,
    0.0021,
  )
}
function trigger(g, z, y = -0.044) {
  rod(g, wear, [[0, y, z], [0, y - 0.014, z - 0.001], [0, y - 0.026, z - 0.007], [0, y - 0.033, z - 0.012]], 0.0036, 0.0028)
}

const wood = [0x6d3f22, 0x50301f, 0x7c5330]

function revolver(main, slide, action, s, c, gun, m) {
  const v = s.variant,
    end = -s.length
  const y = 0.008,
    hub = y - 0.0235
  const tone = c
  // Carcasse : pont supérieur, pied, bouclier et platine.
  block(main, tone, 0, 0.0335, -0.05, 0.108, 0.0165, 0.0085, 0.5, 0.004)
  block(main, tone, 0, -0.063, -0.05, 0.1, 0.0165, 0.009, 0.5, 0.004)
  block(main, tone, 0, -0.014, -0.056, -0.034, 0.0175, 0.054, 0.5, 0.004)
  spar(
    main,
    tone,
    [
      [0, -0.016, 0.071, 0.034, 0.048],
      [0, -0.017, 0.078, 0.036, 0.051],
      [0, -0.022, 0.092, 0.029, 0.052],
      [0, -0.03, 0.118, 0.019, 0.046],
      [0, -0.036, 0.142, 0.015, 0.034],
      [0, -0.038, 0.148, 0.011, 0.026],
    ],
    { square: 0.72 },
  )
  pin(main, -0.05, 0.088, 0.028)
  pin(main, -0.024, 0.118, 0.0195, 0.0036)
  main.rail(steel, -0.033, -0.03, 0.082, 0.008, 0.017, 0.021, 0.003)
  // Canon, bague, contrepoids et guidon selon le modèle.
  const r = [0.0165, 0.0155, 0.0185][v]
  main.tube(tone, [0, y, -0.03], [0, y, end + 0.006], r, 28)
  collar(main, y, end - 0.0006, end + 0.01, r + 0.0016, 0.0092, tint(tone, 1.2), 28)
  main.tube(tone, [0, y, -0.052], [0, y, -0.066], r + 0.0035, 28, r + 0.0008)
  bore(main, 0, y, end + 0.004, 0.0092)
  if (v === 0) {
    main.tube(steel, [0.014, hub + 0.001, -0.05], [0.014, hub + 0.001, end + 0.06], 0.0078, 18)
    main.tube(wear, [0.014, hub + 0.001, end + 0.062], [0.014, hub + 0.001, end + 0.05], 0.0055, 14)
  } else {
    const nose = v === 2 ? end + 0.004 : end + 0.016
    spar(
      main,
      tone,
      [
        [0, hub + 0.004, nose, 0.008, 0.008],
        [0, hub + 0.001, nose + 0.012, 0.0135, 0.0135],
        [0, hub, -0.06, 0.0145, 0.0145],
        [0, hub, -0.045, 0.0145, 0.0145],
      ],
      { square: 0.7 },
    )
    main.tube(wear, [0, hub, nose + 0.016], [0, hub, nose - 0.001], 0.0048, 14)
  }
  const top = y + r
  main.rail(tint(tone, 0.85), 0, top + 0.002, (end - 0.04) / 2, 0.0125, v === 2 ? 0.012 : 0.006, -end - 0.05, 0.002)
  if (v === 2)
    for (let i = 0; i < 5; i++)
      main.rail(black, 0, top + 0.002, -0.09 - i * 0.034, 0.0132, 0.0055, 0.022, 0.0015)
  // Barillet à gorges : la tôle est réellement creusée entre les chambres.
  const count = v === 1 ? 5 : 6
  const gorge = (a, i) => {
    if (i > 5) return 1
    const u = ((a * count) / (2 * Math.PI) + 100.25) % 1
    return 1 - [0.2, 0.2, 0.2, 0.17, 0.07, 0][i] * Math.max(0, Math.cos((u - 0.5) * Math.PI * 2.1)) ** 1.5
  }
  spar(
    slide,
    tint(tone, 1.16),
    [
      [0, hub, -0.031, 0.0375, 0.0375],
      [0, hub, -0.029, 0.0398, 0.0398],
      [0, hub, 0.006, 0.0402, 0.0402],
      [0, hub, 0.018, 0.0402, 0.0402],
      [0, hub, 0.026, 0.0402, 0.0402],
      [0, hub, 0.033, 0.0402, 0.0402],
      [0, hub, 0.064, 0.0402, 0.0402],
      [0, hub, 0.066, 0.0388, 0.0388],
    ],
    { n: count * 12, shape: gorge },
  )
  for (let i = 0; i < count; i++) {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / count,
      x = Math.cos(a) * 0.0235,
      q = hub + Math.sin(a) * 0.0235
    slide.tube(black, [x, q, -0.02], [x, q, -0.0316], 0.0078, 16)
    slide.tube(brass, [x, q, 0.06], [x, q, 0.0685], 0.0098, 18)
    slide.tube(0x8a6a3a, [x, q, 0.0685], [x, q, 0.0689], 0.0036, 10)
    const b = a + Math.PI / count
    slide.rail(black, Math.cos(b) * 0.0398, hub + Math.sin(b) * 0.0398, 0.052, 0.004, 0.004, 0.01, 0.001)
  }
  slide.tube(steel, [0, hub, -0.036], [0, hub, 0.07], 0.006, 14)
  // Chien.
  spar(
    action,
    steel,
    [
      [0, -0.006, 0.108, 0.0062, 0.0075],
      [0, 0.022, 0.116, 0.0062, 0.009],
      [0, 0.042, 0.124, 0.0062, 0.0075],
      [0, 0.05, 0.14, 0.0085, 0.0045],
      [0, 0.049, 0.154, 0.0095, 0.0026],
    ],
    { square: 0.7 },
  )
  for (let i = 0; i < 4; i++) action.rail(black, 0, 0.0535, 0.137 + i * 0.0045, 0.014, 0.0018, 0.0018)
  trigger(main, 0.058, -0.036)
  guard(main, 0.056)
  const plate = wood[v]
  main.tile = nylon
  spar(
    main,
    plate,
    v === 1
      ? [
          [0, -0.03, 0.125, 0.022, 0.021],
          [0, -0.06, 0.116, 0.027, 0.029],
          [0, -0.105, 0.118, 0.0275, 0.0315],
          [0, -0.135, 0.124, 0.0265, 0.031],
          [0, -0.143, 0.126, 0.021, 0.025],
        ]
      : [
          [0, -0.026, 0.13, 0.021, 0.02],
          [0, -0.055, 0.118, 0.0275, 0.029],
          [0, -0.1, 0.115, 0.0275, 0.0315],
          [0, -0.145, 0.131, 0.029, 0.0355],
          [0, -0.168, 0.143, 0.0285, 0.0365],
          [0, -0.176, 0.147, 0.0235, 0.03],
        ],
    { square: 0.86 },
  )
  checker(main, tint(plate, 0.6), 0.0272, -0.1, 0.116, 0.056, 0.036, 0.18)
  main.tile = metal
  pin(main, v === 1 ? -0.122 : -0.14, v === 1 ? 0.121 : 0.128, 0.0285, 0.0055)
  const axis = top + 0.021
  const dot = s.optic ? null : bead(main, gun, axis, end + 0.022, 0.1, m, top)
  if (s.optic) main.rail(iron, 0, 0.044, 0.03, 0.036, 0.012, 0.09, 0.002)
  return { axis, bore: y, dot, hinge: [-0.03, -0.055, 0], hub, count, hammer: [-0.006, 0.108] }
}

function lever(main, slide, action, s, c, gun, m) {
  const v = s.variant,
    end = -(s.length + [0, -0.074, 0.095, 0.028, 0.052][s.barrel])
  const timber = s.paint ? c : wood[v]
  const body = v === 0 ? 0xa27a3f : v === 1 ? 0x59636a : iron
  // Boîtier : flancs plats, arêtes adoucies, portière de chargement.
  block(main, body, 0, -0.005, -0.045, 0.112, 0.0195, 0.039, 0.3, 0.005)
  block(main, tint(body, 0.8), 0, 0.031, -0.04, 0.1, 0.0145, 0.009, 0.5, 0.004)
  main.rail(black, 0.0192, 0.014, 0.022, 0.0022, 0.019, 0.066, 0.0009)
  main.rail(steel, 0.0196, -0.018, 0.012, 0.0028, 0.016, 0.041, 0.0012)
  for (const s2 of sides) main.rail(tint(body, 1.22), s2 * 0.0198, -0.037, 0.035, 0.001, 0.002, 0.13, 0.0004)
  pin(main, -0.03, 0.082, 0.0196)
  pin(main, 0.014, 0.096, 0.0196, 0.0034)
  pin(main, -0.029, -0.025, 0.0196, 0.0036)
  main.tube(steel, [0, 0.002, -0.03], [0, 0.002, end + 0.006], 0.0155, 26, 0.0135)
  if (v === 1)
    spar(main, steel, [[0, 0.002, end + 0.006, 0.0158, 0.0158], [0, 0.002, -0.04, 0.0168, 0.0168]], { n: 8 })
  collar(main, 0.002, end - 0.0005, end + 0.007, 0.0148, 0.0082, wear, 24)
  bore(main, 0, 0.002, end + 0.004, 0.0082)
  const reach = v === 2 ? -0.03 - (-end - 0.03) * 0.62 : end + [0.035, 0.02, 0.05, 0.03, 0.03][s.feed]
  main.tube(steel, [0, -0.029, -0.03], [0, -0.029, reach], 0.0122, 22)
  main.tube(iron, [0, -0.029, reach + 0.002], [0, -0.029, reach - 0.007], 0.0134, 22, 0.011)
  if (s.feed) main.tube([0, orange, 0x6f8f88, brass, 0x7b7056][s.feed], [0, -0.029, reach + 0.03], [0, -0.029, reach + 0.024], 0.0127, 20)
  for (const z of [end + 0.075, v === 2 ? end + 0.16 : -0.3]) {
    if (z < reach) continue
    spar(main, iron, [[0, -0.014, z - 0.006, 0.0172, 0.0325], [0, -0.014, z + 0.006, 0.0172, 0.0325]], { square: 0.9 })
  }
  // Fût.
  const tip = Math.max(end + 0.09, -0.285)
  spar(
    main,
    timber,
    [
      [0, -0.016, tip, 0.021, 0.022],
      [0, -0.018, tip + 0.012, 0.0265, 0.027],
      [0, -0.02, tip + 0.09, 0.0305, 0.031],
      [0, -0.019, -0.09, 0.03, 0.031],
      [0, -0.016, -0.043, 0.0255, 0.031],
    ],
    { square: 0.84 },
  )
  checker(main, tint(timber, 0.62), 0.0302, -0.019, (tip - 0.05) / 2 - 0.02, 0.024, 0.11)
  woodStock(main, timber, s)
  // Boucle du levier. Elle entoure la main et bascule avec elle.
  const wide = v === 2 ? 0.012 : 0
  rod(
    slide,
    v === 0 ? body : steel,
    [
      [0, -0.04, 0.03],
      [0, -0.062, 0.02],
      [0, -0.09, 0.012 - wide],
      [0, -0.125, 0.018 - wide],
      [0, -0.158 - wide, 0.046],
      [0, -0.176 - wide, 0.085],
      [0, -0.178 - wide * 0.6, 0.125],
      [0, -0.166, 0.152],
    ],
    0.0078,
    0.0032,
  )
  slide.rail(steel, 0, -0.043, 0.03, 0.014, 0.018, 0.032, 0.003)
  trigger(main, 0.055)
  // Chien et culasse.
  spar(action, steel, [[0, 0.01, 0.112, 0.006, 0.008], [0, 0.036, 0.122, 0.006, 0.0085], [0, 0.05, 0.136, 0.0075, 0.0045], [0, 0.05, 0.148, 0.0085, 0.0026]], { square: 0.7 })
  action.rail(wear, 0.0182, 0.014, 0.022, 0.004, 0.015, 0.06, 0.0015)
  action.rail(steel, 0, 0.022, 0.108, 0.016, 0.014, 0.03, 0.003)
  const axis = 0.0585
  const dot = s.optic ? null : bead(main, gun, axis, end + 0.03, v === 1 ? 0.07 : -0.07, m, 0.014)
  if (!s.optic && v !== 1) main.rail(iron, 0, 0.03, -0.07, 0.018, 0.034, 0.014, 0.002)
  if (s.optic) main.rail(iron, 0, 0.046, 0.02, 0.03, 0.014, 0.13, 0.003)
  return { axis, bore: 0.002, dot, hinge: [0, -0.04, 0.03] }
}

// Tromblon de tuyau : deux longueurs de plomberie, un raccord en guise de
// culasse, une crosse taillée dans une planche, le tout tenu par du ruban.
function blunder(main, slide, action, s, c, gun, m) {
  const end = -s.length,
    y = 0.008
  const plank = s.paint ? c : 0x8d6942,
    pipe = 0x7e8482,
    joint = 0xa77b46,
    tape = 0x6b706d
  // Planche : monte du poignet à la crosse, chants vifs.
  spar(main, plank, [[0, -0.042, -0.12, 0.018, 0.012], [0, -0.04, -0.06, 0.02, 0.016], [0, -0.036, 0.05, 0.02, 0.02], [0, -0.05, 0.1, 0.019, 0.024], [0, -0.075, 0.15, 0.0195, 0.03], [0, -0.09, 0.26, 0.02, 0.048], [0, -0.096, 0.335, 0.02, 0.056], [0, -0.096, 0.34, 0.018, 0.052]], { square: 0.34 })
  spar(main, plank, [[0, -0.05, 0.085, 0.02, 0.024], [0, -0.1, 0.1, 0.0205, 0.026], [0, -0.15, 0.116, 0.021, 0.028], [0, -0.156, 0.118, 0.018, 0.025]], { square: 0.4 })
  main.tile = nylon
  for (let i = 0; i < 6; i++) spar(main, i % 2 ? 0x5d625f : tape, [[0, -0.088 - i * 0.0092, 0.097 + i * 0.003, 0.0218, 0.0275], [0, -0.0965 - i * 0.0092, 0.1 + i * 0.003, 0.022, 0.0278]], { square: 0.5 })
  main.tile = metal
  // Raccord de culasse : manchon, collerettes hexagonales, bouchon.
  main.tube(pipe, [0, y, -0.01], [0, y, 0.066], 0.0268, 24)
  for (const [a, b, r] of [[-0.012, 0.004, 0.031], [0.05, 0.072, 0.0315]]) main.tube(joint, [0, y, a], [0, y, b], r, 6)
  main.tube(joint, [0, y, 0.072], [0, y, 0.088], 0.02, 20, 0.017)
  main.tube(iron, [0, y, 0.088], [0, y, 0.096], 0.0105, 6)
  for (const q of sides) main.rail(iron, q * 0.0215, -0.022, 0.02, 0.0028, 0.05, 0.024, 0.0008)
  pin(main, -0.036, -0.03, 0.021, 0.0055)
  pin(main, -0.034, 0.02, 0.0232, 0.0045)
  // Canon : tuyau, réduction puis évasement. Colliers de serrage et ruban.
  slide.tube(pipe, [0, y, 0.0015], [0, y, end + 0.1], 0.0215, 26)
  slide.tube(joint, [0, y, end + 0.115], [0, y, end + 0.085], 0.0262, 24)
  slide.tube(joint, [0, y, end + 0.085], [0, y, end], 0.0245, 26, 0.036)
  slide.tube(black, [0, y, end + 0.02], [0, y, end - 0.0006], 0.0315, 26)
  slide.tube(brass, [0, y, -0.004], [0, y, 0.0024], 0.0158, 20)
  for (const z of [-0.07, end + 0.16]) {
    slide.tube(steel, [0, y, z], [0, y, z - 0.011], 0.0226, 26)
    slide.rail(steel, 0.014, y + 0.02, z - 0.0055, 0.014, 0.009, 0.012, 0.002)
  }
  slide.tile = nylon
  for (let i = 0; i < 9; i++) slide.tube(i % 2 ? 0x3a3c39 : 0x454742, [0, y, -0.1 - i * 0.0095], [0, y, -0.1095 - i * 0.0095], 0.0246 + (i % 2) * 0.0005, 20)
  slide.tile = metal
  guard(main, 0.062)
  trigger(main, 0.06)
  spar(action, iron, [[0, 0.02, 0.08, 0.005, 0.008], [0, 0.042, 0.092, 0.005, 0.008], [0, 0.05, 0.106, 0.007, 0.003]], { square: 0.7 })
  const axis = 0.058
  let dot = null
  if (s.optic) main.rail(iron, 0, 0.041, 0.04, 0.03, 0.026, 0.06, 0.003)
  else {
    dot = new T.Mesh(new T.CircleGeometry(0.0026, 18), m.indicator)
    dot.position.set(0, axis, end + 0.1)
    gun.add(dot)
    slide.rail(iron, 0, (0.032 + axis) / 2 - 0.002, end + 0.1, 0.004, axis - 0.034, 0.012, 0.0012)
  }
  return { axis, bore: y, dot, hinge: [0, -0.036, -0.03] }
}
function twin(main, slide, action, s, c, gun, m) {
  if (s.variant === 3) return blunder(main, slide, action, s, c, gun, m)
  const v = s.variant,
    end = -(s.length + [0, -0.074, 0.095, 0.028, 0.052][s.barrel])
  const timber = s.paint ? c : wood[(v + 1) % 3]
  const body = v === 0 ? 0x8d9495 : v === 1 ? iron : 0x727a7c
  const holes = v === 2 ? [[0, 0.025], [0, -0.0125]] : [[-0.0185, 0.012], [0.0185, 0.012]]
  // Bascule gravée.
  spar(
    main,
    body,
    [
      [0, -0.032, -0.046, 0.021, 0.014],
      [0, -0.03, -0.04, 0.0245, 0.018],
      [0, -0.026, -0.004, 0.0265, 0.021],
      [0, -0.006, 0.003, 0.0285, 0.042],
      [0, -0.004, 0.03, 0.0285, 0.041],
      [0, -0.006, 0.075, 0.0265, 0.036],
      [0, -0.008, 0.1, 0.0235, 0.034],
    ],
    { square: 0.5 },
  )
  for (const q of sides) {
    main.rail(tint(body, 0.68), q * 0.0282, -0.008, 0.042, 0.002, 0.034, 0.062, 0.0009)
    for (let i = 0; i < 5; i++)
      main.tube(tint(body, 1.3), [q * 0.0288, -0.016 + i * 0.004, 0.02 + i * 0.009], [q * 0.0294, -0.016 + i * 0.004, 0.02 + i * 0.009], 0.0042 - i * 0.0004, 12)
  }
  pin(main, -0.036, -0.03, 0.0262, 0.0062)
  // Clé d'ouverture.
  spar(main, steel, [[0, 0.036, 0.055, 0.0095, 0.004], [0, 0.038, 0.075, 0.0055, 0.0035], [0, 0.036, 0.098, 0.0045, 0.003], [0, 0.034, 0.108, 0.0065, 0.0035]], { square: 0.8 })
  // Canons, bande, bouches et chambres. Tout bascule ensemble.
  for (const [x, y] of holes) {
    slide.tube(steel, [x, y, 0.0015], [x, y, -0.07], 0.0192, 26, 0.0178)
    slide.tube(steel, [x, y, -0.07], [x, y, end + 0.02], 0.0178, 26, 0.0158)
    slide.tube(tint(steel, 1.2), [x, y, end + 0.021], [x, y, end], 0.0164, 26, 0.0158)
    slide.tube(black, [x, y, end + 0.01], [x, y, end - 0.0005], 0.0122, 22)
    slide.tube(brass, [x, y, -0.004], [x, y, 0.0024], 0.0138, 20)
    slide.tube(0x7c5f35, [x, y, 0.0024], [x, y, 0.0028], 0.0046, 12)
  }
  const top = v === 2 ? 0.042 : 0.026
  slide.rail(iron, 0, top + 0.001, end / 2, 0.0115, 0.006, -end - 0.006, 0.0018)
  if (v !== 2) slide.rail(iron, 0, -0.001, end / 2, 0.012, 0.014, -end - 0.02, 0.003)
  else
    for (let i = 0; i < Math.floor((-end - 0.06) / 0.05); i++)
      slide.rail(iron, 0, 0.006, -0.06 - i * 0.05, 0.02, 0.014, 0.02, 0.003)
  if (v === 2) for (let i = 0; i < Math.floor((-end - 0.02) / 0.03); i++) slide.rail(black, 0, top - 0.0016, -0.02 - i * 0.03, 0.0118, 0.0024, 0.017, 0.0006)
  const tip = Math.max(end + 0.06, -0.285)
  spar(
    slide,
    timber,
    [
      [0, -0.018, tip, 0.018, 0.012],
      [0, -0.024, tip + 0.014, 0.0265, 0.0185],
      [0, v === 2 ? -0.032 : -0.022, tip + 0.1, 0.0335, 0.024],
      [0, v === 2 ? -0.032 : -0.022, -0.1, 0.034, 0.025],
      [0, -0.028, -0.052, 0.027, 0.018],
    ],
    { square: 0.82 },
  )
  checker(slide, tint(timber, 0.62), 0.0332, v === 2 ? -0.032 : -0.023, (tip - 0.1) / 2, 0.02, 0.1)
  if (v === 1) {
    // Crosse sciée : poignée seule, bandée.
    spar(main, timber, [[0, -0.006, 0.085, 0.0225, 0.034], [0, -0.018, 0.108, 0.0245, 0.035], [0, -0.05, 0.12, 0.0235, 0.033], [0, -0.1, 0.117, 0.0235, 0.031], [0, -0.15, 0.135, 0.025, 0.033], [0, -0.166, 0.142, 0.019, 0.026]], { square: 0.82 })
    main.tile = nylon
    for (let i = 0; i < 7; i++) spar(main, i % 2 ? 0x3b3730 : 0x46423a, [[0, -0.076 - i * 0.0095, 0.1165 + i * 0.0018, 0.0245, 0.0322], [0, -0.0845 - i * 0.0095, 0.118 + i * 0.0018, 0.0248, 0.0325]], { square: 0.82 })
    main.tile = metal
  } else woodStock(main, timber, s)
  guard(main, 0.062)
  trigger(main, 0.053)
  trigger(main, 0.071)
  for (const q of v === 2 ? [0] : sides)
    spar(action, steel, [[q * 0.018, 0.02, 0.07, 0.0048, 0.008], [q * 0.018, 0.04, 0.078, 0.0048, 0.0085], [q * 0.018, 0.052, 0.091, 0.006, 0.0042], [q * 0.018, 0.051, 0.102, 0.0068, 0.0025]], { square: 0.7 })
  // La ligne de mire passe au-dessus des chiens et de la clé.
  const axis = 0.058
  let dot = null
  if (s.optic) main.rail(iron, 0, 0.044, 0.04, 0.03, 0.02, 0.08, 0.003)
  else {
    dot = new T.Mesh(new T.CircleGeometry(0.0026, 18), m.indicator)
    dot.position.set(0, axis, end + 0.02)
    gun.add(dot)
    slide.rail(iron, 0, (top + axis) / 2 - 0.002, end + 0.016, 0.0045, axis - top - 0.004, 0.018, 0.0014)
    slide.tube(brass, [0, axis - 0.0045, end + 0.016], [0, axis - 0.0012, end + 0.016], 0.0024, 12)
  }
  return { axis, bore: v === 2 ? 0.006 : 0.012, dot, hinge: [0, -0.036, -0.03] }
}

function crossbow(main, slide, action, s, c, gun, m) {
  const v = s.variant,
    end = -s.length
  const y = 0.024,
    span = [0.235, 0.135, 0.19, 0.215][v]
  const body = s.paint ? c : [0x5b3b25, 0x33383a, 0x4b5142, 0x8d6942][v]
  const nock = v === 1 ? 0.02 : 0.03
  const prod = end + [0.045, 0.03, 0.06, 0.05][v]
  const sweepBack = [0.085, 0.045, 0.075, 0.062][v]
  // Fût, rail et noix.
  spar(
    main,
    body,
    [
      [0, -0.01, prod - 0.01, 0.018, 0.02],
      [0, -0.012, prod + 0.02, 0.0235, 0.026],
      [0, -0.016, Math.min(-0.15, prod + 0.14), 0.0275, 0.03],
      [0, -0.014, -0.06, 0.0255, 0.03],
      [0, -0.012, 0.02, 0.0265, 0.034],
      [0, -0.014, 0.085, 0.0245, 0.036],
      [0, -0.016, 0.1, 0.0235, 0.034],
    ],
    { square: 0.74 },
  )
  for (const q of sides) main.rail(steel, q * 0.0085, 0.0145, (prod + nock) / 2, 0.006, 0.009, nock - prod, 0.0015)
  main.rail(black, 0, 0.012, (prod + nock) / 2, 0.012, 0.004, nock - prod, 0.001)
  block(main, steel, 0, 0.024, nock + 0.002, nock + 0.05, 0.0165, 0.0135, 0.5, 0.004)
  pin(main, 0.022, nock + 0.02, 0.0168)
  pin(main, -0.014, 0.07, 0.0255)
  checker(main, tint(body, 0.62), 0.0272, -0.016, Math.min(-0.15, prod + 0.12), 0.026, 0.1)
  // Arc : deux branches effilées et recourbées, prises dans un étrier.
  block(main, iron, 0, 0.008, prod - 0.016, prod + 0.016, 0.03, 0.02, 0.5, 0.005)
  const limbs = []
  for (const q of sides) {
    const rows = []
    for (let i = 0; i <= 12; i++) {
      const t = i / 12
      const back = v === 2 ? sweepBack * t ** 1.2 : sweepBack * (1.25 * t ** 1.5 - 0.25 * t ** 7)
      rows.push([q * (0.012 + (span - 0.012) * t), 0.012, prod + back, 0.0125 - 0.006 * t, 0.0052 - 0.0026 * t])
    }
    spar(main, v === 3 ? 0x6e4a34 : v === 0 ? 0x3d4448 : 0x23282a, rows, { right: [0, 1, 0], square: 0.7, n: 16 })
    const tip = rows.at(-1)
    limbs.push(tip)
    // Lames de ressort empilées, chacune plus courte que la précédente.
    if (v === 3)
      for (const [k, len] of [[1, 9], [2, 6], [3, 4]])
        spar(main, k % 2 ? 0x565b5a : 0x6e4a34, rows.slice(0, len).map(([x, y, z, a, b]) => [x, y, z - k * 0.0066, a * 0.98, b * 0.9]), { right: [0, 1, 0], square: 0.4, n: 12 })
    if (v === 2) {
      const at = [tip[0], 0.012, tip[2]]
      main.tube(steel, [at[0], 0.003, at[2]], [at[0], 0.021, at[2]], 0.0165, 26)
      main.tube(black, [at[0], 0.0075, at[2]], [at[0], 0.0165, at[2]], 0.0172, 26)
      main.tube(wear, [at[0], 0.0005, at[2]], [at[0], 0.0235, at[2]], 0.0035, 12)
      main.tube(cord, [at[0], 0.0075, at[2]], [-at[0], 0.0055, at[2] + 0.006], 0.0013, 8)
    } else main.tube(cord, [tip[0], 0.006, tip[2]], [tip[0], 0.018, tip[2]], 0.0042, 12)
  }
  if (v !== 1)
    rod(main, steel, [[-0.022, 0.004, prod - 0.012], [-0.034, 0.002, end + 0.02], [-0.02, 0, end + 0.004], [0, 0, end], [0.02, 0, end + 0.004], [0.034, 0.002, end + 0.02], [0.022, 0.004, prod - 0.012]], 0.0036)
  if (v === 1) {
    spar(main, body, [[0, -0.02, 0.085, 0.022, 0.03], [0, -0.06, 0.094, 0.0235, 0.029], [0, -0.11, 0.109, 0.0235, 0.0275], [0, -0.148, 0.122, 0.0235, 0.028], [0, -0.156, 0.125, 0.018, 0.022]], { square: 0.82 })
    checker(main, tint(body, 0.6), 0.023, -0.1, 0.105, 0.07, 0.034, 0.33)
  } else woodStock(main, body, s)
  if (v === 3) {
    // Étriers boulonnés et ruban : rien n'est collé, tout est serré.
    for (const q of sides) {
      main.tube(steel, [q * 0.021, -0.03, prod], [q * 0.021, 0.034, prod], 0.0032, 8)
      main.tube(steel, [q * 0.021, 0.026, prod], [q * 0.021, 0.033, prod], 0.0062, 6)
    }
    main.rail(iron, 0, 0.024, prod, 0.056, 0.004, 0.02, 0.001)
    main.tile = nylon
    for (let i = 0; i < 7; i++) spar(main, i % 2 ? 0x5d625f : 0x6b706d, [[0, -0.0155, -0.1 - i * 0.0098, 0.0278, 0.031], [0, -0.0155, -0.1092 - i * 0.0098, 0.028, 0.0312]], { square: 0.74 })
    main.tile = metal
  }
  guard(main)
  trigger(main, 0.055)
  // Carreau : fût, pointe en acier, trois empennes.
  const head = prod - 0.004
  slide.tube(0x1f2426, [0, y, nock - 0.002], [0, y, head + 0.03], 0.0036, 14)
  slide.tube(wear, [0, y, head + 0.03], [0, y, head + 0.02], 0.0048, 14)
  slide.tube(wear, [0, y, head + 0.02], [0, y, head - 0.008], 0.0052, 14, 0.0006)
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i * 2 * Math.PI) / 3,
      dx = Math.cos(a),
      dy = Math.sin(a)
    for (let k = 0; k < 4; k++) {
      const h = [0.006, 0.0095, 0.0105, 0.009][k]
      slide.tube(i ? 0xd7d2c3 : orange, [dx * 0.003, y + dy * 0.003, nock - 0.045 + k * 0.011], [dx * h, y + dy * h, nock - 0.039 + k * 0.011], 0.0052, 6, 0.003)
    }
  }
  const strand = (g, z) => {
    for (const [i, tip] of limbs.entries()) {
      const q = i ? 1 : -1
      g.tube(cord, [tip[0], 0.014, tip[2]], [q * 0.006, y - 0.002, z], 0.0019, 10)
      g.tube(0x6c2c22, [q * 0.045, y - 0.003, z + (tip[2] - z) * (0.039 / span)], [q * 0.004, y - 0.002, z], 0.0026, 10)
    }
    g.tube(0x6c2c22, [-0.007, y - 0.002, z], [0.007, y - 0.002, z], 0.0026, 10)
  }
  strand(action, nock)
  const slack = new Surface(metal)
  strand(slack, limbs[0][2] + 0.012)
  const axis = v === 1 ? 0.056 : 0.062
  const dot = s.optic ? null : bead(main, gun, axis, prod, nock + 0.035, m, 0.024)
  if (s.optic) main.rail(iron, 0, 0.044, nock + 0.014, 0.03, 0.016, 0.1, 0.003)
  return { axis, bore: y, dot, slack, nock, prod }
}
const makers = { revolver, lever, twin, crossbow }
export const racked = (spec) => Object.hasOwn(makers, spec.family)
export function rack(main, slide, action, spec, color, gun, materials) {
  return makers[spec.family](main, slide, action, spec, color, gun, materials)
}
export const frontOf = (...parts) =>
  parts.reduce((z, { positions: p }) => {
    for (let i = 2; i < p.length; i += 3) z = Math.min(z, p[i])
    return z
  }, Infinity)

const X = new T.Vector3(1, 0, 0)
// Fait tourner une pièce autour de sa charnière sans déplacer son repère.
function hinge(part, [y, z], angle) {
  part.quaternion.setFromAxisAngle(X, angle)
  part.position.set(0, y - y * Math.cos(angle) + z * Math.sin(angle), z - y * Math.sin(angle) - z * Math.cos(angle))
}
// Point que la main gauche vient saisir pendant l'approvisionnement.
export function feedPoint(spec, out, push, progress) {
  if (spec.family === 'twin') return out.set(-0.075, -0.045 + 0.05 * push, 0.085 - 0.085 * push)
  if (spec.family === 'crossbow') {
    const draw = ramp(progress, 0.16, 0.46)
    return progress < 0.5
      ? out.set(-0.075, -0.05, -0.2 + draw * 0.19)
      : out.set(-0.075, -0.1 + 0.07 * ramp(progress, 0.52, 0.72), -0.1)
  }
  return null
}
// Mouvement propre à chaque mécanisme, appliqué après la pose commune.
export function mechanism(spec, plan, fit, { magazine, bolt, rightHand, slack }) {
  const fy = (v) => (fit ? fit.y(v) : v),
    fz = (v) => (fit ? fit.z(v) : v)
  let turn = 0,
    prior
  const center = plan.hub != null && fy(plan.hub)
  return ({ since, reload, ammo, recoil, aim }) => {
    if (spec.family === 'revolver') {
      magazine.visible = true
      if (prior != null && ammo < prior) turn += (2 * Math.PI) / plan.count
      prior = ammo
      const open = ramp(reload, 0.1, 0.24) * (1 - ramp(reload, 0.78, 0.9))
      const step = (1 - ramp(since, 0.03, 0.16)) * ((2 * Math.PI) / plan.count)
      const spin = turn - (since < 0.16 ? step : 0)
      // La potence bascule à gauche, le barillet tourne sur son axe.
      const swing = open * 1.42
      const px = -0.008,
        py = fy(plan.hinge[1])
      const dx = -px,
        dy = center - py
      const cx = px + dx * Math.cos(swing) - dy * Math.sin(swing),
        cy = py + dx * Math.sin(swing) + dy * Math.cos(swing)
      magazine.rotation.set(0, 0, spin + swing)
      magazine.position.set(
        cx + center * Math.sin(spin + swing),
        cy - center * Math.cos(spin + swing),
        0,
      )
      hinge(bolt, [fy(plan.hammer[0]), fz(plan.hammer[1])], 0.72 * Math.max(pulse(since, 0.05, 0.14, 0.2), aim * 0.001))
    } else if (spec.family === 'lever') {
      const throwOut = Math.max(pulse(since, 0.09, 0.24, 0.44), pulse(reload, 0.8, 0.87, 0.95))
      hinge(magazine, [plan.hinge[1], plan.hinge[2]], 0.95 * throwOut)
      bolt.position.z = throwOut * 0.052
      if (rightHand) hinge(rightHand, [plan.hinge[1], plan.hinge[2]], 0.95 * throwOut)
    } else if (spec.family === 'twin') {
      const open = ramp(reload, 0.07, 0.2) * (1 - ramp(reload, 0.8, 0.91))
      hinge(magazine, [plan.hinge[1], plan.hinge[2]], -0.62 * open)
      bolt.position.set(0, 0, 0)
    } else {
      const drawn = reload ? ramp(reload, 0.16, 0.46) : ammo === 0 ? 0 : 1
      const ready = reload ? reload > 0.6 : ammo !== 0
      bolt.position.set(0, 0, 0)
      bolt.visible = drawn > 0.97
      magazine.visible = ready
      if (slack) {
        slack.visible = !bolt.visible
        // La corde suit la main pendant l'armement.
        slack.scale.z = 1
        slack.position.z = (recoil > 0.5 ? 0.006 * Math.sin(recoil * 30) : 0) + drawn * 0.02
      }
    }
  }
}
export const shellOf = (spec) => {
  const g = new Surface(metal)
  if (spec.family === 'lever') {
    g.tube(brass, [0, 0, -0.012], [0, 0, 0.022], 0.0058, 14)
    g.tube(0x9a5b36, [0, 0, -0.012], [0, 0, -0.026], 0.0052, 14, 0.0022)
  } else if (spec.family === 'crossbow') {
    g.tube(0x1f2426, [0, 0, 0.06], [0, 0, -0.16], 0.0036, 12)
    g.tube(wear, [0, 0, -0.16], [0, 0, -0.19], 0.005, 12, 0.0006)
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (i * 2 * Math.PI) / 3
      g.tube(i ? 0xd7d2c3 : orange, [Math.cos(a) * 0.003, Math.sin(a) * 0.003, 0.02], [Math.cos(a) * 0.01, Math.sin(a) * 0.01, 0.035], 0.008, 6, 0.004)
    }
  } else {
    g.tube(0x97261c, [0, 0, -0.041], [0, 0, 0.018], 0.011, 16)
    g.tube(brass, [0, 0, 0.018], [0, 0, 0.028], 0.0116, 16)
  }
  return g
}
export const swaps = (spec) => racked(spec) && !isHandgun(spec)
