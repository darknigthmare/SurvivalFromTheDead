import { castRailVote, railVoteLabel } from './tokyo-vote.mjs'
import { enterWard } from './tokyo-ward.mjs'
import { createSpace, navigator, distance, clear, clamp } from './sim-space.mjs'
import { spawn } from './sim-actors.mjs'
import { placeCrate } from './sim-supplies.mjs'
import { focusedCase } from './search.mjs'
import { rideView } from './tokyo-exit.mjs'

// Train-relative coordinates. The player's feet, infected and projectiles
// all stay in one frame. Only the outside scenery translates with distance.
export const trainPosts = {
  D: { x: -8.05, z: -85.35, code: 'D', name: 'Verrou arrière' },
  R: { x: 1.55, z: -85.35, code: 'R', name: 'Refuge' },
  S: { x: 19, z: -85.35, code: 'S', name: 'Triage' },
}
export const destination = (route) =>
  route === 'R'
    ? { x: 5.15, z: -76, code: 'Y', name: 'Refuge Kiri' }
    : { x: 15.85, z: -76, code: 'Y', name: 'Triage Est' }
const radio = (g, text) => g.events.push({ type: 'radio', text })
const sound = (g, type, x, z = -85) => g.events.push({ type, x, z })
const plans = new Map()
export function trainSpace(r, atStation = false) {
  const key = atStation ? r.route : r.sealed ? 'closed' : 'through'
  if (!plans.has(key)) {
    const boxes = []
    const wall = (x, z, w, d, h = 3.2) => boxes.push({ x, z, w, d, h })
    wall(0, -86.97, 64, 0.85)
    for (const x of [-31.2, 31.2]) wall(x, -85.35, 0.35, 4)
    for (const x of [-10.5, 10.5]) {
      if (x < 0 && r.sealed) wall(x, -85.35, 0.44, 3.8)
      else for (const z of [-86.98, -84.17]) wall(x, z, 1.08, 1.09)
    }
    if (!atStation) wall(0, -83.58, 64, 0.5)
    else {
      const X = destination(r.route).x
      wall((X - 1.09 - 32) / 2, -83.58, X + 32 - 1.09, 0.5)
      wall((X + 1.09 + 32) / 2, -83.58, 32 - X - 1.09, 0.5)
      wall(X, -73.72, 24, 0.6)
      for (const s of [-1, 1]) wall(X + s * 11.4, -78.75, 0.45, 10)
    }
    plans.set(key, createSpace(boxes, 5, -85))
  }
  return plans.get(key)
}
function configure(g, atStation = false) {
  g.baseSpace = trainSpace(g.tokyo.journey, atStation)
  g.navigate = navigator(g)
}
export function board(g) {
  const p = g.player
  g.tokyo.journey = {
    x: p.x,
    z: p.z,
    yaw: p.yaw,
    pitch: p.pitch,
    time: 0,
    metres: 0,
    speed: 0,
    stage: 'boarding',
    sealed: false,
    gate: 0,
    open: 1,
    route: null,
    wait: 0,
  }
  g.extraction = null
  g.crates.length = 0
  g.actors.length = 0
  g.decoy = g.noise = null
  Object.assign(p, { speed: 0, aim: 0, sprint: 0, reload: 0, vy: 0, y: 0, melee: 0 })
  radio(g, 'À bord · Fermez D pour isoler la voiture arrière')
}
export function journeyTarget(g) {
  const r = g.tokyo.journey
  if (!r.sealed) return trainPosts.D
  if (!r.route)
    return distance(g.player, trainPosts.S) < distance(g.player, trainPosts.R) ? trainPosts.S : trainPosts.R
  const Y = destination(r.route)
  return r.stage === 'arrival' ? Y : { ...Y, x: Y.x, z: -85.3, code: 'Q', name: 'Porte de sortie' }
}
export function journeyGoal(g) {
  const r = g.tokyo.journey
  if (r.stage === 'boarding') return 'Ligne 03 · Embarquement'
  if (!r.sealed) return 'D · Isoler l’arrière · ' + Math.ceil(distance(g.player, trainPosts.D)) + ' m'
  if (!r.route && r.votes) return railVoteLabel(r)
  if (!r.route) return 'Choisissez R · Refuge   /   S · Triage exposé'
  if (r.stage === 'arrival') return 'Y · ' + destination(r.route).name + ' · Sortez par la porte verte'
  return (
    destination(r.route).name + ' · ' + Math.ceil(r.remaining) + ' m · ' + Math.round(r.speed * 3.6) + ' km/h'
  )
}
export function depart(g) {
  const r = g.tokyo.journey
  Object.assign(r, { stage: 'isolate', open: 0 })
  Object.assign(g.player, { x: 5.15, z: -85.4, y: 0, yaw: Math.PI / 2, pitch: 0 })
  configure(g)
  sound(g, 'departure', 5)
  for (const x of [-22, -28]) {
    const a = spawn(g, 'walker', { x, z: -85.45 })
    if (a) a.rally = { ...trainPosts.D, until: g.time + 28, navigate: g.navigate }
  }
  g.wave++
  radio(g, 'Deux contacts derrière la cloison rouge · Verrou D')
}
export function switchRoute(g, code) {
  const r = g.tokyo.journey
  r.stage = 'travel'
  r.route = code
  r.remaining = code === 'R' ? 256 : 144
  sound(g, 'build', trainPosts[code].x)
  if (code === 'S') {
    radio(g, 'Triage · Voiture avant forcée. Récupérez le lot si le passage est libre.')
    sound(g, 'call', 27)
    for (const [x, kind] of [
      [28, 'runner'],
      [30, 'walker'],
    ])
      spawn(g, kind, { x, z: -85.4 })
    placeCrate(g, 'treasure', { x: 25.5, z: -86.1 })
    g.wave++
  } else radio(g, 'Refuge Kiri · Quai protégé. La porte verte s’ouvrira à l’arrêt.')
}
function traction(g, dt) {
  const r = g.tokyo.journey
  if (r.stage === 'arrival') return
  const stopping = r.route ? Math.sqrt(4.4 * r.remaining) : 14
  const last = r.speed
  r.speed = Math.min(14, r.speed + 2.42 * dt, stopping)
  let d = (r.speed + last) * 0.5 * dt
  if (r.route) {
    if (!r.braking && stopping < 14) {
      r.braking = true
      sound(g, 'trainBrake', destination(r.route).x)
    }
    d = Math.min(d, r.remaining)
    r.remaining -= d
    if (r.remaining < 0.01) {
      r.speed = 0
      r.remaining = 0
      r.wait += dt
      if (!r.open) sound(g, 'door', destination(r.route).x)
      r.open = clamp(r.wait / 1.26, 0, 1)
      if (r.open === 1) {
        configure(g, true)
        r.stage = 'arrival'
        radio(g, 'Terminus · Descendez par la porte verte et validez Y sur le quai')
      }
    }
  }
  r.metres += d
}
export function railClock(g, dt) {
  const r = g.tokyo.journey
  if (r.sealed) r.gate = Math.min(1, r.gate + dt / 0.78)
  traction(g, dt)
}
export function travel(g, input, dt, pickup) {
  const r = g.tokyo.journey,
    p = g.player
  if (!g.squad) r.time += dt
  if (r.stage === 'boarding') {
    const v = rideView({ player: p, railFilm: r })
    const x = clamp(r.time / 1.26, 0, 1)
    const blend = x * x * (3 - 2 * x)
    const yaw =
      Math.atan2(Math.sin(r.yaw), Math.cos(r.yaw)) * (1 - blend) + 1.571 * clamp((r.time - 2.2) / 1.22, 0, 1)
    Object.assign(p, { x: v.x, z: v.z, y: v.y - 1.6, yaw, pitch: r.pitch * (1 - blend) + v.pitch * blend })
    if (r.open === 1 && v.open < 1) sound(g, 'door', 5)
    r.open = v.open
    if (input.jump || r.time >= 3.59) depart(g)
    else g.prompt = { action: 'jump', text: 'Passer l’embarquement' }
    return
  }
  if (!g.squad) railClock(g, dt)
  const near = (post) => distance(p, post) < 1.86 && clear(p, post, 1, 1, 0.04, g)
  if (!r.sealed && near(trainPosts.D)) {
    const behind = g.squad?.find((q) => !q.left && q.x < -9.83)
    if (behind) {
      g.prompt = { action: 'use', text: 'Attendez J' + (behind.slot + 1) + ' · Ramenez-le devant D' }
      if (input.use)
        g.events.push({
          type: 'radio',
          text: 'J' + (behind.slot + 1) + ' · Passez devant la porte rouge D',
          slot: behind.slot,
        })
      return
    }
    const blocked = g.actors.some((a) => a.hp && Math.abs(a.x + 10.5) < 0.65)
    g.prompt = {
      action: 'use',
      text: blocked ? 'Seuil bloqué · Repoussez les infectés' : 'D · Verrouiller la voiture arrière',
    }
    if (input.use && !blocked) {
      r.sealed = true
      r.stage = 'choice'
      configure(g)
      for (const a of g.actors) {
        a.rally = null
        a.think = 0
      }
      sound(g, 'door', -10.5)
      if (r.votes) return radio(g, 'Vote à bord · Chacun choisit R ou S. Égalité en faveur du refuge.')
      radio(g, 'Cloison fermée · Le refuge attend en R. Le triage S est plus court et contaminé.')
    }
    return
  }
  if (r.sealed && !r.route)
    for (const code of ['R', 'S'])
      if (near(trainPosts[code])) {
        g.prompt = {
          action: 'use',
          text:
            code === 'R'
              ? 'R · Refuge Kiri · 256 m · Quai protégé'
              : 'S · Triage · 144 m · Infectés et butin',
        }
        if (r.votes) {
          const previous = r.votes[p.slot]
          g.prompt.text =
            previous === code
              ? 'Annuler mon vote ' + code
              : (previous ? 'Changer pour ' : 'Voter ') +
                code +
                (code === 'R' ? ' · Kiri · protégé' : ' · Triage · danger')
          if (input.use && !input.fire && !input.melee) castRailVote(g, code)
        } else if (input.use) switchRoute(g, code)
        return
      }
  if (r.stage === 'arrival' && near(destination(r.route))) {
    g.prompt = { action: 'use', text: 'Y · Descendre dans le quartier' }
    if (g.squad) {
      if (!g.extraction && input.use)
        g.extraction = { exit: { ...destination(r.route), kind: 'platform' }, progress: 0 }
      if (g.extraction) g.prompt = null
    } else if (input.use) enterWard(g)
    return
  }
  const item = focusedCase(g, p, 2.4)
  if (item) {
    g.prompt = { action: 'use', text: 'Fouiller la caisse' }
    if (input.use) pickup(g, item)
  }
}
