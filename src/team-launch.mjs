import { street, walkingSpace, navigator } from './sim-space.mjs'
import { fieldHooks } from './vehicles.mjs'
import { land } from './simulation.mjs'
import { startFerry, versusStep } from './versus.mjs'

const dt = 1 / 60
const flights = ['NEX-13', 'NEX-19']
// Deux états de soute indépendants. Seul l'équipage est partagé avec le
// registre permanent. Aucun numéro de siège client ne change de propriétaire.
export function splitFormation(g, createTeam) {
  g.ferry = true
  g.wings = [0, 1].map((n) => {
    const crew = g.squad.filter((p) => p.side === n + 1)
    const w = createTeam(
      crew.map((p) => p.gun),
      g.seed + n,
    )
    w.airOffset = n ? 33 : -33
    w.intro = g.intro
    w.halo = g.halo
    const columns = Math.min(5, crew.length)
    crew.forEach((p, i) => {
      p.airborne = true
      p.x = ((i % columns) - (columns - 1) / 2) * 1.04
      p.z = 6.75 - Math.floor(i / columns) * 0.94
    })
    for (const k of ['squad', 'player', 'raid', 'hooks', 'navigate']) delete w[k]
    return w
  })
  g.intro = 0
}

export function cargoState(g, p) {
  const wing = g.wings?.[p.side - 1]
  if (!wing) return
  const squad = g.squad.filter((a) => a.side === p.side)
  const state = {
    ...wing,
    squad,
    events: g.events.filter((e) => !e.wing || e.wing === p.side),
  }
  return { state, slot: squad.indexOf(p), flight: flights[p.side - 1] }
}

function flyWing(g, n, commands, teamStep) {
  const w = g.wings[n]
  if (!w) return
  const crew = g.squad.filter((p) => p.side === n + 1)
  const slots = crew.map((p) => p.slot)
  const inCabin = w.phase === 'plane'
  w.squad = crew
  w.player = crew[0]
  w.raid = crew[0].raid
  w.hooks = fieldHooks()
  w.navigate ??= navigator(w)
  try {
    crew.forEach((p, i) => (p.slot = i))
    teamStep(
      w,
      slots.map((slot) => commands[slot]),
    )
  } finally {
    crew.forEach((p, i) => (p.slot = slots[i]))
    for (const k of ['squad', 'player', 'raid', 'hooks', 'vehicle']) delete w[k]
  }
  if (inCabin && w.phase === 'drop') {
    // Répartir les grandes formations sur plusieurs rangées. Express suit
    // le même axe que HALO même si la descente y est plus courte.
    const cols = Math.min(8, crew.length)
    if (w.insert?.exit) {
      const paths = w.insert.exit.paths
      w.insert.exit.paths = Object.fromEntries(slots.map((slot, i) => [slot, paths[i]]))
    }
    crew.forEach((p, i) => {
      if (p.left) return
      const x = ((i % cols) - (cols - 1) * 0.5) * 1.4
      p.x = (w.halo ? w.insert.x : w.airOffset) + x
      p.z += Math.floor(i / cols) * 1.5
      p.manifest = w.flightReport
    })
  }
  for (const e of w.events) g.events.push({ ...e, wing: n + 1, slot: slots[e.slot] })
  w.events.length = 0
  if (w.phase !== 'ground' && !w.outcome) return
  g.wings[n] = null
  const alive = crew.find((p) => p.hp && !p.left)
  if (alive && !g.duel) {
    g.player = alive
    g.raid = alive.raid
    g.weapon = alive.gun
    g.actors = []
    g.crates = []
    g.horde = 0
    land(g)
    startFerry(g)
  }
  const map = walkingSpace(g)
  for (const p of crew) {
    p.airborne = false
    if (!p.hp || p.left) {
      p.eliminated = true
      p.down = 0
      continue
    }
    const at =
      w.halo && p.descent?.ground != null
        ? { y: p.parkour?.top ?? 0 }
        : { ...street(p.x, p.z, map), y: 0, pitch: 0 }
    Object.assign(p, at, {
      vy: 0,
      height: 1.8,
      protection: g.time + 2.5,
      arrived: g.time,
      prompt: null,
      reviving: 0,
    })
  }
}

// Le premier groupe peut se déplacer, affronter les infectés et piller le
// port dès le contact. Les occupants du vol suivant n'ont ni corps, ni
// trajectoire visible, ni droit de tir sur la carte de l'autre groupe.
export function formationStep(g, commands, tick, read, select) {
  g.time += dt
  if (g.duel) g.phaseTime += dt
  for (const i of [0, 1]) flyWing(g, i, commands, tick)
  if (!g.wings.some(Boolean)) delete g.wings
  if (!g.duel) {
    if (!g.wings) g.outcome = 'dead'
    return
  }
  const crew = g.squad
  if (g.wings) {
    g.squad = crew.map((p) => (p.airborne ? { slot: p.slot, left: true, hp: 0, side: p.side } : p))
  }
  try {
    versusStep(
      g,
      g.squad.map((p) => read(p.disconnected ? null : commands[p.slot])),
      select,
    )
  } finally {
    g.squad = crew
  }
}
