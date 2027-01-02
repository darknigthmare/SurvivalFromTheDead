import { bladeIds, scrapBlades } from './blade-catalog.mjs'
import { grenadeIds } from './throwable-catalog.mjs'
import { gunIds, weapons } from './weapon-catalog.mjs'

// Ce que l'on trouve hors des caisses. Chaque lieu est une petite scène : son
// mobilier, ses places et ce qu'on peut raisonnablement y avoir laissé.
// `skins` : apparence posée au sol → objet du sac ou de la trousse.
const skin = (id, name, key, n = 1) => Object.freeze({ id, name, key, n })
export const skins = Object.freeze(
  Object.fromEntries(
    [
      skin('conserve', 'Conserve', 'food'),
      skin('biscuits', 'Biscuits secs', 'food'),
      skin('pain', 'Pain emballé', 'food'),
      skin('fruits', 'Oranges', 'food'),
      skin('soupe', 'Soupe en brique', 'food'),
      skin('bouteille', 'Bouteille d’eau', 'water'),
      skin('gourde', 'Gourde', 'water'),
      skin('trousse', 'Trousse de soins', 'medkit'),
      skin('bandage', 'Bandage', 'bandage'),
      skin('alcool', 'Alcool à brûler', 'alcohol'),
      skin('antidote', 'Seringue d’antidote', 'doses'),
      skin('comprimes', 'Comprimés', 'tablets'),
      skin('cartouches', 'Boîte de cartouches', 'ammo', 14),
      skin('chargeurs', 'Chargeurs garnis', 'ammo', 24),
      skin('plaque', 'Plaque de protection', 'armor'),
      skin('pieces', 'Pièces mécaniques', 'parts'),
      skin('visserie', 'Boîte de visserie', 'parts', 2),
      skin('planches', 'Planches', 'wood'),
      skin('ruban', 'Ruban adhésif', 'tape'),
      skin('chiffons', 'Chiffons', 'cloth', 2),
      skin('fusee', 'Fusée éclairante', 'flare'),
      skin('fusees', 'Étui de fusées', 'flare', 2),
    ].map((s) => [s.id, s]),
  ),
)

// Une place : position dans la scène (x le long du mur, z vers la rue), hauteur
// du plan, puis ce qui peut s'y trouver. `*arme` et `*piece` tirent plus loin.
const scene = (id, name, slots, extra = {}) =>
  Object.freeze({ id, name, slots: slots.map(([x, y, z, pool]) => ({ x, y, z, pool: pool.split(' ') })), ...extra })
export const scenes = Object.freeze(
  Object.fromEntries(
    [
      scene('secours', 'Point de soins', [
        [-0.42, 0.455, 0.02, 'trousse bandage bandage'],
        [0.02, 0.455, 0.05, 'bandage alcool antidote comprimes'],
        [0.5, 0.012, 0.3, 'chiffons bouteille bandage'],
      ]),
      scene('barrage', 'Barrage abandonné', [
        [-0.5, 0.49, -0.02, 'cartouches chargeurs *piece'],
        [0.15, 0.012, 0.42, '*arme cartouches chargeurs'],
        [0.62, 0.012, 0.36, '*engin fusee plaque cartouches'],
      ]),
      scene('bivouac', 'Bivouac', [
        [-0.56, 0.012, 0.36, 'conserve conserve soupe'],
        [-0.14, 0.012, 0.44, 'gourde bouteille fusee'],
        [0.5, 0.15, 0.06, 'chiffons ruban surin *arme'],
      ]),
      scene('chantier', 'Coin de chantier', [
        [-0.45, 0.62, 0.0, 'visserie pieces ruban'],
        [0.25, 0.62, 0.02, 'ruban *outil pieces'],
        [0.62, 0.012, 0.34, 'planches planches *outil'],
      ]),
      scene('etal', 'Étal renversé', [
        [-0.46, 0.34, 0.05, 'fruits fruits pain'],
        [0.06, 0.34, 0.05, 'conserve biscuits pain soupe'],
        [0.56, 0.012, 0.32, 'bouteille bouteille biscuits'],
      ]),
      scene('bagages', 'Bagages laissés', [
        [-0.36, 0.3, 0.02, 'chiffons biscuits comprimes'],
        [0.24, 0.012, 0.36, 'bouteille biscuits chiffons'],
        [0.6, 0.012, 0.28, 'fusee *poche alcool'],
      ]),
      scene('depannage', 'Dépannage', [
        [-0.44, 0.012, 0.3, 'fusees fusee pieces'],
        [0.06, 0.25, 0.06, 'pieces ruban cle'],
        [0.56, 0.012, 0.3, 'bouteille alcool chiffons'],
      ]),
      scene('cache', 'Cache d’armes', [
        [-0.34, 0.31, 0.03, '*arme'],
        [0.38, 0.31, 0.06, '*piece *piece chargeurs'],
        [0.64, 0.012, 0.4, 'cartouches *engin plaque'],
      ]),
      scene('etabli', 'Établi', [
        [-0.52, 0.92, 0.02, 'pieces visserie ruban *piece'],
        [0.5, 0.92, 0.04, '*piece *outil ruban'],
      ], { bench: true }),
    ].map((s) => [s.id, s]),
  ),
)
export const sceneIds = Object.freeze(Object.keys(scenes))

