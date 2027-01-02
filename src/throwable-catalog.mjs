import { smoke } from './senses.mjs'

// Cinq engins. `fuse` court dès que la main s'ouvre ; `impact` les fait
// partir au premier choc, `settle` quand ils s'immobilisent.
const kind = (id, name, short, note, v) => Object.freeze({ id, name, short, note, ...v })
const list = [
  kind('frag', 'Grenade à fragmentation', 'FRAG', 'Éclats sur 8,5 m, arrêtés par les murs. Vous blesse aussi.', {
    fuse: 2.6, radius: 8.5, damage: 210, self: 95, cover: 170, blast: 4.6,
  }),
  kind('incendiaire', 'Bouteille incendiaire', 'FEU', 'Se brise au premier choc. Cinq foyers, la pluie les étouffe.', {
    fuse: 4, impact: true, radius: 2.9,
  }),
  kind('fumigene', 'Pot fumigène', 'FUMÉE', 'Coupe le regard des infectés et des rivaux pendant 15 s. Aucun dégât.', {
    fuse: 1.5, radius: smoke.radius,
  }),
  kind('aveuglante', 'Grenade aveuglante', 'ÉCLAT', 'Étourdit sur 11 m ceux qui la voient. Vous compris.', {
    fuse: 1.6, radius: 11, daze: 4.6,
  }),
  kind('balise', 'Balise sonore', 'BALISE', 'Attire la horde pendant 12 s. Un seul leurre à la fois.', {
    fuse: 3, settle: true, radius: 32, lure: 12,
  }),
]
export const grenades = Object.freeze(Object.fromEntries(list.map((k) => [k.id, k])))
export const grenadeIds = Object.freeze(list.map((k) => k.id))
// La fusée se tient comme un engin mais se prend dans le sac : elle ne remplace
// jamais celui de la sacoche. `rise` : inclinaison du regard qui la fait monter.
export const flare = kind('fusee', 'Fusée éclairante', 'FUSÉE', 'Au sol, elle éclaire et attire. Vers le ciel, elle éclaire le quartier.', {
  fuse: 4.5, settle: true, radius: 30, lure: 22, rise: 0.6, sky: 30, top: 46,
})
export const engins = Object.freeze({ ...grenades, [flare.id]: flare })
export const defaultGrenade = 'frag'
export const readGrenade = (v) => (typeof v === 'string' && Object.hasOwn(grenades, v) ? v : defaultGrenade)
export const pouch = 3
export const issued = (mode) => (['hardcore', 'infected', 'zero'].includes(mode) ? 0 : 2)
export const throwTime = 0.72
export const release = 0.44
