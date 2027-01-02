// Original game tuning. Barrel lengths, receiver types and firing modes are
// consumed by the procedural modeller, the workshop and the same server rules.
export const families = {
  assault: 'Assaut',
  pdw: 'Pistolets-mitrailleurs',
  scatter: 'Fusils lisses',
  pistol: 'Pistolets',
  marksman: 'Carabines',
  precision: 'Précision',
  support: 'Mitrailleuses',
  burst: 'Rafales',
  revolver: 'Revolvers',
  lever: 'Leviers',
  twin: 'Doubles canons',
  crossbow: 'Arbalètes',
}

export const fireModes = {
  auto: 'Automatique',
  single: 'Semi-auto',
  burst: 'Rafale ×3',
  bolt: 'Verrou',
  pump: 'Pompe',
  lever: 'Levier de sous-garde',
  break: 'Basculant',
  string: 'Corde',
}
const series = [
  // id, name, family, variant, trigger, damage, rounds, rpm, range, reload,
  // penetration, barrel end in model space, finish, recoil, pellets.
  ['rifle', 'FA-47', 'assault', 0, 'auto', 37, 30, 600, 95, 1.8, 1, 0.459, 0x8b7b60, 1],
  ['smg', 'Vesper 9', 'pdw', 0, 'auto', 25, 40, 900, 54, 1.45, 0.465, 0.351, 0x565d51, 1],
  ['shotgun', 'Bastion 12', 'scatter', 0, 'pump', 22, 8, 90, 33, 2.3, 0.205, 0.523, 0x343d42, 1, 8],
  ['tamaris', 'Tamaris A2', 'assault', 1, 'auto', 32, 36, 720, 82, 2.13, 0.91, 0.416, 0x807d62, 0.87],
  ['molene', 'Molène 62', 'assault', 2, 'auto', 45, 20, 480, 92, 2.48, 1.14, 0.525, 0x624638, 1.24],
  ['nacre', 'Nacre 18', 'pdw', 1, 'auto', 21, 32, 1050, 43, 1.31, 0.375, 0.264, 0x546372, 0.85],
  ['tramont', 'Tramont 45', 'pdw', 2, 'auto', 32, 25, 690, 61, 1.59, 0.61, 0.387, 0x594734, 1.18],
  ['casside', 'Casside 16', 'scatter', 1, 'single', 17, 6, 155, 28, 2.08, 0.18, 0.427, 0x566153, 0.77, 7],
  ['ganivelle', 'Ganivelle S', 'scatter', 2, 'pump', 19, 10, 75, 38, 2.81, 0.234, 0.588, 0x83715a, 1.13, 10],
  ['silex', 'Silex P9', 'pistol', 0, 'single', 34, 16, 450, 47, 1.19, 0.43, 0.134, 0x47535b, 0.78],
  ['fario', 'Fario C', 'pistol', 1, 'single', 29, 12, 510, 37, 0.98, 0.31, 0.089, 0x948264, 0.68],
  ['maures', 'Maures 50', 'pistol', 2, 'single', 66, 7, 210, 58, 1.74, 0.81, 0.206, 0x9ca5a5, 1.39],
  ['cairn', 'Cairn 14', 'marksman', 0, 'single', 55, 18, 330, 91, 2.04, 1.08, 0.531, 0x71442b, 0.93],
  ['cormoran', 'Cormoran K', 'marksman', 1, 'single', 48, 24, 405, 85, 1.93, 1, 0.449, 0x384845, 0.79],
  ['figueras', 'Figueras 80', 'marksman', 2, 'single', 73, 10, 235, 95, 2.51, 1.2, 0.642, 0x706f68, 1.31],
  ['belvedere', 'Belvédère M', 'precision', 0, 'bolt', 109, 5, 45, 95, 2.75, 1.27, 0.759, 0x704526, 1.5],
  ['narval', 'Narval 11', 'precision', 1, 'bolt', 128, 4, 36, 95, 3.48, 1.43, 0.843, 0x667074, 1.69],
  ['alcyon', 'Alcyon 7', 'precision', 2, 'bolt', 95, 8, 64, 92, 2.38, 1.19, 0.652, 0x737853, 1.18],
  ['vigie', 'Vigie 56', 'support', 0, 'auto', 29, 75, 705, 72, 4.59, 0.89, 0.54, 0x7d7155, 1.2],
  ['emeraude', 'Émeraude L', 'support', 1, 'auto', 25, 100, 840, 67, 5.63, 0.8, 0.482, 0x3f5844, 1.12],
  ['balaruc', 'Balaruc 60', 'support', 2, 'auto', 42, 50, 495, 87, 4.95, 1.11, 0.641, 0x57616a, 1.46],
  ['caire', 'Caïre B3', 'burst', 0, 'burst', 35, 27, 825, 80, 2.05, 0.95, 0.416, 0x777469, 0.96],
  ['goeland', 'Goéland C', 'burst', 1, 'burst', 29, 33, 975, 65, 1.64, 0.75, 0.32, 0x3f575e, 0.74],
  ['arsin', 'Arsin 72', 'burst', 2, 'burst', 41, 21, 630, 91, 2.37, 1.08, 0.557, 0x895f3a, 1.16],
  ['gardian', 'Gardian 6', 'revolver', 0, 'single', 58, 6, 190, 54, 2.35, 0.74, 0.215, 0x59646c, 1.12],
  ['corail', 'Corail 5', 'revolver', 1, 'single', 44, 5, 235, 38, 1.9, 0.55, 0.118, 0x8b9193, 0.94],
  ['ventoux', 'Ventoux 44', 'revolver', 2, 'single', 92, 6, 130, 66, 2.7, 1.02, 0.3, 0x3a4248, 1.72],
  ['camargue', 'Camargue 73', 'lever', 0, 'lever', 62, 12, 112, 82, 3.1, 0.9, 0.53, 0x7a4d2b, 0.98],
  ['alpilles', 'Alpilles 30', 'lever', 1, 'lever', 88, 7, 84, 94, 2.9, 1.16, 0.58, 0x6b5138, 1.34],
  ['sansouire', 'Sansouire C', 'lever', 2, 'lever', 56, 9, 138, 64, 2.5, 0.82, 0.4, 0x47504f, 1.08],
  ['bartavelle', 'Bartavelle 20', 'twin', 0, 'break', 19, 2, 240, 40, 1.95, 0.21, 0.6, 0x7b4c2c, 1.3, 10],
  ['garrigue', 'Garrigue C', 'twin', 1, 'break', 20, 2, 300, 22, 1.75, 0.19, 0.3, 0x55392a, 1.62, 11],
  ['sanglier', 'Sanglier 12', 'twin', 2, 'break', 23, 2, 200, 46, 2.15, 0.25, 0.64, 0x5f3d26, 1.48, 9],
  ['sirocco', 'Sirocco', 'crossbow', 0, 'string', 118, 1, 60, 62, 2.45, 0.34, 0.47, 0x5b3b25, 0.42],
  ['martinet', 'Martinet P', 'crossbow', 1, 'string', 72, 1, 75, 34, 1.55, 0.24, 0.27, 0x33383a, 0.3],
  ['libeccio', 'Libeccio X', 'crossbow', 2, 'string', 156, 1, 50, 78, 3.2, 0.46, 0.5, 0x4b5142, 0.5],
]
// Armes de fortune : trouvées ou assemblées à l'établi pendant une sortie. Elles
// n'entrent ni dans l'armurerie ni dans un paquetage de départ.
const scrap = [
  ['tromblon', 'Tromblon de tuyau', 'twin', 3, 'break', 17, 1, 60, 22, 2.55, 0.17, 0.46, 0x6b4a30, 1.72, 13],
  ['ressort', 'Arbalète à lames', 'crossbow', 3, 'string', 96, 1, 55, 42, 2.9, 0.3, 0.42, 0x7a5a3a, 0.45],
  ['cloueur', 'Cloueur d’atelier', 'pistol', 3, 'single', 27, 18, 270, 24, 2.3, 0.26, 0.15, 0xb07a2a, 0.34],
]
const quiet = (family, id) => family === 'crossbow' || id === 'cloueur'

