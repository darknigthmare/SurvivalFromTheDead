import { eyeLine } from './stance.mjs'
import { activate, createPopulation, deactivate } from './horde-aggregate.mjs'
import { random, spawn } from './sim-actors.mjs'
import { infected, waveKind } from './infected.mjs'
import { clear, distance, move, street } from './sim-space.mjs'

const interval = 0.25
const waves = 3,
  duration = 20,
  groupsPerWave = 6
const fronts = waves * groupsPerWave

export function createSiege() {
  const population = 720
  return {
    ...createPopulation(population),
    population,
    groups: [],
    remaining: waves * duration,
    cursor: 0,
    credit: 0,
    next: 0,
  }
}

export function startSiege(g) {
  const s = g.siege
  activate(s, g.horde)
  for (const a of g.actors) a.enlisted = true
  // Each of the six approaches releases in turn. Later waves reinforce a
  // different bearing so following a single street is not a permanent refuge.
  for (let i = 0; i < fronts; i++) {
    const wave = 1 + Math.floor(i / groupsPerWave)
    const angle = (i / groupsPerWave + 0.067 * wave) * Math.PI * 2
    const radius = 26 + wave * 11
    const pos = street(g.player.x + Math.cos(angle) * radius, g.player.z + Math.sin(angle) * radius, g)
    s.groups.push({
      ...pos,
      wave,
      radius: 0.48,
      count: Math.floor(s.reserve / fronts) + Number(i < s.reserve % fronts),
    })
  }
  g.events.push({ type: 'message', text: 'Siège · Trois vagues avant l’évacuation' })
}

// Conservative visibility test. Never materialise close by, nor on an
// unobstructed forward hemisphere of any surviving member of a squad.
function hidden(g, pos, minRange) {
  function unseen(p) {
    if (!p.hp || p.left) return true
    const d = distance(p, pos)
    if (d < minRange) return false
    const forward = (p.x - pos.x) * Math.sin(p.yaw) + (p.z - pos.z) * Math.cos(p.yaw)
    return forward < -0.08 * d || !clear(p, pos, p.y + eyeLine(p), 2.1, 0)
  }
  return g.squad ? g.squad.every(unseen) : unseen(g.player)
}

function retire(g) {
  const s = g.siege
  for (let i = g.actors.length - 1; i >= 0; i--) {
    const a = g.actors[i]
    if (!a.enlisted || a.vault || a.hp !== infected[a.kind].hp || a.hit || !hidden(g, a, 61)) continue
    let group = s.groups.find((b) => b.wave <= g.wave && distance(a, b) < 7)
    if (!group) {
      group = { x: a.x, z: a.z, wave: g.wave, radius: 0.48, count: 0 }
      s.groups.push(group)
    }
    group.count++
    deactivate(s, 1)
    g.actors.splice(i, 1)
    g.horde--
  }
}

function march(g, b) {
  const decoy = g.decoy && g.time - g.decoy.start > 0.6 && distance(b, g.decoy) < 38
  const noise = g.noise?.until > g.time && distance(b, g.noise) < 55 * (g.noise.radius ?? 1)
  const focus = decoy ? g.decoy : noise ? g.noise : g.player
  if (distance(b, focus) < 20) return
  const waypoint = (decoy ? g.decoy.navigate : g.navigate)(b, focus, g.time)
  const d = distance(waypoint, b)
  if (d < 0.001) return
  const r = Math.min(1, ((2.25 + 0.42 * g.wave) * interval) / d)
  move(b, (waypoint.x - b.x) * r, (waypoint.z - b.z) * r, false, g)
}

function release(g, b, index) {
  if (distance(g.player, b) > 42) return false
  for (let i = 0; i < 4; i++) {
    const angle = random(g) * Math.PI * 2
    const r = 2 + random(g) * 5
    const pos = street(b.x + Math.cos(angle) * r, b.z + Math.sin(angle) * r, g)
    if (
      !hidden(g, pos, 15) ||
      distance(b, pos) > 8 ||
      !clear(b, pos, 0, 0, 0.32, g) ||
      g.actors.some((a) => distance(a, pos) < 1.17)
    )
      continue
    const kind = waveKind(g, random(g), pos)
    const a = spawn(g, kind === 'sleeper' ? 'walker' : kind, pos)
    if (!a) return false
    a.enlisted = true
    a.flank = (index % 3) - 1
    activate(g.siege, 1)
    b.count--
    return true
  }
  return false
}

export function stepSiege(g) {
  const s = g.siege
  const t = g.phaseTime + 1e-8
  const wave = Math.min(waves, 1 + Math.floor(t / duration))
  if (g.wave !== wave) {
    g.wave = wave
    g.events.push({ type: 'message', text: 'Siège · Vague ' + wave + ' sur 3' })
  }
  if (s.remaining > 0 && t >= waves * duration)
    g.events.push({ type: 'message', text: 'Balises actives · Rejoignez les secours' })
  s.remaining = Math.max(0, waves * duration - t)
  if (t < s.next) return
  s.next += interval
  retire(g)
  const groups = s.groups
  for (const b of groups) if (b.count && b.wave <= wave) march(g, b)
  // Limit arrivals per tick so a turn of the camera never spawns the full
  // backlog at once. The ledger conserves active + reserve + eliminated.
  s.credit = Math.min(3, s.credit + interval * (g.extraction ? 6 : [0, 1.35, 2.35, 4.2][wave]))
  const limit = Math.min(g.actorBudget, [0, 30, 50, 112][wave])
  for (let i = 0; i < groups.length && s.credit >= 1 && g.actors.length < limit; ++i) {
    const index = s.cursor++ % groups.length
    const b = groups[index]
    if (b.count && b.wave <= wave && release(g, b, index)) s.credit--
  }
}
