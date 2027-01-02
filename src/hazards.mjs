import { clear, distance, clamp } from './sim-space.mjs'
import { wound } from './sim-damage.mjs'
import { damageCover } from './sim-cover.mjs'

// Les points bas suivent trois portions distinctes de la voirie.
export const basins = [
  { x: 0, z: -49, w: 11, d: 20 },
  { x: 79, z: -30, w: 9, d: 26 },
  { x: -46, z: 78, w: 27, d: 8 },
  { x: -79, z: 11, w: 8, d: 29 },
  { x: 33, z: 78, w: 28, d: 9 },
]
export function floodAt(g, x, z) {
  const s = g.transport?.dispatch
  if (g.phase === 'ground' && s && !s.powered && Math.abs(x-114)<5 && z>89 && z<109)
    return Math.max(g.flood??0,Math.min(.92,s.clock*.08))
  if (!g.flood) return 0
  for (const b of basins) {
    const u = b.w / 2 - Math.abs(x - b.x),
      v = b.d / 2 - Math.abs(z - b.z)
    if (u > 0 && v > 0) return g.flood * Math.min(1, u, v)
  }
  return 0
}
// `extra` situe un feu jeté ailleurs que sur la chaussée du port : hauteur
// du sol et lieu. Sans lui, le feu appartient à la ville comme auparavant.
export function ignite(g, c, extra) {
  const list = (g.fires ??= [])
  if (list.length >= 16 || list.some((f) => distance(f, c) < 0.9)) return
  list.push({ x: c.x, z: c.z, kind: 'fire', life: 13, radius: 1.55, next: 0, ...extra })
}
export function advanceHazards(g, dt) {
  g.rain = g.weather.rain
  const prev = g.flood || 0
  g.flood = clamp(prev + dt * (g.rain > 0.6 ? 0.048 * g.rain : -0.029), 0, 1)
  if (prev < 0.45 && g.flood >= 0.45)
    g.events.push({ type: 'message', text: 'Crue sur les quais · Adhérence réduite' })
  advanceFires(g, dt)
}
export function advanceFires(g, dt) {
  if (!g.fires?.length) return
  const rain = g.rain ?? 0
  for (let i = g.fires.length - 1; i >= 0; i--) {
    const f = g.fires[i],
      base = f.y ?? 0
    // Un foyer du port attend dehors pendant que l'on se bat ailleurs.
    if (g.phase !== 'ground' && !f.place) continue
    f.life -= dt * (1 + 3 * rain + 10 * floodAt(g, f.x, f.z))
    if (f.life <= 0) {
      g.fires.splice(i, 1)
      continue
    }
    f.radius = Math.min(2.6, f.radius + dt * 0.22, f.life + 0.15)
    f.next -= dt
    if (f.next > 0) continue
    f.next = 0.5
    for (const a of [...(g.squad ?? [g.player]), ...g.actors]) {
      if (!a.hp || a.left || Math.abs(a.y - base) > 1.3 || distance(a, f) > f.radius || !clear(f, a, base + 0.5, base + 1, 0, g)) continue
      wound(g, f, a, g.squad?.includes(a) || a === g.player ? 4 : 15)
    }
    if (base) continue
    for (const c of g.destructibles ?? []) {
      if (!c.hp || c.kind === 'glass' || distance(c, f) > f.radius + 1 || !clear(f, c, 0.6, 0.7)) continue
      if (damageCover(g, c, 22, f) && c.kind !== 'barrel' && rain < 0.6)
        ignite(g, c, f.place && { place: f.place })
    }
  }
}
