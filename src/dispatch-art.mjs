import * as T from 'three'
import { batch } from './world-batch.mjs'
import {
  active13,
  site13,
  callBox,
  cabinet,
  battery,
  pump,
  finish13,
  routes13,
  blocked13,
} from './dispatch-layout.mjs'
import { locker } from './dispatch-crew.mjs'
const steel = 0x465059,
  ink = 0x202c2e,
  gold = 0xf08a25,
  ivory = 0xe0d5bf
export function equipment(parent, textures, board, circle) {
  const group = new T.Group()
  parent.add(group)
  const b = batch(group, textures)
  function consoleAt(p, code, big = false) {
    const x = p.x,
      z = p.z - 0.96
    const width = big ? 1.82 : 1.28
    b.box(x, 0.12, z, width + 0.2, 0.24, 0.68, 0x928979)
    b.box(x, 0.83, z, width, 1.31, 0.48, steel, 0, 0, 0, 'steel')
    b.box(x, 1.49, z + 0.023, width + 0.05, 0.067, 0.69, ink, 0, -0.074, 0, 'steel')
    b.box(x, 1.21, z + 0.246, width - 0.09, 0.37, 0.056, ink)
    b.box(x, 0.71, z + 0.262, width - 0.23, 0.44, 0.056, ink, 0, -0.06, 0, 'steel')
    b.pipe(x - 0.32, 0.87, z + 0.358, 0.061, 0.16, ivory, 'steel')
    for (let i = 0; i < 5; i++) {
      b.box(x + 0.12 + i * 0.066, 0.79, z + 0.298, 0.035, 0.149, 0.046, i < 3 ? gold : ivory, 0, 0, 0, 'lit')
      b.box(x, 0.316 + i * 0.031, z + 0.247, width * 0.7, 0.018, 0.036, ink)
    }
    for (const s of [-1, 1]) {
      b.box(x + s * (width * 0.5 - 0.056), 0.731, z + 0.253, 0.088, 0.99, 0.028, gold)
      for (let i = 0; i < 6; i++)
        b.box(x + s * (width * 0.5 - 0.056), 0.31 + i * 0.139, z + 0.271, 0.092, 0.07, 0.015, ink, 0, 0, 0.24)
    }
    if (big) {
      b.pipe(x - 0.71, 2.4, z, 0.026, 2.26, ink)
      b.pipe(x - 0.71, 3.54, z, 0.062, 0.14, 0xff7840, 'lit')
      for (let i = 0; i < 3; i++) b.box(x - 0.71, 2.89 + i * 0.134, z, 0.59 - i * 0.12, 0.028, 0.044, steel)
    }
    return board(group, x, 1.218, z + 0.281, 0, width - 0.13, 0.269, code)
  }
  const radio = consoleAt(callBox, '13', true)
  const lever = consoleAt(cabinet, 'B')
  const fuse = consoleAt(battery, 'D')
  const petrol = consoleAt(pump, 'P')
  const unit = new T.Group()
  group.add(unit)
  const kit = batch(unit, textures)
  kit.box(locker.x, 0.24, locker.z, 1.11, 0.48, 0.54, 0x7d8773, 0, 0, 0, 'steel')
  for (const s of [-1, 1]) kit.box(locker.x + s * 0.39, 0.25, locker.z, 0.086, 0.51, 0.56, ink)
  kit.box(locker.x, 0.35, locker.z + 0.28, 0.41, 0.068, 0.018, ivory)
  kit.pipe(locker.x, 0.65, locker.z, 0.17, 0.35, 0x79c4d2)
  kit.pipe(locker.x, 0.85, locker.z, 0.08, 0.063, ink)
  kit.flush()
  for (let i = 0; i < 13; i++) {
    const t = i / 12
    b.beam(
      pump.x + 0.47 + Math.sin(t * 5.4) * 0.165,
      1.29 - 0.99 * t,
      pump.z - 0.58,
      pump.x + 0.47 + Math.sin((t + 0.083) * 5.4) * 0.165,
      1.29 - 0.99 * (t + 0.083),
      pump.z - 0.58,
      0.046,
      ink,
    )
  }
  b.flush()
  const signals = routes13.map((p) => {
    const route = new T.Group()
    group.add(route)
    const b = batch(route, textures)
    circle(b, p)
    for (const x of [p.x - 3, p.x + 2]) {
      b.box(x, 1.68, p.z + 4.3, 0.09, 3.36, 0.1, steel)
      b.pipe(x, 3.57, p.z + 4.3, 0.15, 0.25, gold, 'lit')
    }
    b.box(p.x - 0.5, 3.02, p.z + 4.3, 5.08, 1.04, 0.156, ink)
    b.flush()
    const marks = [0, Math.PI].map((rot, i) =>
      board(route, p.x - 0.5, 3.05, p.z + 4.3 + (i ? -0.084 : 0.084), rot, 4.92, 0.94, p.code),
    )
    return { p, route, marks }
  })
  const sheet = new T.Mesh(
    new T.PlaneGeometry(10, 20),
    new T.MeshStandardMaterial({
      color: 0x375364,
      roughness: 0.19,
      metalness: 0.21,
      transparent: true,
      opacity: 0.57,
      depthWrite: false,
    }),
  )
  group.add(sheet)
  sheet.rotation.x = -Math.PI * 0.5
  sheet.position.set(114, 0.048, 99)
  return (g) => {
    group.visible = active13(g)
    if (!group.visible) return
    const s = site13(g)
    const working = blocked13(s)
    sheet.visible = !!(s && !s.powered)
    sheet.position.y = 0.045 + Math.min(0.083, (s?.clock ?? 0) * 0.009)
    radio(
      'SEC-13',
      working
        ? s.people.filter((a) => a.boarded).length + ' / 2 À BORD'
        : s
          ? 'FIN D’APPEL'
          : 'APPEL DE DÉTRESSE',
      working,
    )
    fuse('DÉRIVATION', s?.powered ? 'M2 + POMPE' : 'CIRCUIT E', !!s?.powered)
    petrol('GAZOLE', s?.powered ? Math.ceil(s.fuel) + ' L' : 'HORS LIGNE', !!s?.powered)
    lever('TREUIL SUD', s?.route === 'S' ? 'PASSAGE LIBRE' : 'DÉBRAYAGE', s?.route === 'S')
    unit.visible = !!(working && s.water)
    for (const { route, p, marks } of signals) {
      route.visible = !!(working && p === finish13(s))
      if (route.visible)
        for (const set of marks)
          set('SEC-13', s.stage === 'hold' ? Math.ceil(s.left) + ' s' : 'CONVOI ATTENDU', s.stage === 'hold')
    }
  }
}
