import { stockShelf } from './shelf-goods.mjs'
import { paint, randomSource } from './world-art.mjs'
import { breach, floorPlan, rooms } from './manhattan-layout.mjs'
import { batch } from './world-batch.mjs'
import * as T from 'three'

const ink = 0x202426,
  steel = 0x858d91,
  brass = 0xb48c55,
  green = 0x426e67
const glow = (b, x, y, z, w, h, d, color, yaw = 0) => b.box(x, y, z, w, h, d, color, yaw, 0, 0, 'lit')
export const palettes = {
  clinic: {
    tint: 0x336463,
    pale: 0xdbdcd1,
    warm: 0xd9fff5,
    light: 0xb1fff8,
    tile: '#c4d2cd',
    logo: 'CLINIC',
  },
  tower: { tint: 0x604535, pale: 0xe9d5af, warm: 0xffe6b1, light: 0xffc88e, tile: '#c7b9a2', logo: 'HUDSON' },
  station: {
    tint: 0x335361,
    pale: 0xbfc6bf,
    warm: 0xe8f4e3,
    light: 0xb1cdff,
    tile: '#a5abaa',
    logo: '14 ST',
  },
}
function worn(c, w, h, rand) {
  const img = c.getImageData(0, 0, w, h)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rand() - 0.5) * 22
    img.data[i] += n
    img.data[i + 1] += n
    img.data[i + 2] += n
  }
  c.putImageData(img, 0, 0)
}
function flooring(room, economy, door) {
  const rand = randomSource(211)
  const scale = economy ? 24 : 40
  const hall = room === 'tower'
  return paint(scale * 40, scale * 32, (c, w, h) => {
    c.save()
    c.scale(scale, scale)
    c.translate(20, 16)
    c.fillStyle = '#484a47'
    c.fillRect(-20, -16, 40, 32)
    const size = room === 'clinic' ? 0.8 : 1
    for (let i = 0; i < 40 / size; i++)
      for (let j = 0; j < 32 / size; j++) {
        const x = -20 + i * size,
          z = -16 + j * size
        c.fillStyle = hall && (i + j) % 2 === 0 ? '#7b695a' : palettes[room].tile
        c.globalAlpha = 0.68 + rand() * 0.22
        c.fillRect(x, z, size - 0.017, size - 0.017)
        c.globalAlpha = 1
        c.fillStyle = '#ffffff25'
        c.fillRect(x, z, size - 0.017, 0.014)
      }
    for (const s of [-1, 1]) {
      c.fillStyle = hall ? '#493529' : '#2f706e'
      c.fillRect(s * 2.9, 6.6, 0.14, 9.3)
      c.fillRect(s * 4.2, 0.8, s * 15.8, 0.1)
      c.fillRect(s * 4.2, 3.3, s * 15.8, 0.1)
      c.fillStyle = hall ? '#d8b576' : '#cfa456'
      c.fillRect(s * 3.1, 6.6, 0.07, 9.3)
      c.beginPath()
      c.moveTo(s * 17, 2)
      c.lineTo(s * 16, 1.52)
      c.lineTo(s * 16, 2.48)
      c.closePath()
      c.fill()
    }
    if (hall) {
      c.fillStyle = '#873427'
      c.fillRect(-2.39, 7.3, 4.78, 8.7)
      for (let j = 0; j < 5; j++) {
        c.strokeStyle = j % 2 ? '#e7c68b' : '#48211d'
        c.lineWidth = j % 2 ? 0.03 : 0.065
        c.strokeRect(-2.24 + j * 0.082, 7.47 + j * 0.082, 4.48 - j * 0.164, 8.53)
      }
      for (let i = 0; i < 87; i++) {
        c.fillStyle = '#e7c68b3a'
        c.save()
        c.translate(((i % 7) - 3) * 0.46, 8.3 + Math.floor(i / 7) * 0.59)
        c.rotate(Math.PI / 4)
        c.fillRect(-0.09, -0.09, 0.18, 0.18)
        c.restore()
      }
    }
    if (room === 'station') {
      c.fillStyle = '#eac358'
      c.fillRect(-20, -15.86, 40, 0.68)
      c.fillStyle = '#201805'
      c.font = '700 0.3px sans-serif'
      for (let i = -19; i < 20; i += 5) c.fillText('STAND CLEAR', i, -15.38)
    }
    for (let i = 0; i < 1350; i++) {
      const x = rand() * 40 - 20,
        z = rand() * 32 - 16
      c.fillStyle = rand() < 0.1 ? '#40271820' : '#181a1b10'
      c.save()
      c.translate(x, z)
      c.rotate(rand() * 1.5)
      c.fillRect(-0.05, 0, 0.02 + rand() * 0.92, 0.01 + rand() * 0.078)
      c.restore()
    }
    for (const s of floorPlan(room, door))
      for (let n = 0; n < 12; n++) {
        const k = n * 0.069
        c.fillStyle = '#0710131a'
        c.fillRect(s.x - s.w / 2 - k, s.z - s.d / 2 - k, s.w + 2 * k, s.d + 2 * k)
      }
    for (const x of [-14, -6, 3, 12])
      for (const z of [-11, -3, 6, 13]) {
        const grad = c.createRadialGradient(x, z, 0, x, z, 5)
        grad.addColorStop(0, hall ? '#fff5b34a' : '#d7faff50')
        grad.addColorStop(1, '#e5e7db00')
        c.fillStyle = grad
        c.fillRect(x - 5, z - 5, 10, 10)
      }
    c.restore()
    worn(c, w, h, rand)
  })
}
function wallSurface(room) {
  return paint(512, 512, (c, w, h) => {
    const rand = randomSource(3798)
    c.fillStyle = '#8c8a83'
    c.fillRect(0, 0, w, h)
    if (room === 'tower') {
      for (let n = 0; n < 8; n++) {
        const x = n * 64
        c.fillStyle = '#caa07a'
        c.fillRect(x, 0, 62, h)
        for (let i = 0; i < 43; i++) {
          c.fillStyle = i % 2 ? '#41211020' : '#fff1c315'
          c.fillRect(x + rand() * 61, rand() * h, 3, rand() * 320)
        }
      }
    } else
      for (let j = 0; j < 16; j++)
        for (let i = -1; i < 9; i++) {
          c.fillStyle = rand() > 0.05 ? '#eeeeea' : '#d5cdc1'
          c.fillRect(i * 64 + (j % 2) * 32, j * 32, 62, 30)
        }
    for (let n = 0; n < 350; n++) {
      c.fillStyle = '#503e3020'
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 4, rand() * 86)
    }
    worn(c, w, h, rand)
  })
}
export function board(root, code, name, sub, color = 0x25566a, width = 3.1) {
  const map = paint(768, 208, (c, w, h) => {
    c.fillStyle = '#111c21'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#' + color.toString(16).padStart(6, '0')
    c.fillRect(0, 0, 178, h)
    c.fillStyle = '#fff7e2'
    c.font = '900 136px sans-serif'
    c.textAlign = 'center'
    c.fillText(code, 89, 154, 151)
    c.textAlign = 'left'
    c.font = 'bold 73px sans-serif'
    c.fillText(name, 205, 98, 533)
    c.fillStyle = '#c8d6ca'
    c.font = 'bold 47px sans-serif'
    c.fillText(sub, 206, 169, 535)
    c.fillStyle = '#ffffff46'
    c.fillRect(0, 0, w, 5)
    for (let i = 0; i < 155; i++) {
      c.fillStyle = '#00000012'
      c.fillRect((i * 5987) % 768, (i * 235) % 208, 2, i % 39)
    }
  })
  const panel = new T.Mesh(
    new T.PlaneGeometry(width, (width * 208) / 768),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
  )
  root.add(panel)
  return panel
}

