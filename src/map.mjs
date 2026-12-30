import { drawHeights, showGates } from './heights-map.mjs'
import { tactical } from './tactical.mjs'
import { radio } from './outpost.mjs'
import { tracker } from './identity.mjs'
import { drawMetro } from './metro-map.mjs'
import { metroStops } from './metro-layout.mjs'
import { basins } from './hazards.mjs'
import { bunker, canExtract, objective } from './mission.mjs'
import { bounds, districts, obstacles, exits, wreck } from './world-layout.mjs'
import { distance } from './sim-space.mjs'

export function drawMap(ctx, game, mode, size = ctx.canvas.width, mini = false, palette = 'default') {
  const colors = tactical(palette)
  if (game?.phase === 'heights') return drawHeights(ctx, game, size, mini, palette)
  if (game?.phase === 'metro') return drawMetro(ctx, game, size, mini, palette)
  const scale = size / (2 * bounds)
  const p = game && game.phase !== 'plane' && game.player
  ctx.save()
  ctx.translate(size / 2, size / 2)
  ctx.scale(scale, scale)
  ctx.fillStyle = '#10181def'
  ctx.fillRect(-bounds, -bounds, 2 * bounds, 2 * bounds)
  ctx.fillStyle = '#ffffff22'
  for (let i = -bounds; i <= bounds; i += 20) {
    ctx.fillRect(-bounds, i, 2 * bounds, 0.27)
    ctx.fillRect(i, -bounds, 0.27, 2 * bounds)
  }
  for (const o of obstacles) {
    ctx.fillStyle = o.kind === 'sea' ? '#153b50' : o.h > 4 ? '#727b79' : '#465151'
    ctx.fillRect(o.x - o.w / 2, o.z - o.d / 2, o.w, o.d)
  }
  ctx.textAlign = 'center'
  ctx.font = 'bold 6px "Barlow Condensed"'
  if (!mini)
    for (const d of districts) {
      ctx.font = '600 4.8px "Barlow Condensed"'
      ctx.lineWidth = 1.6
      ctx.strokeStyle = '#10181d'
      ctx.fillStyle = game?.visited?.includes(d.id) ? '#85ffbd' : '#ffffff'
      ctx.strokeText(d.name, d.x, d.z + 1, 31)
      ctx.fillText(d.name, d.x, d.z + 1, 31)
    }
  ctx.font = 'bold 6px "Barlow Condensed"'
  if (game?.phase === 'ground')
    for (const v of game.vehicles || []) {
      if (mini && (mode === 'hardcore' || distance(v, p) > 36)) continue
      ctx.fillStyle = '#ffae52'
      ctx.fillRect(v.x - 3.1, v.z - 3.1, 6.2, 6.2)
      if (!mini) {
        ctx.fillStyle = '#10181d'
        ctx.fillText('V', v.x, v.z + 2)
      }
    }
  if (!mini && game?.flood > 0.1) {
    ctx.fillStyle = 'rgba(55,169,216,.48)'
    for (const b of basins) ctx.fillRect(b.x - b.w / 2, b.z - b.d / 2, b.w, b.d)
  }
  if (game?.phase === 'ground')
    for (const f of game.fires || []) {
      ctx.fillStyle = '#ff6439'
      ctx.beginPath()
      ctx.arc(f.x, f.z, f.radius + 0.6, 0, Math.PI * 2)
      ctx.fill()
    }
  if (!mini)
    for (const e of metroStops) {
      ctx.fillStyle = '#8de2ef'
      ctx.beginPath()
      ctx.arc(e.x, e.z, 4.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#12191d'
      ctx.fillText('M', e.x, e.z + 2)
    }
  if (mode !== 'coop') showGates(ctx, mini, palette)
  if (game?.post) {
    ctx.fillStyle = game.post.status === 'lost' ? colors.danger : colors.ally
    ctx.fillRect(radio.x - 3.5, radio.z - 3.5, 7, 7)
    if (!mini) {
      ctx.fillStyle = '#10181d'
      ctx.fillText('R', radio.x, radio.z + 2)
    }
  }
  const ping = tracker(game)
  if (ping && (!mini || distance(ping, p) < 25)) {
    ctx.beginPath()
    ctx.arc(ping.x, ping.z, 4.2, 0, Math.PI * 2)
    ctx.fillStyle = '#ffcb74'
    ctx.fill()
    ctx.fillStyle = '#171715'
    if (!mini) ctx.fillText('D', ping.x, ping.z + 2)
  }
  const target = game?.mission ? objective(game) : wreck.radio
  if (target) {
    ctx.save()
    ctx.translate(target.x, target.z)
    ctx.rotate(Math.PI / 4)
    ctx.fillStyle = '#ffbc63'
    ctx.strokeStyle = '#171715'
    ctx.lineWidth = 0.8
    ctx.fillRect(-3.7, -3.7, 7.4, 7.4)
    ctx.strokeRect(-3.7, -3.7, 7.4, 7.4)
    ctx.restore()
    if (!mini) {
      const label = target.site ? 'Relais' : 'Épave'
      ctx.strokeStyle = '#1f1810'
      ctx.lineWidth = 1.6
      ctx.strokeText(label, target.x, target.z + 11)
      ctx.fillStyle = '#ffe2ad'
      ctx.fillText(label, target.x, target.z + 11)
    }
  }
  if (mode !== 'royale' && (mode !== 'signal' || game?.mission?.transmitted))
    for (const e of game?.mission?.transmitted && canExtract(game, bunker) ? [...exits, bunker] : exits) {
      ctx.beginPath()
      ctx.arc(e.x, e.z, 5, 0, Math.PI * 2)
      const boat = e.kind === 'boat'
      ctx.fillStyle = boat ? colors.ally : colors.mint
      ctx.fill()
      ctx.fillStyle = '#10181d'
      ctx.fillText(boat ? 'B' : e.kind === 'bunker' ? 'S' : 'H', e.x, e.z + 2)
      if (!mini) {
        ctx.lineWidth = 1.5
        ctx.strokeStyle = '#10181d'
        ctx.strokeText(e.name, e.x, e.z + (boat ? 11 : -7))
        ctx.fillStyle = '#c2ffdd'
        ctx.fillText(e.name, e.x, e.z + (boat ? 11 : -7))
      }
    }
  if (p) {
    ctx.fillStyle = '#ffc370'
    if (mode !== 'hardcore')
      for (const c of game.crates) if (distance(p, c) < 25) ctx.fillRect(c.x - 1, c.z - 1, 2, 2)
    for (const a of game.actors)
      if (mode !== 'hardcore' && a.hp && !a.sleep && distance(a, p) < 23) {
        ctx.fillStyle = a.kind === 'rival' ? colors.orange : colors.danger
        ctx.beginPath()
        ctx.arc(a.x, a.z, mini ? 2.5 : 1.35, 0, Math.PI * 2)
        ctx.fill()
      }
    for (const mate of game.mates || []) {
      ctx.fillStyle = mate.down ? colors.orange : colors.ally
      ctx.beginPath()
      ctx.arc(mate.x, mate.z, 3.8, 0, Math.PI * 2)
      ctx.fill()
      if (!mini) {
        ctx.fillStyle = '#10181d'
        ctx.fillText((mate.slot + 1).toString(), mate.x, mate.z + 2)
      }
    }
    ctx.translate(p.x, p.z)
    ctx.rotate(-p.yaw)
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = '#1b1b1b'
    ctx.lineWidth = 0.9
    ctx.beginPath()
    ctx.moveTo(0, -6)
    ctx.lineTo(-4, 4)
    ctx.lineTo(0, 2.4)
    ctx.lineTo(4, 4)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()
}
