import { audible, wakeRadius, followScent } from './survival.mjs'
import { clamp, clear, distance, navigator } from './sim-space.mjs'
import { obstacles } from './world-layout.mjs'

const standing = 1.8
const crouched = 1.02
const handhold = 1.55
const ledges = [...new Set(obstacles.map((o) => o.h).filter((h) => h <= handhold))].sort((a, b) => a - b)
export const infected = {
  walker: { hp: 70, pace: 1.7, radius: 0.32, height: standing, damage: 9 },
  runner: { hp: 56, pace: 4.65, radius: 0.3, height: 1.72, damage: 7 },
  brute: { plates: 1, hp: 235, pace: 1.35, radius: 0.46, height: 2.1, damage: 22 },
  armored: { hp: 70, pace: 1.65, radius: 0.36, height: standing, damage: 13, plates: 1 },
  sleeper: { hp: 56, pace: 3.85, radius: 0.32, height: crouched, damage: 8, sleep: 1 },
  screamer: { hp: 64, pace: 2.15, radius: 0.32, height: standing, damage: 7 },
  climber: { hp: 60, pace: 3.33, radius: 0.3, height: 1.72, damage: 8, reachHeight: handhold },
  nocturnal: { hp: 70, pace: 3.1, radius: 0.3, height: 1.72, damage: 11 },
}

// A single roll per spawn keeps the distribution reproducible. Special
// infected replace regulars instead of adding extra bodies to a full wave.
export function waveKind(g, odds, place) {
  if (g.wave === 1) return odds < 0.28 ? 'runner' : 'walker'
  if (odds < 0.09) return 'brute'
  if (odds < 0.28) return 'runner'
  if (odds < 0.36) return 'armored'
  if (odds < 0.45) return 'climber'
  if (odds < 0.51) {
    const nearby = g.actors.some((a) => a.kind === 'screamer' && a.hp && distance(a, place) < 38)
    return nearby ? 'walker' : 'screamer'
  }
  if (odds < 0.62) return g.mode === 'horde' ? 'nocturnal' : 'walker'
  // Dormant ambushes belong in alleys, never on a contested landing pad.
  if (odds < 0.7 && !g.extraction && Math.abs(place.x) > 10) {
    const sleeping = g.actors.filter((a) => a.sleep && a.hp)
    if (sleeping.length < 3 && !sleeping.some((a) => distance(a, place) < 30)) return 'sleeper'
  }
  return 'walker'
}

function nearbySurvivor(g, a) {
  if (
    g.squad
      ? g.squad.some((p) => p.hp && !p.left && distance(a, p) < wakeRadius(g, p))
      : distance(a, g.player) < wakeRadius(g, g.player)
  )
    return true
  return g.actors.some((b) => b.kind === 'rival' && b.hp && distance(a, b) < 5)
}

function smell(g, a) {
  if (!g.scents?.length || a.sniffAt > g.time) return false
  a.sniffAt = g.time + 0.32
  return Boolean(followScent(g, a))
}

function disturbed(g, a) {
  return (
    a.hit ||
    a.rally?.until > g.time ||
    (g.noise?.until > g.time && distance(a, g.noise) < audible(g, 30 * (g.noise.radius ?? 1))) ||
    (g.decoy && g.time >= g.decoy.start + 0.6 && distance(a, g.decoy) < 32) ||
    (g.extraction && distance(a, g.extraction.exit) < 24) ||
    nearbySurvivor(g, a) ||
    smell(g, a)
  )
}

function broadcast(g, a) {
  const { x, z } = a
  g.events.push({ type: 'scream', x, y: 1.61, z })
  if (distance(a, g.player) < 39) g.events.push({ type: 'message', text: 'Hurleur · Les infectés affluent' })

  // Only the living infected in earshot respond. The source survives the
  // caller as a fixed sound, so killing it after the cry cannot undo it.
  const rally = { x, z, until: g.time + 6, navigate: navigator(g) }
  for (const other of g.actors) {
    if (other === a || !other.hp || other.kind === 'rival' || distance(a, other) > audible(g, 38)) continue
    other.rally = rally
    other.think = 0
  }
}

