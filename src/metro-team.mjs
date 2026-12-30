import { actions, ascend, descend, restoreMetroSpace, surfaceStop } from './metro.mjs'
import { metroStops, platform, terminal, service } from './metro-layout.mjs'
import { clear, distance, navigator, walkingSpace } from './sim-space.mjs'
import { spawn } from './sim-actors.mjs'
import { readyForTransit, releasePatients } from './team-carry.mjs'

// Les deux ascenseurs séparent les espaces de jeu. Aucun corps ne reste
// simulé à l'étage précédent. Un seul bouton commande la cabine groupée.
function relocate(p, x, z, yaw) {
  Object.assign(p, {
    x,
    z,
    yaw,
    y: 0,
    vy: 0,
    pitch: 0,
    speed: 0,
    sprint: 0,
    aim: 0,
    parkour: null,
    reviving: 0,
    prompt: null,
  })
}
function eligible(g, p, origin) {
  return (
    readyForTransit(p) &&
    !p.parkour &&
    p.y < 0.15 &&
    distance(p, origin) < 4.2 &&
    clear(p, origin, 1.42, 1.12, 0, g)
  )
}
export function lift(g, input) {
  if (g.extraction || g.metro?.aboard || g.player.y > 0.15 || g.player.parkour) return false
  const up = g.phase === 'metro'
  const stop = up
    ? metroStops.find((s) => distance(g.player, s.lift) < 2.35 && clear(g.player, s.lift, 1.42, 1.12, 0, g))
    : surfaceStop(g)
  if (!stop) return false
  const origin = up ? stop.lift : { x: stop.x + stop.direction * 0.18, z: stop.z }
  const crew = g.squad.filter((p) => !p.left)
  const near = crew.filter((p) => eligible(g, p, origin)).length
  const ready = crew.length === near
  const text =
    (ready ? (up ? 'Remonter · ' : 'Descendre · ') : 'Regroupez-vous · ') +
    stop.name +
    ' · ' +
    near +
    '/' +
    crew.length
  g.prompt = { action: 'use', text }
  if (!input.use) return true
  if (!ready) {
    g.events.push({ type: 'message', text: 'Ascenseur · Rejoignez ' + stop.name + ' à pied' })
    return true
  }
  releasePatients(g)
  if (up) ascend(g, stop)
  else descend(g, stop)
  const { x, z, yaw } = g.player
  for (const [i, p] of crew.entries()) {
    const dx = (i - (crew.length - 1) * 0.5) * 0.84
    const point = up ? { x, z: z + dx } : { x: x + dx, z }
    const area = walkingSpace(g)
    const spot = clear(point, point, 0, 0, p.radius, area) ? point : { x, z }
    relocate(p, spot.x, spot.z, yaw)
  }
  return true
}
export function subwayUse(g, input, transport = false) {
  if (g.metro.aboard || g.extraction || lift(g, input)) return
  const old = g.prompt
  actions(g, input, transport)
  g.prompt ??= old
}

function board(g, crew) {
  const m = g.metro
  const x = terminal.x,
    z = platform.rail
  releasePatients(g)
  m.aboard = true
  m.boardedAt = m.clock
  restoreMetroSpace(m)
  // La rame fermée est le dernier espace jouable. Aucun acteur ni aucun
  // tir provenant du quai ne peut traverser les flancs du train.
  g.actors = []
  g.horde = 0
  g.crates = []
  g.wave = 4
  g.navigate = navigator(g)
  g.decoy = g.noise = g.prompt = null
  for (const [i, p] of crew.entries()) {
    const side = i % 2 === 0 ? -1 : 1
    const row = i < 2 ? -0.4 : 0.36
    relocate(p, x + side * (i < 2 ? 0.53 : 1.65), z + (crew.length > 2 ? row : 0), (-side * Math.PI) / 2)
  }
  for (const side of [-1, 1]) {
    const count = crew.length > 2 ? 2 : 1
    for (let j = 0; j < count; j++) {
      const a = spawn(g, j ? 'sleeper' : 'walker', { x: x + side * (j ? 7.12 : 5.76), z })
      a.cooldown = 1.6
    }
  }
  g.events.push({ type: 'call', text: 'Dans la rame · Couvrez les deux extrémités' })
}

// Si l'équipe a manqué la première rame, l'alarme atteint la galerie.
// Une seule arrivée par sortie, à l'abri des regards depuis les deux quais.
function reinforce(g, crew) {
  g.metro.alerted = true
  const before = g.actors.length
  for (const [i, x] of [30, 27, 34, 32].entries()) {
    if (i >= crew.length || g.horde >= 16) break
    const site = { x, z: 6.34 }
    if (!clear(site, site, 0, 0, 0.4, g) || g.actors.some((a) => a.hp && distance(site, a) < 1.2)) continue
    if (crew.some((p) => distance(site, p) < 16 || clear(p, site, 1.6 + p.y, 1.7, 0, g))) continue
    spawn(g, i % 2 === 0 ? 'runner' : 'walker', site)
  }
  if (g.actors.length > before)
    g.events.push({ type: 'message', text: 'Renforts infectés · Surveillez la galerie' })
}

// Une réservation reste valable tant qu'au moins un équipier attend sur le
// marquage. Un retardataire fait manquer le train, jamais gagner à distance.
export function teamTrain(g, dt) {
  const m = g.metro,
    e = g.extraction
  if (!e) return
  const crew = g.squad.filter((p) => !p.left)
  if (m.aboard) {
    e.progress = Math.min(1, e.progress + dt / 8)
    if (e.progress >= 1 - 1e-8) {
      e.progress = 1
      if (crew.every((p) => p.hp && !p.disconnected)) g.outcome = 'extracted'
    }
    return
  }
  const nearby = crew.filter((p) => distance(terminal, p) <= 3.32)
  if (!nearby.length) {
    g.extraction = null
    g.events.push({ type: 'message', text: 'Quai quitté · Embarquement annulé' })
    return
  }
  if (!m.alerted && e.opens - m.clock >= 11) reinforce(g, crew)
  if (m.clock < e.opens) return
  const trip = service(m.clock)
  if (trip.wait > 0) {
    e.opens = m.clock + trip.wait
    g.events.push({ type: 'message', text: 'Rame manquée · Départ suivant réservé' })
    return
  }
  if (nearby.length === crew.length && crew.every(readyForTransit) && trip.doors >= 0.95) board(g, crew)
}

export function metroSnapshot(m) {
  if (!m) return null
  return { power: m.power, clock: m.clock, aboard: m.aboard, boardedAt: m.boardedAt }
}
