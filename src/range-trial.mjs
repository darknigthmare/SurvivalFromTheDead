import { reportShot, shotEnd } from './shot-path.mjs'
import { eyeLine } from './stance.mjs'
import { selectGun, readMods, tuned } from './armory.mjs'
import { triggerStep, wantsShot, discharge, pattern } from './weapon-action.mjs'
import { inAnnex } from './hangar.mjs'

const groupSize = 10

// The gallery owns its magazine and its own random sequence. Resetting it
// makes two loadouts comparable without touching the actual inventory.
export function equipRange(g, profile = {}) {
  if (g.phase !== 'refuge' || g.watch || g.prep || g.net) return false
  const id = selectGun(profile.weapon)
  const mods = readMods(profile.mods)
  const spec = tuned(id, mods)
  if (g.range && g.weapon === id && g.range.code === spec.code) return false
  g.weapon = id
  g.seed = 71073
  g.hits = g.shots = g.score = 0
  g.range = { code: spec.code, series: [], diameter: null, points: [] }
  Object.assign(g.player, {
    mods,
    ammo: spec.mag,
    reserve: Infinity,
    aim: 0,
    recoil: 0,
    reload: 0,
    cooldown: 0,
    volley: 0,
    burstLeft: 0,
    trigger: false,
  })
  return true
}

export function target(lane, time, fixed = false) {
  return {
    x: lane * 2.15 + (fixed && !lane ? 0 : 0.61 * Math.sin(time * (1.15 + lane * 0.23) + lane * 2)),
    y: 1.6 + lane * 0.2 * Math.sin(time * 1.35),
    z: lane ? -10 : -13,
  }
}

// All three paper cards are 117 cm square. Only the inscribed 112 cm
// circle scores. A miss can still leave a mark and affect the spread.
export function paperRay(g, yaw, pitch, reach = Infinity) {
  const p = g.player
  const forward = Math.cos(yaw)
  const eye = p.y + eyeLine(p),
    slope = Math.tan(pitch)
  if (forward <= 0 || inAnnex(p)) return
  const origin = (p.z + 5.25) / forward
  if (
    Math.abs(p.x - origin * Math.sin(yaw)) > 3.41 ||
    eye + slope * origin > 3.12 ||
    eye + slope * origin < 0.95
  )
    return
  for (const lane of [-1, 1, 0]) {
    const card = target(lane, g.time, !!g.range)
    const dist = (p.z - card.z) / forward
    if (dist > reach) continue
    const x = p.x - dist * Math.sin(yaw) - card.x
    const y = eye + dist * slope - card.y
    if (Math.abs(x) > 0.585 || Math.abs(y) > 0.585) continue
    const radius = Math.hypot(x, y)
    const points = radius < 0.135 ? 10 : radius < 0.35 ? 5 : radius <= 0.56 ? 1 : 0
    return { lane, x, y, points }
  }
}

export function paperPath(g, shot, pt, yaw, pitch, reach) {
  const card = pt && target(pt.lane, g.time, !!g.range)
  const contact = card && { paper: true, impact: { x: card.x + pt.x, y: card.y + pt.y, z: card.z } }
  shotEnd(g, shot, yaw, pitch, reach, contact)
}

export function scoreTrial(g, points) {
  if (!points) return
  g.score += points
  g.hits++
  g.events.push({ type: 'hit', headshot: points === 10 })
}

function updateGroup(range, impacts) {
  range.series.push(impacts)
  if (range.series.length > groupSize) range.series.shift()
  // Keep the entire pattern of a shotgun round together, misses included.
  const points = range.series.flat().filter((pt) => pt.lane === 0)
  let squared = 0
  for (let i = 1; i < points.length; ++i) {
    for (let j = 0; j < i; ++j) {
      const dx = points[i].x - points[j].x
      const dy = points[i].y - points[j].y
      squared = Math.max(squared, dx * dx + dy * dy)
    }
  }
  range.points = points
  range.diameter = points.length > 1 ? Math.sqrt(squared) : null
}

export function train(g, input, dt, gun) {
  const p = g.player
  const held = !!p.trigger
  const credit = triggerStep(p, input, g.time, dt)
  if (p.reload) {
    p.reload += dt / gun.reload
    if (p.reload >= 1) {
      p.ammo = gun.mag
      p.reload = 0
    }
    return
  }
  if ((input.reload || (input.fire && !p.ammo)) && p.ammo < gun.mag) {
    p.reload = 0.001
    g.events.push({ type: 'reload' })
    return
  }
  if (!p.ammo || !wantsShot(p, gun, held)) return
  discharge(p, gun, held, g.time, credit)
  g.shots++
  const shot = reportShot(g)
  const impacts = []
  let score = 0
  pattern(g, gun, input.aim, (yaw, pitch) => {
    const pt = paperRay(g, yaw, pitch, gun.range)
    paperPath(g, shot, pt, yaw, pitch, gun.range)
    if (!pt) return
    impacts.push(pt)
    score = Math.max(score, pt.points)
  })
  scoreTrial(g, score)
  updateGroup(g.range, impacts)
}
