import { forgeStock, stock } from './forge-stock.mjs'

// Une caisse tirée au sort peut tomber sur un petit objet : le décor s'efface.
export function clearCrates() {
  const loose = []
  let seen = ''
  return {
    watch(o, item) {
      if (o.loose) loose.push({ item, r: o.loose + 0.55 })
      return item
    },
    update(crates = []) {
      const now = loose.length + ':' + crates.map((c) => c.id).join()
      if (now === seen) return
      seen = now
      for (const { item, r } of loose)
        item.hidden = crates.some((c) => Math.abs(c.x - item.x) < r && Math.abs(c.z - item.z) < r)
    },
  }
}

// Le stock d'une carte : véhicules, fret, barrages et mobilier en un lot.
export function mapStock(parent, items, { economy = false, shadows = true } = {}) {
  const goods = forgeStock({ economy, shadows })
  const tidy = clearCrates()
  for (const o of items) tidy.watch(o, stock(goods, o))
  parent.add(goods.root)
  goods.root.userData.stock = goods
  goods.root.userData.dispose = () => goods.dispose()
  const origin = { x: 0, z: 0 }
  return (g) => {
    tidy.update(g?.crates)
    goods.update(g?.player ?? origin)
  }
}
