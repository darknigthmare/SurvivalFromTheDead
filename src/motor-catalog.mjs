import { M } from './forge.mjs'

// Plus de cent types de véhicules réels, décrits par leurs cotes et leurs
// modules. Silhouettes génériques : aucune marque, aucun logo, aucun dessin
// de constructeur. [L, l, H, empattement] en mètres.
//
// `where` : Europe eu, Amérique du Nord na, Amérique du Sud sa, Japon jp,
// Asie as, Afrique af, Proche-Orient me, Océanie oc, partout w.
// `use` : rue, route, port, chantier, champ, piste, secours, militaire.
const P = {
  // Parc réel : blanc, gris, noir et argent dominent, puis bleu et rouge sombres.
  common: [0x8d9193, 0xe3e4e1, 0x1f2225, 0x56595c, 0x263a55, 0x64201d, 0xb5b8b8, 0xdcdcd6, 0x33373b, 0x74787a, 0x15181b, 0x7f7a6c],
  bright: [0x8e2419, 0x25527e, 0xe2e1da, 0x1e2124, 0xa8acae, 0xc8952b, 0x2d5444],
  dark: [0x1f2226, 0x30343a, 0x4a2023, 0x22344a],
  pastel: [0xbcd0c4, 0xe6d6b0, 0xa9c3d4, 0xd9a89b, 0xe8e4d6],
  work: [0xe2e1dc, 0xe2e1dc, 0xcfc9ba, 0x8fa2b0, 0xb9a06a],
  white: [0xe8e7e2],
  taxi: [0xe0a31a],
  black: [0x1b1d20],
  red: [0xa3241b],
  site: [0xd99a1c, 0xe0a826, 0xcf7420],
  farm: [0x3f6b35, 0xa52d20, 0x2d5c8a],
  olive: [0x565c41, 0x6d6a4c, 0x7f7350],
  sand: [0xb29a6c, 0x9d8a63],
  truck: [0xe2e1dc, 0x2a5078, 0x8e2a21, 0xd9dad6, 0x62686d, 0x365a42],
  transit: [0xdedfda, 0x2c6a80, 0xa83626, 0xd5d3c8],
  waste: [0xdfe0da, 0x3f6b41, 0xe2e1dc, 0xc46a24],
  school: [0xe0991c],
  orange: [0xcf5f1e],
}
const list = []
const add = (build, id, label, [L, W, H, E], where, use, paints, options = {}) =>
  list.push({ id, label, build, L, W, H, E, where: where.split(' '), use: use.split(' '), paints: P[paints], ...options })
const car = (...a) => add('car', ...a)
const van = (...a) => add('van', ...a)
const truck = (...a) => add('truck', ...a)
const semi = (...a) => add('semi', ...a)
const bus = (...a) => add('bus', ...a)
const bike = (...a) => add('bike', ...a)
const light = (...a) => add('light', ...a)
const plant = (...a) => add('plant', ...a)
const trailer = (...a) => add('trailer', ...a)

