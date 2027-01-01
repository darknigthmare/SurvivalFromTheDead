import { clear, distance } from './sim-space.mjs'
// Idle movement is deliberately lower priority than every stimulus, attack,
// search, injury or scripted order. Never use a crowd-wide navigation field.
export function wander(g, a) {
  const w = a.walk
  if (
    !w ||
    a.waypoint ||
    a.target ||
    a.lastSeen?.until > g.time ||
    a.obstruction ||
    a.rest ||
    a.crawling ||
    a.call ||
    a.rally ||
    a.hit ||
    a.inquiry ||
    a.stumble ||
    g.extraction ||
    w.hold > g.time
  )
    return
  const to = w.back ? w.start : w.finish
  if (distance(a, to) < 0.6) {
    w.back = !w.back
    w.hold = g.time + 2.3 + (a.id % 4) * 1.47
  } else if (distance(a, to) < 20 && clear(a, to, 0, 0, a.radius, g)) {
    a.waypoint = to
  } else delete a.walk
}
