// Tenues du port. Chaque rôle se reconnaît à sa silhouette et à sa couleur,
// de près comme de loin : les équipements sont découpés dans la surface du
// corps, puis complétés par quelques pièces rigides.
import { matter } from './models-human.mjs'
import { kinds } from './humans.mjs'
import { band, dome } from './models-clothing.mjs'
import { metal, nylon } from './models-surface.mjs'

const sides = [-1, 1]
const coal = 0x333539,
  slate = 0x65727f,
  nickel = 0xb6b8ad,
  chalk = 0xe6e1d3,
  rescue = 0xee8f33
const trunk = (w, k = 0.6) => (w.trunk - k) * 0.22

// Largeur des épaules par rôle. Le corps cuit porte déjà sa carrure.
export const identities = {
  screamer: { width: 0.97 },
  armored: { width: 1.06 },
  sleeper: { width: 0.99 },
  nocturnal: { width: 0.95 },
  climber: { width: 0.97 },
}

// Sangle : tranche du corps comprise entre deux plans parallèles.
const strap = (a, normal, width) => {
  const l = Math.hypot(...normal)
  return (p) => width - Math.abs(((p[0] - a[0]) * normal[0] + (p[1] - a[1]) * normal[1] + (p[2] - a[2]) * normal[2]) / l)
}
// Fraction le long d'un segment, pour les manchons de bras et de jambe.
function limb(g, bones, from, to) {
  const a = g.joints[bones[from]],
    b = g.joints[bones[to]]
  const d = [b.x - a.x, b.y - a.y, b.z - a.z],
    l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2
  return ([x, y, z]) => ((x - a.x) * d[0] + (y - a.y) * d[1] + (z - a.z) * d[2]) / l
}

// Gilet haute visibilité ouvert, bandes claires et radio de secours.
function rescuer(g, body, bones) {
  const open = ([x, y, z], n, w) =>
    Math.min(band(y, 0.985, 1.45), trunk(w), 0.19 - Math.abs(x), z < 0 ? Math.abs(x) - 0.03 : 1, Math.hypot(x, z + 0.02) - 0.072)
  body.shell({ color: rescue, lift: 0.013, puff: 0.006, field: open })
  body.shell({ color: chalk, lift: 0.022, field: (p, n, w) => Math.min(open(p, n, w), band(p[1], 1.085, 1.127)) })
  body.shell({
    color: chalk,
    lift: 0.022,
    field: (p, n, w) => Math.min(open(p, n, w), band(Math.abs(p[0]), 0.088, 0.117), p[1] - 1.127),
  })
  if (g.distant) return
  const z = body.depth(-0.1, 1.33) - 0.04
  g.tile = metal
  g.rail(coal, -0.1, 1.32, z, 0.052, 0.1, 0.034)
  g.tube(coal, [-0.117, 1.365, z], [-0.125, 1.48, z + 0.01], 0.004, 6)
  for (let i = 0; i < 4; i++) g.rail(nickel, -0.1, 1.3 + i * 0.011, z - 0.018, 0.034, 0.003, 0.003, 0.001)
}

