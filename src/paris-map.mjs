import { relay, pier, access, entries, barriers } from './seine-layout.mjs'
import { distance } from './sim-space.mjs'
import {
  landing,
  clock,
  west,
  east,
  switchboard,
  bypass,
  line,
  slip,
  hatches,
  parisObstacles,
  passages,
  stacks,
} from './paris-layout.mjs'
import { parisTarget } from './paris.mjs'

const ink = '#091925',
  ivory = '#fff4d8'
export function drawParis(ctx, g, size, mini, colors) {
  const q = g?.paris,
    p = q && g.player
  const { mint, orange, ally, danger } = colors
  const underground = q?.below
  const selected = q ? parisTarget(g) : clock
  ctx.save()
  ctx.beginPath()
  ctx.rect(0, 0, size, size)
  ctx.clip()
  const k = size / (underground ? 164 : 218)
  const fill = (tone, x, z, w, d) => {
    ctx.fillStyle = tone
    ctx.fillRect(x, z, w, d)
  }
  fill(ink, 0, 0, size, size)
  ctx.translate(size / 2, size / 2)
  ctx.scale(k, k)
  if (underground) ctx.translate(-9, 38)
  function text(label, x, z, n = 5.1, color = ivory, max = 64) {
    ctx.textAlign = 'center'
    ctx.font = '700 ' + n + 'px "Barlow Condensed",sans-serif'
    ctx.lineWidth = 1.53
    ctx.strokeStyle = ink
    ctx.strokeText(label, x, z, max)
    ctx.fillStyle = color
    ctx.fillText(label, x, z, max)
  }
  if (q?.river) {
    fill('#315668', -100, -100, 200, 200)
    fill('#515356', -100, 47, 200, 53)
    fill('#515356', -100, -100, 200, 53)
    fill('#989588', -49, -47, 16, 94)
    fill('#989588', 42, -47, 10, 94)
    if (q.closed) fill(danger, -49, 36, 16, 6)
    if (!mini) text('LA SEINE', 2, 3)
  } else if (underground) {
    for (const r of passages) fill('#555246', r.left, r.back, r.right - r.left, r.front - r.back)
    if (!mini) {
      text('RÉSEAU   /   SERVICE', 8, -107, 6.51, ivory, 91)
      text('Vers le boulevard', -48, -2)
      text('Vers le passage', 62, -17)
      text('Vers le quai', 0, -73)
      text('Galerie des câbles', 35, -61, 4.2)
      text('Remontez par l’une des trois trémies U', 8, 20, 5.21, ivory, 122)
    }
  } else {
    fill('#224963', -109, -109, 218, 30)
    fill('#4b5150', -100, -79, 200, 179)
    fill('#7e8178', -100, -79, 200, 6)
    fill('#f79b5173', -69, -60, 11, 94)
    fill('#a9faf34f', 59, -56, 24, 80)
    if (!mini) text('LA   SEINE', 0, -93, 6.11, '#ccedff')
  }
  for (const o of q?.river ? barriers : underground ? stacks : parisObstacles) {
    if (Math.abs(o.x) >= 100 || o.z <= -79 || o.z >= 100) continue
    fill(o.h > 4 ? '#142636' : '#283a43', o.x - o.w / 2, o.z - o.d / 2, o.w, o.d)
  }
  if (!underground && !q?.river && !mini) {
    text('Palais des Horlogers', 0, -15, 5.72)
    text('Parvis des Deux-Heures', 0, 94, 5.13)
    text('Quai des Cendres', -48, -84, 4.8)
    text('Rue des Éditeurs', 42, 91, 4.8)
  }
  function marker(site, tint, label = '', small = false) {
    const r = (small ? 4.1 : 5.2) * (mini ? 1.67 : 1)
    ctx.beginPath()
    ctx.arc(site.x, site.z, r, 0, Math.PI * 2)
    ctx.fillStyle = tint
    ctx.fill()
    ctx.strokeStyle = ink
    ctx.lineWidth = 0.8
    ctx.stroke()
    ctx.fillStyle = ink
    ctx.font = '900 ' + r * (site.code.length === 1 ? 1.42 : 0.95) + 'px sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(site.code, site.x, site.z + 0.42 * r)
    if (selected === site) {
      ctx.beginPath()
      ctx.arc(site.x, site.z, r + 1.6, 0, Math.PI * 2)
      ctx.strokeStyle = ivory
      ctx.stroke()
    }
    if (!mini && label) text(label, site.x, site.z + 12)
  }
  if (p) {
    for (const c of g.crates) if (!mini || distance(p, c) < 20) fill('#e2e8de', c.x - 1, c.z - 1, 2, 2)
    for (const a of g.actors)
      if (a.hp && !a.sleep && distance(p, a) < 22) fill(danger, a.x - 2, a.z - 2, 4, 4)
  }
  if (!q?.river) for (const hatch of hatches) marker(hatch, ally, '', true)
  if (q?.river) {
    marker(relay, q.relayed ? mint : orange, 'Coordination')
    marker(pier, q.relayed ? mint : ally, 'Vedette')
    for (const a of entries) marker(a, ally, 'Retour')
  } else if (underground) {
    marker(bypass, q?.powered ? mint : orange, 'Secours')
    marker(line, q?.secure ? mint : orange, '')
    if (!mini) text(q?.secure ? 'Ligne sécurisée' : 'Ligne directe', line.x, line.z - 7, 4.2)
  } else {
    for (const a of access) marker(a, ally, '', true)
    marker(clock, q?.receiver ? mint : orange, 'Horloge')
    marker(west, q?.west ? mint : orange, 'Boulevard')
    marker(east, q?.east ? mint : q?.powered ? orange : '#c2bfbb', 'Verrière')
    marker(switchboard, q?.powered ? mint : orange, 'Courant')
    marker(slip, q?.west || q?.east ? mint : '#c2bfbb', 'Vedette')
  }
  for (const a of g?.mates ?? []) marker({ ...a, code: String(a.slot + 1) }, ally, '', true)
  if (p) {
    ctx.save()
    ctx.translate(p.x, p.z)
    ctx.rotate(-p.yaw)
    if (mini) ctx.scale(1.7, 1.7)
    ctx.beginPath()
    ctx.moveTo(0, -6)
    ctx.lineTo(3.6, 4.6)
    ctx.lineTo(0, 2.4)
    ctx.lineTo(-3.6, 4.6)
    ctx.closePath()
    ctx.fillStyle = '#fff'
    ctx.fill()
    ctx.lineWidth = 0.8
    ctx.strokeStyle = ink
    ctx.stroke()
    ctx.restore()
  } else if (!mini) text('LARGAGE', landing.x, landing.z, 4.4)
  ctx.restore()
}