// Voitures
car('micro', 'Micro-citadine deux places', [2.7, 1.66, 1.55, 1.87], 'eu', 'street', 'bright', { shape: 'city', doors: 2, R: 0.28, form: { cowl: 0.14, front: 0.38, back: 0.9 } })
car('citadine', 'Citadine trois portes', [3.6, 1.64, 1.48, 2.35], 'eu sa af as', 'street', 'common', { shape: 'city', doors: 2, R: 0.28 })
car('citadine-retro', 'Petite citadine rétro', [3.55, 1.63, 1.49, 2.3], 'eu', 'street', 'pastel', { shape: 'city', doors: 2, lamps: 'round', grille: 'none', chrome: true, R: 0.28 })
car('populaire', 'Voiture populaire ancienne', [3.3, 1.52, 1.52, 2.4], 'eu af', 'street', 'pastel', { shape: 'bubble', lamps: 'round', grille: 'wide', bumper: M.steel, rim: 'steel', tyre: 0.14, R: 0.3 })
car('coccinelle', 'Petite arrondie à moteur arrière', [4.05, 1.54, 1.5, 2.4], 'eu na sa', 'street', 'pastel', { shape: 'bubble', doors: 2, lamps: 'round', grille: 'none', bumper: M.chrome, rim: 'steel', tyre: 0.16, flare: 0.055 })
car('polyvalente', 'Polyvalente cinq portes', [4.06, 1.75, 1.45, 2.58], 'w', 'street', 'common', { shape: 'hatch', R: 0.31 })
car('compacte', 'Compacte familiale', [4.28, 1.79, 1.46, 2.64], 'w', 'street', 'common', { shape: 'hatch', R: 0.32, sunroof: true })
car('compacte-sport', 'Compacte sportive', [4.3, 1.82, 1.42, 2.64], 'eu jp oc', 'street', 'bright', { shape: 'hatch', lamps: 'angry', rim: 'sport', R: 0.33, extra: 'wing' })
car('tricorps', 'Berline tricorps économique', [4.35, 1.74, 1.5, 2.6], 'sa af as me', 'street', 'common', { shape: 'sedan', rim: 'steel', R: 0.3 })
car('berline', 'Berline familiale', [4.72, 1.84, 1.44, 2.8], 'w', 'street road', 'common', { shape: 'sedan', R: 0.33 })
car('berline-executive', 'Grande berline', [5.05, 1.9, 1.46, 3.0], 'eu na me as', 'street', 'dark', { shape: 'sedan', grille: 'tall', chrome: true, rim: 'sport', R: 0.35, side: M.chrome })
car('limousine', 'Limousine allongée', [6.2, 1.9, 1.47, 4.1], 'na me eu', 'street', 'black', { shape: 'sedan', grille: 'tall', chrome: true, R: 0.34, form: { cowl: 0.22, front: 0.33, back: 0.78, rear: 0.89 }, panes: [0.22, 0.5, 0.78] })
car('berline-carree', 'Berline anguleuse des années 80', [4.45, 1.69, 1.43, 2.6], 'eu af sa', 'street', 'common', { shape: 'classic', lamps: 'square', bumper: M.black, rim: 'steel', R: 0.3 })
car('full-size', 'Grande berline américaine', [5.4, 1.98, 1.46, 2.92], 'na', 'street road', 'common', { shape: 'sedan', lamps: 'square', bumper: M.chrome, R: 0.34 })
car('classique-50', 'Berline chromée des années 50', [5.1, 1.95, 1.56, 2.95], 'na sa', 'street', 'pastel', { shape: 'classic', lamps: 'round', grille: 'wide', bumper: M.chrome, chrome: true, side: M.chrome, rim: 'steel' })
car('break', 'Break familial', [4.7, 1.82, 1.48, 2.78], 'eu na oc', 'street road', 'common', { shape: 'estate', R: 0.33, extra: 'rack' })
car('break-evacuation', 'Break chargé pour le départ', [4.7, 1.82, 1.48, 2.78], 'eu na oc', 'street road', 'common', { shape: 'estate', R: 0.33, extra: 'bags' })
car('break-coffre', 'Break avec coffre de toit', [4.75, 1.83, 1.5, 2.8], 'eu na', 'street road', 'dark', { shape: 'estate', R: 0.33, extra: 'rack box' })
car('break-bois', 'Break à flancs de bois', [5.2, 1.95, 1.5, 2.95], 'na', 'street road', 'common', { shape: 'estate', lamps: 'square', bumper: M.chrome, stripe: M.wood, extra: 'rack' })
car('coupe', 'Coupé', [4.5, 1.83, 1.37, 2.7], 'w', 'street', 'bright', { shape: 'coupe', doors: 2, rim: 'sport', R: 0.34 })
car('muscle', 'Coupé musclé à bandes', [4.85, 1.92, 1.37, 2.75], 'na oc', 'street road', 'bright', { shape: 'coupe', doors: 2, lamps: 'round', grille: 'wide', rim: 'sport', R: 0.35, tyre: 0.27, stripes: M.black, flare: 0.05 })
car('sportive', 'Sportive à moteur central', [4.5, 1.94, 1.19, 2.65], 'eu na me', 'street', 'bright', { shape: 'sport', doors: 2, lamps: 'angry', grille: 'none', rim: 'sport', R: 0.34, tyre: 0.28, clear: 0.13, tailStyle: 'bar', extra: 'wing', flare: 0.04 })
car('roadster', 'Roadster décapotable', [3.95, 1.72, 1.24, 2.31], 'eu jp na', 'street', 'bright', { shape: 'coupe', doors: 2, open: true, R: 0.31, lamps: 'round', form: { hood: 0.66, belt: 0.69, nose: 0.52 } })
car('cabriolet', 'Cabriolet quatre places', [4.4, 1.8, 1.4, 2.65], 'eu na', 'street', 'common', { shape: 'sedan', doors: 2, open: true, back: true, seat: M.cream, form: { hood: 0.64, belt: 0.65 } })
car('suv-urbain', 'Crossover urbain', [4.2, 1.8, 1.58, 2.6], 'w', 'street', 'common', { shape: 'suv', R: 0.34, trim: M.black, clear: 0.24 })
car('suv', 'SUV familial', [4.65, 1.87, 1.68, 2.72], 'w', 'street road', 'common', { shape: 'suv', R: 0.37, trim: M.black, clear: 0.26, extra: 'rack' })
car('suv-grand', 'Grand SUV', [5.3, 2.04, 1.9, 3.05], 'na me', 'street road', 'dark', { shape: 'suv', R: 0.41, grille: 'tall', chrome: true, clear: 0.28, extra: 'rack' })
car('tout-terrain', 'Tout-terrain cubique', [4.6, 1.93, 1.97, 2.85], 'w', 'street road', 'common', { shape: 'offroad', R: 0.4, lamps: 'round', grille: 'wide', bumper: M.black, trim: M.black, clear: 0.34, extra: 'spare rack' })
car('expedition', 'Tout-terrain d’expédition', [4.9, 1.94, 1.95, 2.85], 'af oc me sa', 'road', 'sand', { shape: 'offroad', R: 0.42, lamps: 'round', bumper: M.black, trim: M.black, clear: 0.36, extra: 'spare bull snorkel tent spots' })
car('jeep', 'Petit 4×4 découvert', [3.9, 1.7, 1.78, 2.4], 'na sa as af', 'road', 'olive', { shape: 'offroad', doors: 2, open: 'roll', R: 0.38, lamps: 'round', grille: 'tall', bumper: M.black, clear: 0.34, extra: 'spare', form: { hood: 0.56, belt: 0.55, nose: 0.53, front: 0.35 } })
car('monospace', 'Monospace compact', [4.45, 1.83, 1.65, 2.75], 'eu as jp', 'street', 'common', { shape: 'mpv', R: 0.32 })
car('monospace-grand', 'Grand monospace', [5.1, 1.98, 1.78, 3.05], 'na eu as', 'street road', 'common', { shape: 'mpv', R: 0.34, extra: 'rack' })
car('kei', 'Cube kei', [3.4, 1.48, 1.78, 2.5], 'jp', 'street', 'pastel', { shape: 'kei', R: 0.27, tyre: 0.16, narrow: true })
car('kei-van', 'Fourgonnette kei', [3.4, 1.48, 1.89, 2.45], 'jp', 'street port', 'white', { shape: 'kei', R: 0.27, tyre: 0.15, narrow: true, rim: 'steel', lamps: 'square', form: { cowl: 0.05, front: 0.16 } })
car('ludospace', 'Ludospace', [4.4, 1.83, 1.82, 2.72], 'eu', 'street', 'common', { shape: 'mpv', R: 0.32, rim: 'steel', form: { back: 0.94, rear: 0.985, hood: 0.56, belt: 0.58 } })
car('fourgonnette', 'Fourgonnette tôlée', [4.3, 1.81, 1.81, 2.7], 'eu af', 'street port', 'work', { shape: 'mpv', R: 0.31, rim: 'steel', blind: 1, form: { back: 0.95, rear: 0.985, hood: 0.56, belt: 0.58 } })
car('electricien', 'Fourgonnette d’artisan', [4.3, 1.81, 1.81, 2.7], 'eu', 'street work', 'work', { shape: 'mpv', R: 0.31, rim: 'steel', blind: 1, stripe: M.orange, form: { back: 0.95, rear: 0.985, hood: 0.56, belt: 0.58 }, extra: 'ladder' })
car('pickup', 'Pick-up double cabine', [5.3, 1.87, 1.82, 3.1], 'w', 'street road farm', 'common', { shape: 'pickup', bed: true, R: 0.39, trim: M.black, clear: 0.32 })
car('pickup-simple', 'Pick-up simple cabine', [5.1, 1.78, 1.72, 3.05], 'af as sa me oc', 'road farm', 'work', { shape: 'pickup', bed: 'load', doors: 2, R: 0.36, rim: 'steel', clear: 0.3, lamps: 'square', form: { cowl: 0.27, front: 0.37, back: 0.46, rear: 0.49 } })
car('pickup-us', 'Grand pick-up américain', [5.9, 2.05, 1.96, 3.7], 'na', 'street road', 'common', { shape: 'pickup', bed: 'cover', R: 0.42, grille: 'tall', chrome: true, trim: M.black, clear: 0.34, rim: 'sport' })
car('taxi-jaune', 'Taxi jaune', [4.9, 1.88, 1.48, 2.85], 'na', 'street', 'taxi', { shape: 'sedan', extra: 'taxi', checker: M.white })
car('taxi-parisien', 'Taxi européen', [4.75, 1.84, 1.46, 2.8], 'eu', 'street', 'dark', { shape: 'sedan', extra: 'taxi' })
car('taxi-noir', 'Taxi noir à toit haut', [4.58, 1.78, 1.76, 2.89], 'eu', 'street', 'black', { shape: 'classic', extra: 'taxi', lamps: 'round', grille: 'tall', chrome: true, form: { front: 0.36, back: 0.74, rear: 0.86 } })
car('taxi-tokyo', 'Taxi japonais', [4.4, 1.69, 1.75, 2.75], 'jp', 'street', 'dark', { shape: 'mpv', extra: 'taxi', narrow: true })
car('police', 'Voiture de patrouille', [4.7, 1.84, 1.47, 2.8], 'eu sa as af', 'street rescue', 'white', { shape: 'estate', extra: 'siren', stripe: M.blue, word: 'POLICE' })
car('police-us', 'Patrouilleur américain', [5.0, 1.9, 1.5, 2.9], 'na', 'street rescue', 'black', { shape: 'sedan', extra: 'siren bull', word: 'POLICE', ink: M.white, beacon: M.red, beacon2: M.blue, rim: 'steel' })
car('police-jp', 'Patrouilleur japonais', [4.75, 1.8, 1.47, 2.78], 'jp', 'street rescue', 'black', { shape: 'sedan', extra: 'siren', word: 'POLICE', ink: M.white, roof: M.white, beacon: M.red, narrow: true })
car('commandement', 'Véhicule de commandement des secours', [4.85, 1.9, 1.8, 2.85], 'w', 'street rescue', 'red', { shape: 'suv', extra: 'siren rack', R: 0.38, stripe: M.yellow })
car('corbillard', 'Corbillard', [5.6, 1.88, 1.66, 3.5], 'eu na', 'street', 'black', { shape: 'estate', chrome: true, grille: 'tall', panes: [0.3], form: { front: 0.38, back: 0.93 } })
car('patrouille-mil', 'Véhicule léger blindé', [4.9, 2.2, 1.95, 3.3], 'w', 'military', 'olive', { shape: 'offroad', R: 0.47, tyre: 0.32, rim: 'steel', lamps: 'round', grille: 'tall', clear: 0.42, trim: M.olive, extra: 'gun', form: { hood: 0.56, belt: 0.58 } })

