import { clinic, fuse, register, cable, heli, fires, bridges, obstacles } from './alps-layout.mjs'
import { alpineTarget } from './alps.mjs'
import { distance } from './sim-space.mjs'

const ink = '#0b151d',
  white = '#f3fcff'
export function drawAlps(c, g, size, mini, colors) {
  const { ally, mint, orange, danger } = colors
  const p = g?.alps && g.player
  const a = g?.alps
  const scale = size / 222
  c.save()
  c.beginPath()
  c.rect(0, 0, size, size)
  c.clip()
  c.fillStyle = ink
  c.fillRect(0, 0, size, size)
  c.translate(size / 2, size / 2)
  c.scale(scale, scale)
  c.fillStyle = '#42606b'
  c.fillRect(-104, -104, 208, 88)
  c.fillStyle = '#32454d'
  c.fillRect(-104, 16, 208, 88)
  c.fillStyle = '#102938'
  c.fillRect(-104, -16, 208, 32)
  for (const x of bridges) {
    c.fillStyle = '#d5efff88'
    c.fillRect(x - 3.5, -17, 7, 34)
    c.fillStyle = '#c9ddec45'
    c.fillRect(x - 3.5, -62, 7, 45)
    c.fillRect(x - 3.5, 17, 7, 45)
  }
  for (const s of obstacles) {
    if (s.h <= 0.11 || Math.abs(s.z) >= 104 || Math.abs(s.x) >= 104) continue
    c.fillStyle = s.h > 3 ? '#1a2830' : '#223239'
    c.fillRect(s.x - s.w / 2, s.z - s.d / 2, s.w, s.d)
  }
  function text(name, x, z, tint = white, size = 5.1, max = 62) {
    c.font = 'bold ' + size + 'px "Barlow Condensed",sans-serif'
    c.textAlign = 'center'
    c.strokeStyle = ink
    c.lineWidth = 1.6
    c.fillStyle = tint
    c.strokeText(name, x, z, max)
    c.fillText(name, x, z, max)
  }
  if (!mini) {
    text('AIGUILLE BLANCHE   /   2 130 M', 0, -102, white, 5.2, 90)
    text('TORRENT', -35, 2, '#b3d5e0')
    text('VAL DES CERFS', 36, 2, '#b3d5e0')
    text('Palier nord   +8 m', 31, -24, '#c7e0e9')
    text('0               20 m', -87, 99, white, 4)
    c.fillStyle = white
    c.fillRect(-98, 100.5, 20, 1.2)
  }
  const target = a ? alpineTarget(g) : clinic
  function icon(s, key, color, title, secondary = false) {
    const r = (secondary ? 3.5 : 5.15) * (mini ? 1.66 : 1)
    c.beginPath()
    c.arc(s.x, s.z, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
    c.strokeStyle = ink
    c.lineWidth = 0.85
    c.stroke()
    if (s === target) {
      c.beginPath()
      c.arc(s.x, s.z, r + 1.6, 0, Math.PI * 2)
      c.strokeStyle = white
      c.lineWidth = 0.9
      c.stroke()
    }
    c.fillStyle = ink
    c.font = '900 ' + r * 1.35 + 'px sans-serif'
    c.textAlign = 'center'
    c.fillText(key, s.x, s.z + 0.46 * r)
    if (!mini && title) text(title, s.x, s.z + 12)
  }
  if (p) {
    for (const item of g.crates)
      if (!mini || distance(p, item) < 22) {
        c.fillStyle = '#afc3cdbf'
        c.fillRect(item.x - 1, item.z - 1, 2, 2)
      }
    for (const enemy of g.actors)
      if (enemy.hp && !enemy.sleep && distance(p, enemy) < 21) {
        c.fillStyle = danger
        c.beginPath()
        c.arc(enemy.x, enemy.z, mini ? 2.45 : 1.55, 0, 2 * Math.PI)
        c.fill()
      }
  }
  for (const f of fires) if (!mini || distance(f, p || clinic) < 42) icon(f, '+', orange, '', true)
  if (!a?.joined) icon(a?.noor || clinic, 'N', ally, 'Noor')
  icon(register, 'R', a?.registry ? mint : orange, 'Observatoire')
  icon(fuse, 'F', a?.powered ? mint : orange, 'Atelier')
  icon(cable, 'T', a?.powered && a?.registry ? mint : '#adbcc5', 'Télécabine')
  icon(heli, 'H', a?.registry ? mint : '#adbcc5', 'Héliport')
  if (a?.joined) icon(a.noor, 'N', a.noor.hp ? ally : danger, '', true)
  for (const m of g?.mates ?? [])
    icon(m, m.down ? '+' : String(m.slot + 1), m.down ? danger : m.disconnected ? '#889da8' : ally, '', true)
  if (p) {
    c.translate(p.x, p.z)
    c.rotate(-p.yaw)
    c.scale(mini ? 1.75 : 1, mini ? 1.75 : 1)
    c.fillStyle = white
    c.strokeStyle = ink
    c.lineWidth = 0.75
    c.beginPath()
    c.moveTo(0, -5.7)
    c.lineTo(3.5, 4)
    c.lineTo(0, 2)
    c.lineTo(-3.5, 4)
    c.closePath()
    c.fill()
    c.stroke()
  }
  c.restore()
}

export function altitudeHUD(g, label, rect, { x, right, top, size, compact, white, orange, mint, ally }) {
  const a = g.alps,
    p = g.player
  if (!a?.noor) return
  const y = top + (compact ? 79 : 2 * size + 14)
  const heat = a.warm
    ? 'Brasero'
    : a.sheltered
      ? 'Abri'
      : a.storm > 0.5
        ? 'Blizzard'
        : a.heat < 25
          ? 'Gel'
          : 'Chaleur'
  label(
    heat.toUpperCase() + '   ' + Math.ceil(a.heat) + ' %',
    right,
    y,
    size - 2,
    a.warm ? mint : a.heat < 25 ? orange : ally,
    'right',
    true,
  )
  if (a.joined)
    label(
      'NOOR   ' + a.noor.hp + ' PV',
      right,
      y + size + 4,
      size - 2,
      a.noor.hp > 35 ? white : orange,
      'right',
      true,
    )
  if (a.recording) rect(x - 90, top + 23, 180 * a.copy, 4, orange)
  if (g.extraction || a.recording) return
  const t = alpineTarget(g)
  if (distance(t, p) < 2.7) return
  const angle = Math.atan2(p.x - t.x, p.z - t.z) - p.yaw
  const delta = Math.atan2(Math.sin(angle), Math.cos(angle))
  const px = x - Math.max(-1, Math.min(1, delta / 0.55)) * Math.min(x - 116, 216)
  const marker = Math.abs(delta) > 0.55 ? (delta > 0 ? '◀  ' : '▶  ') : '◆  '
  label(
    marker + (t === a.noor ? 'Noor' : t.name),
    px,
    top + (compact ? 32 : 66),
    size - 2,
    '#ffcb71',
    'center',
    true,
  )
}
