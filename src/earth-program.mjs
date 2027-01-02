import { scatter } from './motor-catalog.mjs'

// Le programme de la rue : à quoi sert un rez-de-chaussée, d'après la voie
// qu'il borde, l'emprise du bâtiment, ses niveaux et sa région. Aucun nom,
// aucune adresse ni commerce réel : seules les formes viennent d'OSM.
export const spot = (x, z, salt = 0) =>
  scatter(Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663) ^ salt)

const program = (id, kind, accent, front, size, signs, weights) => [id, { id, kind, accent, front, size, signs, weights }]
// size : largeur et profondeur souhaitées, mini puis maxi.
// signs : enseigne en anglais, français, néerlandais, allemand.
// weights : grande voie, rue, passage piéton, campagne industrielle.
export const programs = Object.freeze(Object.fromEntries([
  program('epicerie', 'supply', 0x515f39, 'vitrine', [6.5, 10, 7, 11], ['GROCERY', 'ÉPICERIE', 'KRUIDENIER', 'LEBENSMITTEL'], [5, 4, 2, 1]),
  program('pharmacie', 'medical', 0x1b6362, 'vitrine', [6, 8.5, 6, 9], ['PHARMACY', 'PHARMACIE', 'APOTHEEK', 'APOTHEKE'], [4, 2, 1, 0]),
  program('quincaillerie', 'ammo', 0x89523a, 'vitrine', [6.5, 9, 7, 10], ['HARDWARE', 'QUINCAILLERIE', 'IJZERWAREN', 'EISENWAREN'], [3, 3, 1, 3]),
  program('cafe', 'supply', 0x6b3a2a, 'vitrine', [6.4, 9, 6.5, 10], ['COFFEE', 'CAFÉ', 'KOFFIEHUIS', 'IMBISS'], [4, 3, 6, 1]),
  program('boulangerie', 'supply', 0xa9793f, 'vitrine', [5.5, 7.5, 6, 8], ['BAKERY', 'BOULANGERIE', 'BAKKERIJ', 'BÄCKEREI'], [3, 3, 3, 0]),
  program('laverie', 'supply', 0x3c6f8a, 'vitrine', [5.2, 7, 7, 10], ['LAUNDROMAT', 'LAVERIE', 'WASSERETTE', 'WASCHSALON'], [1, 3, 1, 0]),
  program('friperie', 'supply', 0x74506e, 'vitrine', [5.6, 8, 6, 9], ['THRIFT SHOP', 'FRIPERIE', 'KLEDING', 'KLEIDUNG'], [2, 2, 3, 0]),
  program('cycles', 'ammo', 0x3f5f45, 'rideau', [6, 9, 7, 11], ['BIKE REPAIR', 'CYCLES', 'FIETSENMAKER', 'FAHRRAD'], [1, 2, 2, 3]),
  program('residence', 'supply', 0x5b4a3c, 'porche', [5, 7, 6.5, 9], ['LOBBY', 'RÉSIDENCE', 'WOONGEBOUW', 'WOHNHAUS'], [2, 5, 4, 1]),
  program('medecin', 'medical', 0x4b7b78, 'porche', [5.6, 7.5, 7, 9.5], ['DOCTOR', 'CABINET MÉDICAL', 'HUISARTS', 'ERSTE HILFE'], [1, 3, 2, 0]),
  program('bureau', 'supply', 0x44505c, 'porche', [6.6, 9.5, 7.5, 12], ['OFFICES', 'BUREAUX', 'KANTOOR', 'BÜRO'], [3, 2, 1, 2]),
  program('entrepot', 'ammo', 0x5d5a4e, 'rideau', [7, 11, 8, 13], ['STORAGE', 'ENTREPÔT', 'MAGAZIJN', 'LAGER'], [0, 1, 0, 7]),
]))
export const tongues = { nyc: 0, monaco: 1, utrecht: 2, berlin: 3 }
export const exits = ['STREET EXIT', 'SORTIE', 'UITGANG', 'AUSGANG']
export const signOf = (room, city) => programs[room.program].signs[tongues[city] ?? 0]