// Utilitaires
van('fourgon-compact', 'Fourgon compact', [4.95, 1.92, 1.95, 3.1], 'eu as sa', 'street port', 'work', { R: 0.33, solid: true, rearGlass: true })
van('fourgon', 'Fourgon tôlé', [5.5, 2.05, 2.5, 3.4], 'eu na af', 'street port road', 'work', { solid: true, high: 0.62 })
van('fourgon-long', 'Grand fourgon surélevé', [6.3, 2.07, 2.75, 4.0], 'eu na', 'port road', 'work', { solid: true, high: 0.86 })
van('fourgon-echelle', 'Fourgon d’entretien à échelles', [5.5, 2.05, 2.45, 3.4], 'eu na', 'street work', 'work', { solid: true, high: 0.58, stripe: M.orange, extra: 'ladder' })
van('fourgon-frigo', 'Fourgon frigorifique', [5.6, 2.06, 2.5, 3.5], 'w', 'street port', 'white', { solid: true, high: 0.62, stripe: M.blue, extra: 'cooler' })
van('livraison', 'Camionnette de livraison cubique', [6.1, 2.1, 2.85, 3.6], 'na as', 'street', 'sand', { snub: 0.35, waist: 1.15, high: 0.6, solid: true, R: 0.37 })
van('navette', 'Minibus vitré', [5.4, 1.96, 2.1, 3.2], 'w', 'street road', 'common', { panes: 3, rearGlass: true, R: 0.33 })
van('taxi-brousse', 'Minibus de brousse chargé', [4.9, 1.8, 2.05, 2.7], 'af as me', 'street road', 'bright', { flat: true, panes: 4, rearGlass: true, extra: 'rack', stripe: M.yellow, R: 0.32, waist: 1.05 })
van('combi', 'Combi des années 60', [4.3, 1.75, 1.95, 2.4], 'eu na sa oc', 'street road', 'pastel', { flat: true, panes: 3, rearGlass: true, lamps: 'round', waist: 1.08, R: 0.32, trim: M.chrome, bumper: M.white, corner: 0.22 })
van('camping-car', 'Camping-car intégral', [6.0, 2.2, 2.75, 3.5], 'eu na oc', 'road', 'white', { snub: 0.55, waist: 1.25, high: 0.66, panes: 2, extra: 'pop', stripe: M.blue, stripe2: M.orange })
van('van-amenage', 'Van aménagé', [5.0, 1.95, 2.05, 3.1], 'eu oc na', 'road', 'pastel', { panes: 2, rearGlass: true, extra: 'pop rack spare' })
van('ambulance-fourgon', 'Ambulance', [5.9, 2.05, 2.6, 3.7], 'w', 'street rescue', 'white', { high: 0.72, rearGlass: true, stripe: M.red, stripe2: M.yellow, extra: 'siren medic', solid: true, word: 'AMBULANCE', ink: M.red })
van('police-fourgon', 'Fourgon de police', [5.4, 2.0, 2.4, 3.3], 'eu sa as', 'street rescue', 'white', { high: 0.52, panes: 2, stripe: M.blue, extra: 'siren', word: 'POLICE' })
van('fourgon-blinde', 'Fourgon de transport de fonds', [5.8, 2.15, 2.55, 3.4], 'w', 'street', 'dark', { snub: 0.7, waist: 1.35, high: 0.66, solid: true, R: 0.41, cab: 0.6 })
van('food-truck', 'Camion-comptoir', [5.8, 2.1, 2.75, 3.5], 'w', 'street', 'bright', { flat: true, high: 0.6, solid: true, extra: 'hatch', waist: 1.15, lamps: 'round' })
van('tv', 'Car de télévision', [5.9, 2.05, 2.6, 3.6], 'w', 'street', 'white', { high: 0.72, solid: true, stripe: M.red, extra: 'dish' })

