import { panels, barriers, shutters, tokyoTarget } from './tokyo.mjs'
export function drawTokyo(c, g, size, mini, col) {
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
