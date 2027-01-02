import { Forge, M, matter, steps } from './forge.mjs'
import { container } from './motor-bodies.mjs'

// Mobilier urbain, portuaire, routier, rural et de crise. Chaque entrée porte
// son atelier. `size` : rayon utile au sol en mètres. `where` et `use` suivent
// le catalogue des véhicules. `wall` : objet qui s'adosse, dos vers +z.
const list = []
const prop = (id, label, size, where, use, draw, options = {}) =>
  list.push({ id, label, size, where: where.split(' '), use: use.split(' '), draw, ...options })
const PI = Math.PI

// Bac roulant de 240 litres : 1,08 m de haut, 0,58 de large, 0,74 de profondeur.
// Cuve conique à nervures, collerette, couvercle bombé, poignée et deux roues.
const wheelie = (f, x, z, yaw, mat, lid = mat) =>
  f.at(x, 0, z, () => {
    const ring = (y, w, a, b) => {
      const r = 0.05
      return [[-w + r, y, a], [w - r, y, a], [w, y, a + r], [w, y, b - r], [w - r, y, b], [-w + r, y, b], [-w, y, b - r], [-w, y, a + r]]
    }
    f.loft([ring(0.04, 0.2, -0.22, 0.2), ring(0.1, 0.21, -0.24, 0.22), ring(0.95, 0.262, -0.335, 0.29)], mat, { crease: 50 })
    f.loft([ring(0.94, 0.285, -0.365, 0.315), ring(0.995, 0.29, -0.37, 0.32)], mat, { crease: 30 })
    f.loft([ring(0.998, 0.285, -0.37, 0.34), ring(1.03, 0.275, -0.355, 0.33), ring(1.055, 0.2, -0.26, 0.27)], lid, { crease: 60 })
    f.sides((s) => {
      f.at(s * 0.25, 0.1, 0.25, () => f.spin([[0.055, -0.03], [0.1, -0.025], [0.1, 0.025], [0.055, 0.03]], M.rubber, 14))
      f.box(s * 0.16, 1.0, 0.345, 0.04, 0.06, 0.06, mat)
      if (f.fine) f.at(s * 0.13, 0.52, -0.297, () => f.box(0, 0, 0, 0.022, 0.72, 0.016, mat, { r: 0.005 }), { pitch: 0.112 })
    })
    f.tube([[-0.2, 1.01, 0.365], [0.2, 1.01, 0.365]], 0.014, mat, 7)
    f.tube([[-0.23, 0.1, 0.25], [0.23, 0.1, 0.25]], 0.012, M.steel, 5)
    f.at(0, 0.7, -0.322, () => {
      f.box(0, 0, 0, 0.2, 0.15, 0.006, M.white, { r: 0 })
      f.box(0, 0.03, -0.004, 0.13, 0.03, 0.004, M.black, { r: 0 })
      f.box(0, -0.03, -0.004, 0.13, 0.014, 0.004, M.black, { r: 0 })
    }, { pitch: 0.112 })
  }, { yaw })
const legs = (f, w, d, h, mat, t = 0.05) => {
  for (const a of [-1, 1]) for (const b of [-1, 1]) f.box((a * w) / 2, h / 2, (b * d) / 2, t, h, t, mat)
}
const slats = (f, y, w, d, n, mat, h = 0.035) => {
  for (let i = 0; i < n; i++) f.box(0, y, ((i + 0.5) / n - 0.5) * d, w, h, (d / n) * 0.78, mat, { r: 0.008 })
}
// Feuillage : un cœur sombre et des feuilles pliées, chacune avec sa teinte.
const sphereBush = (f, x, y, z, r, mat = M.leaf) => {
  const shade = (k) => mat.map((v, i) => (i < 3 ? v * k : v))
  f.ball(x, y, z, r * 0.8, r * 0.7, r * 0.8, shade(0.32), 8)
  const n = f.fine ? Math.round(170 * Math.min(1.5, r / 0.35)) : Math.round(Math.max(10, 34 * Math.min(1, r / 0.35)))
  const size = (f.fine ? 0.075 : 0.17) * Math.sqrt(r / 0.35)
  for (let i = 0; i < n; i++) {
    const h = 1 - ((i + 0.5) / n) * 1.72,
      a = i * 2.39996,
      q = Math.sqrt(1 - h * h),
      wave = 0.86 + 0.2 * Math.sin(i * 12.9898) + 0.1 * Math.sin(a * 3 + h * 5)
    const out = [q * Math.cos(a), h, q * Math.sin(a)]
    const c = [x + out[0] * r * wave, Math.max(0.03, y + out[1] * r * 0.88 * wave), z + out[2] * r * wave]
    const turn = i * 1.7,
      u = [Math.cos(turn), 0.35 * Math.sin(i * 3.1), Math.sin(turn)],
      tip = [0, 1, 2].map((k) => c[k] + (out[k] * 0.9 + u[k] * 0.9 + (k === 1 ? 0.25 : 0)) * size),
      foot = [0, 1, 2].map((k) => c[k] - (out[k] * 0.4 + u[k] * 0.7) * size)
    const wide = [out[1] * u[2] - out[2] * u[1], out[2] * u[0] - out[0] * u[2], out[0] * u[1] - out[1] * u[0]]
    const P = [
      ...foot,
      ...c.map((v, k) => v + wide[k] * size * 0.45),
      ...tip,
      ...c.map((v, k) => v - wide[k] * size * 0.45),
    ]
    // Deux faces : une feuille se voit aussi de dos.
    f.emit(P, [...out, ...out, ...out, ...out], [0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0], shade(0.72 + 0.5 * (0.5 + 0.5 * Math.sin(i * 7.7)) * (0.7 + 0.3 * h)))
  }
}
const crate = (f, x, y, z, w, h, d, mat = M.plank, yaw = 0) =>
  f.at(x, y, z, () => {
    // Planches séparées, cadres et diagonale : pas une image sur un cube.
    f.box(0, h / 2, 0, w - 0.06, h - 0.04, d - 0.06, M.seal, { r: 0 })
    const n = f.fine ? Math.max(3, Math.round(h / 0.17)) : 1
    for (let i = 0; i < n; i++) {
      const y = ((i + 0.5) * h) / n,
        t = (h / n) * (f.fine ? 0.92 : 1)
      f.sides((s) => {
        f.box(0, y, s * (d / 2 - 0.025), w - 0.02, t, 0.03, mat, { r: 0.006 })
        f.box(s * (w / 2 - 0.025), y, 0, 0.03, t, d - 0.02, mat, { r: 0.006 })
      })
    }
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        f.box((a * (w - 0.06)) / 2, h / 2, b * (d / 2), 0.09, h, 0.035, M.wood)
        f.box(a * (w / 2), h / 2, (b * (d - 0.06)) / 2, 0.035, h, 0.09, M.wood)
      }
    f.sides((s) => {
      for (const y of [0.05, h - 0.05]) {
        f.box(0, y, s * (d / 2), w, 0.09, 0.035, M.wood)
        f.box(s * (w / 2), y, 0, 0.035, 0.09, d, M.wood)
      }
      f.box(0, h / 2, s * (d / 2), Math.hypot(w, h) * 0.86, 0.08, 0.028, M.wood, { roll: Math.atan2(h, w) * s })
    })
    for (let i = 0; i < 4; i++) f.box(((i + 0.5) / 4 - 0.5) * w, h - 0.005, 0, w / 4 - 0.02, 0.03, d, mat, { r: 0.006 })
  }, { yaw })
const drum = (f, x, y, z, mat, lid = mat, r = 0.29, h = 0.88) =>
  f.turn(x, y, z, [[r * 0.94, 0], [r, 0.02], [r, h * 0.3], [r * 1.045, h * 0.33], [r, h * 0.36], [r, h * 0.63], [r * 1.045, h * 0.66], [r, h * 0.69], [r, h - 0.02], [r * 0.95, h], [r * 0.9, h - 0.025], [0.02, h - 0.025]], mat, 20) &&
  f.turn(x + r * 0.5, y + h - 0.03, z, [[0.045, 0], [0.045, 0.03], [0.02, 0.035]], lid, 8)
const bag = (f, x, y, z, w = 0.55, mat = M.canvas, yaw = 0) =>
  f.at(x, y, z, () => f.ball(0, 0.1, 0, w / 2, 0.105, 0.17, mat, 10), { yaw })
const tyre = (f, x, y, z, r = 0.32, w = 0.2) =>
  f.turn(x, y, z, [[r * 0.6, 0.02], [r * 0.95, 0], [r, w * 0.2], [r, w * 0.8], [r * 0.95, w], [r * 0.6, w - 0.02], [r * 0.56, w / 2], [r * 0.6, 0.02]], M.rubber, 18)
const parasol = (f, x, z, r, mat, h = 2.35) => {
  f.turn(x, 0, z, [[0.22, 0], [0.22, 0.06], [0.03, 0.09], [0.022, h], [0.01, h + 0.1]], M.steel, 10)
  f.at(x, h - 0.28, z, () => f.spin([[r, 0], [r * 1.01, 0.02], [r * 0.5, 0.25], [0.02, 0.4], [0.02, 0.37], [r * 0.5, 0.22], [r * 0.96, 0]].map(([a, b]) => [a, b]), mat, 8, 20), { roll: PI / 2 })
}
const chair = (f, x, z, yaw, mat = M.steel) =>
  f.at(x, 0, z, () => {
    legs(f, 0.38, 0.38, 0.44, mat, 0.026)
    f.box(0, 0.45, 0, 0.43, 0.03, 0.42, mat)
    f.box(0, 0.68, 0.2, 0.42, 0.34, 0.025, mat, { pitch: -0.12 })
  }, { yaw })
const suitcase = (f, x, z, w, h, d, mat, yaw = 0) =>
  f.at(x, 0, z, () => {
    f.box(0, 0.05 + h / 2, 0, w, h, d, mat, { r: 0.05 })
    if (f.fine) for (let i = -2; i <= 2; i++) f.box(i * w * 0.17, 0.05 + h / 2, -d / 2, 0.02, h * 0.86, 0.015, mat)
    f.tube([[-w * 0.2, h + 0.04, d * 0.2], [-w * 0.2, h + 0.34, d * 0.2], [w * 0.2, h + 0.34, d * 0.2], [w * 0.2, h + 0.04, d * 0.2]], 0.01, M.steel, 5)
    f.sides((s) => f.ball(s * w * 0.38, 0.03, 0, 0.03, 0.03, 0.03, M.black, 6))
  }, { yaw })
const signpost = (f, h, draw) => {
  f.tube([[0, 0, 0], [0, h, 0]], 0.032, M.steel, 8)
  draw()
}