// Camions
truck('kei-truck', 'Camionnette kei à plateau', [3.4, 1.48, 1.78, 1.9], 'jp', 'street farm port', 'white', { R: 0.26, cab: 1.25, cabH: 1.78, clear: 0.3, deck: 0.66, body: 'flat', single: true, load: 'crates', over: 0.7 })
truck('porteur-leger', 'Petit porteur caisse', [6.1, 2.15, 3.0, 3.4], 'w', 'street port', 'truck', { R: 0.38, cab: 1.7, cabH: 2.25, body: 'box' })
truck('porteur', 'Porteur bâché', [8.4, 2.5, 3.6, 4.8], 'eu as', 'port road', 'truck', { body: 'curtain', fairing: true })
truck('porteur-frigo', 'Porteur frigorifique', [8.6, 2.5, 3.7, 4.9], 'eu na', 'port road', 'white', { body: 'box', cooler: true, band: M.blue })
truck('plateau', 'Camion plateau à tuyaux', [8.0, 2.45, 2.8, 4.6], 'w', 'work port', 'truck', { body: 'flat', load: 'pipes' })
truck('benne', 'Camion-benne', [7.6, 2.5, 3.1, 4.0], 'w', 'work', 'site', { body: 'tipper', axles: 3 })
truck('benne-legere', 'Petite benne de chantier', [5.3, 2.05, 2.3, 2.9], 'eu as sa', 'street work', 'site', { R: 0.36, cab: 1.6, cabH: 2.2, body: 'tipper', bedH: 0.55 })
truck('betonniere', 'Camion malaxeur', [8.6, 2.5, 3.8, 4.4], 'w', 'work', 'truck', { body: 'mixer', axles: 3 })
truck('citerne', 'Porteur citerne', [8.6, 2.5, 3.2, 4.9], 'w', 'road port', 'truck', { body: 'tank' })
truck('citerne-eau', 'Camion-citerne d’eau', [6.6, 2.3, 2.7, 3.6], 'af me as sa', 'street work', 'truck', { R: 0.42, body: 'tank', tank: M.blue, cab: 1.8, cabH: 2.5 })
truck('ordures', 'Benne à ordures', [8.3, 2.5, 3.4, 4.4], 'w', 'street', 'waste', { body: 'garbage', axles: 3, beacon: M.orange })
truck('pompiers', 'Fourgon-pompe', [7.6, 2.5, 3.1, 4.3], 'eu as af sa', 'rescue street', 'red', { body: 'fire', siren: true, word: '112' })
truck('grande-echelle', 'Grande échelle', [9.8, 2.5, 3.2, 5.2], 'w', 'rescue', 'red', { body: 'fire', ladder: true, siren: true, word: '112' })
truck('pompiers-us', 'Autopompe américaine', [9.2, 2.5, 3.1, 5.0], 'na', 'rescue', 'red', { body: 'fire', siren: true, beacon: M.red, cab: 2.7, word: 'FIRE' })
truck('depanneuse', 'Dépanneuse à potence', [6.6, 2.25, 2.5, 3.8], 'w', 'street road', 'truck', { R: 0.42, cab: 1.9, cabH: 2.4, body: 'tow', beacon: M.orange })
truck('porte-voiture', 'Plateau porte-voiture', [7.4, 2.3, 2.5, 4.3], 'eu na', 'street road', 'truck', { R: 0.4, cab: 1.9, cabH: 2.45, body: 'carrier', beacon: M.orange })
truck('grue-mobile', 'Grue mobile', [10.4, 2.55, 3.6, 5.6], 'w', 'work port', 'site', { body: 'crane', axles: 4, cabH: 2.7 })
truck('nacelle', 'Camion nacelle', [6.8, 2.2, 3.1, 3.8], 'w', 'street work', 'site', { R: 0.4, cab: 1.8, cabH: 2.35, body: 'lift', beacon: M.orange })
truck('betail', 'Camion à ridelles', [7.6, 2.4, 2.9, 4.3], 'af as sa oc', 'road farm', 'bright', { body: 'cage' })
truck('militaire', 'Camion militaire bâché', [7.2, 2.5, 3.1, 4.1], 'w', 'military', 'olive', { body: 'canvas', axles: 3, cabH: 2.75 })
truck('porte-conteneur', 'Porteur de conteneur', [8.6, 2.5, 3.9, 4.8], 'w', 'port', 'truck', { body: 'container', axles: 3 })
truck('capot', 'Camion à capot décoré', [8.2, 2.45, 3.0, 4.9], 'as sa af na', 'road', 'bright', { body: 'cage', bonnet: 1.35, cab: 2.9, cabH: 2.7, bedH: 1.5 })
semi('semi', 'Ensemble semi-remorque', [15.5, 2.5, 3.95, 0], 'eu as af sa', 'road port', 'truck', { body: 'curtain' })
semi('semi-citerne', 'Semi-remorque citerne', [14.8, 2.5, 3.5, 0], 'w', 'road port', 'truck', { body: 'tank' })
semi('semi-us', 'Tracteur à capot et remorque', [18.0, 2.55, 4.05, 0], 'na oc', 'road port', 'truck', { body: 'box', bonnet: 1.7, cab: 4.4, cabH: 3.4 })