// Tenue anti-émeute. La coque avant a son propre os : elle se décroche.
// Les zones suivent combat-armor : casque, plaque avant, plaque arrière.
function riot(g, body, bones) {
  body.shell({ color: 0x3b4046, lift: 0.012, puff: 0.008, cover: true, field: ([x, y, z], n, w) => Math.min(band(y, 0.99, 1.46), trunk(w, 0.4)) })
  const plate = (sign, y0, y1, width) => ([x, y], n) =>
    Math.min(width - Math.abs(x), band(y, y0, y1), (sign * n[2] - 0.12) * 0.25)
  body.shell({ color: slate, kind: matter.metal, lift: 0.036, puff: 0.014, bone: bones.plates, field: plate(-1, 1.185, 1.425, 0.16) })
  for (let i = 0; i < 3; i++)
    body.shell({
      color: 0x59646f,
      kind: matter.metal,
      lift: 0.03 + i * 0.003,
      bone: bones.plates,
      field: plate(-1, 1.01 + i * 0.056, 1.062 + i * 0.056, 0.15),
    })
  for (let i = 0; i < 4; i++)
    body.shell({
      color: i % 2 ? 0x59646f : slate,
      kind: matter.metal,
      lift: 0.03 + i * 0.003,
      field: plate(1, 1.05 + i * 0.09, 1.138 + i * 0.09, 0.155),
    })
  for (const s of sides) {
    const upper = limb(g, bones, 'arm' + s, 'elbow' + s),
      fore = limb(g, bones, 'elbow' + s, 'hand' + s),
      shin = limb(g, bones, 'knee' + s, 'ankle' + s),
      thigh = limb(g, bones, 'leg' + s, 'knee' + s)
    const mine = (p) => (p[0] * s > 0 ? 1 : -1)
    const guard = (color, lift, field) => body.shell({ color, kind: matter.metal, lift, puff: 0.008, field: (p, n, w) => Math.min(mine(p), field(p, n, w)) })
    guard(slate, 0.022, (p, n, w) => Math.min(band(upper(p), -0.2, 0.36) * 0.3, (w.arm - 0.3) * 0.2, n[0] * s + 0.35))
    guard(0x59646f, 0.017, (p, n, w) => Math.min(band(upper(p), 0.4, 0.66) * 0.3, (w.arm - 0.6) * 0.2, n[0] * s + 0.4))
    guard(slate, 0.014, (p, n, w) => Math.min(band(fore(p), 0.1, 0.84) * 0.25, (w.arm - 0.5) * 0.2, n[0] * s + n[2] * 0.3 + 0.45))
    guard(slate, 0.018, (p, n, w) => Math.min(band(shin(p), 0.1, 0.86) * 0.35, (w.leg - 0.5) * 0.2, -n[2] - 0.1))
    guard(0x59646f, 0.026, (p, n, w) => Math.min(band(shin(p), -0.16, 0.13) * 0.35, -n[2] - 0.15))
    guard(0x59646f, 0.016, (p, n, w) => Math.min(band(thigh(p), 0.22, 0.72) * 0.4, (w.leg - 0.6) * 0.2, -n[2] - 0.1))
  }
  body.hide((part, x, y) => (part === kinds.face || part === kinds.hair) && y > 1.725)
  g.bone = bones.head
  // Visière brisée relevée : le visage reste exposé et vulnérable.
  dome(g, 0x77828c, { rx: 0.121, rz: 0.147, ry: 0.13, tile: metal, rim: (f) => (f > 0.35 ? 1.694 : 1.6 - 0.02 * f) })
  if (g.distant) return
  g.tile = nylon
  for (const s of sides) {
    g.tube(coal, [s * 0.1, 1.62, -0.06], [s * 0.056, 1.53, -0.1], 0.006, 6)
    g.tile = metal
    g.tube(nickel, [s * 0.118, 1.7, -0.06], [s * 0.132, 1.7, -0.06], 0.014, 12)
    g.tile = nylon
  }
  g.tile = metal
  const shard = [-0.095, -0.06, -0.022, 0.015, 0.05, 0.095]
  for (let i = 1; i < shard.length; i++) {
    const at = (x, h) => [x, 1.752 + h, -0.062 - 0.142 * Math.sqrt(Math.max(0.05, 1 - (x / 0.13) ** 2)) - h * 0.25]
    const low = [0.03, 0.062, 0.04, 0.07, 0.048, 0.033]
    g.face(0x90a2aa, at(shard[i - 1], 0), at(shard[i - 1], low[i - 1]), at(shard[i], low[i]), at(shard[i], 0))
  }
}