// Rue
prop('banc', 'Banc à lattes', 0.95, 'eu sa af oc', 'street park', (f) => {
  f.sides((s) => {
    f.tube([[s * 0.7, 0, -0.22], [s * 0.7, 0.4, -0.2], [s * 0.7, 0.44, 0.2], [s * 0.7, 0.86, 0.34]], 0.026, M.iron, 7)
    f.tube([[s * 0.7, 0, 0.3], [s * 0.7, 0.42, 0.16]], 0.026, M.iron, 7)
    f.tube([[s * 0.7, 0.62, 0.26], [s * 0.7, 0.64, -0.2], [s * 0.7, 0.42, -0.2]], 0.018, M.iron, 7)
  })
  f.at(0, 0, -0.02, () => slats(f, 0.45, 1.7, 0.44, 5, M.wood))
  for (let i = 0; i < 3; i++) f.box(0, 0.58 + i * 0.12, 0.245 + i * 0.035, 1.7, 0.095, 0.03, M.wood, { pitch: 0.28 })
}, { wall: true })
prop('banc-beton', 'Banc en béton', 0.95, 'w', 'street park', (f) => {
  f.sides((s) => f.box(s * 0.6, 0.2, 0, 0.22, 0.4, 0.42, M.concrete, { r: 0.04 }))
  f.box(0, 0.44, 0, 1.75, 0.1, 0.48, M.concrete, { r: 0.03 })
})
prop('corbeille', 'Corbeille de rue', 0.55, 'w', 'street park', (f) => {
  f.turn(0, 0.06, 0, [[0.22, 0], [0.25, 0.7], [0.27, 0.74], [0.24, 0.74], [0.2, 0.1]], M.green, 16)
  for (let i = 0; i < 10; i++) f.box(Math.cos((i * PI) / 5) * 0.255, 0.42, Math.sin((i * PI) / 5) * 0.255, 0.03, 0.66, 0.03, M.iron)
  f.ball(0.02, 0.78, 0.03, 0.2, 0.1, 0.18, M.black, 8)
  bag(f, 0.36, 0, 0.1, 0.34, M.black, 1)
})
prop('poubelles', 'Bacs roulants', 0.9, 'eu oc na', 'street', (f) => {
  for (const [x, m, y] of [[-0.64, M.green, 0.07], [0.02, M.yellow, -0.05], [0.67, M.black, 0.1]]) wheelie(f, x, 0, y, m)
}, { wall: true })
prop('benne', 'Conteneur à déchets', 1.1, 'na w', 'street', (f) => {
  f.loft([[0.15, 0.85, 0.5], [0.5, 0.9, 0.62], [1.15, 0.9, 0.68]].map(([h, w, d]) => [[-w, h, -d * 0.8], [w, h, -d * 0.8], [w, h, d], [-w, h, d]]), M.green, { crease: 20 })
  f.sides((s) => {
    f.box(s * 0.45, 1.2, 0.05, 0.86, 0.05, 1.28, M.black, { r: 0.02, pitch: s > 0 ? 0.14 : 0.02 })
    f.box(s * 0.93, 0.8, 0, 0.1, 0.13, 0.9, M.steel)
    for (const z of [-0.35, 0.4]) f.at(s * 0.7, 0.08, z, () => f.spin([[0.08, -0.03], [0.08, 0.03]], M.rubber, 10))
  })
  for (let i = -2; i <= 2; i++) f.box(i * 0.36, 0.72, -0.56, 0.05, 0.8, 0.06, M.green)
  f.ball(0.3, 1.24, -0.1, 0.3, 0.2, 0.26, M.black, 9)
}, { wall: true })
prop('sacs', 'Sacs-poubelle', 0.7, 'w', 'street', (f) => {
  for (const [x, z, r, m] of [[-0.3, 0, 0.3, M.black], [0.25, 0.1, 0.34, M.black], [0, -0.3, 0.26, M.blue], [0.05, 0.1, 0.28, M.black]]) {
    const y = x === 0.05 ? 0.5 : r * 0.72
    f.ball(x, y, z, r, r * 0.8, r * 0.92, m, 10)
    f.turn(x, y + r * 0.72, z, [[0.07, 0], [0.03, 0.06], [0.08, 0.13]], m, 7)
  }
})
prop('potelets', 'Rangée de potelets', 1.3, 'eu jp as', 'street', (f) => {
  for (let i = -1; i <= 1; i++) {
    f.turn(i * 1.1, 0, 0, [[0.06, 0], [0.06, 0.05], [0.042, 0.07], [0.042, 0.86], [0.06, 0.88], [0.06, 0.94], [0.02, 0.99]], M.iron, 12)
    f.turn(i * 1.1, 0.74, 0, [[0.046, 0], [0.046, 0.07]], M.white, 12)
  }
})
prop('potelets-chaine', 'Bornes et chaîne', 1.2, 'eu na', 'street park', (f) => {
  f.sides((s) => f.turn(s * 1.0, 0, 0, [[0.16, 0], [0.13, 0.55], [0.15, 0.6], [0.09, 0.74], [0.02, 0.78]], M.stone, 14))
  f.tube(steps(-0.92, 0.92, 10).map((x) => [x, 0.28 + 0.26 * (x / 0.92) ** 2, 0]), 0.014, M.iron, 5)
})
prop('hydrant', 'Borne d’incendie', 0.3, 'na jp as', 'street', (f) => {
  f.turn(0, 0, 0, [[0.16, 0], [0.16, 0.06], [0.11, 0.08], [0.11, 0.46], [0.14, 0.48], [0.14, 0.53], [0.1, 0.62], [0.04, 0.68], [0.035, 0.74]], M.red, 16)
  f.at(0, 0.4, 0, () => f.spin([[0.055, -0.2], [0.07, -0.19], [0.07, -0.14], [0.05, -0.1], [0.05, 0.1], [0.07, 0.14], [0.07, 0.19], [0.055, 0.2]], M.red, 10))
  f.at(0, 0.4, -0.12, () => f.spin([[0.07, -0.05], [0.08, 0.05]], M.steel, 10), { yaw: PI / 2 })
})
prop('poteau-incendie', 'Poteau d’incendie', 0.3, 'eu af', 'street', (f) => {
  f.turn(0, 0, 0, [[0.14, 0], [0.12, 0.1], [0.12, 0.85], [0.15, 0.88], [0.15, 1.0], [0.1, 1.08], [0.02, 1.1]], M.red, 16)
  f.sides((s) => f.at(s * 0.14, 0.5, 0, () => f.spin([[0.06, -0.05], [0.07, 0.05]], M.steel, 10)))
  f.box(0, 0.5, -0.14, 0.1, 0.1, 0.08, M.steel)
})
prop('boite-lettres', 'Boîte aux lettres', 0.4, 'eu', 'street', (f) => {
  f.box(0, 0.35, 0, 0.12, 0.7, 0.12, M.iron)
  f.box(0, 1.1, 0, 0.52, 0.86, 0.36, M.yellow, { r: 0.06 })
  f.box(0, 1.34, -0.185, 0.36, 0.05, 0.03, M.seal)
  f.box(0, 1.0, -0.185, 0.3, 0.3, 0.01, M.white)
}, { wall: true })
prop('boite-postale-us', 'Boîte postale bleue', 0.4, 'na', 'street', (f) => {
  legs(f, 0.4, 0.4, 0.2, M.blue, 0.06)
  f.loft(steps(-0.25, 0.25, 1).map((x) => [[x, 0.18, -0.25], [x, 0.18, 0.25], [x, 0.95, 0.25], ...steps(0, PI, 7).map((a) => [x, 0.95 + 0.25 * Math.sin(a), 0.25 * Math.cos(a)]), [x, 0.95, -0.25]]), M.blue, { crease: 40 })
  f.box(0, 0.98, -0.25, 0.4, 0.14, 0.04, M.steel)
})
prop('boite-rouge', 'Boîte postale cylindrique', 0.35, 'eu jp', 'street', (f) => {
  f.turn(0, 0, 0, [[0.24, 0], [0.24, 0.12], [0.21, 0.14], [0.21, 1.3], [0.25, 1.33], [0.25, 1.4], [0.16, 1.5], [0.02, 1.54]], M.red, 20)
  f.box(0, 1.16, -0.21, 0.24, 0.05, 0.03, M.seal)
  f.box(0, 0.8, -0.205, 0.17, 0.22, 0.02, M.white)
})
prop('cabine', 'Cabine téléphonique', 0.6, 'w', 'street', (f) => {
  f.box(0, 0.05, 0, 0.92, 0.1, 0.92, M.iron)
  for (const a of [-1, 1]) for (const b of [-1, 1]) f.box(a * 0.42, 1.15, b * 0.42, 0.07, 2.2, 0.07, M.red)
  f.box(0, 2.28, 0, 0.96, 0.2, 0.96, M.red, { r: 0.05 })
  f.box(0, 2.3, -0.485, 0.7, 0.1, 0.01, M.bulb)
  f.sides((s) => {
    f.box(s * 0.43, 1.15, 0, 0.015, 2.05, 0.78, M.glass)
    for (let i = 1; i < 6; i++) f.box(s * 0.43, 0.1 + i * 0.36, 0, 0.03, 0.03, 0.8, M.red)
  })
  f.box(0, 1.15, 0.43, 0.78, 2.05, 0.03, M.red)
  f.box(0.05, 1.35, 0.36, 0.32, 0.5, 0.14, M.iron, { r: 0.03 })
  f.tube([[-0.13, 1.5, 0.28], [-0.17, 1.0, 0.2], [-0.05, 0.85, 0.15]], 0.012, M.black, 5)
  f.box(-0.05, 0.78, 0.14, 0.05, 0.2, 0.05, M.black, { r: 0.02 })
}, { wall: true })
prop('abribus', 'Abribus', 2.1, 'w', 'street', (f) => {
  for (const [x, z] of [[-1.8, 0.55], [0, 0.55], [1.8, 0.55], [-1.8, -0.55], [1.8, -0.55]]) f.box(x, 1.2, z, 0.07, 2.4, 0.07, M.iron)
  f.box(0, 2.45, 0, 3.9, 0.1, 1.5, M.iron, { r: 0.03 })
  f.sides((s) => f.box(s * 0.9, 1.25, 0.55, 1.7, 1.9, 0.014, M.film))
  f.box(-1.8, 1.25, 0, 0.014, 1.9, 1, M.film)
  // Cadres, traverses et bande de repérage : un vitrage ne tient jamais seul.
  for (const y of [0.28, 2.2]) {
    f.sides((s) => f.box(s * 0.9, y, 0.55, 1.73, 0.05, 0.05, M.iron))
    f.box(-1.8, y, 0, 0.05, 0.05, 1.04, M.iron)
  }
  f.sides((s) => f.box(s * 0.9, 1.45, 0.54, 1.7, 0.06, 0.006, M.white, { r: 0 }))
  f.box(-1.807, 1.45, 0, 0.006, 0.06, 1, M.white, { r: 0 })
  // Caisson d'affichage double face au format abribus, 1,20 × 1,76 m.
  f.box(1.8, 1.22, 0, 0.12, 1.98, 1.36, M.black, { r: 0.03 })
  f.sides((s) => f.at(1.8 + s * 0.062, 1.22, 0, () => {
    f.box(0, 0, 0, 0.008, 1.76, 1.2, M.paper, { r: 0 })
    f.box(s * 0.003, 0.2, 0, 0.008, 0.9, 1.2, M.blue, { r: 0 })
    f.box(s * 0.005, -0.16, 0, 0.008, 0.05, 1.2, M.orange, { r: 0 })
    f.text('EVACUATION', s * 0.01, 0.42, 0, 0.13, M.white, { yaw: (s * PI) / 2, bold: 0.2 })
    f.text('QUAI 6', s * 0.01, 0.12, 0, 0.24, M.white, { yaw: (s * PI) / 2, bold: 0.2 })
    for (let i = 0; i < 4; i++) f.box(s * 0.005, -0.34 - i * 0.1, s * 0.1, 0.008, 0.035, 0.9 - (i % 3) * 0.14, M.black, { r: 0 })
  }))
  f.box(-0.3, 0.46, 0.3, 2.2, 0.05, 0.36, M.wood)
  for (const x of [-1.2, 0.6]) f.box(x, 0.23, 0.3, 0.05, 0.44, 0.3, M.iron)
}, { wall: true })
prop('kiosque', 'Kiosque à journaux', 1.5, 'eu sa na', 'street', (f) => {
  f.turn(0, 0, 0, [[1.25, 0], [1.25, 0.12], [1.18, 0.14], [1.18, 2.2], [1.5, 2.26], [1.5, 2.36], [0.9, 2.65], [0.5, 2.95], [0.12, 3.1], [0.06, 3.4]], M.green, 8, 20)
  f.box(0, 1.5, -1.12, 1.1, 1.0, 0.2, M.seal)
  f.box(0, 0.98, -1.24, 1.3, 0.06, 0.4, M.wood)
  for (let i = 0; i < 12; i++) f.box(-0.5 + (i % 6) * 0.2, 1.06, -1.3 + (i > 5 ? 0.18 : 0), 0.17, 0.05, 0.14, [M.paper, M.red, M.blue, M.white][i % 4], { yaw: i * 0.1 })
})
prop('colonne', 'Colonne d’affichage', 0.9, 'eu', 'street', (f) => {
  f.turn(0, 0, 0, [[0.8, 0], [0.8, 0.2], [0.7, 0.24], [0.7, 2.9], [0.86, 2.96], [0.86, 3.1], [0.6, 3.35], [0.25, 3.6], [0.1, 3.9], [0.02, 4.05]], M.green, 20)
  const posters = [M.paper, M.red, M.yellow, M.blue, M.cream]
  posters.forEach((m, i) => f.at(0, 1.6 + (i % 2) * 0.1, 0, () => f.box(0, 0, -0.69, 0.68, 1.3, 0.06, m, { r: 0 }), { yaw: (i * 2 * PI) / 5 }))
})
prop('horodateur', 'Horodateur', 0.3, 'eu na', 'street', (f) => {
  f.box(0, 0.45, 0, 0.16, 0.9, 0.14, M.iron)
  f.box(0, 1.2, 0, 0.34, 0.62, 0.26, M.blue, { r: 0.05 })
  f.box(0, 1.32, -0.13, 0.2, 0.12, 0.02, M.screen)
  f.box(0, 1.1, -0.13, 0.2, 0.14, 0.02, M.black)
  f.box(0, 1.6, 0, 0.3, 0.22, 0.04, M.white)
})
prop('parcmetre', 'Parcmètres jumeaux', 0.35, 'na', 'street', (f) => {
  f.turn(0, 0, 0, [[0.06, 0], [0.035, 0.05], [0.035, 1.05]], M.steel, 10)
  f.box(0, 1.06, 0, 0.3, 0.05, 0.06, M.steel)
  f.sides((s) => {
    f.ball(s * 0.13, 1.26, 0, 0.09, 0.16, 0.07, M.iron, 10)
    f.ball(s * 0.13, 1.32, -0.05, 0.06, 0.05, 0.03, M.glass, 8)
  })
})
prop('feu', 'Feu tricolore', 0.35, 'w', 'street road', (f) => {
  f.turn(0, 0, 0, [[0.13, 0], [0.1, 0.25], [0.055, 0.32], [0.05, 3.3]], M.iron, 12)
  f.box(0, 2.85, -0.14, 0.3, 0.9, 0.18, M.black, { r: 0.04 })
  f.box(0, 2.85, -0.06, 0.46, 1.06, 0.015, M.black, { r: 0.007 })
  ;[M.tail, M.amber, M.green].forEach((m, i) => {
    f.ball(0, 3.13 - i * 0.28, -0.25, 0.09, 0.09, 0.03, m, 10)
    f.at(0, 3.13 - i * 0.28 + 0.1, -0.3, () => f.box(0, 0, 0, 0.22, 0.02, 0.16, M.black))
  })
  f.box(0, 1.9, -0.1, 0.2, 0.42, 0.12, M.black, { r: 0.03 })
})
prop('arceaux', 'Arceaux à vélos', 1.1, 'eu na jp', 'street', (f) => {
  for (let i = -1; i <= 1; i++) f.tube([[i * 0.8, 0, -0.36], [i * 0.8, 0.62, -0.36], [i * 0.8, 0.78, -0.22], [i * 0.8, 0.78, 0.22], [i * 0.8, 0.62, 0.36], [i * 0.8, 0, 0.36]], 0.025, M.steel, 8)
})
prop('terrasse', 'Table de terrasse', 1.85, 'eu sa me', 'street', (f) => {
  f.turn(0, 0, 0, [[0.2, 0], [0.18, 0.03], [0.03, 0.06], [0.03, 0.7], [0.32, 0.71], [0.32, 0.74]], M.iron, 16)
  chair(f, -0.66, 0.1, PI / 2 + 0.2, M.wood)
  chair(f, 0.62, -0.1, -PI / 2, M.wood)
  f.at(0.1, 0.24, 0.95, () => chair(f, 0, 0, 0.4, M.wood), { pitch: 1.5 })
  for (const [x, z] of [[-0.1, 0.05], [0.12, -0.08]]) f.turn(x, 0.74, z, [[0.03, 0], [0.035, 0.09], [0.028, 0.09]], M.white, 8)
})
prop('parasol', 'Parasol de café', 1.5, 'eu sa me oc', 'street beach', (f) => {
  parasol(f, 0, 0, 1.35, M.cloth)
  f.turn(0.1, 0, 0.1, [[0.3, 0], [0.3, 0.02], [0.03, 0.05], [0.03, 0.7], [0.38, 0.71], [0.38, 0.74]], M.steel, 14)
  chair(f, -0.72, 0.1, PI / 2, M.white)
  chair(f, 0.82, 0.3, -PI / 2, M.white)
})
prop('menu', 'Ardoise de restaurant', 0.4, 'eu sa na', 'street', (f) => {
  f.sides((s) => f.at(0, 0, s * 0.17, () => {
    f.box(0, 0.5, 0, 0.58, 1, 0.03, M.wood)
    f.box(0, 0.54, s * 0.016, 0.48, 0.8, 0.012, M.black)
    for (let i = 0; i < 5; i++) f.box(-0.02 * i, 0.78 - i * 0.12, s * 0.024, 0.34 - 0.04 * (i % 3), 0.02, 0.004, M.white, { r: 0 })
  }, { pitch: -s * 0.16 }))
})
prop('jardiniere', 'Jardinière fleurie', 0.8, 'w', 'street park', (f) => {
  f.box(0, 0.24, 0, 1.35, 0.48, 0.48, M.wood, { r: 0.03 })
  f.box(0, 0.47, 0, 1.24, 0.04, 0.38, M.soil)
  for (let i = 0; i < 4; i++) sphereBush(f, -0.48 + i * 0.32, 0.6, (i % 2) * 0.08 - 0.04, 0.2)
  for (let i = 0; i < 9; i++) f.ball(-0.55 + i * 0.135, 0.78 + (i % 3) * 0.03, ((i * 7) % 5) * 0.06 - 0.12, 0.035, 0.03, 0.035, i % 2 ? M.cloth : M.yellow, 6)
}, { wall: true })
prop('pot-olivier', 'Olivier en pot', 0.7, 'eu me na', 'street park', (f) => {
  f.turn(0, 0, 0, [[0.24, 0], [0.34, 0.45], [0.38, 0.5], [0.33, 0.5], [0.3, 0.44], [0.02, 0.44]], M.rust, 16)
  f.tube([[0, 0.4, 0], [0.05, 0.9, 0.02], [-0.04, 1.35, 0]], [0.055, 0.04, 0.03], M.wood, 7)
  sphereBush(f, 0, 1.65, 0, 0.4)
})
prop('kiosque-fleurs', 'Étal de fleuriste', 1.2, 'eu na jp', 'street market', (f) => {
  f.sides((s) => {
    for (let r = 0; r < 3; r++) f.box(s * 0.88, 0.1 + r * 0.11, -0.3 + r * 0.32, 0.05, 0.2 + r * 0.22, 0.05, M.wood)
  })
  for (let r = 0; r < 3; r++) {
    f.box(0, 0.2 + r * 0.22, -0.3 + r * 0.32, 1.9, 0.05, 0.34, M.wood)
    for (let i = 0; i < 6; i++) {
      const x = -0.78 + i * 0.31
      f.turn(x, 0.22 + r * 0.22, -0.3 + r * 0.32, [[0.08, 0], [0.11, 0.22], [0.09, 0.22]], M.steel, 9)
      sphereBush(f, x, 0.52 + r * 0.22, -0.3 + r * 0.32, 0.12, [M.cloth, M.yellow, M.white, M.leaf, M.red][(i + r) % 5])
    }
  }
}, { wall: true })
prop('distributeur', 'Distributeurs de boissons', 1.1, 'jp as', 'street', (f) => {
  f.sides((s) => {
    f.box(s * 0.52, 0.95, 0, 0.98, 1.86, 0.74, s > 0 ? M.red : M.white, { r: 0.03 })
    f.box(s * 0.52, 1.34, -0.375, 0.84, 0.86, 0.02, M.bulb)
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) f.turn(s * 0.52 - 0.33 + i * 0.13, 1.0 + r * 0.28, -0.4, [[0.035, 0], [0.035, 0.16], [0.02, 0.19]], [M.red, M.blue, M.green, M.yellow, M.white][(i + r * 2) % 5], 7)
    f.box(s * 0.52, 0.34, -0.38, 0.6, 0.2, 0.02, M.seal)
    f.box(s * 0.52 + 0.32, 0.72, -0.38, 0.1, 0.24, 0.02, M.steel)
  })
}, { wall: true })
prop('lanterne-pierre', 'Lanterne de pierre', 0.45, 'jp', 'park street', (f) => {
  f.turn(0, 0, 0, [[0.34, 0], [0.34, 0.14], [0.14, 0.22], [0.12, 0.8], [0.28, 0.92], [0.28, 1.0], [0.2, 1.02], [0.2, 1.34], [0.44, 1.38], [0.3, 1.52], [0.1, 1.66], [0.08, 1.74], [0.02, 1.84]], M.stone, 6, 25)
  f.box(0, 1.18, -0.16, 0.16, 0.2, 0.06, M.bulb)
})
prop('enseigne-japon', 'Enseigne lumineuse de ruelle', 0.4, 'jp as', 'street', (f) => {
  f.box(0, 0.06, 0, 0.5, 0.12, 0.4, M.black)
  f.box(0, 0.85, 0, 0.44, 1.45, 0.2, M.black, { r: 0.03 })
  f.sides((s) => f.box(0, 0.85, s * 0.1, 0.37, 1.34, 0.02, M.bulb))
  for (let i = 0; i < 4; i++) f.box(0, 1.34 - i * 0.3, -0.115, 0.18, 0.17, 0.006, M.red, { r: 0 })
})
prop('etal', 'Étal de marché', 1.6, 'w', 'market street', (f) => {
  for (const a of [-1, 1]) for (const b of [-1, 1]) f.box(a * 1.2, b > 0 ? 1.15 : 1.05, b * 0.65, 0.05, b > 0 ? 2.3 : 2.1, 0.05, M.wood)
  f.at(0, 2.22, 0, () => {
    for (let i = 0; i < 8; i++) f.box(-1.22 + (i + 0.5) * 0.305, 0, 0, 0.305, 0.03, 1.7, i % 2 ? M.white : M.cloth, { r: 0 })
  }, { pitch: -0.14 })
  f.box(0, 0.78, 0, 2.5, 0.06, 1.1, M.plank)
  f.box(0, 0.42, -0.5, 2.5, 0.68, 0.04, M.canvas)
  const goods = [M.orange, M.red, M.green, M.yellow, M.leaf]
  for (let i = 0; i < 5; i++) {
    const x = -0.98 + i * 0.49
    f.box(x, 0.88, -0.12, 0.44, 0.14, 0.62, M.wood)
    for (let j = 0; j < (f.fine ? 12 : 3); j++) f.ball(x - 0.14 + (j % 4) * 0.095, 0.98 + (j % 3) * 0.015, -0.34 + Math.floor(j / 4) * 0.2, 0.055, 0.05, 0.055, goods[i], 6)
  }
})
prop('caddie', 'Chariot de courses', 0.6, 'w', 'street market', (f) => {
  f.loft([[0.5, 0.2, 0.36], [0.98, 0.28, 0.48]].map(([y, w, d]) => [[-w, y, -d], [w, y, -d], [w, y, d], [-w, y, d]]), M.steel, { crease: 20 })
  f.box(0, 0.97, 0, 0.48, 0.03, 0.86, M.seal)
  f.ball(0.05, 0.9, -0.1, 0.2, 0.13, 0.26, M.paper, 8)
  f.sides((s) => {
    f.tube([[s * 0.2, 0.5, 0.36], [s * 0.24, 0.15, 0.34], [s * 0.2, 0.14, -0.42]], 0.015, M.steel, 6)
    for (const z of [-0.4, 0.34]) f.at(s * 0.21, 0.06, z, () => f.spin([[0.06, -0.015], [0.06, 0.015]], M.rubber, 10))
  })
  f.tube([[-0.28, 1.02, 0.5], [0.28, 1.02, 0.5]], 0.016, M.red, 7)
})
prop('poussette', 'Poussette abandonnée', 0.5, 'w', 'street', (f) => {
  f.sides((s) => {
    f.tube([[s * 0.22, 1.02, 0.4], [s * 0.22, 0.5, 0.05], [s * 0.2, 0.14, -0.35]], 0.014, M.steel, 6)
    f.tube([[s * 0.22, 0.6, 0.08], [s * 0.24, 0.12, 0.3]], 0.014, M.steel, 6)
    f.at(s * 0.24, 0.12, 0.3, () => f.spin([[0.12, -0.02], [0.12, 0.02]], M.rubber, 12))
    f.at(s * 0.2, 0.09, -0.36, () => f.spin([[0.09, -0.02], [0.09, 0.02]], M.rubber, 12))
  })
  f.tube([[-0.22, 1.02, 0.4], [0.22, 1.02, 0.4]], 0.018, M.black, 6)
  f.box(0, 0.46, -0.05, 0.38, 0.1, 0.42, M.blue, { r: 0.04 })
  f.box(0, 0.7, 0.14, 0.38, 0.5, 0.08, M.blue, { r: 0.03, pitch: 0.3 })
  f.ball(0, 0.92, 0.1, 0.21, 0.16, 0.24, M.blue, 10)
})
prop('fauteuil-roulant', 'Fauteuil roulant', 0.5, 'w', 'street rescue', (f) => {
  f.sides((s) => {
    f.wheel(s * 0.3, 0.3, 0.08, 0.3, 0.035, 'wire', 1)
    f.at(s * 0.24, 0.08, -0.38, () => f.spin([[0.08, -0.015], [0.08, 0.015]], M.rubber, 10))
    f.tube([[s * 0.25, 0.92, 0.3], [s * 0.25, 0.5, 0.2], [s * 0.25, 0.48, -0.3], [s * 0.22, 0.15, -0.48]], 0.014, M.steel, 6)
  })
  f.box(0, 0.48, -0.04, 0.46, 0.06, 0.42, M.black, { r: 0.025 })
  f.box(0, 0.74, 0.22, 0.46, 0.44, 0.05, M.black, { r: 0.02, pitch: 0.12 })
})
prop('valises', 'Bagages abandonnés', 0.8, 'w', 'street air port station', (f) => {
  suitcase(f, -0.4, 0, 0.44, 0.62, 0.26, M.red, 0.4)
  suitcase(f, 0.15, 0.25, 0.38, 0.5, 0.22, M.blue, -0.3)
  f.at(0.45, 0.13, -0.25, () => f.box(0, 0, 0, 0.66, 0.24, 0.44, M.leather, { r: 0.05 }), { yaw: 0.7 })
  f.ball(-0.1, 0.16, -0.4, 0.3, 0.16, 0.18, M.canvas, 10)
})
prop('chariot-bagages', 'Chariot à bagages', 0.8, 'w', 'air station', (f) => {
  f.box(0, 0.2, 0, 0.6, 0.04, 1.0, M.steel)
  f.sides((s) => {
    f.tube([[s * 0.28, 0.2, 0.45], [s * 0.28, 1.0, 0.55]], 0.018, M.steel, 6)
    for (const z of [-0.4, 0.4]) f.at(s * 0.24, 0.08, z, () => f.spin([[0.08, -0.02], [0.08, 0.02]], M.rubber, 10))
  })
  f.tube([[-0.28, 1.0, 0.55], [0.28, 1.0, 0.55]], 0.024, M.red, 7)
  f.at(0, 0.17, 0, () => { suitcase(f, -0.02, 0.2, 0.46, 0.64, 0.28, M.green, 0.1); suitcase(f, 0.05, -0.2, 0.4, 0.44, 0.3, M.leather, -0.2) })
})
prop('climatiseur', 'Groupes de climatisation', 0.9, 'as jp me sa', 'street', (f) => {
  for (const x of [-0.75, -0.15, 0.15, 0.75]) f.box(x, 0.06, 0, 0.07, 0.12, 0.42, M.iron)
  for (const [x, y] of [[-0.45, 0.1], [0.45, 0.1], [-0.4, 0.72]]) {
    f.box(x, y + 0.29, 0, 0.82, 0.58, 0.32, M.cream, { r: 0.025 })
    f.at(x - 0.12, y + 0.29, -0.165, () => f.spin([[0.23, -0.01], [0.23, 0.015], [0.21, 0.02]], M.iron, 18), { yaw: PI / 2 })
    for (let i = 0; i < 4; i++) f.box(x - 0.12, y + 0.29, -0.185, 0.44, 0.012, 0.012, M.steel, { roll: (i * PI) / 4, r: 0 })
  }
  f.tube([[0.1, 1.1, 0.1], [0.3, 0.9, 0.12], [0.3, 0.1, 0.12]], 0.025, M.white, 6)
}, { wall: true })
prop('armoire-elec', 'Armoires électriques', 0.8, 'w', 'street port work', (f) => {
  f.box(-0.3, 0.68, 0, 0.86, 1.28, 0.42, M.green, { r: 0.03 })
  f.box(0.5, 0.5, 0, 0.6, 0.92, 0.38, M.steel, { r: 0.03 })
  f.box(0.05, 0.04, 0, 1.6, 0.09, 0.5, M.concrete)
  f.box(-0.3, 0.68, -0.212, 0.012, 1.1, 0.01, M.seal)
  f.box(-0.5, 1.06, -0.214, 0.18, 0.18, 0.008, M.yellow, { roll: PI / 4 })
  for (let i = 0; i < 5; i++) f.box(0.5, 0.72 + i * 0.045, -0.194, 0.4, 0.016, 0.01, M.seal, { r: 0 })
}, { wall: true })
prop('statue', 'Statue sur socle', 0.8, 'eu sa me', 'park street', (f) => {
  f.box(0, 0.14, 0, 1.3, 0.28, 1.3, M.stone, { r: 0.04 })
  f.box(0, 0.85, 0, 0.9, 1.16, 0.9, M.stone, { r: 0.05 })
  f.box(0, 1.48, 0, 1.06, 0.14, 1.06, M.stone, { r: 0.04 })
  const bronze = matter(0x4f6a58, 0.5, 0.55)
  f.turn(0, 1.54, 0, [[0.3, 0], [0.26, 0.5], [0.2, 0.9], [0.25, 1.2], [0.24, 1.4], [0.08, 1.52]], bronze, 14)
  f.ball(0, 3.18, 0, 0.11, 0.15, 0.13, bronze, 12)
  f.tube([[0.2, 2.9, 0], [0.42, 2.66, -0.1], [0.34, 2.95, -0.4]], 0.055, bronze, 8)
  f.tube([[-0.2, 2.9, 0], [-0.34, 2.5, 0.02], [-0.2, 2.25, -0.2]], 0.055, bronze, 8)
})
prop('fontaine', 'Fontaine publique', 0.55, 'eu me sa', 'street park', (f) => {
  f.turn(0, 0, 0, [[0.5, 0], [0.5, 0.4], [0.56, 0.44], [0.56, 0.5], [0.46, 0.5], [0.44, 0.3], [0.02, 0.28]], M.stone, 18)
  f.turn(0, 0.28, 0, [[0.15, 0], [0.13, 0.8], [0.2, 0.86], [0.16, 1.0], [0.05, 1.16], [0.02, 1.22]], M.green, 12)
  f.tube([[0, 0.95, -0.12], [0, 0.97, -0.28], [0, 0.88, -0.32]], 0.022, M.iron, 7)
})
prop('fontaine-eau', 'Fontaine à eau', 0.3, 'na oc', 'park street', (f) => {
  f.box(0, 0.42, 0, 0.26, 0.84, 0.24, M.steel, { r: 0.05 })
  f.turn(0, 0.82, -0.06, [[0.1, 0], [0.2, 0.08], [0.2, 0.12], [0.14, 0.09], [0.02, 0.06]], M.chrome, 14)
})
prop('jeux', 'Cheval à ressort', 0.5, 'w', 'park', (f) => {
  f.tube(steps(0, 1, 26).map((t) => [Math.cos(t * 30) * 0.1, 0.02 + t * 0.34, Math.sin(t * 30) * 0.1]), 0.016, M.iron, 5)
  f.ball(0, 0.52, 0, 0.13, 0.17, 0.36, M.red, 12)
  f.tube([[0, 0.55, -0.25], [0, 0.85, -0.36]], [0.1, 0.07], M.red, 8)
  f.ball(0, 0.88, -0.44, 0.08, 0.08, 0.15, M.yellow, 10)
  f.tube([[-0.2, 0.78, -0.3], [0.2, 0.78, -0.3]], 0.016, M.black, 6)
})
prop('pique-nique', 'Table de pique-nique', 1.2, 'na oc eu', 'park road', (f) => {
  f.at(0, 0, 0, () => slats(f, 0.75, 1.8, 0.76, 5, M.plank, 0.045))
  f.sides((s) => {
    f.at(0, 0, s * 0.7, () => slats(f, 0.45, 1.8, 0.28, 2, M.plank, 0.045))
    f.sides((k) => f.box(s * 0.62, 0.37, k * 0.36, 0.08, 0.9, 0.09, M.wood, { pitch: k * 0.6 }))
    f.box(s * 0.62, 0.4, 0, 0.07, 0.09, 1.6, M.wood)
  })
})
prop('journaux', 'Distributeurs de journaux', 0.8, 'na', 'street', (f) => {
  ;[M.red, M.blue, M.yellow].forEach((m, i) => {
    const x = (i - 1) * 0.5
    legs(f, 0, 0, 0, M.iron, 0.01)
    f.box(x, 0.2, 0.05, 0.08, 0.4, 0.3, M.iron)
    f.box(x, 0.72, 0, 0.44, 0.66, 0.4, m, { r: 0.04 })
    f.box(x, 0.78, -0.205, 0.33, 0.34, 0.012, M.glass)
    f.box(x + 0.05, 0.76, -0.214, 0.2, 0.24, 0.004, M.paper)
  })
})
prop('puits-vapeur', 'Cheminée de vapeur', 0.4, 'na', 'street', (f) => {
  f.turn(0, 0, 0, [[0.34, 0], [0.34, 0.06], [0.24, 0.1], [0.22, 2.1], [0.24, 2.12], [0.2, 2.12]], M.orange, 16)
  for (const y of [0.55, 1.05, 1.55]) f.turn(0, y, 0, [[0.245, 0], [0.24, 0.22]], M.white, 16)
})

