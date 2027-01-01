import { cities, site } from './earth-space.mjs'
import { terraces, portLanding } from './terraces.mjs'
import { drawMap } from './map.mjs'
import { ease } from './cabin-join.mjs'
import { INTRO } from './halo.mjs'
import { rescueHeight } from './deployment.mjs'
const ink = '#091013dc',
  amber = '#ffb04e',
  paper = '#fbf6e8'
export function flightHud(g, { c, w, h, x, edge, small, label, rect, key, mobile, settings }) {
  const left = edge,
    right = w - edge
  if (g.phase === 'plane' && g.intro) {
    const op = g.operation ?? g.mode
    const dest =
      op === 'tokyo'
        ? 'TOKYO  /  VOIE 3'
        : op === 'nyc'
          ? 'NEW YORK  /  MANHATTAN'
          : op === 'earth' || op === 'monaco'
            ? 'TERRE  /  ' + cities[site(g.sector)].city.toUpperCase()
            : op === 'alps'
              ? 'HAUTES-ALPES'
              : op === 'paris'
                ? 'PARIS  /  RIVE GAUCHE'
                : 'PORT DE MASSILIA'
    const code = g.flight?.aid ? 'ASTER 07' : g.flight ? 'ML 218' : 'AC-130J   ·   CARGO 07'
    const letterbox = ease(g.intro/1.26)
    c.save()
    c.globalAlpha *= letterbox
    const bar = Math.min(64, 0.091 * h)*letterbox,
      low = h - bar
    rect(0, 0, w, bar, '#050a0d')
    rect(0, low, w, bar, '#050a0d')
    c.globalAlpha *= ease((g.intro-0.52)/0.82)
    rect(left, low - 68, 3, 44, amber)
    label(code + '    /    2 350 M', left + 14, low - 59, 14, amber)
    label(dest, left + 14, low - 34, small ? 21 : 27, paper)
    label('NEX-13    /    APPROCHE', left, bar / 2, 13, paper)
    label((mobile ? 'Saut' : key('jump')) + '    Passer', right, low + bar / 2, 14, paper, 'right')
    rect(0, h - 2, w * (1 - g.intro / INTRO), 2, amber)
    c.restore()
    if (settings.motion) {
      const fade = Math.max(0, 1 - Math.abs(g.intro - 2.42) * 9)
      if (fade) rect(0, 0, w, h, 'rgba(4,8,11,' + fade + ')')
    }
    return true
  }
  if (g.phase !== 'drop' || !g.halo) return false
  const d = g.player.descent
  if (!d) return false
  const falling = d.stage === 'fall',
    braking = d.stage === 'flare'
  const color = falling || d.automatic ? amber : '#87e6d5'
  const action = d.pending
    ? 'Ouverture armée  ·  Sortie de cabine'
    : falling
      ? (mobile ? 'Saut' : key('jump')) + '   Ouvrir le parachute'
      : d.landed
        ? 'Au sol  ·  Attendez votre équipe'
        : d.stage === 'opening'
          ? 'Déploiement  /  ' + Math.round(d.open * 100) + ' %'
          : braking
            ? 'Arrondi  ·  Contact imminent'
            : d.automatic
              ? 'Parachute de secours'
              : 'Parachute  ·  Ouverture manuelle'
  const width = small ? 125 : 162
  rect(left, edge, width, 98, ink)
  rect(left, edge, 3, 98, color)
  label(falling ? 'HALO    /    CHUTE' : 'HALO    /    VOILE', left + 12, edge + 17, 13, color)
  label(Math.ceil(d.altitude) + ' m', left + 12, edge + 47, small ? 28 : 34, paper)
  label(Math.round(d.speed * 3.6) + ' km/h  ↓', left + 12, edge + 79, 16, paper)
  if (d.wind && g.mode !== 'hardcore' && h >= 338) {
    const { x: east, z: south } = d.wind
    const direction = ['E', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'][
      (Math.round((Math.atan2(south, east) * 4) / Math.PI) + 8) % 8
    ]
    const drift = Math.round(Math.hypot(east, south) * 3.6)
    rect(left, edge + 100, width, 25, ink)
    label(
      'Vent  ' + (drift ? 'vers ' + direction + '  ' : '') + drift + ' km/h',
      left + 10,
      edge + 112,
      13,
      paper,
    )
  }
  if (settings.help && portLanding(g) && !d.landed && g.mode !== 'hardcore') {
    const spot = terraces[d.terrace - 1]
    const note = spot
      ? 'T' + spot.id + '   ' + spot.name + '   /   ' + Math.ceil(d.altitude - spot.box.h) + ' m'
      : d.guide
        ? 'Déviation vers la rue'
        : 'Toits marqués  ×'
    if (w >= 570 || h > 490) {
      const y = w >= 570 ? edge + 16 : edge + 150
      rect(x - 106, y - 14, 212, 28, ink)
      label(note, x, y, 15, spot ? '#87e6d5' : amber, 'center')
    }
  }
  if (settings.radar && g.mode !== 'hardcore') {
    const size = Math.round(Math.min(w * 0.31, small ? 107 : 158))
    c.save()
    c.translate(right - size, edge)
    drawMap(c, g, g.mode, size, true, settings.palette)
    c.restore()
    c.strokeStyle = '#ffffff63'
    c.strokeRect(right - size, edge, size, size)
  }
  const y = h * 0.53
  for (let i = -4; i <= 4; i++) {
    const tick = y + i * 15
    rect(left, tick, i % 2 ? 7 : 13, 1, '#ffffffa6')
  }
  rect(left, y - 1, 24, 3, color)
  rect(x - 5, y, 11, 1, paper)
  rect(x, y - 5, 1, 11, paper)
  if (g.pilotFlight?.response && g.phaseTime < 4.8)
    label(g.pilotFlight.response, x, h * 0.428, small ? 15 : 18, paper, 'center', true)
  if (g.cockpit?.channel) {
    const status =
      g.cockpit.channel === 'guide'
        ? d.open
          ? 'Tour · Dérive compensée'
          : 'Tour · Guidage armé'
        : 'Clinique · Une trousse au sol'
    label(status, x, h * 0.605, small ? 13 : 16, paper, 'center', true)
  }
  const center = mobile ? h * 0.67 : h * 0.791
  label(action, x, center, small ? 18 : 22, color, 'center', true)
  if (settings.help && !d.landed) {
    const hint = falling
      ? 'Secours à ' + rescueHeight(d.autoDeploy) + ' m' + (mobile ? '' : '    /    ' + key('sprint') + '   Piquer')
      : mobile
        ? 'Joystick pour diriger'
        : 'Déplacements   Diriger    /    Clic droit   Freiner'
    label(hint, x, center + 31, small ? 14 : 16, paper, 'center', true)
    if (!mobile) label(key('view') + '   Vue     ' + key('map') + '   Carte', x, h - 17, 14, paper, 'center')
  }
  return true
}
