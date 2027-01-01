import { admissions } from './aster-desk.mjs'
import { drillFloor } from './dodge-art.mjs'
import { pilotArchive } from './pilot-art.mjs'
import { annex } from './hangar-art.mjs'
import * as T from 'three'
import { batch } from './world-batch.mjs'
import { fittings, finishMetal, paint, weathering } from './cabin-finish.mjs'
import { staff } from './base.mjs'
import { randomSource } from './world-art.mjs'

const ink = 0x171d20,
  slate = 0x36474c,
  rust = 0xaa4725,
  brass = 0xcb8840
const steel = 0x6d7978,
  sand = 0xd4c19b,
  pine = 0x92603e,
  cream = 0xffe6b5
const halfPi = Math.PI / 2
const lamps = [
  [-5.68, -2.7],
  [5.68, -2.7],
  [-2.35, -2.7],
  [2.35, -2.7],
  [-5.68, 3.2],
  [5.68, 3.2],
  [1.71, 3.2],
]
const orange = 0xf89937

function textures(random, fixtures) {
  const signs = [
    'ARMURERIE',
    'INFIRMERIE',
    'CONTRATS',
    'EMBARQUEMENT',
    'ACCUEIL',
    'STAND DE TIR',
    'REFUGE    /    13',
    'LA MER NOUS GARDE',
  ]
  const labels = paint(1024, 1024, (c, w) => {
    for (let i = 0; i < 8; i++) {
      const y = i * 128
      c.fillStyle = ['#492a1c', '#0a4140', '#2b3536', '#97380e', '#314044', '#4a3525', '#934625', '#182322'][
        i
      ]
      c.fillRect(0, y, w, 128)
      c.strokeStyle = [
        '#ed9748',
        '#71eacf',
        '#fbca79',
        '#ffba68',
        '#7eaeac',
        '#eeb658',
        '#ffcb97',
        '#908776',
      ][i]
      c.lineWidth = 4
      c.strokeRect(7, y + 6, w - 14, 116)
      c.fillStyle = c.strokeStyle
      for (const x of [39, 80, w - 93, w - 52]) {
        c.beginPath()
        c.moveTo(x, y + 21)
        c.lineTo(x + 24, y + 21)
        c.lineTo(x + 8, y + 108)
        c.lineTo(x - 16, y + 108)
        c.fill()
      }
      c.fillStyle = '#ffedcd'
      c.font = '900 96px sans-serif'
      c.textAlign = 'center'
      c.fillText(signs[i], w / 2, y + 97, w - 247)
      for (let j = 0; j < 2300; j++) {
        c.fillStyle = '#140d0975'
        c.fillRect(random() * w, y + random() * 128, random() * 7, random() * 4)
      }
    }
  })
  const tile = paint(512, 512, (c) => {
    c.fillStyle = '#b4b1a6'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 40000; i++) {
      c.fillStyle = random() > 0.5 ? '#54433225' : '#ffedd535'
      c.fillRect(random() * 512, random() * 512, random() * 4, random() * 8)
    }
    for (let i = 0; i < 4; i++) {
      c.fillStyle = '#24282a7a'
      c.fillRect(0, 128 * i, 512, 4)
      c.fillRect((i % 2) * 256, 128 * i, 4, 128)
    }
    for (let i = 0; i < 40; i++) {
      const n = random() * 512
      c.fillStyle = '#37221b4c'
      c.fillRect(n, 0, random() * 2, random() * 395)
    }
    for (let i = 0; i < 14; i++) {
      let x = random() * 512,
        y = random() * 420
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 7; j++) {
        x += (random() - 0.45) * 12
        y += random() * 16
        c.lineTo(x, y)
      }
      c.lineWidth = 0.85 + random() * 0.8
      c.strokeStyle = '#28212060'
      c.stroke()
    }
    weathering(c, random, 69)
    for (let i = 0; i < 45; i++) {
      c.fillStyle = '#35221629'
      c.fillRect(random() * 512, 0, random() * 15, random() * 280)
    }
  })
  const deck = paint(1024, 1024, (c, w) => {
    c.scale(w / 16, w / 16)
    c.translate(8, 8)
    c.fillStyle = '#161c1e'
    c.fillRect(-8, -8, 16, 16)
    for (let i = -8; i < 8; i += 2)
      for (let j = -8; j < 8; j += 2) {
        c.fillStyle = random() > 0.5 ? '#7c807a' : '#81817a'
        c.fillRect(i, j, 1.98, 1.98)
      }
    c.fillStyle = '#efe2b8'
    for (const s of [-1, 1]) {
      c.fillRect(s * 3.35, -4.75, 0.05, 12.6)
      c.fillRect(s * 7, -1.62, 0.06, 4.49)
    }
    c.fillStyle = '#f0a52e'
    for (let i = -3; i < 3; i += 0.3) c.fillRect(i, -3.69, 0.2, 0.14)
    c.textAlign = 'center'
    c.font = '900 0.41px sans-serif'
    c.fillText('LIGNE DE TIR', 0, -3.13)
    for (let j = 0; j < 48000; j++) {
      c.fillStyle = random() > 0.5 ? '#141c2340' : '#e0cec030'
      c.fillRect(random() * 16 - 8, random() * 16 - 8, random() * 0.054, random() * 0.086)
    }
    // Glazing projects the late-afternoon light across the worn range floor.
    for (const z of [-3.57, 0.49, 4.55]) {
      c.save()
      c.transform(1, -0.28, 0, 1, 1.1, z - 1.54)
      c.shadowColor = '#ffdd8d65'
      c.shadowBlur = 16
      for (let i = 0; i < 5; i++) {
        c.fillStyle = '#fff0bb3b'
        c.fillRect(0, 0.63 * i, 1.1, 0.54)
        c.fillRect(1.23, 0.63 * i, 1.1, 0.54)
      }
      c.shadowBlur = 0
      c.restore()
    }
    for (let j = 0; j < 9; j++) {
      const cx = (random() - 0.5) * 15,
        cz = (random() - 0.5) * 10
      const stain = c.createRadialGradient(cx, cz, 0, cx, cz, 0.8)
      stain.addColorStop(0, '#2d221783')
      stain.addColorStop(1, '#2d221700')
      c.fillStyle = stain
      c.fillRect(cx - 0.8, cz - 0.8, 1.6, 1.6)
      for (let k = 0; k < 55; k++) {
        const a = random() * Math.PI * 2,
          d = random() ** 2
        c.fillStyle = '#2d221728'
        c.beginPath()
        c.ellipse(
          cx + d * Math.cos(a),
          cz + d * Math.sin(a),
          0.04 + random() * 0.09,
          0.016 + random() * 0.09,
          random(),
          0,
          Math.PI * 2,
        )
        c.fill()
      }
    }
    weathering(c, random, 44)
    for (const [x, z, width, depth] of fixtures) {
      for (let k = 1; k <= 8; k++) {
        c.fillStyle = '#1419202b'
        const r = 0.068 * k
        c.fillRect(x - width / 2 - r, z - depth / 2 - r, width + 2 * r, depth + 2 * r)
      }
    }
  })
  deck.anisotropy = 4
  const graffiti = paint(512, 512, (c) => {
    c.fillStyle = '#24282a'
    c.fillRect(0, 0, 512, 512)
    c.translate(264, 245)
    c.rotate(-0.11)
    c.strokeStyle = '#d6522e'
    c.lineWidth = 17
    c.beginPath()
    c.arc(0, 0, 167, 0, Math.PI * 2)
    c.stroke()
    c.fillStyle = '#d6522e'
    for (let i = 0; i < 32; i++) {
      const x = random() * 290 - 145
      c.fillRect(x, Math.sqrt(167 * 167 - x * x), random() * 4, random() * 72)
    }
    c.fillStyle = '#f6d9a8'
    c.font = '900 110px sans-serif'
    c.textAlign = 'center'
    c.fillText('NEX-13', -5, 25, 425)
    c.font = '900 35px sans-serif'
    c.fillText('ZONE ROUGE', 0, 82)
    for (let i = 0; i < 13000; i++) {
      c.fillStyle = random() > 0.42 ? '#0c090580' : '#a7846b2b'
      c.fillRect(random() * 600 - 300, random() * 600 - 300, random() * 6, random() * 4)
    }
  })
  const board = paint(1024, 512, (c, w, h) => {
    c.fillStyle = '#1f4140'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#90775c'
    c.fillRect(0, 0, 685, h)
    c.fillStyle = '#476a60'
    c.fillRect(15, 17, 648, h - 35)
    for (let y = 18; y < h - 48; y += 35)
      for (let x = 14; x < 615; x += 53) {
        if (x > 274 + 98 * Math.sin(y * 0.015) && y < 282) continue
        c.fillStyle = random() > 0.75 ? '#637463' : '#b7b08d'
        c.fillRect(x + 4, y + 3, 44, 28)
      }
    for (let i = 0; i < 9; i++) {
      const x = random() * 598 + 24,
        y = random() * 430 + 44
      c.strokeStyle = '#ff631e'
      c.lineWidth = 6
      c.beginPath()
      c.arc(x, y, 21, 0, Math.PI * 2)
      c.stroke()
      c.fillStyle = '#f93219'
      c.fillRect(x - 6, y - 6, 13, 13)
    }
    for (let j = 0; j < 3; j++) {
      c.save()
      c.translate(742 + (j % 2) * 34, 19 + j * 163)
      c.rotate(random() * 0.27 - 0.12)
      c.fillStyle = '#efddae'
      c.fillRect(0, 0, 197, 135)
      c.fillStyle = '#b93116'
      c.fillRect(93, 1, 14, 13)
      c.fillStyle = '#33271e'
      c.font = 'bold 22px monospace'
      c.fillText(['NEX-13', 'ZONE 04', 'AVIS DE VOL'][j], 13, 36)
      for (let k = 0; k < 6; k++) c.fillRect(12, 47 + 12 * k, 105 + random() * 62, 5)
      c.restore()
    }
  })
  const target = paint(256, 256, (c, w) => {
    c.fillStyle = '#292e31'
    c.fillRect(0, 0, w, w)
    for (const [r, color] of [
      [125, '#ede7d7'],
      [108, '#181e22'],
      [80, '#f4af41'],
      [68, '#1d2224'],
      [32, '#fc5026'],
    ]) {
      c.beginPath()
      c.arc(128, 128, r, 0, Math.PI * 2)
      c.fillStyle = color
      c.fill()
    }
    c.fillStyle = '#fff4d8'
    c.fillRect(124, 108, 8, 40)
    c.fillRect(108, 124, 40, 8)
  })
  const halo = paint(128, 128, (c) => {
    const radial = c.createRadialGradient(64, 64, 1, 64, 64, 64)
    radial.addColorStop(0, '#fff2e3bf')
    radial.addColorStop(0.21, '#ffd7af56')
    radial.addColorStop(1, '#ffb57200')
    c.fillStyle = radial
    c.fillRect(0, 0, 128, 128)
  })
  const pegboard = paint(256, 256, (c, w, h) => {
    c.fillStyle = '#7d8174'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < w; i += 16)
      for (let j = 0; j < h; j += 16) {
        c.fillStyle = '#b9bcaf'
        c.beginPath()
        c.arc(i + 8, j + 9, 3, 0, Math.PI * 2)
        c.fill()
        c.fillStyle = '#171d1d'
        c.beginPath()
        c.arc(i + 8, j + 8, 3, 0, Math.PI * 2)
        c.fill()
      }
    weathering(c, random, 32)
  })
  const lumber = paint(512, 256, (c, w, h) => {
    c.fillStyle = '#d5b590'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 1000; j++) {
      const a = random() * Math.PI,
        b = random() * h
      c.strokeStyle = j % 3 ? '#65280038' : '#fff0c538'
      c.lineWidth = random() * 0.91
      const x = random() * w - 120
      c.beginPath()
      c.moveTo(x, b)
      c.bezierCurveTo(x + 65, b + 5 * Math.sin(a), x + 200, b - 8 * Math.cos(a), x + random() * 240, b)
      c.stroke()
    }
    for (let j = 0; j < 4; j++) {
      c.fillStyle = '#291e1a'
      c.fillRect(0, j * 64, w, 2)
      c.fillStyle = '#f8eaca'
      c.fillRect(0, j * 64 + 2, w, 2)
    }
    weathering(c, random, 43)
  })
  const glowglass = paint(512, 256, (c, w, h) => {
    const grad = c.createLinearGradient(0, 0, 0, 256)
    grad.addColorStop(0, '#e4f6ff')
    grad.addColorStop(0.59, '#fff7dd')
    grad.addColorStop(1, '#a17f6a')
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 256; i++) {
      const y = random() * h
      c.fillStyle = '#1e191728'
      c.fillRect(random() * w, y, random() * 3, random() * h)
    }
    for (let i = 0; i < 17; i++) {
      const x = random() * w,
        y = random() * h
      c.strokeStyle = '#37322d78'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 13, y + 24)
      c.lineTo(x + 30, y + 39)
      c.lineTo(x + 28, y + 78)
      c.stroke()
    }
    weathering(c, random, 55)
  })
  const { panel, placard } = fittings()
  return { labels, tile, deck, board, target, halo, graffiti, pegboard, lumber, glowglass, panel, placard }
}