// Routes et crise
prop('cones', 'Cônes de chantier', 1.2, 'w', 'street road work', (f) => {
  for (const [x, z, down] of [[-0.6, 0.1, 0], [0.1, -0.15, 0], [0.7, 0.2, 1]])
    f.at(x, down ? 0.17 : 0, z, () => {
      f.box(0, 0.02, 0, 0.38, 0.04, 0.38, M.black)
      f.turn(0, 0.04, 0, [[0.15, 0], [0.03, 0.66], [0.02, 0.67]], M.orange, 14)
      f.turn(0, 0.28, 0, [[0.11, 0], [0.086, 0.13]], M.white, 14)
      f.turn(0, 0.5, 0, [[0.07, 0], [0.056, 0.08]], M.white, 14)
    }, { pitch: down ? 1.45 : 0, yaw: x })
})
prop('barriere-police', 'Barrière de police', 1.2, 'w', 'street rescue', (f) => {
  f.tube([[-1.05, 0.12, 0], [-1.05, 1.02, 0], [-0.95, 1.1, 0], [0.95, 1.1, 0], [1.05, 1.02, 0], [1.05, 0.12, 0]], 0.02, M.steel, 7)
  f.tube([[-1.05, 0.26, 0], [1.05, 0.26, 0]], 0.016, M.steel, 6)
  for (let i = 1; i < 15; i++) f.tube([[-1.05 + i * 0.14, 0.26, 0], [-1.05 + i * 0.14, 1.1, 0]], 0.008, M.steel, 4)
  f.sides((s) => f.box(s * 0.85, 0.05, 0, 0.05, 0.03, 0.62, M.steel))
  f.box(0, 0.72, -0.022, 1.0, 0.24, 0.008, M.blue, { r: 0 })
  f.text('POLICE', 0, 0.72, -0.029, 0.14, M.white, { yaw: PI })
})
prop('barriere-route', 'Barrière de chantier lumineuse', 1.1, 'w', 'road street work', (f) => {
  f.sides((s) => {
    f.box(s * 0.8, 0.5, 0, 0.06, 1, 0.06, M.steel)
    f.box(s * 0.8, 0.04, 0, 0.1, 0.06, 0.6, M.black)
    f.ball(s * 0.8, 1.1, 0, 0.09, 0.09, 0.06, M.amber, 10)
  })
  for (const y of [0.42, 0.82]) {
    f.box(0, y, -0.04, 1.8, 0.22, 0.03, M.white)
    for (let i = 0; i < 6; i++) f.box(-0.75 + i * 0.3, y, -0.058, 0.13, 0.2, 0.006, M.red, { roll: 0.35, r: 0 })
  }
})
prop('glissiere-beton', 'Séparateur en béton', 1.5, 'w', 'road street work', (f) => {
  f.loft(steps(-1.45, 1.45, 1).map((x) => [[x, 0, -0.3], [x, 0, 0.3], [x, 0.16, 0.3], [x, 0.36, 0.17], [x, 0.88, 0.1], [x, 0.88, -0.1], [x, 0.36, -0.17], [x, 0.16, -0.3]]), M.concrete, { crease: 20 })
  f.sides((s) => {
    f.box(s * 1.44, 0.46, 0, 0.03, 0.5, 0.09, M.seal)
    for (const z of [-0.301, 0.301]) f.box(s * 0.75, 0.06, z, 0.5, 0.1, 0.012, M.black, { r: 0 })
    f.tube([[s * 0.9 - 0.08, 0.87, 0], [s * 0.9 - 0.05, 0.93, 0], [s * 0.9 + 0.05, 0.93, 0], [s * 0.9 + 0.08, 0.87, 0]], 0.012, M.rust, 5)
  })
  f.sides((s) => f.box(s * 0.8, 0.5, -0.155, 0.16, 0.08, 0.02, M.amber, { pitch: 0.13 }))
})
prop('baliseur-plastique', 'Séparateurs plastiques', 1.5, 'w', 'road street work', (f) => {
  f.sides((s) => f.at(s * 0.68, 0, 0, () => {
    f.loft(steps(-0.62, 0.62, 1).map((x) => [[x, 0, -0.24], [x, 0, 0.24], [x, 0.2, 0.22], [x, 0.32, 0.11], [x, 0.74, 0.08], [x, 0.74, -0.08], [x, 0.32, -0.11], [x, 0.2, -0.22]]), s > 0 ? M.red : M.white, { crease: 35 })
  }, { yaw: s * 0.06 }))
})
prop('sacs-sable', 'Muret de sacs de sable', 1.3, 'w', 'street military rescue', (f) => {
  for (let r = 0; r < 4; r++) for (let i = 0; i < 5 - (r % 2); i++) bag(f, -0.98 + (r % 2) * 0.24 + i * 0.49, r * 0.17, 0, 0.54, M.canvas, ((i * 7 + r * 3) % 5) * 0.06 - 0.12)
  for (let i = 0; i < 4; i++) bag(f, -0.73 + i * 0.49, 0, 0.3, 0.54, M.canvas, 0.1)
})
prop('barbeles', 'Chevaux de frise barbelés', 1.4, 'w', 'street military', (f) => {
  f.tube([[-1.2, 0.5, 0], [1.2, 0.5, 0]], 0.035, M.wood, 6)
  for (const x of [-1, 0, 1]) f.sides((s) => f.tube([[x, 0, s * 0.45], [x, 1, -s * 0.45]], 0.032, M.wood, 6))
  f.tube(steps(0, 1, f.fine ? 90 : 20).map((t) => [-1.2 + 2.4 * t, 0.55 + Math.sin(t * 60) * 0.42, Math.cos(t * 60) * 0.42]), 0.007, M.steel, 3)
})
prop('herisson', 'Hérisson antichar', 0.8, 'eu me as', 'military street', (f) => {
  for (const [a, b] of [[0.9, 0], [0.9, 2.09], [0.9, 4.19]])
    f.at(0, 0.62, 0, () => f.at(0, 0, 0, () => {
      f.box(0, 0, 0, 0.16, 1.7, 0.025, M.rust)
      f.sides((s) => f.box(s * 0.08, 0, 0, 0.02, 1.7, 0.16, M.rust))
    }, { pitch: a }), { yaw: b })
})
prop('gabion', 'Bastion de terre', 1.4, 'me af as eu', 'military', (f) => {
  for (const x of [-0.68, 0.68]) {
    f.box(x, 0.66, 0, 1.3, 1.32, 1.1, M.canvas, { r: 0.07 })
    f.ball(x, 1.3, 0, 0.56, 0.16, 0.48, M.soil, 10)
    for (let i = 0; i < 5; i++) {
      f.box(x, 0.13 + i * 0.27, -0.56, 1.3, 0.012, 0.012, M.steel, { r: 0 })
      f.box(x - 0.54 + i * 0.27, 0.66, -0.56, 0.012, 1.3, 0.012, M.steel, { r: 0 })
    }
  }
})
prop('tente-secours', 'Tente de premiers secours', 2.3, 'w', 'rescue', (f) => {
  f.loft(steps(-2, 2, 1).map((z) => [[-1.6, 0, z], [1.6, 0, z], [1.55, 1.5, z], [0, 2.5, z], [-1.55, 1.5, z]]), M.white, { crease: 15 })
  f.box(0, 0.95, -2.01, 1.1, 1.9, 0.02, M.seal)
  f.sides((s) => {
    f.box(s * 1.59, 0.95, 0, 0.02, 0.2, 0.7, M.red)
    f.box(s * 1.59, 0.95, 0, 0.022, 0.7, 0.2, M.red)
    for (const z of [-1.9, 1.9]) f.tube([[s * 1.6, 1.5, z], [s * 2.1, 0, z * 1.15]], 0.01, M.canvas, 4)
  })
})
prop('tente-mil', 'Tente militaire', 2.3, 'w', 'military', (f) => {
  f.loft(steps(-2, 2, 1).map((z) => [[-1.6, 0, z], [1.6, 0, z], [1.5, 1.4, z], [0, 2.35, z], [-1.5, 1.4, z]]), M.olive, { crease: 15 })
  f.box(0.1, 0.9, -2.01, 0.9, 1.8, 0.02, M.seal)
  f.box(-0.45, 0.9, -2.05, 0.3, 1.8, 0.05, M.olive, { roll: 0.1 })
})
prop('civiere', 'Brancard', 1.0, 'w', 'rescue', (f) => {
  f.sides((s) => {
    f.tube([[s * 0.28, 0.72, -1.05], [s * 0.28, 0.72, 1.05]], 0.02, M.steel, 7)
    for (const z of [-0.6, 0.6]) {
      f.tube([[s * 0.28, 0.72, z], [s * 0.24, 0.1, -z * 0.6]], 0.016, M.steel, 6)
      f.at(s * 0.24, 0.08, -z * 0.6, () => f.spin([[0.08, -0.02], [0.08, 0.02]], M.rubber, 10))
    }
  })
  f.box(0, 0.77, 0.1, 0.56, 0.1, 1.5, M.yellow, { r: 0.04 })
  f.box(0, 0.92, -0.78, 0.54, 0.09, 0.5, M.yellow, { r: 0.04, pitch: 0.5 })
  f.ball(0.02, 0.86, 0.3, 0.26, 0.08, 0.55, M.white, 10)
})
prop('caisses-secours', 'Caisses de secours', 0.8, 'w', 'rescue military air', (f) => {
  for (const [x, y, z, m, a] of [[-0.35, 0, 0, M.white, 0.1], [0.4, 0, 0.1, M.olive, -0.2], [-0.25, 0.42, 0.02, M.red, 0.3]])
    f.at(x, y, z, () => {
      f.box(0, 0.2, 0, 0.68, 0.38, 0.46, m, { r: 0.03 })
      f.box(0, 0.33, 0, 0.7, 0.03, 0.48, M.steel)
      f.sides((s) => f.box(s * 0.2, 0.31, -0.24, 0.06, 0.09, 0.02, M.steel))
      f.box(0, 0.2, -0.232, 0.14, 0.05, 0.004, m === M.red ? M.white : M.red, { r: 0 })
      f.box(0, 0.2, -0.233, 0.05, 0.14, 0.004, m === M.red ? M.white : M.red, { r: 0 })
    }, { yaw: a })
})
prop('groupe-electrogene', 'Groupe électrogène', 0.6, 'w', 'rescue work military', (f) => {
  f.sides((s) => f.tube([[s * 0.3, 0.05, -0.4], [s * 0.3, 0.62, -0.4], [s * 0.3, 0.62, 0.4], [s * 0.3, 0.05, 0.4], [s * 0.3, 0.05, -0.4]], 0.018, M.black, 6))
  f.box(0, 0.26, -0.08, 0.42, 0.34, 0.5, M.iron, { r: 0.05 })
  f.at(0, 0.28, 0.22, () => f.spin([[0.17, -0.12], [0.17, 0.12]], M.steel, 14), { yaw: PI / 2 })
  f.box(0, 0.55, 0, 0.5, 0.15, 0.62, M.red, { r: 0.05 })
  f.turn(0.1, 0.62, 0, [[0.045, 0], [0.045, 0.04]], M.black, 8)
})
prop('projecteur', 'Projecteur de chantier', 0.6, 'w', 'rescue work military', (f) => {
  for (let i = 0; i < 3; i++) f.tube([[0, 0.95, 0], [Math.cos(i * 2.09) * 0.5, 0, Math.sin(i * 2.09) * 0.5]], 0.016, M.yellow, 6)
  f.tube([[0, 0.9, 0], [0, 1.8, 0]], 0.02, M.steel, 6)
  f.sides((s) => {
    f.box(s * 0.2, 1.85, -0.03, 0.3, 0.24, 0.1, M.yellow, { r: 0.02, pitch: 0.2 })
    f.box(s * 0.2, 1.84, -0.085, 0.24, 0.18, 0.01, M.bulb, { pitch: 0.2 })
  })
})
prop('bidons', 'Jerricans', 0.5, 'w', 'street military rescue farm', (f) => {
  for (const [x, z, m, a] of [[-0.25, 0, M.olive, 0.1], [0.05, 0.05, M.red, -0.1], [0.32, -0.06, M.blue, 0.3]])
    f.at(x, 0, z, () => {
      f.box(0, 0.22, 0, 0.17, 0.42, 0.34, m, { r: 0.035 })
      for (const q of [-0.05, 0, 0.05]) f.box(q, 0.48, 0.02, 0.014, 0.05, 0.2, m)
      f.turn(0, 0.42, -0.12, [[0.03, 0], [0.03, 0.06]], M.black, 8)
      f.sides((s) => f.box(s * 0.086, 0.22, 0, 0.006, 0.02, 0.36, m, { pitch: 0.9 }))
    }, { yaw: a })
})
prop('palette-eau', 'Palette de bouteilles d’eau', 0.8, 'w', 'rescue market port', (f) => {
  pallet(f, 0)
  for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < 2; z++) if (y < 2 || x + z < 3) f.box(-0.38 + x * 0.38, 0.3 + y * 0.28, -0.24 + z * 0.48, 0.36, 0.27, 0.46, x % 2 ? matter(0x9db8c6, 0.2, 0.05) : matter(0xaec3cc, 0.2, 0.05), { r: 0.05 })
})
prop('panneau-stop', 'Panneau stop', 0.4, 'w', 'street road', (f) =>
  signpost(f, 2.95, () => f.at(0, 2.6, -0.045, () => {
    const q = 0.4 / Math.cos(PI / 8)
    for (const [r, z, m] of [[q, 0, M.white], [q - 0.022, -0.008, M.red]]) f.at(0, 0, z, () => f.at(0, 0, 0, () => f.spin([[0.001, -0.006], [r, -0.006], [r, 0.006], [0.001, 0.006]], m, 8, 10), { yaw: PI / 2 }), { roll: PI / 8 })
    f.text('STOP', 0, 0, -0.017, 0.27, M.white, { yaw: PI, bold: 0.17, slim: 0.62 })
    f.box(0, 0.12, 0.03, 0.09, 0.05, 0.05, M.steel)
  }, { roll: 0.03 })))
