import { compatible, compress, limits, readMods, selectGun, tuned, weapons } from './armory.mjs'
import { familyGuns, families } from './weapon-catalog.mjs'

// A row per slot in the on-disk configuration. Choice zero is factory issue.
export const shelves = [
  [
    'Optique',
    [
      ['Point rouge', 'Réticule central. Grossissement de série.'],
      ['Prisme', 'Grossissement ×1,76. Acquisition ralentie.'],
      ['Anneau', 'Champ large. Acquisition accélérée.'],
      ['Lunette 2,4×', 'Instrument à réticule gradué pour la moyenne distance.'],
      ['Reflex 1,16×', 'Fenêtre ouverte et acquisition rapide.'],
      ['Lunette 4×', 'Objectif large et graduations de hausse. Visée plus lente.'],
      ['Lunette 6×', 'Fort grossissement. Acquisition très lente en mouvement.'],
      ['Hausse et guidon', 'Organes mécaniques, mise en joue rapide et champ large.'],
    ],
  ],
  [
    'Bouche',
    [
      ['Standard', 'Son et portée de série.'],
      ['Silencieux', 'Alerte réduite et éclair atténué. Portée réduite de 17 %.'],
      ['Frein', 'Recul réduit, bruit accru. Resserre la gerbe des fusils à pompe.'],
      ['Cache-flamme', 'Éclair fortement atténué. Réduit légèrement la durée de l’alerte.'],
      ['Silencieux court', 'Moins discret que le modèle long mais conserve davantage de portée.'],
      ['Compensateur', 'Stabilise le tir, au prix d’une signature sonore plus forte.'],
      ['Embout serré', 'Gerbe plus étroite et recul légèrement réduit. Alerte accrue.'],
    ],
  ],
  [
    'Alimentation',
    [
      ['Standard', 'Capacité de série. Les autres chargeurs redistribuent la dotation initiale.'],
      ['Courte', 'Moins de coups, rechargement et visée plus rapides.'],
      ['Étendue', 'Plus de coups, rechargement et visée plus lents.'],
      ['Prise rapide', 'Même capacité, rechargement plus rapide. Le poids augmente la fatigue.'],
      ['Polymère', 'Réduit légèrement la capacité et la fatigue en course.'],
    ],
  ],
  [
    'Crosse',
    [
      ['Standard', 'Équilibre de série.'],
      ['Appui', 'Recul réduit. La visée ralentit et la fatigue augmente.'],
      ['Légère', 'Visée plus rapide et course moins fatigante. Recul accru.'],
      ['Busc réglable', 'Appui stable, dispersion réduite. Acquisition plus lente.'],
      ['Pleine', 'Masse supplémentaire, plus de contrôle en tir soutenu.'],
      ['Amortisseur', 'Mise en joue plus rapide, dispersion légèrement accrue.'],
    ],
  ],
  [
    'Finition',
    [
      ['Série', 'Finition d’origine. La couleur ne modifie pas les performances.'],
      ['Pinède', 'Olive mat.'],
      ['Schiste', 'Gris bleuté.'],
      ['Glacier', 'Blanc cassé.'],
      ['Sable', 'Ocre des carrières.'],
      ['Anthracite', 'Poudre noire satinée.'],
      ['Oxyde', 'Brun rouge.'],
    ],
  ],
  [
    'Poignée',
    [
      ['Standard', 'Garde-main de série.'],
      ['Verticale', 'Réduit le recul et la dispersion au jugé. Visée plus lente.'],
      ['Inclinée', 'Acquisition plus rapide et meilleure tenue en mouvement.'],
      ['Butée', 'Limite la dispersion et réduit le coût du sprint.'],
      [
        'Bipied',
        'Rester immobile en visée pour réduire tremblements et dispersion. Plus encombrant en marche.',
      ],
      ['Sangle tissée', 'Prise légère, meilleure visée à la hanche.'],
      ['Manchon', 'Contrôle du recul et de la gerbe. Acquisition légèrement ralentie.'],
    ],
  ],
  [
    'Équipement',
    [
      ['Standard', 'Lampe de service.'],
      ['Laser rouge', 'Point visible au jugé et dispersion réduite.'],
      ['Laser vert', 'Point vert à fort contraste. Meilleure précision au jugé.'],
      ['Lampe large', 'Faisceau large pour le combat en intérieur. Utilisez la touche Lampe.'],
      ['Lampe longue', 'Faisceau étroit de 68 m. Utilisez la touche Lampe.'],
      ['Laser + lampe', 'Pointeur rouge et éclairage renforcé. Acquisition ralentie.'],
      ['Laser latéral', 'Point bleu et dispersion très réduite au jugé. Module plus lourd.'],
    ],
  ],
  [
    'Montage',
    [
      ['Standard', 'Embase de série.'],
      ['Pontet haut', 'Acquisition accélérée, recul légèrement accru.'],
      ['Verrou rapide', 'Relève plus rapide, maintien légèrement réduit.'],
      ['Double bride', 'Meilleure tenue du réticule en rafale, visée plus lente.'],
      ['Monobloc', 'Rigidité accrue et recul réduit. Poids supplémentaire.'],
    ],
  ],
  [
    'Canon',
    [
      ['Standard', 'Portée et pénétration de série.'],
      ['Court', 'Maniable en sprint, au prix de la portée et de la pénétration.'],
      ['Long', 'Plus de portée et de pénétration. Acquisition ralentie.'],
      ['Cannelé', 'Allège l’arme et accélère la mise en joue. Recul légèrement accru.'],
      ['Lourd', 'Tir stable et pénétration accrue. Le poids sollicite l’endurance.'],
    ],
  ],
]

export const recipes = {
  origine: ['Série', '000000000'],
  discretion: ['Infiltration', '210215221'],
  tenue: ['Défense', '122124433'],
  raid: ['Assaut', '403232512'],
  distance: ['Distance', '562304634'],
}

export function configure(p, value) {
  const id = selectGun(p.weapon)
  const mods = readMods(p.mods)
  if (Object.hasOwn(weapons, value)) p.weapon = value
  else if (value.startsWith('family') && Object.hasOwn(families, value.slice(6))) {
    const list = familyGuns(value.slice(6))
    if (!list.includes(p.weapon)) p.weapon = list[0]
  } else {
    const next = [...tuned(id, mods).parts]
    if (Object.hasOwn(recipes, value)) {
      const code = recipes[value][1]
      for (let i = 0; i < limits.length; i++) next[i] = compatible(id, i, +code[i]) ? +code[i] : 0
    } else if (/^[0-8][0-7]$/.test(value) && compatible(id, +value[0], +value[1])) {
      next[+value[0]] = +value[1]
    } else return
    mods[id] = compress(next.join(''))
  }
  p.mods = readMods(mods)
}
