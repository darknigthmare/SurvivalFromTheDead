import { print } from './city-district-art.mjs'
import { decal } from './city-detail.mjs'
import { scanUnit } from './port-media.mjs'

const ink = 0x202730,
  ivory = 0xd6d2bb,
  trim = 0x7d8988,
  aluminum = 0xa9aea8,
  timber = 0x87583a

export function furnish(b, room, site, accent, r) {
  const { box, beam, pipe } = b
  function screen(x, y, z, angle, index) {
    const sign = Math.cos(angle)
    box(x, y - 0.21, z, 0.36, 0.045, 0.24, ink)
    box(x, y - 0.13, z, 0.057, 0.27, 0.078, trim)
    box(x, y, z, 0.56, 0.395, 0.058, ink)
    print(b, index, x, y, z + sign * 0.032, 0.516, 0.347, angle)
    box(x, y - 0.203, z + sign * 0.18, 0.4, 0.028, 0.14, ink)
  }
  for (const { type, u: x, v: z, a: w, b: d, h } of site.parts) {
    if (type === 'wall') continue
    if (type === 'scanner') {
      const model = scanUnit()
      if (model) {
        model.position.set(x, 0.03, z)
        room.add(model)
      } else {
        box(x, h * 0.5, z + 0.5, w, h, 1.3, ivory)
        box(x, 0.49, z - 0.6, 0.75, 0.98, 1.22, accent)
      }
    }
    if (type === 'bench') {
      const count = Math.floor(w / 0.74)
      box(x, 0.36, z, w - 0.19, 0.1, 0.13, ink)
      for (const sign of [-1, 1]) {
        box(x + sign * w * 0.36, 0.21, z, 0.095, 0.42, 0.55, trim)
        box(x + sign * w * 0.36, 0.065, z, 0.14, 0.08, 0.72, ink)
      }
      for (let j = 0; j < count; j++) {
        const xx = x + w * ((j + 0.5) / count - 0.5)
        const c = j === 1 ? trim : accent
        box(xx, 0.46, z - 0.05, 0.65, 0.089, 0.59, c)
        box(xx, 0.744, z + 0.224, 0.65, 0.561, 0.079, c, 0, 0.13)
        box(xx, 0.85, z + 0.178, 0.35, 0.055, 0.017, ink, 0, 0.13)
        box(xx + 0.304, 0.55, z, 0.036, 0.26, 0.055, trim)
        box(xx + 0.304, 0.67, z, 0.056, 0.038, 0.49, ink)
      }
    }
    if (type === 'desk') {
      box(x, h * 0.44, z, w - 0.11, h * 0.88, d - 0.11, timber, 0, 0, 0, 'rough')
      box(x, 0.125, z, w - 0.05, 0.18, d - 0.05, ink)
      box(x, h - 0.16, z, w, 0.135, d, accent)
      box(x, h - 0.07, z, w + 0.02, 0.08, d + 0.02, ivory)
      for (const s of [-1, 1]) {
        const xx = x + s * 0.28 * w
        screen(
          xx,
          h + 0.2,
          z,
          s < 0 ? Math.PI : 0,
          site.id === 'hospital' ? 18 : site.id === 'police' ? 17 : 16,
        )
        for (let i = 0; i < 5; i++) {
          box(xx + 0.48, h + i * 0.04, z - 0.12, 0.33, 0.041, 0.23, i % 2 ? ivory : 0x805646, r() * 0.51)
        }
        box(xx, 0.67, z + d * 0.45, 0.68, 0.78, 0.089, trim)
        for (let j = 0; j < 3; j++) {
          box(xx, 0.41 + j * 0.26, z + d * 0.47, 0.65, 0.24, 0.086, 0x69746d)
          box(xx, 0.46 + j * 0.26, z + d * 0.51, 0.17, 0.035, 0.038, ink)
        }
      }
      box(x, 0.72, z - d * 0.47, 1.55, 0.44, 0.096, accent)
      print(b, 14, x, 0.72, z - d * 0.47 - 0.051, 1.47, 0.37, Math.PI)
    }
    if (type === 'partition' || type === 'pillar') {
      box(x, h / 2, z, w, h, d, ivory, 0, 0, 0, 'rough')
      for (const y of [0.23, 1.1, 2.77, h - 0.11]) {
        box(x, y, z, w + 0.045, 0.119, d + 0.045, y < 1 ? ink : accent)
      }
      if (w > 1) {
        const index = site.id === 'metro' ? 16 : site.id === 'police' ? 17 : 18
        for (const s of [-1, 1]) {
          const a = s < 0 ? Math.PI : 0
          box(x, 1.86, z + s * (d / 2 + 0.03), 1.72, 1.26, 0.061, ink)
          print(b, index, x, 1.86, z + s * (d / 2 + 0.066), 1.64, 1.18, a)
          decal(b, 'poster', x - 1.6, 1.65, z + s * (d / 2 + 0.012), 0.59, 0.78, a)
          decal(b, 'danger', x + 1.6, 1.68, z + s * (d / 2 + 0.012), 0.54, 0.56, a)
        }
      }
    }
    if (type === 'bars') {
      const n = Math.ceil(Math.max(w, d) / 0.17)
      for (let j = 0; j <= n; j++) {
        const p = j / n - 0.5
        pipe(x + (w > d ? p * w : 0), h * 0.5, z + (w < d ? p * d : 0), 0.043, h, ink)
      }
      for (const y of [0.06, 0.63, 1.3, 2.37, 3.54, 3.91]) box(x, y, z, w, 0.083, d, trim)
      if (w > d) {
        box(x, 1.21, z - 0.089, 0.41, 0.42, 0.13, ink)
        box(x, 1.21, z - 0.161, 0.14, 0.04, 0.05, aluminum)
      }
    }
    if (type === 'locker') {
      const n = Math.floor(d / 0.53)
      box(x, h * 0.5, z, w, h, d, ink)
      for (let j = 0; j < n; j++) {
        const zz = z + d * ((j + 0.5) / n - 0.5)
        box(x - w / 2, h * 0.5, zz, 0.049, h - 0.059, d / n - 0.018, j % 3 === 0 ? accent : 0x6a7776)
        for (let i = 0; i < 4; i++) box(x - w / 2 - 0.033, 1.81 + i * 0.048, zz, 0.021, 0.016, 0.28, ink)
        box(x - w / 2 - 0.058, 1.15, zz + 0.16, 0.075, 0.14, 0.06, aluminum)
        box(x - w / 2 - 0.03, 1.56, zz, 0.032, 0.078, 0.17, ivory)
      }
    }
    if (type === 'bed') {
      for (const s of [-1, 1]) {
        for (const e of [-1, 1]) {
          const u = x + s * 0.423,
            v = z + e * 0.93
          pipe(u, 0.43, v, 0.061, 0.686, aluminum)
          beam(u - 0.066, 0.13, v, u + 0.066, 0.13, v, 0.21, ink, 0.21, '', true)
        }
        pipe(x + s * 0.477, 0.83, z + 0.71, 0.038, 0.54, trim)
        pipe(x + s * 0.477, 0.83, z - 0.71, 0.038, 0.54, trim)
        for (const y of [0.92, 1.1]) box(x + s * 0.477, y, z, 0.034, 0.04, 1.48, aluminum)
        box(x, 0.82, z + s * 1.12, 1.02, 0.52, 0.056, ivory)
        box(x, 0.87, z + s * 1.12, 0.73, 0.079, 0.065, accent)
      }
      box(x, 0.57, z, w, 0.18, d, trim)
      box(x, 0.72, z, w - 0.11, 0.19, d - 0.17, ivory)
      box(x, 0.84, z - 0.35, 0.92, 0.07, 1.35, 0x609496)
      box(x, 0.87, z + 0.805, 0.75, 0.12, 0.43, 0xeae3d5, 0, -0.093)
      pipe(x + 0.463, 1.46, z + 0.94, 0.028, 1.71, aluminum)
      box(x + 0.463, 2.29, z + 0.94, 0.44, 0.026, 0.031, trim)
      box(x + 0.292, 2.11, z + 0.94, 0.178, 0.31, 0.06, ivory)
      box(x + 0.292, 2.05, z + 0.94, 0.18, 0.15, 0.062, 0x996145)
      beam(x + 0.29, 1.95, z + 0.94, x + 0.32, 0.94, z + 0.31, 0.01, ivory)
    }
    if (type === 'turnstile') {
      box(x, 0.52, z, w - 0.1, 1, d - 0.1, trim)
      box(x, 1.02, z, w, 0.22, d, aluminum)
      box(x, 1.01, z - 0.87, 0.31, 0.184, 0.078, ink)
      box(x, 1.015, z - 0.916, 0.132, 0.087, 0.033, 0x50e48d, 0, 0, 0, 'lit')
      box(x, 1.134, z - 0.59, 0.29, 0.042, 0.32, accent)
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3
        beam(x, 0.67, z, x + 0.2, 0.67 + Math.sin(a) * 0.55, z + Math.cos(a) * 0.55, 0.053, trim)
      }
    }
    if (type === 'tickets') {
      for (let j = -1; j < 3; j++) {
        const u = x + (j - 0.5) * 1.21
        box(u, 1.24, z, 1.135, 2.43, 1.22, accent)
        box(u, 1.43, z + 0.616, 0.922, 0.78, 0.083, ink)
        print(b, 16, u, 1.46, z + 0.662, 0.86, 0.63)
        box(u, 0.97, z + 0.663, 0.83, 0.15, 0.138, trim)
        box(u, 0.65, z + 0.61, 0.63, 0.17, 0.057, ink)
        print(b, 8, u, 2.07, z + 0.617, 0.95, 0.26)
      }
    }
    if (type === 'shelf' || type === 'stall') {
      const stall = type === 'stall'
      const top = stall ? 0.91 : h - 0.14
      box(x, 0.154, z, w, 0.29, d, stall ? timber : ink)
      if (stall) {
        box(x, 0.55, z, w - 0.051, 0.65, d - 0.05, 0x614831, 0, 0, 0, 'rough')
        for (let i = 0; i < 10; i++) box(x - 2.7 + 0.6 * i, 0.562, z, 0.055, 0.69, d, timber)
        stallAwning(b, x, z, w)
      }
      for (let i = 0; i < 3; i++) box(x + w * (i * 0.5 - 0.5), top * 0.5, z, 0.083, top, d, trim)
      const layers = stall ? 1 : 4
      for (let j = 0; j < layers; j++) {
        const y = top - j * 0.524
        box(x, y, z, w, 0.093, d, stall ? timber : aluminum)
        for (let i = 0; i < 10; i++) {
          const u = x + w * ((i + 0.5) / 10 - 0.5)
          if (!stall && r() < 0.32) continue
          const color = [0xb99454, 0x9b4430, 0x969643, 0xcc832d, 0x758650][(i + j) % 5]
          if (stall) {
            box(u, y + 0.19, z, 0.56, 0.29, 1.55, timber)
            for (let k = 0; k < 6; k++) {
              const v = z + (k - 2.5) * 0.216
              pipe(u - 0.102, y + 0.354, v, 0.22, 0.186, color)
              pipe(u + 0.102, y + 0.35 + r() * 0.09, v, 0.227, 0.2, color)
            }
          } else {
            box(u, y + 0.22, z, 0.492, 0.351, 0.86, color)
            box(u, y + 0.268, z, 0.4, 0.112, 0.873, ivory)
          }
        }
      }
    }
  }
}

function stallAwning(b, x, z, w) {
  for (const s of [-1, 1]) b.pipe(x + s * (w * 0.5 - 0.06), 1.47, z + 0.31, 0.071, 2.94, 0x4d483d)
  for (let i = 0; i < 12; i++) {
    const u = x + w * ((i + 0.5) / 12 - 0.5)
    const color = i % 2 ? 0xa4432b : 0xe1d8b7
    b.box(u, 2.91, z, w / 12, 0.084, 2.15, color, 0, -0.15)
    b.box(u, 2.65, z - 1.02, w / 12, 0.27, 0.049, color)
  }
  print(b, 19, x, 1.93, z + 0.26, 1.14, 0.86, Math.PI)
  b.box(x, 1.93, z + 0.31, 1.22, 0.93, 0.079, ink)
  for (const s of [-1, 1]) b.pipe(x + s * 0.45, 2.63, z + 0.31, 0.025, 0.59, trim)
}
