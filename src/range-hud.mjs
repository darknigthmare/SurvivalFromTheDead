import { braced } from './armory.mjs'

// A 1.17 m square target is mapped with one scale on both axes. Values
// count only the holes that landed on the central paper, never a miss.
export function drawGroup(c, g, gun, edge, top, size, w, h, accent, mint) {
  const { points, series, diameter } = g.range
  const p = g.player
  const compact = w < 550 || h < 450
  const side = compact ? 76 : 114
  const fs = compact ? 11 : 14
  const height = side + 4 * fs + 17
  const width = side + 2 * fs
  const goal = Math.hypot(p.x, p.z + 13)
  c.save()
  c.shadowBlur = 0
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.font = `600 ${fs}px "Barlow Condensed",sans-serif`
  c.translate(edge, top + 2 * size + 12)
  const mini = h < 400 || goal > 21 || Math.cos(p.yaw) < 0.42
  c.fillStyle = '#090f15dc'
  c.fillRect(0, 0, width, mini ? fs * 3 : height)
  const text = (value, y, colour) => {
    c.fillStyle = colour
    c.fillText(value, width / 2, y, width - 6)
  }
  text('CENTRE  /  ' + goal.toFixed(1).replace('.', ',') + ' m', fs * 0.9, '#e3ecec')
  const gap = diameter === null ? '—' : (diameter * 100).toFixed(1).replace('.', ',') + ' cm'
  if (mini) {
    text('ÉCART  ' + gap, fs * 2.15, mint)
    c.restore()
    return
  }
  const x = width / 2,
    y = 2 * fs + side / 2
  c.lineWidth = 1
  c.fillStyle = '#3e474c'
  c.fillRect(fs, 2 * fs, side, side)
  for (const r of [0.56, 0.35, 0.135]) {
    c.beginPath()
    c.arc(x, y, (r * side) / 1.17, 0, Math.PI * 2)
    c.strokeStyle = r === 0.135 ? accent : '#839392'
    c.stroke()
  }
  c.fillStyle = '#bac8c6'
  c.fillRect(x - 4, y - 0.5, 8, 1)
  c.fillRect(x - 0.5, y - 4, 1, 8)
  const last = series.at(-1)
  for (const pt of points) {
    c.beginPath()
    c.arc(x + (pt.x * side) / 1.17, y - (pt.y * side) / 1.17, last?.includes(pt) ? 3 : 2, 0, 2 * Math.PI)
    c.fillStyle = last?.includes(pt) ? mint : '#faf7eb'
    c.strokeStyle = '#131818'
    c.fill()
    c.stroke()
  }
  text('ÉCART  ' + gap, y + side / 2 + fs + 3, mint)
  text(`${points.length} IMP.  /  ${series.length} TIRS`, height - fs * 0.95, '#e3ecec')
  if (braced(gun, p)) text('APPUI', height + fs, mint)
  c.restore()
}