function structure({ box, beam, wall, pipe, label, quad }) {
  quad(
    [
      [-8, 0, 8],
      [8, 0, 8],
      [8, 0, -8],
      [-8, 0, -8],
    ],
    0xd7d3cb,
    'deck',
  )
  box(0, 6.32, 1.25, 16.3, 0.24, 13.8, slate, 0, 0, 0, 'panel')
  box(0, 3.2, 8.12, 16.5, 6.4, 0.24, ink)
  wall(0, 3.1, 7.99, 16, 6.2, Math.PI, 0xb4bbb5, 'tile', 4, 2)
  for (const s of [-1, 1]) {
    const x = 8 * s
    box(x + s * 0.11, 3.1, 1.24, 0.22, 6.26, 13.5, slate)
    wall(x - s * 0.02, 3.1, 1.24, 13.5, 6.2, -s * halfPi, 0xb6aca6, 'tile', 4, 2)
    wall(s * 5.77, 3.1, -5.43, 4.54, 6.2, 0, 0x939698, 'tile', 1.25, 2)
    box(s * 5.77, 3.1, -5.6, 4.56, 6.2, 0.29, slate)
    box(s * 5.81, 0.68, -5.38, 4.68, 1.36, 0.15, slate)
    box(s * 5.81, 1.39, -5.31, 4.68, 0.084, 0.08, brass)
    for (let n = 0; n < 3; n++) {
      const z = 4.55 - n * 4.06
      box(s * 7.91, 4.4, z, 0.15, 1.88, 3.55, ink)
      for (let i = -2; i <= 2; i++)
        for (let j = 0; j < 2; j++) {
          box(
            s * 7.78,
            4 + j * 0.81,
            z + i * 0.65,
            0.05,
            0.74,
            0.58,
            s === 1 ? [0xffbd79, 0xffe6c1][j] : [0x759ca9, 0xa2c8e3][j],
            0,
            0,
            0,
            'glowglass',
          )
        }
      box(s * 7.67, 3.93, z, 0.08, 0.19, 3.55, 0xa48058, 0, n === 1 ? 0.15 : -0.15, 0, 'lumber')
      for (const y of [3.52, 5.25]) box(s * 7.75, y, z, 0.26, 0.095, 3.54, steel)
      for (let i = -2; i <= 2; ++i) box(s * 7.726, 4.41, z + i * 0.65 - 0.316, 0.055, 1.72, 0.039, 0x444946)
    }
    for (let i = 0; i < 4; i++) {
      const z = -5.19 + i * 4.26
      if (s === 1 && i === 1) continue
      box(s * 7.82, 3, z, 0.32, 6, 0.24, ink)
      box(s * 7.83, 1.25, z, 0.34, 2.5, 0.29, rust)
      beam(s * 7.8, 3.5, z, s * 5.75, 5.94, z, 0.21, ink)
      if (s === 1) continue
      box(0, 5.84, z, 16, 0.22, 0.23, ink)
      box(0, 4.92, z, 16, 0.15, 0.15, ink)
      for (let j = -8; j < 8; j++)
        beam(j, j % 2 ? 5.84 : 4.92, z, j + 1, j % 2 ? 4.92 : 5.84, z, 0.063, steel)
    }
    for (let k = 0; k < 3; k++) {
      const x = s * (3.74 + k * 0.26)
      beam(x, 5.55, -5.33, x, 5.55, 8, 0.18, k === 0 ? rust : slate, 0.18, '', true)
    }
    for (let k = 0; k < 2; k++)
      for (let j = 0; j < 16; j++) {
        const p = (u) => [s * (u * 7.5), 4.8 - 0.93 * Math.sin(u * Math.PI), k * 6 - 3.6 + u * 1.1]
        beam(...p(j / 16), ...p((j + 1) / 16), 0.036, ink)
      }
  }
  // Rampe de départ et sas de retour.
  for (let i = 0; i < 17; i++) {
    box(7.91, 0.115 + i * 0.203, 0.65, 0.16, 0.19, 4, slate)
    box(7.81, 0.06 + i * 0.203, 0.65, 0.033, 0.038, 4, steel)
  }
  for (const s of [-1, 1]) {
    box(7.66, 1.8, 0.65 + s * 2.08, 0.24, 3.6, 0.18, orange)
    box(7.5, 1.85, 0.65 + s * 1.91, 0.08, 3.14, 0.074, 0xff8f2e, 0, 0, 0, 'lit')
    box(s * 0.81, 1.48, 7.83, 1.55, 2.97, 0.25, slate)
    box(s * 0.81, 1.96, 7.68, 1.04, 0.72, 0.08, ink)
    box(s * 0.81, 1.96, 7.63, 0.88, 0.57, 0.045, 0x4c8383, 0, 0, 0, 'lit')
    box(s * 0.32, 1.15, 7.64, 0.42, 0.072, 0.15, brass)
  }
  label(7.44, 2.88, 0.65, 3.76, -halfPi, 3)
  label(0, 3.37, 7.76, 3.14, Math.PI, 4)
  label(0, 4.41, 7.71, 5.74, Math.PI, 7)
  wall(-7.93, 1.93, -2.69, 1.76, 1.76, halfPi, 0xffffff, 'graffiti')
  for (const [x, z] of lamps) {
    pipe(x, 4.57, z, 0.06, 1.42, ink)
    pipe(x, 3.98, z, 0.31, 0.31, slate)
    for (let i = 0; i < 5; i++) pipe(x, 3.947 - i * 0.039, z, 0.34 + i * 0.113, 0.058, slate)
    pipe(x, 3.74, z, 0.83, 0.052, 0x413b32)
    pipe(x, 3.68, z, 0.58, 0.087, cream, 'lit')
  }
}
function equipment({ box, pipe, label, wall }, random) {
  // Deux établis, des étagères et des casiers.
  for (const s of [-1, 1]) {
    const x = s * 5.8
    box(x, 0.94, -4.55, 4, 0.16, 1.42, 0xbba582, 0, 0, 0, 'lumber')
    wall(x, 1.93, -5.13, 3.82, 1.78, 0, 0x838579, 'pegboard', 3, 1.5)
    box(x, 2.77, -4.966, 3.77, 0.074, 0.311, 0x41494e)
    box(x, 2.726, -4.93, 3.6, 0.022, 0.097, s > 0 ? 0xc1faff : 0xffe7b6, 0, 0, 0, 'lit')
    for (const k of [-1, 1]) {
      box(x + k * 1.912, 1.89, -4.99, 0.052, 1.86, 0.24, steel)
      for (let i = 0; i < 9; i++) box(x + k * 1.912, 1.1 + i * 0.192, -4.857, 0.022, 0.071, 0.018, ink)
    }
    box(x, 0.43, -4.68, 3.8, 0.85, 1.01, slate)
    box(x, 1.93, -5.24, 3.84, 1.8, 0.19, ink)
    label(x, 3.08, -5, 3.8, 0, s === 1 ? 1 : 0)
    for (let i = 0; i < 5; i++) {
      const px = x - 1.42 + i * 0.71
      for (const y of [0.23, 0.63]) {
        box(px, y, -4.1, 0.65, 0.31, 0.16, 0x727c77, 0, 0, 0, 'panel')
        wall(px + 0.18, y + 0.044, -4.014, 0.133, 0.067, 0, sand, 'placard')
        box(px, y, -4, 0.23, 0.06, 0.12, ink)
      }
      const px2 = px + random() * 0.18,
        y = 1.02 + random() * 0.061,
        pz = -4.15 - random() * 0.42
      pipe(px2, y + 0.1, pz, 0.123, 0.2, s === 1 ? cream : slate)
      pipe(px2, y + 0.22, pz, 0.106, 0.045, s === 1 ? rust : brass)
      pipe(px2, y + 0.114, pz, 0.127, 0.069, s === 1 ? 0x447880 : 0xb1aa84)
      box(px2 - 0.14, 1.031, pz, 0.186, 0.012, 0.22, sand, random())
      if (i < 3) box(px2 + 0.13, 1.061, -4.05, 0.14, 0.08, 0.23, 0x4c4945, random() * 0.3, 0, 0, 'panel')
    }
    for (const z of [4, 5.63, 7.3]) box(s * 7.52, 1.41, z, 0.95, 2.82, 0.095, ink)
    for (let i = 0; i < 4; i++) {
      const y = 0.12 + i * 0.68
      box(s * 7.52, y, 5.63, 1, 0.09, 3.2, steel)
      for (let j = 0; j < 4; j++) {
        const z = 4.39 + j * 0.82
        const height = 0.32 + random() * 0.23
        box(
          s * 7.49,
          y + 0.04 + height / 2,
          z,
          0.79,
          height,
          0.69,
          [0x868664, pine, 0x535f46, 0x724a36][(i + j) % 4],
        )
        box(s * 7.08, y + 0.23, z, 0.027, 0.11, 0.21, sand)
      }
    }
    for (let j = 0; j < 5; j++) {
      const px = x - s * (2.94 - 0.85 * j)
      box(px, 1.23, 7.32, 0.81, 2.46, 1.04, slate)
      box(px, 1.22, 6.76, 0.75, 2.27, 0.1, j === 3 ? rust : steel, 0, 0, 0, 'panel')
      for (let i = 0; i < 5; i++) box(px, 2.07 - i * 0.073, 6.7, 0.45, 0.024, 0.03, ink)
      box(px - 0.22, 1.11, 6.69, 0.06, 0.22, 0.07, ink)
    }
    const px = s * 4.4
    box(px, 0.49, 2.95, 1.3, 0.98, 1.24, 0x927357, 0, 0, 0, 'lumber')
    for (const k of [-1, 1]) box(px + k * 0.39, 0.49, 2.95, 0.11, 1.01, 1.26, slate)
    box(px, 1.15, 3, 0.75, 0.32, 0.61, 0x525d46)
    box(px, 1.31, 3, 0.79, 0.07, 0.63, 0x626e53)
    box(px, 1.16, 3.31, 0.24, 0.1, 0.049, ink)
  }
  // Présentoir d'armurerie.
  for (let i = 0; i < 3; i++) {
    const x = -6.66 + i * 0.85
    box(x, 1.82, -5.05, 0.17, 0.67, 0.15, steel)
    box(x, 2.37, -5.05, 0.071, 0.54, 0.08, steel)
    box(x, 1.34, -5.05, 0.21, 0.38, 0.16, pine)
    box(x + 0.14, 1.72, -5, 0.27, 0.12, 0.17, slate)
    box(x - 0.13, 1.62, -5, 0.08, 0.23, 0.15, slate, 0, 0, -0.17)
    box(x, 2.04, -5, 0.21, 0.31, 0.18, i === 2 ? rust : slate)
    box(x, 2.63, -5, 0.11, 0.085, 0.11, ink)
    pipe(x, 2.655, -5, 0.078, 0.132, ink)
    for (let n = 0; n < 6; n++) box(x, 2.207 - n * 0.051, -4.9, 0.168, 0.026, 0.015, ink)
    for (let n = 0; n < 4; n++) box(x, 1.328 - n * 0.057, -4.96, 0.14, 0.017, 0.024, ink)
    box(x + 0.144, 1.782, -4.948, 0.139, 0.23, 0.085, ink, 0, 0, 0.37)
    pipe(x - 0.146, 1.947, -4.98, 0.078, 0.265, ink)
    pipe(x - 0.146, 2.083, -4.98, 0.124, 0.086, steel)
    box(x - 0.094, 1.971, -4.983, 0.086, 0.073, 0.06, slate)
    box(x, 1.53, -4.944, 0.29, 0.041, 0.15, ink)
    box(x, 1.144, -4.99, 0.227, 0.061, 0.17, ink)
  }
  for (let i = 0; i < 9; i++) box(-4.75 + i * 0.045, 1.12, -4.28, 0.032, 0.19, 0.037, brass)
  // Infirmerie.
  box(5.8, 1.97, -5.08, 1.02, 1.02, 0.18, 0x802d22)
  box(5.8, 1.97, -4.96, 0.21, 0.79, 0.08, cream, 0, 0, 0, 'lit')
  box(5.8, 1.97, -4.96, 0.79, 0.21, 0.08, cream, 0, 0, 0, 'lit')
  for (const x of [4.52, 7.08]) {
    for (const y of [1.32, 1.96]) {
      box(x, y, -4.99, 0.99, 0.065, 0.37, steel)
      for (let i = 0; i < 4; i++) {
        const cx = x - 0.36 + i * 0.23,
          size = 0.12 + random() * 0.22
        pipe(cx, y + 0.041 + size * 0.5, -4.89, 0.155, size, i % 2 ? 0xaacccd : 0xc7955f)
        pipe(cx, y + 0.041 + size * 0.55, -4.89, 0.161, size * 0.48, cream)
        pipe(cx, y + 0.051 + size, -4.89, 0.117, 0.05, steel)
        pipe(cx, y + 0.097 + size, -4.89, 0.123, 0.064, i % 2 ? rust : 0x68828d)
        wall(cx, y + 0.041 + size * 0.55, -4.803, 0.1, 0.047, 0, sand, 'placard')
      }
    }
  }
  // Bureau des opérations.
  box(-7.71, 1.98, 0.65, 0.39, 2.15, 4.2, pine)
  wall(-7.5, 1.98, 0.65, 4.04, 1.99, halfPi, 0xffffff, 'board')
  box(-7.58, 0.82, 0.65, 0.92, 0.16, 4.35, pine)
  box(-7.58, 0.38, 0.65, 0.75, 0.7, 4.15, slate)
  label(-7.34, 3.31, 0.65, 3.86, halfPi, 2)
  for (const z of [0.16, 0.46, 0.88, 1.49]) box(-7.32, 0.916, z, 0.38, 0.021, 0.34, sand, z)
  box(-7.36, 1.12, 2.12, 0.33, 0.41, 0.69, ink)
  pipe(-7.33, 1.64, 2.33, 0.028, 0.76, ink)
  box(-7.17, 1.15, 2.06, 0.04, 0.14, 0.21, 0x65efde, 0, 0, 0, 'lit')
}

