import { beds, burner, doorway, outlet, rows, seatX } from './flight-layout.mjs'

// The cabin plan follows the collision map, with a wider lateral scale for labels.
// Positive Z is aft. Front, left and right agree with the initial view.
export function drawFlight(c, g, size, palette) {
  const f = g.flight,
    p = g.player
  const { orange, mint, danger, ally } = palette
  const white = '#e6eceb',
    muted = '#a3b4be'
  c.save()
  c.scale(size / 720, size / 720)
  const x = (u) => 360 + u * 29,
    y = (v) => 363 + v * 25
  function label(text, a, b, color = white, scale = 20, align = 'left') {
    c.fillStyle = color
    c.font = '600 ' + scale + 'px "Barlow Condensed",sans-serif'
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillText(text, a, b)
  }
  function block(u, v, w, d, color) {
    c.fillStyle = color
    c.fillRect(x(u) - w * 14.5, y(v) - d * 12.5, w * 29, d * 25)
  }
  function dot(a, fill, symbol) {
    c.beginPath()
    c.arc(x(a.x), y(a.z), 11, 0, Math.PI * 2)
    c.fillStyle = fill
    c.fill()
    label(symbol, x(a.x), y(a.z) + 0.5, '#10232d', 18, 'center')
  }
  function trace(a, b, cx, cy, color) {
    c.beginPath()
    c.moveTo(a, b)
    c.lineTo(cx, cy)
    c.strokeStyle = color
    c.lineWidth = 2
    c.stroke()
  }
  c.fillStyle = '#101d25'
  c.fillRect(0, 0, 720, 720)
  for (let i = 0; i < 720; i += 24) {
    trace(0, i, 720, i, '#ffffff08')
    trace(i, 0, i, 720, '#ffffff08')
  }
  label(f.aid ? 'ASTER   07' : 'ML   218', 23, 30, orange, 29)
  label(f.aid ? 'TRANSPORT SANITAIRE' : 'VOL CIVIL', 24, 61, muted, 18)
  label(f.altitude + ' m', 696, 31, white, 27, 'right')
  label('Secours dans ' + Math.ceil(f.duration - g.phaseTime) + ' s', 696, 60, muted, 18, 'right')
  // Swept wing silhouette and outline of the pressurised section.
  c.beginPath()
  c.moveTo(359, 303)
  for (const [a, b] of [
    [122, 400],
    [122, 437],
    [359, 388],
    [598, 437],
    [598, 400],
  ])
    c.lineTo(a, b)
  c.closePath()
  c.fillStyle = '#263a46'
  c.fill()
  c.beginPath()
  c.roundRect(287, 68, 146, 587, 57)
  c.fillStyle = '#1a2e3a'
  c.fill()
  c.lineWidth = 2
  c.strokeStyle = '#7d95a4'
  c.stroke()
  label('AVANT', 360, 92, white, 16, 'center')
  label('ARRIÈRE', 360, 627, white, 16, 'center')
  const seat = '#415967'
  if (f.aid) {
    for (const a of beds) block(a.x, a.z, 0.95, 2.088, seat)
    for (const a of f.pallets) {
      block(a.x, a.z, 1.18, 1.06, seat)
      if (!a.launched) dot(a, orange, 'C')
    }
  } else {
    for (const z of rows) for (const d of [-1, 1]) for (const sx of seatX) block(sx * d, z, 0.566, 0.77, seat)
  }
  for (const i of [1, 0]) {
    const d = doorway(f, i),
      s = Math.sign(d.x),
      open = i || f.opened
    const color = open ? mint : orange
    block(d.x, d.z, 0.28, 1.164, color)
    const left = s < 0
    const labelX = 360 + s * 117
    label('PORTE ' + d.name, labelX, y(d.z) - 12, color, 22, left ? 'right' : 'left')
    label(open ? 'Saut autorisé' : 'À déverrouiller', labelX, y(d.z) + 12, muted, 18, left ? 'right' : 'left')
    if (open) {
      c.beginPath()
      c.moveTo(x(d.x) + s * 35, y(d.z))
      c.lineTo(x(d.x) + s * 17, y(d.z) - 9)
      c.lineTo(x(d.x) + s * 17, y(d.z) + 9)
      c.fillStyle = color
      c.fill()
    } else label('×', x(d.x) + s * 25, y(d.z), color, 28, 'center')
  }
  if (f.hole) {
    const leak = outlet(f),
      s = Math.sign(leak.x)
    label('BRÈCHE', 360 + s * 115, y(leak.z), danger, 21, s < 0 ? 'right' : 'left')
    dot(leak, danger, '!')
  }
  if (f.ignition && !f.extinguished) dot(burner(f), danger, '!')
  if (f.vent?.active) {
    dot({ x: 0, z: 10.72 }, orange, 'V')
    trace(373, 631, 460, 631, orange)
    label('VENTILATION', 469, 629, orange)
    label(Math.max(0, Math.ceil(f.vent.due - g.phaseTime)) + ' s avant diffusion', 469, 653, white, 18)
  }
  for (const a of g.crates) dot(a, orange, '+')
  for (const a of f.passengers) {
    const waiting = a.flow === 'hold' || a.flow === 'back' || a.flow === 'queue'
    const fever = !a.rescued && a.fever > 0.15
    const tint = fever ? danger : waiting ? orange : a.rescued ? mint : ally
    if (a.goal != null) {
      const door = doorway(f, a.goal)
      const mid = Math.abs(a.z - door.z) < 0.067 ? a.x : 0
      trace(x(a.x), y(a.z), x(mid), y(a.z), tint)
      trace(x(mid), y(a.z), x(mid), y(door.z), tint)
      trace(x(mid), y(door.z), x(door.x), y(door.z), tint)
    }
    dot(a, tint, fever ? '!' : waiting ? '…' : a.urgent ? 'U' : a.rescued ? '✓' : 'P')
  }
  for (const a of g.actors) if (a.hp && g.mode !== 'hardcore') dot(a, danger, '×')
  c.save()
  for (const a of g.mates ?? []) {
    c.fillStyle = ally
    c.beginPath()
    c.arc(x(a.x), y(a.z), 6, 0, Math.PI * 2)
    c.fill()
  }
  c.translate(x(p.x), y(p.z))
  c.rotate(-p.yaw)
  c.fillStyle = '#fff'
  c.strokeStyle = '#111'
  c.beginPath()
  c.moveTo(0, -16)
  c.lineTo(9, 8)
  c.lineTo(0, 4)
  c.lineTo(-9, 8)
  c.closePath()
  c.fill()
  c.stroke()
  c.restore()
  label('P  /  ' + (f.aid ? 'Blessé' : 'Passager'), 24, 246, ally)
  label('+  /  Caisse', 24, 277, orange)
  if (f.aid) label('C  /  Colis à larguer', 24, 308, orange)
  if (f.aid) label('U  /  Prioritaire', 24, 339, ally)
  label('…  /  En attente', 694, 308, orange, 20, 'right')
  if (g.mode !== 'hardcore') label('×  /  Infecté', 694, 246, danger, 20, 'right')
  label('!  /  Danger', 694, 277, danger, 20, 'right')
  label('PÉRIMÈTRE NEX-13', 24, 521, muted, 18)
  f.infected.forEach((zone, i) => label(zone.toUpperCase(), 24, 554 + 27 * i, danger))
  label('ÉVACUÉS', 694, 522, muted, 18, 'right')
  label(f.saved + ' / 4', 694, 558, mint, 34, 'right')
  if (f.aid) label('Colis largués   ' + f.supplies.length + ' / 3', 694, 598, orange, 18, 'right')
  label('PLAN DE CABINE', 360, 688, muted, 21, 'center')
  c.restore()
}
