import { dull } from './arms.mjs'
import { bladeOf, swingTime, tired } from './blade-catalog.mjs'
import { alpineSight } from './alps.mjs'
import { interruptStrike } from './infected-attack.mjs'
import { infected } from './infected.mjs'
import { knock } from './infected-search.mjs'
import { clear, distance, traceCover } from './sim-space.mjs'
import { damageCover } from './sim-cover.mjs'
import { wound } from './sim-actors.mjs'
import { reveal } from './survival.mjs'

// Commencer un geste. Le coup de crosse porte sur la même image, comme
// toujours ; les autres armes portent quand la lame passe devant la cible.
export function beginStrike(g, trace) {
  const p = g.player,
    b = bladeOf(p)
  reveal(g, p, b.reveal)
  p.melee = 0.001
  p.reload = 0
  p.nextSleeve = null
  if (b.stamina) {
    if (p.exhausted || p.stamina < b.stamina) p.swing = tired
    else delete p.swing
    p.stamina = Math.max(0, p.stamina - b.stamina)
  } else delete p.swing
  g.events.push(b.contact ? { type: 'melee', blade: b.id, slot: p.slot } : { type: 'melee', text: undefined })
  if (!b.contact) strike(g, trace, b)
}

export function advanceStrike(g, trace, dt) {
  const p = g.player,
    b = bladeOf(p),
    before = p.melee
  p.melee += dt / swingTime(p)
  if (b.contact && before < b.contact && p.melee >= b.contact && p.hp > 0 && p.vehicleId == null)
    strike(g, trace, b)
  if (p.melee >= 1) p.melee = 0
}

function reachable(g, p, a, b) {
  const d = distance(p, a)
  if (!a.hp || d >= b.reach || a.y > p.y + 0.8) return false
  const facing = (p.x - a.x) * Math.sin(p.yaw) + (p.z - a.z) * Math.cos(p.yaw)
  if (facing < d * b.facing) return false
  if (g.alps) return alpineSight(g, p, a, p.y + 1, a.y + 1)
  switch (g.phase) {
    case 'plane':
      return clear(p, a, 1, 1, 0, g, a.rest ? a : null)
    case 'heights':
      return Math.abs(a.y - p.y) <= 0.88 && clear(p, a, p.y + 1, a.y + 1, 0, g)
    case 'tokyo':
    case 'paris':
    case 'earth':
    case 'ground':
    case 'bunker':
      return clear(p, a, g.earth ? p.y + 1 : 1, g.earth ? a.y + 1 : 1, 0, g)
  }
  return true
}

// Un corps qui n'a rien vu, ou qui tourne le dos, encaisse le coup en plein.
function exposed(p, a) {
  if (a.side || a.target === p || a.windup || a.strikeTarget === p) return false
  if (a.sleep === 1 || a.rest) return true
  const back = (p.x - a.x) * -Math.sin(a.yaw) + (p.z - a.z) * -Math.cos(a.yaw)
  return back < -0.25 * distance(p, a)
}

function clang(g, p, b, scale = 1) {
  const radius = b.noise * scale
  if (!radius || (g.noise?.until ?? 0) > g.time + 0.9) return
  g.noise = { x: p.x, z: p.z, source: 'impact', until: g.time + 0.9, radius }
}

function strike(g, trace, b) {
  const p = g.player
  if (p.pitch < -0.22) {
    // Only a deliberate downward strike can select a body on the ground.
    // Cover, vehicles and standing actors keep their usual precedence.
    const contact = trace(g, p.yaw, p.pitch, { range: b.reach - 0.05 })
    if (contact?.hit?.dead && Math.abs(contact.hit.y - p.y) < 0.88) {
      wound(g, p, contact.hit, b.damage, contact.headshot, contact.impact)
      dull(g, p)
      return
    }
  }
  const found = g.actors.filter((a) => reachable(g, p, a, b)).sort((a, c) => distance(p, a) - distance(p, c))
  const reach = found.length ? distance(p, found[0]) : b.reach
  if (g.phase === 'ground' || g.phase === 'bunker') {
    const end = { x: p.x - Math.sin(p.yaw) * reach, z: p.z - Math.cos(p.yaw) * reach }
    const blocked = traceCover(g, p, end, 1, 1, 0.08)
    if (blocked) {
      damageCover(g, blocked.cover, b.cover)
      knock(g, blocked, p)
      if (b.contact) {
        clang(g, p, b, 1.6)
        g.events.push({ type: 'bladeHit', blade: b.id, hard: true, ...blocked.impact, slot: p.slot })
        dull(g, p)
      }
      return
    }
  }
  for (const [i, a] of found.slice(0, b.targets).entries()) {
    const sneaky = b.stealth > 1 && exposed(p, a)
    // La lame perd de l'élan à chaque corps traversé.
    wound(g, p, a, Math.round(b.damage * (1 - 0.25 * i) * (sneaky ? b.stealth : 1)))
    if (!a.hp || !infected[a.kind]) continue
    if (b.stagger) interruptStrike(a, b.damage, true, false, false)
    if (b.push) {
      a.pushX = (a.pushX || 0) - Math.sin(p.yaw) * b.push
      a.pushZ = (a.pushZ || 0) - Math.cos(p.yaw) * b.push
    }
  }
  if (found.length && b.contact) {
    clang(g, p, b)
    const a = found[0]
    g.events.push({ type: 'bladeHit', blade: b.id, x: a.x, y: a.y + 1.1, z: a.z, slot: p.slot })
    dull(g, p)
  }
}
