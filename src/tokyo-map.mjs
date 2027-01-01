import { panels, barriers, shutters, tokyoTarget } from './tokyo.mjs'
import { trainPosts, destination, journeyTarget } from './tokyo-journey.mjs'

function carriage(c, g, size, mini, col) {
  const r = g.tokyo.journey,
    p = g.player
  const to = journeyTarget(g)
  const span = mini ? 36 : 72
  const unit = size / 650
  const X = (x) => size * (0.5 + (x - (mini ? p.x : 0)) / span)
  const Y = (z) => size * ((r.route ? 0.4 : 0.51) + (z + 85.5) / span)
  const plate = (x, z, w, d, color) => {
    c.fillStyle = color
    c.fillRect(X(x), Y(z), (size * w) / span, (size * d) / span)
  }
  c.save()
  c.beginPath()
  c.rect(0, 0, size, size)
  c.clip()
  c.fillStyle = '#061725'
  c.fillRect(0, 0, size, size)
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (const x of [-21, 0, 21]) {
    plate(x - 10.12, -87.5, 20.24, 4.25, '#436375')
    plate(x - 9.78, -87.12, 19.56, 3.49, x < 0 ? '#572c30' : '#203f4c')
  }
  for (const x of [-10.5, 10.5])
    plate(x - 0.54, -86.05, 1.08, 1.45, x < 0 && r.sealed ? col.danger : col.mint)
  const dot = (o, colour, text, rad) => {
    c.fillStyle = colour
    c.beginPath()
    c.arc(X(o.x), Y(o.z), rad, 0, Math.PI * 2)
    c.fill()
    if (text) {
      c.font = 'bold ' + rad * 1.35 + 'px monospace'
      c.fillStyle = '#10202a'
      c.fillText(text, X(o.x), Y(o.z))
    }
  }
  if (r.route) {
    const y = destination(r.route)
    plate(y.x - 11.45, -83.12, 22.9, 9.3, '#334453')
    plate(y.x - 1.11, -84, 2.22, 2.12, r.open === 1 ? col.mint : '#f8a440')
    dot(y, r.stage === 'arrival' ? '#ff9b48' : col.mint, 'Y', mini ? 7 : 15 * unit)
  }
  for (const o of Object.values(trainPosts)) {
    dot(
      o,
      o === to ? '#ff9b48' : o.code === 'D' && !r.sealed ? col.danger : col.mint,
      o.code,
      mini ? 7 : 16 * unit,
    )
    if (!mini) {
      c.fillStyle = '#edfffb'
      c.font = 'bold ' + 17 * unit + 'px sans-serif'
      c.fillText(o.name, X(o.x), Y(o.z) - (o.code === 'R' ? 64 : 39) * unit, size * 0.215)
    }
  }
  for (const a of g.actors) if (a.hp) dot(a, col.danger, null, mini ? 3 : 6 * unit)
  if (!mini) {
    c.fillStyle = '#e6eceb'
    c.font = 'bold ' + 23 * unit + 'px monospace'
    c.fillText(
      'LIGNE 03    /    ' + Math.round(r.metres) + ' m    /    ' + Math.round(r.speed * 3.6) + ' km/h',
      size * 0.5,
      size * 0.105,
      size * 0.93,
    )
    c.font = 'bold ' + 19 * unit + 'px sans-serif'
    c.fillText(
      r.route ? destination(r.route).name : 'D puis R pour le refuge ou S pour le triage',
      size * 0.5,
      size * 0.77,
      size * 0.93,
    )
    c.fillStyle = '#9fbac5'
    c.fillText(
      r.sealed ? 'Voiture arrière isolée' : 'Voiture arrière contaminée',
      size * 0.5,
      size * 0.835,
      size * 0.94,
    )
  }
  c.translate(X(p.x), Y(p.z))
  c.rotate(-p.yaw)
  const h = mini ? 4 : 8 * unit
  c.fillStyle = '#fff'
  c.beginPath()
  c.moveTo(0, -2 * h)
  c.lineTo(h, h)
  c.lineTo(-h, h)
  c.fill()
  c.restore()
}

export function drawTokyo(c, g, size, mini, col) {
  if (g?.tokyo?.journey) return carriage(c, g, size, mini, col)
  const q = g?.tokyo,
    p = q && g.phase !== 'plane' ? g.player : null
  const s = size / 220
  c.save()
  c.fillStyle = '#061725'
  c.fillRect(0, 0, size, size)
  c.translate(size / 2, size / 2)
  c.scale(s, s)
  for (const b of barriers) {
    c.fillStyle = b.kind === 'track' ? '#568284' : b.kind === 'tower' ? '#384959' : '#536674'
    c.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d)
  }
  for (const [i, b] of shutters.entries()) {
    c.fillStyle = q?.doors & (1 << i) ? col.mint : col.danger
    c.fillRect(b.x - b.w / 2, b.z - 1, b.w, 2)
  }
  for (const a of g?.actors ?? [])
    if (p && a.hp && Math.hypot(p.x - a.x, p.z - a.z) < 26) {
      c.fillStyle = col.danger
      c.beginPath()
      c.arc(a.x, a.z, mini ? 2 : 1, 0, Math.PI * 2)
      c.fill()
    }
  const active = q ? tokyoTarget(g) : panels.I
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  for (const a of Object.values(panels)) {
    const r = mini ? 9 : 4
    c.fillStyle = a === active ? '#ff9249' : a.code === 'L' ? '#f4af63' : col.mint
    c.beginPath()
    c.arc(a.x, a.z, r, 0, Math.PI * 2)
    c.fill()
    c.font = 'bold ' + r * 1.52 + 'px monospace'
    c.fillStyle = '#081217'
    c.fillText(a.code, a.x, a.z)
    if (!mini) {
      c.fillStyle = '#fff'
      c.font = 'bold 5px sans-serif'
      c.fillText(a.name, a.x, a.z + 8)
    }
  }
  if (p) {
    c.translate(p.x, p.z)
    c.rotate(-p.yaw)
    const r = mini ? 4 : 2
    c.fillStyle = '#fff'
    c.beginPath()
    c.moveTo(0, -2 * r)
    c.lineTo(r, r)
    c.lineTo(-r, r)
    c.fill()
  }
  c.restore()
}