// A climber only targets through cover after a clear upper-body visibility
// test. Find a safe landing just behind the obstruction, not inside the
// survivor or another wall. Otherwise leave navigation to the street grid.
function vault(g, a, range) {
  if (!range) return
  const at = (d) => ({
    x: a.x + (a.target.x - a.x) * (d / range),
    z: a.z + (a.target.z - a.z) * (d / range),
  })
  if (clear(a, at(Math.min(range, 0.91)), 0, 0, a.radius, g)) return
  const stop = Math.min(range - 0.65, 6)
  for (let d = 0.95; d <= stop; d += 0.1) {
    const end = at(d)
    if (!clear(end, end, 0, 0, a.radius + 0.05, g)) continue
    // A jersey barrier, supply box and parked car have different rooflines.
    const top = ledges.find((h) => clear(a, end, h, h, a.radius, g))
    if (top === undefined) break
    // One landing slot per body. The second climber has to wait for the
    // first pair of feet to clear the far edge before it commits to lift.
    if (
      g.actors.some((b) => b !== a && b.hp && distance(end, b.vault?.end ?? b) < a.radius + b.radius + 0.08)
    )
      continue
    a.vault = { start: g.time, fromX: a.x, fromZ: a.z, end, top, travel: d / 4.7 }
    return
  }
  a.waypoint = g.navigate(a, a.target, g.time)
}

function traverse(g, a) {
  const { start, fromX, fromZ, end, top, travel } = a.vault
  const elapsed = g.time - start
  const ascent = 0.25 + 0.08 * top
  const across = clamp((elapsed - ascent) / travel, 0, 1)
  const lift = clamp(Math.min(elapsed / ascent, (2 * ascent + travel - elapsed) / ascent), 0, 1)
  a.x = fromX + (end.x - fromX) * across
  a.z = fromZ + (end.z - fromZ) * across
  a.climb = lift * (2 - lift)
  a.y = a.climb * top + 0.09 * Math.sin(across * Math.PI)
  a.speed = across > 0 && across < 1 ? 4.7 : 0
  if (elapsed < 2 * ascent + travel) return
  a.climb = a.y = a.speed = a.think = 0
  a.cooldown = Math.max(a.cooldown, 0.27)
  a.vault = null
}

// Called on AI decision ticks after selecting a visible opponent.
export function pursue(g, a, range) {
  if (a.crawl || a.crawling) return
  if (a.kind === 'climber') {
    if (!(a.lost & 15) && !a.limp) vault(g, a, range)
    else a.waypoint = g.navigate(a, a.target, g.time)
  }
  if (a.kind === 'screamer' && range <= 15 && g.time >= (a.readyAt ?? 0)) {
    a.call = { start: g.time, fired: false }
    a.readyAt = g.time + 12
  }
  if (a.kind === 'nocturnal' && range > 3 && range <= 15 && g.time >= (a.readyAt ?? 0)) {
    a.dashUntil = g.time + 1.16
    a.readyAt = g.time + 4.8
    g.events.push({ type: 'growl', x: a.x, z: a.z })
  }
}

// Return true only while a special action owns movement and melee attacks.
export function busy(g, a, dt) {
  if (a.sleep) {
    if (a.sleep === 1) {
      if (!disturbed(g, a)) {
        // Repeated movement just beyond the reflex radius first opens
        // the eyes. Stopping in time cools the response without an alarm.
        const heard = (p) =>
          p?.hp &&
          !p.left &&
          p.speed > 2.7 &&
          p.crouch < 0.55 &&
          distance(a, p) < wakeRadius(g, p) + audible(g, 3.5) &&
          clear(a, p, 0.68, 0.8, 0.04, g)
        const close = g.squad ? g.squad.some(heard) : heard(g.player)
        if (!close && !a.suspicion) return true
        a.suspicion = clamp((a.suspicion || 0) + dt * (close ? 0.73 : -0.92), 0, 1)
        if (!a.suspicion) delete a.suspicion
        if (!(a.suspicion >= 1)) return true
      }
      delete a.suspicion
      g.events.push({ type: 'growl', x: a.x, z: a.z })
    }
    a.sleep = Math.max(0, a.sleep - dt / 0.7)
    a.height = standing - (standing - crouched) * a.sleep
    a.think = 0
    a.cooldown = 0.24
    return true
  }
  if (a.call) {
    const t = g.time - a.call.start
    a.speed = 0
    a.scream = clamp(Math.min(t / 0.8, 1.8 - t), 0, 1)
    if (t >= 0.8 && !a.call.fired) {
      a.call.fired = true
      broadcast(g, a)
    }
    if (t >= 1.8) {
      a.call = null
      a.think = 0
    }
    return true
  }
  if (a.vault) {
    traverse(g, a)
    return true
  }
  if (a.dashUntil) a.dash = clamp((a.dashUntil - g.time) / 0.24, 0, 1)
  return false
}
