import './workshop.css'
import { factoryLength, lengthLabel } from './weapon-scale.mjs'
import { planLimit, planSlots } from './weapon-plans.mjs'
import { weapons, compatible, standard, tuned } from './armory.mjs'
import { racked } from './models-rack.mjs'
import { families, familyGuns, fireModes, isHandgun, allotment } from './weapon-catalog.mjs'
import { shelves, recipes, configure } from './workshop-items.mjs'
import { contactPanel, contactTabs } from './contact-rack.mjs'

const plates = import.meta.glob('./art/armory/*.webp', { query: '?url', import: 'default', eager: true })
let choice = 0,
  focus = null,
  orientation = 1.79,
  elevation = 0.17,
  zoom = 1,
  selectedGun,
  catalog
function centre() {
  orientation = 1.79
  elevation = 0.17
  zoom = 1
}
const format = (v, d = 0) => v.toLocaleString('fr-FR', { maximumFractionDigits: d })
const change = (v) => (v > 1 ? '+' : '') + format((v - 1) * 100) + ' %'
const qty = (s) => (s.pellets > 1 ? s.damage + ' × ' + s.pellets : String(s.damage))

export function browseFamily(key) {
  if (Object.hasOwn(families, key) || Object.hasOwn(contactTabs, key)) catalog = key
}
export function modAction(p, value) {
  if (/^slot[0-8]$/.test(value)) choice = +value[4]
  else {
    configure(p, value)
    if (/^[0-8][0-7]$/.test(value)) choice = +value[0]
  }
  catalog = weapons[p.weapon].family
  focus = value
}
function button(v, label, active, title, disabled = false) {
  return `<button type="button" data-action="mod-${v}" aria-pressed="${active}"${disabled ? ' disabled' : ''}${title ? ' title="' + title + '"' : ''}>${label}</button>`
}
const line = (label, text, improvement = 0) =>
  `<div><span>${label}</span><b class="${Math.abs(improvement) < 0.001 ? 'stock' : improvement > 0 ? 'plus' : 'minus'}">${text}</b></div>`
const cards = ['Dégâts', 'Coups/min', 'Capacité', 'Portée']
function tabs(family, bench = false) {
  return `<div class="rack-tabs" role="group" aria-label="Familles d’armes">${Object.entries(families)
    .map(
      ([key, title]) =>
        `<button type="button" data-action="${bench ? 'mod-family' : 'rack-'}${key}" aria-pressed="${key === family}">${title}</button>`,
    )
    .concat(
      Object.entries(contactTabs).map(
        ([key, title]) =>
          `<button type="button" data-action="rack-${key}" aria-pressed="${key === family}">${title}</button>`,
      ),
    )
    .join('')}</div>`
}

export function arsenal(p) {
  const current = weapons[p.weapon]
  const key = catalog ?? current.family
  const contact = Object.hasOwn(contactTabs, key) && contactPanel(key, p)
  if (contact)
    return `<div class="rack">
  ${tabs(key)}
  <div class="rack-cards">${contact.rows}</div>
  <p>${contact.note}</p>
  <div class="rack-footer"><button data-action="workshop">Personnaliser · ${current.name}</button><button data-action="close" class="primary">Valider le paquetage</button></div>
 </div>`
  const rows = familyGuns(key)
    .map((id) => {
      const s = tuned(id, p.mods),
        selected = id === p.weapon
      const values = [qty(s), s.rpm, s.mag, s.range + ' m']
      return `<button class="rack-card" data-action="gun-${id}" aria-pressed="${selected}">
      <span class="rack-name">${s.name} <i>${selected ? 'Équipé' : s.code !== standard ? 'Modifié' : 'Série'}</i></span>
      <span class="rack-plate"><img src="${plates['./art/armory/' + id + '.webp']}" alt=""></span>
      <span class="rack-mode">${fireModes[s.mode]} · ${format(s.reload, 2)} s · ${lengthLabel(factoryLength[id])} de série</span>
      <span class="rack-facts">${cards.map((v, i) => `<span><b>${values[i]}</b>${v}</span>`).join('')}</span>
    </button>`
    })
    .join('')
  return `<div class="rack">
  ${tabs(key)}
  <div class="rack-cards">${rows}</div>
  <p>Choisissez une arme pour l’équiper. Les aperçus montrent les modèles de série. Les valeurs tiennent compte de vos accessoires.</p>
  <div class="rack-footer"><button data-action="workshop">Personnaliser · ${current.name}</button><button data-action="close" class="primary">Valider le paquetage</button></div>
 </div>`
}

