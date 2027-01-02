import { matter } from './models-human.mjs'
import { kinds } from './humans.mjs'
import { camo, glass, metal, nylon } from './models-surface.mjs'

const sides = [-1, 1]
const weave = 0x48433a,
  harness = 0x645f52,
  rubber = 0x34312d,
  ink = 0x2b2c2f,
  steel = 0x8c9295,
  alloy = 0xb6b8af

// Distance signée à une bande, positive dedans. Les découpes s'en servent
// toutes : un équipement est une intersection de bandes sur le corps.
export const band = (x, low, high) => Math.min(x - low, high - x)

// Calotte lisse : bombée, avec un bord dont la hauteur varie autour du crâne.
export function dome(g, color, { y = 1.69, z = -0.043, rx = 0.113, ry = 0.128, rz = 0.14, rim, tile = camo, lip = true }) {
  g.tile = tile
  const rows = [0, 0.06, 0.2, 0.36, 0.52, 0.66, 0.79, 0.89, 0.96, 1]
  const at = (t, u, grow = 0) => {
    const a = (u - 0.5) * 2 * Math.PI
    const low = rim(Math.cos(a), Math.abs(Math.sin(a)))
    const height = low + (y + ry - low) * t
    const k = Math.max(0, (height - y) / ry)
    const r = Math.sqrt(Math.max(0.0004, 1 - k * k)) * (1 + 0.05 * Math.max(0, 1 - t * 9)) + grow
    return [Math.sin(a) * rx * r, height, z - Math.cos(a) * rz * r]
  }
  g.sweep(
    color,
    rows,
    g.distant ? 10 : 24,
    (t, u) => {
      const p = at(t, u)
      p.uv = [Math.abs(((u * 4) % 2) - 1), 0.1 + 0.8 * t]
      p.shade = 0.72 + 0.28 * Math.min(1, t * 3)
      return p
    },
    false,
  )
  if (g.distant || !lip) return
  g.tile = nylon
  const n = 18
  for (let i = 0; i < n; i++) g.tube(ink, at(0, i / n, 0.01), at(0, (i + 1) / n, 0.01), 0.0055, 5)
}

// Écran ou monture cintrée devant les yeux, à rayon constant.
function visor(g, color, tile, { y, h, r, spread, depth = 0.004, z = -0.055 }) {
  g.tile = tile
  const n = g.distant ? 4 : 18
  const point = (i, edge, out) => {
    const a = (i / n - 0.5) * 2 * spread
    const droop = 0.006 * (1 - Math.cos(a * 1.6)) + (edge < 0 ? 0.011 * Math.exp(-((a / 0.2) ** 2)) : 0)
    const half = (h / 2) * (1 - 0.35 * (Math.abs(a) / spread) ** 4)
    return [Math.sin(a) * (r + out) * 0.93, y + edge * half - droop * (edge < 0 ? -1 : 0), z - Math.cos(a) * (r + out)]
  }
  for (let i = 0; i < n; i++) {
    const quad = (e0, o0, e1, o1) => {
      const q = [point(i, e0, o0), point(i, e1, o1), point(i + 1, e1, o1), point(i + 1, e0, o0)]
      g.face(color, ...q)
    }
    quad(-1, depth, 1, depth)
    quad(1, depth, 1, 0)
    quad(-1, 0, -1, depth)
  }
}

export function helmet(g, color, accent) {
  dome(g, color, { rim: (front, side) => (front > 0 ? 1.69 - 0.022 * side : 1.668 - 0.045 * -front) })
  if (g.distant) return
  g.tile = nylon
  for (const s of sides) {
    // Écouteurs, rails et jugulaire.
    g.oval(rubber, s * 0.098, 1.634, -0.03, 0.044, 0.088, 0.066, 14)
    g.oval(harness, s * 0.117, 1.634, -0.03, 0.018, 0.058, 0.042, 12)
    g.tube(weave, [s * 0.091, 1.672, -0.085], [s * 0.071, 1.56, -0.098], 0.0055, 6)
    g.tube(weave, [s * 0.071, 1.56, -0.098], [0, 1.522, -0.118], 0.0055, 6)
    g.tile = metal
    g.rail(ink, s * 0.117, 1.705, -0.045, 0.011, 0.017, 0.105, 0.003)
    g.tile = nylon
    g.rail(accent, s * 0.1, 1.755, -0.03, 0.01, 0.02, 0.046, 0.003)
  }
  g.tile = metal
  g.rail(ink, 0, 1.735, -0.18, 0.045, 0.042, 0.016, 0.006)
  g.tube(steel, [0, 1.735, -0.186], [0, 1.735, -0.195], 0.011, 10)
}

