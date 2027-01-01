import { legacyDoors } from './yard-memory.mjs'
import { readProgress } from './careers.mjs'
export const facilities = {
  power: ['Groupe électrogène', 110, 'Alimente un poste supplémentaire par niveau.'],
  lab: ['Laboratoire NEX-13', 130, 'Un soin de terrain supplémentaire au départ.'],
  garage: ['Atelier mécanique', 90, 'Un plein et une réparation gratuits par sortie.'],
  arsenal: ['Armurerie renforcée', 125, 'Un chargeur supplémentaire en réserve.'],
}
export const staff = {
  medic: ['Aïcha · Médecin', 'lab', 'Les soins retirent 15 points d’infection de plus.'],
  mechanic: ['Yanis · Mécanicien', 'garage', 'Le carburant dure 50 % plus longtemps.'],
  quartermaster: ['Lina · Intendante', 'arsenal', 'Quatre pièces pour construire ou fabriquer un leurre.'],
}

export function readBase(raw) {
  const b = { power: Number.isInteger(raw?.power) ? Math.max(0, Math.min(3, raw.power)) : 0 }
  let available = b.power
  for (const k of ['lab', 'garage', 'arsenal']) {
    b[k] = raw?.[k] === true && available > 0
    if (b[k]) --available
  }
  b.hires = Array.isArray(raw?.hires)
    ? [
        ...new Set(
          raw.hires.filter((k) => typeof k === 'string' && Object.hasOwn(staff, k) && b[staff[k][1]]),
        ),
      ]
    : []
  b.duty = b.hires.includes(raw?.duty) ? raw.duty : null
  b.request =
    typeof raw?.request === 'string' &&
    Object.hasOwn(staff, raw.request) &&
    b[staff[raw.request][1]] &&
    !b.hires.includes(raw.request)
      ? raw.request
      : null
  if (raw?.entrances) b.entrances = legacyDoors(raw.entrances)
  readProgress(b, raw)
  return b
}
export function freePower(b) {
  return b.power - Number(b.garage) - Number(b.lab) - Number(b.arsenal)
}
export function buildBase(p, id) {
  const b = p.base
  if (!Object.hasOwn(facilities, id) || p.credits < facilities[id][1]) return false
  if (id === 'power') {
    if (b.power >= 3) return false
    b.power++
  } else {
    if (b[id] || freePower(b) <= 0) return false
    b[id] = true
  }
  p.credits -= facilities[id][1]
  return true
}
export function assign(p, id) {
  if (!Object.hasOwn(staff, id) || !p.base[staff[id][1]]) return false
  if (!p.base.hires.includes(id)) {
    if (p.credits < 85) return false
    p.credits -= 85
    p.base.hires.push(id)
  }
  if (p.base.request === id) p.base.request = null
  p.base.duty = id
  return true
}
export function basePanel(p, button, balance) {
  const b = p.base
  return (
    `<div class="row"><b>Énergie disponible · ${freePower(b)} / ${b.power}</b>${balance(p.credits)}</div>
  <p>Construisez un niveau de générateur par poste. Les installations sont permanentes. Un seul spécialiste peut assurer la permanence à chaque sortie solo standard.</p>` +
    Object.entries(facilities)
      .map(([id, [label, cost, desc]]) => {
        const generator = id === 'power',
          done = generator ? b.power === 3 : b[id]
        const text = done ? 'En service' : !generator && !freePower(b) ? 'Énergie requise' : balance(cost)
        return `<div class="row"><div><b>${label}${generator ? ' · ' + b.power + '/3' : ''}</b><p>${desc}</p></div>${button('buildbase-' + id, text, 'secondary', done || (!generator && !freePower(b)) || cost > p.credits)}</div>`
      })
      .join('') +
    '<h3>Personnel de garde</h3>' +
    Object.entries(staff)
      .map(([id, [name, need, effect]]) => {
        const hired = b.hires.includes(id),
          active = b.duty === id
        return `<div class="row"><div><b>${name} · ${b.training[id]}/6</b><p>${effect}</p></div>${button('duty-' + id, active ? 'De garde' : !b[need] ? facilities[need][0] : hired ? 'Affecter' : balance(85), 'secondary', active || !b[need] || (!hired && p.credits < 85))}</div>`
      })
      .join('') +
    button('base', 'Retour au refuge')
  )
}
