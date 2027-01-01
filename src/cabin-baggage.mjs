import { Group } from 'three'
import { batch } from './world-batch.mjs'
import { cabinProfile } from './cabin-acoustics.mjs'

// Free-standing cabin-size cases, pivoted at the wheel edge. The fabric
// ribs, exposed latch, pull rod and suitcase tag travel with the shell.
export function cabinBags(parent, textures) {
  const bags = [0x697574, 0x985032].map((tone, i) => {
    const bag = new Group()
    bag.name = 'bagage-' + i
    parent.add(bag)
    const b = batch(bag, textures)
    const ink = 0x1b2024,
      metal = 0xa7abad
    b.box(0, 0.294, 0.118, 0.338, 0.497, 0.212, tone)
    b.box(0, 0.292, 0.231, 0.314, 0.412, 0.034, tone)
    for (const s of [-1, 1]) {
      b.box(s * 0.112, 0.294, 0.123, 0.022, 0.506, 0.25, ink)
      b.box(s * 0.112, 0.23, 0.25, 0.03, 0.052, 0.012, metal)
      b.box(s * 0.069, 0.637, 0.021, 0.012, 0.222, 0.011, metal)
      for (const z of [0.026, 0.213])
        b.beam(s * 0.124, 0.029, z, s * 0.154, 0.029, z, 0.058, ink, 0.058, '', true)
    }
    for (let i = -2; i <= 2; i++) b.box(i * 0.038, 0.3, 0.246, 0.018, 0.341, 0.018, tone)
    b.box(0, 0.751, 0.021, 0.163, 0.029, 0.031, ink)
    b.box(0.038, 0.615, 0.029, 0.048, 0.129, 0.007, 0xf5ebcf, 0, 0, 0.18)
    b.box(0.044, 0.592, 0.033, 0.038, 0.031, 0.003, 0xd97538, 0, 0, 0.18)
    b.flush()
    return bag
  })
  return (g) => {
    const points = cabinProfile(g).bags
    for (let j = 0; j < bags.length; j++) {
      const [x, z] = points[j],
        bag = bags[j],
        at = g?.hearing?.drops?.[j] ?? -1
      const t = at < 0 ? 0 : Math.max(0, g.phaseTime - at)
      const bounce = t > 0.32 ? Math.abs(Math.sin(29 * (t - 0.32))) * Math.exp(-11 * (t - 0.32)) * 0.151 : 0
      const body = g?.hearing?.bags?.[j]
      bag.position.set(body?.x ?? x, 0, (body?.z ?? z) - 0.118)
      bag.rotation.order = 'YXZ'
      bag.rotation.y = body?.yaw ?? 0
      bag.rotation.x = -Math.PI * 0.5 * Math.min(1, t / 0.32) ** 1.62 + bounce
    }
  }
}
