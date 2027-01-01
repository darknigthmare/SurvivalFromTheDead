import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { batch } from './world-batch.mjs'
import { paint } from './world-art.mjs'
import { furniture, rooms } from './bunker-layout.mjs'

const ink = 0x202c30,
  metal = 0x576a75,
  brass = 0xb69b77,
  enamel = 0xcabf9e,
  white = 0xe5e8e1,
  amber = 0xe99742,
  petrol = 0x247477,
  black = 0x12191e
let load, tank
export async function prepareVault() {
  load ??= new GLTFLoader().loadAsync(new URL('./art/bunker.glb', import.meta.url).href)
  try {
    tank = (await load).scene
  } catch {
    // Réessai à la partie suivante. Les volumes restent matérialisés hors ligne.
    load = null
  }
}
function tankUnit(x, z, parent) {
  const unit = tank.clone()
  unit.traverse((part) => {
    if (!part.isMesh) return
    part.material = part.material.clone()
    part.geometry = part.geometry.clone()
    part.castShadow = part.receiveShadow = true
  })
  unit.position.set(x, 0, z)
  unit.rotation.y = x > 48 ? -Math.PI / 2 : Math.PI / 2
  parent.add(unit)
}

const names = rooms.map((r) => [r.code, r.name.toUpperCase()])
names.push(
  ['!', 'TRAVÉE FRAGILE'],
  ['13', 'NEX-13   /   DOSSIER'],
  ['P', 'REGISTRE   M-217'],
  ['G', 'RÉARMEMENT'],
  ['Q', 'ISOLEMENT'],
  ['03', 'DOUANES   •   – 3'],
  ['←', 'ÉNERGIE   /   G'],
  ['↗', 'LABO   /   L'],
  ['X', 'ASCENSEUR DE FRET'],
  ['Y', 'SORTIE DE SECOURS'],
  ['!', 'DANGER   /   380 V'],
)
export function atlas() {
  return paint(768, names.length * 128, (c, w) => {
    names.forEach(([code, name], i) => {
      c.save()
      c.translate(0, i * 128)
      c.fillStyle = ['X', 'Y'].includes(code)
        ? '#0b5245'
        : code === '!'
          ? '#753019'
          : code === 'L' || code === '13'
            ? '#0c4e65'
            : '#17232d'
      c.fillRect(0, 0, w, 128)
      const grad = c.createLinearGradient(0, 0, 0, 128)
      grad.addColorStop(0, '#0006')
      grad.addColorStop(0.24, '#ffffff0d')
      grad.addColorStop(1, '#0004')
      c.fillStyle = grad
      c.fillRect(0, 0, w, 128)
      c.strokeStyle = '#c9d2c477'
      c.lineWidth = 2
      c.strokeRect(7, 7, w - 14, 114)
      c.fillStyle = code === '!' || code === 'G' ? '#faca73' : '#e6ecdc'
      c.fillRect(18, 18, 106, 92)
      c.font = '900 74px sans-serif'
      c.textAlign = 'center'
      c.fillStyle = '#19292a'
      if (code === '←' || code === '↗') {
        c.save()
        c.translate(71, 64)
        if (code === '↗') c.rotate((3 * Math.PI) / 4)
        c.beginPath()
        c.moveTo(-39, 0)
        c.lineTo(-5, -33)
        c.lineTo(-5, -9)
        c.lineTo(37, -9)
        c.lineTo(37, 9)
        c.lineTo(-5, 9)
        c.lineTo(-5, 33)
        c.closePath()
        c.fill()
        c.restore()
      } else c.fillText(code, 71, 91, 92)
      c.fillStyle = '#f0f3db'
      c.font = 'bold 76px "Barlow Condensed",sans-serif'
      c.fillText(name, 439, 91, w - 178)
      c.restore()
    })
  })
}
export function sign(b, x, y, z, yaw, i, w = 3.45) {
  const h = w / 6
  b.box(x, y, z, w + 0.082, h + 0.09, 0.1, ink, yaw)
  b.wall(
    x + Math.sin(yaw) * 0.052,
    y,
    z + Math.cos(yaw) * 0.052,
    w,
    h,
    yaw,
    0xffffff,
    'wayfinding',
    1,
    1 / names.length,
    0,
    (names.length - i - 1) / names.length,
  )
}

