import * as T from 'three'
import { Forge, matter, steps } from './forge.mjs'
import { scrap } from './models-scrap.mjs'

// Repère commun : la paume est à l'origine, le manche suit Y, la tête est
// vers +Y et le tranchant regarde −Z. Cotes en mètres, formes originales.
const steel = matter(0x8b9295, 0.4, 0.46),
  dark = matter(0x4a5053, 0.5, 0.38),
  carbon = matter(0x757c7e, 0.46, 0.34),
  edge = matter(0xdfe3e4, 0.24, 0.5),
  ash = matter(0x9a7650, 0.66),
  walnut = matter(0x644331, 0.6),
  rubber = matter(0x242726, 0.86),
  grit = matter(0x343835, 0.95),
  cloth = matter(0x7c6f54, 0.97),
  red = matter(0x8e2f26, 0.48, 0.1),
  ochre = matter(0xa97f3a, 0.55, 0.05),
  brass = matter(0xb7935a, 0.34, 0.45),
  worn = matter(0xa39e93, 0.42, 0.42)

// Une surface continue d'ellipses. Chaque ligne : hauteur, demi-largeurs
// X et Z, puis décalage vers l'avant.
function oval(f, rows, mat, n = 18, crease = 48) {
  return f.loft(
    rows.map(([y, rx, rz = rx, cz = 0, power = 1]) =>
      steps(0, 1, n - 1).map((_, i) => {
        const a = (i / n) * Math.PI * 2,
          c = Math.cos(a),
          s = Math.sin(a)
        const curve = (v) => Math.sign(v) * Math.abs(v) ** power
        return [rx * curve(c), y, cz + rz * curve(s)]
      }),
    ),
    mat,
    { crease },
  )
}
// Une lame : âme chanfreinée, puis biseau poli jusqu'au fil. Les lignes
// donnent hauteur, fil, dos, épaisseur et départ du biseau.
function blade(f, rows, body, polish = edge) {
  f.loft(
    rows.map(([y, front, back, t, bevel]) => {
      const h = t / 2,
        c = Math.min(h * 0.55, (back - bevel) * 0.2)
      return [
        [h, y, bevel],
        [h, y, back - c],
        [h - c, y, back],
        [c - h, y, back],
        [-h, y, back - c],
        [-h, y, bevel],
      ]
    }),
    body,
    { crease: 24 },
  )
  f.loft(
    rows.map(([y, front, , t, bevel]) => [
      [t / 2, y, bevel + 0.0006],
      [-t / 2, y, bevel + 0.0006],
      [-0.0003, y, front],
      [0.0003, y, front],
    ]),
    polish,
    { crease: 20 },
  )
}
const ring = (f, y, r, h, mat, squash = 1) =>
  oval(f, [
    [y - h / 2, r * 0.94, r * 0.94 * squash],
    [y - h * 0.28, r, r * squash],
    [y + h * 0.28, r, r * squash],
    [y + h / 2, r * 0.94, r * 0.94 * squash],
  ], mat)
// Spirale de ruban posée sur le manche, en saillie d'un demi-millimètre.
function wrap(f, from, to, rx, rz, mat, turns) {
  const n = turns * 14
  f.tube(
    steps(0, 1, n).map((t) => {
      const a = t * turns * Math.PI * 2
      return [Math.cos(a) * rx, from + (to - from) * t, Math.sin(a) * rz]
    }),
    0.0019,
    mat,
    5,
  )
}
// Manche de bois galbé, avec gorge, renflement et talon.
const haft = (f, from, to, mat, rx = 0.0135, rz = 0.019, heel = 1.28) =>
  oval(f, [
    [from, rx * 0.9, rz * 0.9],
    [from + 0.008, rx * heel, rz * heel],
    [from + 0.03, rx * heel * 0.97, rz * heel * 0.98],
    [from + 0.062, rx, rz],
    [from + (to - from) * 0.36, rx * 1.05, rz * 1.06],
    [from + (to - from) * 0.7, rx * 0.93, rz * 0.95],
    [to, rx * 0.96, rz * 1.02],
  ], mat)

