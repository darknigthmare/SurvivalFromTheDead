import { drawMap } from './map.mjs'
import { INTRO, AUTO } from './halo.mjs'
const ink = '#091013dc',
  amber = '#ffb04e',
  paper = '#fbf6e8'
export function flightHud(g, { c, w, h, x, edge, small, label, rect, key, mobile, settings }) {
  const left = edge,
    right = w - edge
  if (g.phase === 'plane' && g.intro) {
    const op = g.operation ?? g.mode
    const dest =
      op === 'alps' ? 'HAUTES-ALPES' : op === 'paris' ? 'PARIS  /  RIVE GAUCHE' : 'PORT DE MASSILIA'
    const code = g.flight?.aid ? 'ASTER 07' : g.flight ? 'ML 218' : 'CARGO 07'
    const bar = Math.min(64, 0.091 * h),
      low = h - bar
    rect(0, 0, w, bar, '#050a0d')
    rect(0, low, w, bar, '#050a0d')
    rect(left, low - 68, 3, 44, amber)
    label(code + '    /    2 350 M', left + 14, low - 59, 14, amber)
    label(dest, left + 14, low - 34, small ? 21 : 27, paper)
    label('NEX-13    /    APPROCHE', left, bar / 2, 13, paper)
    label((mobile ? 'Saut' : key('jump')) + '    Passer', right, low + bar / 2, 14, paper, 'right')
    rect(0, h - 2, w * (1 - g.intro / INTRO), 2, amber)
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
  const action = falling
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
  const center = mobile ? h * 0.67 : h * 0.791
  label(action, x, center, small ? 18 : 22, color, 'center', true)
  if (settings.help && !d.landed) {
    const hint = falling
      ? 'Secours à ' + AUTO + ' m' + (mobile ? '' : '    /    ' + key('sprint') + '   Piquer')
      : mobile
        ? 'Joystick pour diriger'
        : 'Déplacements   Diriger    /    Clic droit   Freiner'
    label(hint, x, center + 31, small ? 14 : 16, paper, 'center', true)
    if (!mobile) label(key('view') + '   Vue     ' + key('map') + '   Carte', x, h - 17, 14, paper, 'center')
  }
  return true
}