// Par carte, puis selon ce contre quoi la scène s'appuie. Le nombre est un poids.
const mix = (text) => Object.freeze(text.split(' ').flatMap((t) => Array(+t.split(':')[1] || 1).fill(t.split(':')[0])))
const car = mix('depannage:4 bagages:3 barrage:1')
export const settings = Object.freeze({
  port: { car, wall: mix('chantier:5 bivouac:2 barrage:2 secours:1 cache:1 etal:1') },
  rue: { car, wall: mix('etal:4 secours:2 bivouac:2 bagages:2 barrage:1 chantier:1') },
  barrage: { car, wall: mix('barrage:4 secours:3 cache:2 bivouac:1 bagages:1') },
  gare: { car, wall: mix('bagages:5 etal:2 secours:2 bivouac:1 barrage:1') },
  alpage: { car, wall: mix('bivouac:4 chantier:3 secours:1 etal:1 cache:1') },
})
export function settingOf(g) {
  if (g.phase === 'ground' || g.phase === 'heights') return settings.port
  if (g.phase === 'alps') return settings.alpage
  if (g.phase === 'paris') return g.paris?.below ? settings.gare : g.paris?.river ? settings.barrage : settings.rue
  if (g.phase === 'tokyo') return g.tokyo?.ward ? settings.rue : settings.gare
  return settings.rue
}

// Les armes longues et précises restent rares : on trouve surtout de quoi tenir.
const share = { pistol: 7, revolver: 6, scatter: 5, twin: 5, pdw: 4, lever: 3, assault: 3, burst: 2, marksman: 2, crossbow: 2, precision: 1, support: 1 }
export const arsenal = Object.freeze(gunIds.flatMap((id) => Array(share[weapons[id].family]).fill(id)))
export const pocketArms = Object.freeze(gunIds.filter((id) => ['pistol', 'revolver'].includes(weapons[id].family)))
export const tools = Object.freeze(['cle', 'pelle', 'marteau', 'biche', 'hachette', 'planche'])
export const foundBlades = Object.freeze([...bladeIds.slice(1), ...scrapBlades])
export const foundThrows = grenadeIds
// Rangs d'accessoires posés dans le monde : optique, bouche, chargeur, crosse,
// poignée, module, montage et canon. La finition se choisit, elle ne se trouve pas.
export const foundParts = Object.freeze([
  [0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [0, 7], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [2, 2], [2, 2], [2, 3],
  [3, 1], [3, 2], [3, 3], [5, 1], [5, 2], [5, 4], [5, 6], [6, 1], [6, 2], [6, 3], [6, 5], [7, 3], [8, 1], [8, 2], [8, 4],
])
