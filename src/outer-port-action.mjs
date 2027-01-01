import { stations, connected, pad, switchable } from './outer-port.mjs'
import { distance, clear, street } from './sim-space.mjs'
import { placeCrate } from './sim-supplies.mjs'
export function yardAction(g, input) {
  const p = g.player
  if (!switchable(g) || g.extraction || !g.mission || p.vehicleId != null) return false
  if (distance(p, pad) < 5 && !connected(g)) {
    g.prompt = { action: 'map', text: 'Dépôt Sud · Relier deux postes O, E ou S' }
    return true
  }
  const station = stations.find((s) => distance(p, s) < 2.13 && clear(p, s, 1, 1, 0, g))
  if (!station || g.mission.feeds?.includes(station.mark)) return false
  const { mark, name, x, z, stock } = station
  if (input.use) {
    const wasOpen = connected(g)
    g.mission.feeds = [...(g.mission.feeds ?? []), mark]
    g.noise = { x, z, until: g.time + 5, radius: 0.65 }
    placeCrate(g, stock, street(x + 1.6, z + 1, g))
    g.events.push({
      type: 'message',
      text:
        name +
        ' · ' +
        (wasOpen ? 'Réserve ouverte' : connected(g) ? 'Dépôt Sud alimenté' : 'Un deuxième poste à relier'),
    })
  } else g.prompt = { action: 'use', text: mark + ' · Rétablir le courant et ouvrir la réserve' }
  return true
}

export function watchYards(g, spawn) {
  if (!switchable(g) || g.siege || !g.mission || g.yardScan > g.time) return
  g.yardScan = g.time + 0.48
  const survivors = g.squad ?? [g.player]
  for (const [i, loc] of stations.entries()) {
    if (g.postsSeen & (1 << i)) continue
    if (
      !survivors.some((p) => !p.left && p.hp && Math.max(Math.abs(p.x), p.z) > 108 && distance(p, loc) < 57)
    )
      continue
    // Occupy the two service aisles once. Never materialise inside a
    // player's personal space, even with multiple parachute landings.
    const kinds = [
      ['sleeper', 'walker', 'climber'],
      ['armored', 'walker', 'runner'],
      ['walker', 'sleeper', 'brute'],
    ][i]
    for (const [j, kind] of kinds.entries()) {
      const pt = { x: loc.x + [2.4, -3.6, 2.1][j], z: loc.z + [6, -7, -13.1][j] }
      if (!clear(pt, pt, 0, 0, 0.49, g) || survivors.some((p) => !p.left && distance(p, pt) < 14)) continue
      const a = spawn(g, kind, pt)
      if (a) a.yaw = j === 0 ? 0 : Math.PI
    }
    g.postsSeen = (g.postsSeen || 0) | (1 << i)
  }
}