function range({ box, label, quad, wall, beam }) {
  box(0, 4.75, -5.53, 7.18, 3.26, 0.39, slate)
  label(0, 3.55, -5.24, 4.6, 0, 5)
  label(0, 4.31, -5.26, 4.67, 0, 6)
  box(0, 0.41, -5.1, 7.28, 0.82, 0.5, slate)
  wall(0, 0.41, -4.84, 7.23, 0.78, 0, 0x8e8f84, 'panel', 9)
  for (const x of [-2.15, 0, 2.15]) {
    for (const k of [-1, 1]) box(x + k * 0.42, 2.946, -9.6, 0.063, 0.12, 8.52, steel)
    for (let j = 0; j < 5; j++) box(x, 2.91, -6.85 - j * 1.45, 2.015, 0.143, 0.078, ink)
    for (let i = 0; i < 12; i++) {
      const offset = x + 0.537 * Math.cos(i * 3.46)
      beam(
        offset,
        0.944,
        -4.974,
        offset + 0.048,
        0.944,
        -4.974 + 0.047 * Math.sin(i),
        0.019,
        brass,
        0.019,
        '',
        true,
      )
    }
  }
  box(0, 0.87, -5.1, 7.28, 0.12, 0.59, pine, 0, 0, 0, 'lumber')
  for (const s of [-1, 1]) {
    box(s * 3.55, 1.58, -5.28, 0.24, 3.17, 0.23, ink)
    box(s * 3.56, 1.55, -5.14, 0.11, 2.98, 0.08, orange, 0, 0, 0, 'lit')
    wall(s * 3.54, 1.67, -9.6, 8.94, 3.34, -s * halfPi, 0x5b625e, 'tile', 3)
  }
  quad(
    [
      [-3.6, 0, -5],
      [3.6, 0, -5],
      [3.6, 0, -14],
      [-3.6, 0, -14],
    ],
    0x787263,
    'tile',
    2,
    3,
  )
  box(0, 3.22, -9.74, 7.6, 0.24, 8.68, ink)
  wall(0, 1.65, -14, 7.2, 3.3, 0, 0x655f59, 'tile', 3)
  for (let i = -1; i <= 1; i++) {
    const x = i * 2.15
    box(x, 0.016, -9.5, 0.092, 0.01, 8.63, brass)
    box(x, 3.07, i ? -10 : -13, 1.9, 0.13, 0.31, cream, 0, 0, 0, 'lit')
    for (let j = -3; j <= 3; j++) box(x + 0.31 * j, 1.5, -13.93, 0.03, 3, 0.041, steel)
  }
}