// Docker massif : plaques de tôle sanglées sur la salopette et casque lourd.
function docker(g, body, bones) {
  const field = (sign, y0, y1, w) => ([x, y], n) => Math.min(w - Math.abs(x), band(y, y0, y1), (sign * n[2] - 0.1) * 0.25)
  for (const sign of sides) {
    body.shell({ color: 0x7d6650, kind: matter.metal, lift: 0.03, puff: 0.016, field: field(sign, 1.03, 1.4, 0.165) })
    body.shell({ color: 0x4c4a48, lift: 0.05, field: field(sign, 1.3, 1.335, 0.165) })
    body.shell({ color: 0x4c4a48, lift: 0.05, field: field(sign, 1.1, 1.135, 0.165) })
  }
  body.shell({ color: 0x4a4038, lift: 0.016, field: ([x, y, z], n, w) => Math.min(band(y, 1.02, 1.44), trunk(w), 0.2 - Math.abs(x), band(Math.abs(x), 0.06, 0.13)) })
  for (const s of sides) {
    const fore = limb(g, bones, 'elbow' + s, 'hand' + s)
    body.shell({ color: 0x6b5a48, lift: 0.01, on: [kinds.skin], field: (p, n, w) => Math.min(p[0] * s, (w.arm - 0.2) * 0.2, band(fore(p), 0.55, 1.02) * 0.25) })
  }
  body.hide((part, x, y) => (part === kinds.face || part === kinds.hair) && y > 1.725)
  g.bone = bones.head
  dome(g, 0xb28a34, { rx: 0.122, rz: 0.15, ry: 0.118, y: 1.7, tile: metal, rim: (f) => 1.69 - 0.012 * Math.abs(f) })
  if (g.distant) return
  g.tile = metal
  g.rail(0x8f6f2c, 0, 1.7, -0.2, 0.15, 0.012, 0.07)
  g.rail(0x8f6f2c, 0, 1.816, -0.045, 0.03, 0.016, 0.2)
  g.tile = nylon
  for (const s of sides) g.tube(coal, [s * 0.1, 1.68, -0.06], [s * 0.045, 1.517, -0.1], 0.006, 6)
}

function climber(g, body, bones) {
  const band_ = (color, lift, plane, limit) => body.shell({ color, lift, field: (p, n, w) => Math.min(plane(p), limit(p, n, w)) })
  for (const s of sides) {
    const over = (p, n, w) => Math.min(trunk(w, 0.5), p[1] - 0.95)
    band_(coal, 0.009, strap([s * 0.105, 1.3, 0], [1, s * 0.12, 0], 0.016), (p, n, w) => Math.min(over(p, n, w), p[0] * s))
    const thigh = limb(g, bones, 'leg' + s, 'knee' + s)
    body.shell({ color: coal, lift: 0.009, field: (p, n, w) => Math.min(p[0] * s, band(thigh(p), 0.2, 0.3) * 0.4) })
    const fore = limb(g, bones, 'elbow' + s, 'hand' + s)
    body.shell({ color: chalk, lift: 0.006, field: (p, n, w) => Math.min(p[0] * s, (w.arm - 0.4) * 0.2, band(fore(p), 0.6, 0.95) * 0.25) })
  }
  band_(rescue, 0.012, strap([0, 1.26, 0], [0.5, 1, 0], 0.013), (p, n, w) => Math.min(trunk(w, 0.5), 1.42 - p[1]))
  body.shell({ color: 0x50483c, lift: 0.014, puff: 0.005, field: ([, y], n, w) => Math.min(band(y, 0.945, 1.0), (w.trunk + w.leg - 0.6) * 0.2) })
  // Corde de rappel lovée dans le dos.
  g.bone = bones.chest
  g.tile = nylon
  const back = body.depth(0, 1.25, 1) + 0.03
  const sections = g.distant ? 8 : 15
  for (let j = 0; j < (g.distant ? 1 : 3); j++) {
    const at = (i) => {
      const a = (2 * Math.PI * i) / sections
      return [0.02 + (0.115 + 0.006 * j) * Math.sin(a), 1.235 + (0.175 - 0.008 * j) * Math.cos(a), back + j * 0.017]
    }
    for (let i = 0; i < sections; i++) g.tube(j === 1 ? 0x774524 : 0xcd7133, at(i), at(i + 1), 0.011, 5)
  }
  if (!g.distant) {
    g.tile = metal
    for (const x of [-0.12, -0.08]) {
      const z = body.depth(x, 0.96) - 0.022
      for (const [a, b] of [
        [[0, 0], [0.013, -0.075]],
        [[0.013, -0.075], [0.03, -0.02]],
        [[0.03, -0.02], [0, 0]],
      ])
        g.tube(nickel, [x + a[0], 0.97 + a[1], z], [x + b[0], 0.97 + b[1], z], 0.004, 7)
    }
  }
  body.hide((part, x, y) => (part === kinds.face || part === kinds.hair) && y > 1.725)
  g.bone = bones.head
  dome(g, rescue, { tile: metal, rim: (f) => 1.692 - 0.02 * Math.max(0, -f) })
  if (g.distant) return
  g.tile = nylon
  g.rail(coal, 0, 1.712, -0.186, 0.055, 0.036, 0.024)
  g.tile = metal
  g.tube(nickel, [0, 1.712, -0.197], [0, 1.712, -0.206], 0.013, 12)
  g.tile = nylon
  for (const s of sides) g.tube(coal, [s * 0.095, 1.684, -0.05], [s * 0.05, 1.522, -0.1], 0.005, 6)
}

