import { board, depart, railClock, switchRoute, trainSpace } from './tokyo-journey.mjs'
import { countRailVotes } from './tokyo-vote.mjs'
import { enterWard } from './tokyo-ward.mjs'
import { wardLayout } from './tokyo-layout.mjs'
import { wardSpace } from './tokyo-space.mjs'
import { rideView } from './tokyo-exit.mjs'
import { flyTokyo, panels, platformSpace, stepTokyo } from './tokyo.mjs'
import { readyForTransit } from './team-carry.mjs'
import { distance, clear, clamp, street } from './sim-space.mjs'

const crew = (g) => g.squad.filter((p) => !p.left)
const radio = (g, text) => g.events.push({ type: 'radio', text })
const transition = (p) =>
  Object.assign(p, {
    speed: 0,
    vy: 0,
    aim: 0,
    sprint: 0,
    reload: 0,
    melee: 0,
    jumpHeight: 0,
    lean: 0,
    prompt: null,
  })
const smooth = (x) => x * x * (3 - 2 * x)

export function flyTokyoTeam(g) {
  const x = g.player.x
  flyTokyo(g)
  g.player.x = x
  if (!g.halo) for (const p of crew(g)) p.z = 69
}
export function lineLanded(g) {
  for (const p of crew(g)) {
    const z = p.z < 23 ? 28 : p.z
    Object.assign(p, street(p.x, z, g), { y: 0, vy: 0, pitch: 0, stamina: 100 })
  }
}

// Seul l'opérateur fait le geste à la première personne. Les autres
// voient le mouvement du levier et peuvent toujours fouiller les caisses.
export function tokyoFrame(g, p) {
  if (!g.tokyo) return {}
  const { journey, ward, work, ...q } = g.tokyo
  if (journey) {
    const { entries, skip, ...publicPart } = journey
    q.journey = publicPart
  }
  if (ward) {
    const { visited, ...publicPart } = ward
    q.ward = publicPart
  }
  if (work && work.slot !== p.slot) q.remoteWork = work
  else q.work = work
  return { tokyo: q }
}

export function restoreTokyo(g) {
  const q = g.tokyo
  if (!q) return
  const r = q.journey
  g.baseSpace = q.ward
    ? wardSpace(q.ward.route)
    : r && r.stage !== 'boarding'
      ? trainSpace(r, r.stage === 'arrival')
      : platformSpace(q.doors)
}

export function validateTokyo(g) {
  const q = g.tokyo
  if (!q) return g.phase !== 'tokyo' && !(g.operation === 'tokyo' && ['drop', 'ground'].includes(g.phase))
  if (g.operation !== 'tokyo' || !['drop', 'tokyo'].includes(g.phase) || ![0, 1, 3].includes(q.doors))
    return false
  const r = q.journey
  const n = g.squad.length
  if (
    q.work &&
    (!Object.hasOwn(panels, q.work.code) ||
      q.work.code === 'X' ||
      !Number.isInteger(q.work.slot) ||
      !g.squad[q.work.slot] ||
      !Number.isFinite(q.work.elapsed) ||
      q.work.elapsed < 0 ||
      q.work.elapsed > panels[q.work.code].duration)
  )
    return false
  if (
    g.extraction &&
    (!Number.isFinite(g.extraction.progress) ||
      g.extraction.progress < 0 ||
      g.extraction.progress > 1 ||
      ![g.extraction.exit?.x, g.extraction.exit?.z].every(Number.isFinite))
  )
    return false
  if (!r) return !q.ward && (!g.extraction || g.extraction.exit?.code === 'X')
  if (
    g.phase !== 'tokyo' ||
    !q.signal ||
    q.outage ||
    q.work ||
    !Array.isArray(r.votes) ||
    r.votes.length !== n ||
    r.votes.some((v) => ![null, 'S', 'R'].includes(v))
  )
    return false
  if (
    ![r.time, r.metres, r.speed, r.gate, r.open, r.confirm].every(Number.isFinite) ||
    r.confirm < 0 ||
    r.confirm > 1
  )
    return false
  if (r.stage === 'boarding') {
    const seats = r.entries
    return (
      Array.isArray(seats) &&
      seats.length === n &&
      seats.every((s) => [s.x, s.z, s.pitch, s.yaw, s.offset, s.delay].every(Number.isFinite)) &&
      Array.isArray(r.skip) &&
      r.skip.length === n &&
      r.skip.every((b) => typeof b === 'boolean') &&
      !r.route &&
      !r.sealed &&
      !q.ward
    )
  }
  if (
    !['choice', 'isolate', 'travel', 'arrival', 'district'].includes(r.stage) ||
    !!r.sealed !== (r.stage !== 'isolate')
  )
    return false
  if (['choice', 'isolate'].includes(r.stage)) return !r.route && !q.ward && !g.extraction
  if (!['R', 'S'].includes(r.route) || !Number.isFinite(r.remaining) || r.remaining < 0) return false
  if (r.stage === 'district')
    return (
      q.ward?.route === r.route &&
      !!q.ward.done &&
      !!q.ward.visited &&
      (!g.extraction || (g.extraction.exit?.code === 'Z' && q.ward.done.T))
    )
  return !q.ward && (!g.extraction || (r.stage === 'arrival' && g.extraction.exit?.code === 'Y'))
}

