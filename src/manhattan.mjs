import { startCouriers, courierUse, stepCouriers, courierGoal } from './manhattan-couriers.mjs'
import { cityUse } from './city-services.mjs'
import { dispatchEntries, archiveRescue, trailSide } from './manhattan-journal.mjs'
import { clear, distance, navigator, street } from './sim-space.mjs'
import { safeSpawn, spawn } from './sim-actors.mjs'
import { alarm } from './tension.mjs'
import { placeCrate } from './sim-supplies.mjs'
import { earthPosts } from './earth.mjs'
import { divideReward, regroup } from './operations.mjs'
import { readyForTransit } from './team-carry.mjs'
import {
  backStreets,
  doorRoom,
  interiorGates,
  lobby,
  nySpace,
  rooms,
  stationsOf,
} from './manhattan-layout.mjs'

const say = (g, text, type = 'radio') => g.events.push({ type, text })
const crew = (g) => g.squad.filter((p) => !p.left)
const open = (g) => ['A', 'B'].every((c) => g.earth.recovered.includes(c))
const reachable = (g, p, v, range) => distance(p, v) <= range && clear(p, v, 0.82, 0.82, 0, g)
const escape = (code) => code === 'X' || code === 'Y'
const gate = (g, code) => g.manhattan.room === 'street' || ['0', '1', '2'].includes(code)

export function flyManhattan(g) {
  g.sector = 'nyc'
  g.baseSpace = nySpace('street')
  const posts = earthPosts(g.baseSpace)
  for (const p of posts) p.name = rooms[doorRoom(p.code)]?.name ?? 'Secours de surface'
  g.earth = { id: 'nyc', posts, recovered: [], activated: false }
  g.vehicles = []
  g.destructibles = []
  g.manhattan = { room: 'street', hidden: {}, alarm: 0, stamp: 0, task: null, passage: null, called: [] }
  if (!g.halo) for (const p of crew(g)) p.z = 69
}
export function manhattanLanded(g) {
  dispatchEntries(g)
  startCouriers(g)
  for (const p of crew(g)) Object.assign(p, { ...street(p.x, p.z, g), y: 0, vy: 0, stamina: 100 })
  if (g.manhattan.log?.length) say(g, 'Remnants · Secours 3 vers A et 4 vers B ouverts. Carte mise à jour.')
  else say(g, 'Manhattan · Sérum au dispensaire A, indicatifs dans l’immeuble B. Traversez ensemble.')
}
export function restoreManhattan(g) {
  if (!g.manhattan) return
  if (g.operation !== 'nyc' || g.earth?.id !== 'nyc') throw Error('Relais Manhattan incohérent')
  g.baseSpace = nySpace(g.manhattan.room, trailSide(g.manhattan))
}
export function nyFrame(g) {
  if (g.operation !== 'nyc') return {}
  const { hidden, ...m } = g.manhattan ?? {}
  return { sector: 'nyc', earth: g.earth, manhattan: g.manhattan ? m : null }
}

export function manhattanTarget(g) {
  const m = g.manhattan
  if (!m || g.phase !== 'earth') return null
  const p = g.player,
    places = stationsOf(g)
  const code = m.task?.code ?? m.passage?.exit.code ?? g.extraction?.exit.code
  if (code) return places.find((v) => v.code === code)
  const nearest = (options) => options.sort((a, b) => distance(a, p) - distance(b, p))[0]
  if (m.room === 'street')
    return nearest(
      places.filter((v) =>
        open(g)
          ? ['X', 'C'].includes(v.code)
          : ['A', 'B'].includes(v.site ?? v.code) && !g.earth.recovered.includes(v.site ?? v.code),
      ),
    )
  const task = places.find((v) => v.code === rooms[m.room].code)
  if (!g.earth.recovered.includes(task.code)) return task
  if (m.room === 'station' && open(g)) return places.find((v) => v.code === 'Y')
  return nearest([...interiorGates])
}
export function manhattanGoal(g) {
  const m = g.manhattan,
    gate = m.passage ?? g.extraction
  if (gate)
    return gate.ready < gate.total
      ? 'Regroupement · ' + gate.exit.code + ' · ' + gate.ready + '/' + gate.total
      : gate.exit.name + ' · ' + Math.ceil((1 - gate.progress) * (m.passage ? 1 : 8)) + ' s'
  if (m.task) return rooms[m.room].task + ' · ' + Math.floor(m.task.progress * 100) + ' %'
  const dispatch = courierGoal(g)
  if(dispatch) return dispatch
  if (open(g) && m.room === 'street') return 'X · Rue ou C · Station puis Y · Quai'
  const point = manhattanTarget(g)
  return (
    (g.time < m.alarm ? 'Alarme · ' : '') +
    (point
      ? point.code + ' · ' + point.name + ' · ' + Math.ceil(distance(g.player, point)) + ' m'
      : 'Rassemblez l’équipe')
  )
}

