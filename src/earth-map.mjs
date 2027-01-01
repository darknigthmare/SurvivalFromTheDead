import { earthSpace, coordinates, tile } from './earth-space.mjs'
import { earthPosts, targetEarth } from './earth.mjs'
const maps = new WeakMap()
function base(map) {
  if (maps.has(map)) return maps.get(map)
  const canvas = document.createElement('canvas'),
    s = 1024
  canvas.width = canvas.height = s
  const c = canvas.getContext('2d')
  c.fillStyle = '#111f23'
  c.fillRect(0, 0, s, s)
  c.translate(s / 2, s / 2)
  c.scale(s / (2 * map.r), s / (2 * map.r))
  for (const [w, path] of map.city.roads) {
    c.strokeStyle = '#596466'
    c.lineWidth = w
    c.beginPath()
    for (const a of path) c.lineTo(...a)
    c.stroke()
  }
  c.fillStyle = '#947e68'
  c.strokeStyle = '#302c28'
  c.lineWidth = 0.42
  for (const [, pts] of map.city.houses) {
    c.beginPath()
    for (const a of pts) c.lineTo(...a)
    c.fill()
    c.stroke()
  }
  maps.set(map, canvas)
  return canvas
}
export function drawEarth(c, g, size, mini, colors, sector) {
  const map = earthSpace(g?.sector || sector)
  const q = g?.earth,
    p = q && g.phase !== 'plane' ? g.player : null
  const posts = q?.posts ?? earthPosts(map)
  const d = mini ? Math.min(89, map.r) : map.r
  const s = size / (2 * d),
    shift = (v) => Math.max(d - map.r, Math.min(map.r - d, v))
  const ox = size / 2 - (mini && p ? shift(p.x) * s : 0),
    oz = size / 2 - (mini && p ? shift(p.z) * s : 0)
  c.save()
  c.beginPath()
  c.rect(0, 0, size, size)
  c.clip()
  c.drawImage(base(map), ox - s * map.r, oz - s * map.r, 2 * s * map.r, 2 * s * map.r)
  const active = q ? targetEarth(g) : null
  function dot(v, color, r, text) {
    const clamp = (x) => Math.max(r, Math.min(size - r, x))
    const x = clamp(ox + v.x * s),
      z = clamp(oz + v.z * s)
    c.fillStyle = color
    c.strokeStyle = '#0c191e'
    c.lineWidth = 2
    c.beginPath()
    c.arc(x, z, r, 0, Math.PI * 2)
    c.fill()
    c.stroke()
    if (text) {
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.font = 'bold ' + r * 1.35 + 'px monospace'
      c.fillStyle = '#0c191e'
      c.fillText(text, x, z)
    }
  }
  if (p) {
    for (const a of g.actors) if (a.hp && Math.hypot(a.x - p.x, a.z - p.z) < 32) dot(a, colors.danger, 3)
    for (const a of g.crates) if (Math.hypot(a.x - p.x, a.z - p.z) < 52) dot(a, colors.mint, 3)
  }
  for (const v of posts) {
    const done = q?.recovered.includes(v.code)
    if (
      mini &&
      active &&
      v !== active &&
      Math.max(Math.abs(ox + v.x * s - size / 2), Math.abs(oz + v.z * s - size / 2)) > size / 2
    )
      continue
    dot(
      v,
      done ? colors.mint : v === active ? colors.orange : '#f7e9c9',
      mini ? (size < 110 ? 6 : 9) : 16,
      done ? '✓' : v.code,
    )
  }
  if (p) {
    c.save()
    c.translate(ox + s * p.x, oz + s * p.z)
    c.rotate(-p.yaw)
    c.fillStyle = '#fff'
    c.strokeStyle = '#142126'
    c.beginPath()
    const w = mini ? 5 : 10
    c.moveTo(0, -w * 1.65)
    c.lineTo(w, w)
    c.lineTo(0, w * 0.5)
    c.lineTo(-w, w)
    c.closePath()
    c.fill()
    c.stroke()
    c.restore()
  }
  if (!mini) {
    const fix = coordinates(map.city, p ?? { x: 0, z: 0 })
    c.fillStyle = '#081115e0'
    c.fillRect(0, 0, size, 35)
    c.fillStyle = '#fff'
    c.font = 'bold 15px monospace'
    c.textAlign = 'left'
    c.textBaseline = 'middle'
    c.fillText(
      map.city.city.toUpperCase() +
        '   ' +
        fix.lat.toFixed(5) +
        '°   ' +
        fix.lon.toFixed(5) +
        '°   /  16/' +
        (tile(map.city, p ?? { x: 0, z: 0 }) ?? '—'),
      12,
      18,
    )
    c.fillRect(15, size - 26, s * 50, 4)
    c.fillText('50 m', 15, size - 40)
  }
  c.restore()
}
