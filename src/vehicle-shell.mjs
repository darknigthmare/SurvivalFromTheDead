// Hauteur du nez des véhicules de la rue. Un fourgon n'a pas le capot bas d'une
// berline : la balle s'arrête donc sur ce que l'on voit. Chaque couple donne la
// limite arrière d'une tranche, en part de la demi-longueur depuis le centre,
// et sa hauteur en part du toit. Cotes relevées sur les modèles.
const sloped = [
  [0.51, 0.86],
  [0.62, 0.75],
  [0.7, 0.61],
  [0.76, 0.52],
  [0.85, 0.42],
]
const noses = {
  'fourgon-compact': [[0.51, 0.91], [0.62, 0.82], [0.7, 0.7], [0.76, 0.59], [0.85, 0.48]],
  navette: [[0.51, 0.92], [0.62, 0.84], [0.7, 0.72], [0.76, 0.61], [0.85, 0.5]],
  'van-amenage': [[0.51, 0.9], [0.62, 0.81], [0.7, 0.69], [0.76, 0.59], [0.85, 0.48]],
  'kei-van': [[0.51, 0.98], [0.7, 0.9], [0.76, 0.78], [0.85, 0.6], [0.9, 0.5]],
  'taxi-brousse': [[0.51, 1], [0.76, 0.95], [0.85, 0.86], [0.9, 0.7]],
  combi: [[0.51, 1], [0.76, 0.92], [0.85, 0.84], [0.9, 0.68]],
  'food-truck': [[0.51, 1], [0.76, 0.98], [0.85, 0.92], [0.9, 0.7]],
  'suv-grand': [[0.51, 0.61]],
}
// Hauteur pleine à `along` mètres vers l'avant du centre.
export function shellHeight(car, along) {
  const at = along / car.l
  if (at < -0.92) return car.truck ? car.h * 0.94 : 1.04
  if (at < 0.51) return car.h
  if (!car.truck) return 1.04
  let height = car.h
  for (const [from, share] of noses[car.model] ?? sloped) if (at >= from) height = car.h * share
  return height
}
const shells = new Map()
// Les mêmes tranches, en volumes de tir au gabarit du camion de référence.
export function shellBoxes(car) {
  if (!shells.has(car.model)) {
    const slices = noses[car.model] ?? sloped
    const box = (from, to, share) => [
      0,
      1.08,
      (-(from + to) / 2) * 2.71,
      ((to - from) / 2) * 2.71,
      0.24,
      share * 2.16,
    ]
    shells.set(car.model, [
      box(-0.97, slices[0][0], 1),
      ...slices.map(([from, share], i) => box(from, slices[i + 1]?.[0] ?? 0.97, share)),
    ])
  }
  return shells.get(car.model)
}