function building(b, room, rand) {
  const tone = palettes[room],
    hall = room === 'tower'
  b.quad(
    [
      [-20, 0, 16],
      [20, 0, 16],
      [20, 0, -16],
      [-20, 0, -16],
    ],
    0xffffff,
    'tile',
  )
  b.box(0, 4.92, 0, 40, 0.22, 32, room === 'station' ? 0x3e4144 : 0xaaa799, 0, 0, 0, 'rough')
  for (let i = -19; i <= 19; i += 2) b.box(i, 4.755, 0, 0.069, 0.13, 32, hall ? brass : steel)
  for (let j = -15; j <= 15; j += 2) b.box(0, 4.781, j, 40, 0.071, 0.075, room === 'station' ? ink : steel)
  if (room === 'station')
    for (let i = -18; i < 20; i += 4) {
      b.box(i, 4.56, 0, 0.16, 0.5, 32, 0x41494b)
      b.box(i, 4.32, 0, 0.29, 0.067, 32, steel)
      for (let k = 0; k < 3; k++)
        b.beam(
          i + 0.41 + k * 0.27,
          4.47,
          -16,
          i + 0.41 + k * 0.27,
          4.47,
          16,
          0.12,
          k === 1 ? 0x913e2c : ink,
          0.12,
          '',
          true,
        )
    }
  for (const x of [-14, -6, 3, 12])
    for (const z of [-11, -3, 6, 13]) {
      if (hall) {
        b.pipe(x, 4.23, z, 0.041, 1.05, brass)
        b.pipe(x, 3.75, z, 1.04, 0.13, brass)
        b.pipe(x, 3.55, z, 0.85, 0.34, tone.warm, 'lit')
        b.pipe(x, 3.37, z, 0.98, 0.06, brass)
        for (let i = 0; i < 8; i++)
          b.pipe(x + Math.sin(i * 0.785) * 0.425, 3.55, z + Math.cos(i * 0.785) * 0.425, 0.028, 0.37, brass)
      } else {
        for (const s of [-1, 1]) b.pipe(x + s * 1.12, 4.42, z, 0.02, 0.74, ink)
        b.box(x, 4.12, z, 2.6, 0.09, 0.56, steel)
        for (const s of [-1, 1])
          glow(b, x, 4.036, z + s * 0.127, 2.31, 0.07, 0.071, rand() < 0.16 ? 0x696b65 : tone.warm)
      }
    }
  for (let i = 0; i < 200; i++) {
    const x = rand() * 38 - 19,
      z = rand() * 28 - 14
    b.box(
      x,
      0.018,
      z,
      0.11 + rand() * 0.22,
      0.012,
      0.16 + rand() * 0.15,
      i % 3 === 0 ? 0xc0ad8e : 0x6e6755,
      rand() * 3,
    )
  }
}

