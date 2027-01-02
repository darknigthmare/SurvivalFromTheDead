// Produits en rayon, à l'échelle : conserves, cartons, bouteilles, flacons et
// bidons, rangés par petits groupes identiques avec des trous. Sans marque.
// `put` reçoit des cotes locales : u le long du rayon, y la hauteur, v la profondeur.
const paper = [0xe9e3d2, 0xd9c9a4, 0xb8493a, 0x3f6f7b, 0xd99b3c, 0x58734a]
const plain = [0xeef0ec, 0xe4ebe8, 0x4f8f93, 0xd7dfdc, 0x7aa6b0, 0xb5483e]
const drab = [0x6f6a4c, 0x8a7a55, 0x4b4f45, 0xa0522f, 0x3d4a52, 0xb29a62]
const tin = 0xb9bcb7
const things = {
  conserve: [0.088, (b, c, u, y, v) => {
    b.pipe(u, y + 0.056, v, 0.082, 0.112, tin)
    b.pipe(u, y + 0.056, v, 0.0835, 0.084, c)
  }],
  pile: [0.088, (b, c, u, y, v) => {
    for (const k of [0, 1]) {
      b.pipe(u, y + 0.041 + k * 0.083, v, 0.085, 0.081, tin)
      b.pipe(u, y + 0.041 + k * 0.083, v, 0.0865, 0.058, c)
    }
  }],
  paquet: [0.136, (b, c, u, y, v) => {
    b.crisp(u, y + 0.11, v, 0.128, 0.22, 0.06, c)
    b.crisp(u, y + 0.135, v, 0.09, 0.07, 0.0625, 0xefe9da)
  }],
  boite: [0.172, (b, c, u, y, v) => {
    b.crisp(u, y + 0.046, v, 0.162, 0.092, 0.1, c)
    b.crisp(u, y + 0.046, v, 0.05, 0.0925, 0.1015, 0xe9e5d8)
  }],
  bouteille: [0.086, (b, c, u, y, v) => {
    b.pipe(u, y + 0.1, v, 0.076, 0.2, c)
    b.pipe(u, y + 0.235, v, 0.03, 0.08, c)
    b.pipe(u, y + 0.1, v, 0.0775, 0.075, 0xe6e0cd)
  }],
  flacon: [0.066, (b, c, u, y, v) => {
    b.pipe(u, y + 0.045, v, 0.056, 0.09, c)
    b.pipe(u, y + 0.1, v, 0.046, 0.024, 0xf1f1ec)
  }],
  bidon: [0.2, (b, c, u, y, v) => {
    b.box(u, y + 0.1, v, 0.17, 0.2, 0.1, c)
    b.pipe(u + 0.045, y + 0.215, v, 0.034, 0.034, 0x26292a)
    b.box(u - 0.03, y + 0.222, v, 0.075, 0.014, 0.024, c)
  }],
  carton: [0.3, (b, c, u, y, v) => {
    b.crisp(u, y + 0.1, v, 0.27, 0.2, 0.2, 0xa98a60)
    b.crisp(u, y + 0.2005, v, 0.27, 0.002, 0.045, 0xc7b387)
  }],
}
const lots = {
  supply: ['conserve conserve pile paquet paquet bouteille bouteille boite carton', paper],
  medical: ['boite boite flacon flacon flacon bouteille paquet carton', plain],
  ammo: ['boite boite bidon bidon carton conserve flacon', drab],
}
const height = { conserve: 0.113, pile: 0.166, paquet: 0.221, boite: 0.093, bouteille: 0.276, flacon: 0.113, bidon: 0.233, carton: 0.202 }
export function stockShelf(put, { run, room, y, v = 0, kind, rand, fill = 0.72 }) {
  const [names, tints] = lots[kind]
  const pool = names.split(' ').filter((n) => height[n] < room)
  if (!pool.length) return 0
  let u = -run / 2 + 0.05,
    count = 0
  while (u < run / 2 - 0.1) {
    const name = pool[Math.floor(rand() * pool.length)],
      tint = tints[Math.floor(rand() * tints.length)],
      n = name === 'carton' ? 1 : 2 + Math.floor(rand() * 3)
    const [step, draw] = things[name]
    if (rand() > fill) {
      u += 0.14 + rand() * 0.3
      continue
    }
    for (let i = 0; i < n && u + step < run / 2 - 0.03; i++, u += step) {
      // Quelques produits ont déjà été pris, d'autres ont reculé.
      if (n > 2 && rand() < 0.14) continue
      draw(put, tint, u + step / 2, y, v + (rand() - 0.5) * 0.03)
      count++
    }
    u += 0.02 + rand() * 0.06
  }
  return count
}
