import * as T from 'three'
import { paint, randomSource } from './world-art.mjs'
import { batch } from './world-batch.mjs'
import { planeTrees } from './paris-art.mjs'

const stores = {
  nyc: ['MARKET', 'DELI', 'BARBER', 'COFFEE', 'BOOKS', 'DRY GOODS', 'FLOWERS', 'PHARMACY'],
  monaco: ['BRASSERIE', 'HÔTEL', 'JOURNAUX', 'CAFÉ', 'LIBRAIRIE', 'ÉPICERIE', 'FLEURISTE', 'PHARMACIE'],
  utrecht: ['BAKKERIJ', 'FIETSEN', 'KAPPER', 'KOFFIE', 'BOEKEN', 'SLAGERIJ', 'BLOEMEN', 'APOTHEEK'],
}
const shades = [0x932f18, 0x1d4351, 0x40372c, 0x255348, 0x4d3021, 0x2d3f41, 0x714439, 0x2c5e55]
const sides = [-1, 1]

export function earthMaterials(textures, key) {
  if (key === 'berlin') return textures
  const random = randomSource(838)
  const stone = key === 'monaco',
    dutch = key === 'utrecht'
  function surface(width, height, draw, grain = 24) {
    const tile = paint(width, height, (c, w, h) => {
      const rect = (color, x, y, a, b) => {
        c.fillStyle = color
        c.fillRect(x, y, a, b)
      }
      const fade = (x, y, w, h, top, bottom) => {
        const grad = c.createLinearGradient(x, y, x, y + h)
        grad.addColorStop(0, top)
        grad.addColorStop(1, bottom)
        rect(grad, x, y, w, h)
      }
      draw(c, rect, fade)
      const p = c.getImageData(0, 0, w, h)
      for (let j = 0; j < p.data.length; j += 4) {
        const t = grain * (random() - 0.5)
        for (let i = 0; i < 3; i++) p.data[j + i] += t
      }
      c.putImageData(p, 0, 0)
    })
    tile.anisotropy = 8
    return tile
  }
  const paving = surface(
    512,
    512,
    (c, rect) => {
      rect('#615c55', 0, 0, 512, 512)
      const w = dutch ? 32 : stone ? 64 : 128,
        h = dutch ? 16 : stone ? 32 : 128
      for (let i = 0; i < 512 / h; i++)
        for (let j = 0; j <= 512 / w; j++) {
          const x = (j - (dutch || stone ? (i % 2) * 0.5 : 0)) * w,
            y = i * h
          const t = Math.round(random() * 22 + (dutch ? 127 : 157))
          rect(
            dutch ? `rgb(${t},${t - 23},${t - 29})` : `rgb(${t},${t - 3},${t - 9})`,
            x,
            y,
            w - 1.6,
            h - 1.5,
          )
          rect('#fff7e039', x + 1, y + 1, w - 3, 1)
        }
      for (let j = 0; j < 90; j++) {
        c.beginPath()
        c.ellipse(
          random() * 512,
          random() * 512,
          random() * 25 + 1,
          random() * 9 + 2,
          random() * 3,
          0,
          Math.PI * 2,
        )
        c.fillStyle = j % 5 ? '#2816080c' : '#d7cdb417'
        c.fill()
      }
      for (let j = 0; j < 9; j++) {
        c.beginPath()
        let x = random() * 510,
          y = random() * 510
        c.moveTo(x, y)
        for (let k = 0; k < 11; k++) c.lineTo((x += random() * 10 - 7), (y += random() * 6))
        c.strokeStyle = '#2d211b69'
        c.stroke()
      }
    },
    54,
  )
  const facade = surface(1024, 1024, (c, rect, fade) => {
    for (let j = 0; j < 16; j++) {
      c.save()
      c.translate((j % 4) * 256, Math.floor(j / 4) * 256)
      c.beginPath()
      c.rect(0, 0, 256, 256)
      c.clip()
      rect(stone ? '#e7dacc' : '#bfa899', 0, 0, 256, 256)
      const bh = stone ? 32 : 8,
        bw = stone ? 128 : 21.33
      for (let row = 0; row < 256 / bh; row++) {
        for (let i = 0; i <= Math.ceil(256 / bw); i++) {
          const x = (i - (row % 2) * 0.5) * bw
          const v = stone ? 236 : Math.floor(166 + 63 * random())
          rect(`rgb(${v},${v - 6},${v - 13})`, x, row * bh, bw - 0.75, bh - 0.84)
          if (!stone) rect('#64372343', x, row * bh + 1, bw - 0.8, 0.8)
        }
      }
      const l = dutch ? 57 : stone ? 62 : 50
      const w = 256 - 2 * l
      rect('#422f2c', l - 5, 24, w + 10, 190)
      rect(dutch ? '#ede4db' : '#554d41', l, 27, w, 187)
      const lamp = random() > 0.9
      fade(l + 7, 34, w - 14, 171, lamp ? '#f7d282' : '#7690a1', lamp ? '#42281f' : '#161f25')
      for (let k = 0; k < 9; k++) {
        const h = 12 + random() * 60
        rect('#0b152542', l + 8 + (k * (w - 19)) / 9, 149 - h, (w - 19) / 9, h)
      }
      if (random() > 0.33) {
        const height = 22 + 60 * random()
        rect('#c9b797bb', l + 7, 36, w - 14, height)
        for (let k = 3; k < height; k += 4) rect('#121d234f', l + 7, 34 + k, w - 14, 1)
      }
      const trim = dutch || stone ? '#e8e5d7' : '#333336'
      rect(trim, 125, 32, 6, 175)
      rect(trim, l + 4, stone ? 83 : 112, w - 8, 6)
      if (dutch) for (const k of sides) rect(trim, 127 + k * 32, 33, 3, 174)
      rect('#a79a86', l - 10, 15, w + 20, 10)
      rect('#938573', l - 12, 211, w + 24, 12)
      rect('#daceb5', l - 12, 211, w + 24, 6)
      fade(l - 10, 223, w + 20, 18, '#18130b73', '#22170d00')
      fade(l - 5, 25, w + 10, 20, '#18130b89', '#22170d00')
      if (stone)
        for (const side of sides) {
          const x = side < 0 ? 12 : 201
          rect('#364e4a', x, 24, 43, 189)
          for (let k = 0; k < 34; k++) rect('#58716a', x + 4, 29 + k * 5, 35, 3.8)
        }
      fade(0, 0, 256, 16, '#392c1f3a', '#392c1f00')
      c.restore()
    }
  })
  // La même maçonnerie sans baies, pour les façades réellement percées.
  const masonry = surface(512, 512, (c, rect) => {
    rect(stone ? '#e7dacc' : '#bfa899', 0, 0, 512, 512)
    const bh = stone ? 32 : 8, bw = stone ? 128 : 512 / 24
    for (let row = 0; row < 512 / bh; row++)
      for (let i = 0; i <= Math.ceil(512 / bw); i++) {
        const x = (i - (row % 2) * 0.5) * bw
        const v = stone ? 236 : 166 + (((i % Math.round(512 / bw)) * 37 + row * 53) % 64)
        rect(`rgb(${v},${v - 6},${v - 13})`, x, row * bh, bw - 0.75, bh - 0.84)
        if (!stone) rect('#64372343', x, row * bh + 1, bw - 0.8, 0.8)
      }
  })
  const store = surface(
    2048,
    1024,
    (c, rect, fade) => {
      stores[key].forEach((name, j) => {
        c.save()
        c.translate((j % 4) * 512, Math.floor(j / 4) * 512)
        c.beginPath()
        c.rect(0, 0, 512, 512)
        c.clip()
        const paint = '#' + shades[j].toString(16)
        rect('#57524b', 0, 0, 512, 512)
        rect(paint, 9, 0, 494, 476)
        rect('#202123', 18, 12, 476, 97)
        rect(paint, 20, 14, 472, 93)
        for (const y of [10, 99]) rect('#c4b799', 21, y, 470, 3)
        c.textAlign = 'center'
        c.fillStyle = '#efe4c8'
        c.font = '700 54px serif'
        c.fillText(name, 256, 75, 438)
        rect('#151a1c', 21, 119, 470, 335)
        for (let i = 0; i < 3; i++) {
          const X = [29, 210, 312][i],
            w = i === 1 ? 92 : 171,
            h = i === 1 ? 310 : 262
          fade(X, 128, w, h, '#527080', '#151b1e')
          for (let k = 0; k < 6; k++) {
            const H = 64 + random() * 54
            rect('#11202d6c', X + (k * w) / 6, 140 + 114 - H, w / 6, H)
          }
          for (let k = 0; k < 3; k++) {
            const Y = 283 + k * 46
            for (let m = 0; m < Math.floor(w / 11); m++) {
              const H = 11 + random() * 24
              rect(['#eac69267', '#93382283', '#9a825362', '#40627266'][m % 4], X + 11 * m, Y - H, 10, H)
            }
            rect('#100f0ecc', X, Y, w, 7)
          }
          fade(X, 128, w, h, '#45576147', '#04050394')
          rect('#d8b381', X + 9, 150, w - 18, 3)
          rect('#191c1e', X, 181, w, 6)
          for (let k = 1; k < 3; k++) rect('#1a2222', X + (w * k) / 3, 131, 4, 50)
          if (i !== 1) {
            rect(paint, X, 399, w, 77)
            rect('#17141874', X + 8, 406, w - 16, 52)
            rect(paint, X + 10, 407, w - 19, 50)
          }
          if ((j === 2 || j === 6) && i !== 1) {
            rect('#777a74', X, 189, w, 191)
            for (let k = 0; k < 19; k++) {
              rect('#514d46', X, 192 + k * 10, w, 3)
              rect('#adaba5', X, 195 + k * 10, w, 2)
            }
          }
          rect('#fff6de33', X + 1, 128, 4, h)
        }
        for (const k of [0, 1]) rect('#c9b899', 215 + k * 84, 287, 4, 51)
        rect('#272621', 227, 239, 58, 23)
        c.fillStyle = '#f0e2ce'
        c.font = 'bold 17px sans-serif'
        c.fillText(String(16 + 53 * j), 256, 257)
        for (const x of [0, 490]) {
          rect('#b9a998', x, 0, 22, 510)
          for (let k = 1; k < 10; k++) rect('#635c51', x, k * 51, 22, 2)
        }
        fade(0, 470, 512, 42, '#17141030', '#171410c0')
        fade(0, 107, 512, 88, '#0c0d0e97', '#17161600')
        c.restore()
      })
    },
    29,
  )
  const tile = surface(
    512,
    512,
    (c, rect) => {
      rect('#615e58', 0, 0, 512, 512)
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 8; j++) {
          const n = Math.floor(184 + random() * 24)
          rect(`rgb(${n},${n},${n - 7})`, i * 64, j * 64, 62.4, 62.4)
          rect('#fffefa5e', i * 64, j * 64, 61, 1)
          if (random() < 0.22) rect('#26272311', i * 64, j * 64, 61, 62)
        }
      for (let i = 0; i < 120; i++) {
        const x = random() * 512,
          y = random() * 512
        c.beginPath()
        c.ellipse(x, y, random() * 7 + 0.6, random() * 19 + 2, random() * 3.14, 0, Math.PI * 2)
        c.fillStyle = '#36322512'
        c.fill()
      }
    },
    26,
  )
  return { ...textures, facade, masonry, store, paving, tile }
}

