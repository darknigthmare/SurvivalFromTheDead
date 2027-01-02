import { grenades, readGrenade } from './throwable-catalog.mjs'
import { readWager } from './wager.mjs'
import {fatigueOverlay} from './operator.mjs'
import { previewCase, nameOf } from './salvage.mjs'
import { treatmentAction, treatmentLabel } from './treatment.mjs'
import { crossingHud } from './crossing-hud.mjs'
import { drillHud } from './dodge-ui.mjs'
import { orders, fieldDisplay, rampOrders } from './field-report.mjs'
import { bunkerTarget } from './bunker.mjs'
import { drawDeparture } from './ferry-departure.mjs'
import { cities as earthCities } from './earth-space.mjs'
import { drawGroup } from './range-hud.mjs'
import { flightHud } from './halo-hud.mjs'
import { scent } from './turn.mjs'
import { conditionText, concealment } from './survival.mjs'
import { parisHUD } from './paris-map.mjs'
import { altitudeHUD } from './alps-map.mjs'
import { hearingText } from './cabin-acoustics.mjs'
import { flightStatus } from './flight.mjs'
import { weight } from './scavenger-inventory.mjs'
import { Vector3 } from 'three'
import { atCustoms } from './operations.mjs'
import { warningText } from './bunker-structure.mjs'
import { floodAt } from './hazards.mjs'
import { bunker, canExtract, signalMode, objective } from './mission.mjs'
import { exits } from './world-layout.mjs'
import { PLANE_TIME, traceShot, weapons } from './simulation.mjs'
import { tuned, braced, shotCone } from './armory.mjs'
import { fireModes } from './weapon-catalog.mjs'
import { distance } from './sim-space.mjs'
import { bladeOf } from './blade-catalog.mjs'
import { drawMap } from './map.mjs'

import { tactical } from './tactical.mjs'
import { caption } from './acoustics.mjs'
import { Score, score } from './rhythm-score.mjs'
import { movement } from './tension.mjs'
import { duration, radio } from './outpost.mjs'
const white = '#fffcf4'
const keyLabel = (k) =>
  ({ Space: 'ESPACE', ShiftLeft: 'MAJ', ShiftRight: 'MAJ', KeyW: 'Z/W', KeyA: 'Q/A' })[k] ||
  k.replace('Key', '').replace('Digit', '')