const draw = {
  couteau(f) {
    oval(f, [
      [-0.063, 0.0095, 0.0125], [-0.058, 0.0122, 0.0165], [-0.045, 0.0118, 0.0158], [-0.02, 0.0128, 0.0172],
      [0.012, 0.0118, 0.0154], [0.04, 0.0128, 0.0166], [0.052, 0.0118, 0.0155],
    ], rubber, 20)
    for (let i = 0; i < 6; i++) ring(f, -0.042 + i * 0.0155, 0.0133, 0.0042, grit, 1.33)
    oval(f, [[-0.071, 0.007, 0.0105], [-0.068, 0.0093, 0.013], [-0.06, 0.009, 0.0128]], dark)
    oval(f, [
      [0.05, 0.0088, 0.026, 0, 0.72], [0.053, 0.0102, 0.0295, 0, 0.72], [0.059, 0.0102, 0.0295, 0, 0.72],
      [0.062, 0.0085, 0.0265, 0, 0.72],
    ], dark, 24)
    blade(f, [
      [0.06, -0.0125, 0.0125, 0.0046, -0.011], [0.074, -0.0155, 0.0135, 0.0046, -0.006],
      [0.13, -0.0165, 0.0135, 0.0044, -0.0062], [0.172, -0.0152, 0.0132, 0.0042, -0.0048],
      [0.2, -0.0112, 0.0085, 0.0036, -0.002], [0.222, -0.0045, 0.0018, 0.0024, -0.0006],
      [0.235, 0.0006, 0.0016, 0.0008, 0.0011],
    ], steel)
  },
  machette(f) {
    oval(f, [
      [-0.074, 0.01, 0.0155, 0.003], [-0.066, 0.0135, 0.0215, 0.004], [-0.048, 0.0125, 0.0185, 0.002],
      [-0.01, 0.0135, 0.0185], [0.03, 0.0125, 0.0172], [0.056, 0.0138, 0.0195], [0.062, 0.0118, 0.0172],
    ], walnut, 20)
    for (const y of [-0.045, 0.0, 0.043]) f.at(0, y, 0, () =>
      f.spin([[0.0001, -0.0146], [0.0035, -0.0146], [0.0042, -0.0132], [0.0042, 0.0132], [0.0035, 0.0146], [0.0001, 0.0146]], brass, 12))
    blade(f, [
      [0.055, -0.014, 0.0135, 0.003, -0.0125], [0.082, -0.02, 0.0145, 0.003, -0.0115],
      [0.2, -0.0245, 0.0145, 0.0029, -0.0145], [0.31, -0.0325, 0.0135, 0.0028, -0.021],
      [0.39, -0.0385, 0.0095, 0.0026, -0.026], [0.43, -0.036, -0.001, 0.0024, -0.026],
      [0.455, -0.026, -0.0125, 0.002, -0.0205], [0.466, -0.0185, -0.0165, 0.001, -0.0175],
    ], carbon, worn)
    wrap(f, -0.03, 0.018, 0.0139, 0.0188, cloth, 5)
  },
  batte(f) {
    oval(f, [
      [-0.19, 0.012], [-0.186, 0.0238], [-0.177, 0.0262], [-0.168, 0.0238], [-0.155, 0.0152], [-0.05, 0.0142],
      [0.09, 0.0158], [0.2, 0.0205], [0.32, 0.0268], [0.44, 0.0318], [0.56, 0.0332], [0.606, 0.0318],
      [0.622, 0.0266], [0.63, 0.0155], [0.632, 0.001],
    ], ash, 24, 60)
    for (let i = 0; i < 15; i++) ring(f, -0.148 + i * 0.0162, 0.0163 + (i > 12 ? (i - 12) * 0.0006 : 0), 0.0146, i % 2 ? grit : rubber)
    // Ruban de réparation et trois coutures de fil autour du corps.
    oval(f, [[0.37, 0.0293], [0.372, 0.0307], [0.428, 0.0326], [0.43, 0.0313]], cloth, 24)
    for (const y of [0.5, 0.515, 0.53]) ring(f, y, 0.0342, 0.0044, dark)
  },
  marteau(f) {
    haft(f, -0.082, 0.2, ash, 0.0125, 0.0175)
    oval(f, [[-0.078, 0.0172, 0.0233], [-0.072, 0.0174, 0.0238], [-0.05, 0.0171, 0.0234], [-0.024, 0.0143, 0.0199], [-0.018, 0.0133, 0.0186]], red)
    // Œil, panne fendue et table ronde.
    oval(f, [[0.178, 0.0125, 0.0165, 0, 0.7], [0.182, 0.0152, 0.0195, 0, 0.7], [0.218, 0.0152, 0.0195, 0, 0.7], [0.223, 0.0128, 0.0168, 0, 0.7]], dark, 24)
    f.at(0, 0.2, 0, () =>
      f.spin([
        [0.001, 0.0655], [0.0128, 0.0652], [0.0146, 0.0632], [0.0146, 0.0505], [0.0112, 0.0452], [0.0112, 0.029],
        [0.0145, 0.018], [0.0145, 0.004], [0.001, 0.004],
      ], steel, 20), { yaw: Math.PI / 2 })
    f.sides((s) =>
      f.tube([[s * 0.0062, 0.202, 0.012], [s * 0.0068, 0.205, 0.034], [s * 0.0085, 0.199, 0.055], [s * 0.0108, 0.186, 0.073], [s * 0.0126, 0.168, 0.085]],
        [0.0088, 0.0076, 0.006, 0.0044, 0.0022], steel, 12))
    f.box(0, 0.2225, 0, 0.0035, 0.004, 0.022, brass, { r: 0.001 })
  },
  biche(f) {
    const hex = 8
    const path = [[0, -0.185, 0.012], [0, -0.17, 0.0025], [0, -0.14, 0], [0, 0.1, 0], [0, 0.34, 0], [0, 0.375, -0.003], [0, 0.4, -0.014], [0, 0.412, -0.034], [0, 0.407, -0.056], [0, 0.39, -0.074]]
    f.tube(path, [0.0088, 0.0098, 0.0098, 0.0098, 0.0098, 0.0098, 0.0097, 0.0094, 0.0086, 0.007], red, hex)
    // Pince fendue au crochet, ciseau droit au talon.
    f.sides((s) =>
      f.tube([[s * 0.0032, 0.394, -0.07], [s * 0.0068, 0.378, -0.083], [s * 0.0092, 0.357, -0.092]], [0.0062, 0.0049, 0.0017], worn, 10))
    f.loft(
      [[-0.178, 0.0094, 0.0085, 0.008], [-0.2, 0.0118, 0.0062, 0.0145], [-0.222, 0.0138, 0.0036, 0.022], [-0.236, 0.0142, 0.0008, 0.0272]].map(([y, w, t, z]) => [
        [w, y, z - t], [w, y, z + t], [-w, y, z + t], [-w, y, z - t],
      ]), worn, { crease: 30 })
    for (let i = 0; i < 9; i++) ring(f, -0.066 + i * 0.0158, 0.0121, 0.0125, i % 2 ? rubber : grit)
  },
  hachette(f) {
    haft(f, -0.1, 0.25, walnut, 0.0122, 0.0192)
    wrap(f, -0.052, 0.045, 0.0142, 0.0212, cloth, 9)
    axeHead(f, 0.226, 0.048, -0.082, 0.031, 0.0146, dark)
  },
  hache(f) {
    oval(f, [
      [-0.34, 0.0125, 0.021], [-0.332, 0.0175, 0.029, 0.005], [-0.305, 0.0168, 0.0275, 0.005], [-0.265, 0.014, 0.0205],
      [0, 0.0142, 0.0205], [0.24, 0.0138, 0.0205], [0.43, 0.0145, 0.0225],
    ], ochre, 20)
    for (let i = 0; i < 7; i++) ring(f, -0.255 + i * 0.018, 0.0166, 0.0152, i % 2 ? rubber : grit, 1.42)
    oval(f, [[0.3, 0.0158, 0.0228], [0.304, 0.0172, 0.0246], [0.348, 0.0172, 0.025], [0.352, 0.0158, 0.0232]], rubber)
    axeHead(f, 0.39, 0.072, -0.128, 0.03, 0.0185, red)
    // Pic opposé au tranchant.
    f.loft([[0.026, 0.0145, 0.021, 0.39], [0.055, 0.0112, 0.0165, 0.388], [0.09, 0.0068, 0.0102, 0.381], [0.124, 0.0016, 0.0024, 0.369]].map(([z, w, h, y]) => [
      [w, y - h * 0.6, z], [w, y + h * 0.6, z], [w * 0.55, y + h, z], [-w * 0.55, y + h, z], [-w, y + h * 0.6, z], [-w, y - h * 0.6, z], [-w * 0.55, y - h, z], [w * 0.55, y - h, z],
    ]), red, { crease: 32 })
  },
  masse(f) {
    oval(f, [
      [-0.36, 0.0135, 0.019], [-0.352, 0.0188, 0.0248], [-0.325, 0.0184, 0.0242], [-0.285, 0.0152, 0.0195],
      [0, 0.0148, 0.019], [0.24, 0.0152, 0.0198], [0.45, 0.0162, 0.021],
    ], ash, 20)
    for (let i = 0; i < 9; i++) ring(f, -0.276 + i * 0.0165, 0.0172, 0.014, i % 2 ? cloth : grit, 1.24)
    const c = 0.4
    const face = (z, r, k) => {
      const a = r * (1 - k)
      return [[r, c - a, z], [r, c + a, z], [a, c + r, z], [-a, c + r, z], [-r, c + a, z], [-r, c - a, z], [-a, c - r, z], [a, c - r, z]]
    }
    f.loft([
      face(-0.082, 0.028, 0.4), face(-0.078, 0.0325, 0.4), face(-0.06, 0.0325, 0.4), face(-0.046, 0.0288, 0.36),
      face(0.046, 0.0288, 0.36), face(0.06, 0.0325, 0.4), face(0.078, 0.0325, 0.4), face(0.082, 0.028, 0.4),
    ], dark, { crease: 30 })
    for (const s of [-1, 1]) f.at(0, c, s * 0.0815, () =>
      f.spin([[0.001, -0.002], [0.0265, -0.002], [0.0262, 0.0012], [0.0225, 0.0026], [0.001, 0.0032]], worn, 20), { yaw: s * -Math.PI / 2 })
    oval(f, [[0.352, 0.0175, 0.0222], [0.356, 0.0196, 0.0246], [0.37, 0.0196, 0.0246]], dark)
  },
  sabre(f) {
    oval(f, [
      [-0.07, 0.0102, 0.013], [-0.058, 0.0122, 0.0162], [-0.02, 0.0128, 0.0168], [0.03, 0.0118, 0.0148], [0.052, 0.0112, 0.014],
    ], rubber, 20)
    wrap(f, -0.06, 0.05, 0.0129, 0.0166, brass, 9)
    oval(f, [[-0.088, 0.004, 0.005], [-0.084, 0.0108, 0.0135], [-0.074, 0.013, 0.0165], [-0.066, 0.0118, 0.015]], brass)
    // Coquille : une feuille bombée, puis l'arc de garde vers le pommeau.
    f.loft(
      steps(0, 1, 7).map((t) => {
        const r = 0.006 + 0.034 * Math.sin(t * Math.PI * 0.5)
        return steps(0, 21, 21).map((_, i) => {
          const a = (i / 22) * Math.PI * 2
          return [Math.cos(a) * r, 0.062 - 0.014 * t * t, -0.006 + Math.sin(a) * r * 1.16]
        })
      }).concat(
        steps(0, 1, 6).map((t) => {
          const r = 0.0385 - 0.032 * t
          return steps(0, 21, 21).map((_, i) => {
            const a = (i / 22) * Math.PI * 2
            return [Math.cos(a) * r, 0.0455 + 0.0125 * Math.sin(t * Math.PI * 0.5), -0.006 + Math.sin(a) * r * 1.16]
          })
        }),
      ), brass, { crease: 50 })
    f.tube([[0, 0.05, -0.047], [0, 0.028, -0.0565], [0, -0.006, -0.0585], [0, -0.04, -0.05], [0, -0.064, -0.033], [0, -0.076, -0.012]], [0.0052, 0.0047, 0.0043, 0.0042, 0.0044, 0.0048], brass, 10)
    const bow = (y) => 0.055 * ((y - 0.06) / 0.62) ** 2
    blade(f, [0.058, 0.09, 0.2, 0.32, 0.44, 0.54, 0.6, 0.64, 0.665, 0.682].map((y, i) => {
      const w = [0.0125, 0.0148, 0.0142, 0.0136, 0.0132, 0.0128, 0.0118, 0.0088, 0.0048, 0.0008][i],
        t = [0.005, 0.005, 0.0046, 0.0042, 0.0038, 0.0034, 0.003, 0.0024, 0.0016, 0.0006][i],
        c = bow(y)
      return [y, c - w, c + w, t, c - w * 0.35]
    }), steel)
  },
}
// Tête de hache : douille, joue creuse et barbe relevée au fil.
function axeHead(f, y, height, front, back, width, mat) {
  const rows = [
    [back, 0.62, 0.92, 0], [back - 0.004, 0.7, 1, 0], [0.012, 0.66, 1, 0], [-0.012, 0.6, 1, 0], [-0.024, 0.55, 0.66, 0.002],
    [front * 0.55, 0.72, 0.38, -0.002], [front * 0.82, 0.98, 0.2, -0.005], [front * 0.9, 1.06, 0.15, -0.006],
  ]
  const section = ([z, h, w, dy]) => {
    const a = (height / 2) * h,
      b = width * w,
      c = Math.min(a, b) * 0.35
    return [
      [b, y + dy - a + c, z], [b, y + dy + a - c, z], [b - c, y + dy + a, z], [c - b, y + dy + a, z],
      [-b, y + dy + a - c, z], [-b, y + dy - a + c, z], [c - b, y + dy - a, z], [b - c, y + dy - a, z],
    ]
  }
  f.loft(rows.map(section), mat, { crease: 34 })
  // Fil arqué : une colonne de sections du bas vers le haut.
  const a = (height / 2) * 1.06
  f.loft(
    steps(-1, 1, 8).map((t) => {
      const yy = y - 0.006 + a * t * 1.04,
        z = front * 0.9 + 0.0008,
        tip = front - (1 - t * t) * height * 0.13 + height * 0.05 * Math.abs(t) ** 3
      return [[width * 0.15, yy, z], [-width * 0.15, yy, z], [-0.0003, yy, tip], [0.0003, yy, tip]]
    }),
    edge,
    { crease: 24 },
  )
}

