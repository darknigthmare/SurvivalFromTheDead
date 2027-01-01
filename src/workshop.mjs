import './workshop.css'
import { weapons, standard, readMods, tuned } from './armory.mjs'

const slots = [
  [
    'Optique',
    ['Point rouge', 'Prisme', 'Anneau'],
    [
      'Visée standard.',
      'Zoom ×1,76 en visée, acquisition plus lente.',
      'Champ large, acquisition plus rapide.',
    ],
  ],
  [
    'Bouche',
    ['Standard', 'Silencieux', 'Frein'],
    [
      'Signature sonore normale.',
      'Portée réduite, éclair atténué, bruit plus discret.',
      'Recul réduit, bruit accru. Gerbe du Bastion resserrée.',
    ],
  ],
  [
    'Alimentation',
    ['Standard', 'Courte', 'Étendue'],
    [
      'Dotation réglementaire.',
      'Moins de coups, rechargement et visée plus rapides.',
      'Plus de coups, rechargement et visée plus lents.',
    ],
  ],
  [
    'Crosse',
    ['Standard', 'Appui', 'Légère'],
    [
      'Équilibre normal.',
      'Recul réduit. La visée ralentit et la fatigue augmente.',
      'Visée plus rapide et course moins fatigante. Recul accru.',
    ],
  ],
  [
    'Finition',
    ['Série', 'Pinède', 'Schiste', 'Glacier'],
    ['Teinte de série.', 'Olive mat.', 'Gris bleuté.', 'Blanc cassé.'],
  ],
]
const sets = { origine: standard, discretion: '21021', tenue: '12212', raid: '20123' }
const label = { origine: 'Série', discretion: 'Infiltration', tenue: 'Défense', raid: 'Assaut' }
let choice = 0,
  focus = null,
  orientation = 1.79,
  elevation = 0.17,
  zoom = 1,
  selectedGun
function centre() {
  orientation = 1.79
  elevation = 0.17
  zoom = 1
}
const format = (v, d = 0) => v.toLocaleString('fr-FR', { maximumFractionDigits: d })
const change = (v) => (v > 1 ? '+' : '') + format((v - 1) * 100) + ' %'

export function modAction(p, value) {
  const mods = readMods(p.mods)
  const codes = tuned(p.weapon, mods).code.split('')
  if (Object.hasOwn(weapons, value)) {
    p.weapon = value
    centre()
  } else if (Object.hasOwn(sets, value)) mods[p.weapon] = sets[value]
  else if (/^[0-4][0-3]$/.test(value) && slots[value[0]][1][value[1]]) {
    choice = Number(value[0])
    codes[choice] = value[1]
    mods[p.weapon] = codes.join('')
  } else return
  p.mods = readMods(mods)
  focus = value
}
function button(v, label, active, title) {
  return `<button type="button" data-action="mod-${v}" aria-pressed="${active}"${title ? ' title="' + title + '"' : ''}>${label}</button>`
}
const line = (label, text, improvement) =>
  `<div><span>${label}</span><b class="${Math.abs(improvement) < 0.001 ? 'stock' : improvement > 0 ? 'plus' : 'minus'}">${text}</b></div>`