function intercept(g, at, streetSide) {
  const n = alarm(g, streetSide ? 7 : 4)
  let limit = n
  for (let i = 0; i < 20 && i < n * 3; i++) {
    const a = 2.4 * i,
      d = streetSide ? 21 + (i % 6) : 14 + (i % 3)
    const spot = street(at.x + Math.sin(a) * d, at.z + Math.cos(a) * d, g)
    if (!safeSpawn(g, spot, streetSide ? 13 : 8) || g.actors.some((b) => distance(spot, b) < 1.9)) continue
    const body = spawn(g, i % 4 === 0 ? 'runner' : 'walker', spot)
    if (body) body.rally = { ...at, until: g.time + 16, navigate: navigator(g) }
    if (--limit === 0) break
  }
}
function furnish(g) {
  const room = g.manhattan.room
  for (const [x, z, kind] of [
    [-15, -9, 'walker'],
    [15, -8, 'walker'],
    [1, -11, 'sleeper'],
    [-11, 1, 'walker'],
    [11, 0, 'runner'],
  ]) {
    const at = street(x, z, g)
    if (safeSpawn(g, at, 8)) spawn(g, kind, at)
  }
  for (const [x, z, kind] of [
    [-9, 11, 'ammo'],
    [8, 11, room === 'clinic' ? 'medical' : 'supply'],
    [-16, -12, 'treasure'],
  ])
    placeCrate(g, kind, street(x, z, g))
}
function arrival(g, center, inside) {
  const placed = []
  for (const p of crew(g)) {
    let spot
    for (let i = 0; i < 36; i++) {
      const angle = i * 2.4
      const next = street(
        center.x + Math.cos(angle) * (1 + i * 0.11),
        center.z + Math.sin(angle) * (1 + i * 0.11),
        g,
      )
      if (
        !clear(center, next, 0, 0, 0.32, g) ||
        placed.some((v) => distance(v, next) < 1) ||
        g.actors.some((a) => a.hp && distance(a, next) < 1.1)
      )
        continue
      spot = next
      break
    }
    placed.push(spot ?? center)
    Object.assign(p, spot ?? center, {
      y: 0,
      vy: 0,
      pitch: 0,
      yaw: inside ? 0 : p.yaw,
      prompt: null,
      speed: 0,
    })
  }
}
function cross(g, exit) {
  const m = g.manhattan
  const inside = m.room === 'street'
  const destination = inside ? doorRoom(exit.site ?? exit.code) : 'street'
  if (!inside && exit.code !== '0' && m.room !== 'station') {
    m.trail ??= {}
    m.trail[rooms[m.room].code] = Number(exit.code)
  }
  const post = inside ? exit : g.earth.posts.find((v) => v.code === rooms[m.room].code)
  const center = inside
    ? exit.door
      ? { x: exit.door === 1 ? -15.9 : 15.9, z: 2 }
      : lobby
    : backStreets(post)[Number(exit.code)]
  const old = (m.hidden[m.room] = {})
  const next = m.hidden[destination]
  for (const field of ['actors', 'crates', 'horde', 'noise', 'decoy', 'scents']) {
    old[field] = g[field]
    g[field] = next?.[field] ?? (['noise', 'decoy'].includes(field) ? null : field === 'horde' ? 0 : [])
  }
  delete m.hidden[destination]
  m.room = destination
  m.task = m.passage = g.extraction = g.prompt = null
  m.stamp = g.time
  restoreManhattan(g)
  g.navigate = navigator(g)
  if (g.decoy) g.decoy.navigate = navigator(g)
  for (const a of g.actors) {
    a.think = 0
    a.target = a.waypoint = null
    if (a.rally) a.rally.navigate = navigator(g)
  }
  arrival(g, center, inside)
  if (inside && exit.door) for (const p of crew(g)) p.yaw = (exit.door === 1 ? -1 : 1) * Math.PI * 0.35
  if (!next) furnish(g)
  if (!inside && m.alarm > g.time) g.noise = { ...center, until: m.alarm }
  say(
    g,
    inside
      ? exit.door
        ? 'Remnants · Suivez les rubans verts vers la brèche ' + (exit.door === 1 ? 'ouest' : 'est')
        : rooms[destination].name + ' · 0 vers l’entrée, 1 et 2 vers les issues de secours'
      : 'Retour en rue · ' + exit.name,
    'door',
  )
}

