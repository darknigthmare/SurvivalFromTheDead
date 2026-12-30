import {
  platform,
  breaker,
  metroStops,
  metroSolids,
  leaks,
  current,
  service,
  terminal,
} from './metro-layout.mjs'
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
  if (m.aboard) {
    name(75, 22, 'M2    /    VOITURE 01', white, 130, mini ? 10 : 7.8)
    ctx.fillStyle = '#314450'
    ctx.fillRect(8, 49, 134, 52)
    for (const s of [-1, 1])
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#338186'
        ctx.fillRect(75 + 24 * s - 12, 75 + 20 * side - 5, 24, 10)
      }
    for (const a of [...g.actors, ...(g.mates || []), p]) {
      if (!a.hp && !a.down) continue
      const x = 75 + (a.x - terminal.x) * 8.25,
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
    name(75, 124, 'COUVREZ LES DEUX CÔTÉS', teal, 132, mini ? 8 : 6)
    ctx.restore()
    return
  }
  name(75, 14, 'M2    /    MASSILIA', white, 130, mini ? 10 : 7.8)
  name(21, 30, 'FORT', teal, 36)
  name(129, 30, 'SAINT-ROCH', gold, 34)
  name(75, 30, mini ? 'POMPES' : m.power ? 'POMPES ACTIVES' : 'POSTE CENTRAL', m.power ? teal : gold, 60)
  ctx.translate(75, 63)
  const y = 3.12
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
  if (Math.abs(train.x) < 69) rect(train.x, -6.18, 17, 1.81, '#ff9348')
  rect(0, 2.38, 134, 13.24, '#344e5b')
  for (const s of [-1, 1]) rect(s * 20, 12.5, 12, 7, '#344e5b')
  for (const o of metroSolids)
    rect(o.x, o.z, Math.max(1, o.w), o.d, o.kind === 'spine' ? '#11232c' : '#778286')
  for (const [i, o] of leaks.entries()) rect(o.x, o.z, o.w, o.d, current(m, i) ? '#ff702c' : '#4995a1')
  for (const s of metroStops) {
    dot(s.lift, teal, mini ? 4.7 : 3.3)
    name(s.lift.x, s.lift.z * y + 2, '↑', ink, 8, 7)
    if (!mini) name(s.lift.x, 37, 'SURFACE', teal, 32, 4)
  }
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
    name(0, 61, '↑   Surface      ϟ   Pompes      T   Train', white, 130, 5.5)
    name(
      0,
      74,
      m.power ? 'GALERIE SÛRE' : 'EAU SOUS TENSION    /    PASSER PAR LA GALERIE',
      m.power ? teal : gold,
      134,
      4.7,
    )
  } else
    name(
      0,
      71,
      active ? (train.wait ? 'TRAIN  ' + Math.ceil(train.wait) + ' s' : 'EMBARQUEMENT') : 'TRAIN FERMÉ',
      active ? blue : gold,
    )
  ctx.restore()
}
