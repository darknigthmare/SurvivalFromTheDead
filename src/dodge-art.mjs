import * as T from 'three'
import { strikes } from './infected-attack.mjs'
import { infected } from './infected.mjs'
import { batch } from './world-batch.mjs'
import { paint } from './world-art.mjs'

export function drillFloor(parent, maps) {
  maps.drill = paint(512, 184, (c) => {
    c.fillStyle = '#13242d'
    c.fillRect(0, 0, 512, 184)
    c.fillStyle = '#fcba65'
    c.fillRect(0, 0, 20, 184)
    c.font = '700 36px sans-serif'
    c.fillText('08    /   REFUGE', 43, 62)
    c.fillStyle = '#f0ece0'
    c.font = '800 79px sans-serif'
    c.fillText('ESQUIVE', 37, 148, 446)
  })
  const panel = new T.Group()
  const b = batch(panel, { ...maps, labels: maps.drill })
  b.box(4.4, 1.19, 2.95, 0.87, 0.435, 0.84, 0x26373e)
  b.wall(3.96, 1.19, 2.95, 0.86, 0.335, -Math.PI / 2, 0xffffff, 'labels')
  b.wall(4.4, 1.19, 3.376, 0.85, 0.335, 0, 0xffffff, 'labels')
  b.flush()
  const lane = new T.Group(),
    zones = new T.Group()
  parent.add(lane, panel)
  lane.add(zones)
  const mark = batch(lane, maps)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 16; i++)
      mark.box(3.18 * s, 0.018, 4.4 - i * 0.49, 0.105, 0.015, 0.29, 0xf5c15d, 0, 0, 0, 'lit')
    for (let i = -5; i <= 5; i++)
      mark.box(i * 0.59, 0.018, 0.8 + 3.89 * s, 0.43, 0.015, 0.08, 0xffd686, 0, 0, 0, 'lit')
    mark.box(s * 0.55, 0.02, 1.7, 0.28, 0.016, 0.07, 0xffead1, 0, 0, 0, 'lit')
  }
  mark.flush()
  const color = new T.MeshBasicMaterial({
    color: 0xfd7f30,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  })
  const edge = new T.MeshBasicMaterial({ color: 0xffae4a, side: T.DoubleSide })
  const cones = Object.entries(strikes).map(([kind, { cone, reach }]) => {
    const group = new T.Group(),
      range = reach + infected[kind].radius
    zones.add(group)
    for (const [inner, outer, material] of [
      [0.08, range - 0.04, color],
      [range - 0.04, range, edge],
    ]) {
      const shape = new T.RingGeometry(inner, outer, 48, 1, Math.PI * 0.5 - cone, 2 * cone)
      shape.rotateX(-Math.PI * 0.5)
      group.add(new T.Mesh(shape, material))
    }
    return { group, kind }
  })
  return (g) => {
    lane.visible = !!g?.drill
    panel.visible = !g?.net && !g?.watch && !g?.prep
    if (!lane.visible) return
    const a = g.actors[0]
    zones.visible = !!a && g.drill.type !== 'cycle' && ['approach', 'strike'].includes(g.drill.stage)
    if (!zones.visible) return
    zones.position.set(a.x, 0.043, a.z)
    zones.rotation.y = a.yaw
    for (const c of cones) c.group.visible = c.kind === a.kind
    color.opacity = a.windup ? 0.29 + a.windup * 0.41 : 0.17
    color.color.setHex(a.windup ? 0xff6435 : 0x50cfc3)
    edge.color.setHex(a.windup ? 0xffc159 : 0x85e2d9)
  }
}
