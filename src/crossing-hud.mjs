import { pilot, berths, approach, blackBox, order, steering, berthSpeed } from './crossing.mjs'
import { distance } from './sim-space.mjs'

const ink = '#0b181edb',
  white = '#f2f4eb'
export function marineChart(q, c, x, y, w, h, accent, mint) {
  c.save()
  c.translate(x, y)
  c.fillStyle = ink
  c.fillRect(0, 0, w, h)
  const k = w / 222
  c.scale(k, h / 123)
  c.translate(15, 200)
  c.fillStyle = '#194353'
  c.fillRect(-6, -194, 196, 96)
  c.fillStyle = '#4b6067'
  c.fillRect(19, -106, 50, 8)
  c.fillStyle = '#c2faff22'
  for (let i = 0; i < 8; i++) c.fillRect(i * 25, -194, 0.56, 96)
  for (let j = 0; j < 4; j++) c.fillRect(-6, -190 + j * 25, 196, 0.56)
  c.font = 'bold 11px sans-serif'
  c.textAlign = 'center'
  for (const [i, p] of berths.entries()) {
    c.fillStyle = q.stage === 'in' ? mint : '#c8cdcb'
    c.fillRect(p.x - 4, p.z - 3, 8, 7)
    c.fillText(i ? 'EST' : 'V', p.x, p.z + 16)
  }
  if (q.stage === 'out') {
    c.fillStyle = accent
    c.beginPath()
    c.arc(blackBox.x, blackBox.z, 4, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = accent
    c.lineWidth = 0.85
    c.beginPath()
    c.arc(blackBox.x, blackBox.z, 10, 0, Math.PI * 2)
    c.stroke()
  }
  const pt = approach(q)
  c.strokeStyle = '#dae5e7ad'
  c.setLineDash([3, 5])
  c.beginPath()
  c.moveTo(q.x, q.z)
  c.lineTo(pt.x, pt.z)
  c.stroke()
  c.setLineDash([])
  c.translate(q.x, q.z)
  c.rotate(-q.yaw)
  c.beginPath()
  c.moveTo(0, -8)
  c.lineTo(-5, 5)
  c.lineTo(0, 3)
  c.lineTo(5, 5)
  c.closePath()
  c.strokeStyle = '#13222b'
  c.stroke()
  c.fillStyle = white
  c.fill()
  c.restore()
}
export function crossingMarkers(ctx, g, colors, mini) {
  ctx.save()
  ctx.font = 'bold 6px "Barlow Condensed",sans-serif'
  ctx.lineWidth = 1.5
  for (const p of [pilot, blackBox, berths[1]]) {
    if ((mini && p !== pilot) || (g?.crossing?.stage === 'in' && p === blackBox)) continue
    ctx.strokeStyle = '#0a1c24'
    ctx.fillStyle = p === blackBox ? colors.orange : colors.ally
    ctx.beginPath()
    ctx.arc(p.x, p.z, 4.2, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#0c1521'
    ctx.fillText(p === blackBox ? '!' : p === pilot ? 'V' : 'E', p.x, p.z + 2)
    if (!mini) {
      const label = p === pilot ? 'Piloter' : p.name
      ctx.strokeText(label, p.x, p.z - 6)
      ctx.fillStyle = white
      ctx.fillText(label, p.x, p.z - 6)
    }
  }
  ctx.restore()
}

export function crossingHud(g, { c, w, h, key, mobile, orange, mint, danger }) {
  const q = g.crossing
  const narrow = w < 740 || h < 480,
    compact = w < 460
  const target = approach(q),
    meters = distance(q, target),
    delta = steering(q, target)
  const fault = q.engine === 'failed' || q.engine === 'repair'
  const tint = fault || q.warning || q.towing ? danger : q.stage === 'out' ? orange : mint
  const use =
    !q.towing &&
    !q.warning &&
    Math.abs(q.speed) <= berthSpeed &&
    (q.engine === 'failed' || (meters <= 10 && q.engine === 'fixed'))
  const ask =
    q.warning && !q.towing ? (mobile ? 'Saut' : key('jump')) : use ? (mobile ? 'Utiliser' : key('use')) : ''
  const draw = (text, x, y, size, color = white, align = 'left', max = w - 30) => {
    c.font = '600 ' + size + 'px "Barlow Condensed", sans-serif'
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillStyle = color
    c.fillText(text, x, y, max)
  }
  c.save()
  const margin = narrow ? 10 : 24
  const width = Math.min(w - margin * 2, narrow ? 342 : 410)
  c.fillStyle = ink
  c.fillRect(margin, margin, width, 82)
  c.fillStyle = tint
  c.fillRect(margin, margin, 3, 82)
  const ox = margin + 14
  draw(
    'V  /  ' +
      (q.stage === 'out' ? 'ALLER' : 'FRET À BORD') +
      '     ' +
      Math.round(Math.abs(q.speed) * 1.944) +
      ' nd' +
      (q.speed < 0 ? ' AR' : '') +
      '    ' +
      Math.ceil(g.player.hp) +
      ' PV',
    ox,
    margin + 17,
    15,
    tint,
  )
  draw((ask ? ask + '    ' : '') + order(q), ox, margin + 42, narrow ? 19 : 23, white, 'left', width - 25)
  const bearing =
    meters < 10
      ? 'sur zone'
      : Math.abs(delta) < 0.11
        ? 'droit devant'
        : (delta > 0 ? 'gauche ' : 'droite ') + Math.round((Math.abs(delta) * 180) / Math.PI) + '°'
  draw(target.name + '    ' + Math.round(meters) + ' m    ·    ' + bearing, ox, margin + 65, 16, tint)
  if (q.repair) {
    c.fillStyle = tint
    c.fillRect(margin, margin + 79, width * (1 - q.repair / 4), 3)
  }
  const sw = compact ? 113 : narrow ? 148 : 218
  marineChart(q, c, w - margin - sw, compact ? margin + 87 : margin, sw, sw * 0.555, orange, mint)
  const nav = mobile
    ? 'Stick · Pilotage     Saut ×2 · SOS'
    : key('forward') +
      ' / ' +
      key('back') +
      '    Gaz / marche arrière      ' +
      key('left') +
      ' / ' +
      key('right') +
      '    Barre      ' +
      key('jump') +
      ' ×2    SOS'
  const bw = Math.min(560, w - 2 * margin),
    base = mobile ? h - 80 : h - margin - 30
  c.fillStyle = ink
  c.fillRect((w - bw) / 2, base, bw, 30)
  draw(nav, w / 2, base + 15, 16, white, 'center', bw - 14)
  if (!fault && !q.towing && !q.warning && meters > 10) {
    c.translate(w * 0.5, h * (compact ? 0.37 : 0.265))
    c.rotate(-delta)
    c.strokeStyle = ink
    c.lineWidth = 3
    c.fillStyle = tint
    c.beginPath()
    c.moveTo(0, -11)
    c.lineTo(10, 9)
    c.lineTo(0, 4)
    c.lineTo(-10, 9)
    c.closePath()
    c.stroke()
    c.fill()
  }
  c.restore()
}