// Preserve each projected wall exactly. Recesses, window frames, cornices
// and other small details are grouped in 64 m cells around the player.
export function streetFronts(parent, b, map, key, economy, bay) {
  const cells = new Map()
  const cellAt = (x, z) => {
    const X = Math.floor(x / 64) * 64 + 32,
      Z = Math.floor(z / 64) * 64 + 32,
      id = X + Z * 1024
    if (!cells.has(id)) {
      const group = new T.Group()
      parent.add(group)
      // On the long route defer small 3D trim until the cell enters
      // walking range. Store local metre offsets, not transform matrices.
      const rows = map.stream ? [] : null
      if (rows) group.position.set(X, 0, Z)
      const tools = rows
        ? {
            box(x, y, z, ...args) {
              rows.push([x - X, y, z - Z, ...args])
            },
          }
        : batch(group, {})
      cells.set(id, { group, X, Z, tools, rows })
    }
    return cells.get(id).tools
  }
  function wall(x, z, yaw, w, h, i, j, tint, base = 0) {
    const nx = Math.sin(yaw),
      nz = Math.cos(yaw)
    const seed = i * 3149 + j * 179
    const front =
      w > 2.65 &&
      h >= 4 &&
      (!map.solid(x + nx, z + nz) ||
        (w > 10 && sides.some((s) => !map.solid(x + nx + nz * w * 0.33 * s, z + nz - nx * w * 0.33 * s))))
    const height = front ? Math.min(3.83, h * 0.6) : 0
    const n = Math.max(1, Math.round(w / (key === 'nyc' ? 2.43 : 2.79)))
    const floors = Math.max(1, Math.round((h - height) / 3.12))
    b.wall(
      x,
      base + (h + height) * 0.5,
      z,
      w,
      h - height,
      yaw,
      tint,
      'facade',
      n / 4,
      floors / 4,
      (seed % 4) * 0.25,
      (i % 4) * 0.25,
    )
    if (!front) return
    const shops = Math.min(14, Math.max(1, Math.round(w / 5.46)))
    const span = w / shops
    const relief = cellAt(x, z)
    const part = (dx, y, d, W, H, D, tone, tilt = 0) =>
      relief.box(x + dx * nz + d * nx, y + base, z - dx * nx + d * nz, W, H, D, tone, yaw, tilt)
    const trim = key === 'monaco' ? 0xeacba5 : key === 'utrecht' ? 0xdfc9b9 : 0xbba18d
    part(0, height + 0.02, 0.08, w + 0.08, 0.23, 0.36, trim)
    part(0, h - 0.19, 0.06, w + 0.06, 0.3, 0.34, 0x645b55)
    if (w > 6) {
      part(0.5 * w - 0.22, h * 0.5, 0.087, 0.095, h, 0.1, 0x65594f)
      part(0.5 * w - 0.22, 0.39, 0.09, 0.16, 0.78, 0.17, 0x373636)
    }
    const ledge = height + 0.12
    for (let k = 0; k < shops; k++) {
      const dx = (k + 0.5) * span - w / 2
      const shop = (seed + 4 + k * 5) % 8
      // Alternate retail bays with residential fronts and raised sills.
      if ((seed + k) % 4 === 0 && (shops > 1 || w < 4.2)) {
        b.wall(
          x + nz * dx,
          base + height * 0.5,
          z - nx * dx,
          span + 0.006,
          height,
          yaw,
          tint,
          'facade',
          0.25 * Math.max(1, Math.round(span / 2.5)),
          0.25,
          0.25 * (seed % 4),
          0,
        )
        part(dx, 0.27, 0.055, span, 0.53, 0.15, 0x645752)
        part(dx, 0.56, 0.091, span, 0.08, 0.23, trim)
        continue
      }
      b.wall(
        x + nz * dx,
        base + height * 0.5,
        z - nx * dx,
        span + 0.006,
        height,
        yaw,
        0xffffff,
        'store',
        0.247,
        0.495,
        (shop % 4) * 0.25 + 0.0015,
        (1 - Math.floor(shop / 4)) * 0.5 + 0.0025,
      )
      if (span > 2.42 && height >= 3.25) {
        const d = [0, 3, 6].includes(shop) && height >= 3.45 && w > 3.1 ? 0.77 : 0.413
        bay?.(
          x + nz * dx + nx * d,
          base + height * (d > 0.5 ? 0.685 : 0.753),
          z - nx * dx + nz * d,
          yaw,
          Math.min(span * 0.61, 1.93),
          seed + 11 * k,
        )
      }
      part(dx, 0.075, 0.062, span - 0.035, 0.13, 0.16, 0x59544f)
      part(dx, height * 0.12, 0.028, span * 0.19, 0.92, 0.076, 0x303435)
      part(dx, 0.09, 0.1, span * 0.23, 0.17, 0.22, 0x958974)
      if (w > 3.1) {
        part(dx - span * 0.46, height * 0.49, 0.04, 0.108, height * 0.98, 0.136, 0x9a8d7f)
        if ((shop + 1) % 3) {
          for (const s of sides)
            part(dx + span * 0.1 * s, height * 0.355, 0.024, 0.064, height * 0.65, 0.091, 0x202323)
        }
        if ([0, 3, 6].includes(shop) && height >= 3.45) {
          part(dx, height * 0.766, 0.46, span * 0.905, 0.078, 1.08, shades[shop], 0.255)
          part(dx, height * 0.766 - 0.202, 0.971, span * 0.905, 0.163, 0.068, shades[shop])
          if (!economy)
            for (let l = -3; l <= 3; l++) {
              part(
                dx + span * l * 0.134,
                height * 0.766 + 0.045,
                0.46,
                span * 0.027,
                0.019,
                1.075,
                0xd7ccaa,
                0.255,
              )
            }
        }
      }
      if (w < 4.2 || (economy && k % 2)) continue
      if (key === 'monaco' || (key === 'nyc' && shop === 1)) {
        for (let l = 0; l < Math.min(economy ? 1 : 3, floors); l++) {
          const y = ledge + (l * (h - height)) / floors
          const length = span * 0.85
          part(dx, y, 0.49, length, 0.19, 1.17, trim)
          for (const t of [0.44, 1]) part(dx, y + t, 1.02, length, 0.047, 0.049, 0x263230)
          const rails = economy ? 4 : 8
          for (let k = 0; k <= rails; k++)
            part(dx + (k / rails - 0.5) * length, y + 0.5, 1.02, 0.049, 1, 0.049, 0x263230)
          for (const s of sides) part(dx + s * length * 0.5, y + 1, 0.51, 0.051, 0.056, 1.02, 0x263230)
        }
      }
    }
    if (!economy) {
      const by = (h - height) / floors
      for (let k = 0; k < Math.min(n, 18); k++) {
        const dx = ((k + 0.5) * w) / n - w * 0.5
        part(dx, height + 0.147 * by, 0.08, (w / n) * 0.598, 0.126, 0.203, trim)
        if (key === 'utrecht') part(dx, height + 0.912 * by, 0.036, (w / n) * 0.587, 0.157, 0.18, 0xe3ccaf)
        // Appuis en relief, puis vie des étages : stores à demi baissés,
        // climatiseurs et jardinières, tirés de la même graine que la façade.
        for (let l = 0; l < Math.min(floors, 5); l++) {
          const foot = height + l * by
          if (l && l < 3) part(dx, foot + 0.147 * by, 0.07, (w / n) * 0.598, 0.1, 0.17, trim)
          const life = (seed * 31 + k * 17 + l * 53 + k * l * 7) % 13
          if (life < 3) part(dx, foot + (0.78 - life * 0.07) * by, 0.018, (w / n) * 0.44, (0.2 + life * 0.14) * by, 0.03, [0xcfc3a8, 0x8f8a7c, 0x6e5a48][life])
          else if (life === 4 && key === 'nyc') part(dx, foot + 0.27 * by, 0.19, 0.62, 0.38, 0.44, 0xa9a89f)
          else if (life === 5 && key !== 'nyc') {
            part(dx, foot + 0.215 * by, 0.17, (w / n) * 0.44, 0.17, 0.2, 0x7b4630)
            part(dx, foot + 0.285 * by, 0.17, (w / n) * 0.4, 0.14, 0.24, 0x4f5f35)
          }
        }
      }
      // Corniche à deux ressauts et bandeau d'étage.
      part(0, h - 0.42, 0.045, w + 0.04, 0.16, 0.22, trim)
      if (floors > 3) part(0, height + 2 * by + 0.02, 0.035, w + 0.03, 0.13, 0.12, trim)
    }
  }
  function finish() {
    for (const cell of cells.values()) {
      if (cell.rows) continue
      cell.tools.flush()
      delete cell.tools
      for (const obj of cell.group.children) obj.castShadow = false
    }
    return (g) => {
      for (const cell of cells.values()) {
        const { X, Z, group } = cell
        group.visible =
          g.phase === 'earth' && Math.hypot(X - g.player.x, Z - g.player.z) < (economy ? 83 : 112)
        if (group.visible && cell.rows) {
          const details = batch(group, {})
          for (const row of cell.rows) details.box(...row)
          details.flush()
          for (const obj of group.children) obj.castShadow = false
          delete cell.rows
          delete cell.tools
        }
      }
    }
  }
  return { wall, finish }
}

