import { districtsAt, switched, supply } from './city-services.mjs'
import { chartCentre, ownMark } from './earth-control.mjs'
import { bridges } from './earth-cycle.mjs'
import { earthSpace, coordinates, tile } from './earth-space.mjs'
import { earthPosts, targetEarth } from './earth.mjs'
import { terrain, flights, gallery, span } from './earth-altitude.mjs'
import { route, stops } from './earth-trail.mjs'
const maps = new WeakMap()

function contours(c, r) {
  const pitch = 5
  for (let z = -r; z < r; z += pitch)
    for (let x = -r; x < r; x += pitch) {
      const y = terrain(x, z)
      const v = Math.floor(54 + y * 0.25)
      c.fillStyle = 'rgb(' + Math.floor(v * 0.63) + ',' + v + ',' + Math.floor(v * 0.97) + ')'
      c.fillRect(x, z, pitch, pitch)
      const band = Math.floor(y / 10)
      if (
        Math.floor(terrain(x + pitch, z) / 10) !== band ||
        Math.floor(terrain(x, z + pitch) / 10) !== band
      ) {
        c.fillStyle = '#98b8bc35'
        c.fillRect(x, z, pitch, pitch)
      }
    }
}

function polygon(c, line) {
  c.beginPath()
  for (const [x, z] of line) c.lineTo(x, z)
}
function base(map, city, offset, width) {
  if (maps.has(city)) return maps.get(city)
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(2 * width)
  canvas.height = 4 * map.r
  const c = canvas.getContext('2d')
  c.scale(2, 2)
  c.translate(-offset, map.r)
  if (map.ground) contours(c, map.r)
  for (const [type, color] of [
    ['green', '#2d453a'],
    ['water', '#31667b'],
  ]) {
    c.fillStyle = color
    for (const [, pts] of city[type] ?? []) {
      polygon(c, pts)
      c.fill()
    }
  }
  for (const [w, path] of city.roads) {
    c.strokeStyle = '#596466'
    c.lineWidth = w
    polygon(c, path)
    c.stroke()
  }
  if (map.ground) {
    for (const a of [...flights, gallery, span]) {
      c.strokeStyle = a === gallery ? '#de8f43' : a === span ? '#9ae6dd' : '#e2c89d'
      c.lineWidth = a.width
      polygon(c, [a.pt(0, 0), a.pt(a.length, 0)])
      c.stroke()
    }
  }
  c.fillStyle = '#947e68'
  c.strokeStyle = '#302c28'
  c.lineWidth = 0.42
  for (const [, pts] of city.houses) {
    polygon(c, pts)
    c.fill()
    c.stroke()
  }
  maps.set(city, canvas)
  return canvas
}