prop('panneau-sens', 'Panneau sens interdit', 0.35, 'eu af jp', 'street', (f) =>
  signpost(f, 2.75, () => f.at(0, 2.42, -0.04, () => {
    f.at(0, 0, 0, () => f.spin([[0.32, -0.01], [0.32, 0.01]], M.red, 22), { yaw: PI / 2 })
    f.box(0, 0, -0.014, 0.44, 0.1, 0.008, M.white)
  })))
prop('panneau-route', 'Panneau directionnel', 0.9, 'w', 'road', (f) => {
  f.sides((s) => f.tube([[s * 0.7, 0, 0], [s * 0.7, 2.6, 0]], 0.04, M.steel, 8))
  f.box(0, 2.1, -0.05, 2.0, 0.95, 0.03, M.green, { r: 0.02 })
  f.box(0, 2.1, -0.064, 1.94, 0.89, 0.006, M.white, { r: 0.02 })
  f.box(0, 2.1, -0.067, 1.9, 0.85, 0.006, M.green, { r: 0.02 })
  for (const [t, y] of [['CENTRE', 2.36], ['PORT', 2.1], ['GARE', 1.84]]) f.text(t, 0.28, y, -0.072, 0.15, M.white, { yaw: PI })
  f.sides((s) => f.box(-0.72, 2.1 + s * 0.06, -0.072, 0.24, 0.04, 0.004, M.white, { roll: s * 0.7, r: 0 }))
})
prop('borne-km', 'Borne kilométrique', 0.25, 'eu af as', 'road', (f) => {
  f.hull([[-0.1, 1], [0.1, 1]].map(([z]) => [z, [[0, 0], [0.19, 0], [0.19, 0.45], [0.15, 0.58], [0.08, 0.66], [0, 0.68]]]), M.white, { crease: 50 })
  f.hull([[-0.105, 1], [0.105, 1]].map(([z]) => [z, [[0, 0.5], [0.186, 0.5], [0.15, 0.59], [0.08, 0.67], [0, 0.69]]]), M.yellow, { crease: 50 })
})
prop('pompe', 'Pompe à essence', 0.6, 'w', 'road', (f) => {
  f.box(0, 0.08, 0, 1.1, 0.16, 0.7, M.concrete)
  f.box(0, 1.0, 0, 0.72, 1.7, 0.44, M.white, { r: 0.05 })
  f.box(0, 1.5, -0.225, 0.5, 0.36, 0.012, M.screen)
  f.box(0, 1.94, 0, 0.78, 0.2, 0.48, M.red, { r: 0.04 })
  f.sides((s) => {
    f.tube([[s * 0.38, 1.45, 0], [s * 0.5, 0.7, -0.1], [s * 0.46, 0.5, 0], [s * 0.4, 1.1, 0.06]], 0.018, M.black, 6)
    f.box(s * 0.4, 1.12, -0.02, 0.06, 0.26, 0.14, M.black, { r: 0.02 })
  })
})
prop('glissiere', 'Glissière de sécurité', 2, 'w', 'road', (f) => {
  for (const x of [-1.6, 0, 1.6]) f.box(x, 0.36, 0.06, 0.08, 0.72, 0.1, M.steel)
  f.loft(steps(-2, 2, 1).map((x) => [[x, 0.46, 0], [x, 0.5, -0.07], [x, 0.56, -0.07], [x, 0.61, -0.01], [x, 0.66, -0.07], [x, 0.72, -0.07], [x, 0.76, 0], [x, 0.61, 0.02]]), M.steel, { crease: 20 })
})
prop('pneus', 'Pile de pneus', 0.7, 'w', 'road street work farm', (f) => {
  for (let i = 0; i < 4; i++) tyre(f, -0.25 + (i % 2) * 0.03, i * 0.2, 0, 0.33)
  for (let i = 0; i < 2; i++) tyre(f, 0.42, i * 0.2, 0.2, 0.31)
  f.at(0.35, 0.3, -0.42, () => f.at(0, 0, 0, () => tyre(f, 0, -0.1, 0, 0.31), { pitch: 1.3 }))
})
prop('moteur', 'Pièces de mécanique', 0.85, 'w', 'street work', (f) => {
  f.box(0, 0.26, 0, 0.5, 0.36, 0.62, M.iron, { r: 0.04 })
  f.sides((s) => f.box(s * 0.16, 0.48, 0, 0.16, 0.12, 0.58, M.steel))
  f.at(0, 0.25, -0.36, () => f.spin([[0.13, -0.03], [0.13, 0.03]], M.steel, 14), { yaw: PI / 2 })
  f.box(0.55, 0.14, 0.2, 0.44, 0.24, 0.24, M.red, { r: 0.02 })
  f.at(-0.52, 0.02, 0.1, () => tyre(f, 0, 0, 0, 0.3, 0.19))
})
prop('glaciere', 'Matériel de pique-nique renversé', 1.25, 'w', 'park beach', (f) => {
  f.box(0, 0.2, 0, 0.56, 0.36, 0.38, M.blue, { r: 0.04 })
  f.box(0.05, 0.42, 0.1, 0.58, 0.07, 0.4, M.white, { r: 0.03, pitch: 0.5 })
  f.box(0.6, 0.012, 0.2, 1, 0.015, 0.9, M.cloth, { yaw: 0.4, r: 0 })
})