export function lineUse(g, input, dt, pickup, carried) {
  if (carried && !g.tokyo.ward) return
  const p = g.player
  if (p.disconnected) return
  // Un porteur peut lancer l'évacuation Z. Ses mains restent occupées
  // pour les autres interactions et pour la fouille.
  if (carried && distance(p, wardLayout(g.tokyo.ward.route).posts.Z) > 5.5) return
  stepTokyo(g, input, dt, pickup)
}

function enterTrain(g, team) {
  board(g)
  const r = g.tokyo.journey
  r.votes = g.squad.map(() => null)
  r.skip = g.squad.map(() => false)
  r.confirm = 0
  // Le premier sur le seuil gagne une extrémité de l'allée, les
  // suivants entrent ensuite dans le sens de leur file sur le quai.
  const queue = team.slice().sort((a, b) => a.x - b.x || a.slot - b.slot)
  r.entries = g.squad.map((p) => {
    const i = queue.indexOf(p)
    const offset = (i - (team.length - 1) / 2) * 1.24
    return { x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch, offset, delay: i * 0.25 }
  })
  for (const p of team) transition(p)
  g.crossedAt = g.time
}

export function embark(g, inputs, dt) {
  const r = g.tokyo.journey,
    team = crew(g)
  r.time += dt
  const last = Math.max(...team.map((p) => r.entries[p.slot].delay))
  for (const p of team) {
    const e = r.entries[p.slot]
    const time = clamp(r.time - e.delay, 0, 3.54)
    const v = rideView({ player: p, railFilm: { ...e, time } })
    const s = smooth(clamp(time / 1.26, 0, 1))
    Object.assign(p, {
      x: v.x + e.offset * smooth(clamp((time - 1.81) / 1.69, 0, 1)),
      z: v.z,
      y: v.y - 1.6,
      yaw:
        Math.atan2(Math.sin(e.yaw), Math.cos(e.yaw)) * (1 - s) +
        (Math.PI / 2) * clamp((time - 2.2) / 1.22, 0, 1),
      pitch: e.pitch * (1 - s) + v.pitch * s,
    })
    if (inputs[p.slot].jump) r.skip[p.slot] = true
  }
  const progress = (r.time - last - 2.67) / 0.91
  if (r.open === 1 && progress > 0) g.events.push({ type: 'door', x: 5, z: -85 })
  r.open = 1 - smooth(clamp(progress, 0, 1))
  const skipped = team.filter((p) => r.skip[p.slot] && !p.disconnected).length
  if (r.time < 3.59 + last && skipped < team.length) {
    for (const p of team)
      p.prompt = { action: 'jump', text: 'Passer l’embarquement · ' + skipped + '/' + team.length }
    return
  }
  depart(g)
  for (const p of team)
    Object.assign(p, {
      x: 5.15 + r.entries[p.slot].offset,
      z: -85.4,
      y: 0,
      yaw: Math.PI / 2,
      pitch: 0,
      prompt: null,
    })
  delete r.entries
  delete r.skip
  g.crossedAt = g.time
}

