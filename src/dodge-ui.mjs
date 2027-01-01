import { strikes } from './infected-attack.mjs'
import { familyNames, families } from './dodge-record.mjs'

const duration = (kind) => Math.round(strikes[kind].prepare * 1000) + ' ms'
export function drillInfo(profile, button) {
  const options = families
    .map((kind) => {
      const row = profile.dodges[kind]
      const summary = row.attempts
        ? row.evaded + ' / ' + row.attempts + ' · Série ' + row.best
        : 'À découvrir'
      return button(
        'practice-' + kind,
        '<span>' + familyNames[kind] + ' · ' + duration(kind) + '</span><small>' + summary + '</small>',
      )
    })
    .join('')
  return (
    '<p>Attendez que l’infecté arme son coup. Reculez, sautez ou sortez du cône par le côté. Les essais préservent votre santé et votre équipement.</p>' +
    button('practice-cycle', 'Épreuve · Les huit familles', 'primary') +
    button('practice-free', 'Entraînement libre · En continu') +
    '<h3>Travailler un adversaire</h3><p>Cinq tentatives guidées. Chaque ligne affiche la préparation du coup, vos esquives sur le total et votre meilleure série.</p>' +
    options +
    button('base', 'Retour au refuge')
  )
}
export function drillResult(g, button) {
  const d = g.drill
  const rows = families
    .filter((k) => d.local[k].attempts)
    .map((kind) => {
      const a = d.local[kind]
      return `<div class="row"><span>${familyNames[kind]}</span><b>${a.evaded} / ${a.attempts} · Série ${a.best}</b></div>`
    })
    .join('')
  return (
    `<h3>${d.attempts ? d.evaded + ' esquives sur ' + d.attempts : 'Séance interrompue'}</h3>
   ${rows}<p>Les essais terminés comptent pour vos records du refuge. Votre équipement et vos points de vie sont intacts.</p>` +
    button('practice-' + d.type, 'Rejouer', 'primary') +
    button('practiceMenu', 'Changer de séance') +
    button('endpractice', 'Revenir au stand de tir')
  )
}
export function drillHud(g, { c, w, h, key, mobile, orange, mint, danger }) {
  const d = g.drill,
    a = g.actors[0],
    p = g.player,
    stage = d.stage
  const warning = stage === 'strike'
  const ready = stage === 'ready'
  const resolved = stage === 'recover' || stage === 'done'
  const guided = d.type !== 'cycle'
  const compact = w < 650 || h < 460
  const size = compact ? 14 : 18
  const pad = compact ? 12 : 24
  const top = pad + size
  const x = w * 0.5,
    bar = Math.min(w - pad * 2, 400)
  const bg = '#08151ce8'
  const ink = '#eef8ff'
  const tint = resolved ? (d.hit ? danger : mint) : warning ? orange : ink
  const phase = ready
    ? 'Préparez-vous'
    : resolved
      ? (d.method ?? 'Fin de séance')
      : warning
        ? 'Esquivez !'
        : 'Approche'
  const draw = (text, x, y, fs, color, max = bar, align = 'center') => {
    c.font = `600 ${fs}px "Barlow Condensed", sans-serif`
    c.fillStyle = color
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillText(text, x, y, max)
  }
  c.save()
  c.fillStyle = bg
  c.fillRect(x - bar / 2, pad, bar, size * 3.48)
  const progress = Number.isFinite(d.limit)
    ? Math.min(d.limit, d.attempts + Number(!resolved)) + ' / ' + d.limit
    : 'LIBRE'
  draw(
    progress + '    ·    ' + familyNames[d.kind].toUpperCase() + '    /    ' + duration(d.kind),
    x,
    top,
    size,
    ink,
  )
  draw(phase, x, top + size * 1.41, size * 1.38, tint)
  if (guided) {
    c.fillStyle = '#192e38'
    c.fillRect(x - bar / 2, pad + size * 3.48, bar, 5)
    c.fillStyle = tint
    c.fillRect(x - bar / 2, pad + size * 3.48, bar * (a.windup || Number(resolved)), 5)
  }
  const detail = resolved
    ? (d.hit
        ? 'Reculez de ' + (1 - d.gap) + ' cm de plus'
        : d.method === 'Hors de portée'
          ? 'Marge de ' + d.gap + ' cm'
          : 'Esquive réussie') + (d.response == null ? '' : '   ·   Mouvement à ' + d.response + ' ms')
    : guided
      ? d.hint
      : 'Lisez le geste. Sortez de sa trajectoire.'
  const yy = h - (compact ? size * 4 : pad + size * 3)
  c.fillStyle = bg
  c.fillRect(x - bar / 2, yy, bar, 3 * size)
  draw(detail, x, yy + size * 0.81, size, tint, bar - 15)
  const exit = mobile ? 'Interagir' : '[' + key('use') + ']'
  draw(
    d.evaded + ' / ' + d.attempts + ' coups évités    ·    ' + exit + '   Terminer',
    x,
    yy + size * 2.08,
    size * 0.93,
    ink,
  )
  // Compass relative to the camera. The outer arc shows the actual locked
  // angle. Guidance disappears in the eight-family assessment.
  if (guided && !ready && !resolved && !compact) {
    const radius = 50
    const scale = radius / 2.5
    c.translate(pad + radius, pad + radius)
    c.beginPath()
    c.arc(0, 0, radius, 0, Math.PI * 2)
    c.fillStyle = bg
    c.fill()
    c.clip()
    c.rotate(p.yaw)
    c.save()
    c.translate((a.x - p.x) * scale, (a.z - p.z) * scale)
    c.rotate(-a.yaw)
    const { reach, cone } = strikes[a.kind]
    c.beginPath()
    c.moveTo(0, 0)
    c.arc(0, 0, (a.radius + reach) * scale, -Math.PI / 2 - cone, -Math.PI / 2 + cone)
    c.closePath()
    c.fillStyle = warning ? '#e77b38aa' : '#6588ab66'
    c.fill()
    c.strokeStyle = warning ? orange : ink
    c.lineWidth = 1.5
    c.stroke()
    c.fillStyle = danger
    c.beginPath()
    c.arc(0, 0, 4, 0, Math.PI * 2)
    c.fill()
    c.restore()
    c.fillStyle = ink
    c.beginPath()
    c.arc(0, 0, 3.8, 0, Math.PI * 2)
    c.fill()
  }
  c.restore()
}
