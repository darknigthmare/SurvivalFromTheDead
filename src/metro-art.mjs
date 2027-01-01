import { pilotPlatform } from './pilot-art.mjs'
import { emergencyCab, runArt } from './metro-tunnel-art.mjs'
import { brakeTime } from './metro-tunnel.mjs'
import { branchArt } from './metro-branch-art.mjs'
import { bellows, joinEnd } from './metro-link-art.mjs'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { paint, randomSource } from './world-art.mjs'
import { batch } from './world-batch.mjs'
import { canExtract } from './mission.mjs'
import {
  metroSolids,
  metroStops,
  leaks,
  current,
  platform,
  service,
  terminal,
  rearOffset,
} from './metro-layout.mjs'

let template, loading
export async function prepareMetro() {
  if (!loading) loading = new GLTFLoader().loadAsync(new URL('./art/metro.glb', import.meta.url).href)
  try {
    template = (await loading).scene
  } catch (error) {
    loading = null
    throw error
  }
}

const pi = Math.PI,
  ink = 0x19282b,
  steel = 0x63767b,
  trim = 0x98a5a2,
  brass = 0xeaa349,
  green = 0x0b8994
const signs = [
  ['FORT', '#095965'],
  ['SAINT-ROCH', '#984427'],
  ['↓   ACCÈS QUAIS', '#143654'],
  ['↑   SORTIE', '#11634a'],
  ['POMPES   →', '#865418'],
  ['←   POMPES', '#865418'],
  ['POSTE CENTRAL', '#905723'],
  ['⚠   HAUTE TENSION', '#93341a'],
  ['ÉVACUATION', '#1e547e'],
  ['←   FORT', '#104653'],
  ['ST-ROCH   →', '#804128'],
  ['DÉPÔT   A', '#164049'],
  ['DÉPÔT   B', '#164049'],
  ['GALERIE   →', '#104653'],
  ['←   GALERIE', '#104653'],
  ['01   TERMINUS', '#101c28'],
  ['JOLIETTE-BASSE', '#653825'],
  ['HORS SERVICE', '#842c1c'],
  ['GROUPE AUXILIAIRE', '#7b401b'],
  ['M2   •   DÉPÔT A', '#164049'],
  ['M2   •   DÉPÔT B', '#164049'],
  ['02   FRET', '#6c3919'],
  ['01   TERMINUS', '#01535a'],
  ['FREIN D’URGENCE', '#9b3623'],
  ['SORTIE  →   SAINT-ROCH', '#12614a'],
  ['LOCAL ÉLECTRIQUE', '#994815'],
  ['↑  SURFACE', '#12614a'],
  ['01  RAME', '#0b5375'],
]
function atlas() {
  return paint(768, signs.length * 128, (c) => {
    for (const [i, [name, color]] of signs.entries()) {
      c.save()
      c.translate(0, i * 128)
      c.fillStyle = color
      c.fillRect(0, 0, 768, 128)
      const glow = c.createLinearGradient(0, 0, 0, 128)
      glow.addColorStop(0, '#0006')
      glow.addColorStop(0.21, '#ffffff0d')
      glow.addColorStop(1, '#0005')
      c.fillStyle = glow
      c.fillRect(0, 0, 768, 128)
      c.strokeStyle = '#dee5dc88'
      c.lineWidth = 2
      c.strokeRect(9, 8, 750, 111)
      const tagged = [0, 1, 2, 8, 15].includes(i)
      if (tagged) {
        c.fillStyle = '#ffae3e'
        c.fillRect(20, 18, 120, 92)
        c.font = '900 58px sans-serif'
        c.fillStyle = '#162631'
        c.fillText('M2', 30, 86, 99)
      }
      c.fillStyle = '#fff7e2'
      c.textAlign = 'center'
      c.font = 'bold 80px sans-serif'
      c.fillText(name, tagged ? 450 : 384, 92, tagged ? 562 : 696)
      c.restore()
    }
  })
}
function plate(b, x, y, z, w, angle, i, h = w / 6) {
  const dx = Math.sin(angle),
    dz = Math.cos(angle)
  b.box(x, y, z, w + 0.11, h + 0.084, 0.112, ink, angle)
  b.wall(
    x + dx * 0.059,
    y,
    z + dz * 0.059,
    w,
    h,
    angle,
    0xf2f9ef,
    'wayfinding',
    0.992,
    0.977 / signs.length,
    0.004,
    (signs.length - 1 - i) / signs.length + 0.0005,
  )
}
function entrance(b, x, z, angle, i, street) {
  const accent = metroStops[i].tint
  function part(u, y, v, w, h, d, color, key = '') {
    b.box(
      x + u * Math.cos(angle) + v * Math.sin(angle),
      y,
      z - u * Math.sin(angle) + v * Math.cos(angle),
      w,
      h,
      d,
      color,
      angle,
      0,
      0,
      key,
    )
  }
  part(0, 1.42, 0, 3.54, 2.84, 0.18, 0x283739)
  part(0, 2.16, 0.101, 3.56, 1.32, 0.08, accent)
  for (const s of [-1, 1]) {
    part(s * 1.63, 1.26, 0.105, 0.27, 2.52, 0.12, trim)
    part(s * 1.63, 0.18, 0.18, 0.28, 0.36, 0.078, ink)
    part(s * 0.592, 1.118, 0.168, 1.153, 2.233, 0.051, 0x92a09f, 'steel')
    part(s * 1.35, 1.118, 0.173, 0.314, 2.233, 0.064, 0x6a726e)
    part(s * 0.516, 1.54, 0.21, 0.536, 0.544, 0.041, ink)
    for (let n = 0; n < 4; n++) part(s * 0.516, 1.388 + n * 0.099, 0.24, 0.487, 0.014, 0.025, steel)
    part(s * 0.5, 0.221, 0.21, 0.944, 0.058, 0.056, brass)
  }
  part(0, 0.034, 0.157, 3.19, 0.068, 0.36, steel)
  part(1.34, 1.21, 0.23, 0.234, 0.526, 0.072, ink)
  part(1.34, 1.275, 0.274, 0.143, 0.163, 0.024, 0x7dffbe, 'lit')
  part(0, 2.88, 0.18, 3.84, 0.103, 0.42, ink)
  part(0, 2.803, 0.286, 2.85, 0.042, 0.083, 0xdbfeff, 'lit')
  plate(b, x + Math.sin(angle) * 0.202, 2.52, z + Math.cos(angle) * 0.202, 3.24, angle, street ? 2 : 3, 0.47)
  if (street && i === 1) {
    part(0, 3.52, 0.535, 4.52, 1.41, 1.03, 0x343e45)
    part(0, 4.22, 0.644, 4.78, 0.111, 1.431, 0x145568)
    plate(b, x + Math.sin(angle) * 1.088, 3.56, z + Math.cos(angle) * 1.088, 4.27, angle, i)
  }
}
export function accesses(city) {
  const signs = atlas()
  const b = batch(city, { wayfinding: signs })
  for (const [i, s] of metroStops.entries()) {
    entrance(b, s.x, s.z, (s.direction * pi) / 2, i, true)
  }
  b.flush()
  return signs
}