function bed(b, x, z) {
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      b.box(x + s * 0.396, 0.36, z + t * 0.856, 0.064, 0.56, 0.069, steel)
      b.beam(
        x + s * 0.396 - 0.041,
        0.086,
        z + t * 0.856,
        x + s * 0.396 + 0.041,
        0.086,
        z + t * 0.856,
        0.15,
        ink,
        0.15,
        '',
        true,
      )
    }
    b.box(x, 0.825, z + s * 1.105, 1.03, 0.52, 0.08, 0xbeccc5)
    b.box(x, 1.044, z + s * 1.105, 0.86, 0.095, 0.082, green)
    for (let i = 0; i < 3; i++) b.box(x + s * 0.508, 0.749 + i * 0.133, z, 0.038, 0.04, 1.91, steel)
  }
  b.box(x, 0.54, z, 1.04, 0.17, 2.18, 0xa7a695)
  b.box(x, 0.688, z, 0.94, 0.135, 2.11, 0xdfd7bd)
  b.box(x, 0.775, z + 0.24, 0.96, 0.079, 1.52, 0x507378)
  b.box(x, 0.857, z - 0.723, 0.72, 0.183, 0.318, 0xdbdfda, 0, -0.17)
  b.pipe(x + 0.47, 1.21, z - 0.91, 0.022, 1.58, steel)
  b.box(x + 0.39, 1.996, z - 0.91, 0.182, 0.027, 0.033, steel)
  b.box(x + 0.31, 1.82, z - 0.91, 0.133, 0.262, 0.092, 0xb6dbcf)
}
function furniture(b, room, v, rand) {
  const { kind, x, z, w, d, h } = v
  const tone = palettes[room]
  const outer = Math.abs(x) > 19 || Math.abs(z) > 16
  const across = w > d
  if (kind === 'wall' || kind === 'column' || kind === 'elevator') {
    b.box(x, h / 2, z, w, h, d, tone.pale, 0, 0, 0, 'rough')
    for (const s of [-1, 1]) {
      if (across || kind === 'column')
        b.wall(x, 2.4, z + s * (d / 2 + 0.008), w, h, s > 0 ? 0 : Math.PI, tone.pale, 'ceramic', w / 3, 1.7)
      if (!across || kind === 'column')
        b.wall(x + s * (w / 2 + 0.008), 2.4, z, d, h, (s * Math.PI) / 2, tone.pale, 'ceramic', d / 3, 1.7)
    }
    b.box(x, 0.736, z, w + 0.035, 1.47, d + 0.035, tone.tint)
    b.box(x, 0.086, z, w + 0.06, 0.173, d + 0.06, ink)
    b.box(x, 1.419, z, w + 0.066, 0.075, d + 0.066, room === 'tower' ? brass : steel)
    b.box(x, 3.74, z, w + 0.047, 0.228, d + 0.047, tone.tint)
    if (outer)
      for (let k = -13; k <= 13; k += 5.2) {
        const X = across ? k : x - Math.sign(x) * 0.25,
          Z = across ? z - Math.sign(z) * 0.25 : k
        b.box(X, 3.215, Z, across ? 0.28 : 0.11, 0.37, across ? 0.11 : 0.28, ink)
        glow(b, X, 3.215, Z, across ? 0.14 : 0.15, 0.22, across ? 0.15 : 0.14, tone.warm)
      }
    if (kind === 'elevator')
      for (const s of [-1, 1]) {
        const X = x + 1.94 * s
        b.box(X, 1.36, z + d / 2 + 0.045, 2.46, 2.72, 0.12, brass)
        for (const t of [-1, 1])
          b.box(X + 0.54 * t, 1.24, z + d / 2 + 0.124, 1.06, 2.48, 0.07, steel, 0, 0, 0, 'steel')
        glow(b, X, 2.96, z + d / 2 + 0.085, 0.51, 0.11, 0.087, s === 1 ? 0xe58740 : 0xdc4936)
      }
  } else if (kind === 'bed') bed(b, x, z)
  else if (kind === 'gate') {
    b.box(x, 0.53, z, w, h, d, steel, 0, 0, 0, 'steel')
    b.box(x, 0.91, z, 0.48, 0.17, d + 0.03, ink)
    glow(b, x, 1.057, z + 0.51, 0.17, 0.025, 0.23, 0xa7ffd9)
    b.beam(x, 0.786, z, x + 0.61, 0.78, z, 0.052, steel)
    b.beam(x, 0.786, z, x + 0.61, 0.23, z, 0.052, steel)
  } else if (kind === 'mail' || kind === 'shelf') {
    b.box(x, h / 2, z, w, h, d, ink)
    if (kind === 'mail') {
      for (const s of [-1, 1])
        for (let i = 0; i < 10; i++)
          for (let j = 0; j < 5; j++) {
            const X = x + (i - 4.5) * 0.693,
              Y = 0.34 + j * 0.379,
              Z = z + s * 0.4
            b.box(X, Y, Z, 0.665, 0.355, 0.04, rand() < 0.08 ? ink : brass)
            b.box(X, Y + 0.069, Z + s * 0.03, 0.31, 0.045, 0.021, ink)
            b.box(X, Y - 0.062, Z + s * 0.03, 0.13, 0.038, 0.025, 0xd4cabc)
          }
    } else
      for (let j = 0; j < 5; j++) {
        const X = x + (across ? 0 : (-Math.sign(x) * w) / 2),
          Z = z + (across ? d / 2 : 0)
        b.box(X, 0.26 + 0.38 * j, Z, across ? w : 0.28, 0.069, across ? 0.28 : d, steel)
        // Le rayon regarde la salle : cotes locales le long du mur.
        const into = across ? 1 : -Math.sign(x)
        const at = (u, t) => (across ? [X + u, Z + t] : [X + t * into, Z + u])
        const put = {
          box(u, y, t, W, H, D, c) {
            const [px, pz] = at(u, t)
            b.box(px, y, pz, across ? W : D, H, across ? D : W, c)
          },
          crisp(u, y, t, W, H, D, c) {
            const [px, pz] = at(u, t)
            b.crisp(px, y, pz, across ? W : D, H, across ? D : W, c)
          },
          pipe(u, y, t, W, H, c) {
            const [px, pz] = at(u, t)
            b.pipe(px, y, pz, W, H, c)
          },
        }
        stockShelf(put, { run: (across ? w : d) - 0.1, room: 0.3, y: 0.295 + 0.38 * j, v: 0.055, kind: room === 'clinic' ? 'medical' : 'supply', rand })
      }
  } else if (kind === 'bench' || kind === 'sofa') {
    const c = kind === 'bench' ? steel : 0x674330
    const a = across ? 0 : (Math.sign(x) * Math.PI) / 2
    for (const s of [-1, 1]) b.box(x + w * s * 0.32, 0.27, z + d * s * 0.32, 0.17, 0.54, 0.16, ink)
    b.box(x, 0.483, z, w, 0.208, d, c)
    b.box(
      x + (across ? 0 : Math.sign(x) * 0.44),
      0.83,
      z + (across ? -0.34 : 0),
      across ? w : d,
      0.542,
      0.199,
      c,
      a,
    )
  } else if (kind === 'glass' || kind === 'screen') {
    b.box(x, h / 2, z, w, h, d, kind === 'glass' ? 0x537475 : tone.tint)
    for (let i = -w / 2; i < w / 2; i += 1.3) b.box(x + i, h / 2, z, 0.061, h, d + 0.064, steel)
    for (const y of [0.19, 1.42, h - 0.04]) b.box(x, y, z, w, 0.076, d + 0.076, ink)
  } else {
    b.box(x, h / 2, z, w, h, d, tone.tint, 0, 0, 0, 'steel')
    b.box(x, h - 0.044, z, w + 0.118, 0.098, d + 0.118, 0xccc8b9)
    for (let i = 0; i < 4; i++)
      b.box(x + (i - 1.5) * w * 0.24, h * 0.45, z + d / 2, w * 0.22, h * 0.774, 0.045, steel)
    if (kind !== 'kiosk') {
      b.box(x, 1.26, z, 0.099, 0.25, 0.12, ink)
      b.box(x, 1.503, z, 0.816, 0.452, 0.14, ink)
      glow(b, x, 1.506, z + 0.075, 0.72, 0.337, 0.012, 0x2d6260)
      for (let j = 0; j < 7; j++)
        glow(
          b,
          x - 0.269 + rand() * 0.16,
          1.37 + j * 0.044,
          z + 0.083,
          0.08 + rand() * 0.24,
          0.016,
          0.009,
          0xb7e5cd,
        )
      b.box(x, 1.187, z + 0.36, 0.6, 0.056, 0.24, ink)
      b.box(x + 0.89, 1.324, z, 0.53, 0.42, 0.45, room === 'clinic' ? 0xcac9b9 : 0x464e4b)
      if (room === 'clinic') {
        b.box(x + 0.89, 1.32, z + 0.235, 0.097, 0.274, 0.029, 0xa1352e)
        b.box(x + 0.89, 1.32, z + 0.235, 0.274, 0.097, 0.029, 0xa1352e)
      }
    }
  }
}
function notices(b, room, rand) {
  for (const s of [-1, 1]) {
    const x = room === 'tower' ? s * 12 : s * 9
    const z = room === 'tower' ? 6.436 : room === 'clinic' ? 6.597 : 5.463
    const y = room === 'tower' ? 1.39 : 2.16
    b.box(x, y, z, 2.79, 1.35, 0.075, ink)
    b.box(x, y, z + 0.046, 2.71, 1.28, 0.032, 0x846650)
    for (let i = 0; i < 6; i++) {
      const px = x + (i - 2.5) * 0.41,
        py = y + (i % 2 ? 0.17 : -0.17)
      b.box(px, py, z + 0.077, 0.38, 0.68, 0.021, i % 4 ? 0xdbd6b8 : 0xe5a25c, 0, 0, (rand() - 0.5) * 0.12)
      b.box(px, py + 0.23, z + 0.097, 0.31, 0.088, 0.023, i % 2 ? 0x303f40 : 0x8c4234)
      b.box(px, py + 0.327, z + 0.099, 0.102, 0.076, 0.024, 0xaca78d)
      for (let j = 0; j < 7; j++)
        b.box(px, py + 0.11 - j * 0.054, z + 0.097, 0.12 + rand() * 0.16, 0.023, 0.021, 0x635749)
    }
  }
}

