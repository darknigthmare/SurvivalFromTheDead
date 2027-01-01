import { clear, move, distance, clamp } from './sim-space.mjs'
import { spawn, safeSpawn } from './sim-actors.mjs'
import { loot } from './match.mjs'

import { rosters, codes, dispatchKey } from './earth-records.mjs'
const details = [
  ['Last Horizon', 'du plasma pour le dispensaire', 'La poche est au frais.'],
  ['Free Runners', 'la clé de coupure', 'Le quartier peut dormir.'],
  ['Continuity', 'une copie du registre', 'Les noms sont à l’abri.'],
]
const ground = (g, p) => g.baseSpace.ground?.(p.x, p.z) ?? 0
const radio = (g, text) => g.events.push({ type: 'radio', text })
const road = (g, a, b, r = 0.4) =>
  Math.abs(ground(g, a) - ground(g, b)) <= Math.max(0.7, distance(a, b) * 0.32) && clear(a, b, 0, 0, r, g)
const canTalk = (g, p, a) => Math.abs(p.y - a.y) < 1.25 && clear(p, a, p.y + 1.32, a.y + 1.37, 0.04, g)
function oriented(g, anchor, angle, near, far, allowed) {
  // Search a fan first along the current view, then the opposite sidewalk.
  for (let n = 0; n < 28; n++) {
    const theta = angle + ((n % 2 ? 1 : -1) * Math.ceil(n / 2) * Math.PI) / 14
    for (const d of [far, (far + near) / 2, near]) {
      const b = g.baseSpace.street(anchor.x - d * Math.sin(theta), anchor.z - d * Math.cos(theta))
      const len = distance(anchor, b)
      if (len >= near - 0.4 && len <= far + 1 && road(g, anchor, b) && allowed(b)) return b
    }
  }
}
function appointments(g, prior) {
  const q = g.earth,
    p = g.player
  const streets = []
  const occupied = (b) =>
    g.baseSpace.parking?.cars.some((v) => distance(v.boot, b) < 2.8) ||
    q.posts.some((s) => distance(b, s) < 6) ||
    g.crates.some((c) => distance(b, c) < 3.05) ||
    streets.some((a) => distance(a, b) < 12) ||
    g.actors.some((a) => a.hp && distance(a, b) < 4)
  for (const [i, name] of rosters[q.id].entries()) {
    const post = q.posts[i]
    const anchor = i ? post : p
    const yaw = i ? Math.atan2(post.x - p.x, post.z - p.z) : p.yaw
    const start = oriented(g, anchor, yaw, i ? 11 : 6, i ? 26 : 10, (b) => !occupied(b))
    if (!start) continue
    const finish = oriented(g, start, yaw + 1.2, 4, 10, (b) => !occupied(b) && distance(p, b) > 4) ?? start
    const code = codes[i]
    streets.push({
      ...start,
      y: ground(g, start),
      start,
      finish,
      yaw: yaw + Math.PI,
      speed: 0,
      name,
      code,
      courier: true,
      id: 912 + i,
      kind: 'passenger',
      hp: 100,
      radius: 0.32,
      height: 1.75,
      stress: 0,
      known: prior.includes(dispatchKey(q.id, code)),
      away: true,
      pause: i ? 0.42 * i : 1.6,
    })
  }
  return streets
}

function lane(g, a) {
  if (!a?.hp || a.kind !== 'walker') return
  const start = { x: a.x, z: a.z }
  const finish = oriented(g, start, a.id * 2.39, 4, 13, (b) => distance(g.player, b) >= 14)
  if (finish) a.walk = { start, finish, back: false, hold: 0 }
}

function crossroads(g, landing) {
  const q = g.earth,
    p = g.player
  const spare = Math.min(g.actorBudget - 7, q.id === 'utrecht' ? 29 : 34)
  const available = (b) =>
    distance(p, b) >= (landing ? 19 : 31) &&
    distance(p, b) <= (landing ? 46 : 63) &&
    q.locals.every((a) => distance(a, b) > 7) &&
    g.actors.every((a) => distance(a, b) > 3) &&
    safeSpawn(g, b, 17)
  const limit = landing ? 7 : 2
  let count = 0
  for (let j = 0; j < 20 && g.actors.length < spare && count < limit; j++) {
    const theta = p.yaw + (j % 2 ? -1 : 1) * j * 0.59
    const d = landing ? 22 + (j % 5) * 5 : 34 + (j % 6) * 5
    const b = g.baseSpace.street(p.x - Math.sin(theta) * d, p.z - Math.cos(theta) * d)
    if (!available(b)) continue
    if (!landing) {
      // An existing crowd is never moved. Fill a new crossing only behind
      // solid cover, or well outside the forward field of view.
      const along = (p.x - b.x) * Math.sin(p.yaw) + (p.z - b.z) * Math.cos(p.yaw)
      if (along >= -distance(p, b) * 0.55 && clear(p, b, p.y + 1.6, ground(g, b) + 2.05, 0.05, g)) continue
    }
    const kind = count === 3 && q.id !== 'utrecht' ? 'armored' : count === 5 ? 'sleeper' : 'walker'
    const a = spawn(g, kind, b)
    if (a) {
      a.yaw = theta + 1.3
      lane(g, a)
      count++
    }
  }
}
export function localLife(g, prior = [], resume = false) {
  if (g.squad || g.operation === 'nyc') return
  const q = g.earth
  q.locals = appointments(g, prior)
  q.blocks = { x: g.player.x, z: g.player.z, at: g.time + 6, alarm: g.time + 5, visited: [] }
  // A checkpoint restores its original crowd, seed and next actor id.
  if (resume) return
  for (const a of g.actors) if (a.id % 2 === 0 && distance(a, g.player) > 18) lane(g, a)
  crossroads(g, true)
}

