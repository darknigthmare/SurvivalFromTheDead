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
}

export const fireModes = {
  auto: 'Automatique',
  single: 'Semi-auto',
  burst: 'Rafale ×3',
  bolt: 'Verrou',
  pump: 'Pompe',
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
]

export const weapons = Object.freeze(
  Object.fromEntries(
    series.map(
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
        }),
      ],
    ),
  ),
)
export const gunIds = Object.freeze(Object.keys(weapons))
export const familyGuns = (key) => gunIds.filter((id) => weapons[id].family === key)
export const selectGun = (id) => (typeof id === 'string' && Object.hasOwn(weapons, id) ? id : 'rifle')