// Le tableau est lisible depuis la circulation centrale et reflète le profil
// courant dès que le joueur ferme une commande de construction.
function workshop(root, maps, b) {
  const x = -6.91,
    z = 5.61
  b.box(x - 0.08, 1.66, z, 0.18, 1.43, 2.95, ink)
  for (const s of [-1, 1]) {
    b.box(x + 0.013, 1.65, z + s * 1.41, 0.054, 1.43, 0.1, brass)
    for (let i = 0; i < 6; i++) b.box(x + 0.064, 1.06 + i * 0.22, z + s * 1.41, 0.045, 0.086, 0.084, steel)
    b.box(x + 0.03, 0.79, z + s * 0.81, 0.096, 0.084, 1.31, slate)
    b.box(x + 0.03, 2.48, z + s * 0.81, 0.096, 0.084, 1.31, slate)
  }
  const screen = document.createElement('canvas')
  screen.width = 1024
  screen.height = 480
  const map = (maps.workshop = new T.CanvasTexture(screen))
  map.colorSpace = T.SRGBColorSpace
  const display = new T.Mesh(new T.PlaneGeometry(2.62, 1.235), new T.MeshBasicMaterial({ map }))
  display.rotation.y = halfPi
  display.position.set(x + 0.021, 1.66, z)
  root.add(display)
  let previous
  return (base) => {
    if (!base) return
    const code = [base.power, base.lab, base.garage, base.arsenal, base.duty].join('-')
    if (code === previous) return
    previous = code
    const ctx = screen.getContext('2d')
    ctx.fillStyle = '#111f22'
    ctx.fillRect(0, 0, 1024, 480)
    ctx.fillStyle = '#87eccc'
    ctx.font = 'bold 59px "Barlow Condensed",sans-serif'
    ctx.fillText('ATELIER  /  MASSILIA', 44, 82)
    ctx.font = 'bold 38px "Barlow Condensed",sans-serif'
    ctx.fillStyle = '#ffd38e'
    ctx.fillText('GÉNÉRATEUR  ' + base.power + ' / 3', 688, 77, 280)
    for (const [i, [k, name]] of [
      ['lab', 'LABORATOIRE'],
      ['garage', 'MÉCANIQUE'],
      ['arsenal', 'ARMURERIE'],
    ].entries()) {
      const left = 40 + i * 320
      ctx.fillStyle = base[k] ? '#224641' : '#302f2a'
      ctx.fillRect(left, 126, 302, 188)
      ctx.fillStyle = base[k] ? '#7effcb' : '#ffb16b'
      ctx.fillRect(left, 126, 302, 9)
      ctx.fillText(name, left + 26, 205, 252)
      ctx.fillStyle = '#d5dad3'
      ctx.fillText(base[k] ? 'EN LIGNE' : 'HORS LIGNE', left + 26, 268)
    }
    ctx.fillStyle = '#e2dbc8'
    ctx.fillText('PERMANENCE    /    ' + (staff[base.duty]?.[0] || 'Aucune affectation'), 44, 401, 933)
    map.needsUpdate = true
  }
}

