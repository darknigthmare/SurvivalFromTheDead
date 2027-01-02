import { spare } from './weapon-catalog.mjs'
import { salvage } from './salvage.mjs'
import { startAssists, advanceAssists } from './team-aid.mjs'
import { pactClock, underPact } from './team-pact.mjs'
import { boardingAction, finishFerry, ferryResult } from './team-ferry.mjs'
export { startFerry } from './team-ferry.mjs'
import { clear, distance, street, walkingSpace } from './sim-space.mjs'
import { traumaState, advanceTrauma, antidote } from './medical.mjs'
import { infect, treatPlayer, ration, placeCrate } from './sim-supplies.mjs'
import { updateActors, spawnPack } from './sim-actors.mjs'
import { advanceFront, callFront } from './sim-front.mjs'
import { revive } from './team-carry.mjs'
import { missionStep } from './mission.mjs'
import { buildCover } from './sim-cover.mjs'
import { tuned } from './armory.mjs'
import { movement, combat, interact } from './simulation.mjs'

const center = { x: 0, z: -5 }
export const teams = ['Remnants', 'Meridian']
const anchor = [
  [-33, 7],
  [33, -21],
]
const dt = 1 / 60

// Accès des Douanes et flanc des conteneurs. La voie d'arrivée et le
// premier abri dépendent du côté, jamais du nombre de frags.
function insertion(g, p, reentry) {
  const map = walkingSpace(g)
  const [x, z] = anchor[p.side - 1]
  const index = p.slot >> 1
  const slots = [
    [0, 0],
    [1, 1],
    [-1, -1],
    [0, 2],
    [0, -3],
    [-1, -4],
    [2, 4],
    [-3, 5],
    [-3, -7],
    [4, -5],
  ]
  let point,
    score = -Infinity
  for (let j = 0; j < slots.length; j++) {
    const [dx, dz] = slots[(j + index) % slots.length]
    const at = street(x + dx, z + dz, map)
    if (!clear(at, at, 0, 0, p.radius, map)) continue
    let safety = -j * 0.01
    for (const a of g.squad) {
      if (!a.hp || a.left || a === p) continue
      if (distance(a, at) < 1) safety -= 30
      if (a.side !== p.side && reentry) {
        if (clear(a, at, 1.58, 1.52, 0, g)) safety -= 10
        safety += Math.min(14, distance(a, at)) * 0.25
      }
    }
    if (clear(at, center, 1.6, 1.6, 0, g)) safety -= 3
    if (safety > score) {
      point = at
      score = safety
    }
  }
  point ??= street(x, z, map)
  Object.assign(p, point, {
    yaw: Math.atan2(point.x - center.x, point.z - center.z),
    pitch: 0,
    y: 0,
    vy: 0,
    down: 0,
    parkour: null,
    reviving: 0,
    hp: 100,
    armor: 25,
    stamina: 100,
    aim: 0,
    sprint: 0,
    crouch: 0,
    cooldown: 0,
    reload: 0,
    melee: 0,
    trauma: traumaState(),
    infection: 0,
    height: 1.8,
    protection: g.time + 2.5,
    arrived: g.time,
  })
  if (reentry) {
    const gun = tuned(p.gun, p.mods)
    p.ammo = gun.mag
    p.reserve = spare(gun) * 2
    p.medkits = 1
    p.grenades = Math.max(1, p.grenades ?? 0)
  }
}

export function startVersus(g) {
  g.duel = { position: center, points: [0, 0], winner: null, limit: 35, remaining: 150, status: 'libre' }
  // Une seule zone d'objectif, à pied. La horde et les obstacles restent actifs.
  for (const p of g.squad) if (!p.left) insertion(g, p, false)
  for (const p of g.squad)
    if (!p.left) {
      for (const a of g.actors)
        if (a.hp && distance(p, a) < 9) {
          Object.assign(a, street(a.x, a.z + (p.side === 1 ? 16 : -16), walkingSpace(g)))
        }
    }
  for (const [x, z] of [
    [-32, -1],
    [32, -7],
  ]) {
    placeCrate(g, 'medical', street(x, z, walkingSpace(g)))
  }
  g.events.push({ type: 'radio', text: 'Carrefour · Tenez le poste jusqu’à 35 points' })
}
function playerTurn(g, p, input, select) {
  select(g, p)
  const i = g.events.length
  if (Number.isFinite(input.yaw) && g.time - p.arrived > 0.15) p.yaw = input.yaw
  if (Number.isFinite(input.pitch) && g.time - p.arrived > 0.15) p.pitch = input.pitch
  p.prompt = null
  advanceTrauma(g, p, dt)
  if (p.infection) infect(g, { seconds: dt })
  if (!p.hp) return
  if (input.salvage) {
    salvage(g, input.salvage)
    input={}
  }
  treatPlayer(g, input, dt)
  if (input.ration) ration(g)
  if (input.antidote) antidote(g, p)
  movement(g, input, dt)
  if (input.build && !p.parkour?.busy) buildCover(g)
  if (!p.parkour?.busy && !revive(g, p, input, dt)) {
    if (!g.ferry || !boardingAction(g, p, input)) interact(g, input)
    if (input.fire || input.melee || input.grenade) p.protection = 0
    const actors = g.actors
    // Les volumes des autres joueurs n'existent que pour le rayon du tir.
    // Le serveur est seul à calculer la portée, la cadence et la pénétration.
    if ((input.fire || input.melee || p.melee || p.burstLeft) && !underPact(g.duel.pact))
      g.actors = [...actors, ...g.squad.filter((q) => q.side !== p.side && q.hp && !q.left)]
    try {
      combat(g, input, dt)
    } finally {
      g.actors = actors
    }
  }
  p.prompt = g.prompt
  for (const ev of g.events.slice(i))
    if (['shot', 'hit', 'kill', 'loot', 'empty', 'reload', 'heal'].includes(ev.type)) ev.slot ??= p.slot
}