// Port, entrepôt, chantier
function pallet(f, y) {
  for (let i = 0; i < 7; i++) f.box(-0.54 + i * 0.18, y + 0.13, 0, 0.12, 0.022, 0.96, M.plank, { r: 0.006 })
  for (const z of [-0.42, 0, 0.42]) {
    f.box(0, y + 0.07, z, 1.18, 0.09, 0.09, M.wood, { r: 0.01 })
    f.box(0, y + 0.011, z, 1.18, 0.022, 0.1, M.plank, { r: 0.006 })
  }
}
prop('palettes', 'Pile de palettes', 0.8, 'w', 'port work market', (f) => {
  for (let i = 0; i < 6; i++) f.at(((i * 3) % 4) * 0.02, 0, ((i * 5) % 3) * 0.025, () => pallet(f, i * 0.15), { yaw: ((i * 7) % 5) * 0.03 - 0.06 })
})
prop('caisse', 'Caisse en bois', 0.7, 'w', 'port work military', (f) => crate(f, 0, 0, 0, 1.1, 0.95, 0.95))
prop('caisses', 'Caisses empilées', 1.1, 'w', 'port work military market', (f) => {
  crate(f, -0.55, 0, 0, 0.95, 0.8, 0.8, M.plank, 0.05)
  crate(f, 0.5, 0, 0.1, 0.9, 0.65, 0.75, M.plank, -0.12)
  crate(f, -0.45, 0.8, 0.02, 0.7, 0.55, 0.6, M.plank, 0.25)
})
prop('caisses-armes', 'Caisses de munitions', 0.9, 'w', 'military', (f) => {
  for (const [x, y, z, a] of [[0, 0, 0, 0], [0.02, 0.3, 0.02, 0.06], [0.1, 0.6, -0.02, -0.2]])
    f.at(x, y, z, () => {
      f.box(0, 0.15, 0, 1.15, 0.28, 0.42, M.olive, { r: 0.015 })
      f.sides((s) => {
        f.box(s * 0.42, 0.15, 0, 0.05, 0.3, 0.45, M.wood)
        f.tube([[s * 0.59, 0.19, -0.1], [s * 0.64, 0.14, 0], [s * 0.59, 0.19, 0.1]], 0.012, M.canvas, 5)
        f.box(s * 0.2, 0.22, -0.215, 0.05, 0.07, 0.015, M.steel)
      })
    }, { yaw: a })
})
prop('futs', 'Fûts d’huile', 1.1, 'w', 'port work road', (f) => {
  drum(f, -0.34, 0, 0, M.blue)
  drum(f, 0.3, 0, 0.1, M.rust)
  drum(f, 0, 0, -0.5, M.blue)
  f.at(0.55, 0.3, -0.6, () => f.at(0, 0, 0, () => drum(f, 0, -0.44, 0, M.red), { roll: PI / 2 }), { yaw: 0.6 })
})
prop('palette-futs', 'Fûts sur palette', 0.8, 'w', 'port work', (f) => {
  pallet(f, 0)
  for (const a of [-1, 1]) for (const b of [-1, 1]) drum(f, a * 0.3, 0.145, b * 0.29, a * b > 0 ? M.yellow : M.green)
  f.turn(0, 0.62, 0, [[0.62, 0], [0.62, 0.03]], M.steel, 4, 10)
})
prop('cuve', 'Cuve grillagée', 0.75, 'w', 'port farm work', (f) => {
  pallet(f, 0)
  f.box(0, 0.68, 0, 1.06, 1.0, 0.88, M.white, { r: 0.08 })
  f.turn(0, 1.18, 0, [[0.13, 0], [0.13, 0.06]], M.red, 12)
  for (let i = 0; i < 6; i++) f.sides((s) => {
    f.box(-0.5 + i * 0.2, 0.68, s * 0.46, 0.018, 1.05, 0.018, M.steel, { r: 0 })
    f.box(s * 0.56, 0.68, -0.4 + i * 0.16, 0.018, 1.05, 0.018, M.steel, { r: 0 })
  })
  for (const y of [0.2, 0.55, 0.88, 1.2]) f.sides((s) => {
    f.box(0, y, s * 0.465, 1.14, 0.02, 0.02, M.steel, { r: 0 })
    f.box(s * 0.565, y, 0, 0.02, 0.02, 0.94, M.steel, { r: 0 })
  })
})
prop('palette-sacs', 'Sacs de ciment', 0.8, 'w', 'work port farm', (f) => {
  pallet(f, 0)
  for (let y = 0; y < 5; y++) for (let i = 0; i < 6; i++) if (y < 4 || i < 4) f.box(-0.36 + (i % 3) * 0.37, 0.21 + y * 0.13, i < 3 ? -0.24 : 0.24, 0.35, 0.125, 0.46, M.paper, { r: 0.045, yaw: ((i + y) % 3) * 0.03 })
})
prop('briques', 'Palette de briques', 0.8, 'w', 'work', (f) => {
  pallet(f, 0)
  const brick = matter(0x95503a, 0.92)
  for (let y = 0; y < 6; y++) f.box(0, 0.2 + y * 0.11, 0, 1.04, 0.1, 0.84, brick, { r: 0.012 })
  for (let i = 0; i < 5; i++) f.box(-0.4 + i * 0.16, 0.85, 0.1 * (i % 3), 0.11, 0.07, 0.22, brick, { yaw: i })
})
prop('touret', 'Touret de câble', 0.8, 'w', 'port work', (f) => {
  f.at(0, 0.68, 0, () => {
    f.sides((s) => f.at(s * 0.36, 0, 0, () => f.spin([[0.68, -0.03], [0.68, 0.03]], M.plank, 24)))
    f.spin([[0.45, -0.32], [0.45, 0.32]], M.black, 20)
    if (f.fine) for (let i = -4; i <= 4; i++) f.at(i * 0.07, 0, 0, () => f.spin([[0.45, -0.03], [0.475, 0], [0.45, 0.03]], M.black, 20))
    f.sides((s) => f.at(s * 0.4, 0, 0, () => f.spin([[0.1, -0.01], [0.1, 0.01]], M.steel, 10)))
  })
})
prop('bobines', 'Bobines d’acier', 1.1, 'w', 'port', (f) => {
  for (const x of [-0.55, 0.55])
    f.at(x, 0.6, 0, () => {
      f.spin([[0.26, -0.48], [0.58, -0.5], [0.6, -0.48], [0.6, 0.48], [0.58, 0.5], [0.26, 0.48], [0.26, -0.48]], M.steel, 26)
      for (const q of [-0.2, 0.2]) f.at(q, 0, 0, () => f.spin([[0.606, -0.02], [0.606, 0.02]], M.iron, 26))
    }, { yaw: PI / 2 })
  for (const z of [-0.35, 0.35]) f.box(0, 0.05, z, 2.3, 0.1, 0.12, M.wood)
})
prop('tuyaux', 'Tuyaux empilés', 1.6, 'w', 'work port', (f) => {
  const row = (n, y, x0) => {
    for (let i = 0; i < n; i++) f.at(0, y, x0 + i * 0.46, () => f.spin([[0.17, -1.45], [0.22, -1.45], [0.22, 1.45], [0.17, 1.45], [0.17, -1.45]], M.concrete, 16))
  }
  row(3, 0.22, -0.46)
  row(2, 0.61, -0.23)
  row(1, 1.0, 0)
})
prop('planches', 'Pile de planches', 1.4, 'w', 'work farm', (f) => {
  for (const x of [-0.9, 0.9]) f.box(x, 0.05, 0, 0.1, 0.1, 0.9, M.wood)
  for (let y = 0; y < 5; y++) for (let i = 0; i < 4; i++) f.box(((y * 3 + i) % 4) * 0.05, 0.13 + y * 0.055, -0.33 + i * 0.22, 2.6, 0.045, 0.2, (y + i) % 3 ? M.plank : M.wood, { r: 0.006, yaw: ((y + i) % 3) * 0.008 })
})
prop('echafaudage', 'Échafaudage', 1.5, 'w', 'work street', (f) => {
  for (const x of [-1.2, 1.2]) {
    for (const z of [-0.4, 0.4]) f.tube([[x, 0, z], [x, 4.2, z]], 0.026, M.steel, 6)
    for (let y = 0.4; y < 4.2; y += 0.45) f.tube([[x, y, -0.4], [x, y, 0.4]], 0.018, M.steel, 5)
  }
  for (const y of [2, 4]) {
    for (const z of [-0.26, 0, 0.26]) f.box(0, y, z, 2.5, 0.04, 0.24, M.plank)
    for (const q of [0.5, 0.95]) if (y < 3) f.tube([[-1.2, y + q, -0.4], [1.2, y + q, -0.4]], 0.02, M.steel, 5)
  }
  f.tube([[-1.2, 0.2, 0.4], [1.2, 2, 0.4]], 0.02, M.steel, 5)
  f.tube([[1.2, 2.1, 0.4], [-1.2, 3.9, 0.4]], 0.02, M.steel, 5)
}, { wall: true })
prop('toilettes', 'Toilette de chantier', 0.7, 'w', 'work rescue park', (f) => {
  f.box(0, 1.1, 0, 1.06, 2.1, 1.06, M.blue, { r: 0.05 })
  f.box(0, 2.2, 0, 1.14, 0.14, 1.14, M.white, { r: 0.06 })
  f.box(0, 1.05, -0.54, 0.78, 1.86, 0.03, M.white)
  f.box(0.3, 1.1, -0.565, 0.06, 0.16, 0.03, M.black)
  f.box(0, 1.86, -0.56, 0.3, 0.06, 0.01, M.seal)
})
prop('betonniere', 'Bétonnière', 0.8, 'w', 'work', (f) => {
  f.sides((s) => {
    f.tube([[s * 0.35, 0.05, 0.4], [s * 0.3, 0.85, 0], [s * 0.35, 0.16, -0.45]], 0.026, M.iron, 6)
    f.at(s * 0.42, 0.18, -0.45, () => f.spin([[0.18, -0.04], [0.18, 0.04]], M.rubber, 14))
  })
  f.at(0, 1.02, 0, () => f.turn(0, -0.4, 0, [[0.16, 0], [0.36, 0.14], [0.4, 0.44], [0.24, 0.85], [0.26, 0.88], [0.2, 0.84]], M.orange, 18), { pitch: 0.7 })
})
prop('brouette', 'Brouette', 0.85, 'w', 'work farm', (f) => {
  f.loft([[0.36, 0.2, 0.3], [0.64, 0.33, 0.48]].map(([y, w, d]) => [[-w, y, -d], [w, y, -d], [w, y, d], [-w, y, d]]), M.green, { crease: 20 })
  f.box(0, 0.62, 0, 0.58, 0.05, 0.86, M.soil)
  f.at(0, 0.19, -0.58, () => f.spin([[0.19, -0.04], [0.19, 0.04]], M.rubber, 14))
  f.sides((s) => f.tube([[s * 0.06, 0.19, -0.58], [s * 0.2, 0.34, -0.1], [s * 0.28, 0.6, 0.68]], 0.018, M.iron, 6))
  f.sides((s) => f.tube([[s * 0.22, 0.36, 0.25], [s * 0.24, 0, 0.34]], 0.016, M.iron, 6))
})
prop('conteneur', 'Conteneur de vingt pieds', 3.2, 'w', 'port', (f) => container(f, 0, 0, 0, 2.44, 2.59, 6.06, M.rust))
prop('bitte', 'Bitte d’amarrage', 0.4, 'w', 'port', (f) => {
  f.turn(0, 0, 0, [[0.34, 0], [0.34, 0.06], [0.19, 0.1], [0.17, 0.36], [0.28, 0.44], [0.28, 0.52], [0.16, 0.6], [0.02, 0.61]], M.iron, 18)
  for (let i = 0; i < 3; i++) f.turn(0, 0.14 + i * 0.065, 0, [[0.2, 0], [0.235, 0.03], [0.2, 0.06]], M.canvas, 16)
})
prop('filets', 'Filets et casiers', 1.0, 'w', 'port beach', (f) => {
  f.ball(-0.3, 0.2, 0, 0.6, 0.22, 0.5, matter(0x3f6d6a, 0.95), 11)
  f.ball(-0.15, 0.3, 0.15, 0.4, 0.22, 0.36, matter(0x4c7a70, 0.95), 10)
  for (const [x, z] of [[-0.6, -0.3], [0.05, -0.35], [-0.1, 0.45]]) f.ball(x, 0.2, z, 0.09, 0.09, 0.09, M.orange, 8)
  for (const [y, a] of [[0, 0.1], [0.34, -0.2]])
    f.at(0.65, y, 0.05, () => {
      f.box(0, 0.16, 0, 0.56, 0.3, 0.44, M.seal, { r: 0 })
      for (let i = 0; i < 5; i++) f.sides((s) => f.box(-0.24 + i * 0.12, 0.17, s * 0.225, 0.02, 0.33, 0.02, M.plank, { r: 0 }))
      for (const q of [0.02, 0.32]) f.box(0, q, 0, 0.6, 0.03, 0.48, M.plank)
    }, { yaw: a })
})
prop('bouee', 'Bouée de sauvetage sur potence', 0.35, 'w', 'port beach', (f) => {
  f.box(0, 0.75, 0.06, 0.09, 1.5, 0.09, M.wood)
  f.box(0, 1.25, 0.02, 0.84, 0.84, 0.03, M.white)
  f.tube(steps(0, 2 * PI, 20).map((a) => [Math.cos(a) * 0.29, 1.25 + Math.sin(a) * 0.29, -0.05]), 0.06, M.orange, 8)
  for (let i = 0; i < 4; i++) f.at(0, 1.25, -0.05, () => f.box(0.29, 0, 0, 0.13, 0.09, 0.13, M.white), { roll: (i * PI) / 2 + 0.78 })
})
prop('ancre', 'Ancre décorative', 0.8, 'w', 'port', (f) => {
  f.box(0, 0.1, 0, 1.3, 0.2, 0.7, M.stone, { r: 0.04 })
  f.at(0, 0.28, 0, () => {
    f.tube([[0, 0.1, 0], [0, 1.7, 0.2]], 0.07, M.iron, 10)
    f.tube(steps(-1.15, 1.15, 10).map((a) => [Math.sin(a) * 0.75, 0.82 - Math.cos(a) * 0.75, 0.02]), 0.075, M.iron, 8)
    f.tube([[-0.5, 1.45, 0.17], [0.5, 1.45, 0.17]], 0.05, M.iron, 8)
    f.tube(steps(0, 2 * PI, 12).map((a) => [Math.cos(a) * 0.13, 1.85 + Math.sin(a) * 0.13, 0.2]), 0.026, M.iron, 6)
  })
})
prop('barque', 'Barque retournée', 2, 'w', 'beach port', (f) => {
  f.hull(steps(-1.7, 1.7, f.fine ? 14 : 6).map((z) => {
    const k = Math.sqrt(Math.max(0.02, 1 - (z / 1.75) ** 2))
    return [z, [[0, 0.02], [0.62 * k, 0.02], [0.58 * k, 0.24 * k + 0.05], [0.34 * k, 0.48 * k], [0, 0.56 * k]]]
  }), M.blue, { crease: 60 })
  f.box(0, 0.5, 0, 0.05, 0.1, 2.7, M.white)
  f.tube([[0.8, 0.03, -1.2], [0.75, 0.05, 1.2]], 0.022, M.plank, 6)
})
prop('transats', 'Transats et parasol', 1.5, 'w', 'beach', (f) => {
  parasol(f, 0, 0.1, 1.2, M.yellow, 2.2)
  f.sides((s) => f.at(s * 0.75, 0, 0, () => {
    legs(f, 0.5, 1.4, 0.28, M.plank, 0.04)
    f.box(0, 0.3, 0.25, 0.58, 0.05, 1.2, M.cloth)
    f.box(0, 0.5, -0.6, 0.58, 0.05, 0.72, M.cloth, { pitch: 0.7 })
  }))
})

