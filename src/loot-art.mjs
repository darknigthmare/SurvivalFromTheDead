import * as T from 'three'
import { Surface, nylon, metal, camo, shirt, surfaceMap } from './models-surface.mjs'
import { salvageKey } from './salvage.mjs'
import { forgeLoose } from './loose-stock.mjs'
import { contactMaterial } from './models-blades.mjs'
import { seat, trayOrder } from './tray-layout.mjs'

// Shared metric inserts. Each mesh is a representative package, not an
// integer count. Quantities are read from the same manifest by the bag.
const geometry = new Map()
const shell = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.71,
  metalness: 0.08,
  map: surfaceMap(),
})
const ink = 0x202827,
  silver = 0xadb4aa,
  ivory = 0xe7dcb6,
  brass = 0xc6a067
function model(key) {
  if (geometry.has(key)) return geometry.get(key)
  const g = new Surface(nylon)
  const strip = (x, y, z, w, d, color) => g.box(color, x, y, z, w, 0.002, d)
  const tube = (c, x, y, z, a, b, r) => g.tube(c, [x, y, z + a], [x, y, z + b], r, 12)
  const sticker = (x, y, z, width = 0.065) => {
    strip(x, y, z, width, 0.03, ivory)
    for (let j = 0; j < 12; j++)
      strip(x + (width * (j - 5.5)) / 15, y + 0.0012, z, 0.001 + (j % 3) * 0.00074, 0.019, ink)
  }
  if (key === 'medkit') {
    g.loft(
      0xa32e27,
      [
        [0, 0.001, 0, 0.18, 0.115],
        [0, 0.016, 0, 0.215, 0.15],
        [0, 0.082, 0, 0.215, 0.15],
        [0, 0.095, 0, 0.18, 0.128],
      ],
      16,
    )
    g.loft(
      0x612326,
      [
        [0, 0.041, 0, 0.22, 0.155],
        [0, 0.05, 0, 0.22, 0.155],
      ],
      16,
    )
    for (const s of [-1, 1]) {
      strip(0.071 * s, 0.095, 0, 0.012, 0.075, 0xe9a654)
      g.tube(0x8e3728, [s * 0.033, 0.035, -0.058], [s * 0.036, 0.041, -0.086], 0.006, 8)
    }
    tube(silver, 0.111, 0.048, 0, -0.024, 0.019, 0.005)
    g.tube(0x8e3728, [-0.036, 0.041, -0.086], [0.036, 0.041, -0.086], 0.006, 8)
    strip(0, 0.096, 0, 0.023, 0.077, 0xf2eed9)
    strip(0, 0.098, 0, 0.076, 0.023, 0xf2eed9)
  } else if (key === 'ammo') {
    g.tile = camo
    g.rail(0x464d3a, 0, 0.025, 0, 0.214, 0.045, 0.147, 0.009)
    g.rail(ink, 0, 0.047, 0, 0.201, 0.009, 0.133)
    g.tile = metal
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.021
      tube(brass, x, 0.066, 0, -0.047, 0.048, 0.009)
      tube(0xf3cb97, x, 0.066, 0, 0.049, 0.054, 0.0098)
      g.tube(0xb26541, [x, 0.066, -0.047], [x, 0.066, -0.069], 0.0078, 9, 0.0019)
    }
    strip(0, 0.078, 0.024, 0.195, 0.027, 0x64533a)
    sticker(0, 0.08, 0.022)
  } else if (key === 'water') {
    g.tile = metal
    for (const s of [-1, 1]) {
      const z = 0.042 * s
      const bottle = (c, a, b, r, t = r) => g.tube(c, [a, 0.043, z], [b, 0.043, z], r, 14, t)
      bottle(0x6a949a, -0.109, 0.061, 0.038)
      bottle(0x749aa1, 0.061, 0.079, 0.038, 0.016)
      bottle(0x467c98, 0.08, 0.106, 0.017)
      bottle(0xd0cead, -0.04, 0.018, 0.039)
      bottle(0x417c8b, -0.028, 0.009, 0.04)
      for (let j = 0; j < 4; j++) bottle(0x9eb7b5, -0.106 + 0.014 * j, -0.102 + 0.014 * j, 0.039)
    }
  } else if (key === 'food') {
    for (let i = 0; i < 2; i++) {
      const x = -0.051 + i * 0.102
      g.tile = shirt
      g.loft(
        i ? 0x9c7951 : 0x9c9063,
        [
          [x, 0.003, 0, 0.09, 0.165],
          [x, 0.032, 0, 0.105, 0.17],
          [x, 0.06, 0, 0.091, 0.156],
        ],
        12,
      )
      strip(x, 0.06, 0.008, 0.072, 0.089, i ? 0x64462f : 0x4c5132)
      for (let j = 0; j < 3; j++) strip(x, 0.062, 0.025 - j * 0.008, 0.045 - j * 0.006, 0.0025, ivory)
      sticker(x, 0.063, -0.022, 0.052)
    }
  } else if (key === 'armor') {
    g.rail(ink, 0, 0.028, 0, 0.216, 0.052, 0.155)
    g.tile = camo
    g.rail(0x60654f, 0, 0.066, 0.002, 0.21, 0.03, 0.146)
    for (const s of [-1, 1]) strip(s * 0.078, 0.081, 0, 0.016, 0.15, 0x333632)
    sticker(0.022, 0.082, -0.038)
    strip(-0.017, 0.082, 0.021, 0.081, 0.017, ink)
    strip(-0.023, 0.085, 0.021, 0.06, 0.003, ivory)
  } else if (key === 'parts') {
    g.tile = metal
    for (let i = 0; i < 3; i++) {
      const x = -0.059 + i * 0.057,
        z = 0.027 - i * 0.017
      g.tube(i === 1 ? silver : brass, [x, 0.002, z], [x, 0.061, z], 0.029, 6)
      g.tube(ink, [x, 0.061, z], [x, 0.064, z], 0.017, 12)
      g.tube(0x727975, [x, 0.064, z], [x, 0.071, z], 0.009, 10)
      for (let j = -1; j < 2; j++) tube(silver, 0.083 + j * 0.012, 0.026, 0, 0.021, 0.078, 0.005)
    }
    g.box(0x748079, -0.04, 0.019, -0.063, 0.128, 0.03, 0.019)
    for (let i = 0; i < 7; i++) g.box(0xb4bbb0, -0.1 + i * 0.019, 0.041, -0.064, 0.008, 0.027, 0.014)
  } else {
    g.tile = nylon
    g.rail(0x87937f, 0, 0.021, 0, 0.157, 0.039, 0.084)
    for (let j = 0; j < 6; j++) strip(0, 0.004 + 0.006 * j, 0, 0.16, 0.085, 0xbbba99)
    strip(0, 0.042, 0, 0.145, 0.074, 0x455b52)
    strip(0, 0.044, 0, 0.034, 0.087, ivory)
    for (const s of [-1, 1]) strip(0.057 * s, 0.044, 0, 0.017, 0.052, 0xabaa76)
  }
  const geo = g.build(0.42)
  geometry.set(key, geo)
  return geo
}
// Les matériaux de récupération reprennent leurs formes posées au sol.
const salvaged = { bandage: ['bandage', 1.35], cloth: ['chiffons', 1], tape: ['ruban', 1.25], wood: ['planches', 0.27], alcohol: ['alcool', 1], flare: ['fusees', 0.88] }
function salvage(key) {
  if (geometry.has(key)) return geometry.get(key)
  const [ware, size] = salvaged[key]
  const f = forgeLoose('ware', ware)
  f.run()
  const g = f.geometry()
  // Flacon couché ; planches débitées à la longueur du compartiment.
  if (key === 'alcohol') g.rotateZ(Math.PI / 2).translate(0.1, 0.036, 0)
  g.scale(size, key === 'wood' ? 0.75 : size, key === 'wood' ? 0.62 : size)
  geometry.set(key, g)
  return g
}
export function supplyMesh(key) {
  const item = Object.hasOwn(salvaged, key)
    ? new T.Mesh(salvage(key), contactMaterial())
    : new T.Mesh(model(key), shell)
  item.name = key
  item.castShadow = item.receiveShadow = true
  return item
}
export function tray(group) {
  const root = new T.Group()
  root.name = 'Contenu'
  root.visible = false
  group.add(root)
  let cache
  return (open, c) => {
    root.visible = !!(open > 0.04 && c?.items)
    if (!root.visible) return
    const code = salvageKey(c)
    if (cache === code) return
    cache = code
    root.clear()
    const keys = trayOrder.filter((key) => (key === 'cash' ? c.cash : c.items[key]))
    for (const key of keys) {
      const item = supplyMesh(key),
        at = seat(key, keys)
      item.position.set(at.x, at.y, at.z)
      item.scale.multiplyScalar(at.scale)
      if (at.lid) item.rotation.x = 1.38
      else if (key === 'cash') item.rotation.y = 0.035
      root.add(item)
    }
  }
}