// A dirty, crazed glaze. A second UV scale on the platform makes the floor
// coarser than the wall tiles without a second normal/colour pair.
function glaze(random) {
  return paint(512, 512, (c) => {
    c.fillStyle = '#555554'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 32)
      for (let x = 0; x < 512; x += 64) {
        const b = Math.floor(188 + 41 * random())
        c.fillStyle = 'rgb(' + b + ',' + (b + 1) + ',' + (b - 7) + ')'
        c.fillRect(x + 1, y + 1, 63, 31)
        c.fillStyle = '#ffffff33'
        c.fillRect(x + 1, y + 1, 63, 1)
        c.fillStyle = '#0001'
        c.fillRect(x + 1, y + 31, 63, 1)
        if (random() < 0.18) {
          c.fillStyle = '#30372c33'
          c.fillRect(x + random() * 34, y + 19, random() * 24, random() * 9)
        }
      }
    for (let i = 0; i < 155; i++) {
      const x = random() * 512,
        y = random() * 512,
        r = 8 + random() * 89
      const stain = c.createRadialGradient(x, y, 0, x, y, r)
      stain.addColorStop(0, '#3f2a1830')
      stain.addColorStop(1, '#36291f00')
      c.fillStyle = stain
      c.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    for (let i = 0; i < 4500; i++) {
      c.fillStyle = '#15171a35'
      c.fillRect(random() * 512, random() * 512, 1, 1 + random() * 3)
    }
  })
}
function railHall(b) {
  const { box, beam, wall, quad } = b
  const tunnel = platform.tunnel
  // Track bed, canted rails, sleepers, cable trench and emergency lighting.
  box(0, -1.288, -6.18, 190, 0.26, 4.27, 0x514539, 0, 0, 0, 'rough')
  box(0, -0.64, -4.19, 134, 1.19, 0.14, 0x57534c)
  for (const d of [-1, 1]) {
    const z = platform.rail + d * 0.768
    box(0, -1.076, z, 186, 0.14, 0.118, steel)
    box(0, -1.009, z, 186, 0.036, 0.142, trim)
  }
  for (let x = -76; x <= 76; x += 0.79) {
    box(x, -1.162, platform.rail, 0.29, 0.145, 2.45, 0x483a32)
    for (const s of [-1, 1]) box(x, -1.08, platform.rail + s * 0.914, 0.079, 0.081, 0.099, 0x786052)
  }
  wall(0, 1.99, -8.19, 190, 6.45, 0, 0x9a8f80, 'rough', 56, 1.89)
  box(0, 0.07, -8.07, 158, 0.672, 0.111, 0x292a28)
  for (let j = 0; j < 4; j++)
    beam(
      -79,
      0.29 + j * 0.135,
      -7.94,
      79,
      0.29 + j * 0.135,
      -7.94,
      0.085,
      j === 2 ? 0xa86638 : ink,
      0.085,
      '',
      true,
    )
  for (let j = -19; j <= 19; j++) {
    const x = j * 4
    box(x, 0.49, -7.91, 0.083, 0.941, 0.21, steel)
    if (Math.abs(x) < tunnel || Math.abs(x) > 67) {
      box(x, 1.99, -8.02, 0.37, 6.13, 0.37, ink)
      box(x, 4.34, -3.39, 0.26, 0.33, 9.52, 0x50463e)
      box(x, 1.7, -7.783, 0.17, 0.42, 0.103, j % 4 ? 0x8e816b : 0xfe5d22, 0, 0, 0, 'lit')
    }
  }
  // Stained concrete in the galleries. Separate stations extend the vault.
  box(0, 4.791, 0.35, 77, 0.18, 17.92, 0x42463f)
  for (const s of [-1, 1]) {
    const cx = s * 52.5,
      tint = s < 0 ? green : 0xce6835
    wall(cx, 2.18, -8.16, 28.96, 4.02, 0, 0xcac8bb, 'tile', 11.35, 1.56)
    box(cx, 1.9, -8.119, 28.96, 0.68, 0.054, tint)
    box(cx, 1.407, -8.092, 28.96, 0.125, 0.089, tint)
    for (const x of [44, 54, 64]) {
      plate(b, s * x, 2.17, -8.01, 4.49, 0, s < 0 ? 0 : 1)
      box(s * x, 2.85, -7.95, 3.264, 0.081, 0.122, 0xffecc8, 0, 0, 0, 'lit')
    }
    const left = cx - 14.54,
      right = cx + 14.54
    let prev
    for (let i = 0; i <= 16; i++) {
      const a = (pi * i) / 16,
        y = 3.492 + Math.sin(a) * 2.77,
        z = 0.456 - Math.cos(a) * 8.71
      if (i) {
        const [py, pz] = prev
        quad(
          [
            [left, py, pz],
            [right, py, pz],
            [right, y, z],
            [left, y, z],
          ],
          0xaaa79a,
          'rough',
          9,
          0.526,
          0,
          i * 0.526,
        )
        for (let x = left; x < right + 0.1; x += 3.63)
          beam(x, py - 0.077, pz, x, y - 0.077, z, 0.148, steel, 0.14)
      }
      prev = [y, z]
    }
    for (const x of [s * 38.027, s * 66.96]) box(x, 5.291, 0.35, 0.152, 3.603, 17.52, 0x665f55)
    box(s * 77, 3.721, -6.05, 20, 0.984, 4.23, 0x312f2d)
    box(s * 74, 1.42, -4.089, 14, 4.809, 0.19, ink)
  }
  for (const z of [-2.84, 4.2, 7.99]) {
    for (let j = 0; j < 3; j++)
      beam(
        -66.95,
        3.65 + j * 0.135,
        z,
        66.95,
        3.65 + j * 0.135,
        z,
        0.096,
        j === 1 ? 0x9a502f : ink,
        0.096,
        '',
        true,
      )
    for (let x = -66; x <= 66; x += 3) box(x, 3.79, z, 0.077, 0.542, 0.15, steel)
  }
}
function furniture(b, o) {
  const { box, wall } = b
  const { x, z, w, d, h, kind } = o
  const s = x < 0 ? -1 : 1,
    accent = s < 0 ? green : 0xbe5c33
  if (['switch', 'lift', 'generator'].includes(kind)) return
  if (kind === 'column') {
    box(x, h / 2, z, w, h, d, 0xa7ada9, 0, 0, 0, 'rough')
    box(x, 1.46, z, w + 0.06, 0.57, d + 0.06, accent)
    box(x, 1.891, z, w + 0.061, 0.105, d + 0.061, accent)
    box(x, 0.198, z, w + 0.05, 0.396, d + 0.05, ink)
    box(x, 4.81, z, 0.96, 0.29, 0.966, steel)
    for (const side of [-1, 1]) box(x + side * 0.366, 2.127, z + 0.378, 0.034, 4.232, 0.026, steel)
    // Stretchers tie both longitudinal column rows to the arch.
    if (z < 0) box(x, 4.825, 2.7, 0.518, 0.39, 7.71, steel)
  } else if (kind === 'bench') {
    for (const t of [-1, 1]) {
      box(x + t * w * 0.32, 0.237, z, 0.126, 0.474, 0.62, steel)
      box(x + t * w * 0.32, 0.066, z, 0.22, 0.111, 0.684, ink)
    }
    box(x, 0.403, z, w, 0.16, d, steel)
    for (let j = -3; j <= 3; j++) {
      box(x + (j * w) / 7, 0.495, z, w / 7 - 0.018, 0.065, d - 0.066, accent)
      box(x + (j * w) / 7, 0.734, z, w / 7 - 0.018, 0.481, 0.106, 0x885a37)
    }
  } else if (kind === 'vending' || kind === 'locker') {
    box(x, h / 2, z, w, h, d, ink)
    const f = z - d / 2
    for (let i = 0; i < 4; i++) {
      const u = x + ((i - 1.5) * w) / 4
      box(u, 1.116, f, w / 4 - 0.035, 2.051, 0.042, kind === 'locker' ? steel : i % 2 ? 0xaf3c20 : 0x29668c)
      box(u, 1.198, f - 0.033, 0.397, 0.41, 0.026, ink)
      box(u, 1.291, f - 0.048, 0.313, 0.134, 0.012, kind === 'vending' ? 0xd1e4b7 : 0x455356, 0, 0, 0, 'lit')
      for (let j = 0; j < 5; j++) box(u, 0.356 + j * 0.052, f - 0.037, 0.427, 0.024, 0.044, ink)
      box(u, 1.777, f - 0.052, 0.52, 0.33, 0.06, i % 2 ? 0x765643 : trim)
    }
  } else if (kind === 'cabinet') {
    box(x, h / 2, z, w, h, d, 0x455455)
    for (const t of [-1, 1]) {
      box(x + t * w * 0.43, h / 2, z, 0.135, h + 0.054, d + 0.072, steel)
      for (let j = 0; j < 3; j++)
        box(x + t * w * 0.406, h * 0.826, z + (j - 1) * d * 0.502, 0.152, 0.206, 0.055, brass)
    }
    box(x, h * 0.886, z, w + 0.082, 0.128, d + 0.143, ink)
    box(x, h * 0.115, z, w + 0.067, 0.153, d + 0.139, ink)
  } else if (kind === 'edge') {
    box(x, 0.066, z, w, 0.158, d, steel)
  } else {
    box(x, h / 2, z, w, h, d, 0x656959)
    if (w > d) {
      for (const front of [-1, 1]) {
        const face = z + front * (d / 2 + 0.011)
        wall(
          x,
          1.905,
          face,
          w,
          3.81,
          front > 0 ? 0 : pi,
          kind === 'spine' ? 0xbab5a8 : 0xe9e5d7,
          'tile',
          w / 2.98,
          1.28,
        )
        box(x, 1.991, face, w, 0.198, 0.064, Math.abs(x) > 38 ? accent : 0xb25c32)
        box(x, 0.18, face, w, 0.355, 0.112, ink)
        for (let i = -Math.floor(w / 6); i <= Math.floor(w / 6); i++)
          if (kind === 'spine' || Math.abs(x + i * 3) > 4)
            box(x + i * 3, 2.31, face, 0.083, 4.62, 0.12, steel)
      }
    }
    if (kind === 'spine') {
      const outer = Math.abs(x) > 18
      for (const t of [-1, 1]) {
        wall(x + t * (w / 2 + 0.011), 1.904, z, d, 3.81, (t * pi) / 2, 0xbdb9ae, 'tile', 1, 1.26)
        box(x + t * (w / 2 + 0.081), 1.91, z, 0.153, 0.456, d + 0.011, accent)
        if (outer && t === s) {
          plate(b, x + t * (w / 2 + 0.19), 2.34, z, 2.666, (t * pi) / 2, s > 0 ? 5 : 4, 0.571)
        }
      }
      plate(b, x, 2.13, z - 1.635, 3.65, pi, s < 0 ? 5 : 4)
      plate(b, x, 1.996, z + 1.635, 4.6, 0, s < 0 ? 9 : 10)
    }
    if (kind === 'end') {
      wall(x - s * (w / 2 + 0.02), 1.907, z, d, 3.816, (-s * pi) / 2, 0xa8ad9f, 'tile', 4.62, 1.27)
      box(x - s * 0.266, 1.47, z, 0.11, 0.44, d, accent)
      plate(b, x - s * 0.39, 1.85, z, 4.61, (-s * pi) / 2, s < 0 ? 0 : 1)
    }
  }
}

