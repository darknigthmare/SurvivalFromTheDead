import { navigator, street, distance, walkingSpace } from './sim-space.mjs'
import { relays } from './world-layout.mjs'

export function formPatrols(g) {
  // Le relais occupe le front de rue. Les groupes approchent par ses deux flancs.
  const position = relays[2]
  g.war = { position, red: 0, blue: 0, status: 'libre', route: navigator(g), redCount: 4, blueCount: 4 }
  const spots = [
    [-8, 5],
    [-12, 5],
    [-8, 9],
    [-58, -11],
    [-52, 2],
    [-55, -7],
    [-61, 2],
  ]
  g.player.side = 1
  for (const a of g.actors)
    if (a.kind === 'rival') {
      const [x, z] = spots[a.id - 1]
      Object.assign(a, street(x, z, walkingSpace(g)), { side: a.id <= 3 ? 1 : 2 })
    }
}
export function controlRelay(g, dt) {
  const w = g.war
  const alive = [...g.actors, g.player].filter((a) => a.side && a.hp > 0)
  const within = alive.filter((a) => distance(a, w.position) < 6 && (a !== g.player || !g.vehicle))
  const blue = within.some((a) => a.side === 1),
    red = within.some((a) => a.side === 2)
  w.blueCount = alive.filter((a) => a.side === 1).length
  w.redCount = alive.length - w.blueCount
  w.status = blue && red ? 'disputé' : blue ? 'Remnants' : red ? 'Meridian' : 'libre'
  if (blue && !red) w.blue += dt
  if (red && !blue) w.red += dt
  if (!w.redCount || w.blue >= 25 - 1e-7) return 'victory'
  if (!w.blueCount || w.red >= 25 - 1e-7) return 'dead'
  if (within.length && !g.decoy && !(g.noise?.until > g.time)) g.noise = { ...w.position, until: g.time + 1 }
}
export function order(g, a) {
  if (!a.side || !g.war) return
  const pos = g.war.position
  if (!a.target || distance(a, pos) > 9) {
    a.waypoint = distance(a, pos) > 2.5 ? g.war.route(a, pos, g.time) : null
  }
}