const cache = new Map()
export function forged(key, make) {
  if (!cache.has(key)) {
    const f = new Forge(true)
    make(f)
    f.run()
    const geo = new T.BufferGeometry()
    for (const [name, size] of [['position', 3], ['normal', 3], ['color', 3], ['finish', 4]])
      geo.setAttribute(name, new T.BufferAttribute(new Float32Array(f[name]), size))
    geo.setIndex(f.index)
    geo.computeBoundingSphere()
    geo.computeBoundingBox()
    geo.name = key
    cache.set(key, geo)
  }
  return cache.get(key)
}
export const bladeModels = Object.freeze(Object.keys(draw))
export const scrapModels = Object.freeze(Object.keys(scrap))
const kit = { oval, blade, ring, wrap, haft }
export const bladeGeometry = (id) => forged('lame-' + id, draw[id] ?? ((f) => scrap[id](f, kit)))

// Un matériau par scène : rugosité, métal et lueur viennent des sommets. Sans
// carte d'environnement (mode économie), le métal noircirait : on l'adoucit.
const finishes = new Map()
export function contactMaterial(economy = false) {
  if (finishes.has(economy)) return finishes.get(economy)
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, fog: true })
  mat.name = 'Armes de contact' + (economy ? ' · économie' : '')
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec4 finish;\nvarying vec4 vFinish;\nvarying vec3 vSpot;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish=finish;\nvSpot=position;')
    shader.fragmentShader =
      `varying vec4 vFinish;\nvarying vec3 vSpot;
      float mote(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        vec4 n=i.x+i.y*57.+i.z*113.+vec4(0.,57.,113.,170.);
        vec4 a=fract(sin(n)*43758.5453),b=fract(sin(n+1.)*43758.5453);
        vec4 m=mix(a,b,f.x);return mix(mix(m.x,m.y,f.y),mix(m.z,m.w,f.y),f.z);}\n` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          // Fil du bois et traces d'affûtage dans la longueur, crasse en taches.
          float fibre=mote(vSpot*vec3(900.,46.,900.));
          float stain=mote(vSpot*vec3(70.,52.,70.));
          diffuseColor.rgb*=.84+.2*fibre+.14*stain;
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.5,.4),smoothstep(.68,.95,stain)*.5);`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vFinish.x+.2*(stain-.45)+.1*(fibre-.5),.06,1.);')
        .replace('#include <metalnessmap_fragment>', `float metalnessFactor=vFinish.y*${economy ? '.22' : '1.'};`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vFinish.w*1.6;')
  }
  mat.customProgramCacheKey = () => 'contact-' + economy
  finishes.set(economy, mat)
  return mat
}
export function createBlade(id, economy = false) {
  const mesh = new T.Mesh(bladeGeometry(id), contactMaterial(economy))
  mesh.name = 'Arme blanche · ' + id
  return mesh
}