export function scorePost(g, seconds) {
  const d = g.duel
  const living = [0, 0],
    on = [0, 0]
  for (const a of g.squad) {
    if (a.left) continue
    living[a.side - 1]++
    if (a.hp && !a.disconnected && distance(a, d.position) < 6 && a.y < 1.8) on[a.side - 1]++
  }
  const occupying = on[0] && on[1] ? -1 : on[0] ? 0 : on[1] ? 1 : null
  d.status = occupying === -1 ? 'disputé' : occupying === null ? 'libre' : teams[occupying]
  if (occupying != null && occupying !== -1) d.points[occupying] += seconds
  d.remaining = Math.max(0, d.remaining - seconds)
  const [a, b] = d.points
  if (!living[0] || !living[1]) d.winner = living[0] ? 1 : 2
  else if (Math.max(a, b) >= d.limit - 1e-7 || (!d.remaining && Math.floor(a) !== Math.floor(b)))
    d.winner = a > b ? 1 : 2
  else if (g.phaseTime > 180) d.winner = 0
  if (d.winner !== null) {
    g.outcome = 'ended'
    g.events.push({ type: 'end', text: d.winner ? teams[d.winner - 1] + ' · Victoire' : 'Temps écoulé' })
  }
}

export function versusStep(g, inputs, select) {
  if (g.ferry) pactClock(g)
  const all = g.squad.filter((p) => !p.left)
  if (!all.length) {
    if (g.wings) return
    g.outcome = 'dead'
    return
  }
  const leader = all.find((p) => p.hp) ?? all[0]
  select(g, leader)
  missionStep(g, dt)
  startAssists(g, inputs)
  // Alterner la priorité de résolution en cas de tirs simultanés.
  if (Math.round(g.time / dt) % 2) all.reverse()
  for (const p of all) if (p.hp) playerTurn(g, p, inputs[p.slot], select)
  select(g, leader)
  if (all.some((p) => p.hp)) updateActors(g, dt)
  advanceAssists(g, dt)
  for (const p of all)
    if (p.hp <= 0 && !p.eliminated) {
      if (!p.down) {
        p.down = 8
        p.speed = 0
        p.prompt = null
        p.reviving = 0
        p.parkour = null
        p.y = 0
      }
      p.down -= dt
      if (p.down <= 1e-7) {
        if (g.ferry && g.extraction) {
          p.down = 0
          p.eliminated = true
        } else insertion(g, p, true)
      }
    }
  if (g.phaseTime >= g.nextPack) {
    g.wave++
    g.nextPack += 12
    if (!callFront(g, 5)) spawnPack(g, 5, center, 20)
  }
  advanceFront(g)
  if (g.ferry) finishFerry(g, dt)
  else scorePost(g, dt)
}
export function duelView(g, p) {
  if (!g.duel) return {}
  const d = g.duel,
    i = p.side - 1
  const count = (side) => g.squad.filter((a) => a.side === side && a.hp && !a.left).length
  const state = {
    ...d,
    team: teams[i],
    blue: d.points[i],
    red: d.points[1 - i],
    blueCount: count(p.side),
    redCount: count(3 - p.side),
  }
  if (d.ferry) return { duel: state, war: state, outcome: ferryResult(g, p) }
  return { duel: state, war: state, outcome: g.outcome ? (d.winner === p.side ? 'victory' : 'dead') : null }
}
export function resultFor(g, p) {
  if (!g.duel || !g.outcome) return g
  if (g.duel.ferry) return { ...g, outcome: ferryResult(g, p) }
  return { ...g, outcome: g.duel.winner === p.side ? 'victory' : 'dead' }
}
