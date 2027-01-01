import west from './art/earth-west.json' with { type: 'json' }
import { clear, distance } from './sim-space.mjs'
import { tile } from './earth-space.mjs'
import { loot } from './match.mjs'
import { saveTrail } from './earth-save.mjs'
import { placeCrate } from './sim-supplies.mjs'

// One continuous route through the connected component, sampled at
// walkable vertices in the SDK's east/south metre frame.
export const route = west.path.map(([x, z]) => ({ x, z }))
const names = [
  'Wittevrouwen',
  'Quartier des canaux',
  'Relais du rail',
  'Poste de secours',
  'Les Docks',
  'Antenne ouest',
]
export const stops = [0, -1000, -2000, -3000, -4000, -5200].map((x, i) => {
  const at = i ? route.findIndex((p) => p.x <= x) : 0
  return { ...route[at], at, code: 'T' + i, name: names[i] }
})
// The first sign faces south from the far side of the starting circle.
export function panel(index) {
  const { x, z } = stops[index]
  if (!index) return { x: x + 3.11, z: z - 5.2 }
  return { x: index === 2 ? x - 1 : x, z: z + (index === 1 || index === 4 ? 1.86 : -1.55) }
}
export function initTrail(g) {
  const p = g.player
  g.earth.trail = {
    index: 0,
    leg: 'départ',
    distance: 0,
    furthest: 0,
    tile: tile(g.baseSpace.city, p),
    done: false,
    started: false,
    seen: 0,
    lastX: p.x,
    lastZ: p.z,
    next: 0,
  }
}
export function trailTarget(q) {
  const t = q.trail
  if (t?.started && !t.done) return stops[t.index]
}

export function followTrail(g, input, intercept) {
  const p = g.player,
    t = g.earth.trail
  if (!t) return
  let checkpoint = !!g.earth.bike?.dirty
  if (checkpoint) delete g.earth.bike.dirty
  if (!t.started && p.x <= -246) {
    t.started = true
    t.index = 1
    t.leg = 'aller'
    checkpoint = true
    g.events.push({ type: 'radio', text: 'Traversée ouest · Suivez les chevrons orange jusqu’à T1' })
  }
  if (t.started) {
    const travelled = Math.hypot(p.x - t.lastX, p.z - t.lastZ)
    if (!t.done && travelled < 3) t.distance += travelled
    t.furthest = Math.max(t.furthest, -p.x)
    const current = tile(g.baseSpace.city, p)
    if (current !== t.tile) {
      t.tile = current
      checkpoint = true
    }
    // A one-shot encounter and cache at each relay. Returning across a
    // column boundary or resuming must never duplicate either.
    if (t.index > 0 && distance(p, stops[t.index]) < 66 && !(t.seen & (1 << t.index))) {
      const spot = stops[t.index]
      t.seen |= 1 << t.index
      intercept(g, spot, 3)
      placeCrate(g, t.index % 2 ? 'medical' : 'ammo', g.baseSpace.street(spot.x - 3, spot.z + 2))
      checkpoint = true
    }
  }
  t.lastX = p.x
  t.lastZ = p.z
  const spot = stops[t.index]
  const at = (v) => distance(p, v) < 3.15 && clear(p, v, 0, 0, 0, g)
  const near = !t.done && (at(spot) || at(panel(t.index)))
  if (near) {
    const start = !t.started
    const name = start
      ? 'Traversée ouest · 5,2 km puis retour'
      : t.index
        ? 'Relever ' + spot.code + ' · +45 CR'
        : 'Livrer le carnet de route · +300 CR'
    if (!input.use) g.prompt = { action: 'use', text: name }
    else {
      checkpoint = true
      if (g.earth.bike?.mounted) g.earth.bike.speed = p.speed = 0
      if (start) {
        t.started = true
        t.index = 1
        t.leg = 'aller'
      } else {
        const gain = t.index ? 45 : 300
        p.loot += gain
        loot(g.match, 'local', gain)
        if (t.index === 5) {
          t.leg = 'retour'
          t.index = 0
        } else if (!t.index) {
          t.done = true
          t.leg = 'bouclé'
        } else t.index++
      }
      const text = t.done
        ? 'Carnet livré · Terminez la mission A, B ou C et rejoignez X'
        : t.leg === 'retour'
          ? 'Journal reçu · Chevrons verts jusqu’à T0'
          : start
            ? 'Vélo V disponible à côté de T0 · Interagir pour monter'
            : 'Chevrons orange vers T' + t.index + ' · Sauvegarde automatique'
      g.events.push({ type: 'radio', text })
    }
  }
  if (t.started && (checkpoint || g.time >= t.next)) {
    t.next = g.time + 10
    saveTrail(g)
  }
  return near
}
