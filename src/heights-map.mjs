import { part, opening } from './heights-weakpoints.mjs'
import { tracker } from './identity.mjs'
import { tactical } from './tactical.mjs'
import { sites, portals, uplinks, landings, objects, levelName, side, location } from './heights-layout.mjs'
import { canExtract } from './mission.mjs'
import { distance } from './sim-space.mjs'

const ink = '#0b1318',
  cream = '#ffefdb'
function icon(ctx, x, z, r, bg, text) {
  ctx.fillStyle = bg
  ctx.beginPath()
  ctx.arc(x, z, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = ink
  ctx.font = '900 ' + r * 1.12 + 'px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(text, x, z + 0.395 * r, r * 1.69)
}
export function showGates(c, mini, palette) {
  const amber = tactical(palette).orange
  for (const e of portals) icon(c, e.x * 0.933, e.z * 0.933, mini ? 7.2 : 5.86, amber, 'A7')
}

export function drawHeights(c, g, size, mini = false, palette) {
  const { mint: teal, ally: blue, orange: amber, danger } = tactical(palette)
  const h = g.heights,
    p = g.player
  const local = mini && h.site
  const scale = size / (local ? 28 : 224)
  c.save()
  c.beginPath()
  c.rect(0, 0, size, size)
  c.clip()
  c.fillStyle = '#101d22ef'
  c.fillRect(0, 0, size, size)
  c.translate(size / 2, size / 2)
  c.scale(scale, scale)
  if (local) c.translate(-h.site.x, -h.site.z)
  function label(text, x, z, max = 60, color = cream, font = 5.1) {
    c.fillStyle = color
    c.strokeStyle = '#101614'
    c.lineWidth = font * 0.29
    c.font = 'bold ' + font + 'px "Barlow Condensed", sans-serif'
    c.textAlign = 'center'
    c.strokeText(text, x, z, max)
    c.fillText(text, x, z, max)
  }
  if (!local) {
    c.fillStyle = '#293e30'
    c.fillRect(-104, -104, 208, 208)
    c.fillStyle = '#5e5136'
    c.fillRect(22, 9, 81, 94)
    c.fillStyle = '#35404a'
    c.fillRect(22, -91, 75, 79)
    c.fillStyle = '#2d3132'
    c.fillRect(-11, -104, 22, 208)
    c.fillStyle = '#feeac980'
    for (let z = -104; z < 104; z += 6) for (const d of [-1, 1]) c.fillRect(d * 5, z, 0.44, 3.8)
    c.fillStyle = '#ffffff11'
    for (let i = -100; i <= 100; i += 25) {
      c.fillRect(-104, i, 208, 0.42)
      c.fillRect(i, -104, 0.42, 208)
    }
  }
  for (const s of sites) {
    c.fillStyle = '#10191d'
    c.fillRect(s.x - 12, s.z - 10, 24, 20)
  }
  for (const o of objects) {
    if (o.floor !== (local ? h.floor : 0) || h.damage?.[part(o)]) continue
    if (o.kind === 'pine') {
      if (local) continue
      c.fillStyle = '#598464'
      c.beginPath()
      c.arc(o.x, o.z, 1.34, 0, Math.PI * 2)
      c.fill()
    } else {
      c.fillStyle = o.h > 2.65 ? '#9fa9a9' : o.h > 1.3 ? '#718489' : '#515d62'
      const w = Math.max(local ? 0.22 : 0.97, o.w),
        d = Math.max(local ? 0.22 : 0.97, o.d)
      c.fillRect(o.x - w / 2, o.z - d / 2, w, d)
    }
  }
  if (!mini) {
    label('PINÈDE', -82, -9, 30, '#9ccfa8')
    label('LES VIGNES', 58, 83, 52, '#d7c88e')
    for (const a of sites) label(a.name, a.x, a.z - 13, 46)
    label('◆ Radio     H Hélicoptère     V Véhicule     A7 Port', 0, 110, 178, cream, 4.76)
  }
  if (!local || (h.site.id === 'estate' && !h.floor))
    label(
      h.damage?.wall ? '↔' : '!',
      opening.x,
      opening.z + 0.7,
      local ? 3.5 : 5.5,
      h.damage?.wall ? teal : amber,
      local ? 2.36 : 5,
    )
  if (local) {
    const { x, z, top } = h.site
    label(h.site.name + '  ·  ' + levelName(h.site, h.floor), x, z - 10.81, 24, cream, 1.8)
    for (const t of [-1, 1]) {
      if (h.floor + t > top || h.floor + t < -1) continue
      const u = x + t * side(h.floor) * 1.13
      if (h.site.id === 'estate' && Math.min(h.floor, h.floor + t) === 0 && h.damage?.stairs) {
        c.fillStyle = '#8c3424'
        c.fillRect(u - 1, z - 3.5, 2, 7)
        label('×', u, z + 0.5, 1.7, cream, 2.1)
        label('T', u, z + t * 4.76 + 0.4, 1.9, amber, 2.3)
        continue
      }
      c.fillStyle = t > 0 ? '#377465' : '#256282'
      c.fillRect(u - 1, z - 3.5, 2, 7)
      label(side(h.floor) > 0 ? '▲' : '▼', u, z + 0.29, 1.7, t > 0 ? teal : blue, 1.6)
      label(t > 0 ? '+' : '−', u, z + 2, 1.4, cream, 1.92)
    }
  } else {
    for (const s of sites) label('▲', s.x, s.z + 2, 6, teal, 6)
    for (const e of portals) icon(c, e.entry.x, e.entry.z * 0.936, mini ? 7.3 : 5.83, amber, 'A7')
  }
  for (const e of landings)
    if (!local || e.floor === h.floor)
      icon(c, e.x, e.z, local ? 1.33 : mini ? 6.6 : 4.85, canExtract(g) && h.radio ? teal : '#c0b49a', 'H')
  if (!h.radio)
    for (const r of uplinks)
      if (!local || r.floor === h.floor) {
        c.fillStyle = amber
        const a = local ? 0.84 : mini ? 5.3 : 3.88
        c.save()
        c.translate(r.x, r.z)
        c.rotate(Math.PI / 4)
        c.fillRect(-a * 0.73, -a * 0.73, a * 1.46, a * 1.46)
        c.restore()
        if (!mini) label(levelName(r.site, r.floor), r.x, r.z + 8, 18, amber, 4.1)
      }
  if (g.mode !== 'hardcore') {
    const w = local ? 0.63 : 2.667
    c.fillStyle = '#ffe2a5'
    for (const o of g.crates)
      if (o.floor === h.floor && distance(o, p) < 25) c.fillRect(o.x - w / 2, o.z - w / 2, w, w)
    c.fillStyle = danger
    for (const a of g.actors)
      if (a.floor === h.floor && a.hp && !a.sleep && distance(a, p) < 23) {
        c.beginPath()
        c.arc(a.x, a.z, local ? 0.433 : mini ? 2.45 : 1.518, 0, Math.PI * 2)
        c.fill()
      }
  }
  if (!local || !h.floor) {
    for (const v of g.vehicles ?? []) {
      if (v === g.vehicle || !v.hp || (g.mode === 'hardcore' && distance(v, p) > 36)) continue
      icon(c, v.x, v.z, local ? 0.85 : mini ? 4.7 : 3.72, v.clinic ? '#fff5ce' : amber, v.clinic ? '✚' : 'V')
    }
  }
  const old = tracker(g)
  if (old && (!local || h.floor === old.floor)) {
    icon(c, old.x, old.z, local ? 1.04 : mini ? 5.36 : 4.22, '#ffbfa2', 'D')
    if (!mini)
      label('D · ' + levelName(location(old) ?? {}, old.floor), old.x, old.z - 5.8, 29, '#ffdfbb', 4.2)
  }
  for (const a of g.mates ?? []) {
    if (p.vehicleId != null && a.vehicleId === p.vehicleId) continue
    const radius = local ? 1.12 : mini ? 5.12 : 3.72
    const status = a.down ? '✚' : a.disconnected ? '?' : String(a.slot + 1)
    icon(c, a.x, a.z, radius, a.down ? amber : blue, status)
    if (!mini || (local && a.floor !== h.floor)) {
      const difference = a.floor - h.floor
      const floor = local
        ? (difference > 0 ? '▲' : '▼') + Math.abs(difference)
        : 'J' + (a.slot + 1) + ' · ' + levelName(location(a) ?? {}, a.floor)
      label(floor, a.x, a.z - radius * 1.35, local ? 3.5 : 28, blue, local ? 1.36 : 4.15)
    }
  }
  c.translate(p.x, p.z)
  c.rotate(-p.yaw)
  const f = local ? 0.218 : mini ? 1.33 : 1
  c.scale(f, f)
  c.fillStyle = '#ffffff'
  c.strokeStyle = ink
  c.lineWidth = 0.89
  c.beginPath()
  c.moveTo(0, -6)
  c.lineTo(-4, 4)
  c.lineTo(0, 2.4)
  c.lineTo(4, 4)
  c.closePath()
  c.fill()
  c.stroke()
  c.restore()
}
