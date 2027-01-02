// Armes de contact. Toutes les valeurs de jeu sont ici, lues par le serveur
// comme par l'armurerie. `contact` est la fraction du geste où le coup porte ;
// `facing` le cosinus minimal entre le regard et la cible ; `wake` la distance
// à laquelle le geste réveille un corps dans la soute.
const spec = (id, name, note, v) =>
  Object.freeze({
    id,
    name,
    note,
    hands: 1,
    targets: 1,
    facing: 0.4,
    stamina: 0,
    push: 0,
    stagger: false,
    stealth: 1,
    reveal: 2.2,
    wake: 4.2,
    noise: 0,
    motion: 'slash',
    ...v,
  })

const list = [
  // Le geste historique : immédiat, sans coût, avec l'arme tenue en main.
  spec('crosse', 'Coup de crosse', 'Avec l’arme en main. Porte aussitôt, sans effort.', {
    damage: 55, reach: 2.5, time: 0.56, contact: 0, cover: 55, motion: 'gun',
  }),
  spec('couteau', 'Couteau de combat', 'Discret et rapide. Redoutable sur un corps qui vous tourne le dos.', {
    damage: 42, reach: 2.05, time: 0.36, contact: 0.3, facing: 0.6, cover: 12, stamina: 3,
    stealth: 2.5, reveal: 0.7, wake: 1.7, motion: 'stab',
  }),
  spec('machette', 'Machette', 'Coupe large, deux corps d’un même geste.', {
    damage: 58, reach: 2.45, time: 0.54, contact: 0.36, targets: 2, facing: 0.3, cover: 28, stamina: 7,
    reveal: 1.6, wake: 3.2,
  }),
  spec('batte', 'Batte', 'Repousse et fait chanceler deux adversaires.', {
    damage: 52, reach: 2.65, time: 0.6, contact: 0.4, targets: 2, facing: 0.25, cover: 40, stamina: 8,
    push: 3.6, stagger: true, noise: 0.24, hands: 2, motion: 'swing',
  }),
  spec('marteau', 'Marteau de charpentier', 'Court et lourd. Interrompt une attaque.', {
    damage: 64, reach: 2.1, time: 0.5, contact: 0.42, facing: 0.5, cover: 62, stamina: 7, push: 1.4,
    stagger: true, noise: 0.2, motion: 'chop',
  }),
  spec('biche', 'Pied-de-biche', 'Ouvre vite les cloisons et les barricades.', {
    damage: 50, reach: 2.5, time: 0.58, contact: 0.4, cover: 120, stamina: 7, noise: 0.24, motion: 'chop',
  }),
  spec('hachette', 'Hachette', 'Gros dégâts de près, bonne contre le bois.', {
    damage: 72, reach: 2.2, time: 0.62, contact: 0.42, facing: 0.45, cover: 70, stamina: 8,
    reveal: 1.8, wake: 3.6, motion: 'chop',
  }),
  spec('hache', 'Hache de pompier', 'Lente et longue. Deux corps, une porte.', {
    damage: 105, reach: 2.75, time: 0.96, contact: 0.47, targets: 2, facing: 0.35, cover: 130, stamina: 14,
    push: 2, noise: 0.26, hands: 2, motion: 'heavy',
  }),
  spec('masse', 'Masse de démolition', 'Abat presque tout. Bruyante, épuisante.', {
    damage: 130, reach: 2.6, time: 1.2, contact: 0.52, targets: 2, facing: 0.3, cover: 200, stamina: 18,
    push: 5, stagger: true, noise: 0.5, hands: 2, motion: 'heavy',
  }),
  spec('sabre', 'Sabre d’abordage', 'Grande allonge, trois corps. Inutile sur une cloison.', {
    damage: 66, reach: 2.95, time: 0.66, contact: 0.36, targets: 3, facing: 0.2, cover: 14, stamina: 10,
    reveal: 1.6, wake: 3.2,
  }),
]
export const blades = Object.freeze(Object.fromEntries(list.map((b) => [b.id, b])))
export const bladeIds = Object.freeze(list.map((b) => b.id))
export const defaultBlade = 'crosse'
export const readBlade = (v) => (typeof v === 'string' && Object.hasOwn(blades, v) ? v : defaultBlade)
export const bladeOf = (p) => blades[readBlade(p?.blade)]
// Un souffle insuffisant allonge le geste. La valeur reste avec le joueur
// pour que l'animation du client suive exactement le rythme du serveur.
export const tired = 1.45
export const swingTime = (p) => bladeOf(p).time * (p?.swing === tired ? tired : 1)