// Recherche des voies autour d'un point, par cases de seize mètres.
export function streetIndex(roads) {
  const cells = new Map()
  for (const [width, line] of roads)
    for (let k = 1; k < line.length; k++) {
      const [x, z] = line[k - 1],
        [u, v] = line[k]
      const length = Math.hypot(u - x, v - z)
      if (length < 0.3) continue
      const way = { x, z, width, length, dx: (u - x) / length, dz: (v - z) / length }
      for (let i = Math.floor((Math.min(x, u) - 16) / 16); i <= Math.floor((Math.max(x, u) + 16) / 16); i++)
        for (let j = Math.floor((Math.min(z, v) - 16) / 16); j <= Math.floor((Math.max(z, v) + 16) / 16); j++) {
          const key = i + j * 4096
          if (!cells.has(key)) cells.set(key, [])
          cells.get(key).push(way)
        }
    }
  const gap = (w, x, z) => {
    const t = Math.max(0, Math.min(w.length, (x - w.x) * w.dx + (z - w.z) * w.dz))
    return Math.hypot(x - w.x - w.dx * t, z - w.z - w.dz * t)
  }
  // La voie dominante du lieu et, s'il y en a une, celle qui la croise.
  return (x, z, reach = 15) => {
    let main,
      best = Infinity
    const close = []
    for (const w of cells.get(Math.floor(x / 16) + Math.floor(z / 16) * 4096) ?? []) {
      const d = gap(w, x, z)
      if (d > reach) continue
      close.push(w)
      const score = d - w.width / 2 - (w.width > 2 ? 2 : 0)
      if (score < best) {
        best = score
        main = w
      }
    }
    if (!main) return { width: 0, corner: false, distance: Infinity }
    const corner = close.some((w) => w.width > 2 && main.width > 2 && Math.abs(w.dx * main.dx + w.dz * main.dz) < 0.75)
    return { width: main.width, corner, distance: gap(main, x, z) }
  }
}
export const areaOf = (pts) =>
  Math.abs(pts.reduce((s, [x, z], k) => s + x * pts[(k + 1) % pts.length][1] - z * pts[(k + 1) % pts.length][0], 0) / 2)

// `near` : programmes déjà posés à portée de vue, pour ne pas répéter.
export function programFor({ x, z, width, corner, area, height, rural, region, near = [] }) {
  const column = rural ? 3 : width >= 9 ? 0 : width > 2 ? 1 : 2
  const list = Object.values(programs).map((p) => {
    let w = p.weights[column]
    if (corner && ['cafe', 'pharmacie', 'epicerie', 'boulangerie'].includes(p.id)) w *= 1.7
    // Un petit bâti reste un logement ou une échoppe ; un grand plateau bas
    // est un atelier ; une tour a un hall ou des bureaux.
    if (area < 110 && ['entrepot', 'bureau'].includes(p.id)) w = 0
    if (area > 700 && height < 9 && ['entrepot', 'quincaillerie', 'cycles'].includes(p.id)) w = w * 2 + 2
    if (height > 20 && ['residence', 'bureau'].includes(p.id)) w *= 2
    if (height < 6.5 && p.id === 'residence') w = 0
    if (region === 'utrecht' && p.id === 'cycles') w = w * 2 + 1
    if (region === 'monaco' && ['cafe', 'boulangerie', 'medecin'].includes(p.id)) w *= 1.4
    if (region === 'nyc' && p.id === 'laverie') w *= 2
    // Un pavillon de parc : buvette, secours, vélos ou régie, jamais un immeuble.
    if (region === 'berlin' && !['cafe', 'medecin', 'cycles', 'bureau'].includes(p.id)) w = 0
    for (const other of near) if (other === p.id) w *= 0.14
    return [p, w]
  })
  let pick = ((spot(x, z, 4111) % 9973) / 9973) * list.reduce((s, [, w]) => s + w, 0)
  for (const [p, w] of list) if ((pick -= w) < 0) return p
  return programs.epicerie
}

