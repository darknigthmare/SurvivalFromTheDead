import { fractureAction, collapseStep, breakGoal } from './heights-fracture.mjs'
import { movement, combat, distraction, pickup } from './simulation.mjs'
import { distance } from './sim-space.mjs'
import { uplinks, landings, rise, levelName } from './heights-layout.mjs'
import { floorMap, lineOfSight, followStairs } from './heights-space.mjs'
import { roadGate, roadControl } from './heights-transit.mjs'
import { patrol } from './heights-patrol.mjs'
import { readyForTransit } from './team-carry.mjs'
import { infect, treatPlayer, ration } from './sim-supplies.mjs'
import { advanceTrauma, antidote } from './medical.mjs'
import { canExtract } from './mission.mjs'
import { settle } from './match.mjs'

const note = (g, text, type = 'message') => g.events.push({ type, text })
const prompt = (g, text) => {
  g.prompt = { action: 'use', text }
  return true
}
const near = (g, p, r = 2.53) =>
  p.floor === g.heights.floor &&
  distance(g.player, p) < r &&
  lineOfSight(g.player, p, g.player.y + 1.5, p.floor * rise + 0.81, 0, g.heights.damage)
function lock(g) {
  if (g.mode === 'bunker' || g.operation === 'bunker') return 'Douanes · Rejoignez le port par l’A7'
  if (g.mode === 'rescue' && !canExtract(g)) return 'Secourez le contact au port'
  if (g.mode === 'endless' && !canExtract(g)) return 'Tenez jusqu’à la vague 4 au port'
  if (g.mode === 'signal' && !g.mission.transmitted) return 'Transmettez le signal au port'
  if (g.mode === 'royale') return 'Retournez au port par l’A7'
  if (!canExtract(g)) return 'Éliminez ' + (g.quota - g.player.infectedKills) + ' infectés'
  if (!g.heights.radio) return 'Trouvez une radio'
}
function closest(p, points) {
  let best = points[0]
  for (const c of points) if (distance(c, p) < distance(best, p)) best = c
  return best
}
export function heightsGoal(g) {
  const h = g.heights,
    p = g.player
  if (breakGoal(g)) return breakGoal(g)
  if (p.down) return 'À terre · ' + Math.ceil(p.down) + ' s pour vous relever'
  if (g.extraction) {
    const people = g.mates ? [p, ...g.mates] : crew(g)
    const ready = people.filter((a) => aboard(g, a)).length
    if (ready < people.length)
      return 'Tous à pied · ' + g.extraction.exit.name + ' · ' + ready + '/' + people.length
    return 'Tenez la piste · ' + Math.ceil(8 * (1 - g.extraction.progress)) + ' s'
  }
  const area = h.site ? h.site.name + ' · ' + levelName(h.site, h.floor) + '   /   ' : ''
  if (!canExtract(g)) return area + lock(g)
  const target = closest(p, h.radio ? landings : uplinks)
  const label = h.radio
    ? target.name
    : 'Radio · ' + target.site.name + ' · ' + levelName(target.site, target.floor)
  return (h.radio ? area : '') + label + ' · ' + Math.ceil(distance(p, target)) + ' m'
}

export function heightsActions(g, input, carrying = false) {
  const p = g.player,
    h = g.heights
  if (!carrying) g.prompt = null
  if (g.extraction || roadGate(g, input)) return
  if (fractureAction(g, input, carrying)) {
    h.space = floorMap(h.floor, h.site, false, h.damage)
    return
  }
  if (!carrying && !h.floor && !h.stairs && g.hooks.interact?.(g, input)) return
  const bag = !carrying && !g.squad && g.crates.find((c) => c.identity && near(g, c, 1.55))
  if (bag) return input.use ? pickup(g, bag) : prompt(g, 'Reprendre mon ancien sac')
  if (!h.radio)
    for (const r of uplinks)
      if (near(g, r)) {
        if (input.use) {
          h.radio = true
          h.station = r.site.id
          g.wave = 2
          g.noise = { x: p.x, z: p.z, until: g.time + 6 }
          note(g, 'Fréquence trouvée · Bellevue et Fort Méridien', 'call')
        } else prompt(g, 'Régler la fréquence des hélicoptères')
        return
      }
  for (const e of landings)
    if (e.floor === h.floor && distance(p, e) < e.radius) {
      const reason = lock(g)
      if (input.use) {
        if (reason) note(g, reason)
        else {
          g.wave = 3
          g.extraction = { exit: e, progress: 0 }
          g.noise = { x: p.x, z: p.z, until: g.time + 8 }
          note(g, 'Hélicoptère en approche · Tenez la piste', 'call')
        }
      } else prompt(g, reason ?? 'Appeler l’hélicoptère · ' + e.name)
      return
    }
  if (carrying) return
  let best,
    r = 2.53
  for (const c of g.crates)
    if (near(g, c, r)) {
      r = distance(p, c)
      best = c
    }
  if (best) {
    if (input.use) pickup(g, best)
    else
      prompt(
        g,
        best.identity
          ? 'Reprendre mon ancien sac'
          : {
              supply: 'Prendre les provisions',
              medical: 'Soins et antidote',
              ammo: 'Munitions',
              treasure: 'Récupérer le butin',
            }[best.kind],
      )
  }
}

