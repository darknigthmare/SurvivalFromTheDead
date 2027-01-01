import { streetPlan } from './earth-light-plan.mjs'
import { approaches } from './earth-cycle.mjs'
import { clear, distance, navigator } from './sim-space.mjs'

const cache = new WeakMap()
const port = []
for (let z = -67; z <= 72; z += 24)
  for (const side of [-1, 1]) {
    const x = side * 7.7
    port.push({
      x,
      y: 0,
      z,
      dx: 0,
      dz: 1,
      width: 9,
      sign: side,
      light: { x: 6 * side, z, y: 7.15, kind: 'street', color: 0xffd797 },
    })
  }
const key = (p) => Math.round(p.x * 100) + '/' + Math.round(p.z * 100)
const boxes = [
  { x: 0, z: 69 },
  { x: -160, z: 5 },
  { x: 160, z: -32 },
]
function grid(g, map, rows, column) {
  const portMode = !rows
  const poles = portMode ? port : streetPlan(map, rows, g.earth.posts, column)
  if (!poles.length) return { poles: [], fixtures: [], panels: [], hydrants: [], lamps: [] }
  const valves = [],
    panels = [],
    hydrants = [],
    fixtures = [],
    lamps = []
  const targets = portMode
    ? [
        { x: 6, z: 5 },
        { x: 6, z: 53 },
        { x: -6, z: -43 },
      ]
    : boxes
  for (const target of targets) {
    const ranked = poles.filter(
      (p) => !valves.includes(p) && valves.every((other) => distance(other, p) > 32),
    )
    ranked.sort((a, b) => distance(a, target) - distance(b, target))
    if (ranked.length) valves.push(ranked[0])
  }
  for (const [i, p] of valves.entries()) {
    const id = key(p),
      side = p.sign
    const x = p.x + p.dz * side * 0.17,
      z = p.z - p.dx * side * 0.17
    panels.push({
      x,
      z,
      y: p.y + 1.23,
      id,
      kind: 'panel',
      circuit: i,
      off: i === 1,
      angle: Math.atan2(p.dz * side, -p.dx * side),
      radius: 0.33,
    })
  }
  const nearest = (p) => panels.reduce((a, b) => (distance(p, a) < distance(p, b) ? a : b))
  const open = (x, z) => (portMode ? clear({ x, z }, { x: x + 0.01, z }, 0, 0, 0.32) : !map.solid(x, z, 0.45))
  for (const [i, p] of poles.entries()) {
    const panel = nearest(p),
      id = key(p.light)
    const lamp = {
      ...p.light,
      id,
      circuit: panel.circuit,
      feed: panel.id,
      off: panel.off,
      kind: 'lamp',
      radius: portMode ? 0.53 : p.width > 2 ? 0.4 : 0.29,
      angle: -Math.atan2(p.dz, p.dx),
    }
    lamps.push(lamp)
    if (!portMode && i % 4 && !valves.includes(p)) continue
    for (const direction of [1, -1]) {
      const x = p.x + p.dx * direction * 1.14,
        z = p.z + p.dz * direction * 1.14
      const floor = map?.ground?.(x, z) ?? 0
      if (!open(x, z) || Math.abs(floor - p.y) > 0.19) continue
      if (
        map?.shops?.some((s) => distance(s, xz(x, z)) < 3 || (s.rear && distance(s.rear.out, xz(x, z)) < 3))
      )
        continue
      hydrants.push({
        x,
        z,
        y: floor + 0.51,
        kind: 'water',
        id: key(p),
        radius: 0.22,
        circuit: panel.circuit,
        feed: panel.id,
      })
      break
    }
  }
  fixtures.push(...lamps, ...panels, ...hydrants)
  return { poles, panels, hydrants, lamps, fixtures }
}
const xz = (x, z) => ({ x, z })
const no = []
const portKey = {}
export function districtsAt(g, x = g.player?.x ?? 0) {
  if (g.phase === 'ground' && !g.crossing) {
    if (!cache.has(portKey)) cache.set(portKey, [grid(g)])
    return cache.get(portKey)
  }
  const map = g.baseSpace
  if (g.phase !== 'earth' || !g.earth?.posts || !map?.city || (g.manhattan && g.manhattan.room !== 'street'))
    return no
  if (!map.stream) {
    if (!cache.has(map)) cache.set(map, [grid(g, map, map.city.roads)])
    return cache.get(map)
  }
  let index = cache.get(map)
  if (!index) cache.set(map, (index = new Map()))
  const ids = map.stream.nearby(x)
  const result = ids.map((i) => {
    if (!index.has(i)) {
      const col = map.stream.at(i)
      index.set(i, grid(g, map, approaches(col.roads, 'road'), col))
    }
    return index.get(i)
  })
  if (index.size > 8) for (const id of index.keys()) if (!ids.includes(id)) index.delete(id)
  return result
}
export function supply(g, create = false) {
  const owner = g.phase === 'earth' ? g.earth : g
  if (!owner) return
  if (create) owner.services ??= { version: 0, toggles: [], shattered: [], pipes: [], drained: [] }
  return owner.services
}
export const switched = (net, q) => !!q.off === !!net?.toggles.includes(q.feed ?? q.id)
export const lit = (net, q) => switched(net, q) && !net?.shattered.includes(q.id)
export function serviceMask(g) {
  const net = supply(g)
  const dark = new Set(net?.shattered)
  for (const grid of districtsAt(g)) for (const p of grid.lamps) if (!switched(net, p)) dark.add(p.id)
  return dark
}
export function serviceKey(l) {
  return key(l)
}
const event = (g, text, q, type = 'radio') => g.events.push({ type, text, x: q.x, y: q.y, z: q.z })
function trip(g, p) {
  const net = supply(g, true),
    id = p.id
  net.version++
  const i = net.toggles.indexOf(id)
  if (i < 0) net.toggles.push(id)
  else net.toggles.splice(i, 1)
  g.noise = { x: p.x, z: p.z, radius: 1, until: g.time + 6 }
  const navigate = navigator(g)
  for (const a of g.actors ?? []) {
    if (!a.hp || a.kind === 'rival' || distance(p, a) > 39) continue
    a.rally = { x: p.x, z: p.z, until: g.time + 8, navigate }
    a.think = 0
  }
  event(
    g,
    'Circuit ' + (p.circuit + 1) + (switched(net, p) ? ' sous tension' : ' coupé') + ' · Bruit de relais',
    p,
  )
  event(g, '', p, 'crash')
}
export function pressure(net, q, time) {
  const pipe = net?.pipes.find((p) => p.id === q.id)
  return pipe && !net.drained.includes(q.feed) && pipe.until > time ? Math.min(1, (pipe.until - time) / 3) : 0
}
export function cityUse(g, input) {
  const p = g.player
  if (p.vehicleId != null || g.crossing || p.carryPose || g.extraction) return false
  for (const grid of districtsAt(g)) {
    for (const box of grid.panels) {
      if (distance(p, box) > 1.95 || !clear(p, box, p.y + 1.4, box.y, 0, g)) continue
      if (
        grid.hydrants.some(
          (q) =>
            distance(p, q) < Math.min(1.39, distance(p, box) - 0.05) && clear(p, q, p.y + 1.25, q.y, 0, g),
        )
      )
        continue
      const on = switched(supply(g), box)
      g.prompt = {
        action: 'use',
        text:
          'Tableau ' +
          (box.circuit + 1) +
          (on ? ' · Couper la rangée' : ' · Rétablir la rangée') +
          ' · Bruyant',
      }
      if (input.use) trip(g, box)
      return true
    }
    for (const q of grid.hydrants) {
      if (distance(p, q) > 1.39 || !clear(p, q, p.y + 1.25, q.y, 0, g)) continue
      const dry = supply(g)?.drained.includes(q.feed)
      g.prompt = {
        action: 'use',
        text: 'Vanne ' + (q.circuit + 1) + (dry ? ' · Rétablir la pression' : ' · Couper l’eau'),
      }
      if (input.use) {
        const net = supply(g, true)
        if (!dry) net.drained.push(q.feed)
        else {
          net.drained = net.drained.filter((x) => x !== q.feed)
          for (const pipe of net.pipes) if (pipe.feed === q.feed) pipe.until = g.time + 24
        }
        net.version++
        event(g, dry ? 'Eau sous pression' : 'Conduite isolée', q)
      }
      return true
    }
  }
  return false
}
export function serviceRay(g, p, end, eye, h) {
  const dx = end.x - p.x,
    dz = end.z - p.z,
    dy = h - eye,
    size = dx * dx + dy * dy + dz * dz
  let winner,
    depth = 1
  if (!size) return
  for (const zone of districtsAt(g))
    for (const q of zone.fixtures) {
      const t = ((q.x - p.x) * dx + (q.z - p.z) * dz + (q.y - eye) * dy) / size
      if (t <= 0 || t >= depth) continue
      const x = p.x + t * dx,
        y = eye + t * dy,
        z = p.z + t * dz
      if (Math.abs(x - q.x) > q.radius || Math.abs(z - q.z) > q.radius) continue
      if (Math.abs(y - q.y) > (q.kind === 'lamp' ? 0.19 : q.kind === 'panel' ? 0.4 : 0.48)) continue
      if (q.kind === 'lamp' && supply(g)?.shattered.includes(q.id)) continue
      const impact = { x, y, z }
      if (!clear(p, impact, eye, y, 0, g)) continue
      winner = { fixture: q, impact }
      depth = t
    }
  return winner
}
export function strikeService(g, q) {
  const net = supply(g, true)
  if (q.kind === 'water') {
    if (!net.pipes.some((p) => p.id === q.id)) net.pipes.push({ ...q, start: g.time, until: g.time + 24 })
    event(g, pressure(net, q, g.time) ? 'Borne rompue · Coupez la vanne' : 'Borne à sec', q)
    event(g, '', q, 'crash')
  } else if (q.kind === 'panel') {
    if (switched(net, q)) trip(g, q)
  } else if (!net.shattered.includes(q.id)) {
    net.shattered.push(q.id)
    event(g, '', q, 'break')
  }
  net.version++
}