// Campagne
prop('foin', 'Balles rondes de foin', 1.75, 'eu na oc sa', 'farm', (f) => {
  const hay = matter(0xb59a55, 0.98)
  f.at(-0.5, 0.62, 0, () => f.spin([[0.58, -0.6], [0.62, -0.55], [0.62, 0.55], [0.58, 0.6], [0.4, 0.58], [0.38, 0.61], [0.2, 0.58], [0.01, 0.6]], hay, 22))
  f.at(0.6, 0.62, 0.9, () => f.spin([[0.58, -0.6], [0.62, -0.55], [0.62, 0.55], [0.58, 0.6]], hay, 22), { yaw: 0.9 })
})
prop('bottes', 'Bottes de paille', 1.1, 'w', 'farm', (f) => {
  const hay = matter(0xc0a45c, 0.98)
  for (const [x, y, z, a] of [[-0.5, 0, 0, 0], [0.5, 0, 0.05, 0.1], [0, 0.42, 0, -0.1], [0.3, 0, -0.65, 0.5]]) f.at(x, y, z, () => {
    f.box(0, 0.21, 0, 0.96, 0.41, 0.48, hay, { r: 0.045 })
    for (const q of [-0.22, 0.22]) f.box(q, 0.21, 0, 0.012, 0.42, 0.49, M.canvas, { r: 0 })
  }, { yaw: a })
})
prop('abreuvoir', 'Abreuvoir', 1.0, 'w', 'farm', (f) => {
  f.loft([[0.12, 0.8, 0.26], [0.56, 0.95, 0.36]].map(([y, w, d]) => [[-w, y, -d], [w, y, -d], [w, y, d], [-w, y, d]]), M.steel, { crease: 20 })
  f.box(0, 0.53, 0, 1.78, 0.05, 0.62, matter(0x1d3034, 0.05, 0.1))
  f.sides((s) => f.box(s * 0.7, 0.08, 0, 0.08, 0.16, 0.6, M.wood))
})
prop('cloture', 'Clôture de bois', 1.6, 'w', 'farm road', (f) => {
  for (const x of [-1.5, 0, 1.5]) f.turn(x, 0, 0, [[0.06, 0], [0.055, 1.1], [0.02, 1.15]], M.wood, 8)
  f.tube([[-1.6, 0.9, -0.06], [1.6, 0.94, -0.06]], 0.04, M.wood, 6)
  f.tube([[-1.6, 0.52, -0.06], [1.55, 0.44, -0.06]], 0.04, M.wood, 6)
})
prop('epouvantail', 'Épouvantail', 0.75, 'w', 'farm', (f) => {
  f.tube([[0, 0, 0], [0, 1.7, 0]], 0.03, M.wood, 6)
  f.tube([[-0.75, 1.3, 0], [0.75, 1.36, 0]], 0.025, M.wood, 6)
  f.turn(0, 0.62, 0, [[0.28, 0], [0.22, 0.4], [0.2, 0.72], [0.08, 0.8]], M.canvas, 10)
  f.sides((s) => f.tube([[s * 0.16, 1.32, 0], [s * 0.68, 1.33, 0]], [0.1, 0.08], M.cloth, 8))
  f.ball(0, 1.58, 0, 0.14, 0.17, 0.14, M.paper, 10)
  f.turn(0, 1.68, 0, [[0.28, 0], [0.27, 0.02], [0.14, 0.04], [0.12, 0.2], [0.02, 0.22]], M.leather, 14)
})
prop('boite-rurale', 'Boîtes aux lettres rurales', 0.7, 'na oc', 'road farm', (f) => {
  f.box(0, 0.5, 0, 0.1, 1, 0.1, M.wood)
  f.box(0, 1.0, 0, 1.1, 0.06, 0.2, M.wood)
  ;[M.steel, M.red, M.white].forEach((m, i) => f.at((i - 1) * 0.34, 1.03, 0, () => f.hull([[-0.24, 1], [0.24, 1]].map(([z]) => [z, [[0, 0], [0.1, 0], [0.1, 0.12], [0.07, 0.19], [0, 0.22]]]), m, { crease: 50 })))
})
prop('eolienne', 'Pompe éolienne', 1.4, 'na oc af sa', 'farm', (f) => {
  for (const a of [-1, 1]) for (const b of [-1, 1]) f.tube([[a * 0.9, 0, b * 0.9], [a * 0.12, 6.5, b * 0.12]], 0.035, M.steel, 5)
  for (let i = 1; i < 6; i++) {
    const w = 0.9 - 0.78 * (i / 6.0), y = i * 1.08
    for (const s of [-1, 1]) {
      f.box(0, y, s * w, w * 2, 0.04, 0.04, M.steel, { r: 0 })
      f.box(s * w, y, 0, 0.04, 0.04, w * 2, M.steel, { r: 0 })
    }
  }
  f.at(0, 6.7, -0.3, () => {
    for (let i = 0; i < 14; i++) f.at(0, 0, 0, () => f.box(0, 0.75, 0, 0.24, 0.85, 0.02, M.steel, { yaw: 0.4, r: 0 }), { roll: (i * PI) / 7 })
  })
  f.box(0, 6.7, 0.9, 0.03, 0.6, 1, M.steel)
})

