import { matter, steps } from './forge.mjs'

// Armes de fortune : mêmes conventions que les lames de série (paume à
// l'origine, manche sur Y, tranchant vers −Z). `k` porte les outils de forge
// partagés. Le bricolage se voit : clous, fil, ruban, rouille et éclats.
const pine = matter(0xa07a4c, 0.8),
  beech = matter(0x8a6a47, 0.72),
  rust = matter(0x6b4630, 0.86, 0.2),
  iron = matter(0x565b5c, 0.52, 0.45),
  bright = matter(0xa4a9a9, 0.34, 0.55),
  edge = matter(0xd6dada, 0.24, 0.5),
  glass = matter(0x6f9a8d, 0.06, 0.08),
  rim = matter(0xb9d6cc, 0.05, 0.1),
  rag = matter(0x9a8a6c, 0.98),
  tape = matter(0x6e7371, 0.84, 0.05),
  red = matter(0x84301f, 0.62, 0.12),
  grip = matter(0x1f2221, 0.9)

const nail = (f, x, y, z, yaw, long = 0.05) =>
  f.at(x, y, z, () => {
    f.spin([[0.001, -0.004], [0.0056, -0.004], [0.0056, -0.002], [0.0021, -0.0015], [0.0021, long], [0.0004, long + 0.011]], bright, 9)
  }, { yaw, roll: ((y * 97) % 1) * 0.3 - 0.1 })