// Transports en commun
bus('minibus', 'Minibus urbain', [7.2, 2.2, 2.8, 4.1], 'w', 'street', 'transit', { R: 0.4, over: 1.5, doors: [-2.0] })
bus('bus', 'Autobus urbain', [12.0, 2.55, 3.1, 5.9], 'eu as sa oc', 'street', 'transit', { stripe: M.white })
bus('bus-articule', 'Autobus articulé', [18.0, 2.55, 3.1, 5.9], 'eu sa', 'street', 'transit', { bellows: 2.6 })
bus('trolley', 'Trolleybus', [12.0, 2.55, 3.15, 5.9], 'eu na sa', 'street', 'transit', { pole: true, stripe: M.cream })
bus('bus-imperiale', 'Autobus à impériale', [10.9, 2.55, 4.35, 5.6], 'eu as', 'street', 'red', { deck2: true, ac: false })
bus('autocar', 'Autocar de tourisme', [12.3, 2.55, 3.6, 6.1], 'w', 'road', 'work', { waist: 1.65, axles: 3, stripe: M.blue, dark: true })
bus('bus-scolaire', 'Autobus scolaire', [10.6, 2.45, 3.1, 5.6], 'na', 'street road', 'school', { bonnet: 1.3, lamps: 'round', stripe: M.black, ac: false, doors: [-3.3], word: 'SCHOOL BUS' })

