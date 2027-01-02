// Banc d'équilibrage de la Survie classique. Des robots jouent de vraies
// parties avec la simulation du jeu, sans rendu : node scripts/balance.mjs [parties]
// Un robot n'est pas un joueur. Ces chiffres comparent deux réglages entre eux.
import { availableParallelism } from 'node:os'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { pathToFileURL } from 'node:url'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { clear, distance, navigator } from '../src/sim-space.mjs'
import { exits } from '../src/world-layout.mjs'
import { cachesOf, trails, exitBonus } from '../src/port-routes.mjs'
import { paced } from '../src/tension.mjs'

const LIMIT = 360
export const plans = ['quay', 'west', 'east', 'north', 'tour']
// Gestes humains approchés : délai avant le tir (s), dispersion (rad), vitesse
// de rotation (rad/s) et temps passé devant chaque cache (s).
const SKILLS = { novice: [0.8, 0.13, 3, 6], regular: [0.45, 0.07, 4.5, 4] }

const turn = (from, to, max) => {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from))
  return from + Math.max(-max, Math.min(max, d))
}

export function play(seed, plan, skill = 'regular') {
  const g = createGame({ mode: 'classic', seed })
  deploy(g)
  land(g)
  const p = g.player
  // « tour » enchaîne les trois pistes : la partie longue et gourmande.
  const followed = trails.filter((t) => t.id === plan || plan === 'tour')
  const exit = exits.find((e) => e.name === (followed.at(-1)?.exit ?? 'Quai Nord'))
  const stops = [
    ...followed.flatMap((t) => cachesOf(g, t).map((c, stage) => ({ ...c, id: t.id, stage }))),
    exit,
  ]
  const [reaction, spread, agility, search] = SKILLS[skill]
  const route = navigator(g)
  const dt = 1 / 60
  let seen = 0,
    noise = seed >>> 0,
    stuck = 0,
    danger = 0,
    pause = 0,
    seconds = 0,
    last = { x: p.x, z: p.z }
  const roll = () => ((noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0) / 2 ** 32) * 2 - 1
  let wobble = [0, 0]
  for (let frame = 0; g.phase === 'ground' && g.phaseTime < LIMIT; frame++) {
    const stop = stops[0]
    const gap = distance(p, stop)
    let foe,
      near = Infinity,
      crowd = 0
    for (const a of g.actors) {
      if (a.hp <= 0) continue
      const d = distance(a, p)
      if (d < 7 && a.kind !== 'rival') crowd++
      if (d < near && d < 24 && clear(p, a, 1.5, 1, 0, g)) {
        near = d
        foe = a
      }
    }
    seen = foe ? seen + dt : 0
    if (frame % 20 === 0) wobble = [roll() * spread, roll() * spread]
    const arrived = stops.length === 1 ? gap < 3 : gap < 1.3
    const way = arrived ? p : route(p, stop, g.time)
    let heading = Math.atan2(-(way.x - p.x), -(way.z - p.z))
    // Reculer devant un groupe collé, sauf pendant l'extraction.
    const back = foe && foe.kind !== 'rival' && near < 2.6 && !g.extraction
    const look = foe ? Math.atan2(-(foe.x - p.x), -(foe.z - p.z)) : heading
    p.yaw = turn(p.yaw, look + (foe ? wobble[0] : 0), agility * dt)
    const aimed = foe ? Math.atan2((foe.y ?? 0) + 1.25 - 1.62, Math.max(near, 0.5)) : 0
    p.pitch += (aimed + (foe ? wobble[1] * 0.6 : 0) - p.pitch) * 0.25
    if (back) heading = look + Math.PI
    if (frame % 45 === 0) {
      stuck = !arrived && distance(p, last) < 0.35 ? stuck + 1 : 0
      last = { x: p.x, z: p.z }
    }
    if (stuck) heading += (stuck % 2 ? 1 : -1) * 1.1
    const moving = !arrived && !g.extraction
    const off = heading - p.yaw
    const facing = Math.abs(Math.atan2(Math.sin(look - p.yaw), Math.cos(look - p.yaw))) < 0.12
    const cache = stops.length > 1 && arrived
    pause = cache ? pause + dt : 0
    const input = {
      forward: moving ? Math.cos(off) : 0,
      right: moving ? -Math.sin(off) : 0,
      sprint: !foe && moving,
      aim: !!foe && near > 6,
      fire: !!foe && facing && seen > reaction && p.ammo > 0,
      melee: !!foe && near < 1.9 && !p.ammo && frame % 30 === 0,
      reload: p.ammo === 0 || (!foe && p.ammo < 12),
      heal: p.hp < 45,
      use: arrived && !g.extraction && frame % 12 === 0 && (!cache || pause > search),
    }
    if (crowd >= 3) danger += dt
    step(g, input, dt)
    seconds += dt
    g.events.length = 0
    if (cache) {
      const left = g.crates.some((c) => c.trail?.id === stop.id && c.trail.stage === stop.stage)
      if (g.trails?.[stop.id].includes(stop.stage) || !left) {
        stops.shift()
        pause = 0
      }
    }
  }
  const out = g.outcome === 'extracted' || g.outcome === 'victory'
  return {
    plan,
    outcome: g.outcome ?? 'timeout',
    seconds,
    caches: Object.values(g.trails ?? {}).reduce((n, t) => n + t.length, 0),
    gain: out ? p.loot + (g.outcome === 'victory' ? 200 : 50 + (exitBonus(g, exit) || 0)) : 0,
    kills: p.kills,
    waves: g.wave,
    peaks: paced(g) ? g.tension.peaks : 0,
    danger,
  }
}