export const scrap = {
  surin(f, k) {
    // Éclat de vitre : facettes franches, chant clair, poignée de chiffon.
    const rows = [[-0.04, -0.012, 0.013], [0.05, -0.018, 0.016], [0.09, -0.021, 0.012], [0.128, -0.014, 0.013], [0.17, -0.011, 0.006], [0.203, -0.0015, 0.0005]]
    f.loft(rows.map(([y, a, b], i) => {
      const t = 0.0029 - i * 0.0003, c = Math.min(0.004, (b - a) * 0.3)
      return [[t, y, a + c], [t, y, b - c], [0, y, b], [-t, y, b - c], [-t, y, a + c], [0, y, a]]
    }), glass, { crease: 12 })
    for (const side of [1, 2]) f.tube(rows.slice(1).map((r) => [0, r[0], r[side]]), 0.0011, rim, 5)
    k.oval(f, [[-0.058, 0.009, 0.012], [-0.05, 0.0135, 0.0185], [-0.02, 0.0128, 0.0175], [0.02, 0.0138, 0.0185], [0.05, 0.0125, 0.0178], [0.058, 0.008, 0.0165]], rag, 16)
    k.wrap(f, -0.045, 0.05, 0.0135, 0.0184, tape, 7)
    f.tube([[0.008, -0.048, 0.014], [0.016, -0.066, 0.02], [0.013, -0.088, 0.03]], [0.006, 0.0048, 0.0022], rag, 7)
  },
  planche(f, k) {
    // Une planche taillée en poignée d'un côté, trois clous traversants.
    f.loft([[-0.11, 0.0125, 0.02], [-0.1, 0.0135, 0.0225], [0.07, 0.0135, 0.0225], [0.13, 0.0135, 0.043], [0.5, 0.0135, 0.045], [0.512, 0.012, 0.043]].map(([y, w, d]) => {
      const c = 0.003
      return [[w, y, -d + c], [w, y, d - c], [w - c, y, d], [c - w, y, d], [-w, y, d - c], [-w, y, -d + c], [c - w, y, -d], [w - c, y, -d]]
    }), pine, { crease: 24 })
    k.wrap(f, -0.08, 0.055, 0.0146, 0.0236, tape, 8)
    for (const [y, x] of [[0.34, 0.004], [0.41, -0.005], [0.468, 0.003]]) nail(f, x, y, 0.047, Math.PI / 2, 0.14)
    // Fente au bout et éclisse de ruban.
    f.box(0.002, 0.44, -0.006, 0.0278, 0.14, 0.0016, grip, { r: 0 })
    k.oval(f, [[0.262, 0.0146, 0.0462, 0, 0.35], [0.264, 0.0152, 0.0468, 0, 0.35], [0.3, 0.0152, 0.0468, 0, 0.35], [0.302, 0.0146, 0.0462, 0, 0.35]], tape, 24)
  },
  barbelee(f, k) {
    k.oval(f, [
      [-0.19, 0.012], [-0.186, 0.0238], [-0.177, 0.0262], [-0.168, 0.0238], [-0.155, 0.0152], [-0.05, 0.0142],
      [0.09, 0.0158], [0.2, 0.0205], [0.32, 0.0268], [0.44, 0.0318], [0.56, 0.0332], [0.606, 0.0318], [0.622, 0.0266], [0.63, 0.0155], [0.632, 0.001],
    ], beech, 24, 60)
    k.wrap(f, -0.15, 0.06, 0.0158, 0.0158, rag, 15)
    // Barbelé : une hélice et ses picots croisés, deux agrafes.
    const n = 92, turns = 6.4
    const at = (t) => {
      const y = 0.3 + 0.29 * t, r = 0.0262 + 0.0085 * Math.min(1, (y - 0.3) / 0.16) + 0.0015, a = t * turns * Math.PI * 2
      return [Math.cos(a) * r, y, Math.sin(a) * r, a]
    }
    f.tube(steps(0, 1, n).map((t) => at(t).slice(0, 3)), 0.0015, rust, 5)
    for (let i = 1; i < 25; i++) {
      const [x, y, z, a] = at(i / 25)
      const c = Math.cos(a), s = Math.sin(a)
      for (const q of [-1, 1]) f.tube([[x - q * s * 0.003, y - q * 0.004, z + q * c * 0.003], [x + c * 0.006, y, z + s * 0.006], [x + c * 0.017 - q * s * 0.008, y + q * 0.009, z + s * 0.017 + q * c * 0.008]], [0.0014, 0.0014, 0.0003], bright, 5)
    }
  },
  lance(f, k) {
    // Manche à balai, couteau ligaturé dans une fente.
    k.oval(f, [[-0.62, 0.0115], [-0.612, 0.0138], [-0.2, 0.0136], [0.3, 0.0134], [0.62, 0.0128], [0.634, 0.011]], beech, 16)
    k.wrap(f, -0.06, 0.06, 0.0139, 0.0139, rag, 9)
    k.wrap(f, -0.37, -0.24, 0.0141, 0.0141, rag, 9)
    k.blade(f, [
      [0.53, -0.0105, 0.0105, 0.0042, -0.008], [0.655, -0.0155, 0.0135, 0.0042, -0.006], [0.76, -0.0165, 0.0135, 0.004, -0.0062],
      [0.805, -0.0125, 0.0095, 0.0034, -0.002], [0.832, -0.0045, 0.002, 0.0022, -0.0006], [0.846, 0.0004, 0.0016, 0.0008, 0.0011],
    ], iron, edge)
    k.oval(f, [[0.545, 0.0142, 0.0148], [0.55, 0.0165, 0.0172], [0.635, 0.0158, 0.0178], [0.642, 0.012, 0.015]], tape, 16)
    k.wrap(f, 0.552, 0.632, 0.0167, 0.018, rust, 9)
  },
  engrenage(f, k) {
    // Tube d'acier, pignon claveté entre deux écrous.
    k.oval(f, [[-0.34, 0.0155], [-0.338, 0.0168], [0.5, 0.0168], [0.502, 0.0155]], iron, 20)
    k.wrap(f, -0.3, 0.07, 0.0177, 0.0177, grip, 26)
    const teeth = 14, c = 0.43
    const ringOf = (z, grow) => steps(0, teeth * 4 - 1, teeth * 4 - 1).map((_, i) => {
      const a = (i / (teeth * 4)) * Math.PI * 2, r = (i % 4 < 2 ? 0.088 : 0.07) + grow
      return [Math.cos(a) * r, c + z, Math.sin(a) * r]
    })
    f.loft([ringOf(-0.019, -0.003), ringOf(-0.016, 0), ringOf(0.016, 0), ringOf(0.019, -0.003)], rust, { crease: 26 })
    for (const s of [-1, 1]) {
      f.turn(0, c + s * 0.019, 0, [[0.045, 0], [0.045, s * 0.002], [0.056, s * 0.002], [0.056, 0]], bright, 26)
      f.turn(0, c + s * 0.026, 0, [[0.001, -0.008], [0.034, -0.008], [0.036, 0], [0.034, 0.008], [0.001, 0.008]], bright, 6, 20)
    }
    f.tube([[-0.026, 0.395, 0], [0.026, 0.395, 0]], 0.0035, bright, 8)
  },
  cle(f) {
    // Clé à griffe : manche en I, mâchoire fixe crantée, mâchoire mobile.
    const bar = ([y, w, d, z = 0]) => [[w, y, z - d], [w, y, z + d], [-w, y, z + d], [-w, y, z - d]]
    f.loft([[-0.12, 0.0085, 0.011], [-0.112, 0.0105, 0.0145], [0.02, 0.0095, 0.0135], [0.14, 0.01, 0.0155], [0.2, 0.0125, 0.02, -0.002]].map(bar), red, { crease: 34 })
    f.sides((s) => f.box(s * 0.0102, 0.02, 0, 0.0016, 0.2, 0.014, grip, { r: 0.0005 }))
    f.turn(0, -0.118, 0.0, [[0.0155, -0.008], [0.0155, 0.008]], red, 14)
    f.loft([[0.19, 0.0125, 0.021, -0.002], [0.235, 0.0135, 0.019, 0.006], [0.262, 0.0135, 0.017, 0.006], [0.285, 0.0125, 0.027, -0.006], [0.302, 0.0105, 0.025, -0.012]].map(bar), iron, { crease: 30 })
    f.loft([[0.208, 0.0115, 0.014, -0.046], [0.228, 0.012, 0.018, -0.046], [0.25, 0.012, 0.014, -0.05], [0.256, 0.01, 0.011, -0.05]].map(bar), iron, { crease: 30 })
    f.box(0, 0.216, -0.03, 0.013, 0.014, 0.05, iron, { r: 0.002 })
    for (let i = 0; i < 7; i++) {
      f.box(0, 0.281, -0.03 + i * 0.0062, 0.023, 0.005, 0.0024, bright, { pitch: 0.5, r: 0 })
      f.box(0, 0.2572, -0.0605 + i * 0.0035, 0.021, 0.0034, 0.0017, bright, { pitch: -0.5, r: 0 })
    }
    // Molette moletée.
    f.at(0, 0.217, -0.018, () => f.at(0, 0, 0, () => f.spin(steps(0, 1, 12).map((t, i) => [i % 2 ? 0.0155 : 0.0138, -0.009 + 0.018 * t]), bright, 20), { yaw: Math.PI / 2 }))
  },
  pelle(f, k) {
    k.oval(f, [[-0.42, 0.0145, 0.0145], [-0.3, 0.0158, 0.0158], [0.2, 0.0152, 0.0152], [0.36, 0.0142, 0.0142]], beech, 18)
    // Poignée en béquille, douille rivetée et fer bombé.
    f.tube([[0, -0.43, -0.055], [0, -0.436, 0], [0, -0.43, 0.055]], [0.0125, 0.014, 0.0125], beech, 12)
    k.oval(f, [[-0.425, 0.0165], [-0.38, 0.0168], [-0.37, 0.0155]], iron, 16)
    k.oval(f, [[0.24, 0.0165], [0.246, 0.0178], [0.4, 0.0172], [0.43, 0.008, 0.02]], iron, 18)
    for (const y of [0.275, 0.33]) f.tube([[-0.0205, y, 0], [0.0205, y, 0]], 0.0042, bright, 9)
    const at = [[0.385, 0.05, 0], [0.392, 0.1, 0.004], [0.42, 0.108, 0.012], [0.55, 0.105, 0.015], [0.62, 0.082, 0.01], [0.66, 0.045, 0.004], [0.678, 0.008, 0]]
    const sheet = (t, mat, grow = 0) => f.loft(at.map(([y, w, bow]) => {
      const q = steps(-1, 1, 8)
      const front = q.map((u) => [-bow * (1 - u * u) - t, y, u * (w + grow)]), backs = q.map((u) => [-bow * (1 - u * u) + t, y, u * (w + grow)]).reverse()
      return [...front, ...backs]
    }), mat, { crease: 36 })
    sheet(0.0017, iron)
    f.tube(at.slice(3).map(([y, w]) => [0, y, -w]), 0.0021, bright, 6)
    f.tube(at.slice(3).map(([y, w]) => [0, y, w]), 0.0021, bright, 6)
    f.box(0, 0.388, 0, 0.011, 0.005, 0.2, iron, { r: 0.002 })
  },
}