export function parisHUD(g, label, rect, { x, right, top, size, compact, white, orange, mint, ally }) {
  const q = g.paris
  if (!q || g.phase !== 'paris') return
  const y = top + (compact ? 79 : 2 * size + 14)
  if (q.receiver) {
    if (q.secure) label('L  /  LIGNE SÛRE', right, y + 2 * (size + 4), size - 3, mint, 'right', true)
    label('O   06:14     ' + (q.west ? '✓' : '—'), right, y, size - 2, q.west ? mint : white, 'right', true)
    label(
      'E   06:17     ' + (q.east ? '✓' : '—'),
      right,
      y + size + 4,
      size - 2,
      q.east ? mint : white,
      'right',
      true,
    )
  }
  if (q.recording) rect(x - 90, top + 23, 180 * q.copy, 4, orange)
  if (g.extraction || q.recording) return
  const target = parisTarget(g),
    p = g.player
  if (distance(target, p) < 2.78) return
  const angle = Math.atan2(p.x - target.x, p.z - target.z) - p.yaw
  const delta = Math.atan2(Math.sin(angle), Math.cos(angle))
  const px = x - Math.max(-1, Math.min(1, delta / 0.55)) * Math.min(x - 113, 225)
  const arrow = Math.abs(delta) > 0.55 ? (delta > 0 ? '◀  ' : '▶  ') : '◆  '
  label(
    arrow + target.code + ' · ' + target.name,
    px,
    top + (compact ? 33 : 66),
    size - 2,
    q.below ? ally : orange,
    'center',
    true,
  )
}