function finish(g, result) {
  settle(g.match, 'local', result)
  if (result === 'dead') g.deathSite = 'heights'
  g.events.push({ type: 'end' })
  g.outcome = result
  g.phase = 'end'
  g.player.speed = 0
  g.prompt = null
  g.phaseTime = 0
}
export function stepHeights(g, input, dt) {
  if (g.phase !== 'heights') {
    if (!input.use || g.vehicle) return false
    const here = g.phase
    roadGate(g, input)
    return here !== g.phase
  }
  const p = g.player
  g.time += dt
  g.phaseTime += dt
  advanceTrauma(g, p, dt)
  if (p.infection) infect(g, { seconds: dt })
  if (!p.hp) {
    finish(g, 'dead')
    return true
  }
  if (input.heal) treatPlayer(g)
  if (input.antidote) antidote(g, p)
  if (input.ration) ration(g)
  if (input.build) note(g, 'Barricades disponibles au port')
  const driving = roadControl(g, input, dt)
  if (g.phase !== 'heights') return true
  if (!driving) {
    movement(g, input, dt)
    followStairs(g, input, dt)
    heightsActions(g, input)
    if (g.phase !== 'heights') return true
    if (!g.vehicle) {
      combat(g, input, dt)
      heightsDecoy(g, input)
    }
  }
  collapseStep(g)
  g.heights.space = floorMap(g.heights.floor, g.heights.site, false, g.heights.damage)
  heightsTraffic(g, input, dt)
  patrol(g, dt)
  if (!p.hp) finish(g, 'dead')
  else heightsExit(g, dt)
  return true
}

const crew = (g) => g.squad?.filter((p) => !p.left) ?? [g.player]
const aboard = (g, p) => {
  const e = g.extraction.exit
  return readyForTransit(p) && (p.floor ?? 0) === e.floor && !p.stairs && distance(p, e) <= e.radius
}
export function heightsExit(g, dt) {
  if (!g.extraction) return
  const people = crew(g),
    count = people.filter((p) => aboard(g, p)).length
  if (!count || lock(g)) {
    g.extraction = null
    note(g, 'Piste quittée · Retour de l’hélicoptère')
    return
  }
  if (count !== people.length) {
    g.extraction.progress = 0
    return
  }
  g.extraction.progress = Math.min(1, g.extraction.progress + dt / 8)
  if (g.extraction.progress < 1 - 1e-8) return
  if (g.squad) {
    g.rescues += people.filter((p) => p.carriedBy != null).length
    g.outcome = 'extracted'
  } else finish(g, 'extracted')
}
export function heightsDecoy(g, input) {
  const h = g.heights
  if (g.decoy && g.time >= g.decoy.until) g.decoy = null
  if (!input.decoy) return
  const old = g.decoy
  h.local = true
  distraction(g)
  h.local = false
  if (g.decoy !== old && g.decoy) Object.assign(g.decoy, { floor: h.floor, y: h.floor * rise })
}
export function heightsTraffic(g, input, dt) {
  const h = g.heights
  const { floor, space } = h
  h.floor = 0
  h.space = floorMap(0, undefined, false, h.damage)
  g.hooks.simulate?.(g, input, dt)
  h.floor = floor
  h.space = space
}
