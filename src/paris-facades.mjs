import * as T from 'three'
import { paint } from './world-art.mjs'
import { buildings, parisObstacles, west, east, trees } from './paris-layout.mjs'

const brass = 0xb99c66,
  iron = 0x29363a,
  zinc = 0x5b6972,
  stone = 0xd4cabb,
  sill = 0xb4a795,
  ivory = 0xe5ded0,
  slate = 0x404d59
const yards = [
  'BRASSERIE',
  'ORFÈVRERIE',
  'JOURNAUX',
  'BOULANGERIE',
  'CINÉMA',
  'RELAIS POSTAL',
  'ÉDITIONS',
  'MAROQUINERIE',
]
function grain(c, w, h, random, scale = 26) {
  const data = c.getImageData(0, 0, w, h)
  for (let i = 0; i < data.data.length; i += 4) {
    const shade = (random() - 0.5) * scale
    for (let j = 0; j < 3; j++) data.data[i + j] += shade
  }
  c.putImageData(data, 0, 0)
}

function flats(random) {
  // Quatre baies × quatre étages. Pierres layées, meneaux, garde-corps et
  // voilages sont tracés à l’échelle de l’étage, la corniche reste en relief.
  return paint(1024, 1024, (c, w, h) => {
    function rect(color, x, y, W, H) {
      c.fillStyle = color
      c.fillRect(x, y, W, H)
    }
    for (let i = 0; i < 16; i++) {
      c.save()
      c.translate((i % 4) * 256, Math.floor(i / 4) * 256)
      rect('#c4b397', 0, 0, 256, 256)
      for (let j = 0; j < 9; j++) {
        for (let n = 0; n < 3; n++) {
          const x = n * 128 - (j % 2 ? 64 : 0)
          const a = Math.max(0, x),
            b = Math.min(x + 128, 256) - a
          if (b > 0) {
            rect(random() > 0.45 ? '#e1d7bc' : '#ddd1b8', a, j * 28.5, b - 1, 27.5)
            rect('#fffde973', a, j * 28.5, b - 1, 1.3)
          }
        }
      }
      rect('#938470', 54, 23, 148, 210)
      rect('#f6ebd2', 58, 25, 140, 196)
      rect('#7e7160', 62, 31, 132, 188)
      rect('#242725', 67, 36, 122, 178)
      const glow = random() > 0.79
      const gradient = c.createLinearGradient(71, 38, 95, 208)
      gradient.addColorStop(0, glow ? '#bc8952' : '#647988')
      gradient.addColorStop(0.33, glow ? '#e4ab6c' : '#3e4c57')
      gradient.addColorStop(1, glow ? '#b6703a' : '#20282c')
      rect(gradient, 71, 41, 114, 169)
      if (!glow && random() > 0.4) {
        for (let j = 0; j < 6; j++) {
          const W = 8 + random() * 11
          rect('#060b137e', 71 + j * 18, 133 - random() * 40, W, 73)
        }
      }
      if (random() > 0.4) {
        for (const side of [0, 1]) {
          for (let j = 0; j < 7; j++) {
            const X = side ? 180 - j * 5 : 72 + j * 5
            rect(j % 2 ? '#ded2ba66' : '#ad977a66', X, 43, 5, 161)
          }
        }
      }
      const frame = i % 3 ? '#393e3d' : '#bbb8a7'
      rect(frame, 124, 39, 7, 172)
      for (let j = 0; j < 3; j++) rect(frame, 68, 76 + j * 46, 121, 5)
      for (const side of [-1, 1]) {
        const X = side === -1 ? 18 : 202
        rect('#998c79', X - 2, 32, 39, 179)
        const shutter = random() > 0.2 ? ['#747569', '#939388'] : ['#53605e', '#415350']
        rect(shutter[0], X, 29, 34, 179)
        for (let k = 0; k < 34; k++) {
          rect(shutter[1], X + 2, 32 + k * 5, 30, 3.8)
          rect('#32373a66', X + 2, 35 + k * 5, 30, 1)
        }
        for (const k of [51, 182]) rect('#393939', X + 4, k, 27, 3)
      }
      rect('#998a72', 43, 15, 170, 7)
      rect('#f1e8d0', 41, 9, 174, 8)
      rect('#beae95', 53, 19, 150, 6)
      rect('#f5ebd8', 112, 9, 32, 24)
      if (i % 3 === 0) {
        c.beginPath()
        c.moveTo(44, 13)
        c.lineTo(128, 0)
        c.lineTo(212, 13)
        c.fill()
      }
      rect('#66584d', 46, 221, 164, 9)
      rect('#ece1c7', 43, 211, 170, 12)
      rect('#232b2e', 55, 157, 146, 5)
      rect('#303335', 55, 203, 146, 4)
      for (let j = 0; j < 12; j++) {
        const x = 56 + j * 13
        rect('#282e30', x, 160, 2.4, 50)
        if (j === 11) continue
        c.strokeStyle = '#2e3031'
        c.lineWidth = 1.86
        c.beginPath()
        c.ellipse(x + 7, 181, 6, 16, 0, 0, Math.PI * 2)
        c.stroke()
      }
      for (let j = 0; j < 180; j++) {
        const x = random() * 254,
          y = random() * 255
        rect(
          random() > 0.5 ? '#38291f10' : '#fcf5dd13',
          x,
          y,
          1 + random() * 3,
          Math.min(random() * 33, 256 - y),
        )
      }
      c.restore()
    }
    grain(c, w, h, random)
  })
}
function shops(random) {
  return paint(2048, 1024, (c, w, h) => {
    function rect(tone, x, y, W, H) {
      c.fillStyle = tone
      c.fillRect(x, y, W, H)
    }
    for (let n = 0; n < 8; n++) {
      c.save()
      c.translate((n % 4) * 512, Math.floor(n / 4) * 512)
      const wood = ['#812f26', '#1d403b', '#223139', '#795843', '#79392a', '#3e4e41', '#294354', '#604938'][n]
      rect(wood, 0, 0, 512, 512)
      rect('#efe2c284', 0, 7, 512, 2)
      rect('#120f0c77', 0, 97, 512, 6)
      rect('#ffefc0', 0, 93, 512, 3)
      c.textAlign = 'center'
      c.font = '700 54px serif'
      c.fillStyle = '#ffedb9'
      c.fillText(yards[n], 256, 70, 460)
      rect('#0f1a21', 32, 117, 448, 307)
      for (let j = 0; j < 3; j++) {
        const X = 44 + j * 143
        const grad = c.createLinearGradient(0, 120, 0, 413)
        grad.addColorStop(0, '#53636a')
        grad.addColorStop(0.32, n % 2 ? '#35312d' : '#262e2e')
        grad.addColorStop(1, '#111a20')
        rect(grad, X, 126, 133, 287)
        for (let k = 0; k < 6; k++) {
          const px = X + random() * 104
          rect('#738e9347', px, 132, 8 + random() * 12, 86 + random() * 125)
        }
        if (j !== 1) {
          for (let i = 0; i < 6; i++)
            rect(i % 2 ? '#896639' : '#eee0cc59', X + i * 21, 328 - random() * 22, 10 + random() * 9, 57)
          rect('#4a4b41', X + 5, 366, 125, 8)
        }
        rect(wood, X, 165, 133, 8)
        rect(wood, X + 59, 128, 6, 36)
      }
      rect('#eedfbf', 328, 274, 6, 48)
      for (let j = 0; j < 2; j++) {
        const X = j * 288 + 41
        rect('#0000004b', X, 438, 143, 50)
        rect(wood, X + 4, 441, 136, 44)
      }
      rect('#686259', 0, 492, 512, 20)
      if (n === 4 || n === 6 || n === 2) {
        for (let j = 0; j < 29; j++) {
          rect(j % 2 ? '#676968' : '#717472', 32, 114 + 10 * j, 448, 10)
          rect('#161e20', 32, 123 + 10 * j, 448, 1)
        }
        for (let j = 0; j < 3; j++) {
          c.save()
          // Affiches au format A0 : la case couvre 93 px/m en large, 134 en haut.
          c.translate(75 + j * 150, 236 + random() * 26)
          c.rotate((random() - 0.5) * 0.05)
          c.scale(0.69, 1)
          const [ground, band, title, line] = [
            ['#d8cfb8', '#873628', 'AVIS', 'GARE FERMÉE'],
            ['#1f4257', '#d9a441', 'BAL', 'PLACE DU QUAI'],
            ['#cfc8ae', '#2f5a4a', 'MARCHÉ', 'SAMEDI MATIN'],
          ][(j + n) % 3]
          rect('#17171766', -54, -76, 113, 159)
          rect(ground, -57, -80, 113, 159)
          rect(band, -50, -73, 99, 42)
          c.fillStyle = '#f3ead2'
          c.font = '900 27px sans-serif'
          c.fillText(title, 0, -42, 92)
          c.fillStyle = (j + n) % 3 === 1 ? '#f0dfb8' : '#33291f'
          c.font = '700 14px sans-serif'
          c.fillText(line, 0, -13, 98)
          for (let m = 0; m < 8; m++) rect((j + n) % 3 === 1 ? '#c7b98a' : '#5a4c42', -48, 4 + 8 * m, 54 + random() * 40, 2)
          c.restore()
        }
      }
      c.restore()
    }
    grain(c, w, h, random, 32)
  })
}
export function localTextures(textures, random) {
  const facade = flats(random),
    store = shops(random)
  facade.anisotropy = store.anisotropy = 4
  return { ...textures, facade, store }
}

