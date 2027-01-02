import { bladeIds, blades } from './blade-catalog.mjs'
import { grenadeIds, grenades, issued } from './throwable-catalog.mjs'

// Deux rayons de plus dans l'armurerie. Les vignettes sont rendues depuis les
// modèles du jeu par scripts/render-contact.mjs.
// Hors de Vite (tests), import.meta.env n'existe pas : cartes sans image.
const plates = import.meta.env
  ? import.meta.glob('./art/contact/*.webp', { query: '?url', import: 'default', eager: true })
  : {}
export const contactTabs = { lames: 'Armes blanches', engins: 'Grenades' }
const format = (v, d = 2) => v.toLocaleString('fr-FR', { maximumFractionDigits: d })
const facts = (rows) =>
  `<span class="rack-facts">${rows.map(([value, label]) => `<span><b>${value}</b>${label}</span>`).join('')}</span>`
const card = (action, id, name, selected, note, rows) => {
  const plate = plates['./art/contact/' + id + '.webp']
  return `<button class="rack-card" data-action="${action}-${id}" aria-pressed="${selected}">
      <span class="rack-name">${name} <i>${selected ? 'Équipé' : 'Série'}</i></span>
      <span class="rack-plate">${plate ? `<img src="${plate}" alt="">` : ''}</span>
      <span class="rack-mode">${note}</span>
      ${facts(rows)}
    </button>`
}
export const loudness = (b) =>
  b.noise >= 0.4 ? 'Fort' : b.noise ? 'Moyen' : b.wake < 2 ? 'Discret' : b.contact ? 'Faible' : 'Moyen'
const effect = {
  frag: (k) => [[k.damage, 'Dégâts'], [format(k.radius) + ' m', 'Éclats']],
  incendiaire: () => [['5', 'Foyers'], ['13 s', 'Durée']],
  fumigene: (k) => [[format(k.radius) + ' m', 'Rayon'], ['15 s', 'Durée']],
  aveuglante: (k) => [[format(k.daze) + ' s', 'Étourdi'], [k.radius + ' m', 'Portée']],
  balise: (k) => [[k.lure + ' s', 'Durée'], [k.radius + ' m', 'Attrait']],
}
export function contactPanel(key, p) {
  if (key === 'lames')
    return {
      rows: bladeIds
        .map((id) => {
          const b = blades[id]
          return card('blade', id, b.name, p.blade === id, b.note, [
            [b.damage, 'Dégâts'],
            [format(b.reach) + ' m', 'Allonge'],
            [format(b.time) + ' s', 'Geste'],
            [b.targets, 'Corps'],
            [b.cover, 'Cloison'],
            [loudness(b), 'Bruit'],
          ])
        })
        .join(''),
      note: 'Un seul choix, dégainé avec la touche de corps à corps. Les lames et les masses coûtent du souffle ; à bout de souffle, le geste ralentit.',
    }
  const stock = issued(p.mode)
  return {
    rows: grenadeIds
      .map((id) => {
        const k = grenades[id]
        return card('throw', id, k.name, p.grenade === id, k.note, effect[id](k))
      })
      .join(''),
    note: `${stock ? stock + ' engins au départ' : 'Aucun engin au départ dans ce mode'}, trois au plus. Certaines caisses de munitions en contiennent un du même type. Lancer interdit dans la cabine.`,
  }
}
