import { grenades, readGrenade } from './throwable-catalog.mjs'
import { readWager } from './wager.mjs'
import { ease } from './cabin-join.mjs'
import { hearingText } from './cabin-acoustics.mjs'
import { rescueHeight } from './deployment.mjs'
import { listenTo } from './direction-finder.mjs'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { fieldDisplay, readField } from './field-report.mjs'
import { drawMap } from './map.mjs'
import { tactical } from './tactical.mjs'

const paper = '#ecfff9',
  ice = '#abccdb',
  gold = '#ffc16a',
  green = '#6efcd2'
const mix = T.MathUtils.lerp
const mat = (color, metalness = 0.1, roughness = 0.72) =>
  new T.MeshStandardMaterial({ color, metalness, roughness })
function transceiver() {
  const base = new T.Group()
  base.name = 'SIRÈNE 04 · récepteur de terrain'
  const rubber = mat(0x171b1c),
    graphite = mat(0x414646, 0.46, 0.39),
    alloy = mat(0x96948d, 0.64, 0.34)
  const pressed = mat(0xcf5115, 0.13, 0.5),
    fiber = mat(0x323836),
    inset = mat(0x0b1214)
  function add(geo, material, x, y, z) {
    const piece = new T.Mesh(geo, material)
    piece.position.set(x, y, z)
    base.add(piece)
    return piece
  }
  function box(w, h, d, x, y, z, m, r = 1.5) {
    return add(new RoundedBoxGeometry(w, h, d, 1, r), m, x, y, z)
  }
  function knob(x, y, z, r, h, m) {
    const b = add(new T.CylinderGeometry(r, r, h, 18), m, x, y, z)
    b.rotation.x = Math.PI / 2
    return b
  }
  box(296, 140, 58, -20, -98, -27, fiber, 22)
  for (const x of [-103, 63]) box(38, 137, 64, x, -97, -26, rubber, 7)
  box(382, 188, 30, 0, 0, -13, rubber, 13)
  box(372, 178, 19, 0, 0, -1, graphite, 9)
  box(348, 156, 9, -3, 0, 9, inset, 6)
  box(340, 148, 4, -3, 0, 14, rubber, 3)
  for (const sign of [-1, 1]) {
    const x = sign * 183
    for (const y of [-81, 81]) {
      box(25, 34, 32, x, y, -3, rubber, 7)
      knob(x, y, 13, 4.7, 1.8, inset)
      knob(x, y, 14, 3.8, 1, alloy)
      box(5.8, 1.2, 1, x, y, 14.7, rubber, 0.15).rotation.z = sign * 0.5
    }
    for (const y of [-48, -35, -22, 22, 35, 48]) box(9, 8, 7, x, y, 8, rubber)
    for (const y of [-91, 91]) box(232, 6, 9, 0, y, 5, rubber, 3)
  }
  box(14, 32, 14, 191, 0, 1, pressed, 4)
  box(46, 8, 17, -113, 95, -3, pressed, 2)
  for (let i = 0; i < 5; i++) box(3, 8, 4, -127 + 7 * i, 96, 5, rubber, 0.5)
  for (let j = 0; j < 3; j++)
    add(new T.CylinderGeometry(11 - j * 2, 11 - j * 2, 6, 16), graphite, 145, 95 + j * 6, 0)
  add(new T.CylinderGeometry(3.4, 7, 48, 16), rubber, 145, 130, 0)
  for (let i = 0; i < 6; i++) box(22, 2.4, 1, -152 + i * 26, -83, 9, inset, 0.6)
  for (let i = 0; i < 3; i++)
    knob(96 + i * 11, 82, 9, 2.6, 2, new T.MeshBasicMaterial({ color: i === 2 ? 0x142415 : 0x65efbd }))
  return base
}
function dial(c, f) {
  c.save()
  c.translate(42, 65)
  c.fillStyle = '#192e34'
  c.beginPath()
  c.arc(0, 0, 32, 0, Math.PI * 2)
  c.fill()
  for (let i = 0; i < 24; i++) {
    c.fillStyle = i % 6 === 0 ? ice : '#53727c'
    c.fillRect(-0.85, -31, 1.7, i % 6 === 0 ? 6 : 3)
    c.rotate(Math.PI / 12)
  }
  if (f.pointer) {
    c.rotate(f.pointer.angle)
    c.fillStyle = gold
    c.beginPath()
    c.moveTo(0, -24)
    c.lineTo(12, 13)
    c.lineTo(0, 7)
    c.lineTo(-12, 13)
    c.fill()
  } else {
    c.rotate((-f.heading * Math.PI) / 180)
    c.fillStyle = ice
    c.font = 'bold 17px monospace'
    c.textAlign = 'center'
    c.fillText('N', 0, -8)
  }
  c.restore()
}
function waveform(c, w) {
  const gradient = c.createLinearGradient(0, 0, w, 140)
  gradient.addColorStop(0, '#14292c')
  gradient.addColorStop(0.7, '#081518')
  gradient.addColorStop(1, '#0f2022')
  c.fillStyle = gradient
  c.fillRect(0, 0, w, 140)
  for (let i = 0; i < 140; i += 2) {
    c.fillStyle = '#00000012'
    c.fillRect(0, i, w, 0.6)
  }
}
function label(c, text, x, y, size, color = paper, limit = 312, align = 'left') {
  c.textBaseline = 'middle'
  c.textAlign = align
  c.fillStyle = color
  c.font = '600 ' + size + 'px "Barlow Condensed",sans-serif'
  c.fillText(text, x, y, limit)
}
function mapView(c, g, s, f) {
  c.save()
  c.translate(5, 5)
  c.beginPath()
  c.rect(0, 0, 130, 130)
  c.clip()
  c.scale(0.5, 0.5)
  if (
    g.mode !== 'hardcore' &&
    s.radar !== false &&
    g.phase !== 'refuge' &&
    (g.phase !== 'plane' || g.flight)
  ) {
    drawMap(c, g, g.mode, 260, false, s.palette, g.sector)
  } else {
    const lines =
      g.phase === 'refuge'
        ? ['REFUGE', 'ATELIER  /  OUEST', 'DÉPART  /  EST']
        : g.phase === 'plane'
          ? ['CARGO 07', 'RAMPE  ↑', 'VERS L’AVANT']
          : ['CARTOGRAPHIE', 'DÉSACTIVÉE']
    lines.forEach((v, i) => label(c, v, 130, 97 + i * 34, 25, ice, 242, 'center'))
  }
  c.restore()
  c.strokeStyle = '#4b717a'
  c.lineWidth = 0.6
  c.strokeRect(5, 5, 130, 130)
  label(
    c,
    'RX  04     /     ' + String(f.heading).padStart(3, '0') + '°     /     ' + f.channel.toUpperCase(),
    143,
    15,
    12,
    green,
    181,
  )
  label(c, g.player.assist || g.player.treatment ? f.alert : f.nav, 143, 34, 18, paper, 183)
  label(
    c,
    f.urgent ||
      f.action ||
      f.alert ||
      (f.channel === 'auto'
        ? f.pointer
          ? 'Relèvement  ' +
            ((f.heading + Math.round((f.pointer.angle * 180) / Math.PI) + 360) % 360) +
            '°   /   ' +
            f.pointer.metres +
            ' m'
          : 'Canal de mission'
        : f.status),
    143,
    52,
    14,
    gold,
    183,
  )
  const p = g.player
  label(
    c,
    f.weapon + '   ' + p.ammo + ' / ' + (g.phase === 'refuge' ? '∞' : p.reserve) + '     + ' + p.hp + ' PV',
    143,
    72,
    14,
    paper,
    181,
  )
  label(
    c,
    f.kg + ' kg    ' + f.meds + ' soins    ' + (p.loot ?? 0) + ' CR   ' + (p.kills ?? 0) + ' élim.',
    143,
    88,
    13,
    ice,
    182,
  )
  const control =
    f.choices.length > 1
      ? f.key('use') + 'Changer de balise'
      : f.key('map') + 'Carte   ' + f.key('bag') + 'Sac'
  label(c, control, 143, 108, 14, green, 182)
  label(c, f.key('inspect') + 'Rabattre', 143, 125, 13, gold, 182)
}
function print(c, g, s, hud, f, large) {
  const p = g.player,
    signal = !!(f.action || f.urgent || g.phase === 'drop')
  const amber = s.palette === 'default' || !s.palette ? gold : tactical(s.palette).orange
  waveform(c, 332)
  if (s.largeText || f.listening) {
    const text = f.urgent || f.action || f.alert || hud.messages.find((m) => m.until > g.time)?.label
    const cue = f.listening
    const cueText = p.assist || p.treatment ? f.alert : (cue?.label ?? f.nav)
    if (large && !cue) {
      c.save()
      c.beginPath()
      c.rect(4, 4, 130, 132)
      c.clip()
      mapView(c, g, s, f)
      c.restore()
      label(c, cueText, 141, 20, 25, paper, 183)
      label(
        c,
        text || (f.pointer ? f.pointer.metres + ' m   /   ' + f.heading + '°' : f.status),
        141,
        52,
        21,
        amber,
        183,
      )
      label(c, '+' + p.hp + ' PV   ' + p.ammo + ' / ' + p.reserve, 141, 83, 21, ice, 182)
      label(c, f.key('use') + 'Balise  ' + f.key('inspect') + 'Fermer', 141, 119, 20, green, 182)
      return
    }
    label(c, '+' + p.hp + ' PV', 9, 16, 24, p.hp < 31 ? amber : green, 94)
    label(c, f.heading + '°', 166, 16, 22, ice, 78, 'center')
    label(c, p.ammo + ' / ' + p.reserve, 323, 16, 24, paper, 106, 'right')
    label(c, cueText, 166, 53, 28, paper, 311, 'center')
    label(
      c,
      text || (cue ? f.nav : f.key('heal') + f.meds + ' soins   ' + f.key('inspect') + 'GPS'),
      166,
      87,
      22,
      amber,
      310,
      'center',
    )
    c.fillStyle = '#153837'
    c.fillRect(0, 107, 332, 33)
    label(
      c,
      cue ? 'ÉCOUTE   /   ' + f.channel.toUpperCase() : f.radio || f.weapon,
      166,
      124,
      21,
      green,
      310,
      'center',
    )
    return
  }
  if (large) return mapView(c, g, s, f)
  const heading = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][Math.round(f.heading / 45) % 8]
  const panic = p.hp <= 30
  const danger = panic ? '#ff8b79' : green
  const driving = g.vehicle && p.role !== 'gunner' ? g.vehicle : null
  const clip = driving
    ? Math.round(Math.abs(driving.v) * 3.6) + ' KM/H'
    : g.phase === 'refuge'
      ? f.weapon + '  ' + p.ammo + ' / ∞'
      : p.ammo + ' / ' + p.reserve
  // Engin emporté et nombre restant, à la suite de l'arme.
  const pocket = p.grenades > 0 && g.phase !== 'refuge' ? '   ' + grenades[readGrenade(p.grenade)].short + ' ' + p.grenades : ''
  const first = driving
    ? 'ESS.  ' + Math.ceil(driving.fuel) + '%   /   COQUE  ' + Math.ceil(driving.hp) + '%'
    : g.decoy
      ? (g.decoy.flare ? 'FUSÉE   ' : 'LEURRE   ') + Math.ceil(g.decoy.until - g.time) + ' s'
      : g.phase === 'plane'
        ? f.radio?.split('   ')[0]
        : f.radio || f.weapon.toUpperCase() + pocket
  const voice = g.tx || (g.rx?.until > performance.now() && g.rx.text)
  const message = hud.messages.find((m) => m.until > g.time)
  const clock = g.phase === 'plane' ? f.radio?.split('   ')[1] : ''
  const extra =
    g.phase === 'refuge' && g.gathering
      ? g.gathering.note || g.gathering.weapon
      : g.watch
        ? g.watch.kills + ' / 15   ·   GRILLE ' + g.watch.life + ' %'
        : voice || f.alert || hearingText(g, f.key('crouch').trim())
  label(c, heading + '  ' + f.heading + '°', 10, 14, 15, green, 66)
  label(c, first, 84, 14, 16, ice, 138)
  label(c, clock || clip, 322, 14, 19, !p.ammo ? amber : paper, 98, 'right')
  c.fillStyle = '#405353'
  c.fillRect(10, 26, 312, 0.8)
  dial(c, f)
  label(c, f.pointer ? f.pointer.metres + ' m' : 'CAP', 42, 105, 14, ice, 69, 'center')
  label(c, f.nav, 84, 42, 21, paper, 238)
  label(c, '+ ' + p.hp + ' PV', 84, 66, 17, danger, 70)
  label(c, (p.armor ?? 0) + ' ARM.', 173, 66, 16, ice, 73)
  label(c, f.key('heal') + f.meds, 320, 66, 16, paper, 67, 'right')
  for (const [x, v, bar] of [
    [84, p.hp, danger],
    [173, p.armor, ice],
    [259, p.stamina, amber],
  ]) {
    c.fillStyle = '#32454a'
    c.fillRect(x, 78, 59, 3)
    c.fillStyle = bar
    c.fillRect(x, 78, 59 * Math.min(1, Math.max(0, (v ?? 0) / 100)), 3)
  }
  const detail =
    extra ||
    message?.label ||
    (p.reload
      ? 'Rechargement'
      : !p.ammo
        ? f.key('reload') + 'Recharger'
        : f.key('inspect') + 'GPS     ' + f.key('bag') + 'Sac  ' + f.kg + ' kg')
  const quiet = p.crouch > 0.55
  if (quiet) label(c, f.key('crouch') + 'Profil bas', 84, 96, 16, green, 91)
  label(
    c,
    quiet && !extra && !message && !p.reload ? 'Pas feutrés' : detail,
    quiet ? 183 : 84,
    96,
    16,
    f.alert ? amber : ice,
    quiet ? 139 : 238,
  )
  const wager = readWager(g)
  const status =
    f.urgent ||
    f.action ||
    (extra && g.phase !== 'drop' && message?.label) ||
    (g.phase === 'drop'
      ? g.player.descent?.stage === 'fall'
        ? 'CHUTE LIBRE   /   SECOURS ' + rescueHeight(g.player.descent.autoDeploy) + ' M'
        : 'Parachute   /   ' + f.heading + '°'
      : !p.ammo && !p.reserve
        ? 'Arme vide  /  Corps à corps'
        : g.phase === 'plane' && g.flight
          ? 'Évacués ' + g.flight.saved + ' / 4    ·    ' + g.flight.altitude + ' m'
          : (g.mates
              ? 'ESCOUADE   /   ' + (g.mates.length + 1) + (wager ? '   /   ' + wager.text : '')
              : g.phase === 'refuge'
                ? 'SIRÈNE   /   04'
                : (wager?.text ?? (p.kills ?? 0) + ' ÉLIM.    /    ' + (p.loot ?? 0) + ' CR')) +
            (wager && g.phaseTime > 20 ? '' : '     ' + f.key('inspect') + 'Terminal'))
  c.fillStyle = signal ? amber : '#1b3534'
  c.fillRect(0, 114, 332, 26)
  label(c, status, 166, 127, signal ? 19 : 15, signal ? '#151810' : green, 318, 'center')
  if (f.progress) {
    c.fillStyle = gold
    c.fillRect(0, 110, 332 * Math.min(1, Math.max(0, f.progress)), 4)
  }
}
// Orthographic projection keeps the LCD coplanar with the chassis. Rasterise
// glyphs at display resolution even when the 3D render scale falls to 50%.
export class Receiver {
  constructor() {
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 2400)
    this.camera.position.z = 1200
    this.scene = new T.Scene()
    this.group = transceiver()
    const key = new T.DirectionalLight(0xffeed9, 3.2)
    key.position.set(1, 3, 2)
    this.scene.add(this.group, key, new T.HemisphereLight(0xd6e8ff, 0x443832, 1.65))
  }
  draw({ game: g, settings: s, renderer, hud, controls, sound }) {
    if(g.intro&&g.phase==='plane')this.boarding=g
    if (!fieldDisplay(g, s)) return
    if(this.boarding===g){
      this.boarding=undefined
      this.liftStart=g.time
    } else if (this.game!==g)this.liftStart=undefined
    const reveal=s.motion&&g.phase==='plane'&&this.liftStart!=null ? ease((g.time-this.liftStart)/.47) : 1
    const p = g.player
    if (g !== this.game) {
      this.game = g
      this.inspect = false
      this.channel = 'auto'
      this.nextPing = 0
      this.lift = 0
      this.last = g.time
    }
    if (this.inspect !== controls.inspect) {
      this.inspect = controls.inspect
      sound?.fx?.('latch', {}, g)
    }
    const elapsed = Math.max(0, g.time - this.last)
    this.last = g.time
    const factor = s.motion ? 1 - Math.exp(-elapsed * 14) : 1
    const demand = Number(!!controls.inspect && !(p.aim > 0.07))
    this.lift = mix(this.lift, demand, factor)
    const u = this.lift,
      wide = u > 0.44
    let f = readField(g, s, this.channel, controls.mobile)
    if (controls.cycle) {
      controls.cycle = false
      sound?.fx?.('tune', {}, g)
      const index = f.choices.findIndex((a) => a.id === f.channel)
      f = readField(g, s, f.choices[(index + 1) % f.choices.length].id, controls.mobile)
    }
    if (f.pointer && f.pointer.metres > 5 && this.channel !== f.channel) {
      sound?.fx?.('beacon', { angle: p.yaw - f.pointer.angle }, g)
    }
    f.listening = listenTo(this, g, f, sound, controls.hold?.listen)
    this.channel = f.channel
    const w = innerWidth,
      h = innerHeight,
      m = controls.mobile,
      ratio = h / w
    const normalSize = Math.max(
      0.45,
      Math.min(m ? 0.87 : 1.26, h / (m ? 2.24 : 3.26) / 190, w / (m ? 1.34 : 2.72) / 390),
    )
    const size = s.largeText ? Math.min(normalSize * 1.17, w / 438) : normalSize
    const zoom = mix(size, Math.min(w / 440, h / 326, 2.7), u)
    const sway = s.motion ? Math.min(1, (p.speed ?? 0) * 0.22) : 0
    const bob = sway * Math.sin(13 * g.time)
    const top = m && ratio > 1
    const off = Math.min(0.93, (p.aim || 0) * (f.action ? 0.3 : 0.92))
    const root = this.group
    root.scale.setScalar(zoom)
    root.rotation.set(-0.16 * (1 - u), 0.23 * (1 - u), (0.052 + 0.016 * bob) * (1 - u))
    root.position.set(
      mix(-w / 2 + 199 * size, w * 0.008, u) + size * bob * 2,
      mix(top ? h / 2 - (121 - 99 * off) * size : -h / 2 + (85 - 134 * off) * size, u * h * 0.01, u) +
        size * bob * 3 + (top?1:-1)*size*215*(1-reveal),
      0,
    )
    const camera = this.camera
    Object.assign(camera, { left: -w / 2, right: w / 2, top: h / 2, bottom: -h / 2 })
    camera.updateProjectionMatrix()
    renderer.clearDepth()
    renderer.render(this.scene, camera)
    const c = hud.ctx,
      e = root.matrixWorld.elements
    c.save()
    c.translate(w * 0.5 + e[12], h * 0.5 - e[13])
    c.translate(e[8] * 16.1, -e[9] * 16.1)
    c.transform(e[0], -e[1], -e[4], e[5], 0, 0)
    c.translate(-169, -70)
    print(c, g, s, hud, f, wide)
    c.restore()
  }
}