const mean = (list, key) => list.reduce((n, r) => n + r[key], 0) / (list.length || 1)
export function summary(results) {
  return Object.fromEntries(
    plans.map((plan) => {
      const all = results.filter((r) => r.plan === plan)
      const out = all.filter((r) => r.outcome === 'extracted' || r.outcome === 'victory')
      return [
        plan,
        {
          parties: all.length,
          survie: +(out.length / (all.length || 1)).toFixed(3),
          bloques: all.filter((r) => r.outcome === 'timeout').length,
          duree: +mean(all, 'seconds').toFixed(1),
          gain_sorti: +mean(out, 'gain').toFixed(0),
          gain_moyen: +mean(all, 'gain').toFixed(0),
          caches: +mean(all, 'caches').toFixed(2),
          vagues: +mean(all, 'waves').toFixed(1),
          poussees: +mean(all, 'peaks').toFixed(2),
          encercle: +mean(all, 'danger').toFixed(1),
        },
      ]
    }),
  )
}

if (!isMainThread && workerData?.balance) {
  parentPort.postMessage(workerData.balance.map(([seed, plan, skill]) => play(seed, plan, skill)))
} else if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const count = Math.max(4, Number(process.argv[2]) || 200)
  const skill = process.argv[3] === 'novice' ? 'novice' : 'regular'
  const jobs = Array.from({ length: count }, (_, i) => [
    1000 + 7919 * Math.floor(i / plans.length),
    plans[i % plans.length],
    skill,
  ])
  const threads = Math.max(1, Math.min(availableParallelism() - 1, 8))
  const started = Date.now()
  const parts = await Promise.all(
    Array.from(
      { length: threads },
      (_, t) =>
        new Promise((done, fail) => {
          const worker = new Worker(new URL(import.meta.url), {
            workerData: { balance: jobs.filter((_, i) => i % threads === t) },
          })
          worker.once('message', done)
          worker.once('error', fail)
        }),
    ),
  )
  console.log(`${count} parties · robot ${skill} · ${((Date.now() - started) / 1000).toFixed(1)} s`)
  console.table(summary(parts.flat()))
}