function routeBar(c, size, t, p) {
  const y = size - 45
  const X = (x) => size * 0.08 + (size * 0.84 * (x + 5200)) / 5200
  c.fillStyle = '#061116ed'
  c.fillRect(0, y - 18, size, 67)
  c.fillStyle = '#697778'
  c.fillRect(X(-5200), y - 1, X(0) - X(-5200), 3)
  c.textAlign = 'center'
  c.font = '600 13px monospace'
  for (const [i, stop] of stops.entries()) {
    c.fillStyle = (i === 0 ? t?.done : t?.started && (i < t.index || t.leg !== 'aller'))
      ? '#89ffd9'
      : '#ffd68d'
    c.fillRect(X(stop.x) - 3, y - 4, 6, 9)
    c.fillText(stop.code, X(stop.x), y + 17)
  }
  if (p) {
    c.fillStyle = '#fff'
    c.beginPath()
    c.arc(X(p.x), y, 6, 0, Math.PI * 2)
    c.fill()
  }
  c.fillStyle = '#eef1eb'
  c.fillText(
    t?.started
      ? '5,2 km  ·  ' + t.leg.toUpperCase() + '  ·  ' + Math.round(t.distance) + ' m parcourus'
      : '5,2 km  ·  ALLER VERS L’OUEST  /  RETOUR AU T0',
    size / 2,
    y + 36,
    size * 0.94,
  )
}
export function drawEarth(c, g, size, mini, colors, sector) {
  const map = earthSpace(g?.sector || sector)
  const q = g?.earth,
    p = q && g.phase !== 'plane' ? g.player : null
  const posts = q?.posts ?? earthPosts(map)
  const d = mini ? Math.min(89, map.r) : map.r
  const s = size / (2 * d),
    shift = (v) => Math.max(d - map.r, Math.min(map.r - d, v))
  const centre = !mini
    ? chartCentre(map, p)
    : map.stream && p
      ? Math.max(map.west + d, Math.min(map.r - d, p.x))
      : p
        ? shift(p.x)
        : 0
  const ox = size / 2 - centre * s,
    oz = size / 2 - (mini && p ? shift(p.z) * s : 0)
  c.save()
  c.beginPath()
  c.rect(0, 0, size, size)
  c.clip()
  c.fillStyle = '#111f23'
  c.fillRect(0, 0, size, size)
  if (map.stream) {
    for (const id of map.stream.nearby(centre, d + 62)) {
      const part = map.stream.at(id)
      const offset = part.left - 62,
        width = part.right - part.left + 124
      c.drawImage(base(map, part, offset, width), ox + s * offset, oz - s * map.r, width * s, 2 * s * map.r)
    }
    c.beginPath()
    if (!q?.trail?.done)
      for (const v of route) if (Math.abs(v.x - centre) < d + 82) c.lineTo(ox + s * v.x, oz + s * v.z)
    c.strokeStyle = '#121519'
    c.lineWidth = mini ? 3 : 6
    c.stroke()
    c.strokeStyle = q?.trail?.leg === 'retour' ? colors.mint : '#f8a94d'
    c.lineWidth = mini ? 1.5 : 3
    c.stroke()
  } else
    c.drawImage(
      base(map, map.city, -map.r, 2 * map.r),
      ox - s * map.r,
      oz - s * map.r,
      2 * s * map.r,
      2 * s * map.r,
    )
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
  if (map.stream)
    for (const [i, b] of bridges.entries()) {
      if (Math.abs(b.x - centre) > d + 18) continue
      c.beginPath()
      for (const n of [-b.half, b.half]) {
        const [x, z] = b.at(n)
        c.lineTo(ox + s * x, oz + s * z)
      }
      c.lineWidth = mini ? 4 : 6
      c.strokeStyle = q?.locks?.[i].lift > 0 ? colors.danger : colors.mint
      c.stroke()
      if (!mini) dot({ ...b, z: b.z - 16 }, colors.mint, 14, b.code)
    }
  for (const v of map.stream ? [...posts, ...stops] : posts) {
    const trail = v.code.startsWith('T')
    if (map.stream && v !== active && Math.abs(v.x - centre) > d) continue
    if (trail && mini && q?.trail?.done) continue
    const done = trail
      ? q?.trail?.done ||
        (q?.trail?.started &&
          v.code !== 'T0' &&
          (q.trail.leg === 'retour' || q.trail.index > Number(v.code[1])))
      : q?.recovered.includes(v.code)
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
  if (
    q?.bike &&
    !q.bike.mounted &&
    p &&
    Math.hypot(p.x - q.bike.x, p.z - q.bike.z) > 7 &&
    Math.abs(q.bike.x - centre) < d &&
    (!mini || Math.abs(q.bike.z - p.z) < d)
  )
    dot(q.bike, '#b3ff96', mini ? 8 : 14, 'V')
  if (p)
    for (const zone of districtsAt(g))
      for (const b of zone.panels) {
        if (Math.abs(b.x - centre) <= d && (!mini || Math.hypot(p.x - b.x, p.z - b.z) < 50))
          dot(b, switched(supply(g), b) ? colors.mint : '#e08b54', mini ? 7 : 11, '⚡' + (b.circuit + 1))
      }
  for (const a of q?.locals ?? []) {
    if (a.courier && !a.satchel) continue
    if (a.taken || Math.abs(a.x - centre) > d || (mini && (!p || Math.hypot(p.x - a.x, p.z - a.z) > 45)))
      continue
    dot(a, a.known ? colors.mint : '#ffd182', mini ? 7 : 12, a.courier ? 'R' + a.code : 'R')
  }
  if (!mini) for (const shop of map.shops ?? []) if (!shop.drawn || shop.crate) dot(shop.cache, '#b3ff96', 9, '+')
  const mark = ownMark(g)
  if (mark && p) {
    c.save()
    c.strokeStyle = '#7adaff'
    c.lineWidth = mini ? 1.6 : 2.6
    c.setLineDash([6, 5])
    c.beginPath()
    c.moveTo(ox + s * p.x, oz + s * p.z)
    c.lineTo(ox + s * mark.x, oz + s * mark.z)
    c.stroke()
    c.restore()
    dot(mark, '#7adaff', mini ? 7 : 14, 'G')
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
        fix.lat.toFixed(6) +
        '°   ' +
        fix.lon.toFixed(6) +
        '°   /  16/' +
        (tile(map.city, p ?? { x: 0, z: 0 }) ?? '—'),
      12,
      18,
    )
    const legend = size - (map.stream ? 96 : 26)
    c.fillRect(15, legend, s * 50, 4)
    c.fillText('50 m', 15, legend - 14)
    if (map.stream) routeBar(c, size, q?.trail, p)
    if (map.ground) {
      c.textAlign = 'right'
      c.fillText('Abri orange   /   Viaduc vert   /   Courbes 10 m', size - 14, size - 20, size * 0.68)
    }
  }
  c.restore()
}
