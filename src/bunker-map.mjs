import {
  archive,
  dossier,
  drain,
  freight,
  generator,
  rooms,
  walls,
  furniture,
  gates,
} from './bunker-layout.mjs'
import { distance } from './sim-space.mjs'

export function drawBunker(ctx, g, size, mini, c) {
  const scale = size / 128,
    v = g.vault,
    p = g.player
  const mark = mini ? Math.min(7, 6 / scale) : 3.1
  const box = ({ x, z, w, d }, color) => {
    ctx.fillStyle = color
    ctx.fillRect(x - w / 2, z - d / 2, w, d)
  }
  const dot = ({ x, z }, r, color) => {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, z, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const label = (txt, x, z, color, height = 3.15) => {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold ' + height + 'px "Barlow Condensed",sans-serif'
    ctx.fillStyle = color
    ctx.fillText(txt, x, z + 0.2)
  }
  ctx.save()
  ctx.translate(size * 0.5, size * 0.5)
  ctx.scale(scale, scale)
  const bg = '#101a21'
  ctx.fillStyle = bg
  ctx.fillRect(-64, -64, 128, 128)
  ctx.fillStyle = '#455a61'
  ctx.fillRect(-57, -50, 114, 100)
  for (const s of walls) box(s, bg)
  if (!mini) for (const s of furniture) box(s, '#293b43')
  for (const s of g.slabs) {
    box(s, s.fallen ? '#11151a' : s.start != null ? c.danger : '#ffae554d')
    for (const f of s.support) if (f.hp) dot(f, 0.83, c.orange)
    if (s.fallen) label('×', s.x, s.z, c.danger, mini ? 8 : 5)
  }
  if (!v.power)
    for (const gate of gates) box({ ...gate, w: Math.max(gate.w, 1.3), d: Math.max(gate.d, 1.3) }, c.danger)
  if (!mini) {
    label('DOUANES    /    NIVEAU  – 3', 0, -57, '#cae2ee', 3.8)
    label('■   Travée fragile        ×   Éboulis        ◆   Réserves', 0, 58, '#ffcb94', 3.2)
    for (const item of g.crates) label('◆', item.x, item.z, '#ffcb94', 2)
  }
  for (const room of rooms) {
    const { x, z, code } = room
    const station = [generator, dossier, archive, freight, drain].find((o) => o.code === code)
    if (!mini)
      label(
        room === rooms[8] && v.closed ? 'Condamné' : room.name,
        x,
        z === 42 ? z + 10.9 : z - 10.9,
        '#d5e0e5',
      )
    if (!station) continue
    const done =
      station === generator ? v.power : station === archive ? v.optional : station === dossier && v.dossier
    const color = done
      ? '#a1aeb3'
      : station === freight && v.closed
        ? c.danger
        : station.kind
          ? v.dossier
            ? c.mint
            : '#a1aeb3'
          : station === dossier && !v.power
            ? '#a1aeb3'
            : station === archive
              ? c.ally
              : '#ffcb7e'
    dot(station, mark, color)
    label(done ? '✓' : code, station.x, station.z, bg, mark * 1.65)
  }
  for (const a of g.actors) if (a.hp && !a.sleep && distance(a, p) < 23) dot(a, mini ? 1.6 : 0.8, c.danger)
  for (const m of g.mates ?? []) {
    dot(m, mini ? 2.45 : 1.75, m.down ? c.danger : m.disconnected ? '#839495' : c.ally)
    if (!mini) label(m.down ? '+' : String(1 + m.slot), m.x, m.z, bg, 2.7)
  }
  const r = mini ? 4.65 : 2
  ctx.translate(p.x, p.z)
  ctx.rotate(-p.yaw)
  ctx.beginPath()
  ctx.moveTo(0, -r * 1.55)
  ctx.lineTo(-r * 0.85, r)
  ctx.lineTo(0, r * 0.56)
  ctx.lineTo(r * 0.85, r)
  ctx.closePath()
  ctx.lineWidth = 0.85
  ctx.strokeStyle = bg
  ctx.stroke()
  ctx.fillStyle = 'white'
  ctx.fill()
  ctx.restore()
}