// Ciré sombre à capuche. Le visage pâle reste seul visible dans l'ombre.
function rainShell(g, body, bones) {
  const tone = 0x41535a
  body.shell({
    color: tone,
    lift: 0.016,
    puff: 0.012,
    cover: true,
    field: ([x, y, z], n, w) => Math.min(y - 0.79 - 0.012 * Math.sin(x * 40), 1.475 - y, (w.trunk + w.arm + (y > 0.79 ? w.leg : 0) - 0.3) * 0.2),
  })
  body.shell({ color: 0x8b9a8f, lift: 0.031, field: ([x, y], n, w) => Math.min(band(y, 1.13, 1.15), trunk(w)) })
  body.hide((part, x, y) => (part === kinds.face || part === kinds.hair) && y > 1.725)
  g.bone = bones.head
  g.tile = nylon
  g.sweep(
    tone,
    [0, 0.07, 0.18, 0.3, 0.42, 0.54, 0.66, 0.77, 0.86, 0.93, 0.98, 1],
    g.distant ? 11 : 30,
    (t, u) => {
      const a = Math.PI * 2 * (u - 0.5),
        f = Math.cos(a),
        wave = Math.sin(a * 5 + t * 4)
      const low = 1.445 + 0.25 * Math.max(0, f) ** 0.6
      const y = low + (1.812 - low) * t + 0.003 * wave
      const fall = Math.max(0, y - 1.665) / 0.15
      const r = Math.sqrt(Math.max(0.01, 1 - fall * fall)) + 0.016 * wave * (1 - t)
      const p = [Math.sin(a) * (0.138 - 0.014 * t) * r, y, -0.038 - (0.148 + 0.012 * f) * f * r]
      p.uv = [Math.abs(((u * 3) % 2) - 1), 1 - t]
      p.shade = 0.7 + 0.2 * t + 0.08 * wave
      return p
    },
    false,
  )
}

// Bandages d'hôpital du dormeur, enroulés sur le torse, le bras et la tête.
function bandage(g, body, bones) {
  const wrap = (y, slope) => strap([0, y, 0], [slope, 1, 0.1], 0.021)
  for (const [i, [y, slope]] of [
    [1.1, 0.16],
    [1.165, -0.2],
    [1.23, 0.24],
    [1.31, -0.42],
  ].entries()) {
    const plane = wrap(y, slope)
    body.shell({ color: i % 2 ? 0xd2c9b2 : chalk, kind: matter.knit, lift: 0.006 + i * 0.0015, field: (p, n, w) => Math.min(plane(p), trunk(w, 0.5)) })
  }
  const fore = limb(g, bones, 'elbow1', 'hand1')
  for (let i = 0; i < 4; i++)
    body.shell({
      color: i % 2 ? 0xd2c9b2 : chalk,
      kind: matter.knit,
      lift: 0.005 + (i % 2) * 0.002,
      on: [kinds.top, kinds.skin],
      field: (p, n, w) => Math.min(p[0], (w.arm - 0.4) * 0.2, band(fore(p) + n[2] * 0.02, 0.08 + i * 0.2, 0.3 + i * 0.2) * 0.25),
    })
  const head = strap([0, 1.69, -0.05], [0.16, 1, 0.22], 0.019)
  body.shell({ color: chalk, kind: matter.knit, lift: 0.006, on: [kinds.face, kinds.hair], field: (p) => Math.min(head(p), 1) })
}

export function equipment(g, body, bones, kind) {
  g.bone = bones.chest
  if (kind === 'screamer') rescuer(g, body, bones)
  if (kind === 'armored') riot(g, body, bones)
  if (kind === 'climber') climber(g, body, bones)
  if (kind === 'nocturnal') rainShell(g, body, bones)
  if (kind === 'sleeper') bandage(g, body, bones)
  if (kind === 'brute') docker(g, body, bones)
}
