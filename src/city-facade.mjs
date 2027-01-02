import { detail } from './smoothing.mjs'

// Relief taillé dans la photo de façade. Chaque travée garde son dessin, mais
// la vitre recule, les persiennes et le linteau avancent. Tout part dans la
// géométrie de façade existante : aucun appel de rendu supplémentaire.
// Mesures relevées sur la photo, en fraction d'une travée de 3 mètres.
export const opening = { left: 0.342, right: 0.681, low: 0.17, high: 0.806 }
const leaves = [
  [0.154, 0.337],
  [0.686, 0.865],
]
const blind = { low: 0.157, high: 0.842 }
const lintel = { left: 0.235, right: 0.785, low: 0.852, high: 0.968 }
export const depth = { glass: 0.03, wall: 0.15, leaf: 0.2, lintel: 0.235 }

export function relief(b, at, { width, height, base, columns, tint }) {
  const bay = width / columns
  const floors = Math.round((height - base) / 3)
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < floors; j++) {
      const ox = (i % 2) * 0.5,
        oy = (j % 2) * 0.5
      const u = (s) => (i + s - columns / 2) * bay,
        y = (t) => base + (j + t) * 3
      // Panneau de la photo, à la profondeur demandée.
      const patch = (s0, s1, t0, t1, n, color = tint) =>
        s1 > s0 &&
        b.quad(
          [at(u(s0), y(t0), n), at(u(s1), y(t0), n), at(u(s1), y(t1), n), at(u(s0), y(t1), n)],
          color, 'facade', 0.5 * (s1 - s0), 0.5 * (t1 - t0), ox + 0.5 * s0, oy + 0.5 * t0,
        )
      const o = opening
      patch(o.left, o.right, o.low, o.high, depth.glass)
      patch(0, o.left, 0, 1, depth.wall)
      patch(o.right, 1, 0, 1, depth.wall)
      patch(o.left, o.right, 0, o.low, depth.wall)
      patch(o.left, o.right, o.high, 1, depth.wall)
      // Retours : les tableaux de la baie, puis l'épaisseur des saillies.
      const edge = (s0, t0, s1, t1, n0, n1, color) =>
        b.quad([at(u(s0), y(t0), n0), at(u(s1), y(t1), n0), at(u(s1), y(t1), n1), at(u(s0), y(t0), n1)], color, 'rough', 0.1, 0.1)
      const frame = (s0, s1, t0, t1, n0, n1, color, inward) => {
        const loop = [
          [s0, t0, s0, t1],
          [s0, t1, s1, t1],
          [s1, t1, s1, t0],
          [s1, t0, s0, t0],
        ]
        for (const [a, c, d, e] of loop)
          if (inward) edge(a, c, d, e, n1, n0, color)
          else edge(a, c, d, e, n0, n1, color)
      }
      frame(o.left, o.right, o.low, o.high, depth.glass, depth.wall, 0xa8977f, true)
      for (const [s0, s1] of leaves) {
        patch(s0, s1, blind.low, blind.high, depth.leaf)
        frame(s0, s1, blind.low, blind.high, depth.wall, depth.leaf, 0x4e5f4c, false)
      }
      const l = lintel
      patch(l.left, l.right, l.low, l.high, depth.lintel)
      frame(l.left, l.right, l.low, l.high, depth.wall, depth.lintel, 0xb7a68c, false)
    }
}

// Génoise : deux rangs de tuiles canal scellées sous l'égout du toit.
export function genoise(b, at, width, h) {
  for (let row = 0; row < 2; row++) {
    const out = 0.3 + row * 0.19,
      back = 0.12 + row * 0.19,
      y = h - 0.46 + row * 0.19
    const count = Math.round((width + 2 * out) / 0.36),
      pitch = (width + 2 * out) / count
    const steps = 4
    for (let i = 0; i < count; i++) {
      const u = -width / 2 - out + (i + 0.5 + (row ? 0.5 : 0)) * pitch
      if (u > width / 2 + out) continue
      const tone = [0xb4694a, 0xa65c41, 0xc07a55][(i * 7 + row) % 3]
      let last
      for (let k = 0; k <= steps; k++) {
        const a = Math.PI * (k / steps),
          p = [u - Math.cos(a) * pitch * 0.48, y + Math.sin(a) * 0.15]
        if (last) {
          // Dessous creux, puis chant visible de la tuile.
          b.quad([at(...last, back), at(...p, back), at(...p, out), at(...last, out)], 0x6e3f2f, 'rough', 0.1, 0.1)
          const rim = (q) => [u + (q[0] - u) * 0.8, y + (q[1] - y) * 0.78]
          b.quad([at(...last, out), at(...rim(last), out), at(...rim(p), out), at(...p, out)], tone, 'rough', 0.1, 0.1)
        }
        last = p
      }
    }
    b.quad(
      [at(-width / 2 - out, y + 0.15, out + 0.01), at(width / 2 + out, y + 0.15, out + 0.01), at(width / 2 + out, y + 0.2, out + 0.01), at(-width / 2 - out, y + 0.2, out + 0.01)],
      0xcdbb9c, 'rough', width / 3, 0.05,
    )
    b.quad(
      [at(-width / 2 - out, y + 0.15, back), at(width / 2 + out, y + 0.15, back), at(width / 2 + out, y + 0.15, out + 0.01), at(-width / 2 - out, y + 0.15, out + 0.01)].reverse(),
      0x7d6f5f, 'rough', width / 3, 0.05,
    )
  }
}

export const carved = () => detail.fine
