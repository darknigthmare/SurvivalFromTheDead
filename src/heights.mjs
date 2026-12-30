import { movement, combat, distraction, pickup } from './simulation.mjs'
import { distance, navigator, walkingSpace, street } from './sim-space.mjs'
import { cacheSpots, hostiles, portals, uplinks, landings, rise, levelName } from './heights-layout.mjs'
import { floorMap, lineOfSight, followStairs } from './heights-space.mjs'
import { spawn, updateActors } from './sim-actors.mjs'
import { placeCrate, infect, treatPlayer, ration } from './sim-supplies.mjs'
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
  lineOfSight(g.player, p, g.player.y + 1.5, p.floor * rise + 0.81)
const cityGate = (g) =>
  g.phase === 'ground' &&
  !g.vehicle &&
  !g.squad &&
  !g.net &&
  g.mode !== 'coop' &&
  !g.extraction &&
  g.player.hp > 0 &&
  g.player.y <= 0.1 &&
  !g.player.parkour?.busy &&
  !g.mission.transmitting &&
  portals.find((e) => distance(e, g.player) <= 3.49)
export function heightsPrompt(g) {
  const dest = cityGate(g)
  if (!dest) return false
  return prompt(g, g.siege?.remaining > 0 ? 'A7 fermée · Terminez le siège' : 'Hautes-Terres · ' + dest.name)
}

function swap(g, save, load) {
  for (const key of [
    'actors',
    'crates',
    'vehicles',
    'destructibles',
    'phaseTime',
    'horde',
    'wave',
    'noise',
    'decoy',
  ]) {
    save[key] = g[key]
    g[key] = load[key]
  }
  g.prompt = null
  g.extraction = null
  g.navigate = navigator(g)
  Object.assign(g.player, { y: 0, vy: 0, pitch: 0, sprint: 0, speed: 0, aim: 0, parkour: null })
}
function arrive(g, e) {
  const first = !g.uplands
  const region = g.uplands ?? {
    actors: [],
    crates: [],
    vehicles: [],
    destructibles: [],
    horde: 0,
    wave: 1,
    phaseTime: 0,
    floor: 0,
    jump: 0,
    stairs: false,
    site: null,
    radio: false,
    local: false,
  }
  if (first)
    Object.defineProperties(region, {
      space: { value: floorMap(0), writable: true },
      sight: { value: lineOfSight },
    })
  const city = {}
  swap(g, city, region)
  region.city = city
  region.jump = 0
  g.heights = region
  g.uplands = null
  g.phase = 'heights'
  const s = Math.sign(e.entry.z)
  Object.assign(g.player, { x: e.entry.x, z: e.entry.z - s * 4.43, yaw: s > 0 ? 0 : Math.PI })
  if (first) {
    for (const c of cacheSpots) {
      placeCrate(g, c.kind, c)
      Object.assign(g.crates.at(-1), { floor: c.floor, y: c.y })
    }
    for (const p of hostiles) {
      const a = spawn(g, p.kind, p)
      if (a) Object.assign(a, { floor: p.floor, y: p.y })
    }
  }
  note(g, 'Hautes-Terres · ' + e.name + ' · Port derrière vous')
}
function returnPort(g, e) {
  const h = g.heights
  swap(g, h, h.city)
  delete h.city
  g.uplands = h
  g.heights = null
  g.phase = 'ground'
  const start = street(e.x + Math.sin(e.yaw) * 2, e.z + Math.cos(e.yaw) * 2, walkingSpace(g))
  Object.assign(g.player, start, { yaw: e.yaw + Math.PI })
  note(g, 'Massilia · Retour au port')
}

function lock(g) {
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
  if (g.extraction) return 'Tenez la piste · ' + Math.ceil(8 * (1 - g.extraction.progress)) + ' s'
  const area = h.site ? h.site.name + ' · ' + levelName(h.site, h.floor) + '   /   ' : ''
  if (!canExtract(g)) return area + lock(g)
  const target = closest(p, h.radio ? landings : uplinks)
  const label = h.radio
    ? target.name
    : 'Radio · ' + target.site.name + ' · ' + levelName(target.site, target.floor)
  return (h.radio ? area : '') + label + ' · ' + Math.ceil(distance(p, target)) + ' m'
}

function actions(g, input) {
  const p = g.player,
    h = g.heights
  g.prompt = null
  if (g.extraction) {
    const e = g.extraction.exit
    if (h.floor !== e.floor || distance(p, e) > e.radius || lock(g)) {
      g.extraction = null
      note(g, 'Piste quittée · Retour de l’hélicoptère')
    }
    return
  }
  if (!h.floor)
    for (const e of portals)
      if (distance(p, e.entry) < 3.63) {
        if (input.use) returnPort(g, e)
        else prompt(g, 'Revenir au port · ' + e.name)
        return
      }
  if (!h.radio)
    for (const r of uplinks)
      if (near(g, r)) {
        if (input.use) {
          h.radio = true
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
        {
          supply: 'Prendre les provisions',
          medical: 'Soins et antidote',
          ammo: 'Munitions',
          treasure: 'Récupérer le butin',
        }[best.kind],
      )
  }
}

// Combat rays use absolute height. Infection and AI operate on the active
// floor in local coordinates so an upper room obeys all ordinary attack
// rules. Distant actors remain physical targets, including through windows.
function patrol(g, input, dt) {
  const h = g.heights,
    p = g.player,
    all = g.actors,
    offset = h.floor * rise
  const active = all.filter((a) => a.floor === h.floor && distance(a, p) < (h.floor ? 31 : 47))
  const worldY = p.y
  const space = h.space
  h.local = true
  h.space = floorMap(h.floor, h.site, true)
  p.y = worldY - offset
  g.actors = active
  for (const a of active) a.y -= offset
  if (g.decoy && (g.time >= g.decoy.until || h.floor !== g.decoy.floor)) g.decoy = null
  if (input.decoy) {
    distraction(g)
    if (g.decoy) Object.assign(g.decoy, { floor: h.floor, y: offset })
  }
  updateActors(g, dt)
  for (const a of active) a.y += offset
  for (let i = all.length - 1; i >= 0; i--) if (all[i].sinceDeath > 2.6) all.splice(i, 1)
  g.actors = all
  p.y = worldY
  h.local = false
  h.space = space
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
    if (!input.use) return false
    const e = cityGate(g)
    if (!e || g.siege?.remaining > 0) return false
    arrive(g, e)
    return true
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
  movement(g, input, dt)
  followStairs(g, input, dt)
  actions(g, input)
  if (g.phase !== 'heights') return true
  combat(g, input, dt)
  patrol(g, input, dt)
  if (!p.hp) finish(g, 'dead')
  else if (g.extraction) {
    g.extraction.progress = Math.min(1, g.extraction.progress + dt / 8)
    if (g.extraction.progress >= 1 - 1e-8) finish(g, 'extracted')
  }
  return true
}