function palatial(parent, b) {
  const { box, beam, pipe } = b
  for (const sign of [-1, 1]) {
    const z = sign > 0 ? 16.13 : -54.13
    box(0, 8.52, z, 26, 17, 1.3, stone, 0, 0, 0, 'rough')
    box(0, 15, z, 27, 0.56, 1.89, ivory)
    box(0, 13.43, z, 26.64, 1.28, 1.67, sill)
    box(0, 6, z, 24, 11.8, 1.36, 0x474746, 0, 0, 0, 'rough')
    for (let i = -4; i <= 4; i++) {
      const x = i * 2.88
      pipe(x, 6.17, z + sign * 0.79, 0.94, 12.34, stone, 'rough')
      for (const height of [0.33, 1.08, 11.53, 12.18]) pipe(x, height, z + sign * 0.79, 1.21, 0.38, ivory)
    }
    for (const side of [-1, 1]) {
      beam(0, 18.3, z + sign * 1.11, side * 13.72, 14.87, z + sign * 1.11, 0.36, ivory, 0.49)
    }
    const seal = new T.Mesh(
      new T.CylinderGeometry(0.97, 0.97, 0.18, 32),
      new T.MeshStandardMaterial({ color: brass, metalness: 0.71, roughness: 0.5 }),
    )
    seal.rotation.x = Math.PI * 0.5
    seal.position.set(0, 16.31, z + 1.068 * sign)
    parent.add(seal)
  }
  // Dôme du palais, tambour à nervures et lanternon en cuivre.
  const dome = new T.Mesh(
    new T.SphereGeometry(12, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new T.MeshStandardMaterial({ color: 0x476761, metalness: 0.34, roughness: 0.61 }),
  )
  dome.position.set(0, 21, -19)
  dome.scale.y = 0.74
  parent.add(dome)
  pipe(0, 19.5, -19, 23.5, 4.7, stone, 'rough')
  pipe(0, 21.43, -19, 24, 0.51, brass)
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8
    for (let k = 0; k < 7; k++) {
      const rib = (t) => [
        12.09 * Math.sin(a) * Math.cos(t),
        21 + 8.94 * Math.sin(t),
        -19 + 12.09 * Math.cos(a) * Math.cos(t),
      ]
      beam(...rib(k * 0.217), ...rib((k + 1) * 0.217), 0.187, 0x2c453e)
    }
  }
  pipe(0, 30.77, -19, 2.55, 2.54, stone)
  pipe(0, 32.11, -19, 2.96, 0.29, brass)
  pipe(0, 34.01, -19, 0.11, 4.2, iron)
  for (let n = 0; n < 3; n++)
    box(-0.59 - 1.11 * n, 35.04, -19, 1.11, 1.76, 0.08, [0x174a7f, 0xf2eee3, 0xba392e][n])
}