// A silhouette above the existing central footprint. The column and
// decorative figures are scenery and do not alter the surveyed layout.
export function tiergarten(parent, b, random, roadLines, economy) {
  const trees = []
  for (let j = 0; j < (economy ? 270 : 470); j++) {
    const x = (random() - 0.5) * 350,
      z = (random() - 0.5) * 350
    if (
      Math.hypot(x, z) < 59 ||
      roadLines.some(([a, c, d, e, w]) => {
        const t = Math.max(
          0,
          Math.min(1, ((x - a) * (d - a) + (z - c) * (e - c)) / ((a - d) ** 2 + (c - e) ** 2)),
        )
        return Math.hypot(a + t * (d - a) - x, c + t * (e - c) - z) < w / 2 + 2
      })
    )
      continue
    trees.push({ x, z })
  }
  planeTrees(parent, b, random, trees)
  const { pipe, beam, box } = b
  const patina = 0x5b6659,
    stone = 0xb3a38b,
    gold = 0xe7ad43,
    dark = 0x56493a
  for (const [y, w, h, color] of [
    [8.14, 21, 0.51, dark],
    [8.65, 20, 0.59, stone],
    [11.27, 12, 5, patina],
    [14.04, 18, 0.8, dark],
    [14.68, 16, 0.47, stone],
    [15.51, 12, 1.32, patina],
    [16.29, 10.29, 0.49, dark],
    [16.97, 9.42, 0.84, gold],
    [34.89, 7.66, 35.04, stone],
    [52.57, 8.35, 0.64, gold],
    [53.07, 8.85, 0.56, patina],
    [53.72, 10.04, 0.64, stone],
    [54.56, 8.68, 0.83, dark],
    [55.59, 6.15, 1.36, patina],
    [56.63, 3.83, 0.77, gold],
    [59.04, 1.75, 4.16, gold],
    [61.48, 1.12, 1.34, gold],
  ])
    pipe(0, y, 0, w, h, color)
  for (let n = 0; n < 20; n++) {
    const a = (2 * Math.PI * n) / 20,
      c = Math.cos(a),
      s = Math.sin(a)
    pipe(c * 7.82, 11.27, s * 7.82, 0.64, 5.08, stone)
    pipe(c * 4.74, 54.61, s * 4.74, 0.139, 1.3, patina)
    for (let j = 0; j < 4; j++) {
      const y = 21.76 + j * 8.74
      if (n === 0) pipe(0, y + 3.99, 0, 7.96, 0.29, dark)
      pipe(c * 3.86, y, s * 3.86, 0.345, 5.42, gold)
      pipe(c * 3.86, y - 2.56, s * 3.86, 0.53, 0.42, patina)
    }
  }
  for (const s of sides) {
    for (let i = 0; i < 11; i++) {
      const d = i * 0.12
      beam(s * 0.51, 60.6 - d * 1.72, -0.29, s * (4.39 - d), 64.21 - d * 3.52, -2.16 - d, 0.377, gold)
    }
    beam(0, 60.54, 0, s * 2.15, 61.61 + s, 1.24, 0.4, gold)
    box(s * 0.32, 57.96, 0, 1.48, 2.24, 2.1, gold, 0, 0, 0.24 * s)
  }
  pipe(2.15, 63.85, 1.24, 1.29, 0.7, gold)
  pipe(-2.2, 59.81, 1.28, 0.19, 8.63, gold)
}
