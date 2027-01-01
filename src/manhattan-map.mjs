import { manhattanTarget } from './manhattan.mjs'
import { interiors, nySpace, rooms, stationsOf } from './manhattan-layout.mjs'
import { coordinates } from './earth-space.mjs'

let cityMap
function streetPlan(city, r) {
  if (cityMap) return cityMap
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')
  c.translate(512, 512)
  c.scale(512 / r, 512 / r)
  for (const [w, path] of city.roads) {
    c.strokeStyle = '#495966'
    c.lineWidth = w
    c.beginPath()
    for (const point of path) c.lineTo(...point)
    c.stroke()
  }
  c.strokeStyle = '#192025'
  c.fillStyle = '#857966'
  c.lineWidth = 0.76
  for (const [, pts] of city.houses) {
    c.beginPath()
    for (const p of pts) c.lineTo(...p)
    c.closePath()
    c.fill()
    c.stroke()
  }
  return (cityMap = canvas)
}
export function drawManhattan(c, g, size, mini, palette) {
  const { room } = g.manhattan
  const { mint, orange, danger, ally } = palette
  const outside = room === 'street'
  const { r, city } = nySpace(room)
  const p = g.player
  const goal = manhattanTarget(g)
  const span = outside ? (mini ? 83 : r * 1.14) : 23
  const scale = size / (span * 2)
  const center = outside && mini ? p : { x: 0, z: 0 }
  const x = (v) => size / 2 + scale * (v - center.x)
  const z = (v) => size / 2 + scale * (v - center.z)
  const label = (u, v, text, color, font, max = size) => {
    c.fillStyle = color
    c.font = '700 ' + font + 'px "Barlow Condensed",sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, u, v, max)
  }
  c.save()
  c.beginPath()
  c.rect(0, 0, size, size)
  c.clip()
  c.fillStyle = '#101e27'
  c.fillRect(0, 0, size, size)
  if (outside) c.drawImage(streetPlan(city, r), x(-r), z(-r), r * scale * 2, r * scale * 2)
  else {
    c.fillStyle = '#43515a'
    c.fillRect(x(-20), z(-16), 40 * scale, 32 * scale)
    for (const b of interiors[room]) {
      c.fillStyle = b.h > 2.7 ? '#132932' : b.h > 1.3 ? '#aab0a7' : '#898a80'
      c.fillRect(x(b.x - b.w / 2), z(b.z - b.d / 2), Math.max(1, b.w * scale), Math.max(1, b.d * scale))
    }
  }
  function dot(v, color, d, text, clamp = false) {
    const bound = (u) => (clamp ? Math.max(d + 2, Math.min(size - d - 2, u)) : u)
    const u = bound(x(v.x)),
      w = bound(z(v.z))
    c.beginPath()
    c.arc(u, w, d, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
    c.strokeStyle = '#0c191c'
    c.lineWidth = 1.5
    c.stroke()
    if (text) label(u, w, text, '#15222a', 1.45 * d)
  }
  for (const a of g.actors)
    if (a.hp && !a.sleep && Math.hypot(a.x - p.x, a.z - p.z) < 28) dot(a, danger, mini ? 2 : 4)
  for (const a of g.crates) dot(a, mint, mini ? 1.8 : 3)
  for (const v of stationsOf(g)) {
    const active = v.code === goal?.code,
      done = g.earth.recovered.includes(v.code)
    const u = x(v.x),
      w = z(v.z)
    dot(v, active ? orange : done ? mint : '#f6ead7', mini ? 7 : 17, v.code, active)
    if (!mini) {
      const px = Math.max(108, Math.min(size - 108, u))
      const y = w + (w > size * 0.68 ? -31 : 31)
      c.fillStyle = '#0e1d23ec'
      c.fillRect(px - 104, y - 13, 208, 26)
      label(px, y, v.name, active ? orange : '#eee7d7', 18, 198)
    }
  }
  for (const a of g.mates ?? g.squad ?? [])
    if (a.slot !== p.slot && !a.left)
      dot(a, a.down ? danger : ally, mini ? 4 : 11, mini ? null : String(a.slot + 1))
  if (!mini) {
    label(
      size / 2,
      23,
      outside ? 'MANHATTAN  /  NEW YORK' : 'INTÉRIEUR  /  ' + rooms[room].name.toUpperCase(),
      orange,
      24,
    )
    const fix = outside ? coordinates(city, p) : null
    label(
      size / 2,
      size - 17,
      outside
        ? '© OpenStreetMap · ODbL 1.0   /   ' + fix.lat.toFixed(5) + '°, ' + fix.lon.toFixed(5) + '°'
        : '0  /  Entrée       1 et 2  /  Replis vers la rue',
      '#c4d2d3',
      17,
    )
  }
  c.translate(x(p.x), z(p.z))
  c.rotate(-p.yaw)
  const a = mini ? 5 : 10
  c.beginPath()
  c.moveTo(0, -1.62 * a)
  c.lineTo(a, a)
  c.lineTo(0, a * 0.4)
  c.lineTo(-a, a)
  c.closePath()
  c.fillStyle = '#fff'
  c.fill()
  c.strokeStyle = '#0c181d'
  c.stroke()
  c.restore()
}