function elevation(b, block, side, random, economy) {
  const { box, wall, pipe } = b
  const { x, z, w, d, h } = block
  const angle = (side * Math.PI) / 2,
    dx = Math.sin(angle),
    dz = Math.cos(angle)
  const len = side % 2 ? d : w
  const X = x + dx * (side % 2 ? w : d) * 0.5,
    Z = z + dz * (side % 2 ? w : d) * 0.5
  const floors = Math.round((h - 4) / 3)
  const width = Math.max(3, Math.round(len / 3.2))
  const bay = len / width
  const flatY = 4 + (h - 4) * 0.5
  const add = (a, y, out, width, height, depth, color, rx = 0) =>
    box(X + a * dz + dx * out, y, Z - a * dx + dz * out, width, height, depth, color, angle, rx)
  const tint = [0xe9dfd4, 0xf6ede5, 0xe5dfd4, 0xe3d7c6][Math.floor(random() * 4)]
  wall(
    X + dx * 0.022,
    flatY,
    Z + dz * 0.022,
    len,
    h - 4,
    angle,
    tint,
    'facade',
    width * 0.25,
    floors * 0.25,
    Math.floor(random() * 4) * 0.25,
    0,
  )
  add(0, h - 0.23, 0.08, len + 0.57, 0.35, 0.55, stone)
  add(0, h + 0.08, 0.11, len + 0.81, 0.25, 0.81, ivory)
  add(0, 4, 0.09, len + 0.47, 0.27, 0.54, sill)
  add(0, 3.74, 0.22, len, 0.08, 0.71, ivory)
  const service = Math.max(2, Math.floor(width / 2))
  for (let i = 0; i < service; i++) {
    const off = ((i + 0.5) * len) / service - len * 0.5
    const shop = Math.floor(random() * 8)
    wall(
      X + off * dz + dx * 0.029,
      1.94,
      Z - off * dx + dz * 0.029,
      len / service - 0.27,
      3.75,
      angle,
      0xffffff,
      'store',
      0.244,
      0.49,
      (shop % 4) * 0.25 + 0.003,
      Math.floor(shop / 4) * 0.5 + 0.005,
    )
    add(off - (len / service) * 0.5 + 0.11, 1.97, 0.08, 0.31, 3.87, 0.22, stone)
    if ((shop === 0 || shop === 3) && !block.kind) {
      const shade = shop === 0 ? 0x823934 : 0x46635a
      add(off, 2.91, 0.73, len / service - 0.46, 0.08, 1.49, shade, 0.21)
      add(off, 2.68, 1.44, len / service - 0.44, 0.23, 0.09, shade)
      for (let j = -2; j <= 2; j++) {
        add(off + ((j * len) / service) * 0.18, 2.94, 0.76, 0.19, 0.037, 1.42, ivory, 0.21)
      }
    }
  }
  for (const level of [1, floors - 1]) {
    const y = 4 + (level * (h - 4)) / floors
    add(0, y, 0.19, len + 0.17, 0.21, 0.76, stone)
    if (level === 1 && floors <= 3) continue
    add(0, y + 0.87, 0.56, len, 0.09, 0.093, iron)
    add(0, y + 0.45, 0.56, len, 0.041, 0.045, iron)
    for (let k = 0; k < width; k++) {
      const off = (k + 0.5) * bay - len * 0.5
      add(off, y + 0.42, 0.56, 0.056, 0.87, 0.051, iron)
      if (!economy && k % 2 === 0) add(off, y - 0.27, 0.24, 0.21, 0.45, 0.43, sill)
    }
  }
  for (let k = 0; k < width; k += 2) {
    const shift = (k + 0.65) * bay - len * 0.5
    add(shift, h + 0.89, -0.59, 1.08, 1.55, 1.29, zinc)
    add(shift, h + 1, 0.061, 0.79, 1.01, 0.091, iron)
    add(shift, h + 1.66, -0.49, 1.31, 0.14, 1.49, sill)
  }
  if (!economy) {
    pipe(
      X + dx * 0.17 + dz * (len * 0.5 - 0.31),
      h * 0.5,
      Z + dz * 0.17 - dx * (len * 0.5 - 0.31),
      0.114,
      h,
      iron,
    )
  }
}
export function architecture(parent, b, random, economy, blocks = buildings) {
  for (const building of blocks) {
    const { x, z, w, d, h } = building
    b.box(x, h * 0.5, z, w, h, d, stone)
    b.box(x, h + 1.34, z, w - 3.1, 2.73, d - 3.1, slate)
    for (let side = 0; side < 4; side++) {
      const angle = (side * Math.PI) / 2,
        X = Math.sin(angle),
        Z = Math.cos(angle)
      const reach = 0.5 * (side % 2 ? w : d) - 0.73
      b.box(
        x + reach * X,
        h + 1.24,
        z + reach * Z,
        side % 2 ? d : w,
        0.27,
        3.13,
        zinc,
        angle,
        1.064,
        0,
        'rough',
      )
      // Continuous river blocks only need detail on street-facing elevations.
      if (!building.faces || building.faces.includes(side)) elevation(b, building, side, random, economy)
    }
    for (const s of [-1, 1]) {
      const X = x + s * (w * 0.5 - 2),
        Z = z - d * 0.23
      b.box(X, h + 2.19, Z, 1.42, 3.58, 2.26, 0x968476, 0, 0, 0, 'rough')
      for (let j = 0; j < 4; j++)
        b.pipe(X, h + 4.14, Z + j * 0.48 - 0.72, 0.32, 0.54, j % 2 ? 0xa46247 : 0x915a45)
    }
  }
  if (blocks === buildings) palatial(parent, b)
}

