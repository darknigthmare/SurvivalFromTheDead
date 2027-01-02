import test from 'node:test'
import assert from 'node:assert/strict'
import { vehicleById, vehicles } from '../src/motor-catalog.mjs'
import { forgeVehicle } from '../src/motor-bodies.mjs'
import { forgeProp, forgeShape, propById } from '../src/prop-catalog.mjs'
import { rise } from '../src/heights-layout.mjs'

const box = (forge) => {
  const g = forge.geometry()
  g.computeBoundingBox()
  const { min, max } = g.boundingBox
  return { w: max.x - min.x, h: max.y - min.y, d: max.z - min.z, low: min.y, tris: g.index.count / 3 }
}
const near = (got, real, what, slack = 0.08) =>
  assert.ok(Math.abs(got / real - 1) <= slack, `${what} : ${got.toFixed(2)} m pour ${real} m`)

// Ordres de grandeur usuels relevés hors du code : longueur, largeur sans
// rétroviseurs et hauteur de caisse du type de véhicule. Ces nombres sont
// écrits ici à la main et ne viennent pas du catalogue.
const fleet = {
  citadine: [3.6, 1.65, 1.5],
  compacte: [4.3, 1.8, 1.45],
  berline: [4.75, 1.85, 1.45],
  suv: [4.6, 1.85, 1.68],
  pickup: [5.3, 1.87, 1.8],
  kei: [3.4, 1.48, 1.75],
  fourgon: [5.5, 2.05, 2.5],
  'kei-truck': [3.4, 1.48, 1.8],
  ordures: [8.5, 2.5, 3.4],
  'grande-echelle': [10, 2.5, 3.3],
  betonniere: [8.7, 2.5, 3.7],
  semi: [16, 2.5, 4],
  bus: [12, 2.55, 3.1],
  'bus-articule': [18, 2.55, 3.1],
  pelleteuse: [9, 2.8, 3.1],
  chargeuse: [6.8, 2.5, 3.2],
  tracteur: [4.2, 2.1, 2.8],
}
test('Échelle · les véhicules tiennent les cotes du réel, à huit pour cent', () => {
  for (const [id, [L, W, H]] of Object.entries(fleet)) {
    const spec = vehicleById.get(id)
    near(spec.L, L, id + ' longueur')
    near(spec.W, W, id + ' largeur')
    near(spec.H, H, id + ' hauteur')
    near(box(forgeVehicle(spec)).d, L, id + ' longueur construite')
  }
})
test('Échelle · aucun modèle ne déborde de sa longueur annoncée', () => {
  for (const spec of vehicles) {
    const b = box(forgeVehicle(spec))
    near(b.d, spec.L, spec.id, 0.1)
    assert.ok(b.low > -0.05 && b.low < 0.05, spec.id + ' posé au sol')
    assert.ok(b.tris < 18000, spec.id)
  }
})
test('Échelle · diamètres de roue : voiture, poids lourd, vélo', () => {
  for (const [id, real] of [['citadine', 0.57], ['berline', 0.66], ['suv', 0.72], ['velo-route', 0.68], ['moto-125', 0.6], ['tracteur', 1.6]])
    near(2 * vehicleById.get(id).R, real, id)
})

// Largeur, hauteur, profondeur ; null quand la cote dépend de l'usage.
const street = {
  'panneau-sens': [0.65, null, null],
  hydrant: [null, 0.75, null],
  potelets: [null, 1, null],
  'boite-postale-us': [0.5, 1.22, 0.53],
  'boite-rouge': [0.48, 1.6, 0.48],
  cabine: [0.9, 2.4, 0.9],
  abribus: [4, 2.5, 1.5],
  banc: [1.8, 0.85, 0.6],
  arceaux: [null, 0.8, 0.75],
  'barriere-police': [2.2, 1.1, null],
  'glissiere-beton': [3, 0.9, 0.6],
  glissiere: [4, 0.75, null],
  cuve: [1.2, 1.16, 1],
  conteneur: [2.44, 2.59, 6.06],
  toilettes: [1.1, 2.3, 1.1],
  distributeur: [2, 1.83, 0.8],
  caddie: [0.57, 1.02, 1],
  palettes: [1.2, 0.88, 1],
}
test('Échelle · mobilier, signalisation et fret', () => {
  for (const [id, real] of Object.entries(street)) {
    const b = box(forgeProp(propById.get(id)))
    ;[b.w, b.h, b.d].forEach((v, i) => real[i] && near(v, real[i], id + ' ' + 'xyz'[i], 0.1))
  }
  // Trois bacs de 240 litres côte à côte, 1,08 m de haut et 0,74 de fond.
  const bins = box(forgeProp(propById.get('poubelles')))
  near(bins.h, 1.08, 'bac roulant')
  near(bins.d, 0.77, 'bac roulant, trois bacs de biais')
  // Un panneau routier se lit au-dessus des têtes.
  const stop = box(forgeProp(propById.get('panneau-stop')))
  near(stop.h, 3, 'panneau stop')
  assert.ok(stop.w > 0.75 && stop.w < 0.98, 'octogone de 0,80 m entre plats ' + stop.w)
})
test('Échelle · une charge de fret garde l’empreinte exacte de son obstacle', () => {
  for (const [name, w, h, d] of [
    ['crate', 2.4, 2.2, 2.4],
    ['crate', 1.4, 1.3, 1.4],
    ['crate', 0.9, 0.8, 0.7],
    ['boxes', 3.2, 1.4, 1.6],
    ['boxes', 5, 2, 2],
    ['divider', 3.2, 0.9, 0.6],
  ])
    for (const fine of [true, false]) {
      const b = box(forgeShape(name, [w, h, d], fine))
      for (const [got, want] of [[b.w, w], [b.h, h], [b.d, d]])
        assert.ok(Math.abs(got - want) < 0.07, [name, w, h, d, fine, got, want].join(' '))
      assert.ok(b.low > -0.02)
    }
})
test('Échelle · un étage mesure entre 2,70 et 3,50 m', () => {
  assert.ok(rise >= 2.7 && rise <= 3.5)
})
