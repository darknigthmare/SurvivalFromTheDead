import * as T from 'three'
import { matter, steps } from './forge.mjs'
import { contactMaterial, forged } from './models-blades.mjs'

// Mêmes conventions que les lames : paume au centre, axe Y. Aucune inscription
// ni forme de série : chaque engin est bricolé au Poste Nord.
const olive = matter(0x59604a, 0.6, 0.14),
  iron = matter(0x4b5152, 0.46, 0.4),
  steel = matter(0x9aa1a3, 0.34, 0.45),
  sand = matter(0xb3a077, 0.66, 0.05),
  grey = matter(0x848b8b, 0.55, 0.2),
  slate = matter(0x8f9a9e, 0.46, 0.34),
  violet = matter(0x66506f, 0.6, 0.05),
  black = matter(0x151717, 0.8, 0.05),
  glass = matter(0x3f5338, 0.1, 0.06),
  fuel = matter(0x845426, 0.14, 0.05),
  rag = matter(0xb7a98a, 0.98),
  orange = matter(0xb5622f, 0.5, 0.05),
  scarlet = matter(0xa82a22, 0.72),
  glow = matter(0xffa04a, 0.5, 0, 0, 1),
  lens = matter(0xffa348, 0.3, 0, 0, 0.5)

const disc = (f, rows, mat, seg = 24, crease = 42) => f.turn(0, 0, 0, rows.map(([r, y]) => [r, y]), mat, seg, crease)
// Cuillère de sécurité, allumeur et anneau. Commun à trois engins.
function striker(f, top, radius, drop) {
  disc(f, [[0.001, top - 0.004], [0.0135, top - 0.004], [0.0135, top + 0.004], [0.0108, top + 0.007], [0.0108, top + 0.02], [0.0088, top + 0.024], [0.001, top + 0.0245]], iron, 20)
  const strip = (pts, w) =>
    f.loft(
      pts.map(([y, z, t = 0.0014]) => [
        [w, y - t, z], [w, y + t, z], [-w, y + t, z], [-w, y - t, z],
      ]), steel, { crease: 50 })
  // Plat au sommet puis retombée le long du corps.
  strip([[top + 0.0262, 0.0105], [top + 0.0268, 0], [top + 0.0262, -0.0105], [top + 0.0215, -0.0195, 0.002]], 0.0058)
  f.loft(
    [[top + 0.0225, -0.0186], [top + 0.006, -radius * 0.72 - 0.006], [top - 0.02, -radius - 0.0032], [top - drop, -radius - 0.0042], [top - drop - 0.006, -radius - 0.0075]].map(([y, z]) => [
      [0.0058, y, z - 0.0011], [0.0058, y, z + 0.0011], [-0.0058, y, z + 0.0011], [-0.0058, y, z - 0.0011],
    ]), steel, { crease: 50 })
  const hoop = steps(0, 1, 24).map((t) => {
    const a = t * Math.PI * 2
    return [0.0215 + Math.cos(a) * 0.0108, top + 0.0135 + Math.sin(a) * 0.0108, 0.002]
  })
  f.tube(hoop, 0.0011, steel, 7)
  f.tube([[-0.013, top + 0.0145, 0.002], [0.0125, top + 0.0145, 0.002]], 0.0012, steel, 7)
}