// Deux et trois roues
bike('scooter-50', 'Scooter urbain', [1.85, 0.7, 1.12, 1.3], 'w', 'street', 'bright', { kind: 'scooter', R: 0.235, seat: 0.78, head: 0.84, bar: 1.0, rake: 0.3, tyre: 0.11, wide: 0.33 })
bike('scooter-retro', 'Scooter rétro', [1.8, 0.72, 1.1, 1.28], 'eu as', 'street', 'pastel', { kind: 'scooter', R: 0.225, seat: 0.79, head: 0.86, bar: 1.0, rake: 0.3, tyre: 0.11, wide: 0.34, fat: 1.15, rim: 'steel' })
bike('scooter-livraison', 'Scooter de livraison', [1.9, 0.72, 1.3, 1.32], 'w', 'street', 'bright', { kind: 'scooter', R: 0.235, seat: 0.78, head: 0.84, bar: 1.0, rake: 0.3, tyre: 0.11, wide: 0.33, extra: 'pizza' })
bike('maxi-scooter', 'Maxi-scooter', [2.2, 0.78, 1.42, 1.58], 'eu as', 'street road', 'dark', { kind: 'scooter', R: 0.27, seat: 0.8, head: 0.92, bar: 1.08, rake: 0.36, tyre: 0.14, wide: 0.37, fat: 1.35, extra: 'top screen' })
bike('roadster-moto', 'Moto roadster', [2.08, 0.78, 1.1, 1.43], 'w', 'street road', 'bright', { kind: 'naked', R: 0.3, seat: 0.8, head: 0.86, tyre: 0.13 })
bike('moto-sport', 'Moto sportive', [2.05, 0.7, 1.15, 1.4], 'w', 'street road', 'bright', { kind: 'sportbike', R: 0.3, seat: 0.82, head: 0.84, bar: 0.92, tyre: 0.15, wide: 0.31, kick: 0.16, pipe: 0.42 })
bike('moto-trail', 'Trail de voyage', [2.25, 0.9, 1.4, 1.56], 'w', 'road', 'common', { kind: 'trail', R: 0.33, rear: 0.31, seat: 0.87, head: 1.0, bar: 1.16, tyre: 0.12, wide: 0.42, fairing: 1.1, rim: 'wire', extra: 'cases top' })
bike('moto-custom', 'Custom', [2.4, 0.88, 1.15, 1.68], 'na eu sa', 'street road', 'dark', { kind: 'cruiser', R: 0.33, rear: 0.3, seat: 0.68, head: 0.84, bar: 1.05, rake: 0.5, tyre: 0.14, wide: 0.42, vee: true, chrome: true, fender: true, rim: 'wire', extra: 'bags' })
bike('moto-125', 'Petite moto utilitaire', [1.95, 0.74, 1.08, 1.28], 'as af sa', 'street road farm', 'bright', { kind: 'naked', R: 0.29, seat: 0.78, head: 0.84, tyre: 0.085, wide: 0.35, rim: 'wire', chrome: true, fender: true })
bike('moto-cross', 'Moto tout-terrain', [2.15, 0.82, 1.28, 1.47], 'w', 'road farm', 'bright', { kind: 'cross', R: 0.35, rear: 0.32, seat: 0.94, head: 1.0, bar: 1.16, tyre: 0.09, wide: 0.4, rim: 'wire', pipe: 0.62, tank: 0.8 })
bike('moto-police', 'Moto de police', [2.25, 0.92, 1.45, 1.5], 'w', 'street rescue', 'white', { kind: 'touring', R: 0.3, seat: 0.8, head: 0.92, bar: 1.08, tyre: 0.15, wide: 0.39, fairing: 1.3, extra: 'cases siren', caseMat: M.white })
bike('side-car', 'Moto à side-car', [2.3, 1.7, 1.1, 1.5], 'eu as', 'road military', 'olive', { kind: 'naked', R: 0.32, seat: 0.78, head: 0.86, tyre: 0.11, rim: 'wire', fender: true, extra: 'sidecar', shift: 0 })
bike('velo', 'Vélo de ville', [1.8, 0.62, 1.08, 1.1], 'w', 'street', 'bright', { kind: 'bicycle', R: 0.34, seat: 0.95, head: 0.94, bar: 1.05, tyre: 0.036, rim: 'wire', wide: 0.28, step: true, basket: true, rake: 0.24 })
bike('velo-route', 'Vélo de course', [1.7, 0.45, 1.0, 1.0], 'w', 'street road', 'bright', { kind: 'bicycle', R: 0.34, seat: 1.0, head: 0.92, bar: 0.97, tyre: 0.025, rim: 'wire', wide: 0.21, fenders: false, rake: 0.2 })
bike('velo-livreur', 'Vélo électrique de livreur', [1.85, 0.66, 1.1, 1.15], 'w', 'street', 'dark', { kind: 'bicycle', R: 0.33, seat: 0.95, head: 0.95, bar: 1.07, tyre: 0.05, rim: 'wire', wide: 0.32, battery: true, rackBox: M.green, rake: 0.24 })
bike('velo-cargo', 'Vélo cargo', [2.5, 0.7, 1.1, 1.9], 'eu jp na', 'street', 'bright', { kind: 'bicycle', R: 0.27, rear: 0.33, seat: 0.95, head: 0.9, bar: 1.06, tyre: 0.05, rim: 'wire', wide: 0.3, cargo: true, step: true, battery: true, rake: 1.0 })
bike('triporteur', 'Tricycle de charge', [2.5, 1.05, 1.1, 1.65], 'as af sa', 'street port', 'bright', { kind: 'naked', R: 0.29, seat: 0.78, head: 0.84, tyre: 0.09, rim: 'wire', solo: true, twin: 0.46, tray: 1.1 })
light('tuk-tuk', 'Tricycle taxi', [2.65, 1.3, 1.72, 1.95], 'as af sa', 'street', 'bright', { kind: 'tuktuk', R: 0.22, top: M.yellow })
light('tuk-tuk-cargo', 'Tricycle utilitaire', [2.9, 1.35, 1.75, 2.1], 'as af eu', 'street port', 'farm', { kind: 'tuktuk', R: 0.22, cargo: true })
light('voiturette', 'Voiturette électrique', [2.4, 1.2, 1.8, 1.65], 'w', 'air street', 'white', { kind: 'golf', R: 0.23 })
light('navette-golf', 'Navette électrique six places', [3.2, 1.25, 1.85, 2.3], 'w', 'air street', 'work', { kind: 'golf', R: 0.23, rows: 2 })
light('quad', 'Quad', [2.0, 1.15, 1.2, 1.25], 'w', 'road farm', 'bright', { kind: 'quad', R: 0.3 })
light('buggy', 'Buggy des sables', [3.1, 1.75, 1.6, 2.1], 'na sa me oc', 'road', 'bright', { kind: 'buggy', R: 0.36 })