// Plans types. Chaque meuble : [u, d, largeur, profondeur, hauteur, genre].
// L'allée centrale de 2,7 m reste libre de la porte au fond, quel que soit
// le tirage : c'est elle que suivent le joueur, la caisse et la horde.
const lane = 1.35
export function furnish(id, W, D, s, n) {
  const wall = (side, t) => side * (W / 2 - t / 2 - 0.06)
  const list = []
  const put = (u, d, w, z, h, kind) => {
    if (Math.abs(u) - w / 2 < lane - 0.02 || d - z / 2 < 0.5 || d + z / 2 > D - 0.12) return false
    if (list.some((f) => Math.abs(f[0] - u) < (f[2] + w) / 2 + 0.02 && Math.abs(f[1] - d) < (f[3] + z) / 2 + 0.02)) return false
    list.push([u, d, w, z, h, kind])
    return true
  }
  const run = D - 1.6
  const o = -s
  const seat = (side, d, chairs = true) => {
    const u = side * (W / 2 - 0.78)
    if (!put(u, d, 0.7, 0.7, 0.75, 'table') || !chairs) return
    for (const k of [-1, 1]) put(u, d + k * 0.64, 0.42, 0.42, 0.46, 'chaise')
  }
  if (id === 'epicerie') {
    put(wall(s, 0.67), D / 2, 0.67, run, 2.1, 'rayon')
    put(o * (lane + 0.34), 2.3, 0.62, 1.8, 0.96, 'comptoir')
    put(wall(o, 0.74), D - 1.9, 0.74, Math.min(2.8, D - 4.4), 2.05, 'froid')
    put(wall(o, 0.9), D / 2 - 0.2, 0.9, 1.3, 0.82, 'cageots')
    if (W > 8.2) put(s * (lane + 0.48), D / 2 + 0.4, 0.84, run - 2.2, 1.5, 'gondole')
  } else if (id === 'pharmacie') {
    put(wall(s, 0.5), D / 2, 0.5, run, 2.1, 'rayon')
    put(o * (lane + 0.34), D - 2.3, 0.62, 2.3, 1.02, 'comptoir')
    put(wall(o, 0.42), D - 2.2, 0.42, 2.5, 2.1, 'tiroirs')
    put(wall(o, 0.5), 1.9, 0.5, 1.5, 0.46, 'banc')
  } else if (id === 'quincaillerie') {
    put(wall(s, 0.67), D / 2, 0.67, run, 2.1, 'rayon')
    put(o * (lane + 0.36), 2.3, 0.66, 2, 0.96, 'comptoir')
    put(wall(o, 0.3), D - 2.4, 0.3, 3, 2, 'panoplie')
    if (W > 8) put(s * (lane + 0.45), D / 2 + 0.5, 0.8, run - 2.6, 1.4, 'gondole')
  } else if (id === 'cafe') {
    put(wall(s, 0.4), D / 2 + 0.2, 0.4, D - 2.2, 2.1, 'arriere-bar')
    put(s * (W / 2 - 1.56), D / 2 + 0.2, 0.58, D - 2.4, 1.1, 'bar')
    for (let d = 1.9; d < D - 1; d += 2.05) seat(o, d)
  } else if (id === 'boulangerie') {
    put(o * (lane + 0.36), 2.9, 0.68, 2.9, 1.25, 'vitrine-froide')
    put(wall(o, 0.38), 2.9, 0.38, 2.6, 2, 'panier')
    put(wall(s, 0.8), D - 1.4, 0.8, 1.5, 1.75, 'four')
    put(wall(s, 0.7), 2.2, 0.7, 1.9, 0.88, 'petrin')
  } else if (id === 'laverie') {
    put(wall(s, 0.68), D / 2, 0.68, run, 0.92, 'machines')
    put(wall(o, 0.74), D - 2.2, 0.74, Math.min(3.2, D - 3.9), 1.95, 'sechoirs')
    put(wall(o, 0.46), 1.7, 0.46, 1.7, 0.46, 'banc')
  } else if (id === 'friperie') {
    put(wall(s, 0.6), D / 2, 0.6, run, 1.75, 'portant')
    put(wall(o, 0.6), D - 2.1, 0.6, 2.9, 1.75, 'portant')
    put(o * (lane + 0.36), 2, 0.66, 1.5, 0.96, 'comptoir')
  } else if (id === 'cycles') {
    put(wall(s, 0.72), D / 2 + 0.3, 0.72, D - 2.4, 0.9, 'etabli')
    put(wall(o, 0.56), 2.2, 0.56, 1.75, 1.05, 'velo')
    put(wall(o, 0.56), 4.3, 0.56, 1.75, 1.05, 'velo')
    put(wall(o, 0.55), D - 1.2, 0.55, 1.9, 2, 'pneus')
  } else if (id === 'residence') {
    put(wall(s, 0.26), 2.3, 0.26, 2.2, 1.55, 'boites')
    put(wall(o, 1.02), D - 2.2, 1.02, 3.4, 2.9, 'escalier')
    put(wall(s, 0.5), D - 1.9, 0.5, 1.5, 0.46, 'banc')
    put(wall(o, 0.5), 1.3, 0.5, 0.5, 1.3, 'plante')
  } else if (id === 'medecin') {
    put(wall(s, 0.72), D - 1.6, 0.72, 1.95, 0.8, 'lit')
    put(wall(o, 0.75), D - 1.7, 0.75, 1.5, 0.75, 'bureau')
    put(wall(s, 0.42), D - 3.6, 0.42, 1.2, 1.8, 'armoire')
    put(wall(s, 0.46), 1.9, 0.46, 1.8, 0.46, 'banc')
    put(o * (lane + 0.36), 2, 0.6, 1.5, 1.02, 'comptoir')
  } else if (id === 'bureau') {
    for (let d = 1.9, k = 0; d < D - 1; d += 2.3, k++) {
      put(wall(s, 0.78), d, 0.78, 1.5, 0.74, 'bureau')
      if (k || n % 2) put(wall(o, 0.78), d, 0.78, 1.5, 0.74, 'bureau')
      else put(wall(o, 0.5), d, 0.5, 1.5, 1.32, 'classeurs')
    }
  } else if (id === 'entrepot') {
    put(wall(s, 1.05), D / 2 + 0.2, 1.05, D - 2, 2.7, 'palettier')
    if (W > 8.4) put(wall(o, 1.05), D - 2.6, 1.05, 3.6, 2.7, 'palettier')
    else put(wall(o, 0.8), D - 1.7, 0.8, 1.2, 0.95, 'caisses')
    put(wall(o, 1), 2, 1, 1.2, 0.95, 'caisses')
  }
  return list
}