function fixtures(b, random) {
  const { box, beam, pipe } = b
  const lamps = []
  function lamp(x, z, amber = false) {
    const y = 3.246
    const c = amber ? 0xffba70 : 0xc9f0ff
    box(x, y + 0.045, z, 2.63, 0.163, 0.417, ink)
    for (const t of [-1, 1]) {
      box(x, y - 0.05, z + t * 0.117, 2.416, 0.053, 0.077, c, 0, 0, 0, 'lit')
      pipe(x + t * 1.042, y + 0.71, z, 0.03, 1.411, steel)
    }
    lamps.push({ x, y: y - 0.32, z, c })
  }
  for (const s of [-1, 1]) {
    const i = s < 0 ? 0 : 1,
      cx = s * 54
    entrance(b, cx, 8.925, pi, i, false)
    for (const x of [40, 47, 54, 61, 66])
      for (const z of [-2.31, 5.976]) lamp(x * s, z, (x === 47 && z < 2) || x === 66)
    for (const x of [34, 26, 18, 10, 3])
      for (const z of [-1.34, 6.51]) lamp(s * x, z, ((x % 4 === 2 && x < 20) || x === 34) && z > 0)
    lamp(s * 20, 11.86, true)
    box(s * 20, 3.98, 12.589, 12.36, 0.29, 7.23, 0x676056)
    for (const d of [-1, 1]) {
      const x = s * 20 + d * 4
      plate(b, x, 2.59, 8.871, 3.01, pi, i + 11)
      box(x, 2.63, 9.029, 3.202, 0.664, 0.391, ink)
      for (const r of [-1, 1]) pipe(x + r * 1.33, 3.434, 9, 0.052, 1.108, steel)
      pipe(s * 20 + d * 2.39, 1.91, 15.744, 0.39, 3.832, 0x79462d)
      for (let j = 0; j < 4; j++) pipe(s * 20 + d * 2.39, 0.31 + j * 0.943, 15.744, 0.48, 0.12, ink)
    }
    for (const x of [s * 43, s * 58.1]) {
      plate(b, x, 2.03, 8.841, 3.694, pi, i)
    }
    for (const x of [38.24, 49.12]) {
      const side = s < 0 ? 1 : -1
      plate(b, s * x, 2.68, 0.243, 3.89, (s * pi) / 2, i === 0 ? 10 : 9)
      plate(b, s * x, 2.68, 0.243, 3.89, (-s * pi) / 2, i)
      for (const d of [-1, 1]) pipe(s * x, 3.564, 0.243 + d * 1.482, 0.03, 1.073, steel)
      if (x === 38.24) plate(b, s * x, 2.602, 6.44, 3.48, (s * pi) / 2, side > 0 ? 13 : 14)
    }
    plate(b, cx, 2.638, -2.792, 4.39, 0, s > 0 ? 8 : 0)
    for (const d of [-1, 1]) pipe(cx + d * 1.83, 3.729, -2.797, 0.036, 1.47, trim)
    box(cx, 2.191, -2.851, 4.056, 0.058, 0.091, s > 0 ? 0x84e6ff : 0x50c9ad, 0, 0, 0, 'lit')
  }
  // A visible safety strip along the entire rail trench.
  box(0, 0.015, -3.517, 134, 0.026, 0.122, 0xffbc41)
  box(0, 0.011, -3.87, 134, 0.023, 0.34, 0xbcaa85)
  box(0, 0.013, -4.162, 134, 0.012, 0.09, 0xdedbc9)
  for (let i = -133; i <= 133; i++) box(i * 0.5, 0.027, -3.866, 0.398, 0.011, 0.217, 0xe7d6a2)
  for (let i = -15; i <= 15; i++) box(i * 4.29, 0.026, -3.298, 1.034, 0.009, 0.041, 0xe6cc83)
  // Mark precisely the clipped radius of the interactive extraction zone.
  const R = 3.32,
    a0 = -Math.asin((4.24 - 2.3) / R)
  for (let j = 0; j < 40; j++) {
    const a = a0 + ((pi - 2 * a0) * (j + 0.5)) / 40
    box(54 + R * Math.cos(a), 0.039, -2.3 + R * Math.sin(a), 0.106, 0.02, 0.317, 0x42caff, -a, 0, 0, 'lit')
  }
  for (const t of [-1, 1]) {
    beam(54 + t * 0.72, 0.045, -1.47, 54, 0.045, -2.12, 0.136, 0x59d9ff, 0.036, 'lit')
    beam(54 + t * 0.72, 0.045, -2.15, 54, 0.045, -2.8, 0.136, 0x59d9ff, 0.036, 'lit')
  }
  for (const pool of leaks) {
    const x = pool.x
    for (const t of [-1, 1]) {
      plate(b, x + t * 3.35, 2.78, -1.409, 3.28, t * pi * 0.5, 7)
      for (const d of [-1, 1]) pipe(x + t * 3.35, 3.69, -1.409 + d * 1.381, 0.026, 1.339, steel)
      box(x + t * 2.83, 0.022, -1.46, 0.133, 0.026, 5.37, 0xf4a735)
      for (let j = 0; j < 12; j++)
        box(x + t * 2.832, 0.038, 0.956 - 0.437 * j, 0.138, 0.011, 0.172, ink, 0.23)
    }
    beam(x, 4.53, 1.015, x + 0.568, 2.09, 1.064, 0.05, ink, 0.049, '', true)
    beam(x + 0.568, 2.09, 1.064, x - 0.129, 0.126, 0.543, 0.051, 0x973314, 0.049, '', true)
    for (let i = 0; i < 32; i++)
      box(
        x + random() * 5.473 - 2.734,
        0.052,
        -4.18 + random() * 5.359,
        0.03,
        0.008,
        0.445 * random(),
        steel,
        0.424,
      )
  }
  // Pump isolator and wiring on the central wall.
  box(0, 1.139, 8.836, 2.194, 2.278, 0.332, 0x313d43)
  box(0, 1.249, 8.616, 1.957, 1.776, 0.161, brass)
  box(0, 1.332, 8.497, 1.728, 1.444, 0.138, 0x454947)
  box(0, 1.172, 8.407, 0.873, 0.934, 0.094, ink)
  for (let i = 0; i < 8; i++)
    box(-0.694 + i * 0.199, 1.86, 8.391, 0.12, 0.143, 0.122, i % 3 ? trim : 0x5099b7)
  for (const t of [-1, 1]) {
    pipe(t * 0.253, 1.207, 8.339, 0.08, 0.459, brass)
    beam(t * 0.83, 2.116, 8.651, t * 1.436, 2.834, 8.651, 0.131, ink, 0.129, '', true)
    beam(t * 1.436, 2.834, 8.651, t * 35, 2.834, 8.651, 0.13, ink, 0.13, '', true)
  }

  plate(b, 0, 2.623, 8.615, 3.705, pi, 6)
  // Handwritten notices, plaster chips and litter in the corners.
  for (let i = 0; i < 565; i++) {
    const x = random() * 132 - 66,
      z = random() * 12.5 - 3.49
    if (z < -1.8 && Math.abs(x) < 20) continue
    const r = random(),
      w = r < 0.26 ? 0.224 : 0.035 + random() * 0.085
    box(
      x,
      0.008 + random() * 0.004,
      z,
      w,
      0.012,
      w * (0.45 + random()),
      r < 0.26 ? 0xebe0cb : r < 0.5 ? 0x5c5350 : 0x8d8381,
      random() * pi,
    )
  }
  return lamps
}