// Engins et remorques
plant('chariot', 'Chariot élévateur', [3.4, 1.2, 2.1, 1.55], 'w', 'port work', 'site', { kind: 'forklift' })
plant('pelleteuse', 'Pelle hydraulique', [8.8, 2.8, 3.1, 3.7], 'w', 'work', 'site', { kind: 'excavator' })
plant('mini-pelle', 'Mini-pelle', [4.2, 1.3, 2.3, 1.6], 'w', 'work street', 'site', { kind: 'excavator', mini: true })
plant('chargeuse', 'Chargeuse sur pneus', [6.6, 2.5, 3.2, 2.9], 'w', 'work port', 'site', { kind: 'loader', R: 0.72 })
plant('tractopelle', 'Tractopelle', [6.8, 2.3, 2.9, 2.1], 'w', 'work', 'site', { kind: 'backhoe', R: 0.7 })
plant('bulldozer', 'Bulldozer', [4.8, 2.6, 3.0, 2.6], 'w', 'work', 'site', { kind: 'dozer' })
plant('rouleau', 'Rouleau compresseur', [4.6, 1.9, 2.8, 2.5], 'w', 'work', 'site', { kind: 'roller' })
plant('tracteur', 'Tracteur agricole', [4.2, 2.1, 2.8, 2.4], 'w', 'farm road', 'farm', { kind: 'tractor', R: 0.82 })
plant('tracteur-ancien', 'Tracteur ancien', [3.2, 1.7, 1.9, 1.95], 'w', 'farm road', 'farm', { kind: 'tractor', R: 0.64, Rf: 0.36, open: true })
plant('moissonneuse', 'Moissonneuse-batteuse', [8.2, 3.0, 3.7, 3.7], 'eu na oc sa', 'farm', 'farm', { kind: 'harvester' })
plant('tracteur-piste', 'Tracteur de piste', [3.3, 1.7, 1.4, 1.8], 'w', 'air port', 'work', { kind: 'tug' })
plant('tracteur-terminal', 'Tracteur portuaire', [3.6, 1.8, 2.3, 2.0], 'w', 'port air', 'site', { kind: 'tug', cab: true })
plant('balayeuse', 'Balayeuse de voirie', [4.2, 1.6, 2.1, 2.0], 'w', 'street', 'transit', { kind: 'sweeper' })
trailer('caravane', 'Caravane', [5.6, 2.1, 2.6, 0], 'eu na oc', 'road', 'white', { kind: 'caravan' })
trailer('remorque', 'Remorque bagagère', [2.9, 1.4, 1.1, 0], 'w', 'road farm', 'common', { cover: true })
trailer('remorque-bateau', 'Bateau sur remorque', [6.0, 2.1, 2.1, 0], 'w', 'port road', 'white', { kind: 'boat', axles: 2 })
trailer('groupe', 'Groupe électrogène tracté', [3.3, 1.5, 2.2, 0], 'w', 'work port rescue', 'site', { kind: 'generator' })
trailer('eclairage', 'Mât d’éclairage tracté', [2.9, 1.5, 4.2, 0], 'w', 'work port', 'site', { kind: 'light' })

export const vehicles = list
export const vehicleById = new Map(list.map((v) => [v.id, v]))
const fits = (v, region) => v.where.includes('w') || v.where.includes(region)

// Liste ordonnée, donc un même lieu donne toujours le même parc. Les modèles
// propres à la région comptent triple : Tokyo n'a pas la rue de New York.
const cache = new Map()
export function fleetFor(region, use, { length = Infinity, short = 0, width = Infinity } = {}) {
  const key = [region, use, length, short, width].join('/')
  if (!cache.has(key)) {
    const uses = use.split(' ')
    const pool = []
    for (const v of list) {
      if (!fits(v, region) || v.L > length || v.L < short || v.W > width) continue
      if (!uses.some((u) => v.use.includes(u))) continue
      const weight = v.where.includes(region) ? 3 : 1
      for (let i = 0; i < weight; i++) pool.push(v)
    }
    cache.set(key, pool)
  }
  return cache.get(key)
}
export const scatter = (n) => {
  let h = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}
