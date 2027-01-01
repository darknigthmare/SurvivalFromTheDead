import { workshopAt } from './outer-port.mjs'
import { shopAt } from './earth-shops.mjs'
const unit = (x) => Math.max(0, Math.min(1, x))

// Persistent rainfall reservoir. Individual impacts cease immediately, the
// street film drains more slowly. Integration is invariant at a fixed rate.
export function soak(w, dt) {
  const rain = unit(w.rain ?? 0)
  const input = rain * 0.18,
    rate = input + 0.014 + 0.024 * (1 - rain)
  const target = input / rate
  w.film = target + ((w.film ?? 0) - target) * Math.exp(-dt * rate)
}
export const streetWater = (w) => Math.max(w?.film ?? w?.rain ?? 0, (w?.rain ?? 0) * 0.39)
export function aperture(g, room, sign) {
  const door = room.doors[sign < 0 ? 0 : 1]
  const c = g.destructibles?.find((a) => a.kind === 'garage' && a.x === door.x && a.z === door.z)
  if (!c) return Number(door.open)
  if (!c.hp) return 1
  const f = unit((g.time - (c.changed ?? -1)) / 0.55)
  return c.open ? f : 1 - f
}
export function localRoom(g, p = g?.player, range = 0) {
  if (!p || g?.phase !== 'ground' || g.crossing) return
  const b = workshopAt(p.x, p.z, range)
  if (!b || p.y > b.h) return
  return b
}
export function drizzle(g) {
  if(g?.phase==='earth' && (!g.manhattan || g.manhattan.room==='street'))
    return g.earth?.rain ?? (g.earth?.night ? .54+.19*Math.sin(g.time*.037) : 0)
  return g?.phase==='ground'&&!g.crossing ? g.weather?.rain??0 : 0
}
export function ambience(g) {
  const room = localRoom(g)
  if (room) {
    const leak = 0.5 * (aperture(g, room, -1) + aperture(g, room, 1))
    return {
      surface: 'workshop',
      wet: 0,
      leak,
      echo: 0.36 - 0.17 * leak,
      reflection: (room.w + room.d) / 343,
    }
  }
  if (g?.phase === 'earth' && shopAt(g))
    return { surface: 'tile', wet: 0, leak: 0.18, echo: 0.24, reflection: 0.028 }
  if (g?.phase==='earth' && drizzle(g)>0)
    return {surface:'road',wet:drizzle(g),leak:1,echo:.095,reflection:.062}
  if (g?.phase === 'plane') return { surface: 'aluminium', wet: 0, echo: 0.23, reflection: 0.015 }
  if (g?.phase === 'alps') return { surface: 'snow', wet: 0, echo: 0.04, reflection: 0.09 }
  if (g?.phase === 'ground')
    return { surface: 'road', wet: streetWater(g.weather), leak: 1, echo: 0.09, reflection: 0.078 }
}