// Combattant : cagoule, lunettes balistiques, demi-masque à deux filtres,
// porte-plaques ajusté au torse et sac. La tenue garde l'accent du camp.
export function fighter(g, body, bones, { kind, v, equipped }) {
  const fabric = [0xb9ab8e, 0x8f9678, 0x77756c, 0xa5947f][v]
  const accent = kind === 'player' ? 0x6fc4b6 : 0xdd6a35
  const front = ([x, y], n) => Math.min(0.15 - Math.abs(x), band(y, 1.08, 1.405), (-n[2] - 0.2) * 0.2)
  const trunk = (w) => (w.trunk - 0.62) * 0.2
  // Gilet souple, ouvert sous les bras, puis plaques avant et arrière.
  body.shell({
    color: harness,
    lift: 0.011,
    cover: true,
    field: ([x, y, z], n, w) => Math.min(band(y, 1.03, 1.435), trunk(w), 0.172 - Math.abs(x), Math.hypot(x / 0.9, z + 0.02) - 0.083),
  })
  body.shell({ color: fabric, kind: matter.camo, lift: 0.028, puff: 0.012, field: front })
  body.shell({
    color: fabric,
    kind: matter.camo,
    lift: 0.026,
    puff: 0.01,
    field: ([x, y], n) => Math.min(0.145 - Math.abs(x), band(y, 1.09, 1.4), (n[2] - 0.2) * 0.2),
  })
  // Ceinture, coudières et genouillères prises dans la tenue.
  body.shell({ color: rubber, lift: 0.01, field: ([, y], _, w) => Math.min(band(y, 0.925, 0.972), (w.trunk + w.leg - 0.6) * 0.1) })
  body.shell({
    color: weave,
    lift: 0.013,
    puff: 0.01,
    field: ([x, y, z], n, w) => Math.min(band(y, 0.41, 0.54), (-n[2] - 0.05) * 0.1, (w.leg - 0.5) * 0.1),
  })
  body.shell({
    color: accent,
    lift: 0.007,
    field: ([x, y, z], n, w) => {
      const s = x > 0 ? 1 : -1,
        arm = g.joints[bones['arm' + s]],
        elbow = g.joints[bones['elbow' + s]]
      const d = [elbow.x - arm.x, elbow.y - arm.y, elbow.z - arm.z]
      const t = ((x - arm.x) * d[0] + (y - arm.y) * d[1] + (z - arm.z) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)
      return Math.min(band(t, 0.4, 0.55) * 0.3, (w.arm - 0.6) * 0.1)
    },
  })
  // Demi-masque moulé sur le nez et la mâchoire.
  body.shell({
    color: 0x5b584d,
    lift: 0.011,
    puff: 0.006,
    on: [kinds.face],
    field: ([x, y, z]) => Math.min(band(y, 1.517, 1.617 - Math.abs(x) * 0.55), 0.056 - Math.abs(x), (-z - 0.09) * 0.8),
  })
  body.hide((part, x, y) => part === kinds.eye || part === kinds.tooth || (part === kinds.face && y > 1.715))
  g.bone = bones.head
  helmet(g, fabric, accent)
  visor(g, rubber, nylon, { y: 1.64, h: 0.064, r: 0.108, spread: 1.16 })
  visor(g, 0x6b8d94, glass, { y: 1.641, h: 0.05, r: 0.111, spread: 1.06, depth: 0.003 })
  g.tile = nylon
  for (const s of sides) {
    g.tube(rubber, [s * 0.036, 1.556, -0.163], [s * 0.068, 1.543, -0.183], 0.025, 14)
    g.tube(0x77705f, [s * 0.066, 1.544, -0.181], [s * 0.084, 1.537, -0.191], 0.031, 16)
    g.tube(accent, [s * 0.084, 1.537, -0.191], [s * 0.087, 1.536, -0.193], 0.023, 16)
  }
  g.tube(ink, [0, 1.553, -0.17], [0, 1.549, -0.194], 0.02, 14)
  if (!g.distant) g.tube(steel, [0, 1.549, -0.194], [0, 1.549, -0.197], 0.013, 12)
  // Poches posées sur la plaque, à la profondeur réelle du torse.
  g.bone = bones.chest
  g.tile = nylon
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.087,
      z = body.depth(x, 1.14) - 0.036
    g.rail(fabric, x, 1.137, z - 0.018, 0.078, 0.135, 0.042)
    if (g.distant) continue
    g.rail(harness, x, 1.184, z - 0.035, 0.08, 0.05, 0.016)
    g.rail(ink, x, 1.165, z - 0.046, 0.022, 0.016, 0.008, 0.003)
  }
  if (!g.distant) {
    const z = body.depth(0, 1.33) - 0.042
    for (let i = 0; i < 3; i++) g.rail(harness, 0, 1.25 + i * 0.036, body.depth(0, 1.25 + i * 0.036) - 0.04, 0.24, 0.014, 0.006, 0.002)
    g.rail(accent, 0.02, 1.36, z + 0.002, 0.085, 0.024, 0.006, 0.003)
    g.rail(ink, -0.105, 1.335, z - 0.006, 0.055, 0.1, 0.034)
    g.tube(ink, [-0.118, 1.38, z - 0.004], [-0.14, 1.5, z + 0.04], 0.004, 6)
    for (const s of sides) {
      const at = body.depth(s * 0.12, 1.4)
      g.rail(weave, s * 0.118, 1.402, at - 0.018, 0.046, 0.066, 0.02)
      g.rail(ink, s * 0.118, 1.4, at - 0.031, 0.04, 0.03, 0.012, 0.004)
    }
  }
  backpack(g, bones, fabric, accent)
  g.bone = bones.receiver
  g.tile = metal
  if (!equipped) {
    g.rail(ink, 0.132, 1.365, -0.327, 0.071, 0.094, 0.595)
    g.rail(steel, 0.132, 1.37, -0.59, 0.076, 0.079, 0.247)
    g.rail(harness, 0.132, 1.444, -0.293, 0.061, 0.071, 0.138)
    g.tube(ink, [0.132, 1.36, -0.65], [0.132, 1.36, -0.85], 0.021)
    g.tube(steel, [0.132, 1.36, -0.78], [0.132, 1.36, -0.87], 0.026)
    g.bone = bones.magazine
    g.rail(ink, 0.132, 1.253, -0.369, 0.047, 0.171, 0.087)
    g.rail(steel, 0.132, 1.174, -0.369, 0.051, 0.016, 0.093)
  }
  g.bone = bones.chest
}