function face(a, b, dt) {
  const yaw = Math.atan2(a.x - b.x, a.z - b.z) - a.yaw
  const angle = Math.atan2(Math.sin(yaw), Math.cos(yaw))
  a.yaw += clamp(angle, -dt * 4, dt * 4)
  return Math.max(0, Math.cos(angle))
}

function patrol(g, a, dt) {
  const p = g.player,
    d = distance(a, p)
  if (d > 112) return
  const near = d < 3.6 && canTalk(g, p, a)
  let danger = !!(g.noise?.until > g.time && distance(a, g.noise) < 18)
  let threat
  for (const z of g.actors) {
    if (!z.hp || z.sleep || z.rest || distance(z, a) > 5.8 || !road(g, z, a, 0.2)) continue
    threat = z
    danger = true
    break
  }
  a.stress = clamp(a.stress + (danger ? 64 : -18) * dt, 0, 100)
  a.crouch = clamp((a.crouch || 0) + dt * (a.stress > 35 ? 3.5 : -2.2), 0, 1)
  a.pause = Math.max(0, a.pause - dt)
  const previous = a.speed
  a.speed = 0
  if (near || (a.pause && !danger)) {
    if (near) face(a, p, dt)
    return
  }
  if (threat) a.away = distance(a.finish, threat) > distance(a.start, threat)
  const dest = a.away ? a.finish : a.start
  const gap = distance(a, dest)
  if (gap < 0.15) {
    if (!danger) {
      a.away = !a.away
      a.pause = 2.2 + (a.id % 3)
    } else face(a, threat ?? p, dt)
    return
  }
  const aligned = face(a, dest, dt)
  if (a.stress > 35 && !threat) return
  const step = Math.min(gap, Math.min(previous + dt * 5.2, threat ? 2.8 : 1.22) * dt * aligned)
  const { x, z } = a
  move(a, ((dest.x - x) * step) / gap, ((dest.z - z) * step) / gap, false, g)
  a.y = ground(g, a)
  a.speed = Math.hypot(a.x - x, a.z - z) / dt
  if (!a.greeted && d < 14 && g.phaseTime > 3 && !danger && canTalk(g, p, a)) {
    a.greeted = true
    radio(
      g,
      a.name +
        ' · ' +
        (a.known ? 'On reprend la tournée ?' : 'Ici, près du brassard. J’ai un pli pour ' + a.code + '.'),
    )
  }
}
export function updateStreets(g, dt) {
  const q = g.earth,
    b = q.blocks,
    p = g.player
  if (!b || !q.locals) return
  for (const a of q.locals) patrol(g, a, dt)
  if (g.extraction) return
  if (g.time >= b.alarm) {
    b.alarm = g.time + 19
    const emitter = q.posts[1]
    if (!q.recovered.includes('B') && distance(p, emitter) < 54)
      g.events.push({ type: 'siren', x: emitter.x, y: ground(g, emitter) + 2, z: emitter.z })
  }
  if (g.time < b.at) return
  b.at = g.time + 2
  if (
    distance(p, b) < 42 ||
    p.hp < 40 ||
    q.bike?.mounted ||
    g.actors.some((a) => a.hp && distance(p, a) < 12)
  )
    return
  const block = Math.round(p.x / 45) + ',' + Math.round(p.z / 45)
  if (b.visited.includes(block)) return
  b.x = p.x
  b.z = p.z
  b.visited.push(block)
  crossroads(g, false)
}

export function relayUse(g, input) {
  const q = g.earth,
    p = g.player
  const a = q.locals?.find((a) => !a.taken && distance(a, p) < 2.55 && canTalk(g, p, a))
  if (!a) return
  const [faction] = details[codes.indexOf(a.code)]
  if (!input.use) {
    g.prompt = { action: 'use', text: a.name + ' · ' + faction + ' · Pli pour ' + a.code }
    return true
  }
  a.taken = true
  a.pause = 1.6
  if (a.known) {
    if (a.code === 'A') p.medkits += 1
    else if (a.code === 'B') p.reserve += 12
    else p.armor = Math.min(100, p.armor + 15)
  }
  if (q.recovered.includes(a.code)) {deliver(g,a.code);return true}
  const perk = a.known ? { A: ' +1 soin.', B: ' +12 cartouches.', C: ' +15 de protection.' }[a.code] : ''
  radio(g, a.name + ' · Portez ' + details[codes.indexOf(a.code)][1] + ' à ' + a.code + '.' + perk)
  return true
}
export function deliver(g, code) {
  const a = g.earth.locals?.find((a) => a.code === code && a.taken && !a.filed)
  if (!a) return
  a.filed = true
  g.player.loot += 35
  loot(g.match, 'local', 35)
  radio(g, a.name + ' · ' + details[codes.indexOf(code)][2] + ' +35 CR à extraire.')
}