export const weapons = Object.freeze(
  Object.fromEntries(
    [...series, ...scrap].map(
      ([
        id,
        name,
        family,
        variant,
        mode,
        damage,
        mag,
        rpm,
        range,
        reload,
        pen,
        length,
        finish,
        impulse,
        pellets = 1,
      ]) => [
        id,
        Object.freeze({
          id,
          name,
          family,
          variant,
          mode,
          damage,
          mag,
          rpm,
          rate: rpm / 60,
          range,
          reload,
          pen,
          length,
          finish,
          impulse,
          pellets,
          carry: family === 'crossbow' ? 24 : family === 'twin' ? 14 : 5,
          silent: quiet(family, id),
          ...(variant === 3 ? { craft: true } : {}),
        }),
      ],
    ),
  ),
)
// Ce que l'armurerie propose, puis ce que seul le terrain fournit.
export const gunIds = Object.freeze(series.map(([id]) => id))
export const scrapIds = Object.freeze(scrap.map(([id]) => id))
export const familyGuns = (key) => gunIds.filter((id) => weapons[id].family === key)
export const issueGun = (id) => (gunIds.includes(id) ? id : 'rifle')
export const selectGun = (id) => (typeof id === 'string' && Object.hasOwn(weapons, id) ? id : 'rifle')

// Un seul endroit décide de la tenue et du mode d'approvisionnement.
export const isHandgun = (spec) => spec?.family === 'pistol' || spec?.family === 'revolver'
// Canon scié et petite arbalète : une poignée, pas de crosse à épauler.
export const isStockless = (spec) => ['twin', 'crossbow'].includes(spec?.family) && spec.variant === 1
// Cartouches une à une : l'animation répète le geste, sans chargeur à garder.
export const isLoose = (spec) => ['scatter', 'lever', 'twin', 'crossbow'].includes(spec?.family)
export const isBuck = (spec) => spec?.family === 'scatter' || spec?.family === 'twin'
// Dotation de départ : cinq chargeurs, davantage pour les armes à un ou deux coups.
export const allotment = (id, share = 1) => weapons[id].mag * Math.round(weapons[id].carry * share)
// Un complément vaut un chargeur, ou une poignée de coups pour ces mêmes armes.
export const spare = (gun) => gun.mag * Math.max(1, Math.round(gun.carry / 5))