// The two small crates in front of the lockers have a free outer ledge.
// The canister and bottles leave the ledge once the visitor reserves them.
export function shelterSupplies(root, maps) {
  const can = new T.Group(), bottles = new T.Group()
  can.name = 'SEC-13 · Bidon'
  bottles.name = 'SEC-13 · Eau'
  root.add(can, bottles)
  const b = batch(can, maps)
  const x = -3.88, z = 3.32, green = 0x555c36
  b.box(x, 1.17, z, 0.164, 0.36, 0.31, green, 0, 0, 0, 'steel')
  for (const y of [1.01, 1.336]) b.box(x, y, z, 0.17, 0.02, 0.317, 0x3b4028)
  for (const side of [-1, 1]) {
    b.beam(x+0.082, 1.24, z - side*0.106, x+0.082, 1.086, z + side*0.106, 0.018, green)
    b.box(x, 1.375, z + 0.022 + side * 0.086, 0.114, 0.074, 0.028, green)
    b.box(x + side * 0.044, 1.416, z + 0.022, 0.023, 0.024, 0.2, green)
  }
  b.pipe(x, 1.376, z - 0.121, 0.066, 0.057, rust)
  b.box(x + 0.086, 1.286, z, 0.01, 0.033, 0.195, sand)
  b.flush()
  const w = batch(bottles, maps)
  for (const pz of [2.99, 2.85]) {
    w.pipe(3.88, 1.093, pz, 0.104, 0.213, 0x327985)
    w.pipe(3.88, 1.122, pz, 0.106, 0.044, cream)
    w.pipe(3.88, 1.214, pz, 0.077, 0.034, 0x74acaf)
    w.pipe(3.88, 1.246, pz, 0.046, 0.037, ink)
    w.pipe(3.88, 1.269, pz, 0.05, 0.017, 0xcc7138)
  }
  w.flush()
  return (g) => {
    const r = g?.returnLog
    const ready = r && !g.watch && !g.drill && !g.prep ? r.rescued & ~r.spent & ~r.prepared : 0
    can.visible = !!(ready & 1)
    bottles.visible = !!(ready & 2)
  }
}

