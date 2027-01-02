// Cotes communes aux étages : la collision, le dessin, le butin et les
// infectés lisent le même plan. Repère de la pièce : u en travers, d en
// profondeur depuis la rue.
export const first = 3.47 // dessus du premier plancher
export const storey = 3.05
export const slab = 0.27
export const floorAt = (k) => (k ? first + (k - 1) * storey : 0)
export const riseOf = (k) => (k ? storey : first)
export const housed = new Set(['residence', 'bureau', 'medecin'])
// Volées droites superposées le long d'un mur mitoyen, comme dans un immeuble
// étroit : on revient vers la rue pour prendre la suivante.
export function stairPlan(W, D, side) {
  const o = -side, width = 1.05
  const from = 1.35
  const to = from + Math.min(4.3, D - 2.3)
  // `shut` : la trame au sol de 50 cm commence plus loin que la première marche,
  // pour laisser un corps se présenter devant la volée.
  return { shut: from + 0.9, side: o, hw: width / 2, u: o * (W / 2 - 0.06 - width / 2), from, to, run: to - from }
}
// Ordre des étages : on vit, on dort, on travaille là où le bas le suggère.
const ladder = {
  residence: [['sejour', 'chambre', 'sejour'], ['chambre', 'sejour', 'chambre']],
  bureau: [['plateau', 'reunion', 'plateau'], ['reunion', 'plateau', 'sejour']],
  medecin: [['soins', 'sejour', 'chambre'], ['soins', 'chambre', 'sejour']],
}
// [u, d, largeur, profondeur, hauteur, genre, sens]
export function furnishLoft(program, k, W, D, side, n) {
  const use = ladder[program][n % 2][(k - 1) % 3]
  const s = side
  const deep = W - 2.06 // du mur au couloir qui longe l'escalier
  const list = []
  const put = (v, d, a, c, h, kind, dir = -s) => {
    if (v - a / 2 < 0.05 || v + a / 2 > deep + 0.02 || d - c / 2 < 0.3 || d + c / 2 > D - 0.14) return false
    if (list.some((f) => Math.abs(f.v - v) < (f.a + a) / 2 + 0.03 && Math.abs(f.d - d) < (f.c + c) / 2 + 0.03)) return false
    list.push({ v, d, a, c, h, kind, dir })
    return true
  }
  const wall = (a) => a / 2 + 0.12
  // La cloison sépare la pièce sur rue de celle du fond, couloir ouvert.
  const split = Math.round((D * (use === 'chambre' ? 0.56 : 0.5)) * 20) / 20
  const walls = use === 'plateau' || use === 'reunion' ? [] : [{ v: (deep - 0.1) / 2, d: split, a: deep - 0.1, c: 0.12 }]
  const back = D - split
  if (use === 'sejour') {
    put(wall(0.92), split / 2 + 0.15, 0.92, 1.9, 0.44, 'canape')
    put(wall(0.92) + 0.95, split / 2 + 0.15, 0.55, 1, 0.42, 'table-basse')
    put(deep - 0.24, split / 2 + 0.15, 0.42, 1.25, 0.5, 'tele', s)
    put(wall(0.3), 0.72, 0.3, 0.8, 1.9, 'bibliotheque')
    const c = Math.min(2.5, back - 1.15)
    put(wall(0.62), D - 0.2 - c / 2, 0.62, c, 0.9, 'cuisine')
    put(wall(0.64), split + 0.45, 0.64, 0.62, 1.75, 'frigo')
    const t = D - 1.25
    if (put(deep - 0.6, t, 0.72, 0.72, 0.75, 'table')) put(deep - 0.6, t - 0.62, 0.42, 0.42, 0.46, 'chaise')
  } else if (use === 'chambre') {
    put(wall(2.02), split / 2 + 0.2, 2.02, 1.46, 0.52, 'lit-double')
    put(wall(0.42), split / 2 + 0.2 - 1, 0.42, 0.4, 0.5, 'chevet')
    put(wall(0.42), split / 2 + 0.2 + 1, 0.42, 0.4, 0.5, 'chevet')
    put(wall(0.74), D - 1.05, 0.74, 1.68, 0.56, 'baignoire')
    put(wall(0.46), split + 0.5, 0.46, 0.62, 0.86, 'lavabo')
    put(deep - 0.34, D - 0.95, 0.58, 1.3, 2.05, 'penderie', s)
  } else if (use === 'soins') {
    put(wall(0.72), split / 2 + 0.25, 0.72, 1.95, 0.8, 'lit')
    put(wall(0.42), 0.75, 0.42, 0.7, 1.8, 'armoire')
    put(wall(0.75), D - 1.1, 0.75, 1.5, 0.75, 'bureau')
    put(wall(0.46), split + 0.5, 0.46, 0.62, 0.86, 'lavabo')
    put(deep - 0.3, D - 1.1, 0.5, 1.5, 1.32, 'classeurs', s)
  } else if (use === 'plateau') {
    for (let d = 1.25; d < D - 0.9; d += 1.85) put(wall(0.78), d, 0.78, 1.5, 0.74, 'bureau')
    for (let d = 3.1; d < D - 1; d += 1.85) put(deep - 0.42, d, 0.78, 1.5, 0.74, 'bureau', s)
    put(deep - 0.3, D - 0.95, 0.5, 1.5, 1.32, 'classeurs', s)
  } else {
    const c = Math.min(2.6, D - 4.2), d = D / 2 - 0.2, v = deep / 2
    put(v, d, 1.1, c, 0.74, 'grande-table')
    for (let q = -c / 2 + 0.4; q <= c / 2 - 0.35; q += 0.82)
      for (const e of [-1, 1]) put(v + e * 0.83, d + q, 0.44, 0.44, 0.46, 'chaise', e * s)
    put(wall(0.5), D - 0.95, 0.5, 1.5, 1.32, 'classeurs')
  }
  return {
    use,
    fixtures: list.map((f) => [s * (W / 2 - f.v), f.d, f.a, f.c, f.h, f.kind, f.dir]),
    walls: walls.map((f) => [s * (W / 2 - f.v), f.d, f.a, f.c]),
    windows: panes(W),
  }
}
// Fenêtres sur rue : allège de 0,86 m, linteau à 2,3 m, trumeaux égaux.
export function panes(W) {
  const count = Math.max(2, Math.floor((W - 0.5) / 1.95))
  const pitch = W / count
  return Array.from({ length: count }, (_, i) => [(i + 0.5) * pitch - W / 2, 1.12, 0.86, 2.3])
}
