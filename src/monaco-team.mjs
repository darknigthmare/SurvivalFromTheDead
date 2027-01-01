import { earthPosts, flyEarth, stepEarth } from './earth.mjs'
import { earthSpace } from './earth-space.mjs'
import { datum } from './earth-altitude.mjs'
import { regroup } from './operations.mjs'
import { readyForTransit } from './team-carry.mjs'
import { clear, distance } from './sim-space.mjs'

// A street search can send two nearby parachutists to the same pavement.
// Keep the leading contact and reserve the nearest adjacent free cells.
function separate(g, express) {
  const assigned = []
  for (const p of g.squad) {
    if (p.left) continue
    const centre = express ? g.baseSpace.street(0, 69) : g.baseSpace.street(p.x, p.z)
    let target = centre
    for (let i = 0; i < 48 && assigned.some((q) => distance(q, target) < 0.92); i++) {
      const radius = 1 + Math.floor(i / 8)
      target = g.baseSpace.street(
        centre.x + Math.cos((i * Math.PI) / 4) * radius,
        centre.z + Math.sin((i * Math.PI) / 4) * radius,
      )
    }
    assigned.push(target)
    Object.assign(p, target)
  }
}
export function flyMonaco(g) {
  g.earthNight = true
  const offset = g.player.x
  flyEarth(g)
  if (g.halo) g.player.x = offset
  else separate(g, true)
}

export function monacoLanded(g) {
  separate(g, false)
  for (const p of g.squad) {
    if (p.left) continue
    Object.assign(p, { vy: 0, stamina: 100 })
    p.y = g.baseSpace.ground(p.x, p.z)
    if (!g.halo) p.pitch = 0
  }
}

export function restoreMonaco(g) {
  if (g.operation !== 'monaco' || g.phase === 'plane') return
  const q = g.earth
  if (
    q?.id !== 'monaco' ||
    g.manhattan ||
    !Array.isArray(q.recovered) ||
    new Set(q.recovered).size !== q.recovered.length ||
    !q.recovered.every((c) => ['A', 'B', 'C'].includes(c))
  )
    throw Error('Relais Monaco incohérent')
  g.baseSpace = earthSpace('monaco')
  q.posts = earthPosts(g.baseSpace)
  if (g.extraction) g.extraction.exit = q.posts[3]
}

export function monacoFrame(g, p) {
  if (g.operation !== 'monaco') return {}
  return {
    sector: 'monaco',
    earthNight: true,
    earth: g.earth ? { ...g.earth, altitude: Math.round((p.y + datum) * 10) / 10 } : undefined,
  }
}

// Le décompte et le leurre sont communs. Les boutons sont traités par joueur.
export function monacoUse(g, input, pickup, carried) {
  if (g.extraction || (carried && distance(g.player, g.earth.posts[3]) > 5)) return
  stepEarth(g, { ...input, decoy: false }, 0, pickup)
}
export function teamMonacoStep(g, dt) {
  const ride = g.extraction
  if (!ride) return
  const people = g.squad.filter((p) => !p.left)
  const near = (p) =>
    distance(p, ride.exit) <= 5 &&
    clear(p, ride.exit, p.y + 1, g.baseSpace.ground(ride.exit.x, ride.exit.z) + 1, 0, g)
  if (!people.some((p) => p.hp && !p.disconnected && near(p))) {
    g.extraction = null
    g.events.push({ type: 'radio', text: 'Contact perdu · Revenez à la jetée' })
    return
  }
  if (!regroup(ride, people, (p) => readyForTransit(p) && near(p))) return
  ride.progress += dt / 8
  if (ride.progress < 1 - 1e-8) return
  ride.progress = 1
  g.rescues += people.filter((p) => p.carriedBy != null).length
  g.outcome = 'extracted'
}
