import { rise, sites } from './heights-layout.mjs'
import { distance } from './sim-space.mjs'
import { wound } from './sim-damage.mjs'

import { anchors, opening } from './heights-weakpoints.mjs'
const { x } = anchors[0],
  z = sites[0].z
const message = (g, text, at, type = 'message') => g.events.push({ type, text, x: at.x, z: at.z })
const fuse = 4
function stop(p, floor) {
  Object.assign(p, anchors[floor], {
    y: floor * rise,
    vy: 0,
    jumpHeight: 0,
    stairs: false,
    floor,
    speed: 0,
    // Le porteur fait face à la cage. Le blessé et l'arrière du brancard
    // disposent de plus de deux mètres libres derrière lui sur le palier.
    yaw: floor ? Math.PI : 0,
    sling: null,
  })
}
const inside = (p) => Math.abs(p.x - x) < 1.55 && Math.abs(p.z - z) < 3.89
const onRoute = (a) =>
  a.flight && Math.min(a.flight.from, a.flight.to) === 0 && Math.abs(a.flight.x - x) < 0.4

function collapse(g, key) {
  const d = g.heights.damage
  d[key] = true
  const stair = key === 'stairs'
  const pos = stair ? { x, z } : opening
  for (const p of [...(g.squad ?? [g.player]), ...g.actors]) {
    if (p.left) continue
    const flight = stair && onRoute(p)
    const blocked = stair && (flight || ((p.floor === 0 || p.floor === 1) && inside(p)))
    if (!blocked && (stair || p.floor !== 0 || distance(p, pos) > 3.7)) continue
    if (p.hp) wound(g, { ...pos, kind: 'rubble' }, p, g.actors.includes(p) ? 120 : 40)
    if (blocked) {
      const floor = p.y > rise * 0.5 ? 1 : 0
      stop(p, floor)
      if (flight) p.flight = null
    }
    p.think = 0
  }
  g.noise = { ...pos, until: g.time + 7 }
  message(
    g,
    stair ? 'Bellevue · Volée coupée · Utilisez le treuil jaune' : 'Bellevue · Brèche ouverte à l’est',
    pos,
    'explosion',
  )
}

export function collapseStep(g) {
  const d = g.heights.damage
  if (!d) return
  for (const key of ['wall', 'stairs']) {
    const due = d[key + 'At']
    if (!d[key] && due != null && g.phaseTime >= due - 1e-8) collapse(g, key)
  }
}
export function breakGoal(g) {
  const d = g.heights.damage
  if (!d) return
  for (const key of ['wall', 'stairs']) {
    const due = d[key + 'At']
    if (d[key] || due == null) continue
    const pos = key === 'wall' ? opening : { x, z }
    if (distance(g.player, pos) < 12)
      return (
        (key === 'wall' ? 'Façade' : 'Escalier') + ' · Éloignez-vous · ' + Math.ceil(due - g.phaseTime) + ' s'
      )
  }
}

// Un levier de sécurité pré-installé déclenche la rupture. Une seule
// activation par ouvrage et par partie, même si plusieurs joueurs appuient.
export function fractureAction(g, input, carrying) {
  const p = g.player,
    h = g.heights
  const level = p.floor ?? 0
  const winch = p.sling
  if (winch) {
    if (p.disconnected || level !== winch.floor || distance(p, anchors[level]) > 1.92 || input.use) {
      p.sling = null
      return true
    }
    const left = winch.until - g.phaseTime
    if (left > 1e-7)
      g.prompt = { action: 'use', text: 'Arrimer le treuil · ' + left.toFixed(1) + ' s · Annuler' }
    else {
      stop(p, 1 - level)
      h.floor = p.floor
      h.jump = 0
      h.stairs = false
      p.arrived = g.time
      g.prompt = null
      message(g, 'Treuil · ' + (p.floor ? 'Premier étage' : 'Rez-de-chaussée'), p, 'motor')
    }
    return true
  }
  if (level < 0 || level > 1 || p.vehicleId != null || p.y - level * rise > 0.35) return false
  const d = h.damage ?? {}
  const key =
    level === 0 && distance(p, opening) < 2.64 ? 'wall' : distance(p, anchors[level]) < 1.63 ? 'stairs' : null
  if (!key) return false
  if (key === 'stairs' && d.stairs) {
    g.prompt = {
      action: 'use',
      text: 'Treuil · ' + (level ? 'Descendre au RDC' : 'Monter à l’étage') + ' · 2,5 s',
    }
    if (input.use) p.sling = { floor: level, until: g.phaseTime + 2.5 }
    return true
  }
  if (carrying || d[key] || d[key + 'At'] != null) return false
  g.prompt = {
    action: 'use',
    text: (key === 'wall' ? 'Ouvrir une brèche' : 'Faire tomber la volée') + ' · Danger dans 4 s',
  }
  if (input.use) {
    h.damage = d
    d[key + 'At'] = g.phaseTime + fuse
    g.prompt = null
    message(
      g,
      'Bellevue · Évacuez ' + (key === 'stairs' ? 'les marches' : 'la façade est') + ' · 4 s',
      p,
      'siren',
    )
  }
  return true
}