export function furnishHall(parent, maps, room, economy, door) {
  const b = batch(parent, { ...maps, tile: flooring(room, economy, door), ceramic: wallSurface(room) })
  const rand = randomSource(2026)
  building(b, room, rand)
  notices(b, room, rand)
  for (const v of floorPlan(room, door)) furniture(b, room, v, rand)
  const gap = breach(room, door)
  if (gap) {
    const { x, z } = gap,
      s = Math.sign(x)
    const title = board(
      parent,
      room === 'clinic' ? '3' : '4',
      'PASSAGE',
      'REMNANTS  /  ' + (door === 1 ? 'OUEST' : 'EST'),
      0x174535,
      2.67,
    )
    title.position.set(x, 3.21, z + 0.29)
    for (const side of [-1, 1]) {
      const px = x + side * 1.41
      b.box(px, 1.48, z, 0.11, 2.96, 0.47, steel, 0, 0, 0, 'steel')
      for (let j = 0; j < 7; j++) {
        b.box(px, 0.25 + j * 0.37, z, 0.14, 0.177, 0.5, ink)
        glow(b, px, 0.236 + j * 0.37, z + 0.255, 0.116, 0.108, 0.021, 0x71e6a3)
      }
      b.box(x + side * 0.82, 0.018, z + 2, 0.125, 0.012, 7.36, 0x287a5a)
      b.box(x + side * 0.26, 0.033, z + 0.97, 0.09, 0.02, 0.8, 0x90ffd7, 0.78 * side, 0, 0, 'lit')
    }
    for (let i = 0; i < 6; i++) glow(b, x + s * (0.8 + i * 0.87), 0.025, 2, 0.61, 0.016, 0.12, 0x72daa8)
    b.box(x, 2.72, z, 2.96, 0.13, 0.49, ink)
    glow(b, x, 2.63, z, 2.4, 0.025, 0.09, 0xbdffda)
    for (let i = 0; i < 26; i++) {
      const sign = i % 2 ? 1 : -1
      b.box(
        x + sign * (1.14 + rand() * 0.43),
        0.02,
        z + (rand() - 0.5) * 1.3,
        0.11 + rand() * 0.087,
        0.04,
        0.076,
        i % 4 ? steel : palettes[room].pale,
        rand() * 6,
      )
    }
  }
  const { point: p, code } = rooms[room]
  const task = board(
    parent,
    code,
    ['SÉRUM', 'RADIO', 'COURANT'][['A', 'B', 'C'].indexOf(code)],
    palettes[room].logo,
    0x944328,
    3.6,
  )
  task.position.set(p.x, 2.71, p.z - 1.65)
  for (const s of [-1, 1]) b.pipe(p.x + 1.44 * s, 3.97, p.z - 1.65, 0.025, 1.55, steel)
  const sign = board(
    parent,
    code,
    palettes[room].logo,
    room === 'station' ? 'Y  /  TRAIN →' : 'POSTE  /  ' + code,
    0x275557,
    3.7,
  )
  sign.position.set(0, 2.865, room === 'station' ? -1.81 : room === 'tower' ? -0.936 : 3.88)
  b.flush()
}
