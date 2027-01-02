import { activeCases } from './aster-record.mjs'
import { patrolTarget } from './relay-aftermath.mjs'
import { localTasks } from './work-orders.mjs'
import { stations, connected, switchable, circuit, circuits, infirmary, treatedAt } from './outer-port.mjs'
import { canSail } from './crossing.mjs'
import { crossingMarkers } from './crossing-hud.mjs'
import { drawManhattan } from './manhattan-map.mjs'
import { drawTokyo } from './tokyo-map.mjs'
import { drawEarth } from './earth-map.mjs'
import { active13, battery, cabinet, callBox, finish13, site13, pump, blocked13 } from './dispatch-layout.mjs'
import { routes, tools, service, stranded } from './evac-routes.mjs'
import { rescuePoint } from './channels.mjs'
import { drawParis } from './paris-map.mjs'
import { drawAlps } from './alps-map.mjs'
import { drawHeights, showGates } from './heights-map.mjs'
import { tactical } from './tactical.mjs'
import { drawFlight } from './flight-map.mjs'
import { radio } from './outpost.mjs'
import { tracker } from './identity.mjs'
import { drawBunker } from './bunker-map.mjs'
import { drawMetro } from './metro-map.mjs'
import { metroStops } from './metro-layout.mjs'
import { basins } from './hazards.mjs'
import { bunker, canExtract, objective } from './mission.mjs'
import { portLanding, terraces } from './terraces.mjs'
import { bounds, districts, obstacles, exits, wreck } from './world-layout.mjs'
import { distance } from './sim-space.mjs'
import { trails } from './port-routes.mjs'

