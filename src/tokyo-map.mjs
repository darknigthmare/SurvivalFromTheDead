import { wardLayout, extent } from './tokyo-layout.mjs'
import { wardChoices, wardTarget } from './tokyo-ward.mjs'
import { distance, navigator } from './sim-space.mjs'
import { panels, barriers, shutters, tokyoTarget } from './tokyo.mjs'
import { trainPosts, destination, journeyTarget } from './tokyo-journey.mjs'

import { railVoteLabel } from './tokyo-vote.mjs'

// Les numéros correspondent aux sièges du vote et aux appels radio.
function crew(c, g, X, Y, mini, r, col) {
  c.save()
  for (const a of g.mates ?? []) {
    const x = X(a.x),
      y = Y(a.z)
    const shift = !mini && g.tokyo?.journey?.stage === 'choice' ? 3 * r : 0
    if (shift) {
      c.strokeStyle = '#7ccdfa'
      c.lineWidth = r * 0.16
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x, y + shift)
      c.stroke()
    }
    c.beginPath()
    c.arc(x, y + shift, r, 0, Math.PI * 2)
    c.fillStyle = a.disconnected ? '#91a0ad' : a.down ? col.danger : '#7ccdfa'
    c.fill()
    c.strokeStyle = '#071522'
    c.lineWidth = r * 0.21
    c.stroke()
    if (mini) continue
    c.font = 'bold ' + r * 1.6 + 'px monospace'
    c.fillStyle = '#061725'
    c.fillText(String(a.slot + 1), x, y + shift)
  }
  c.restore()
}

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
      g.tokyo.assembly ??
        (r.stage === 'choice' && r.votes
          ? railVoteLabel(r)
          : r.route
            ? destination(r.route).name
            : 'D puis R pour le refuge ou S pour le triage'),
      size * 0.5,
      size * 0.77,
      size * 0.93,
    )
    c.fillStyle = '#9fbac5'
    c.fillText(
      r.stage === 'choice' && r.votes
        ? 'Mon vote ' +
            (r.votes[p.slot] ?? '—') +
            '    /    Égalité → Refuge    /    Interagir à nouveau pour retirer'
        : r.sealed
          ? 'Voiture arrière isolée'
          : 'Voiture arrière contaminée',
      size * 0.5,
      size * 0.835,
      size * 0.94,
    )
  }
  crew(c, g, X, Y, mini, mini ? 3 : 9 * unit, col)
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
  if (g?.tokyo?.ward) return drawWard(c, g, size, mini, col)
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
    crew(
      c,
      g,
      (x) => x,
      (z) => z,
      mini,
      mini ? 4 : 2.7,
      col,
    )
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

const guide = new WeakMap()
function trail(g, to) {
  const p = g.player,
    q = g.tokyo.ward
  let cache = guide.get(g)
  if (cache?.route !== q.route) cache = null
  if (cache?.to === to && distance(cache.from, p) < 9) return cache.points
  const nav = cache?.nav ?? navigator(g)
  const from = { x: p.x, z: p.z }
  const points = []
  let point = from
  // Reusing the same search tree needs a fresh target even on the next frame.
  const tick = (cache?.tick ?? g.time) + 1
  for (let i = 0; i < 320 && distance(point, to) > 1; i++) {
    const step = nav(point, to, tick)
    if (distance(point, step) < 0.1) break
    points.push(step)
    point = step
  }
  guide.set(g, { route: q.route, points, to, from, nav, tick })
  return points
}
function drawWard(c, g, size, mini, col) {
  const q = g.tokyo.ward,
    p = g.player
  const { posts, roads, obstacles, title, gardens } = wardLayout(q.route)
  const span = mini ? 138 : extent * 2 + 112,
    s = size / span
  const X = (x) => size * 0.5 + (x - (mini ? p.x : 0)) * s
  const Y = (z) => size * 0.5 + (z - (mini ? p.z : 0)) * s
  c.save()
  c.beginPath()
  c.rect(0, 0, size, size)
  c.clip()
  c.fillStyle = '#071622'
  c.fillRect(0, 0, size, size)
  const rect = ({ x, z, w, d }, ink) => {
    if (mini && (Math.abs(x - p.x) > w / 2 + span * 0.5 || Math.abs(z - p.z) > d / 2 + span * 0.5)) return
    c.fillStyle = ink
    c.fillRect(X(x - w / 2), Y(z - d / 2), Math.max(1, w * s), Math.max(1, d * s))
  }
  for (const o of roads) rect(o, '#304856')
  for (const o of gardens) rect(o, '#1c443f')
  const colors = {
    water: '#19669a',
    rail: '#704a47',
    fence: '#4384a0',
    wall: '#576373',
    container: '#503e45',
    shop: '#192d3e',
  }
  for (const o of obstacles) rect(o, colors[o.kind] ?? '#3a3b46')
  const active = wardTarget(g)
  const options = wardChoices(g)
  c.beginPath()
  c.moveTo(X(p.x), Y(p.z))
  for (const o of trail(g, active)) c.lineTo(X(o.x), Y(o.z))
  c.strokeStyle = '#ffae50'
  c.lineWidth = mini ? 2 : 5 * s
  c.stroke()
  const dot = (x, y, r, color) => {
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  if (!mini) {
    c.fillStyle = '#c8e3f6'
    c.font = 'bold ' + 30 * s + 'px monospace'
    c.fillText(title + '   /   1 120 m   /   N ↑', size * 0.5, 27 * s)
    c.fillStyle = '#aabbcc'
    c.font = 'bold ' + 24 * s + 'px sans-serif'
    c.fillText(
      'V  Sirène     N  Discret     C  Soins     M  Munitions     Z  Évacuation',
      size * 0.5,
      size - 27 * s,
      size * 0.95,
    )
  }
  for (const o of Object.values(posts)) {
    const r = mini ? 8 : 25 * s
    const x = X(o.x),
      y = Y(o.z)
    const ink =
      o === active ? '#ffae50' : options.includes(o) ? col.mint : q.done[o.code] ? '#627d87' : '#aec0ce'
    dot(x, y, r * 1.14, '#071522')
    dot(x, y, r, ink)
    c.font = 'bold ' + r * 1.46 + 'px monospace'
    c.fillStyle = '#071522'
    c.fillText(o.code, x, y)
    if (!mini) {
      const label = o.name,
        y0 = y + r + 18 * s
      c.font = 'bold ' + 24 * s + 'px sans-serif'
      const width = Math.min(207 * s, c.measureText(label).width + 14 * s)
      c.fillRect(x - width / 2, y0 - 16 * s, width, 32 * s)
      c.fillStyle = '#f0f8ff'
      c.fillText(label, x, y0, width - 7 * s)
    }
  }
  for (const a of g.actors) if (a.hp && distance(p, a) < 28) dot(X(a.x), Y(a.z), mini ? 3 : 6 * s, col.danger)
  if (mini) for (const item of g.crates) rect({ x: item.x, z: item.z, w: 3, d: 3 }, '#fbda7b')
  crew(c, g, X, Y, mini, mini ? 3 : 17 * s, col)
  c.translate(X(p.x), Y(p.z))
  c.rotate(-p.yaw)
  const r = mini ? 5 : 12 * s
  c.fillStyle = '#fff'
  c.strokeStyle = '#081322'
  c.lineWidth = 1.5
  c.beginPath()
  c.moveTo(0, -2 * r)
  c.lineTo(r, r)
  c.lineTo(-r, r)
  c.closePath()
  c.fill()
  c.stroke()
  c.restore()
}