function disembark(g, team) {
  enterWard(g)
  const { port, posts } = wardLayout(g.tokyo.ward.route)
  for (const [i, p] of team.entries()) {
    const step = (i - (team.length - 1) / 2) * 1.24
    transition(p)
    Object.assign(p, {
      x: posts.Y.x + (port ? 0 : step),
      z: posts.Y.z + (port ? step : 0),
      y: 0,
      yaw: port ? Math.PI / 2 : 0,
      pitch: 0,
    })
  }
  g.crossedAt = g.time
}

function assembly(g, dt) {
  const ride = g.extraction
  const team = crew(g)
  const exit = ride.exit
  const final = exit.code === 'Z'
  const radius = final ? 5.5 : exit.code === 'X' ? 4.5 : 3.75
  const near = (p) => distance(p, exit) <= radius && clear(p, exit, 0.9, 0.9, 0.04, g)
  if (!team.some(near)) {
    g.extraction = null
    radio(g, exit.code + ' · Regroupement annulé, point désert')
    return
  }
  const missing = team.filter(
    (p) =>
      !near(p) ||
      !readyForTransit(p) ||
      (!final && (!p.hp || p.carryPose || p.treatment || p.assist || p.jumpHeight > 0)),
  )
  ride.ready = team.length - missing.length
  ride.total = team.length
  if (missing.length) {
    ride.progress = 0
    const next = missing[0]
    const why = next.disconnected
      ? 'Hors ligne'
      : !next.hp
        ? 'Relever'
        : next.carryPose
          ? 'Déposer'
          : 'Attendre'
    g.tokyo.assembly =
      exit.code + ' · ' + ride.ready + '/' + ride.total + ' · ' + why + ' J' + (next.slot + 1)
    return
  }
  const duration = final ? 8 : 1
  ride.progress = Math.min(1, ride.progress + dt / duration)
  if (ride.progress < 1 - 1e-8) {
    g.tokyo.assembly =
      exit.code +
      ' · ' +
      ride.total +
      '/' +
      ride.total +
      ' · ' +
      (final ? 'Tenez ' : 'Passage ') +
      Math.ceil((1 - ride.progress) * duration) +
      ' s'
    return
  }
  ride.progress = 1
  if (exit.code === 'X') enterTrain(g, team)
  else if (exit.code === 'Y') disembark(g, team)
  else {
    g.outcome = 'extracted'
    g.rescues += team.filter((p) => p.carriedBy != null).length
  }
}

// Appelé une fois par pas après les mouvements, les tirs et les soins
// de toute l'équipe. Ni la traction ni le décompte ne dépendent du nombre de places.
export function teamTokyoStep(g, dt) {
  const q = g.tokyo,
    r = q.journey
  q.assembly = null
  if (q.work) {
    const p = g.squad[q.work.slot]
    if (!p.hp || p.left || p.disconnected || p.carryPose || p.reviving || p.treatment || p.assist) {
      q.work = null
      radio(g, 'Contact perdu · Panneau disponible')
    }
  }
  if (r && !q.ward) {
    r.time += dt
    if (r.stage === 'choice') {
      const choice = countRailVotes(g, dt)
      if (choice) switchRoute(g, choice)
    }
    railClock(g, dt)
  }
  if (g.extraction) assembly(g, dt)
}
