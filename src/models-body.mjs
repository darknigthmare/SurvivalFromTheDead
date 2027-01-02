import { Figure, bodyOf, matter } from './models-human.mjs'
import { kinds } from './humans.mjs'
import { equipment } from './models-fieldkit.mjs'
import { fighter, lifeVest } from './models-clothing.mjs'
import { Surface, metal } from './models-surface.mjs'

const sides = [-1, 1]

// Squelette du jeu : positions absolues de la pose de liaison, en mètres.
// Les animations, la chute, les contacts et les armes en dépendent.
function skeleton(g, kind, armed) {
  const human = kind === 'player' || kind === 'rival'
  const root = g.joint('root', null, 0, 0, 0)
  const hips = g.joint('hips', root, 0, 0.87, 0)
  for (const s of sides) {
    const thigh = g.joint('leg' + s, hips, s * 0.091, 0.869, 0)
    const knee = g.joint('knee' + s, thigh, s * 0.091, 0.465, -0.041)
    g.joint('ankle' + s, knee, s * 0.091, 0.117, 0.006)
  }
  const chest = g.joint('chest', hips, 0, 1.009, 0)
  let plates
  if (human) {
    g.joint('pack', chest, 0, 1.34, 0.154)
    const receiver = g.joint('receiver', chest, 0.132, 1.3, -0.252)
    g.joint('magazine', receiver, 0.132, 1.326, -0.369)
  }
  if (kind === 'armored') plates = g.joint('plates', chest, -0.141, 1.376, -0.169)
  const head = g.joint('head', chest, 0, 1.538, -0.051)
  g.joint('jaw', head, 0, 1.601, -0.065)
  for (const s of sides) {
    g.joint('brow' + s, head, s * 0.031, 1.654, -0.144)
    g.joint('cheek' + s, head, s * 0.029, 1.581, -0.14)
    g.joint('lid' + s, head, s * 0.033, 1.649, -0.135)
  }
  for (const s of sides) {
    const arm = g.joint('arm' + s, chest, s * 0.2, 1.379, 0)
    const elbow = g.joint(
      'elbow' + s,
      arm,
      ...(armed ? (s < 0 ? [-0.132, 1.157, -0.285] : [0.276, 1.115, -0.116]) : [s * 0.257, 1.065, 0.026]),
    )
    g.joint(
      'hand' + s,
      elbow,
      ...(armed ? (s < 0 ? [0.102, 1.312, -0.521] : [0.129, 1.257, -0.254]) : [s * 0.255, 0.798, -0.102]),
    )
  }
  const names = Object.fromEntries(g.joints.map((j, i) => [j.name, i]))
  return { ...names, plates }
}

// Habillage du corps cuit : couleur de chaque sommet, et matière quand une
// cagoule ou des gants remplacent la peau.
function dress(kind, v) {
  const uniform = [0xcfbfa1, 0xa9b196, 0x8f8b80, 0xb7a58f][v & 3]
  if (kind === 'player' || kind === 'rival')
    return (part, x, y) => {
      if (part === kinds.face) return [0x8d8672, matter.knit]
      if (part === kinds.skin) return [y > 1.4 ? 0x8d8672 : 0x6b6455, matter.knit]
      if (part === kinds.top || part === kinds.bottom) return uniform
      return part === kinds.shoe ? 0x8a8177 : 0xffffff
    }
  if (kind === 'armored')
    return (part) => (part === kinds.top || part === kinds.bottom ? 0x6f7782 : 0xffffff)
  if (kind === 'nocturnal') return (part) => (part === kinds.bottom ? 0x8a9298 : 0xf2f6ff)
  if (kind === 'brute') return (part) => (part === kinds.bottom || part === kinds.top ? 0xd2c4ae : 0xffffff)
  return null
}

export function rig(kind, serial = 0, distant = false, equipped = false, airborne = false) {
  const g = new Surface()
  g.distant = distant
  g.figure = true
  const human = kind === 'player' || kind === 'rival'
  const bones = skeleton(g, kind, human && !airborne)
  const figure = new Figure(bodyOf(kind, serial), distant, g.joints, human && !airborne)
  figure.body(dress(kind, serial))
  g.bone = bones.chest
  g.tile = metal
  if (human) fighter(g, figure, bones, { kind, v: serial & 3, equipped })
  if (kind === 'passenger') lifeVest(g, figure, bones)
  equipment(g, figure, bones, kind)
  return figure.merge(g.vertices.length ? g.build() : null)
}