function partName(s, k, j) {
  if (k === 0 && j === 0 && racked(s)) return 'Hausse et guidon'
  if (k === 0 && j === 0)
    return s.family === 'precision'
      ? 'Série 3,2×'
      : s.family === 'marksman'
        ? 'Prisme 1,76×'
        : isHandgun(s)
          ? 'Mini reflex'
          : 'Point rouge'
  if (k === 3 && isHandgun(s))
    return ['Série', 'Rainurée', 'Allégée', 'Lestée', 'Texturée', 'Souple'][j]
  return shelves[k][1][j][0]
}

export function workshop(p) {
  const s = tuned(p.weapon, p.mods),
    stock = tuned(p.weapon)
  if (selectedGun !== p.weapon) {
    centre()
    selectedGun = p.weapon
  }
  const names = shelves.map(([name], k) => (k === 3 && isHandgun(s) ? 'Dosseret' : name))
  const available = shelves[choice][1]
  const current = available[s.parts[choice]]
  return `<div class="bench-root">
  ${tabs(s.family, true)}
  <div class="bench"><div class="bench-left">
  <div class="bench-models" role="group" aria-label="Armes">${familyGuns(s.family)
    .map((id) => button(id, weapons[id].name, p.weapon === id))
    .join('')}</div>
  <div id="bench-view" role="group" aria-label="Aperçu de l’arme"><span>Aperçu en cours…</span></div>
  <div class="bench-tools"><span><b id="bench-length" aria-live="polite"></b>Glisser pour tourner</span>
   <button id="bench-minus" aria-label="Réduire">−</button><button id="bench-centre">Recentrer</button><button id="bench-plus" aria-label="Agrandir">+</button></div>
  <div class="bench-values">
  ${line('Dégâts', qty(s))}
  ${line('Cadence', s.rpm + ' c/min')}
  ${line('Capacité', s.mag + ' coups', s.mag - stock.mag)}
  ${line('Rechargement', format(s.reload, 2) + ' s', stock.reload - s.reload)}
  ${line('Portée', s.range + ' m', s.range - stock.range)}
  ${line('Optique', '×' + format(s.zoom, 2))}
  ${line('Mise en joue', change(s.ads / stock.ads), s.ads - stock.ads)}
  ${line('Recul', change(s.kick / stock.kick), stock.kick - s.kick)}
  ${line('Rayon sonore', format(52 * s.radius, 1) + ' m', 1 - s.radius)}
  ${line('Alerte', format(s.noise, 1) + ' s', 6 - s.noise)}
  ${line('Fatigue', change(s.fatigue / stock.fatigue), stock.fatigue - s.fatigue)}
  ${line('Écart au jugé', change(s.hip / stock.hip), stock.hip - s.hip)}
  </div>
  <p>${fireModes[s.mode]} · ${allotment(s.id)} coups au départ classique. Écarts par rapport au modèle de série.</p>
  </div><div class="bench-right">
  <div class="bench-parts" role="group" aria-label="Emplacements">
   ${names.map((name, k) => button('slot' + k, `<small>${name}</small><strong>${partName(s, k, s.parts[k])}</strong>`, choice === k)).join('')}
  </div>
  <section>
   <h3>${names[choice]}</h3>
   <div class="bench-items" role="group" aria-label="${names[choice]}">
    ${available
      .map(([, info], i) => {
        const allowed = compatible(s.id, choice, i)
        return button(
          String(choice) + i,
          partName(s, choice, i),
          i === s.parts[choice],
          allowed ? info : 'Incompatible avec cette arme',
          !allowed,
        )
      })
      .join('')}
   </div>
   <p role="status">${choice === 0 && s.optic === 0 ? 'Optique d’origine · Grossissement ×' + format(s.zoom, 2) + '.' : current[1]}</p>
  </section>
  <div><h3>Configurations</h3><div class="bench-sets">${Object.entries(recipes)
    .map(([v, [label]]) => {
      const temp = { weapon: s.id }
      configure(temp, v)
      return button(v, label, tuned(s.id, temp.mods).code === s.code)
    })
    .join('')}</div></div>
  <div class="bench-actions">
   <button data-action="plans">Mes configurations · ${p.plans?.[p.weapon]?.filter(Boolean).length || 0}/3</button>
   <button data-action="range">Essayer au stand</button>
  </div>
  <button data-action="arsenal" class="primary">Équipé · Retour à l’armurerie</button>
 </div></div></div>`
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
    const mm = view.install(host, tuned(p.weapon, p.mods))
    const measurement = document.getElementById('bench-length')
    if (measurement) {
      const diff = mm - factoryLength[p.weapon]
      measurement.textContent =
        lengthLabel(mm) + (diff ? ' (' + (diff > 0 ? '+' : '') + diff + ' mm)' : '') + ' · '
      measurement.title = 'Longueur équipée, variation par rapport à la série'
    }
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

const escapeName = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
function summary(s) {
  return [0, 1, 5, 6]
    .map((k) => partName(s, k, s.parts[k]))
    .filter((v) => v !== 'Standard')
    .join(' · ')
}

// The text field belongs to its slot. Renaming never overwrites the
// stored attachments with the ones currently on the bench.
export function planPanel(p) {
  const spec = tuned(p.weapon, p.mods)
  return `<div class="bench-root plans">
    <div><h3>${spec.name}  /  Équipé</h3>
    <p>${summary(spec)} · ${spec.mag} coups · ${spec.range} m</p></div>
    <div class="plan-grid">${planSlots
      .map((i) => {
        const row = p.plans?.[p.weapon]?.[i]
        const saved = row && tuned(spec.id, { [spec.id]: row.code })
        const same = row && row.code === spec.code
        return `<section class="plan-slot" data-match="${!!same}">
        <label for="plan-${i}">0${i + 1}  /  ${same ? 'Équipé' : row ? 'Enregistré' : 'Libre'}</label>
        <input type="text" id="plan-${i}" maxlength="${planLimit}" autocomplete="off" value="${escapeName(row?.name || '')}" placeholder="Nom de la configuration">
        <p>${saved ? summary(saved) + ' · ' + saved.mag + ' coups · ' + saved.range + ' m' : 'Donnez un nom aux réglages de l’arme équipée.'}</p>
        ${
          saved
            ? `<details><summary>Voir les neuf réglages</summary>${saved.parts
                .map(
                  (j, k) =>
                    `<div><span>${k === 3 && isHandgun(spec) ? 'Dosseret' : shelves[k][0]}</span><b>${partName(saved, k, j)}</b></div>`,
                )
                .join('')}</details>`
            : ''
        }
        ${
          saved
            ? `<div class="bench-actions">
          <button data-action="plan-load${i}" ${same ? 'disabled' : ''}>Équiper</button>
          <button data-action="plan-rename${i}">Renommer</button></div>
          <details><summary>Modifier la sauvegarde</summary>
          <button data-action="plan-save${i}">Remplacer par l’arme équipée</button>
          <button data-action="plan-remove${i}">Supprimer la configuration</button></details>`
            : `<button data-action="plan-save${i}">Enregistrer l’arme équipée</button>`
        }
      </section>`
      })
      .join('')}</div>
    <p id="plan-result" role="status">Trois emplacements par arme, conservés dans le profil de ce navigateur.</p>
    <div class="bench-actions"><button data-action="workshop">Retour à l’atelier</button><button class="primary" data-action="range">Essayer au stand</button></div>
  </div>`
}