export function workshop(p) {
  const s = tuned(p.weapon, p.mods),
    stock = weapons[p.weapon]
  if (selectedGun !== p.weapon) {
    centre()
    selectedGun = p.weapon
  }
  return `<div class="bench"><div class="bench-left">
  <div class="bench-models" role="group" aria-label="Armes">${Object.entries(weapons)
    .map(([id, w]) => button(id, w.name, p.weapon === id))
    .join('')}</div>
  <div id="bench-view" role="group" aria-label="Aperçu de l’arme"><span>Aperçu en cours…</span></div>
  <div class="bench-tools"><span>Glisser pour tourner</span>
   <button id="bench-minus" aria-label="Réduire">−</button><button id="bench-centre">Recentrer</button><button id="bench-plus" aria-label="Agrandir">+</button></div>
  <div class="bench-values">
  ${line('Capacité', s.mag + ' coups', s.mag - stock.mag)}
  ${line('Rechargement', format(s.reload, 2) + ' s', stock.reload - s.reload)}
  ${line('Portée', s.range + ' m', s.range - stock.range)}
  ${line('Vitesse de visée', change(s.ads / 15), s.ads - 15)}
  ${line('Recul visuel', change(s.kick), 1 - s.kick)}
  ${line('Alerte', format(s.noise, 1) + ' s', 6 - s.noise)}
  ${line('Fatigue en course', change(s.fatigue), 1 - s.fatigue)}
  ${s.pellets > 1 ? line('Dispersion', change(s.spread), 1 - s.spread) : line('Bruit par temps sec', format(52 * s.radius, 1) + ' m', 1 - s.radius)}
  </div>
  <p>Les écarts sont calculés par rapport au modèle de série. La dotation totale reste de ${stock.mag * 5} coups au départ classique.</p>
  </div><div class="bench-right">
  ${slots
    .map(
      ([name, labels, descriptions], index) => `<section>
    <h3>${name}</h3>
    <div role="group" aria-label="${name}">${labels.map((l, i) => button(String(index) + i, l, String(i) === s.code[index], descriptions[i])).join('')}</div>
  </section>`,
    )
    .join('')}
   <p role="status">${slots[choice][0]} · ${slots[choice][2][s.code[choice]]}</p>
   <h3>Configurations</h3><div class="bench-sets">${Object.entries(sets)
     .map(([v, code]) => button(v, label[v], s.code === code))
     .join('')}</div>
   <button data-action="arsenal" class="primary">Équipé · Retour à l’armurerie</button>
  </div></div>`
}
let view
export async function inspectWeapon(p) {
  const host = document.getElementById('bench-view')
  if (!host) return
  if (focus) {
    document.querySelector('[data-action="mod-' + focus + '"]')?.focus({ preventScroll: true })
    focus = null
  }
  try {
    const { presentation } = await import('./workshop-art.mjs')
    if (!host.isConnected || !host.closest('dialog[open]')) return
    if (view?.canvas?.getContext('webgl2')?.isContextLost()) view = null
    view ??= presentation()
    view.install(host, tuned(p.weapon, p.mods))
    const { canvas } = view
    const refresh = () => view.draw(orientation, elevation, zoom)
    let drag
    canvas.onpointerdown = (e) => {
      drag = { x: e.clientX, y: e.clientY, a: orientation, b: elevation }
      canvas.setPointerCapture(e.pointerId)
    }
    canvas.onpointermove = (e) => {
      if (!drag || !canvas.hasPointerCapture(e.pointerId)) return
      orientation = drag.a + (e.clientX - drag.x) * 0.012
      elevation = Math.max(-1.45, Math.min(1.45, drag.b + (e.clientY - drag.y) * 0.012))
      refresh()
    }
    canvas.onlostpointercapture = () => (drag = null)
    canvas.onkeydown = (e) => {
      switch (e.code) {
        case 'ArrowLeft':
          orientation -= 0.17
          break
        case 'ArrowRight':
          orientation += 0.17
          break
        case 'ArrowUp':
          elevation = Math.min(1.45, elevation + 0.11)
          break
        case 'ArrowDown':
          elevation = Math.max(-1.45, elevation - 0.11)
          break
        case 'Home':
          centre()
          break
        default:
          return
      }
      e.preventDefault()
      refresh()
    }
    document.getElementById('bench-plus').onclick = () => {
      zoom = Math.min(2.6, zoom + 0.22)
      refresh()
    }
    document.getElementById('bench-minus').onclick = () => {
      zoom = Math.max(0.6, zoom - 0.22)
      refresh()
    }
    document.getElementById('bench-centre').onclick = () => {
      centre()
      refresh()
    }
    refresh()
  } catch (err) {
    host.textContent = 'Aperçu 3D indisponible'
    console.warn('Atelier', err)
  }
}
