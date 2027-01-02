import { forgeStock, stock } from './forge-stock.mjs'

// Le stock d'une carte : véhicules, fret, barrages et mobilier en un lot.
export function mapStock(parent, items, { economy = false, shadows = true } = {}) {
  const goods = forgeStock({ economy, shadows })
  for (const o of items) stock(goods, o)
  parent.add(goods.root)
  goods.root.userData.stock = goods
  goods.root.userData.dispose = () => goods.dispose()
  const origin = { x: 0, z: 0 }
  return (g) => goods.update(g?.player ?? origin)
}