export function manhattanUse(g, input, pickup, carried) {
  const m = g.manhattan,
    p = g.player
  if (m.passage || g.extraction || g.time < m.stamp + 0.38) return
  const v = stationsOf(g).find((v) => reachable(g, p, v, escape(v.code) ? 4.2 : gate(g, v.code) ? 3.1 : 2.22))
  if (!v) {
    if (carried) return
    const crate = g.crates.find((c) => reachable(g, p, c, 2.4))
    if (crate) {
      g.prompt = { action: 'use', text: 'Fouiller le lot' }
      if (input.use) pickup(g, crate)
    } else if (!courierUse(g,input)) cityUse(g,input)
    return
  }
  const code = v.code
  const out = escape(code)
  const doorway = gate(g, code)
  const task = !out && !doorway
  let label = out ? 'Évacuer · ' + v.name + ' · 8 s' : doorway ? 'Rejoindre · ' + v.name : v.name
  if (task && g.earth.recovered.includes(code)) return
  const reason =
    out && !open(g)
      ? 'Récupérez A et B'
      : code === 'Y' && !g.earth.recovered.includes('C')
        ? 'Alimentez la rame à C'
        : task && carried
          ? 'Déposez le blessé'
          : task && m.task
            ? 'Intervention en cours'
            : null
  g.prompt = { action: 'use', text: reason ?? label }
  if (reason || !input.use) return
  if (task) {
    m.task = { slot: p.slot, code, progress: 0 }
    return
  }
  const group = { exit: v, progress: 0, ready: 0, total: crew(g).length }
  if (!out) {
    m.passage = group
    say(g, 'Rassemblement · ' + v.name)
    return
  }
  g.extraction = group
  if (!m.called.includes(code)) {
    m.called.push(code)
    g.wave++
    if (code === 'X') {
      g.noise = { x: v.x, z: v.z, until: g.time + 15 }
      intercept(g, v, true)
    }
  }
  say(g, 'Secours demandés · Gardez toute l’équipe dans la zone', 'call')
}

export function teamManhattanStep(g, dt) {
  const m = g.manhattan,
    task = m.task
  if (task) {
    const room = rooms[m.room],
      p = g.squad[task.slot]
    if (!p?.hp || p.left || p.disconnected || p.carryPose || !reachable(g, p, room.point, 2.22)) {
      m.task = null
      say(g, 'Contact perdu · Action interrompue')
    } else if ((task.progress += dt / room.seconds) >= 1 - 1e-8) {
      m.task = null
      g.earth.recovered.push(task.code)
      divideReward(g, room.share)
      if (task.code === 'A') for (const q of crew(g)) q.medkits++
      if (task.code === 'C') {
        m.alarm = 0
        m.trainAt = g.time
        say(g, 'Ligne sous tension · Train Y au nord du quai')
      } else {
        m.alarm = g.time + 18
        g.noise = { ...room.point, until: m.alarm }
        intercept(g, room.point, false)
        say(
          g,
          (task.code === 'A' ? 'Sérum sécurisé · Un soin chacun' : 'Indicatifs chargés') +
            ' · Alarme ! Repli par 1 ou 2',
          'call',
        )
      }
    }
  }
  stepCouriers(g,dt)
  const active = m.passage ?? g.extraction
  if (!active) return
  const people = crew(g)
  const near = (p) => reachable(g, p, active.exit, m.passage ? 5 : 5.4)
  if (!people.some((p) => near(p) && p.hp && !p.disconnected)) {
    m.passage = g.extraction = null
    say(g, 'Zone quittée · Rassemblement annulé')
    return
  }
  if (!regroup(active, people, (p) => readyForTransit(p) && near(p))) return
  active.progress += dt / (m.passage ? 1 : 8)
  if (active.progress < 1 - 1e-8) return
  if (m.passage) return cross(g, active.exit)
  g.rescues += people.filter((p) => p.carriedBy != null).length
  archiveRescue(g, active.exit.code, people.length)
  g.outcome = 'extracted'
  active.progress = 1
}