function fixtures(b, s, rand) {
  const { x, z, w, d, h, kind } = s
  const turn = d > w
  const [width, depth] = turn ? [d, w] : [w, d]
  const axis = turn ? Math.PI / 2 : 0
  function box(u, y, v, a, bh, c, color, key = '', yaw = 0) {
    b.box(x + (turn ? v : u), y, z + (turn ? -u : v), a, bh, c, color, axis + yaw, 0, 0, key)
  }
  function pipe(u, y, v, r, len, color) {
    b.pipe(x + (turn ? v : u), y, z + (turn ? -u : v), r, len, color)
  }
  const sides = [-1, 1]
  if (kind === 'generator') {
    box(0, 0.14, 0, width, 0.28, depth, ink, 'steel')
    box(0, h / 2 + 0.11, 0, width - 0.11, h - 0.22, depth - 0.08, amber, 'rough')
    box(0, h, 0, width, 0.13, depth, metal)
    for (const side of sides) {
      const t = side * depth * 0.5
      box(-width * 0.22, 1.3, t, width * 0.42, 1.38, 0.096, black)
      for (let i = 0; i < 17; i++)
        box(-width * 0.22, 0.68 + i * 0.079, t + side * 0.06, width * 0.4, 0.031, 0.072, metal)
      box(0.8, 1.28, t, 1.15, 0.88, 0.12, ink)
      for (let i = 0; i < 3; i++) {
        box(0.52 + i * 0.25, 1.5, t + side * 0.08, 0.17, 0.13, 0.06, 0xaccdc9, 'lit')
        box(0.55 + i * 0.24, 1.17, t + side * 0.07, 0.117, 0.23, 0.09, black)
        box(0.55 + i * 0.24, 1.08, t + side * 0.12, 0.147, 0.06, 0.12, amber)
      }
      box(1.7, 1.19, t, 0.13, 1.92, 0.1, ink)
      pipe(side * 1.72, 3.3, 0.51, 0.28, 2, ink)
      pipe(side * 1.72, 2.88, 0.51, 0.38, 0.15, brass)
    }
  } else if (kind === 'rack' || kind === 'low' || kind === 'shelves') {
    const n = kind === 'shelves' ? 5 : kind === 'low' ? 2 : 3
    const bays = Math.ceil(width / (kind === 'shelves' ? 0.34 : 0.95))
    for (const u of sides)
      for (const v of sides) {
        box(
          u * (width / 2 - 0.063),
          h / 2,
          v * (depth / 2 - 0.063),
          0.108,
          h,
          0.11,
          kind === 'rack' ? amber : metal,
        )
      }
    for (let j = 0; j < n; j++) {
      const y = 0.09 + (j * (h - 0.15)) / n
      box(0, y, 0, width, 0.079, depth, ink)
      for (let i = 0; i < bays; i++) {
        const u = ((i + 0.5 - bays / 2) * width) / bays
        const a = width / bays - 0.047,
          bh = ((0.61 + 0.28 * rand()) * (h - 0.15)) / n,
          c = depth * (0.72 + rand() * 0.16)
        const col =
          kind === 'shelves' ? (rand() < 0.25 ? 0x9d6943 : enamel) : rand() > 0.45 ? 0xac875c : 0x51635b
        box(u, y + 0.041 + bh / 2, 0, a, bh, c, col, 'rough')
        box(u, y + bh + 0.035, 0, a + 0.02, 0.08, c + 0.02, col)
        box(u - a * 0.28, y + bh * 0.5, 0, 0.043, bh, c + 0.022, ink)
        box(u + a * 0.13, y + bh * 0.54, 0, a * 0.33, bh * 0.21, c + 0.03, white)
        box(u + a * 0.13, y + bh * 0.55, 0, a * 0.28, 0.016, c + 0.032, metal)
      }
    }
    box(0, h, 0, width, 0.063, depth, metal)
  } else if (kind === 'tank') {
    b.pipe(x, h / 2, z, w * 0.88, h, metal, 'steel')
    for (const y of [0.22, h - 0.3]) b.pipe(x, y, z, w, 0.16, brass)
  } else if (kind === 'bed') {
    for (const side of sides) {
      box(side * 1, 0.43, 0, 0.16, 0.68, 1.06, metal)
      box(side * 0.95, 0.13, 0, 0.32, 0.11, 1.16, ink)
      box(side * 1.2, 0.92, 0, 0.06, 0.21, 1.21, white)
      box(0, 0.94, side * 0.585, 1.74, 0.043, 0.04, enamel)
      for (const i of sides) pipe(0.82 * i, 0.89, 0.58 * side, 0.036, 0.21, metal)
    }
    box(0, 0.66, 0, width, 0.12, depth, white)
    box(0, 0.79, 0, width - 0.1, 0.18, depth - 0.18, petrol, 'rough')
    box(0.78, 0.93, 0, 0.54, 0.11, 0.84, white, 'rough', 0.071)
    box(-0.41, 0.907, 0, 1.33, 0.071, 1.18, enamel, 'rough', -0.052)
    pipe(1.13, 1.6, 0.59, 0.041, 1.94, metal)
    box(1.03, 2.49, 0.59, 0.29, 0.04, 0.04, metal)
    box(0.96, 2.26, 0.59, 0.186, 0.33, 0.13, white)
    box(0.96, 2.34, 0.59, 0.19, 0.076, 0.134, petrol)
  } else if (kind === 'lockers') {
    box(0, h / 2, 0, width, h, depth - 0.12, black)
    const n = Math.floor(width / 0.58)
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5 - n / 2) * width) / n
      box(u, h / 2, 0, width / n - 0.033, h - 0.09, depth - 0.033, 0x527571, 'rough')
      for (let j = 0; j < 4; j++) box(u, h - 0.2 - j * 0.063, 0, 0.36, 0.033, depth, ink)
      box(u + 0.143, 1, 0, 0.069, 0.24, depth + 0.093, brass)
    }
  } else {
    const bench = kind === 'bench'
    const bottom = h * 0.79
    box(0, bottom * 0.5, 0, width - 0.126, bottom, depth - 0.23, ink)
    box(0, bottom, 0, width, 0.099, depth, white, 'rough')
    const n = Math.round(width / 0.81)
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5 - n / 2) * width) / n
      box(u, bottom * 0.54, 0, width / n - 0.046, bottom - 0.2, depth - 0.126, bench ? petrol : metal)
      box(u, bottom - 0.28, 0, 0.22, 0.036, depth - 0.079, white)
      if (kind === 'console') {
        box(u, bottom + 0.19, 0, 0.071, 0.26, 0.12, metal)
        box(u, bottom + 0.32, 0, 0.66, 0.37, 0.11, black)
        box(u, bottom + 0.32, 0, 0.62, 0.32, 0.113, 0x114755, 'lit')
        for (let j = 0; j < 4; j++) {
          box(
            u - 0.118,
            bottom + 0.408 - j * 0.053,
            0,
            0.12 + 0.17 * rand(),
            0.015,
            0.116,
            j === 0 ? 0xf3cb76 : 0x9bc7c3,
            'lit',
          )
          box(u + 0.172, bottom + 0.408 - j * 0.053, 0, 0.14 * rand(), 0.014, 0.116, 0x63c7ca, 'lit')
        }
        for (const side of sides) box(u, bottom + 0.087, 0.39 * side, 0.55, 0.033, 0.161, black, 'steel')
      } else if (bench) {
        for (let j = 0; j < 3; j++) {
          const v = (rand() - 0.5) * 1.76
          pipe(u, bottom + 0.16, v, 0.127, 0.21, white)
          pipe(u, bottom + 0.285, v, 0.088, 0.062, rand() < 0.5 ? petrol : amber)
          pipe(u, bottom + 0.16, v, 0.133, 0.066, ink)
        }
      } else box(u, bottom + 0.081, 0, 0.45, 0.05, 0.33, enamel, '', rand())
    }
  }
}
export function outfit(root, b, textures, rand) {
  const fallback = new T.Group()
  const basic = batch(fallback, textures)
  root.add(fallback)
  for (const s of furniture) {
    const special = s.kind === 'tank' && s.x > 35
    fixtures(special ? basic : b, s, rand)
  }
  basic.flush()
  // Les dossiers sont des objets distincts qui disparaissent à la prise.
  const copies = [
    [52, -47.1, 1.25],
    [-53, -46.48, 1.19],
  ].map(([x, z, y]) => {
    const f = new T.Group()
    f.position.set(x, y, z + 0.25)
    const q = batch(f, textures)
    q.box(0, 0, 0, 0.59, 0.082, 0.39, amber, -0.15)
    q.box(0, 0.058, 0, 0.398, 0.037, 0.315, white, -0.09)
    q.box(0, 0.08, 0, 0.083, 0.012, 0.34, 0x9e3b2e, -0.091)
    q.flush()
    root.add(f)
    return f
  })
  return (g) => {
    if (fallback.visible && tank) {
      fallback.visible = false
      for (const s of furniture) if (s.kind === 'tank' && s.x > 35) tankUnit(s.x, s.z, root)
    }
    copies[0].visible = !g.vault.dossier
    copies[1].visible = !g.vault.optional
  }
}
