import { streetIndex } from './earth-program.mjs'

// Ce qu'est un point de la rue : largeur de la voie, carrefour, commerce en
// face, quai ou parc. Mobilier et véhicules ne se choisissent qu'à travers lui.
export function streetContext(roads, shops = [], { ground, park = false, rural = false } = {}) {
  const near = streetIndex(roads)
  return (x, z, reach = 13) => {
    let shop,
      d = reach
    for (const s of shops) {
      const gap = Math.hypot(s.x - x, s.z - z)
      if (gap < d) {
        d = gap
        shop = s
      }
    }
    const { width, corner } = near(x, z)
    return {
      width, corner, park, rural,
      trade: shop ? (shop.program ?? { medical: 'pharmacie', ammo: 'quincaillerie', supply: 'epicerie' }[shop.kind]) : null,
      // Le plan d'eau est à -90 m dans le repère de la ville.
      quay: !!ground && ground(x, z) < -86.4,
    }
  }
}
