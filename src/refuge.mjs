import { defend, talk, watchShot } from './watch.mjs'
import { weapons } from './simulation.mjs'
import { clamp } from './sim-space.mjs'
import { inAnnex, walkAnnex, hubStation } from './hangar.mjs'

const stations = [
  [-5.8, -4.5, 'arsenal', 'Choisir une arme'],
  [5.8, -4.5, 'base', 'Préparer les renforts'],
  [-7.35, 5.55, 'construction', 'Développer le refuge'],
  [-7.3, 0.65, 'contracts', 'Consulter les contrats'],
  [7.6, 0.65, 'deploy', 'Embarquer pour Massilia'],
  [0, 7.6, 'home', 'Retour au menu'],
]

// Mobilier de l'abri. Centre au sol, largeur et profondeur.
const fixtures = [
  [-5.8, -4.58, 4.1, 1.56],
  [5.8, -4.58, 4.1, 1.56],
  [0, -5.1, 7.25, 0.5],
  [-7.64, 0.65, 0.99, 4.3],
  [-7.55, 5.64, 1.05, 3.8],
  [7.55, 5.64, 1.05, 3.8],
  [-4.6, 7.43, 4.4, 1.4],
  [4.6, 7.43, 4.4, 1.4],
  [-4.4, 2.95, 1.3, 1.24],
  [4.4, 2.95, 1.3, 1.24],
]

// Le même mouvement est utilisé par le rendu et le tir, indépendamment du framerate.
function target(lane, time) {
  return {
    x: lane * 2.15 + 0.61 * Math.sin(time * (1.15 + lane * 0.23) + lane * 2),
    y: 1.6 + lane * 0.2 * Math.sin(time * 1.35),
    z: lane ? -10 : -13,
  }
}

export { fixtures, target }

export function createVisit() {
  const { mag } = weapons.rifle
  return {
    phase: 'refuge',
    mode: 'refuge',
    weapon: 'rifle',
    time: 0,
    phaseTime: 0,
    player: {
      x: 0,
      y: 0,
      z: 4.15,
      yaw: 0,
      pitch: 0,
      speed: 0,
      sprint: 0,
      aim: 0,
      recoil: 0,
      reload: 0,
      melee: 0,
      cooldown: 0,
      ammo: mag,
      reserve: Infinity,
      hp: 100,
      armor: 0,
      stamina: 100,
      vy: 0,
    },
    actors: [],
    crates: [],
    events: [],
    prompt: null,
    score: 0,
    shots: 0,
    hits: 0,
  }
}

function walk(p, dx, dz) {
  if (inAnnex(p)) return walkAnnex(p, dx, dz)
  const radius = 0.32
  p.x = clamp(p.x + dx, -7.83 + radius, 7.63 - radius)
  for (const [x, z, w, d] of fixtures) {
    if (Math.abs(p.x - x) < w / 2 + radius - 1e-8 && Math.abs(p.z - z) < d / 2 + radius - 1e-8)
      p.x = x - Math.sign(dx) * (w / 2 + radius)
  }
  p.z = clamp(p.z + dz, -5.32 + radius, 7.75 - radius)
  for (const [x, z, w, d] of fixtures) {
    if (Math.abs(p.x - x) < w / 2 + radius - 1e-8 && Math.abs(p.z - z) < d / 2 + radius - 1e-8)
      p.z = z - Math.sign(dz) * (d / 2 + radius)
  }
}

function fire(g) {
  if (inAnnex(g.player)) return
  if (g.watch) return watchShot(g)
  const p = g.player
  const forward = Math.cos(p.yaw)
  const eye = 1.6 + p.y,
    slope = Math.tan(p.pitch)
  if (forward <= 0) return
  const origin = (p.z + 5.25) / forward
  if (
    Math.abs(p.x - origin * Math.sin(p.yaw)) > 3.41 ||
    eye + slope * origin > 3.12 ||
    eye + slope * origin < 0.95
  )
    return
  for (const lane of [-1, 1, 0]) {
    const { x, y, z } = target(lane, g.time)
    const dist = (p.z - z) / forward
    const radius = Math.hypot(p.x - dist * Math.sin(p.yaw) - x, eye + dist * slope - y)
    if (radius > 0.56) continue
    const points = radius < 0.135 ? 10 : radius < 0.35 ? 5 : 1
    g.score += points
    g.hits++
    g.events.push({ type: 'hit', headshot: points === 10 })
    return
  }
}

export function visitStep(g, input, dt) {
  g.time += dt
  g.phaseTime += dt
  const p = g.player,
    gun = weapons.rifle
  const forward = input.forward || 0,
    right = input.right || 0
  const sprint = forward > 0 && input.sprint && !input.aim && !input.fire
  const delta = ((sprint ? 6 : input.aim ? 2.2 : 3.85) * dt) / Math.max(1, Math.hypot(forward, right))
  const { x, z } = p,
    c = Math.cos(p.yaw),
    s = Math.sin(p.yaw)
  walk(p, (right * c - forward * s) * delta, (-right * s - forward * c) * delta)
  p.speed = Math.hypot(p.x - x, p.z - z) / dt
  p.sprint += (Number(Boolean(sprint)) - p.sprint) * Math.min(1, dt * 12)
  p.aim += (Number(Boolean(input.aim && !p.reload)) - p.aim) * Math.min(1, dt * 15)
  if (input.jump && !p.y) {
    p.vy = 4.8
    g.events.push({ type: 'jump' })
  }
  p.vy -= 14 * dt
  p.y = Math.max(0, p.y + p.vy * dt)
  if (!p.y) p.vy = 0

  g.prompt = null
  if (g.prep) hubStation(g, input)
  else if (g.watch) defend(g, dt)
  else talk(g, input)
  if (!g.prep && !g.watch && !g.prompt)
    for (const [sx, sz, page, text] of stations) {
      if (Math.hypot(sx - p.x, sz - p.z) > 2.35) continue
      g.prompt = { action: 'use', text }
      if (input.use) g.events.push({ type: 'station', page })
      break
    }
  p.cooldown = Math.max(0, p.cooldown - dt)
  p.recoil = Math.max(0, p.recoil - dt * 13)
  if (p.reload) {
    p.reload += dt / gun.reload
    if (p.reload >= 1) {
      p.ammo = gun.mag
      p.reload = 0
    }
  } else if ((input.reload || (input.fire && !p.ammo)) && p.ammo < gun.mag) {
    p.reload = 0.001
    g.events.push({ type: 'reload' })
  } else if (input.fire && p.cooldown < 1e-8) {
    p.ammo--
    p.cooldown = 1 / gun.rate
    p.recoil = 1
    g.shots++
    g.events.push({ type: 'shot' })
    fire(g)
  }
}