export function drawMap(ctx, game, mode, size = ctx.canvas.width, mini = false, palette = 'default', sector) {
  const colors = tactical(palette)
  if (game?.operation === 'bunker' || game?.alps) mode = game.alps ? 'alps' : 'bunker'
  if (game?.flight) return drawFlight(ctx, game, size, colors)
  if (game?.manhattan) return drawManhattan(ctx, game, size, mini, colors)
  if (game?.tokyo || mode === 'tokyo') return drawTokyo(ctx, game, size, mini, colors)
  if (mode === 'earth') return drawEarth(ctx, game, size, mini, colors, sector)
  if (game?.paris || mode === 'paris') return drawParis(ctx, game, size, mini, colors)
  if (mode === 'alps') return drawAlps(ctx, game, size, mini, colors)
  if (game?.phase === 'heights') return drawHeights(ctx, game, size, mini, palette)
  if (game?.vault) return drawBunker(ctx, game, size, mini, colors)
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
  if (game && mode !== 'hardcore' && ((game.phase === 'drop' && portLanding(game)) || p?.parkour?.terrace)) {
    ctx.save()
    ctx.lineWidth = mini ? 1.65 : 0.79
    for (const { id, box, lines } of terraces) {
      const active = id === (p.parkour?.terrace ?? p.descent?.terrace)
      ctx.strokeStyle = ctx.fillStyle = active ? colors.mint : colors.orange
      ctx.strokeRect(box.x - box.w / 2, box.z - box.d / 2, box.w, box.d)
      if (!mini) {
        ctx.font = 'bold 5px "Barlow Condensed"'
        ctx.fillText('T' + id, box.x, box.z + 1.5)
      }
      if (!mini || active) for (const l of lines) ctx.fillRect(l.x - 1.6, l.z - 1.6, 3.2, 3.2)
    }
    ctx.restore()
  }
  if (game?.phase === 'ground' && game.front && mode !== 'hardcore') {
    for (const b of game.front.groups) {
      if (!b.count || (mini && (b.count < 3 || distance(p, b) > 61))) continue
      ctx.save()
      ctx.translate(b.x, b.z)
      ctx.fillStyle = '#db523743'
      ctx.strokeStyle = colors.danger
      ctx.lineWidth = 0.68
      ctx.beginPath()
      ctx.arc(0, 0, Math.min(7.5, 2.6 + Math.sqrt(b.count) * 0.6), 0, 2 * Math.PI)
      ctx.fill()
      ctx.stroke()
      if (!mini) {
        ctx.fillStyle = '#ffdcba'
        ctx.font = 'bold 5px "Barlow Condensed"'
        ctx.fillText(String(b.count), 0, 1.8)
      }
      if (b.dx || b.dz) {
        ctx.rotate(Math.atan2(b.dz, b.dx))
        ctx.fillStyle = colors.danger
        ctx.beginPath()
        ctx.moveTo(11, 0)
        ctx.lineTo(7.6, -2.35)
        ctx.lineTo(7.6, 2.35)
        ctx.fill()
      }
      ctx.restore()
    }
  }
  ctx.font = 'bold 6px "Barlow Condensed"'
  if (!mini)
    for (const d of districts) {
      ctx.font = '600 4.8px "Barlow Condensed"'
      ctx.lineWidth = 1.6
      ctx.strokeStyle = '#10181d'
      ctx.fillStyle = game?.visited?.includes(d.id) ? '#85ffbd' : '#ffffff'
      const label = d.name + (game?.depots?.includes(d.id) ? ' +' : '')
      ctx.strokeText(label, d.x, d.z + 1, 31)
      ctx.fillText(label, d.x, d.z + 1, 31)
    }
  ctx.font = 'bold 6px "Barlow Condensed"'
  if (game?.phase === 'ground')
    for (const v of game.vehicles || []) {
      if (mini && (mode === 'hardcore' || distance(v, p) > 36)) continue
      ctx.fillStyle = v.clinic ? '#83ffe3' : '#ffae52'
      ctx.fillRect(v.x - 3.1, v.z - 3.1, 6.2, 6.2)
      if (!mini) {
        ctx.fillStyle = '#10181d'
        ctx.fillText(v.clinic ? '+' : 'V', v.x, v.z + 2)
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
  const portOnly = game?.duel || mode === 'infected' || mode === 'factions'
  if (!mini && !portOnly)
    for (const e of metroStops) {
      ctx.fillStyle = '#8de2ef'
      ctx.beginPath()
      ctx.arc(e.x, e.z, 4.2, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#12191d'
      ctx.fillText('M', e.x, e.z + 2)
    }
  if (!portOnly) showGates(ctx, mini, palette)
  if (!game?.duel && game?.post) {
    ctx.fillStyle = game.post.status === 'lost' ? colors.danger : colors.ally
    ctx.fillRect(radio.x - 3.5, radio.z - 3.5, 7, 7)
    if (!mini) {
      ctx.fillStyle = '#10181d'
      ctx.fillText('R', radio.x, radio.z + 2)
    }
  }
  for (const s of activeCases(game)) {
    const distress = rescuePoint(game,s)
    if (!distress) continue
    const label = game.sos.second && distress === s.ally ? 'SOS ' + s.transfer.litter : 'SOS'
    ctx.fillStyle = '#fff3c0'
    ctx.strokeStyle = '#201e1b'
    ctx.lineWidth = 1.8
    ctx.strokeText(label, distress.x, distress.z + 2)
    ctx.fillText(label, distress.x, distress.z + 2)
    if (s.phase === 'escort') {
      const a = s.ally
      ctx.fillRect(a.x - 1.7, a.z - 1.7, 3.4, 3.4)
    }
  }
  if (game?.war) {
    const w = game.war
    ctx.beginPath()
    ctx.arc(w.position.x, w.position.z, 6, 0, 2 * Math.PI)
    ctx.fillStyle = '#ffd38770'
    ctx.fill()
    ctx.fillStyle = '#ffdf7d'
    ctx.fillText(w.ferry ? 'VEDETTE' : 'POSTE', w.position.x, w.position.z - 7)
  }
  // Lettre et numéro portent l'information, la couleur ne fait que l'appuyer.
  if (game?.trails && game.phase === 'ground')
    for (const c of game.crates) {
      if (!c.trail || game.trails[c.trail.id].includes(c.trail.stage)) continue
      const t = trails.find((t) => t.id === c.trail.id)
      ctx.save()
      ctx.fillStyle = t.color
      ctx.strokeStyle = '#10181d'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(c.x, c.z - 5)
      ctx.lineTo(c.x + 5, c.z + 4)
      ctx.lineTo(c.x - 5, c.z + 4)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      if (!mini) {
        ctx.lineWidth = 1.6
        ctx.strokeText(t.mark + (c.trail.stage + 1), c.x, c.z + 10)
        ctx.fillText(t.mark + (c.trail.stage + 1), c.x, c.z + 10)
      }
      ctx.restore()
    }
  const post = patrolTarget(game)
  if (post) {
    ctx.save()
    ctx.strokeStyle = '#7becbb'
    ctx.lineWidth = 1.1
    ctx.strokeRect(post.x - 4, post.z - 4, 8, 8)
    ctx.fillStyle = '#9ff8ca'
    if (!mini) ctx.fillText('R7', post.x, post.z - 6)
    ctx.restore()
  }
  const ping = tracker(game)
  if (ping && !mini && game.memory?.route?.length) {
    ctx.save()
    ctx.fillStyle = '#ffcb74'
    for (const [x, z] of game.memory.route) {
      ctx.beginPath()
      ctx.arc(x, z, 0.82, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
  if (ping && (!mini || distance(ping, p) < 25)) {
    ctx.beginPath()
    ctx.arc(ping.x, ping.z, 4.2, 0, Math.PI * 2)
    ctx.fillStyle = '#ffcb74'
    ctx.fill()
    ctx.fillStyle = '#171715'
    if (!mini) ctx.fillText('D', ping.x, ping.z + 2)
  }
  const target = portOnly ? null : game?.mission ? objective(game) : wreck.radio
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
  if (game?.slabs)
    for (const s of game.slabs) {
      ctx.fillStyle = s.fallen ? '#030608' : s.start != null ? colors.danger : '#ffb95d66'
      ctx.fillRect(s.x - s.w / 2, s.z - s.d / 2, s.w, s.d)
    }
  if (!portOnly && (!game || switchable(game))) {
    if (canSail(game) || game?.crossing) crossingMarkers(ctx, game, colors, mini)
    ctx.save()
    ctx.font = 'bold 6px "Barlow Condensed"'
    ctx.lineWidth = 2
    ctx.strokeStyle = '#10181d'
    for (const c of game?.destructibles ?? [])
      if (c.kind === 'garage' && c.hp && !c.open) {
        ctx.fillStyle = colors.danger
        ctx.fillRect(c.x - c.w * 0.5, c.z - 0.62, c.w, 1.24)
      }
    for (const point of stations) {
      const line = circuit(game, point.mark)
      const label = line
        ? point.mark +
          ' · ' +
          circuits[line] +
          (game?.mission?.jobs?.[point.mark]?.stage === 'panel' ? ' + Dépôt' : '')
        : point.name
      if (line === 'clinic' && !treatedAt(game, point)) {
        const med = infirmary(point)
        ctx.fillStyle = colors.mint
        ctx.fillRect(med.x - 1, med.z - 3.5, 2, 7)
        ctx.fillRect(med.x - 3.5, med.z - 1, 7, 2)
      }
      if (line === 'lights') {
        ctx.fillStyle = '#ffcb634a'
        ctx.fillRect(point.x - 27, point.z + 15, 54, 10)
        ctx.fillRect(point.x - 4.35, point.z - 18, 8.7, 36)
      }
      ctx.fillStyle = line === 'depot' ? colors.ally : line === 'clinic' ? colors.mint : '#f8bc74'
      ctx.fillRect(point.x - 4, point.z - 4, 8, 8)
      if (!mini) {
        ctx.strokeText(label, point.x, point.z - 7)
        ctx.fillText(label, point.x, point.z - 7)
      }
      ctx.fillStyle = '#10181d'
      ctx.fillText(point.mark, point.x, point.z + 2)
    }
    if (game && !mini)
      for (const { point, stage, mark } of localTasks(game)) {
        const code = stage === 'ready' ? mark + '+' : point.code
        ctx.fillStyle = stage === 'ready' ? colors.mint : '#f8bc74'
        ctx.strokeText(code, point.x, point.z + 2)
        ctx.fillText(code, point.x, point.z + 2)
      }
    ctx.restore()
  }
  if (!portOnly && mode !== 'royale' && (!['signal', 'bunker'].includes(mode) || game?.mission?.transmitted))
    for (const e of mode === 'bunker'
      ? [bunker]
      : game?.mission?.transmitted && canExtract(game, bunker)
        ? [...exits, bunker]
        : exits) {
      ctx.beginPath()
      if (e.kind === 'yard' && !connected(game)) continue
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
  if (!portOnly && mode !== 'royale' && mode !== 'bunker') {
    const trip = game?.transport
    const clock = service(game?.phaseTime ?? 0)
    const stops = [...routes, ...(trip?.kit ? [] : [tools]), ...(trip?.salvaged ? [] : [stranded])]
    const help = site13(game)
    if (active13(game)) {
      if (!help) stops.push(callBox)
      if (blocked13(help)) {
        if (help.route) stops.push(finish13(help))
        else stops.push(battery, cabinet)
        if (help.powered) stops.push(pump)
        for (const p of help.people)
          if (!p.lost && !p.boarded) {
            ctx.fillStyle = colors.ally
            ctx.beginPath()
            ctx.arc(p.x, p.z, 2.2, 0, Math.PI * 2)
            ctx.fill()
          }
        ctx.fillStyle = colors.orange
        ctx.fillRect(112.6, help.truck - 4, 2.5, 8)
      }
    }
    for (const stop of stops) {
      if (stop.kind === 'convoy' && blocked13(help)) continue
      const car = stop.kind === 'convoy',
        tool = stop === tools,
        van = stop === stranded
      const ready = game?.mission && canExtract(game) && (car ? clock.canBoard : !tool && trip?.repaired)
      const tone = tool || van ? colors.ally : ready ? colors.mint : '#f8bc6b'
      const x = car ? 102 : van ? -103 : stop.x
      ctx.fillStyle = tone
      ctx.beginPath()
      ctx.arc(x, stop.z, mini ? 5.8 : 4.85, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#12201f'
      ctx.font = 'bold ' + (mini ? 8 : 6) + 'px "Barlow Condensed"'
      ctx.fillText(
        stop.code ??
          (stop === battery
            ? 'D'
            : stop === cabinet
              ? 'B'
              : stop === pump
                ? 'P'
                : stop === callBox
                  ? '13'
                  : car
                    ? 'C'
                    : tool
                      ? 'K'
                      : van
                        ? 'F'
                        : 'A'),
        x,
        stop.z + (mini ? 2.8 : 2),
      )
      if (!mini) {
        const label = car
          ? clock.open
            ? 'Convoi · ' + Math.ceil(clock.left) + ' s'
            : 'Convoi dans ' + Math.ceil(clock.wait) + ' s'
          : stop.name
        ctx.font = 'bold 4.93px "Barlow Condensed"'
        ctx.strokeStyle = '#10181d'
        ctx.lineWidth = 1.28
        const titleX = car ? 83 : van ? -85 : stop.x,
          titleZ = car ? stop.z - 6 : stop.z - 6.5
        ctx.strokeText(label, titleX, titleZ, 43)
        ctx.fillStyle = '#fff7e2'
        ctx.fillText(label, titleX, titleZ, 43)
      }
    }
  }
  if (p) {
    ctx.fillStyle = '#ffc370'
    if (mode !== 'hardcore')
      for (const c of game.crates) if (distance(p, c) < 25) ctx.fillRect(c.x - 1, c.z - 1, 2, 2)
    for (const a of game.actors)
      if (mode !== 'hardcore' && a.hp && !a.sleep && distance(a, p) < 23) {
        ctx.fillStyle = a.side === 1 ? colors.ally : a.kind === 'rival' ? colors.orange : colors.danger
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