// Abords de la nature
prop('rocher', 'Rochers', 1.0, 'w', 'park road farm beach', (f) => {
  for (const [x, z, r, a] of [[-0.3, 0, 0.55, 0.3], [0.5, 0.3, 0.34, 1.2], [0.25, -0.5, 0.25, 2]])
    f.at(x, r * 0.35, z, () => f.loft(steps(0.08, PI - 0.08, f.fine ? 6 : 4).map((t, i) => Array.from({ length: 9 }, (_, k) => {
      const b = (k / 9) * 2 * PI,
        q = r * (0.82 + 0.3 * Math.abs(Math.sin(k * 2.3 + i * 1.7 + a * 5)))
      return [q * Math.sin(t) * Math.cos(b) * 1.15, q * 0.75 * Math.cos(t), q * Math.sin(t) * Math.sin(b)]
    })), M.stone, { crease: 28 }), { yaw: a })
})
prop('souche', 'Souche et bûches', 0.8, 'w', 'park farm road', (f) => {
  f.turn(-0.3, 0, 0, [[0.36, 0], [0.26, 0.12], [0.24, 0.4], [0.22, 0.42], [0.02, 0.42]], M.wood, 11)
  for (const [y, z] of [[0.12, -0.15], [0.12, 0.12], [0.33, 0]]) f.at(0.45, y, z, () => f.spin([[0.12, -0.38], [0.13, -0.36], [0.13, 0.36], [0.12, 0.38]], M.wood, 10), { yaw: 0.2 })
})
prop('buisson', 'Buissons', 1.0, 'w', 'park road farm', (f) => {
  sphereBush(f, -0.35, 0.34, 0, 0.46)
  sphereBush(f, 0.45, 0.26, 0.2, 0.36, matter(0x5d6f38, 0.95))
  sphereBush(f, 0.1, 0.22, -0.45, 0.3)
})
prop('gravats', 'Gravats', 1.1, 'w', 'street work', (f) => {
  const brick = matter(0x8a4f3c, 0.95)
  for (let i = 0; i < (f.fine ? 26 : 9); i++) {
    const a = i * 2.4,
      r = Math.sqrt(i / 26) * 1.0,
      s = 0.14 + ((i * 7) % 5) * 0.06
    f.box(Math.cos(a) * r, 0.05 + (1 - r) * 0.26, Math.sin(a) * r, s * 1.5, s * 0.8, s, [M.concrete, brick, M.stone][i % 3], { yaw: a, pitch: i * 0.7, roll: i * 0.4, r: 0.01 })
  }
  for (let i = 0; i < 3; i++) f.tube([[-0.2 + i * 0.2, 0.2, 0], [-0.4 + i * 0.5, 0.75, 0.3 - i * 0.3]], 0.008, M.rust, 4)
})
prop('meubles', 'Meubles sur le trottoir', 1.3, 'w', 'street', (f) => {
  f.box(-0.3, 0.32, 0.1, 1.5, 0.28, 0.7, M.cloth, { r: 0.08 })
  f.box(-0.3, 0.6, 0.42, 1.5, 0.56, 0.2, M.cloth, { r: 0.08, pitch: 0.1 })
  f.sides((s) => f.box(-0.3 + s * 0.74, 0.42, 0.14, 0.18, 0.48, 0.76, M.cloth, { r: 0.07 }))
  f.at(0.85, 0, -0.3, () => {
    f.box(0, 0.4, 0, 0.6, 0.78, 0.44, M.wood, { r: 0.02 })
    for (let i = 0; i < 3; i++) f.box(0, 0.16 + i * 0.25, -0.225, 0.54, 0.22, 0.02, M.plank)
  }, { yaw: 0.35 })
  f.at(-0.4, 0.1, -0.55, () => f.box(0, 0, 0, 1.0, 0.14, 0.62, M.white, { r: 0.05 }), { yaw: 0.2 })
}, { wall: true })
prop('matelas', 'Matelas contre un mur', 0.8, 'w', 'street', (f) => {
  f.box(0, 0.7, 0.1, 1.5, 1.4, 0.2, M.cream, { r: 0.07, pitch: -0.14 })
  f.box(0.3, 0.1, -0.4, 0.9, 0.18, 0.5, M.white, { r: 0.07, yaw: 0.4 })
}, { wall: true })
prop('electromenager', 'Électroménager jeté', 1.15, 'w', 'street', (f) => {
  f.box(-0.4, 0.44, 0, 0.6, 0.86, 0.6, M.white, { r: 0.03 })
  f.at(-0.4, 0.42, -0.305, () => {
    f.spin([[0.22, -0.01], [0.22, 0.02], [0.17, 0.03]], M.steel, 20)
    f.spin([[0.16, 0], [0.12, 0.035], [0.01, 0.045]], M.glass, 18)
  }, { yaw: PI / 2 })
  f.at(0.45, 0.33, 0.05, () => f.box(0, 0, 0, 1.3, 0.62, 0.6, M.cream, { r: 0.04 }), { yaw: 0.2 })
}, { wall: true })
prop('bougies', 'Mémorial de fleurs et bougies', 0.7, 'w', 'street', (f) => {
  f.box(0, 0.35, 0.16, 0.5, 0.66, 0.03, M.wood, { pitch: -0.18 })
  f.box(0, 0.36, 0.14, 0.4, 0.5, 0.02, M.paper, { pitch: -0.18 })
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      x = Math.cos(a) * (0.2 + i * 0.04),
      z = -0.15 + Math.sin(a) * 0.18
    f.turn(x, 0, z, [[0.035, 0], [0.035, 0.07 + (i % 3) * 0.03], [0.01, 0.08 + (i % 3) * 0.03]], i % 3 ? M.red : M.white, 8)
    if (i % 2) f.ball(x, 0.13 + (i % 3) * 0.03, z, 0.01, 0.022, 0.01, M.bulb, 5)
  }
  for (const x of [-0.4, 0.38]) for (let i = 0; i < 5; i++) f.ball(x + Math.cos(i) * 0.08, 0.1 + i * 0.015, Math.sin(i) * 0.08, 0.05, 0.045, 0.05, [M.white, M.cloth, M.yellow][i % 3], 7)
}, { wall: true })

