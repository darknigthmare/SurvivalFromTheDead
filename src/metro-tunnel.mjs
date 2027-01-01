import { terminal, platform, coachSolids, throughSolids, metroStops } from './metro-layout.mjs'
import { createSpace, move, clear, distance, navigator, walkingSpace, clamp } from './sim-space.mjs'
import { spawn, wound } from './sim-actors.mjs'
import { placeCrate } from './sim-supplies.mjs'
import { readyForTransit, releasePatients, checkCarriers } from './team-carry.mjs'

const x = terminal.x,
  z = platform.rail
export const emergency = { x: x + 6.84, z }
export const ladder = { x: 22, z: -1.84 }
export const brakeTime = 1.8
export const doorsAt = brakeTime + 0.6
export const restartAt = 5
export const boxes = []
function solid(kind, x, z, w, d, h = 3.35) {
  boxes.push({ kind, x, z, w, d, h })
}
// La coursive et le local électrique forment une boucle à deux entrées.
// La géométrie de la rame et celle de la galerie partagent le même repère.
solid('end', 19.85, 0.57, 0.3, 10.36)
solid('end', 64.15, -2.36, 0.3, 4.52)
solid('ledge', 42, -4.556, 44, 0.12, 0.17)
solid('north', 53.38, -0.068, 21.32, 0.28)
solid('north', 34, -0.068, 10, 0.28)
solid('north', 22.96, -0.068, 5.92, 0.28)
solid('end', 44.14, 2.93, 0.28, 6.15)
solid('north', 32, 5.93, 24.3, 0.28)
solid('unit', 33.42, 3.31, 5.64, 1.64, 2.19)
solid('unit', 26.03, 4.87, 2.2, 1.64, 1.58)
solid('drums', 45.32, -1.04, 2.27, 1.88, 1.35)
solid('drums', 40.32, -3.78, 1.85, 1.37, 0.94)
solid('unit', 20.44, -1.83, 0.88, 2.48, 2.54)
solid('drums', 58.8, -3.66, 2.89, 1.72, 1.55)
solid('drums', 62.8, -1.23, 1.73, 2.09, 1.08)

// La bande jaune longe le quai et laisse exactement la largeur des battants.
function doorway(body, edge, width) {
  const span = (width - 1.92) / 2
  return [-1, 1].map((s) => ({ ...body, x: x + s * (span * 0.5 + 0.96), w: span, z: edge }))
}
const cache = []
export function tunnelMap(linked) {
  const key = Number(Boolean(linked))
  if (cache[key]) return cache[key]
  const merged = []
  for (const o of linked ? throughSolids : coachSolids) {
    if (o.x === x && o.w === 16 && o.z > z) merged.push(...doorway(o, o.z, o.w))
    else merged.push(o)
  }
  for (const o of boxes) {
    if (o.kind !== 'ledge') merged.push(o)
    else {
      for (const [a, b] of [
        [20, x - 0.96],
        [x + 0.96, 64],
      ])
        merged.push({ ...o, x: (a + b) / 2, w: b - a })
    }
  }
  return (cache[key] = createSpace(merged, x, -6))
}

const note = (g, text, type = 'message', slot) => g.events.push({ type, text, slot })
const prompt = (g, text) => {
  g.prompt = { action: 'use', text }
  return true
}
const crew = (g) => (g.squad ?? [g.player]).filter((p) => !p.left)
const inside = (p) => p.z < z + 0.99
const exitReady = (g, p) =>
  readyForTransit(p) && distance(p, ladder) < 3.15 && clear(p, ladder, 1.25, 1.12, 0, g)
const near = (g, o, r) => distance(g.player, o) < r && clear(g.player, o, 1.24, 1.12, 0, g)
export function runGoal(g) {
  const m = g.metro,
    b = m.brake
  if (!b) return
  const elapsed = m.clock - b.at
  if (!b.open)
    return elapsed < brakeTime ? 'Freinage · Maintenez la visée pour tenir' : 'Ouverture de la coursive'
  if (g.player.z > z + 1.4)
    return '↑ Saint-Roch · ' + Math.ceil(distance(g.player, ladder)) + ' m · Retour voiture 01'
  const left = Math.ceil(restartAt - elapsed)
  return left > 0
    ? 'Vérification des freins · ' + left + ' s'
    : 'Repartir à l’avant ou sortir par la porte 01'
}