function backpack(g, bones, fabric, accent) {
  g.bone = bones.pack
  g.tile = camo
  g.rail(fabric, 0, 1.272, 0.215, 0.3, 0.37, 0.17)
  g.rail(fabric, 0, 1.19, 0.302, 0.25, 0.18, 0.075)
  g.tile = nylon
  g.rail(harness, 0, 1.447, 0.21, 0.29, 0.06, 0.175)
  for (const s of sides) g.rail(fabric, s * 0.168, 1.2, 0.215, 0.066, 0.2, 0.11)
  if (g.distant) return
  for (const s of sides) {
    g.tube(harness, [s * 0.088, 1.47, 0.298], [s * 0.088, 1.3, 0.318], 0.009, 8)
    g.tube(harness, [s * 0.088, 1.3, 0.318], [s * 0.088, 1.09, 0.318], 0.009, 8)
    g.rail(ink, s * 0.088, 1.335, 0.322, 0.03, 0.036, 0.014, 0.004)
  }
  // Tapis roulé sous le sac, antenne et repère de couleur.
  g.tube(0x77745f, [-0.17, 1.062, 0.235], [0.17, 1.062, 0.235], 0.052, 18)
  for (const s of sides) g.tube(ink, [s * 0.09, 1.062, 0.235], [s * 0.103, 1.062, 0.235], 0.055, 18)
  g.rail(accent, 0, 1.25, 0.342, 0.09, 0.022, 0.006, 0.003)
  g.tube(ink, [-0.14, 1.4, 0.21], [-0.19, 1.79, 0.25], 0.004, 6)
}

// Gilet de sauvetage en mousse : deux pans séparés, col et sangle. Il
// distingue les passagers avant même que leur visage soit lisible.
export function lifeVest(g, body, bones) {
  const amber = 0xf0982c
  const trunk = (w) => (w.trunk - 0.55) * 0.25
  body.shell({
    color: amber,
    lift: 0.026,
    puff: 0.026,
    cover: true,
    field: ([x, y, z], n, w) =>
      Math.min(
        band(y, 1.07, 1.47),
        trunk(w),
        0.165 - Math.abs(x),
        z < 0.02 ? Math.abs(x) - 0.016 : 1,
        Math.hypot(x, z + 0.03) - 0.079,
        // Dos court : la mousse s'arrête sous les omoplates.
        z > 0 ? y - 1.25 : 1,
      ),
  })
  body.shell({ color: 0x3a3a38, lift: 0.056, field: ([x, y], n, w) => Math.min(band(y, 1.148, 1.18), trunk(w)) })
  if (g.distant) return
  g.bone = bones.chest
  g.tile = nylon
  const z = body.depth(0, 1.16) - 0.06
  g.rail(ink, 0, 1.164, z, 0.055, 0.046, 0.02)
  for (const s of sides) {
    const at = body.depth(s * 0.09, 1.36) - 0.054
    g.rail(0xe8e4d6, s * 0.09, 1.36, at, 0.072, 0.03, 0.006, 0.003)
  }
  g.tube(0xce3e27, [-0.1, 1.1, body.depth(-0.1, 1.1) - 0.05], [-0.095, 1.03, body.depth(-0.1, 1.05) - 0.035], 0.006, 8)
  g.rail(0xd44026, -0.095, 1.02, body.depth(-0.095, 1.02) - 0.035, 0.036, 0.024, 0.014, 0.005)
  g.tile = metal
  g.tube(alloy, [0.02, 1.164, z - 0.01], [0.02, 1.164, z - 0.014], 0.005, 8)
}