// Bake contact dirt and fluorescent pools into the floor atlas, leaving
// only the nearest fixtures as dynamic lights on the player and infected.
function floor(group, lamps, random, economy) {
  const scale = economy ? 14 : 24
  const map = paint(scale * 144, scale * 46, (c, w, h) => {
    c.scale(scale, scale)
    c.translate(72, 5)
    c.fillStyle = '#322e2c'
    c.fillRect(-72, -5, 144, 46)
    for (let z = -5; z < 41; z += 0.56)
      for (let x = -72; x < 72; x += 0.782) {
        const n = Math.floor(87 + random() * 19)
        c.fillStyle = 'rgb(' + n + ',' + (n + 6) + ',' + (n + 5) + ')'
        c.fillRect(x, z, 0.756, 0.535)
      }
    for (const { x, z, c: color } of lamps) {
      const halo = c.createRadialGradient(x, z, 0, x, z, 4.75)
      const glow = color === 0xffba70 ? '#ffc18a' : '#bcf0ff'
      halo.addColorStop(0, glow + 'aa')
      halo.addColorStop(0.24, glow + '68')
      halo.addColorStop(0.51, glow + '33')
      halo.addColorStop(1, glow + '00')
      c.fillStyle = halo
      c.fillRect(x - 4.8, z - 4.8, 9.6, 9.6)
    }
    for (let i = 0; i < 2190; i++) {
      const x = random() * 138 - 69,
        z = random() * 44 - 4,
        r = random() * 0.777
      c.fillStyle = random() < 0.936 ? '#1718191a' : '#1f120d55'
      c.beginPath()
      c.ellipse(x, z, r, 0.038 + random() * 0.15, random(), 0, pi * 2)
      c.fill()
    }
    c.shadowColor = '#080c11'
    c.shadowBlur = scale * 0.591
    c.fillStyle = '#090d10ce'
    for (const o of metroSolids) c.fillRect(o.x - o.w / 2, o.z - o.d / 2, o.w, o.d)
    c.shadowBlur = 0
    c.fillStyle = '#002638b8'
    for (const p of leaks) c.fillRect(p.x - p.w / 2, p.z - p.d / 2, p.w, p.d)
  })
  map.anisotropy = 4
  const mat = new T.MeshStandardMaterial({
    map,
    roughness: 0.43,
    metalness: 0.152,
    bumpMap: map,
    bumpScale: 0.011,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(144, 46), mat)
  mesh.rotation.x = -pi / 2
  mesh.position.set(0, 0, 18)
  // Keep the atlas aligned to the grille while cutting the vertical rail pit.
  const uv = mesh.geometry.attributes.uv
  const positions = mesh.geometry.attributes.position
  for (let i = 0; i < uv.count; i++) {
    if (positions.getY(i) > 0) {
      positions.setY(i, 22.24)
      uv.setY(i, 1 - 0.76 / 46)
    }
  }
  group.add(mesh)
}
function train(group, signsMap) {
  const consist = new T.Group()
  const doors = []
  // Each world disposes its own Three resources. The cached source survives
  // loading a second raid and is never placed directly in a visible scene.
  const geometry = new Map(),
    materials = new Map()
  for (const offset of [0, rearOffset]) {
    const coach = template.clone()
    coach.position.x = offset
    coach.traverse((o) => {
      if (!o.isMesh) return
      const cab = o.name.startsWith('Massilia-204')
      if (cab) {
        o.geometry = o.geometry.clone()
        joinEnd(o.geometry, offset ? 1 : -1)
      } else if (!geometry.has(o.geometry)) geometry.set(o.geometry, o.geometry.clone())
      if (!materials.has(o.material)) materials.set(o.material, o.material.clone())
      if (!cab) o.geometry = geometry.get(o.geometry)
      o.material = materials.get(o.material)
    })
    for (const name of ['Port', 'Starboard'])
      doors.push({ offset, panel: coach.getObjectByName(name), sign: name === 'Port' ? -1 : 1 })
    consist.add(coach)
    const b = batch(coach, { wayfinding: signsMap })
    // Marquage au sol sous la porte centrale, ferrures et bandeaux de
    // destination sur les deux cloisons intérieures de la voiture.
    for (const s of [-1, 1]) {
      if (s === (offset ? 1 : -1)) continue
      const angle = -s * pi * 0.5
      b.wall(
        7.86 * s,
        1.997,
        0,
        1.74,
        0.224,
        angle,
        0xfffcf4,
        'wayfinding',
        0.992,
        0.977 / signs.length,
        0.004,
        (signs.length - 16) / signs.length + 0.0005,
      )
      b.box(7.843 * s, 0.115, 0, 0.03, 0.19, 0.936, 0x26373a)
      b.box(7.865 * s, 1.003, 0.319, 0.053, 0.155, 0.037, 0xe9a235)
      b.box(0, 0.009, 1.195 * s, 1.98, 0.012, 0.05, 0xd7b661)
      for (const side of [-1, 1]) {
        b.box(7.86 * s, 1.413, 0.86 * side, 0.091, 0.66, 0.247, side > 0 ? 0xb5351b : 0xdfd7bf)
        b.box(7.806 * s, 1.515, 0.86 * side, 0.023, 0.24, 0.211, side > 0 ? 0xd4dedb : 0x358379)
        b.box(2.94 * s, 1.77, 1.369 * side, 2.65, 0.095, 0.017, 0x096775)
        for (let i = 0; i < 6; i++)
          b.box(
            2.94 * s + (i - 2.5) * 0.416,
            1.77,
            1.348 * side,
            0.042,
            0.042,
            0.032,
            0xf7c75a,
            0,
            0,
            0,
            'lit',
          )
      }
    }
    if (!offset) emergencyCab(b, plate)
    if (!offset)
      b.wall(
        9.424,
        2.112,
        0,
        1.68,
        0.223,
        pi / 2,
        0xffffff,
        'wayfinding',
        0.992,
        0.977 / signs.length,
        0.004,
        (signs.length - 16) / signs.length + 0.0005,
      )
    for (const t of [-1, 1]) {
      b.wall(
        2.776 * t,
        0.561,
        1.535,
        1.39,
        0.28,
        0,
        0xfcf1db,
        'wayfinding',
        0.992,
        0.977 / signs.length,
        0.004,
        (signs.length - 9) / signs.length + 0.0005,
      )
      b.box(1.09 * t, 1.095, 1.567, 0.107, 0.177, 0.052, 0x62ffba, 0, 0, 0, 'lit')
    }
    b.flush()
  }
  const link = bellows(consist, signsMap, plate)
  consist.position.z = platform.rail
  group.add(consist)
  return ({ x, doors: open }, m) => {
    link(m.linked ? Math.min(1, (m.clock - m.linkedAt) * 5 + 0.1) : 0)
    consist.position.x = x
    for (const d of doors)
      if (d.panel) {
        const slide = m.brake
          ? d.offset
            ? 0
            : Math.min(1, Math.max(0, (m.clock - m.brake.at - brakeTime) / 0.6))
          : open
        d.panel.position.x = d.sign * slide * 0.968
        d.panel.position.z = slide * 0.123
      }
  }
}
function pulses(group) {
  const sparks = leaks.map((p) => {
    const g = new T.Group()
    const b = batch(g, {})
    const rnd = randomSource(p.x)
    for (let j = 0; j < 13; j++) {
      let x = p.x + (rnd() - 0.5) * 4,
        z = p.z + (rnd() - 0.5) * 4
      for (let k = 0; k < 4; k++) {
        const xn = x + (rnd() - 0.37) * 0.42,
          zn = z + (rnd() - 0.4) * 0.33
        b.beam(x, 0.09, z, xn, 0.089, zn, 0.036, k % 3 ? 0x88e2ff : 0xffffff, 0.024, 'lit')
        x = xn
        z = zn
      }
    }
    b.flush()
    group.add(g)
    return g
  })
  const lever = new T.Mesh(
    new T.BoxGeometry(0.816, 0.143, 0.146),
    new T.MeshStandardMaterial({ color: 0xcb3a24, roughness: 0.43 }),
  )
  lever.position.z = 8.268
  group.add(lever)
  const lamp = new T.Mesh(new T.BoxGeometry(0.78, 0.138, 0.103), new T.MeshBasicMaterial({ color: 0xff301e }))
  lamp.position.set(0, 2.213, 8.448)
  group.add(lamp)
  return (m, flashes) => {
    for (const [i, s] of sparks.entries()) {
      s.visible = current(m, i)
      s.position.y = flashes ? 0.032 * Math.sin(10 * m.clock) : 0
    }
    lever.position.y = m.power ? 1.378 : 1.034
    lamp.material.color.set(m.power ? 0x39f6a1 : 0xff422b)
  }
}
export function createMetro(root, maps, economy, signs) {
  const group = new T.Group()
  root.add(group)
  const run = runArt(root, { ...maps, wayfinding: signs }, plate)
  const updatePilot = pilotPlatform(group, maps)
  const random = randomSource(2221)
  const b = batch(group, { ...maps, wayfinding: signs, tile: glaze(random) }, true)
  railHall(b)
  for (const o of metroSolids) furniture(b, o)
  const lights = fixtures(b, random)
  const backup = branchArt(group, b, lights, plate, random)
  const clocks = platformClocks(group, b)
  b.flush()
  const air = economy ? null : platformAir(group, lights, random)
  floor(group, lights, random, economy)
  const pulse = pulses(group)
  let updateTrain = template ? train(root, signs) : null
  const hemisphere = new T.HemisphereLight(0xb9d3e2, 0x666773, 0.86)
  const key = new T.DirectionalLight(0xbbd8ed, 0.97)
  key.position.set(-4, 7, -4)
  root.add(hemisphere, key)
  const sources = Array.from({ length: economy ? 2 : 5 }, () => {
    const lamp = new T.PointLight(0xffffff, 0, 10.2, 1.64)
    root.add(lamp)
    return lamp
  })
  const headlight = new T.PointLight(0xffc48a, 52, 10, 1.48)
  root.add(headlight)
  const response = new T.PointLight(0xff5d2f, 14, 4.6, 1.53)
  response.position.set(0, 2.176, 7.268)
  group.add(response)
  return (g, settings) => {
    const m = g.metro,
      p = g.player
    if (!updateTrain && template) updateTrain = train(root, signs)
    group.visible = !run(m)
    updatePilot(g)
    // Une fois monté, le repère du joueur est celui du wagon. Fermer les
    // portes même si un soin retarde la sortie au-delà de l'horaire.
    const journey = m.aboard
      ? { x: terminal.x, doors: m.restarted ? 0 : Math.max(0, 1 - (m.clock - m.boardedAt) * 1.25), wait: 0 }
      : service(m.clock)
    updateTrain?.(journey, m)
    backup(m)
    clocks(g, journey)
    air?.(settings?.motion === false ? 0 : m.clock)
    pulse(m, settings?.flashes)
    response.color.set(m.power ? 0x67ffc2 : 0xff422b)
    for (const a of lights) a.r = Math.hypot(a.x - p.x, a.z - p.z)
    lights.sort((a, b) => a.r - b.r)
    for (const [i, lamp] of sources.entries()) {
      if (m.brake?.open && p.z > platform.rail + 0.52) {
        const along =
          21 + 4 * Math.max(0, Math.min(10, Math.round((p.x - 21) / 4) + (i % 2 ? -1 : 1) * Math.ceil(i / 2)))
        lamp.position.set(along, 2.85, p.z > 0 ? 2.36 : -1.84)
        lamp.color.set(along % 3 ? 0xffddaa : 0x9be1ef)
        lamp.intensity = economy ? 18 : 12
        continue
      }
      if (m.aboard) {
        const offset = [-3.85, 3.85, 0, -6.8, 6.8][i]
        const cabin = p.x < terminal.x + rearOffset / 2 ? terminal.x + rearOffset : terminal.x
        const follow = Math.max(cabin - 6, Math.min(cabin + 6, p.x))
        lamp.position.set(follow + offset, 2.1, platform.rail)
        lamp.color.set(i === 2 ? 0xffc595 : 0xe7fbff)
        lamp.intensity = economy ? 11 : i === 2 ? 5 : 6.7
        continue
      }
      const a = lights[i]
      lamp.position.set(a.x, a.y, a.z)
      lamp.color.set(a.c)
      lamp.intensity = (a.c === 0xffba70 ? 27 : 23) * Math.min(1, Math.max(0, (10.7 - a.r) * 0.24))
    }
    headlight.position.set(journey.x + 10.2, 0.83, -5.27)
  }
}

// One illuminated screen texture shared by both stations. Its deadline
// always refers to Saint-Roch, including the last eight seconds passengers
// must spend on the boarding mark.
function platformClocks(group, b) {
  const map = paint(768, 116, () => {})
  const context = map.image.getContext('2d')
  const material = new T.MeshBasicMaterial({ map })
  const field = new T.PlaneGeometry(3.66, 0.541)
  for (const x of [-58.47, 58.47]) {
    const face = new T.Mesh(field, material)
    face.position.set(x, 2.634, -2.698)
    group.add(face)
    b.box(x, 2.633, -2.79, 3.8, 0.7, 0.15, ink)
    b.box(x, 2.271, -2.705, 3.8, 0.024, 0.021, brass)
    for (const d of [-1, 1]) b.pipe(x + d * 1.63, 3.56, -2.79, 0.035, 1.31, trim)
  }
  let previous
  return (g, journey) => {
    const m = g.metro
    const ready = m.power && canExtract(g, terminal)
    const wait = Math.max(0, Math.ceil(g.extraction ? g.extraction.opens - m.clock : journey.wait))
    const status = !ready
      ? m.power
        ? 'ACCÈS BLOQUÉ'
        : 'RÉARMER LES POMPES'
      : wait
        ? 'TRAIN DANS ' + wait + ' s'
        : 'EMBARQUEMENT'
    if (status === previous) return
    previous = status
    context.fillStyle = '#0e1518'
    context.fillRect(0, 0, 768, 116)
    context.font = 'bold 34px monospace'
    context.fillStyle = '#b8ced7'
    context.fillText('M2   ST-ROCH', 23, 46)
    context.fillStyle = ready ? '#74ffb2' : '#ffa436'
    context.font = 'bold 40px monospace'
    context.fillText(status, 24, 94, 512)
    context.strokeStyle = '#506068'
    context.beginPath()
    context.moveTo(571, 13)
    context.lineTo(571, 102)
    context.stroke()
    context.fillStyle = '#ffe2a0'
    context.font = 'bold 54px monospace'
    context.fillText('00:' + String(wait).padStart(2, '0'), 591, 76, 154)
    map.needsUpdate = true
  }
}

// Baked optic bloom stays local to the emitter. No screen-space strobe.
function platformAir(group, lamps, random) {
  const points = new T.BufferGeometry()
  const positions = [],
    tints = []
  for (const lamp of lamps) {
    positions.push(lamp.x, lamp.y + 0.144, lamp.z)
    const c = new T.Color(lamp.c)
    tints.push(c.r, c.g, c.b)
  }
  points.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  points.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  const map = paint(128, 128, (c) => {
    const bloom = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    bloom.addColorStop(0, '#ffffff8d')
    bloom.addColorStop(0.24, '#ffffff3c')
    bloom.addColorStop(0.6, '#ffffff11')
    bloom.addColorStop(1, '#ffffff00')
    c.fillStyle = bloom
    c.fillRect(0, 0, 128, 128)
  })
  group.add(
    new T.Points(
      points,
      new T.PointsMaterial({
        map,
        vertexColors: true,
        transparent: true,
        opacity: 0.37,
        size: 3.47,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  )
  const particles = []
  for (let i = 0; i < 1421; i++)
    particles.push(random() * 132 - 66, random() * 2.94 + 0.23, random() * 12.1 - 3.63)
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', new T.Float32BufferAttribute(particles, 3))
  const flecks = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xd9e4ed,
      size: 0.022,
      transparent: true,
      opacity: 0.243,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  group.add(flecks)
  return (time) =>
    flecks.position.set(
      0.248 * Math.sin(time * 0.66),
      0.114 * Math.sin(time * 0.95),
      0.11 * Math.cos(time * 0.7),
    )
}