export class HUD {
  constructor(canvas, settings, mobile) {
    this.ctx = canvas.getContext('2d')
    this.settings = settings
    this.mobile = mobile
    this.messages = []
    this.score = new Score()
  }
  event(e, t, g) {
    if (g && this.settings.captions) {
      const text = caption(g, e)
      if (text && !(e.type === 'steps' && this.subtitle?.until > t && this.subtitle.type !== 'steps'))
        this.subtitle = { text, type: e.type, until: t + 1.6 }
    }
    if (e.type === 'hit' || e.type === 'kill') {
      this.hit = t + 0.22
      this.killed = e.type === 'kill'
    }
    if (e.type === 'damage') {
      this.damage = t + 0.72
      this.direction = e.angle
    }
    const label =
      e.text ||
      {
        kill: (e.headshot ? 'Tête · ' : '') + (e.kind === 'rival' ? 'Rival abattu' : 'Infecté abattu'),
        heal: 'Soin appliqué',
        land: g?.tokyo
          ? 'Tokyo  //  Voie 3'
          : g?.earth
            ? 'Terre  //  ' + earthCities[g.earth.id].city
            : g?.paris
              ? 'Paris  //  Rive gauche'
              : g?.alps
                ? 'Alpes  //  Aiguille Blanche'
                : 'Massilia  //  Zone portuaire',
        call: 'Signal envoyé',
      }[e.type]
    if (label) {
      this.messages.unshift({ label, until: t + 2.25 })
      this.messages.length = Math.min(3, this.messages.length)
    }
  }
  // Fumée autour de l'œil et éblouissement, sous les informations vitales.
  haze(g, w, h) {
    const smoky = this.fogged || 0,
      dazzle = g.player.dazzle || 0
    this.hazeStyle = smoky > 0.02 || dazzle > 0 ? [smoky, dazzle, w, h] : null
  }
  paintHaze() {
    if (!this.hazeStyle) return
    const [smoky, dazzle, w, h] = this.hazeStyle,
      c = this.ctx
    if (smoky > 0.02) {
      c.fillStyle = 'rgba(126,131,130,' + Math.min(0.72, smoky * 0.72) + ')'
      c.fillRect(0, 0, w, h)
    }
    if (dazzle > 0) {
      // Sans éclairs, le voile reste gris et sourd : même gêne, sans choc.
      const k = Math.min(1, dazzle / 1.5)
      c.fillStyle = this.settings.flashes === false ? 'rgba(96,101,104,' + 0.86 * k + ')' : 'rgba(244,246,240,' + 0.95 * k + ')'
      c.fillRect(0, 0, w, h)
    }
  }
  draw(g, camera, third, laserPoint) {
    const { orange, mint, ally, danger } = tactical(this.settings.palette)
    const c = this.ctx,
      canvas = c.canvas,
      p = g.player,
      t = g.time
    const gun = tuned(g.weapon, g.phase === 'refuge' && !g.range ? undefined : p.mods)
    const ratio = Math.min(2, devicePixelRatio)
    const w = innerWidth,
      h = innerHeight,
      x = w / 2,
      y = h / 2
    this.haze(g, w, h)
    const moment = this.score.read(movement(g), g.phaseTime)
    if (moment && this.settings.captions)
      this.subtitle = { text: score[moment].caption, type: 'phase', until: t + 2.8 }
    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio)
      canvas.height = Math.round(h * ratio)
    }
    c.setTransform(ratio, 0, 0, ratio, 0, 0)
    c.clearRect(0, 0, w, h)
    if (g.railFilm) return
    this.paintHaze()
    if (g.ferryFilm) return drawDeparture(g, c, w, h)
    const small = w < 760 || h < 500,
      compact = w < 540,
      edge = small ? 12 : 26
    const flight = g.phase === 'plane',
      drop = g.phase === 'drop'
    const size = small ? 15 : 19
    const key = (k) => keyLabel(this.settings.keys[k])
    if (g.crossing) return crossingHud(g, { c, w, h, key, mobile: this.mobile, orange, mint, danger })
    if (g.drill) return drillHud(g, { c, w, h, key, mobile: this.mobile, orange, mint, danger })
    const rect = (a, b, width, height, color) => {
      c.fillStyle = color
      c.fillRect(a, b, width, height)
    }
    function label(str, a, b, fs = size, color = white, align = 'left', box = false) {
      c.font = `600 ${fs}px "Barlow Condensed",sans-serif`
      c.textBaseline = 'middle'
      c.textAlign = align
      if (box) {
        const width = c.measureText(str).width
        rect(
          a - (align === 'center' ? width / 2 : align === 'right' ? width : 0) - 10,
          b - fs * 0.86,
          width + 20,
          fs * 1.72,
          '#0b1014db',
        )
      }
      c.shadowColor = '#000d'
      c.shadowBlur = 4
      c.fillStyle = color
      c.fillText(str, a, b, w - 2 * edge)
      c.shadowBlur = 0
    }
    if (g.warming) {
      label(
        'Synchronisation de l’escouade  ·  ' + g.warming + ' en chargement',
        x,
        h * 0.72,
        small ? 16 : 21,
        white,
        'center',
        true,
      )
      return
    }
    const hurt = Math.max(0, (this.damage || 0) - t)
    const shade = c.createRadialGradient(x, y, Math.min(x, y) * 0.42, x, y, Math.hypot(x, y))
    shade.addColorStop(0, 'transparent')
    shade.addColorStop(1, hurt || p.hp < 25 ? `rgba(170,8,2,${0.35 + hurt * 0.8})` : '#000a')
    if (g.turned && this.settings.diegetic) {
      // A peripheral flush follows the scent. The skin pulses faster
      // when the prey is close. An infected host no longer has a radio.
      const prey = scent(g)
      rect(0, 0, w, h, shade)
      if (prey) {
        const dx = -Math.sin(prey.angle),
          dy = -Math.cos(prey.angle)
        const pulse = 1 + Math.sin(g.time * (5 + 14 / (1 + prey.meters / 8)))
        const strength = 0.12 + pulse * (0.07 + 0.15 / (1 + prey.meters / 16))
        const rim = c.createRadialGradient(
          x + dx * x,
          y + dy * y,
          0,
          x + dx * x,
          y + dy * y,
          Math.min(x, y) * 1.12,
        )
        rim.addColorStop(0, 'rgba(215,51,21,' + strength + ')')
        rim.addColorStop(1, 'rgba(118,11,5,0)')
        rect(0, 0, w, h, rim)
      }
      if (this.settings.captions && this.subtitle?.until > t)
        label(this.subtitle.text, x, h * 0.66, size - 2, white, 'center', true)
      return
    }
    if (fieldDisplay(g, this.settings)) {
      if (hurt || p.hp < 25) rect(0, 0, w, h, shade)
      if (this.settings.captions && this.subtitle?.until > t)
        label(this.subtitle.text, x, h * 0.66, size - 2, white, 'center', true)
      if (g.range && g.shots && !g.watch) drawGroup(c, g, gun, edge, edge + 10, size, w, h, orange, mint)
      return
    }
    rect(0, 0, w, h, shade)
    if (
      flightHud(g, {
        c,
        w,
        h,
        x,
        edge,
        small,
        label,
        rect,
        key,
        mobile: this.mobile,
        settings: this.settings,
      })
    )
      return
    if (hurt) {
      c.save()
      c.translate(x, y)
      c.rotate(p.yaw - this.direction)
      c.fillStyle = danger
      c.beginPath()
      c.moveTo(-14, -62)
      c.lineTo(0, -73)
      c.lineTo(14, -62)
      c.fill()
      c.restore()
    }
    if (!drop && (!g.vehicle || p.role === 'gunner') && !p.down && !p.carryPose && g.mode !== 'hardcore') {
      c.save()
      // In shoulder view the camera and barrel rays diverge at close range.
      const dx = p.survival?.yaw || 0,
        dy = p.survival?.pitch || 0
      const aim = laserPoint || (third && traceShot(g, p.yaw + dx, p.pitch + dy, weapons[g.weapon])?.impact)
      if (aim) {
        const point = new Vector3().copy(aim).project(camera)
        c.translate(x * (1 + point.x), y * (1 - point.y))
      } else {
        const focal = y / Math.tan((camera.fov * Math.PI) / 360)
        c.translate(x - dx * focal * Math.cos(p.pitch), y - dy * focal)
      }
      const gap = 5 + p.recoil * 8 * gun.kick + Math.min(18, shotCone(gun, p, p.aim > 0.6) * y)
      c.shadowColor = 'black'
      c.shadowBlur = 3
      const color = this.settings.contrast ? '#fff000' : white
      if (p.aim < 0.6 || this.settings.contrast) {
        if (!laserPoint || this.settings.contrast) rect(-1.5, -1.5, 3, 3, color)
        for (let i = 0; i < 4; i++) {
          rect(-1, gap, 2, 7, color)
          c.rotate(Math.PI / 2)
        }
      } else if (p.survival?.tremor > 0.1 && !this.settings.motion) {
        rect(-1.5, -1.5, 3, 3, color)
      }
      if (this.hit > t) {
        c.rotate(Math.PI / 4)
        for (let i = 0; i < 4; i++) {
          rect(-1.5, 6, 3, 9, this.killed ? '#ff5926' : white)
          c.rotate(Math.PI / 2)
        }
      }
      c.restore()
    }
    const top = edge + 10
    const right = w - 62
    if (g.turned) {
      const prey = scent(g)
      label('NEX-13   /   ' + g.rivals + ' SURVIVANTS', edge, top, size + 1, orange)
      label(Math.max(0, Math.ceil(150 - g.phaseTime)) + ' s', right, top, size + 3, white, 'right')
      label('+ ' + p.hp + ' PV  ·  ' + g.hunt + ' IMPACTS', edge, h - edge - 12, size + 3, white)
      const cooldown = Math.ceil(g.callAt - g.time)
      label(
        cooldown > 0 ? 'CRI · ' + cooldown + ' s' : 'CRI DISPONIBLE',
        right,
        h - edge - 12,
        size + 2,
        orange,
        'right',
      )
      if (prey)
        label(
          (Math.abs(prey.angle) < 0.25 ? '↑' : prey.angle > 0 ? '←' : '→') + '  ' + prey.meters + ' m',
          x,
          h * 0.2,
          size + 3,
          orange,
          'center',
          true,
        )
      label(
        this.mobile
          ? 'Tirer · Griffes    /    Viser · Cri'
          : 'Clic gauche · Griffes    /    Clic droit · Rallier la horde',
        x,
        h * 0.84,
        size,
        white,
        'center',
        true,
      )
      return
    }
    const speaker = g.tx || (g.rx?.until > performance.now() && g.rx.text)
    if (speaker) label(speaker, x, h * 0.33, size + 1, g.tx ? orange : white, 'center', true)
    if (g.phase === 'refuge') {
      const prep = g.gathering
      if (prep) {
        label('REFUGE  //  ' + prep.ready + ' / ' + prep.count + ' PRÊTS', edge, top, size + 2, orange)
        label(prep.weapon + '   ·   ' + prep.lot, edge, top + size + 7, size)
        label(
          prep.note || (p.ready ? 'En attente de l’équipe' : 'Hangar au fond · Départ à droite'),
          x,
          h * 0.22,
          size + 1,
          white,
          'center',
          true,
        )
        label('Stand · ' + g.score + ' / 15 pts', w - edge, top, size, white, 'right')
      } else {
        label(
          g.watch ? 'REFUGE  //  VEILLE DE NUIT' : 'REFUGE  //  STAND DE TIR',
          edge,
          top,
          size + 2,
          orange,
        )
        label(
          g.watch
            ? `${g.watch.kills} / 15  ·  GRILLE ${g.watch.life} %`
            : `${g.hits} / ${g.shots}  ·  ${g.score} PTS`,
          edge,
          top + size + 7,
          size,
        )
      }
      if (g.range && !g.watch) drawGroup(c, g, gun, edge, top, size, w, h, orange, mint)
      label(`${gun.name}    ${p.ammo} / ∞`, w - edge, h - edge - 10, size + 4, white, 'right')
      if (g.prompt)
        label(
          (this.mobile ? '' : '[' + key('use') + ']  ') + g.prompt.text,
          x,
          h * (compact ? 0.4 : 0.65),
          size + 3,
          orange,
          'center',
          true,
        )
      if (!small && !prep)
        label(
          g.watch
            ? 'Défendez la grille du stand de tir'
            : g.range && g.shots
              ? 'Écart des impacts au centre sur les 10 derniers tirs   /   Pause · Atelier'
              : 'À gauche · Armurerie et contrats    /    À droite · Équipement et départ',
          x,
          h - 32,
          17,
          white,
          'center',
          true,
        )
      if (p.reload) label('RECHARGEMENT', x, y + 49, 15, white, 'center')
      return
    }
    if (flight) {
      const sound = hearingText(g, key('crouch'))
      if (sound)
        label(
          sound,
          edge,
          top + (g.flight ? (small ? 5 : 6) : 2) * (size + 5),
          size - 2,
          g.hearing.quiet ? mint : orange,
        )
    }
    if (flight && g.flight) {
      const f = g.flight
      label((f.aid ? 'ASTER 07' : 'ML 218') + '   /   ' + f.altitude + ' m', edge, top, size + 2, orange)
      label('Secours dans ' + Math.ceil(f.duration - t) + ' s', edge, top + size + 5, size)
      label('Évacués   ' + f.saved + ' / 4', edge, top + 2 * size + 10, size - 1, mint)
      if (f.aid) label('Colis   ' + f.supplies.length + ' / 3', edge, top + 3 * size + 14, size - 1, mint)
      if (!compact && f.hole)
        label(
          'Pression   ' + Math.round(f.pressure * 100) + ' %',
          edge,
          top + (f.aid ? 4 : 3) * (size + 5),
          size - 2,
        )
      if (!small)
        label(
          (this.mobile ? '' : '[' + key('map') + ']   ') + 'PLAN DE CABINE',
          edge,
          top + 5 * (size + 5),
          size - 3,
        )
      if (!g.prompt) label(flightStatus(g), x, h * 0.21, size, mint, 'center', true)
    } else if (flight) {
      label(g.flightCode ? 'VOL  /  ' + g.flightCode : 'VOL CONTAMINÉ', edge, top, size + 3, orange)
      label(`Largage dans ${Math.ceil(PLANE_TIME - t)} s`, edge, top + size + 5, size)
      if (!g.prompt) label(rampOrders(g), x, h * 0.235, size + 2, white, 'center', true)
    } else {
      const m = g.mission,
        target =
          g.tokyo || g.earth || g.paris || g.alps || g.phase === 'metro' || g.phase === 'heights'
            ? null
            : atCustoms(g) && m.transmitted
              ? g.vault
                ? bunkerTarget(g)
                : bunker
              : objective(g)
      if (this.settings.radar && g.mode !== 'hardcore' && !(compact && signalMode(g))) {
        const dim = small ? 83 : 142
        c.save()
        c.translate(edge, edge)
        drawMap(c, g, g.mode, dim, true, this.settings.palette)
        c.strokeStyle = '#ffffff63'
        c.strokeRect(0, 0, dim, dim)
        c.restore()
        if (!this.mobile) label('[' + key('map') + ']  CARTE', edge, edge + dim + 13, size - 4)
      }
      const goal = orders(g, target)
      const warning = warningText(g)
      label(warning ?? goal, x, top + 4, size, warning ? '#ff996a' : white, 'center', true)
      if (g.phase === 'ground' && g.transport?.technician != null)
        rect(x - 90, top + 23, 180 * g.transport.repair, 4, mint)
      if (m.transmitting) rect(x - 90, top + 23, 180 * m.progress, 4, '#ffbb60')
      if (g.extraction) rect(x - 90, top + 23, 180 * g.extraction.progress, 4, mint)
      if (!compact) {
        const heading = Math.round((-p.yaw * 180) / Math.PI)
        const degree = ((heading % 360) + 360) % 360
        label(
          ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(degree / 45) % 8] + '  ' + degree + '°',
          x,
          top + size + 16,
          size - 2,
          white,
          'center',
        )
      }
      if (
        !g.extraction &&
        target &&
        !m.transmitting &&
        (signalMode(g) || m.recovered) &&
        distance(p, target) > 2.6
      ) {
        const angle = Math.atan2(p.x - target.x, p.z - target.z) - p.yaw
        const delta = Math.atan2(Math.sin(angle), Math.cos(angle))
        const px = x - Math.max(-1, Math.min(1, delta / 0.55)) * Math.min(x - 64, 250)
        const marker = Math.abs(delta) > 0.55 ? (delta > 0 ? '◀ ' : '▶ ') : '◆ '
        label(
          marker + (g.vault ? target.code : target === bunker ? 'Sas S' : m.recovered ? 'Relais' : 'Épave'),
          px,
          top + (compact ? 34 : 67),
          size - 2,
          '#ffbe64',
          'center',
          true,
        )
      }
      if (
        !g.tokyo &&
        !g.earth &&
        !g.paris &&
        !g.alps &&
        g.phase !== 'heights' &&
        g.phase !== 'metro' &&
        !g.extraction &&
        canExtract(g) &&
        !m.transmitting &&
        g.mode !== 'hardcore'
      ) {
        for (const e of m.transmitted ? [...exits, bunker] : exits) {
          const d = distance(p, e)
          const screen = new Vector3(e.x, 3, e.z).project(camera)
          if (d < 5 || screen.z > 1 || screen.z < 0 || Math.abs(screen.x) > 0.92 || Math.abs(screen.y) > 0.65)
            continue
          const a = x * (screen.x + 1),
            b = y * (1 - screen.y)
          const boat = e.kind === 'boat'
          if (boat && d > 50) continue
          label(
            (boat ? 'Bateau  ' : e.kind === 'bunker' ? 'Sas  ' : '◇  ') + Math.round(d) + ' m',
            a,
            b - 12,
            size - 3,
            boat ? '#76d6ff' : mint,
            'center',
            true,
          )
        }
      }
    }
    if (this.settings.captions && this.subtitle?.until > t)
      label(this.subtitle.text, x, h * (compact ? 0.585 : 0.56), size - 2, white, 'center', true)
    if (g.mates) {
      const close =
        g.mates.length <= 4
          ? g.mates
          : [...g.mates].sort((a, b) => distance(p, a) - distance(p, b)).slice(0, compact ? 2 : 4)
      const team =
        (g.leader === p.slot ? '★ J' : 'J') +
        (p.slot + 1) +
        '   /   ' +
        close
          .map(
            (a) =>
              (g.leader === a.slot ? '★ J' : 'J') +
              (a.slot + 1) +
              ' ' +
              (a.role === 'patient' ? '✚ Soins' : a.down ? '✚ ' + Math.ceil(a.down) + ' s' : a.hp + ' PV'),
          )
          .join('   ') +
        (g.mates.length > close.length ? '  +' + (g.mates.length - close.length) : '')
      label(team, x, h * (compact ? 0.21 : 0.178), size - 2, ally, 'center', true)
      for (const mate of close) {
        if (g.vehicle && mate.vehicleId === g.vehicle.id) continue
        const marker = new Vector3(mate.x, (mate.y || 0) + (mate.down ? 1.1 : 2.12), mate.z).project(camera)
        if (marker.z >= -1 && marker.z <= 1 && Math.abs(marker.x) < 0.91 && Math.abs(marker.y) < 0.69)
          label(
            (mate.down ? '✚ ' : '') +
              'J' +
              (mate.slot + 1) +
              (g.phase === 'heights' && mate.floor !== p.floor
                ? (mate.floor > p.floor ? ' ▲' : ' ▼') + Math.abs(mate.floor - p.floor)
                : ''),
            x * (1 + marker.x),
            y * (1 - marker.y),
            size - 3,
            mate.down ? orange : ally,
            'center',
            true,
          )
      }
    }
    if (!g.duel && g.phase === 'ground' && g.post && (g.post.status === 'alarm' || distance(p, radio) < 20)) {
      const post = g.post,
        left = Math.max(0, Math.ceil(duration - post.timer))
      const info = {
        alarm: left ? 'Tenir ' + left + ' s · ' + post.life + ' PV' : 'Revenir à la radio',
        safe: 'Radio sécurisée',
        lost: 'Radio détruite',
        idle: 'Radio à ' + Math.ceil(distance(p, radio)) + ' m',
      }
      label(
        'POSTE NORD   /   ' + info[post.status],
        x,
        h * (compact ? 0.26 : 0.22),
        size - 2,
        post.status === 'safe' ? mint : orange,
        'center',
        true,
      )
    }
    if (g.pursuit && ['heights', 'ground'].includes(g.phase)) {
      const q = g.pursuit.queue?.filter((a) => a.zone === g.phase)
      const n = q?.length ?? g.pursuit.count
      if (n) {
        const eta = Math.max(0, Math.ceil((q?.[0]?.eta ?? g.pursuit.eta) - g.time))
        label('A7  /  ' + n + ' EN APPROCHE  ·  ' + eta + ' s', edge, h * 0.65, size - 1, orange)
      }
    }
    if (g.war) {
      for (const a of [...g.actors, g.war.position]) {
        if (a !== g.war.position && (a.side !== 1 || !a.hp)) continue
        const point = new Vector3(a.x, 2.45, a.z).project(camera)
        if (point.z > 0 && point.z < 1 && Math.abs(point.x) < 0.9 && Math.abs(point.y) < 0.74)
          label(
            a.side ? 'R' + a.id : g.duel?.ferry ? 'VEDETTE' : 'POSTE',
            x * (1 + point.x),
            y * (1 - point.y),
            size - 1,
            a.side ? ally : orange,
            'center',
            true,
          )
      }
    }
    if (g.paris) parisHUD(g, label, rect, { x, right, top, size, compact, white, orange, mint, ally })
    if (g.alps) altitudeHUD(g, label, rect, { x, right, top, size, compact, white, orange, mint, ally })
    const counters = g.war
      ? g.war.blueCount + ' vs ' + g.war.redCount
      : ['tokyo', 'earth', 'paris', 'alps', 'rescue', 'endless', 'horde'].includes(g.mode) ||
          g.mates ||
          g.siege ||
          signalMode(g)
        ? 'VAGUE ' + g.wave
        : `${g.rivals + 1} EN VIE`
    label(counters, right, compact ? top + 39 : top, size, white, 'right')
    label(
      readWager(g)?.text ?? `${p.kills} ÉLIM.  /  ${p.loot} CR`,
      right,
      compact ? top + 58 : top + size + 5,
      size - 2,
      white,
      'right',
    )
    const bar = compact ? 113 : small ? 150 : 208
    label(`+ ${p.hp}   /   ${p.armor} ARM.`, edge, h - edge - 38, size + 2, p.hp < 30 ? '#ff7755' : white)
    for (const [i, [value, tint]] of [
      [p.hp, white],
      [p.armor, '#7ecbff'],
      [p.stamina, orange],
    ].entries()) {
      const oy = h - edge - 20 + 9 * i
      rect(edge, oy, bar, 6, '#0009')
      rect(edge, oy, (bar * value) / 100, 6, tint)
    }
    const heal = this.mobile ? 'SOINS' : '[' + key('heal') + '] SOINS'
    const meds = p.medkits + (g.raid.bag.items.medkit || 0)
    const capacity = weight(g.raid.bag).toFixed(1) + ' kg'
    if (!this.mobile)
      label(heal + ' × ' + meds + '     [' + key('bag') + '] ' + capacity, edge, h - edge - 64, size - 3)
    else label('+ ' + meds + '  ·  ' + capacity, edge, h - edge - 58, size - 2, mint)
    const tmt = p.trauma
    fatigueOverlay(p,c,w,h,t,this.settings.motion)
    if(p.stoppage)label(p.clearing?'DÉBLOCAGE':'INCIDENT  ·  '+(this.mobile?'RECHARGER':'['+key('reload')+']'),x,h*.59,size,danger,'center',true)
    else if(p.inspection&&g.time-p.inspection.at<1.66)label(p.ammo+' / '+gun.mag+'   ·   ÉTAT  '+Math.ceil(100-(p.fouling||0))+' %',x,h*.31,size,mint,'center',true)
    const wounds = [
      tmt?.bleed ? 'Hémorragie' : null,
      tmt?.fracture ? 'Fracture' : null,
      tmt?.arm ? 'Bras touché' : null,
      tmt?.digit ? 'Index ' + (tmt.digit < 0 ? 'gauche' : 'droit') + ' luxé' : null,
    ]
      .filter(Boolean)
      .join(' · ')
    const condition = conditionText(p, g)
    if (condition && !flight && !drop) {
      const level = wounds ? 128 : p.infection || tmt?.immune ? 107 : 84
      label(condition, edge, h - edge - level, size - 4, concealment(g, p) > 0.13 ? mint : orange)
    }
    if (wounds) label(wounds, edge, h - edge - 107, size - 3, '#ff896c')
    if (g.phase === 'ground' && floodAt(g, p.x, p.z) > 0.1)
      label('ZONE INONDÉE', x, h * 0.76, size - 2, '#90ddf0', 'center', true)
    if (tmt?.immune) label('IMMUNITÉ  ' + Math.ceil(tmt.immune) + ' s', edge, h - edge - 84, size - 2, mint)
    else if (p.infection)
      label('NEX-13   ' + Math.ceil(p.infection) + ' %', edge, h - edge - 84, size - 2, orange)
    const ax = w - edge,
      align = 'right'
    if (g.vehicle) {
      const v = g.vehicle
      const role =
        { gunner: 'TIREUR', passenger: 'PASSAGER', driver: 'PILOTE', patient: 'PATIENT' }[p.role] || 'PILOTE'
      const parts = [
        ['MOT.', v.engine],
        ['PNEUS', v.tires],
        ['RÉS.', v.tank],
      ]
        .filter(([, n]) => n < 99)
        .map(([k, n]) => k + ' ' + Math.round(n) + ' %')
      label(
        role +
          (v.clinic ? ' · ' + v.clinic.kits + ' SOINS' : '') +
          (parts.length ? ' · ' + parts.join('  ') : ''),
        ax,
        h - edge - 84,
        size - 3,
        parts.length ? orange : mint,
        align,
        true,
      )
    }
    if (g.vehicle && p.role !== 'gunner') {
      const v = g.vehicle
      label(Math.round(Math.abs(v.v) * 3.6) + ' KM/H', ax, h - edge - 17, small ? 22 : 34, white, align)
      label(
        'ESS. ' + Math.ceil(v.fuel) + '%  /  COQUE ' + v.hp + '%',
        ax,
        h - edge - 56,
        size - 1,
        v.fuel < 15 || v.hp < 30 ? orange : mint,
        align,
        true,
      )
    } else if (!drop) {
      label(
        `${p.ammo} / ${p.reserve}`,
        ax,
        h - edge - (this.mobile ? 3 : 18),
        this.mobile ? 22 : small ? 30 : 42,
        p.ammo < 6 ? orange : white,
        align,
      )
      if (!this.mobile)
        label(
          gun.name.toUpperCase() +
            (small ? '' : '   ·   ' + (braced(gun, p) ? 'APPUI' : fireModes[gun.mode].toUpperCase())),
          ax,
          h - edge - (small ? 44 : 55),
          size,
          white,
          align,
        )
      if (p.grenade && g.phase !== 'refuge' && (p.grenades > 0 || p.toss)) {
        const text = grenades[readGrenade(p.grenade)].short + '  × ' + p.grenades
        label(
          this.mobile ? text : text + '   [' + key('grenade') + ']',
          ax,
          h - edge - (this.mobile ? 27 : small ? 66 : 82),
          size - 4,
          mint,
          align,
        )
      }
      // Bretelle, lame usée et fusées : une ligne chacune, seulement si portées.
      if (g.phase !== 'refuge') {
        const b = bladeOf(p),
          flares = g.raid?.bag?.items.flare ?? 0
        const lines = [
          p.spare && weapons[p.spare.id].name + (this.mobile ? '' : '   [' + key('swap') + ']'),
          b.wear && b.name + '  ' + Math.max(1, Math.round(((p.edge ?? b.wear) / b.wear) * 100)) + ' %',
          flares && 'FUSÉE  × ' + flares + (this.mobile ? '' : '   [' + key('flare') + ']'),
        ].filter(Boolean)
        const first = (this.mobile ? 27 : small ? 66 : 82) + (p.grenade && (p.grenades > 0 || p.toss) ? size + 4 : 0)
        lines.forEach((text, i) => label(text, ax, h - edge - first - i * (size + 2), size - 4, mint, align))
      }
      if (p.reload) {
        label('RECHARGEMENT', x, y + 49, 15, white, 'center')
        rect(x - 50, y + 61, p.reload * 100, 3, orange)
      } else if (!p.ammo && !p.reserve)
        label('Arme vide  ·  Corps à corps', x, y + 53, 15, orange, 'center', true)
    }
    this.messages
      .filter((m) => m.until > t)
      .forEach(({ label: text }, i) => {
        label(text, x, h * 0.32 - i * (size + 2), size - 1, white, 'center')
      })
    const nurse = p.assist || p.treatment
    const action = treatmentAction(p, (k) =>
      this.mobile
        ? { aid: 'Aide · ', reload: 'Recharger · ', heal: 'Soin · ' }[k] || ''
        : '[' + key(k) + '] ',
    )
    const box = !nurse && g.phase!=='refuge' ? previewCase(g) : null
    if(box) {
      const desc = (this.mobile?'Sac':'['+key('bag')+']')+'   Trier · '+nameOf(box)+(box.cash?' · '+box.cash+' CR':'')
      label(desc,x,h*(compact?.4:.66)+size+13,size-1,mint,'center',true)
    }
    if (nurse || (!g.prompt && action)) {
      const ordinate = h * (compact ? 0.418 : 0.66)
      label(action, x, ordinate, size + 1, mint, 'center', true)
      if (nurse) {
        label(treatmentLabel(p), x, ordinate - size - 6, size + 2, white, 'center', true)
        rect(x - 67, ordinate + 9, 134 * nurse.progress, 3, mint)
      }
    } else if (g.prompt) {
      const prefix =
        this.mobile && g.prompt.action === 'carry'
          ? 'Sac · '
          : this.mobile
            ? g.prompt.action === 'jump'
              ? '↑  '
              : '☞  '
            : '[' + key(g.prompt.action) + ']   '
      label(
        prefix +
          g.prompt.text +
          (g.prompt.carry ? (this.mobile ? ' · Sac pour porter' : '  [' + key('carry') + '] Porter') : ''),
        x,
        h * (compact ? 0.4 : 0.66),
        size + 3,
        orange,
        'center',
        true,
      )
    }
    if (
      (g.phase === 'ground' ||
        g.phase === 'alps' ||
        g.phase === 'tokyo' ||
        g.phase === 'earth' ||
        g.phase === 'paris') &&
      !compact &&
      !g.vehicle &&
      (g.decoy || g.raid.bag.items.parts >= 2)
    ) {
      const message = g.decoy
        ? (g.decoy.flare ? 'FUSÉE   ' : 'LEURRE   ') + Math.ceil(g.decoy.until - t) + ' s'
        : (this.mobile ? 'SAC' : '[' + key('decoy') + ']') + '   LEURRE'
      label(message, right, top + size * 2 + 10, size - 2, orange, 'right')
    }
    if (this.settings.help && !this.mobile && !small) {
      const help = g.vehicle?.clinic
        ? p.role === 'patient'
          ? 'Surveillance médicale en cours'
          : key('heal') +
            '   Soin embarqué      ' +
            key('use') +
            '   Descendre      ' +
            (g.net ? key('jump') + '   Changer de place' : key('reload') + '   Réparer')
        : g.vehicle && g.net
          ? key('use') +
            '  Descendre     ' +
            key('jump') +
            '  Changer de place à l’arrêt     ' +
            (p.role === 'gunner'
              ? 'Clic  Tirer'
              : p.role === 'driver'
                ? 'Clic droit  Freiner'
                : 'Surveillez les flancs')
          : g.vehicle
            ? `${key('use')}   Descendre     Clic droit   Freiner     ${key('reload')}   Réparer   ·   ${key('melee')}   Plein`
            : g.flight
              ? `${key('forward')} · ${key('left')} · ${key('back')} · ${key('right')}   Bouger      ${key('use')}   Aider ou agir      ${key('jump')}   Sauter à une porte`
              : flight
                ? `${key('forward')} · ${key('left')} · ${key('back')} · ${key('right')}   Bouger      Clic gauche   Tirer      ${key('use')}   Fouiller      ${key('jump')}   Sauter`
                : drop
                  ? 'Dirigez la voile avec les touches de déplacement'
                  : `${key('reload')}   Recharger      ${key('melee')}   Frapper      ${g.phase !== 'ground' ? '' : key('build') + '   Barricade      '}${key('view')}   Vue      ${key('torch')}   Lampe      ÉCHAP   Pause`
      label(help, x, h - 26, 15, white, 'center')
    } else if (this.settings.help && flight && this.mobile && !g.prompt)
      label(
        'Gauche · Marcher     /     Droite · Regarder',
        x,
        h * (compact ? 0.275 : 0.72),
        14,
        white,
        'center',
        true,
      )
  }
}
