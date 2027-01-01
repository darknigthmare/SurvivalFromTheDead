import { clear, distance } from './sim-space.mjs'
import { station } from './cargo-layout.mjs'

const guides = [-1, 1].flatMap((side) => [
  { x: side * station.lane, z: 7.543 },
  { x: side * station.lane, z: 9.83 },
])
// Four corners of the instrument spine. Restrict the search to the two
// actual openings. Each segment must admit the attacker's whole capsule.
export function cockpitPath(g, a, p) {
  if (g.flight || Math.max(a.z, p.z) < 7.52) return
  const nodes = [a, ...guides, p],
    costs = nodes.map(() => Infinity),
    first = [],
    visited = new Set()
  const pad = Math.min(a.radius, p.radius) - 0.007
  costs[0] = 0
  for (let n = 0; n < nodes.length; n++) {
    let i = -1
    for (let k = 0; k < nodes.length; k++) if (!visited.has(k) && costs[k] < (costs[i] ?? Infinity)) i = k
    if (i === -1) return
    if (i === nodes.length - 1) return nodes[first[i]]
    visited.add(i)
    for (let k = 1; k < nodes.length; k++) {
      if (visited.has(k)) continue
      const d = costs[i] + distance(nodes[i], nodes[k])
      if (d < costs[k] && clear(nodes[i], nodes[k], 0, 0, pad, g)) {
        costs[k] = d
        first[k] = first[i] ?? k
      }
    }
  }
}

function say(g, text, type = 'radio') {
  g.events.push({ type, text, x: 0, z: 10.4 })
}
export function clinicBlocked(g) {
  return g.assault || g.airOffset != null || ['hardcore', 'zero', 'infected', 'royale'].includes(g.mode)
}
const names = { medical: 'Soins au sol', guide: 'Guidage de voile', reset: 'Réarmer le bus radio' }
const slot = (p) => p.slot ?? 0
const reach = (p, id) =>
  id === 'reset'
    ? p.z > 7.73 && p.z < 9.47 && Math.abs(p.x) < 0.91
    : p.z >= 9.92 && p.z <= 11.35 && (id === 'medical' ? p.x > -0.05 : p.x < 0.05)

// Like the civil emergency door, tap once then stay close. Only the server
// advances a shared operation. A disconnected player cannot reserve the set.
export function cockpitClock(g, dt) {
  if (g.phase !== 'plane' || g.flight) return
  const c = (g.cockpit ??= {})
  if (!c.checked && g.phaseTime >= 9.5) {
    c.checked = true
    if (!c.channel && !c.task) {
      c.fault = true
      say(g, 'Poste de pilotage · Fusible coupé. Réarmez l’un des deux tableaux.', 'message')
    }
  }
  if (!c.task) return
  const p = g.squad?.find((q) => q.slot === c.task.slot) ?? (!g.squad ? g.player : null)
  if (
    !p ||
    !p.hp ||
    p.left ||
    p.disconnected ||
    !(reach(p, c.task.id) || (c.task.id === 'guide' && clinicBlocked(g) && p.z >= 9.92))
  ) {
    c.task = null
    say(g, 'Liaison interrompue · Restez au pupitre', 'message')
    return
  }
  c.task.progress += dt / (c.task.id === 'reset' ? 0.68 : 1.13)
  if (c.task.progress < 1) return
  const { id } = c.task
  c.task = null
  if (id === 'reset') {
    c.fault = false
    say(g, 'Alimentation rétablie · Émetteurs devant le pare-brise', 'airDoor')
  } else {
    c.channel = id
    c.confirmed = g.phaseTime
    c.operator = slot(p)
    g.noise = { x: p.x, z: p.z, radius: 0.58, until: g.time + 0.37, cockpit: true }
    say(
      g,
      id === 'medical'
        ? 'Clinique · Une trousse par harnais. Rejoignez la rampe.'
        : g.halo
          ? 'Tour · Dérive compensée sous voile. Rejoignez la rampe.'
          : 'Tour · Virages assistés sous voile. Rejoignez la rampe.',
    )
  }
}

export function cockpitAction(g, input) {
  if (g.flight || g.phase !== 'plane') return false
  const p = g.player,
    c = (g.cockpit ??= {})
  if (p.z < 7.68) return false
  const prompt = (text, action) => {
    if (action || c.task) g.prompt = { action: 'use', text }
    else if ((p.nextCockpitCall ?? -1) < g.time) {
      p.nextCockpitCall = g.time + 3.4
      g.events.push({ type: 'message', text, slot: p.slot })
    }
  }
  if (c.channel) prompt(names[c.channel] + ' · Rampe derrière vous')
  else if (c.task) {
    const text = c.task.slot === slot(p) ? names[c.task.id] : 'Radio occupée'
    prompt(text + ' · ' + Math.floor(100 * c.task.progress) + ' %')
  } else {
    const id = c.fault ? 'reset' : p.x > 0 && !clinicBlocked(g) ? 'medical' : 'guide'
    if (!reach(p, id) && !(id === 'guide' && clinicBlocked(g) && p.z >= 9.92)) {
      prompt(c.fault ? 'Fusible · Revenez entre les deux portes' : 'Radio · Avancez vers le pare-brise')
    } else {
      prompt(names[id], 'use')
      if (input.use) c.task = { id, slot: slot(p), progress: 0 }
    }
  }
  return true
}
export function cockpitDrop(g) {
  if (!g.cockpit?.channel) return
  const c = g.cockpit
  c.airborne = true
  if (g.flightReport) g.flightReport.cockpit = c.channel
  say(
    g,
    c.channel === 'medical'
      ? 'Clinique · Trousse scellée jusqu’au sol'
      : g.halo
        ? 'Tour · Correction de dérive armée'
        : 'Tour · Déplacement sous voile amélioré',
  )
}
export function cockpitLanded(g) {
  const c = g.cockpit
  if (!c?.airborne || c.delivered) return
  c.delivered = true
  if (c.channel !== 'medical' || clinicBlocked(g)) return
  for (const p of g.squad ?? [g.player]) if (p.hp && !p.left) ++p.medkits
  say(g, 'Clinique · Trousse récupérée au sol (+1)', 'message')
}
