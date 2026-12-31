// Repères contrastés. Les lettres et les formes restent indépendantes de la teinte.
const palettes = {
  default: ['#ff7e42', '#84ffd2', '#83ecff', '#f23834'],
  protan: ['#ffe055', '#8ce2ff', '#ffffff', '#ffad35'],
  deutan: ['#ffb83d', '#5adfff', '#ffffff', '#ff945f'],
  tritan: ['#ff87ae', '#61f2c7', '#ffffff', '#ff488a'],
}
export function tactical(key) {
  const [orange, mint, ally, danger] = Object.hasOwn(palettes, key) ? palettes[key] : palettes.default
  return { orange, mint, ally, danger }
}