export const props = list
export const propById = new Map(list.map((p) => [p.id, p]))
const fits = (v, region) => v.where.includes('w') || v.where.includes(region)
const cache = new Map()
export function furnitureFor(region, use, limit = Infinity) {
  const key = region + '/' + use + '/' + limit
  if (!cache.has(key)) {
    const uses = use.split(' ')
    const pool = []
    for (const p of list) {
      if (p.size > limit || !fits(p, region) || !uses.some((u) => p.use.includes(u))) continue
      for (let i = p.where.includes(region) ? 2 : 1; i--; ) pool.push(p)
    }
    cache.set(key, pool)
  }
  return cache.get(key)
}
export function forgeProp(p, fine = true) {
  const f = new Forge(fine)
  p.draw(f)
  return f
}
// Formes réglées sur l'empreinte exacte d'un obstacle de carte.
const coat = matter(0xffffff, 0.62, 0.12, 1)
// Un gros volume de fret n'est pas un cube de bois : rangée de palettes au
// format 1,2 × 0,8, chargées de caisses clouées, de cartons filmés ou d'une
// caisse d'export à skis. L'empreinte reste exactement celle demandée.
function freight(f, x, y, z, w, h, d, seed) {
  if (w < 1.05 || h < 0.75 || d < 0.7) return crate(f, x, y, z, w, h, d)
  const nx = Math.max(1, Math.round(w / 1.25)),
    nz = Math.max(1, Math.round(d / 1.05)),
    cw = w / nx,
    cd = d / nz
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const cx = x + ((i + 0.5) / nx - 0.5) * w,
        cz = z + ((j + 0.5) / nz - 0.5) * d,
        kind = (seed + i * 2 + j) % 3
      const a = cw - 0.02,
        b = cd - 0.02
      // Palette aux cotes de la case.
      f.sides((s) => f.box(cx, y + 0.061, cz + s * (b / 2 - 0.05), a, 0.078, 0.1, M.wood))
      f.box(cx, y + 0.061, cz, a, 0.078, 0.1, M.wood)
      const m = f.fine ? 5 : 1
      for (let k = 0; k < m; k++) f.box(cx + ((k + 0.5) / m - 0.5) * a, y + 0.122, cz, (a / m) * (f.fine ? 0.76 : 1), 0.022, b, M.plank, { r: 0 })
      const base = y + 0.134,
        room = h - 0.134
      if (kind === 0) {
        // Caisses clouées, deux ou trois niveaux.
        const n = Math.max(1, Math.round(room / 0.8))
        for (let k = 0; k < n; k++) crate(f, cx + (k % 2) * 0.02, base + (k * room) / n, cz, a - 0.04 - (k % 2) * 0.05, room / n, b - 0.04, k % 2 ? M.wood : M.plank)
      } else if (kind === 1) {
        // Cartons croisés sous film, cerclage et coin de carton.
        const n = Math.max(2, Math.round(room / 0.4)),
          t = room / n
        for (let k = 0; k < n; k++)
          for (const [p, q] of f.fine ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : [[0, 0]]) {
            const u = f.fine ? a / 2 - 0.02 : a - 0.03,
              v = f.fine ? b / 2 - 0.02 : b - 0.03
            f.box(cx + (p * (a - 0.03)) / 4, base + (k + 0.5) * t, cz + (q * (b - 0.03)) / 4, u, t - 0.008, v, (k + p + q) % 4 ? CARTON : KRAFT, { r: 0.008 })
            if (f.fine && q) f.box(cx + (p * (a - 0.03)) / 4, base + (k + 0.5) * t, cz + q * (b / 2 - 0.012), 0.055, t - 0.02, 0.004, M.cream, { r: 0 })
          }
        f.sides((s) => {
          f.box(cx + s * a * 0.28, base + room / 2, cz, 0.018, room + 0.004, b + 0.006, M.black, { r: 0 })
          for (const q of [-1, 1]) f.box(cx + s * (a / 2 - 0.02), base + room / 2, cz + q * (b / 2 - 0.02), 0.045, room, 0.045, KRAFT, { r: 0 })
        })
      } else {
        // Bâche tendue sur la charge, sangles à cliquet.
        const r = Math.min(0.12, room * 0.15)
        f.at(cx, 0, 0, () => f.hull([[cz - b / 2, 0.97], [cz - b / 2 + 0.05, 1], [cz + b / 2 - 0.05, 1], [cz + b / 2, 0.97]].map(([q, k]) => [q, [[0, base], [(a / 2) * k, base], [(a / 2 - 0.03) * k, base + room * 0.5], [(a / 2 - 0.02) * k, base + room - r], [(a / 2 - r) * k, base + room - 0.01], [0, base + room]]]), seed % 2 ? M.olive : M.canvas, { crease: 40 }))
        for (const t of [-0.28, 0.28]) {
          f.sides((s) => f.box(cx + s * (a / 2 - 0.006), base + room * 0.48, cz + t * b, 0.014, room * 0.94, 0.05, M.orange, { r: 0 }))
          f.box(cx, base + room + 0.001, cz + t * b, a - r, 0.012, 0.05, M.orange, { r: 0 })
        }
      }
    }
}
const CARTON = matter(0xa07a4e, 0.88)
const KRAFT = matter(0x8a6840, 0.9)
const shapes = {
  cargo: (f, [w, h, d]) => container(f, 0, 0, 0, w, h, d, coat),
  crate: (f, [w, h, d]) => freight(f, 0, 0, 0, w, h, d, Math.round(w * 7 + d * 3 + h)),
  boxes(f, [w, h, d]) {
    const n = Math.max(1, Math.round(w / 1.25))
    for (let i = 0; i < n; i++) freight(f, ((i + 0.5) / n - 0.5) * w, 0, 0, w / n - 0.04, i % 2 ? h * 0.86 : h, d, i + 1)
  },
  // Séparateur en béton du port, avec bande et anneaux de levage.
  divider(f, [w, h, d]) {
    const q = d / 2
    f.loft(
      [-w / 2, w / 2].map((x) => [
        [x, 0, -q],
        [x, 0, q],
        [x, h * 0.2, q],
        [x, h * 0.44, q * 0.55],
        [x, h * 0.96, q * 0.42],
        [x, h, q * 0.3],
        [x, h, -q * 0.3],
        [x, h * 0.96, -q * 0.42],
        [x, h * 0.44, -q * 0.55],
        [x, h * 0.2, -q],
      ]),
      M.concrete,
      { crease: 24 },
    )
    f.sides((s) => {
      f.box(s * w * 0.42, h + 0.01, 0, 0.2, 0.05, 0.05, M.rust)
      const n = f.fine ? 9 : 3
      for (let i = 0; i < n; i++)
        f.box(((i + 0.5) / n - 0.5) * w * 0.94, h * 0.75, s * q * 0.492, (w / n) * 0.5, h * 0.2, 0.012, i % 2 ? M.black : M.yellow, { pitch: -s * 0.1, r: 0 })
      f.box(s * w * 0.3, 0.06, q * 0.99, 0.3, 0.1, 0.02, M.black)
    })
  },
  rampart(f, [w, h, d]) {
    const rows = Math.max(3, Math.round(h / 0.17)),
      deep = Math.max(1, Math.round(d / 0.42))
    f.box(0, h * 0.42, 0, w - 0.3, h * 0.84, d - 0.26, M.soil, { r: 0.05 })
    for (let r = 0; r < rows; r++) {
      const n = Math.max(2, Math.round(w / 0.5)) - (r % 2)
      const t = f.fine ? 1 : 2
      if (r % t) continue
      for (let i = 0; i < n; i++)
        for (const k of deep > 1 ? [-1, 1] : [0]) {
          const x = ((i + 0.5) / n - 0.5) * (w - (r % 2) * 0.4),
            z = k * (d / 2 - 0.19 - (r / rows) * 0.08)
          const yaw = (((i * 7 + r * 3) % 5) - 2) * 0.05
          if (f.fine)
            f.at(x, (r * h) / rows, z, () => f.ball(0, (h / rows) * 0.55, 0, (w / n) * 0.53, (h / rows) * 0.62, 0.19, M.canvas, 7), { yaw })
          else f.box(x, ((r + 1) * h) / rows, z, (w / n) * 0.96, ((h / rows) * 1.9), 0.34, M.canvas, { r: 0, yaw })
        }
    }
    f.box(0, h - 0.05, 0, w * 0.9, 0.05, d * 0.5, M.plank, { yaw: 0.02 })
  },
  blocks(f, [w, h, d]) {
    const n = Math.max(1, Math.round(w / 1.7))
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * w,
        a = (i % 3) * 0.02 - 0.02
      f.box(x, h * 0.27, 0, w / n - 0.05, h * 0.53, d, M.concrete, { r: 0.04 })
      f.box(x + (i % 2 ? 0.08 : -0.05), h * 0.77, 0, w / n - 0.2, h * 0.45, d * 0.86, M.stone, { r: 0.04, yaw: a })
      f.sides((s) => f.box(x, h * 0.78, s * d * 0.436, (w / n) * 0.5, h * 0.16, 0.012, i % 2 ? M.red : M.white, { r: 0 }))
    }
  },
}
export function forgeShape(name, size, fine = true) {
  const f = new Forge(fine)
  shapes[name](f, size)
  return f
}
export { crate, drum }