const draw = {
  frag(f) {
    // Ovoïde capitonné : des coussins adoucis par quatre gorges et dix
    // cannelures, loin du quadrillage classique.
    const around = 50
    f.loft(
      steps(0, 1, 36).map((t) => {
        const belly = 0.0315 * Math.sin(Math.PI * (0.09 + 0.82 * t)) ** 0.58
        const band = t > 0.1 && t < 0.9 ? 1 : 0
        const gorge = band * Math.exp(-((Math.abs(((t - 0.1) * 5) % 1) - 0.5) ** 2) / 0.011)
        return steps(0, around - 1, around - 1).map((_, i) => {
          const a = (i / around) * Math.PI * 2
          const flute = band * Math.max(0, Math.cos(a * 10)) ** 7
          const r = belly - 0.0013 * Math.max(gorge, flute)
          return [Math.cos(a) * r, -0.041 + 0.078 * t, Math.sin(a) * r]
        })
      }),
      olive,
      { crease: 62 },
    )
    disc(f, [[0.0158, 0.033], [0.0166, 0.0345], [0.0166, 0.041], [0.0148, 0.043]], iron, 24)
    striker(f, 0.046, 0.031, 0.052)
  },
  incendiaire(f) {
    disc(f, [
      [0.001, -0.084], [0.022, -0.084], [0.0292, -0.081], [0.0312, -0.076], [0.0312, 0.016], [0.0296, 0.029], [0.0225, 0.046],
      [0.0148, 0.06], [0.0128, 0.072], [0.0128, 0.098], [0.0146, 0.1], [0.0146, 0.108], [0.0128, 0.1095], [0.001, 0.1095],
    ], glass, 28, 46)
    disc(f, [[0.0314, -0.071], [0.0318, -0.07], [0.0318, -0.022], [0.0314, -0.021]], fuel, 28)
    // Deux ligatures serrées et la mèche trempée.
    for (const y of [0.078, 0.084, 0.09]) disc(f, [[0.0128, y - 0.0028], [0.0146, y - 0.0016], [0.0146, y + 0.0016], [0.0128, y + 0.0028]], black, 20)
    f.tube([[0, 0.1, 0], [0.002, 0.12, 0.001], [0.009, 0.134, 0.005], [0.0195, 0.134, 0.01], [0.0265, 0.121, 0.013], [0.0285, 0.105, 0.0135]], [0.0098, 0.0108, 0.0102, 0.0094, 0.0085, 0.0052], rag, 11)
    f.tube([[0.003, 0.121, -0.002], [-0.005, 0.136, -0.006], [-0.0135, 0.1375, -0.0095], [-0.0175, 0.128, -0.011]], [0.0076, 0.0072, 0.0062, 0.0032], rag, 10)
    f.ball(0.0282, 0.1035, 0.0136, 0.0052, 0.0062, 0.005, glow, 12)
  },
  fumigene(f) {
    disc(f, [
      [0.001, -0.066], [0.026, -0.066], [0.0295, -0.064], [0.0302, -0.06], [0.0288, -0.0575], [0.0288, 0.042], [0.0302, 0.0445],
      [0.0302, 0.049], [0.0285, 0.0515], [0.021, 0.0525], [0.019, 0.0555], [0.001, 0.0555],
    ], grey, 30, 38)
    disc(f, [[0.0288, -0.028], [0.0294, -0.0272], [0.0294, 0.0062], [0.0288, 0.007]], violet, 30)
    for (const y of [-0.045, 0.024]) disc(f, [[0.0288, y - 0.002], [0.0298, y], [0.0288, y + 0.002]], iron, 30)
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + 0.5
      f.ball(Math.sin(a) * 0.0235, 0.0518, Math.cos(a) * 0.0235, 0.0027, 0.0018, 0.0027, black, 9)
    }
    striker(f, 0.06, 0.0285, 0.064)
  },
  aveuglante(f) {
    disc(f, [[0.001, -0.06], [0.0195, -0.06], [0.0195, 0.046], [0.001, 0.046]], sand, 20)
    // Deux culasses hexagonales adoucies et la chemise percée.
    for (const [y, h] of [[-0.058, 0.014], [0.044, 0.014]])
      f.loft(
        [[-h / 2, 0.0235], [-h / 2 + 0.0025, 0.0268], [h / 2 - 0.0025, 0.0268], [h / 2, 0.0235]].map(([dy, r]) =>
          steps(0, 11, 11).map((_, i) => {
            const a = Math.floor(i / 2) * (Math.PI / 3) + (i % 2 ? 0.17 : -0.17)
            return [Math.cos(a) * r, y + dy, Math.sin(a) * r]
          })), iron, { crease: 32 })
    disc(f, [[0.0225, -0.052], [0.0236, -0.051], [0.0236, 0.037], [0.0225, 0.038]], slate, 28)
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 6; i++) {
        const a = (i + (row % 2) / 2) * (Math.PI / 3)
        f.at(0, -0.036 + row * 0.0195, 0, () => f.ball(0, 0, 0.0228, 0.0046, 0.0066, 0.0017, black, 12), { yaw: a })
      }
    striker(f, 0.055, 0.0245, 0.058)
  },
  balise(f) {
    disc(f, [
      [0.001, -0.046], [0.027, -0.046], [0.031, -0.043], [0.032, -0.038], [0.032, 0.03], [0.03, 0.035], [0.0255, 0.0365], [0.001, 0.0365],
    ], orange, 30, 40)
    for (const y of [-0.034, 0.024]) disc(f, [[0.032, y - 0.006], [0.0348, y - 0.0045], [0.0348, y + 0.0045], [0.032, y + 0.006]], black, 30)
    // Grille de haut-parleur : anneaux concentriques en relief.
    for (const r of [0.0225, 0.0165, 0.0105]) disc(f, [[r - 0.0022, 0.036], [r - 0.0014, 0.0392], [r + 0.0014, 0.0392], [r + 0.0022, 0.036]], black, 26)
    disc(f, [[0.0052, 0.036], [0.0052, 0.0445], [0.0035, 0.0475], [0.001, 0.0482]], lens, 16)
    f.tube([[0.0245, 0.03, 0.009], [0.0262, 0.056, 0.0098], [0.0266, 0.099, 0.0102]], [0.0024, 0.0015, 0.0009], iron, 8)
    f.ball(0.0266, 0.1005, 0.0102, 0.0021, 0.0021, 0.0021, iron, 9)
    f.box(0, -0.004, -0.0325, 0.019, 0.03, 0.0052, iron, { r: 0.0015 })
    f.box(0, 0.002, -0.0356, 0.009, 0.006, 0.0022, lens, { r: 0.0007 })
  },
}
const signal = {
  // Fusée à main : tube de carton, étiquette muette, capuchon frotteur.
  fusee(f) {
    disc(f, [[0.001, -0.11], [0.0125, -0.11], [0.0132, -0.108], [0.0132, 0.082], [0.001, 0.082]], scarlet, 22)
    disc(f, [[0.0134, -0.03], [0.0137, -0.029], [0.0137, 0.024], [0.0134, 0.025]], rag, 22)
    disc(f, [[0.0138, 0.062], [0.0149, 0.064], [0.0149, 0.103], [0.0128, 0.107], [0.001, 0.107]], orange, 22)
    for (let i = 0; i < 4; i++) disc(f, [[0.0149, 0.071 + i * 0.008], [0.0153, 0.072 + i * 0.008], [0.0149, 0.073 + i * 0.008]], black, 22)
    f.tube([[0.0045, -0.11, 0], [0.006, -0.122, 0.002], [0.002, -0.134, 0.006]], 0.0011, rag, 6)
  },
}
export const throwableModels = Object.freeze(Object.keys(draw))
export const signalModels = Object.freeze(Object.keys(signal))
export const throwableGeometry = (id) => forged('engin-' + id, draw[id] ?? signal[id])
export function createThrowable(id, economy = false) {
  const mesh = new T.Mesh(throwableGeometry(id), contactMaterial(economy))
  mesh.name = 'Engin · ' + id
  return mesh
}