function surface(random) {
  return paint(2048, 2048, (c, w, h) => {
    c.scale(w / 202, h / 202)
    c.translate(101, 101)
    const rect = (col, x, z, a, d) => {
      c.fillStyle = col
      c.fillRect(x, z, a, d)
    }
    rect('#8c867c', -101, -101, 202, 202)
    for (let i = -56; i < 57; i++)
      for (let j = -58; j < 58; j++) {
        rect(random() > 0.53 ? '#a29c90' : '#a7a094', i * 1.84, j * 1.8, 1.79, 1.74)
      }
    for (const [x, z, W, D] of [
      [-71, -78, 16, 179],
      [-98, 17, 195, 11],
      [-8, 25, 16, 76],
      [-100, -73, 200, 11],
      [-97, 62, 195, 8],
      [42, 8, 7, 58],
      [-100, -3, 48, 8],
    ]) {
      rect('#c8c0ab', x - 0.39, z - 0.39, W + 0.78, D + 0.78)
      rect('#656465', x, z, W, D)
      const vertical = W < D
      c.save()
      c.translate(x + (vertical ? W / 2 : 0), z + (vertical ? 0 : D / 2))
      if (vertical) c.rotate(Math.PI * 0.5)
      const length = vertical ? D : W
      for (let i = 0; i < length; i += 6) {
        rect('#e8e4d4a0', i, -0.084, 2.73, 0.168)
        for (const s of [-1, 1]) rect('#e3dba67b', i, s * ((vertical ? W : D) * 0.5 - 0.56), 5.86, 0.13)
      }
      for (let n = 0; n < 15; n++) {
        const width = random() * 4 - 2
        for (let i = 0; i < length; i += 0.92)
          rect('#13191e16', i, width + Math.sin(i * 0.05 + n) * 0.92, 0.94, 0.18)
      }
      c.restore()
    }
    for (const [x, z, rotation] of [
      [0, 36, 0],
      [0, 59, 0],
      [-63, 13, 0],
      [-63, -57, 0],
      [35, 22, 1],
      [47, 50, 0],
      [-50, -67, 1],
      [33, -67, 1],
    ]) {
      c.save()
      c.translate(x, z)
      c.rotate((rotation * Math.PI) / 2)
      for (let j = -5; j <= 5; j++) rect('#ede5ce9e', j * 0.83, -1.37, 0.46, 2.74)
      c.restore()
    }
    for (let i = 0; i < 2370; i++) {
      const x = random() * 202 - 101,
        z = random() * 202 - 101,
        r = 0.5 + random() * 3.6
      const shade = c.createRadialGradient(x, z, 0, x, z, r)
      shade.addColorStop(0, random() > 0.7 ? '#ece3cd59' : '#1812194f')
      shade.addColorStop(1, '#71747500')
      rect(shade, x - r, z - r, r * 2, r * 2)
    }
    for (const o of parisObstacles)
      for (let k = 0; k < 14; k++) {
        const pad = k * 0.106
        rect('#2119190c', o.x - o.w * 0.5 - pad, o.z - o.d * 0.5 - pad, o.w + 2 * pad, o.d + 2 * pad)
      }
    for (let i = 0; i < 185; i++) {
      c.strokeStyle = i % 2 ? '#29292980' : '#c5ba9a66'
      c.lineWidth = 0.043
      c.beginPath()
      let x = random() * 202 - 101,
        z = random() * 202 - 101
      c.moveTo(x, z)
      for (let j = 0; j < 8; j++) {
        x += random() * 1.23 - 0.5
        z += random() * 0.72
        c.lineTo(x, z)
      }
      c.stroke()
    }
    grain(c, w, h, random, 33)
  })
}
export function pavement(parent, b, random, economy) {
  const map = surface(random)
  const bumps = paint(512, 512, (c, w, h) => {
    c.fillStyle = '#47484a'
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 32; j++)
      for (let i = -1; i < 16; i++) {
        const k = random() * 38 + 133
        c.fillStyle = 'rgb(' + k + ',' + k + ',' + k + ')'
        c.fillRect(i * 32 + (j % 2) * 16, j * 16, 31, 15)
      }
    grain(c, w, h, random, 123)
  })
  bumps.repeat.set(28, 28)
  bumps.colorSpace = T.NoColorSpace
  map.anisotropy = 4
  const mat = new T.MeshStandardMaterial({
    map,
    bumpMap: bumps,
    bumpScale: 0.042,
    roughness: 0.71,
    roughnessMap: bumps,
    metalness: 0.082,
  })
  const pavement = new T.Mesh(new T.PlaneGeometry(202, 202), mat)
  pavement.rotation.x = -Math.PI * 0.5
  pavement.position.z = 21
  pavement.receiveShadow = true
  parent.add(pavement)
  // La projection UV correspond à z ∈ [−80,122].
  map.offset.y = -21 / 202
  for (let i = 0; i < (economy ? 150 : 410); i++) {
    const x = random() * 194 - 97,
      z = random() * 172 - 76
    const radius = 0.07 + random() * 0.23
    b.box(x, 0.005, z, radius, 0.009, radius * 0.76, i % 3 ? 0xa49d88 : 0x564f42, random() * Math.PI)
  }
}
