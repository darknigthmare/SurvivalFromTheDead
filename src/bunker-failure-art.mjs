import * as T from 'three'
import { batch } from './world-batch.mjs'
import { randomSource } from './world-art.mjs'
import { prepareVault } from './bunker-decor.mjs'

// Les travées sont assemblées à l'endroit. Le tablier se détache, emporte
// ses renforts puis tombe sur les décombres physiques à la fin de la chute.
export function createFailure(parent, textures, defs) {
  if (defs[0]?.outdoor) void prepareVault()
  const all = defs.map(({ x, z, w, d, vertical, outdoor }, i) => {
    const root = new T.Group()
    root.position.set(x, 0, z)
    parent.add(root)
    const rand = randomSource(106 + i)
    const h = outdoor ? 3.77 : 3.7
    const frame = new T.Group(),
      rubble = new T.Group(),
      beacon = new T.Group()
    root.add(frame, rubble, beacon)
    const b = batch(frame, textures),
      r = batch(rubble, textures),
      blink = batch(beacon, textures)
    b.box(0, 0, 0, w, 0.45, d, 0x959787, 0, 0, 0, 'rough')
    for (const t of [-1, 1]) {
      for (const y of [-0.25, 0.25]) b.box(0, y, t * (d * 0.5 - 0.09), w, 0.074, 0.21, 0x583f33)
      b.box(t * (w * 0.5 - 0.12), -0.281, 0, 0.24, 0.093, d, 0x283339)
      b.wall(0, -0.076, t * (d / 2 + 0.011), w, 0.24, t === 1 ? 0 : Math.PI, 0xf5c794, 'caution', w * 1.6, 1)
      b.wall(t * (w / 2 + 0.011), -0.076, 0, d, 0.24, (Math.PI * t) / 2, 0xf5c794, 'caution', d * 1.6, 1)
      const ax = vertical ? 0 : (w * 0.5 - 0.15) * t,
        az = vertical ? (d * 0.5 - 0.15) * t : 0
      blink.box(ax, -0.355, az, vertical ? 1.7 : 0.17, 0.094, vertical ? 0.17 : 1.7, 0xff3e19, 0, 0, 0, 'lit')
      b.box(ax, -0.316, az, vertical ? 1.88 : 0.22, 0.057, vertical ? 0.22 : 1.88, 0x202527)
    }
    for (let j = 0; j < 4; j++) b.box(((j - 1.5) * w) / 4, -0.23, 0, 0.13, 0.12, d, 0x353838)
    const posts = [-1, 1].map((side) => {
      const pole = new T.Group()
      pole.position.set(
        vertical || outdoor ? side * (w * 0.5 - 0.63) : 0,
        0,
        outdoor ? d / 2 - 0.6 : vertical ? 0 : side * (d / 2 - 0.63),
      )
      root.add(pole)
      const q = batch(pole, textures)
      q.box(0, h * 0.5, 0, 0.57, h, 0.57, 0xac7b45, 0, 0, 0, 'rough')
      for (const t of [-1, 1]) {
        q.wall(0, 1.52, t * 0.29, 0.567, 1.7, t === 1 ? 0 : Math.PI, 0xffedcd, 'caution', 1, 5.9)
        q.wall(t * 0.29, 1.52, 0, 0.567, 1.7, (Math.PI * t) / 2, 0xffedcd, 'caution', 1, 5.9)
        for (const y of [0.12, 0.64, 2.4, h - 0.2]) {
          q.box(0, y, 0, 0.619, 0.099, 0.619, 0x4f4b44)
          for (const u of [-1, 1]) q.box(t * 0.21, y, u * 0.21, 0.074, 0.044, 0.23, 0xd1bb93)
        }
        for (const u of [-1, 1]) {
          q.box(t * 0.274, h / 2, u * 0.274, 0.092, h, 0.08, 0x463d34)
          q.beam(0, h - 0.95, 0, t * 0.84, h - 0.19, u * 0.31, 0.088, 0x474440)
        }
      }
      q.flush()
      return pole
    })
    // Le noyau est opaque à hauteur de tête, même derrière les éclats.
    r.box(0, 0.92, 0, w - 0.21, 1.83, d - 0.21, 0x6a6b63, 0, 0, 0, 'rough')
    for (let j = 0; j < 114; j++) {
      const side = rand() < 0.5 ? 1 : -1,
        along = rand() < 0.5
      const u = along ? (w / 2 - 0.26) * side : (rand() - 0.5) * (w - 0.51)
      const v = along ? (rand() - 0.5) * (d - 0.51) : (d / 2 - 0.26) * side
      const y = rand() * 1.8
      const scale = 0.29 + rand() * 0.77
      r.box(
        u,
        y,
        v,
        scale,
        0.17 + rand() * 0.49,
        0.67 * scale,
        rand() < 0.21 ? 0x605144 : rand() < 0.6 ? 0xa9a59b : 0x545754,
        rand() * 3,
        rand() - 0.5,
        rand() - 0.52,
        'rough',
      )
      if (j % 5 === 0)
        r.beam(
          u,
          0.59,
          v,
          u + rand() - 0.5,
          1.56 + rand() * 0.97,
          v + rand() - 0.5,
          0.026,
          0x553928,
          0.026,
          '',
          true,
        )
    }
    for (const set of [b, r, blink]) set.flush()
    return (g, settings) => {
      const s = g.slabs?.[i]
      root.visible =
        !!s && s.key === defs[i].key && Math.hypot(g.player.x - x, g.player.z - z) < (outdoor ? 180 : 72)
      if (!root.visible) return
      const unstable = s.start != null
      beacon.visible =
        !s.fallen &&
        (unstable || !!s.cracked) &&
        (!settings?.flashes || Math.sin(g.time * (unstable ? 8 : 3)) > 0)
      for (const [k, p] of posts.entries()) p.visible = !!s.support[k].hp
      const tremble = unstable && settings?.motion && !s.fallen ? 0.011 * Math.cos(g.time * 32) : 0
      frame.position.y = h + 0.16 - (h - 1.88) * s.drop + tremble
      frame.rotation.z = tremble + (s.cracked ? 0.012 : 0) + 0.075 * s.drop
      frame.rotation.x = -0.044 * s.drop
      beacon.position.y = frame.position.y
      rubble.visible = s.drop > 0.36
      if (rubble.visible) rubble.scale.y = (s.drop - 0.36) / 0.64
    }
  })
  return (g, settings) => {
    for (const update of all) update(g, settings)
  }
}
