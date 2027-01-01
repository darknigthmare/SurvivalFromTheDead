import * as T from 'three'
import { batch } from './world-batch.mjs'
import { trailSide } from './manhattan-journal.mjs'
import { rooms } from './manhattan-layout.mjs'
import { board, furnishHall, palettes } from './manhattan-decor.mjs'

const ink = 0x1b2122,
  steel = 0x747b78
function gate(parent, maps, x, z, turn, code, name) {
  const frame = new T.Group()
  frame.position.set(x, 0, z)
  frame.rotation.y = turn
  parent.add(frame)
  const b = batch(frame, maps)
  b.box(0, 1.43, 0, 3.54, 2.86, 0.12, ink)
  for (const s of [-1, 1]) {
    b.box(s * 1.77, 1.466, 0.11, 0.147, 2.93, 0.23, steel)
    b.box(s * 1.47, 0.055, 0.99, 0.17, 0.033, 1.98, 0xffd99d, 0, 0, 0, 'lit')
    b.box(s * 1.79, 1.71, 0.25, 0.105, 0.52, 0.095, 0xde8e37, 0, 0, 0, 'lit')
  }
  b.box(0, 2.915, 0.111, 3.68, 0.16, 0.24, steel)
  const sign = board(
    frame,
    code,
    name,
    code === 'Y' ? 'LIGNE  /  L' : 'SORTIE  /  EXIT',
    code === 'Y' ? 0x65593e : 0x29544b,
    3.1,
  )
  sign.position.set(0, 3.44, 0.204)
  b.flush()
  const leaves = []
  for (const s of [-1, 1]) {
    const leaf = new T.Group()
    frame.add(leaf)
    const door = batch(leaf, maps)
    door.box(0, 1.412, 0.105, 1.704, 2.756, 0.11, code === 'Y' ? 0x9ca5a5 : 0x344c49, 0, 0, 0, 'steel')
    door.box(0, 1.888, 0.186, 0.94, 1.07, 0.042, ink)
    door.box(0, 1.884, 0.21, 0.82, 0.946, 0.029, code === 'Y' ? 0xeac88c : 0x608480, 0, 0, 0, 'lit')
    door.box(0, 1.148, 0.205, 1.1, 0.106, 0.13, steel)
    door.box(0, 0.32, 0.183, 1.704, 0.41, 0.028, steel)
    door.flush()
    leaves.push({ s, leaf })
  }
  return (g) => {
    const step = code === 'Y' ? g.extraction : g.manhattan.passage
    const t = step?.exit.code === code ? Math.min(1, step.progress * 1.6) : 0
    for (const { s, leaf } of leaves) leaf.position.x = s * (0.875 + 1.6 * (t * t * (3 - 2 * t)))
  }
}
function train(parent, maps) {
  const body = new T.Group()
  body.position.z = -15.82
  parent.add(body)
  const b = batch(body, maps)
  for (let i = 0; i < 15; i++) {
    const x = (i - 7) * 2.65
    if (Math.abs(x - 11) < 2.05) continue
    b.box(x, 1.47, 0, 2.644, 2.89, 0.178, 0xb3b4ad, 0, 0, 0, 'steel')
    for (let n = 0; n < 6; n++) b.box(x, 0.22 + 0.12 * n, 0.108, 2.62, 0.048, 0.035, steel)
    b.box(x, 1.844, 0.121, 2.166, 1.19, 0.076, ink)
    b.box(x, 1.844, 0.172, 2.011, 1.044, 0.058, 0xd1b889, 0, 0, 0, 'lit')
    b.box(x, 1.851, 0.212, 0.046, 1.06, 0.038, steel)
    b.box(x, 1.321, 0.205, 1.996, 0.12, 0.049, 0x985e31)
    b.box(x, 2.666, 0.099, 2.65, 0.17, 0.063, 0x164460)
  }
  b.box(0, 2.992, 0, 40, 0.27, 0.47, steel)
  b.flush()
  const open = gate(body, maps, 11, 0.02, 0, 'Y', 'TRAIN')
  return (g) => {
    open(g)
    const arrived = g.earth.recovered.includes('C')
    const t = arrived ? Math.min(1, Math.max(0, (g.time - g.manhattan.trainAt) / 3.2)) : 0
    body.position.x = -42 * (1 - t) * (1 - t)
    body.visible = t > 0
  }
}
function hall(parent, maps, room, economy, door) {
  const group = new T.Group()
  parent.add(group)
  const color = palettes[room]
  furnishHall(group, maps, room, economy, door)
  const updates = [
    gate(group, maps, 0, 15.87, Math.PI, '0', 'RUE'),
    gate(group, maps, -19.87, 2, Math.PI / 2, '1', 'OUEST'),
    gate(group, maps, 19.87, 2, -Math.PI / 2, '2', 'EST'),
  ]
  if (room === 'station') {
    updates.push(train(group, maps))
    const panel = board(group, 'Y', 'SECOURS', 'RÉARMER C', 0x2d4556, 3.1)
    panel.position.set(11, 2.38, -15.936)
    updates.push((g) => {
      panel.visible = !g.earth.recovered.includes('C')
    })
  }
  const lamp = new T.PointLight(0xff6d31, 0, 10, 1.5)
  const beacon = new T.Mesh(new T.SphereGeometry(0.113, 10, 7), new T.MeshBasicMaterial({ color: 0xff9d36 }))
  const { point: p, code } = rooms[room]
  lamp.position.set(p.x, 2.17, p.z)
  beacon.position.set(p.x, 2.054, p.z - 1.42)
  group.add(lamp, beacon)
  const b = batch(group, maps)
  b.pipe(p.x, 1.94, p.z - 1.42, 0.197, 0.102, ink)
  b.flush()
  group.add(new T.HemisphereLight(color.warm, 0x807970, 1.38))
  const key = new T.DirectionalLight(color.warm, 0.87)
  key.position.set(3, 8, 7)
  group.add(key)
  for (const X of economy ? [0] : [-9, 9]) {
    const light = new T.PointLight(color.light, room === 'tower' ? 52 : 43, 16, 1.68)
    light.position.set(X, 3.41, 4)
    group.add(light)
  }
  const spots = []
  for (let i = 0; i < 16; i++) {
    const led = new T.Mesh(new T.BoxGeometry(0.078, 0.05, 0.036), new T.MeshBasicMaterial())
    led.position.set(p.x + (i - 7.5) * 0.097, 2.185, p.z - 1.492)
    spots.push(led)
    group.add(led)
  }
  return {
    group,
    update(g) {
      for (const step of updates) step(g)
      const done = g.earth.recovered.includes(code)
      const progress = done ? 1 : (g.manhattan.task?.progress ?? 0)
      const alarm = g.time < g.manhattan.alarm
      const light = alarm ? 0xff5322 : done ? 0x87ffc1 : 0xffb040
      const phase = 0.5 + 0.5 * Math.sin(g.time * 3.1)
      lamp.color.setHex(light)
      lamp.intensity = alarm ? 17 + 9 * phase : done ? 4 : 8 + 4 * phase
      beacon.material.color.setHex(light)
      for (const [i, v] of spots.entries()) v.material.color.setHex(i / 16 < progress ? 0x8bffbd : 0x152524)
    },
  }
}
function outside(parent, g) {
  const group = new T.Group()
  parent.add(group)
  const panels = g.earth.posts.map((p) => {
    const mesh = board(
      group,
      p.code,
      p.name.toUpperCase(),
      p.site ? 'REMNANTS  /  ' + p.site : p.code === 'X' ? 'SORTIE  /  8 S' : 'ENTRÉE  /  GROUPÉE',
      p.site ? 0x175543 : 0x7d4428,
      3.1,
    )
    mesh.position.set(p.x, 2.53, p.z)
    return mesh
  })
  return {
    group,
    update(g) {
      for (const [i, v] of panels.entries()) {
        const post = g.earth.posts[i]
        v.rotation.y = Math.atan2(g.player.x - post.x, g.player.z - post.z)
        const dx = Math.cos(v.rotation.y),
          dz = -Math.sin(v.rotation.y)
        const X = post.x - 0.22 * dz,
          Z = post.z + 0.22 * dx
        // Les bornes A et B longent une façade. Faire coulisser le panneau
        // sur son support pour que le bord gauche demeure lisible.
        let shift = 0
        for (const s of [-1, 1]) {
          for (let i = 1; i <= 13; i++) {
            const side = shift + s * 0.12 * i
            if (g.baseSpace.solid(X + dx * side, Z + dz * side, 0.07, 2.1)) {
              shift -= s * (14 - i) * 0.12
              break
            }
          }
        }
        v.position.set(X + dx * shift, 2.53, Z + dz * shift)
      }
    },
  }
}

export function createManhattan(scene, maps, economy) {
  const root = new T.Group()
  scene.add(root)
  const layouts = new Map()
  const show = (g, district) => {
    const key = g?.manhattan?.room
    root.visible = !!key
    if (!key) return
    if (district) district.visible = key === 'street'
    const side = trailSide(g.manhattan)
    const id = key + (key === 'street' ? g.earth.posts.map((p) => p.door || 0).join('') : side)
    if (!layouts.has(id))
      layouts.set(id, key === 'street' ? outside(root, g) : hall(root, maps, key, economy, side))
    for (const [k, s] of layouts) s.group.visible = k === id
    layouts.get(id).update(g)
  }
  show.release = (parent) => parent.add(root)
  return show
}
