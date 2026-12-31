import { service, terminal } from './metro-layout.mjs'
import { distance } from './sim-space.mjs'

// Échantillonné côté client. Les bruits ne déterminent jamais les dégâts.
export function localCues(client, g) {
  const { time, player: p } = g
  if (g.phase === 'metro') {
    const train = service(g.metro.clock)
    if (!client.docked && train.stationary) g.events.push({ type: 'trainBrake', x: terminal.x, z: -5.5 })
    client.docked = train.stationary
  } else client.docked = false
  if (g.phase === 'drop' || time < (client.nextContact ?? 0)) return
  client.nextContact = time + 0.29
  let nearest = 16,
    who
  for (const a of g.actors) {
    if (!a.hp || a.sleep || !(a.speed >= 1.6) || a.dead) continue
    const d = distance(p, a)
    if (d < nearest) {
      nearest = d
      who = a
    }
  }
  if (who) g.events.push({ type: 'steps', x: who.x, z: who.z, y: who.y ?? 0.1 })
}
