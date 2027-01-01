import { pilotSites } from './pilot.mjs'
import {
  platform,
  rearOffset,
  joliette,
  tunnels,
  breaker,
  metroStops,
  metroSolids,
  leaks,
  current,
  service,
  terminal,
} from './metro-layout.mjs'
import { boxes, emergency, ladder } from './metro-tunnel.mjs'
import { tracker } from './identity.mjs'
import { distance } from './sim-space.mjs'
import { canExtract } from './mission.mjs'
import { tactical } from './tactical.mjs'

// A schematic map: stretch the service galleries on the vertical axis
// while keeping markers registered to the same track and collision data.
export function drawMetro(ctx, g, size, mini = false, palette = 'default') {
  const colors = tactical(palette)
  const m = g.metro,
    p = g.player,
    train = service(m.clock)
  const ink = '#0b151cee',
    white = '#eaf3f2',
    blue = colors.ally,
    gold = '#ffd268',
    teal = colors.mint
  const active = m.power && canExtract(g, terminal)
  ctx.save()
  ctx.scale(size / 150, size / 150)
  ctx.fillStyle = ink
  ctx.fillRect(0, 0, 150, 150)
  ctx.textAlign = 'center'
  function name(x, y, text, color, width = 138, bold = mini ? 8 : 5) {
    ctx.fillStyle = color
    ctx.font = 'bold ' + bold + 'px "Barlow Condensed", sans-serif'
    ctx.fillText(text, x, y, width)
  }
  if (m.brake) {
    const fx = (x) => 75 + (x - 42) * 3.1,
      fy = (z) => 78 + z * 6.92
    const box = (x, z, w, d, color) => {
      ctx.fillStyle = color
      ctx.fillRect(fx(x - w * 0.5), fy(z - d * 0.5), w * 3.1, d * 6.92)
    }
    name(75, 14, m.brake.open ? 'M2   /   ARRÊT D’URGENCE' : 'M2   /   FREINAGE', white, 136, mini ? 10 : 7.2)
    box(42, -2.36, 44, 4.76, '#405560')
    box(32, 2.95, 24, 5.9, '#354a58')
    for (const o of boxes) if (o.kind !== 'ledge') box(o.x, o.z, o.w, o.d, '#172a33')
    for (const offset of [0, rearOffset]) box(terminal.x + offset, platform.rail, 16, 2.88, '#206077')
    box(terminal.x + rearOffset * 0.5, platform.rail, 4.41, 1.56, m.linked ? teal : gold)
    box(terminal.x, -4.58, 2, 0.81, m.brake.open ? teal : gold)
    name(fx(emergency.x), fy(emergency.z) + 2, 'F', gold, 9, 7)
    name(fx(ladder.x), fy(ladder.z) + 2, '↑', teal, 9, 9)
    name(fx(terminal.x), fy(platform.rail) - 13, '01', white, 18, 8)
    name(fx(terminal.x + rearOffset), fy(platform.rail) - 13, '02', white, 18, 8)
    for (const c of g.crates) box(c.x, c.z, 1.32, 0.58, gold)
    for (const a of [...(g.mode === 'hardcore' ? [] : g.actors), ...(g.mates || []), p]) {
      if (!a.hp && !a.down) continue
      ctx.fillStyle = a === p ? white : a.down ? gold : a.slot != null ? blue : colors.danger
      ctx.beginPath()
      ctx.arc(fx(a.x), fy(a.z), mini ? 2.85 : 2.27, 0, Math.PI * 2)
      ctx.fill()
      if (a === p) {
        ctx.strokeStyle = white
        ctx.beginPath()
        ctx.moveTo(fx(p.x), fy(p.z))
        ctx.lineTo(fx(p.x) - 7 * Math.sin(p.yaw), fy(p.z) - 10 * Math.cos(p.yaw))
        ctx.stroke()
      }
    }
    name(75, 138, '↑  Saint-Roch      F   Repartir', teal, 138, mini ? 9 : 6)
    ctx.restore()
    return
  }
  if (m.aboard) {
    const coachX = (x) => 75 + (x - terminal.x - rearOffset / 2) * 3.73
    name(75, 18, 'M2    /    MASSILIA', white, 130, mini ? 10 : 7.8)
    ctx.fillStyle = m.linked ? teal : gold
    ctx.fillRect(66, 62, 18, 26)
    for (const offset of [0, rearOffset]) {
      const center = coachX(terminal.x + offset)
      name(center, 39, offset ? '02  •  FRET' : '01  •  TÊTE', offset ? gold : teal, 56, mini ? 8 : 6)
      ctx.fillStyle = '#314450'
      ctx.fillRect(center - 30, 49, 60, 52)
      for (const s of [-1, 1])
        for (const side of [-1, 1]) {
          ctx.fillStyle = '#338186'
          ctx.fillRect(center + 10.77 * s - 5.2, 75 + 20 * side - 5, 10.4, 10)
        }
    }
    for (const c of g.crates) {
      ctx.fillStyle = gold
      ctx.fillRect(coachX(c.x) - 2, 73 + (c.z - platform.rail) * 17, 4, 4)
    }
    for (const a of [...g.actors, ...(g.mates || []), p]) {
      if (!a.hp && !a.down) continue
      const x = coachX(a.x),
        y = 75 + (a.z - platform.rail) * 17
      ctx.fillStyle = a === p ? white : a.down ? gold : a.slot != null ? blue : colors.danger
      ctx.beginPath()
      ctx.arc(x, y, mini ? 3.5 : 2.55, 0, Math.PI * 2)
      ctx.fill()
      if (a === p) {
        ctx.strokeStyle = white
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - 9 * Math.sin(a.yaw), y - 9 * Math.cos(a.yaw))
        ctx.stroke()
      }
    }
    name(75, 116, m.linked ? 'SAS OUVERT' : 'SAS VERROUILLÉ', m.linked ? teal : gold, 132, mini ? 8 : 6)
    if (!m.emergencyUsed) {
      name(coachX(emergency.x), 79, 'F', gold, 9, 10)
      name(75, 135, 'F   Frein d’urgence', gold, 123, mini ? 9 : 6)
    }
    ctx.restore()
    return
  }
  name(75, 14, 'M2    /    MASSILIA', white, 130, mini ? 10 : 7.8)
  name(21, 30, 'FORT', teal, 36)
  name(129, 30, 'SAINT-ROCH', gold, 34)
  name(75, 30, mini ? 'POMPES' : m.power ? 'POMPES ACTIVES' : 'POSTE CENTRAL', m.power ? teal : gold, 60)
  ctx.translate(75, 46)
  const y = 1.77
  function rect(x, z, w, d, color) {
    ctx.fillStyle = color
    ctx.fillRect(x - w / 2, y * (z - d / 2), w, d * y)
  }
  function dot(o, c, r) {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(o.x, o.z * y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  rect(0, -6.18, 134, 1.3, '#314450')
  for (const z of [-6.65, -5.7]) rect(0, z, 134, 0.13, '#6f8796')
  for (const offset of [0, rearOffset])
    if (Math.abs(train.x + offset) < 69) rect(train.x + offset, -6.18, 17, 1.81, '#ff9348')
  rect(0, 2.38, 134, 13.24, '#344e5b')
  for (const s of [-1, 1]) rect(s * 20, 12.5, 12, 7, '#344e5b')
  for (const x of tunnels) rect(x, 23.1, 3.66, 14.2, '#4e616d')
  rect(0, 35.25, 56, 10.5, '#49565a')
  name(0, 44, 'JOLIETTE-BASSE', gold, 39, mini ? 7 : 5)
  for (const o of metroSolids)
    rect(o.x, o.z, Math.max(1, o.w), o.d, o.kind === 'spine' ? '#11232c' : '#778286')
  for (const [i, o] of leaks.entries()) rect(o.x, o.z, o.w, o.d, current(m, i) ? '#ff702c' : '#4995a1')
  for (const s of metroStops) {
    dot(s.lift, teal, mini ? 4.7 : 3.3)
    name(s.lift.x, s.lift.z * y + 2, '↑', ink, 8, 7)
    if (!mini) name(s.lift.x, 26, 'SURFACE', teal, 32, 4)
  }
  for (const point of pilotSites(g)) {
    if (point.code === 'ϟ') continue
    dot(point, gold, mini ? 4.7 : 3.6)
    name(point.x, point.z * y + 2, point.code, ink, 8, 6)
  }
  const ping = tracker(g)
  if (ping) {
    dot(ping, gold, mini ? 5 : 4)
    name(ping.x, ping.z * y + 2, 'D', ink, 9, 7)
  }
  dot(joliette, m.backup ? teal : gold, mini ? 3.9 : 3.2)
  name(0, joliette.z * y + 2.25, 'ϟ', ink, 9, 7)
  dot(breaker, m.power ? teal : gold, mini ? 4.7 : 3.3)
  name(0, breaker.z * y + 2.25, 'ϟ', ink, 9, 7)
  dot(terminal, active ? blue : '#b9936e', mini ? 4.7 : 3.3)
  name(terminal.x, terminal.z * y + 2, 'T', ink, 8, 6)
  if (g.mode !== 'hardcore') {
    for (const c of g.crates) if (distance(c, p) < 25) rect(c.x, c.z, 1.8, 0.6, gold)
    for (const a of g.actors)
      if (a.hp && !a.sleep && distance(a, p) < 23) dot(a, colors.danger, mini ? 2 : 1.35)
  }
  for (const a of g.mates || []) {
    dot(a, a.down ? gold : blue, mini ? 3.8 : 2.7)
    if (!mini) name(a.x, a.z * y + 0.92, String(a.slot + 1), ink, 4, 3.8)
  }
  ctx.save()
  ctx.translate(p.x, p.z * y)
  ctx.rotate(-p.yaw)
  ctx.fillStyle = white
  ctx.strokeStyle = '#10161a'
  ctx.lineWidth = 0.85
  ctx.beginPath()
  ctx.moveTo(0, -5.1)
  ctx.lineTo(-3.52, 3.8)
  ctx.lineTo(0, 2)
  ctx.lineTo(3.52, 3.8)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
  if (!mini) {
    name(0, 83, '↑   Surface      ϟ   Pompes      T   Train', white, 130, 5.5)
    name(
      0,
      96,
      m.power ? 'GALERIE SÛRE' : 'EAU SOUS TENSION    /    PASSER PAR LA GALERIE',
      m.power ? teal : gold,
      134,
      4.7,
    )
  } else
    name(
      0,
      91,
      active ? (train.wait ? 'TRAIN  ' + Math.ceil(train.wait) + ' s' : 'EMBARQUEMENT') : 'TRAIN FERMÉ',
      active ? blue : gold,
    )
  ctx.restore()
}
