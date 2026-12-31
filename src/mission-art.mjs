import * as T from 'three'
import { batch } from './world-batch.mjs'
import { bunker, canExtract, reports } from './mission.mjs'
import { paint } from './world-art.mjs'

const coal = 0x1d2428,
  plate = 0x585f5b,
  steel = 0x929d97,
  amber = 0xe39332
function placard(text) {
  return paint(512, 96, (ctx, w, h) => {
    ctx.fillStyle = '#192725'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#c2cdc1'
    ctx.lineWidth = 3
    ctx.strokeRect(5, 5, w - 10, h - 10)
    ctx.fillStyle = '#d5dfcc'
    ctx.font = '600 55px "Barlow Condensed",sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText(text, w / 2, 67, w - 44)
  })
}
function indicator(parent, x, y, z, width) {
  const light = new T.Mesh(new T.BoxGeometry(width, 0.074, 0.058), new T.MeshBasicMaterial())
  light.position.set(x, y, z)
  parent.add(light)
  return light.material.color
}
export function missionSite(city, textures) {
  const b = batch(city, {
    ...textures,
    bunker: placard('SAS  03   /   DOUANES'),
    panel: placard('VHF   •   16'),
  })
  const lights = reports.map(({ x, z }) => {
    const v = z - 0.81
    b.box(x, 0.65, v, 1.1, 1.3, 0.74, plate, 0, 0, 0, 'steel')
    b.box(x, 1.33, v, 1.16, 0.08, 0.84, coal)
    b.box(x, 1, v + 0.38, 0.93, 0.49, 0.052, coal)
    b.wall(x, 1.106, v + 0.411, 0.52, 0.1, 0, 0xffffff, 'panel')
    for (let i = 0; i < 8; i++) {
      b.box(x, 0.17 + i * 0.061, v + 0.369, 0.79, 0.029, 0.048, coal, -0.26)
      b.box(x - 0.4 + i * 0.115, 0.83, v + 0.412, 0.057, 0.086, 0.04, i < 2 ? amber : steel)
    }
    for (const s of [-1, 1]) {
      b.box(x + 0.49 * s, 0.66, v + 0.378, 0.033, 1.26, 0.048, steel)
      b.pipe(x + 0.34 * s, 2.1, v - 0.24, 0.06, 1.7, steel)
      b.beam(x + 0.34 * s, 2.95, v - 0.24, x, 3.54, v - 0.24, 0.047, steel)
      for (let i = 0; i < 4; i++) {
        b.beam(x - 0.34 * s, 1.41 + i * 0.38, v - 0.24, x + 0.34 * s, 1.79 + i * 0.38, v - 0.24, 0.018, plate)
      }
    }
    b.pipe(x, 3.25, v - 0.24, 0.049, 3.8, plate)
    for (let i = 0; i < 6; i++) b.box(x, 4.96 - 0.19 * i, v - 0.24, 1.45 - 0.14 * i, 0.026, 0.032, steel)
    b.box(x, 5.19, v - 0.24, 0.09, 0.13, 0.09, amber, 0, 0, 0, 'lit')
    return indicator(city, x, 0.972, v + 0.425, 0.57)
  })
  // Façade sud du bâtiment des douanes. Les deux vantaux coulissent
  // derrière les montants pendant l'évacuation.
  const x = bunker.x,
    z = -42.56
  b.box(x, 1.56, z - 0.08, 4.04, 3.13, 0.37, 0x64695f, 0, 0, 0, 'rough')
  b.box(x, 1.28, z + 0.14, 2.78, 2.56, 0.12, 0x0c1012)
  b.box(x, 3.15, z + 0.34, 4.38, 0.14, 1.26, plate, 0, 0, 0, 'steel')
  b.wall(x, 2.86, z + 0.17, 2.42, 0.4, 0, 0xffffff, 'bunker')
  for (const s of [-1, 1]) {
    b.box(x + s * 1.73, 1.3, z + 0.34, 0.72, 2.6, 0.47, 0x434844, 0, 0, 0, 'rough')
    for (let i = 0; i < 6; i++) {
      b.box(x + s * 1.44, 0.2 + i * 0.4, z + 0.586, 0.11, 0.21, 0.03, amber, 0, 0, -0.32)
      b.box(x + s * 1.88, 0.18 + i * 0.43, z + 0.582, 0.061, 0.061, 0.04, steel)
    }
  }
  b.box(x + 1.63, 1.24, z + 0.64, 0.32, 0.56, 0.14, coal)
  b.box(x + 1.63, 1.24, z + 0.712, 0.235, 0.28, 0.02, steel)
  b.flush()
  const doorLight = indicator(city, x + 1.63, 1.44, z + 0.72, 0.24)
  const doors = [-1, 1].map((s) => {
    const leaf = new T.Group()
    const block = batch(leaf, textures)
    block.box(0, 1.27, 0, 1.34, 2.54, 0.12, 0x405554, 0, 0, 0, 'steel')
    for (let i = 0; i < 5; i++) block.box(0, 0.29 + i * 0.47, 0.075, 1.32, 0.08, 0.074, plate)
    block.box(-s * 0.56, 1.27, 0.086, 0.06, 2.55, 0.09, coal)
    block.box(-s * 0.36, 1.16, 0.18, 0.05, 0.33, 0.06, amber)
    block.flush()
    leaf.position.z = z + 0.285
    city.add(leaf)
    return leaf
  })
  return (g) => {
    const m = g.mission
    lights.forEach((v, i) => {
      v.setHex(i !== m.chapter || !m.recovered ? 0x883d20 : m.transmitted ? 0x67ffb1 : 0xffae33)
      if (i === m.chapter && m.transmitting) v.multiplyScalar(0.63 + 0.36 * Math.cos(g.time * 11))
    })
    doorLight.setHex(canExtract(g, bunker) ? 0x6fffbe : 0xff4021)
    const open = g.extraction?.exit === bunker ? g.extraction.progress : 0
    const width = 0.675 + open * open * (3 - 2 * open) * 1.31
    doors[0].position.x = x - width
    doors[1].position.x = x + width
  }
}