export function brakeAction(g, input) {
  const m = g.metro,
    b = m.brake,
    e = g.extraction
  if (!e) return false
  if (b?.open && near(g, ladder, 2.18)) {
    const all = crew(g),
      count = all.filter((p) => exitReady(g, p)).length
    if (count !== all.length) return prompt(g, 'Regroupement à la sortie · ' + count + '/' + all.length)
    if (input.use) b.escape = true
    return prompt(g, 'Remonter à Saint-Roch · Annuler le train')
  }
  if (!near(g, emergency, 1.83)) return false
  if (!b) {
    if (m.emergencyUsed || e.progress >= 1) return false
    if (m.clock - m.boardedAt < 0.85) return prompt(g, 'Frein d’urgence · Fermeture des portes')
    if (!input.use) return prompt(g, 'Frein d’urgence · Tunnel · Perdre le départ')
    m.brake = { at: m.clock, open: false }
    m.emergencyUsed = true
    e.progress = 0
    note(g, 'Freinage · Maintenez la visée pour tenir', 'siren')
    return true
  }
  const left = restartAt - (m.clock - b.at)
  if (left > 1e-8) return prompt(g, 'Freinage · Réarmement dans ' + Math.ceil(left) + ' s')
  const all = crew(g),
    count = all.filter((p) => p.hp && !p.disconnected && inside(p)).length
  if (count !== all.length) return prompt(g, 'Tous à bord et debout · ' + count + '/' + all.length)
  if (input.use) b.depart = true
  return prompt(g, 'Repartir · Défendre la rame 8 s')
}

function relaunch(g, restore) {
  const m = g.metro,
    b = m.brake
  m.clockAtStop = b.at
  m.brake = null
  m.boardedAt = m.clock
  m.restarted = true
  g.extraction.opens = m.clock
  g.extraction.progress = 0
  g.actors = g.actors.filter(inside)
  g.horde = g.actors.filter((a) => a.hp).length
  g.crates = g.crates.filter(inside)
  g.noise = g.decoy = null
  restore(m)
  g.navigate = navigator(g)
  note(g, 'Rame réarmée · Survivez huit secondes', 'motor')
}
function returnToPort(g, ascend, restore) {
  const m = g.metro
  const stop = metroStops[1]
  if (g.squad) releasePatients(g)
  // La station était en veille. Reprendre ses réserves et ses adversaires
  // sans recréer la réserve de Joliette ni le coffre de la seconde voiture.
  Object.assign(g, m.station)
  delete m.station
  m.aboard = false
  m.brake = null
  restore(m)
  ascend(g, stop)
  const { x, z, yaw } = g.player
  for (const [i, p] of crew(g).entries()) {
    const spot = { x, z: z + (i - (crew(g).length - 1) * 0.5) * 0.81 }
    Object.assign(p, clear(spot, spot, 0, 0, p.radius, walkingSpace(g)) ? spot : { x, z }, {
      y: 0,
      vy: 0,
      speed: 0,
      yaw,
      pitch: 0,
      prompt: null,
      reviving: 0,
      arrived: g.time,
    })
  }
  g.crossedAt = g.time
}
function impulse(g, b, dt) {
  const t = g.metro.clock - b.at
  // Intégrer le déplacement relatif du corps dans la rame. Les montants,
  // banquettes et cloisons bloquent le glissement comme la marche ordinaire.
  const displacement = (s) => (2.92 * (1 - Math.cos(Math.PI * clamp((s - 0.24) / 1.31, 0, 1)))) / 2
  const dx = displacement(t) - displacement(t - dt)
  if (dx <= 0) return
  const team = crew(g)
  for (const p of [...team, ...g.actors]) {
    if (!p.hp || p.carriedBy != null || p.carryPose === 'rear') continue
    const player = team.includes(p)
    const braced = player && p.aim > 0.42
    const old = p.x
    move(p, braced ? 0.14 * dx : dx, 0, false, g)
    if (!braced && old + dx - p.x > 0.016 && p.brakeHit !== b.at) {
      p.brakeHit = b.at
      wound(g, { x: p.x - 1, z: p.z, kind: 'brake' }, p, player ? 9 : 28)
      if (player) note(g, 'Choc contre la paroi', 'message', p.slot)
    }
  }
  if (g.squad) checkCarriers(g)
}

// Un seul passage par pas d'horloge, y compris si quatre joueurs ont
// actionné simultanément les commandes.
export function brakeStep(g, dt, restore, ascend) {
  const m = g.metro,
    b = m.brake
  if (!b) return false
  const elapsed = m.clock - b.at
  if (!b.open) {
    impulse(g, b, dt)
    if (elapsed < doorsAt - 1e-8) return true
    b.open = true
    restore(m)
    g.navigate = navigator(g)
    g.noise = { x, z, until: g.time + 6 }
    for (const [kind, x, z] of [
      ['walker', 36, -2.25],
      ['runner', 29.5, 2.18],
      ['armored', 23.31, 1.95],
    ].slice(0, g.squad?.length > 2 ? 3 : 2)) {
      spawn(g, kind, { x, z })
    }
    placeCrate(g, 'medical', { x: 61.35, z: -2.65 })
    placeCrate(g, 'treasure', { x: 39.22, z: 4.54 })
    note(g, 'Porte 01 · Coursive ouverte · Sortie côté voiture 02', 'door')
  } else if (b.escape && crew(g).every((p) => exitReady(g, p))) returnToPort(g, ascend, restore)
  else if (b.depart && crew(g).every((p) => p.hp && !p.disconnected && inside(p))) relaunch(g, restore)
  else b.escape = b.depart = false
  return true
}