export function createShelter(scene, fixtures, target) {
  const random = randomSource(5317)
  const maps = textures(random, fixtures)
  const root = new T.Group()
  scene.add(root)
  const oldFog = scene.fog,
    oldBg = scene.background
  const fog = new T.Fog(0x362a23, 8, 35)
  scene.fog = fog
  scene.background = fog.color
  const room = new T.Group()
  root.add(room)
  const b = batch(room, maps)
  structure(b)
  equipment(b, random)
  range(b)
  const refreshBay = annex(root, maps, random)
  const refreshBoard = workshop(root, maps, b)
  const supplies = shelterSupplies(root, maps)
  const archive = pilotArchive(root, maps)
  const ward = admissions(root,maps)
  const exercise = drillFloor(root, maps)
  b.flush()
  finishMetal(room, maps)
  for (const obj of room.children) {
    if (obj.material?.map === maps.glowglass) {
      obj.material.emissiveMap = maps.glowglass
      obj.material.emissive.set(0xffe8cd)
      obj.material.emissiveIntensity = 0.76
    }
  }
  // Only refresh the holes on a new shot. All three paper cards share
  // a geometry and two materials. The cut in the paper has a light rim.
  const holeGeo = new T.CircleGeometry(0.012, 8)
  const holeMaterials = [0xe3d3bb, 0x11151b].map((color) => new T.MeshBasicMaterial({ color }))
  const stamp = new T.Matrix4()
  let previousSeries, previousShots
  const targets = []
  const paper = new T.MeshBasicMaterial({ map: maps.target })
  const card = new T.PlaneGeometry(1.17, 1.17)
  for (const lane of [-1, 0, 1]) {
    const mesh = new T.Mesh(card, paper)
    const rail = new T.Mesh(
      new T.BoxGeometry(0.046, 1.59, 0.05),
      new T.MeshBasicMaterial({ color: 0x28272a }),
    )
    rail.position.set(0, 1.28, -0.05)
    mesh.add(rail)
    root.add(mesh)
    const marks = holeMaterials.map((material) => {
      const holes = new T.InstancedMesh(holeGeo, material, 120)
      holes.frustumCulled = false
      holes.count = 0
      mesh.add(holes)
      return holes
    })
    targets.push({ lane, mesh, marks })
  }
  const ambient = new T.HemisphereLight(0xffece0, 0xb6cfdf, 1.14)
  const key = new T.DirectionalLight(0xffcb95, 1.35)
  key.position.set(4, 5, 4)
  const amber = new T.PointLight(0xff9d43, 48, 13, 1.6)
  const cyan = new T.PointLight(0x6bb2ea, 28, 12, 1.6)
  amber.position.set(4, 3.32, -2.62)
  cyan.position.set(-5.4, 3.1, -2.4)
  const flood = new T.PointLight(0xffe0b0, 23, 9, 1.65)
  flood.position.set(0, 2.83, -7.07)
  root.add(ambient, key, amber, cyan, flood)
  const bloom = new T.SpriteMaterial({
    map: maps.halo,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  for (const [x, z] of lamps) {
    const lamp = new T.Sprite(bloom)
    lamp.position.set(x, 3.56, z)
    lamp.scale.set(3.21, 3.21, 1)
    root.add(lamp)
  }
  const dust = []
  for (let i = 0; i < 290; i++) dust.push(random() * 15 - 7.5, random() * 4.6, random() * 12 - 5)
  const mote = new T.BufferGeometry()
  mote.setAttribute('position', new T.Float32BufferAttribute(dust, 3))
  const particles = new T.Points(
    mote,
    new T.PointsMaterial({
      size: 0.022,
      color: 0xffe6bc,
      transparent: true,
      opacity: 0.61,
      depthWrite: false,
    }),
  )
  root.add(particles)
  function update(time, phase, extraction, game) {
    refreshBay(game)
    refreshBoard(game?.base)
    supplies(game)
    archive(game)
    ward(game)
    exercise(game)
    const series = game?.range?.series
    const refresh = previousSeries !== series || previousShots !== game?.shots
    previousSeries = series
    previousShots = game?.shots
    for (const { lane, mesh, marks } of targets) {
      const { x, y, z } = target(lane, time, !!series)
      if (refresh) {
        const points = series?.flat().filter((pt) => pt.lane === lane) || []
        marks.forEach((holes, i) => {
          holes.count = Math.min(points.length, holes.instanceMatrix.count)
          const scale = i ? 0.79 : 1
          for (let j = 0; j < holes.count; ++j) {
            const pt = points[j]
            stamp.makeScale(scale, scale, 1).setPosition(pt.x, pt.y, i ? 0.007 : 0.004)
            holes.setMatrixAt(j, stamp)
          }
          holes.instanceMatrix.needsUpdate = true
          holes.visible = holes.count > 0
        })
      }
      mesh.position.set(x, y, z)
      mesh.visible = !game?.watch && !game?.drill
    }
    const pulse = 0.98 + 0.02 * Math.sin(time * 5) + 0.016 * Math.sin(time * 12)
    amber.color.set(game?.watch ? 0xff391e : 0xffad59)
    amber.intensity = game?.watch ? 30 + 22 * Math.sin(time * 5) : 48 * pulse
    bloom.opacity = 0.76 * pulse
    particles.position.set(0.36 * Math.sin(time * 0.7), 0.24 * Math.cos(time * 0.68), 0)
  }
  update(0)
  function dispose() {
    scene.remove(root)
    if (scene.fog === fog) scene.fog = oldFog
    if (scene.background === fog.color) scene.background = oldBg
    const resources = new Set(Object.values(maps))
    root.traverse((obj) => {
      if (obj.isInstancedMesh) resources.add(obj)
      if (obj.geometry && !obj.isSprite) resources.add(obj.geometry)
      if (obj.material) resources.add(obj.material)
    })
    for (const item of resources) item.dispose()
  }
  return { update, dispose }
}
