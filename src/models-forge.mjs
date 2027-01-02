import { nailer } from './models-makeshift.mjs'
import { isHandgun } from './weapon-catalog.mjs'
import { CircleGeometry, Mesh, RingGeometry } from 'three'
import { tint } from './models-geometry.mjs'
import { collar } from './models-accessories.mjs'
import { metal, nylon } from './models-surface.mjs'

const black = 0x171d20,
  rubber = 0x27292a,
  steel = 0x48525b,
  wear = 0x92948c,
  brass = 0xb28248,
  iron = 0x303a40,
  red = 0xc8492e
const sides = [-1, 1]
export const finish = (spec) =>
  [spec.finish, 0x484f35, 0x38414b, 0xedece3, 0x9c7951, 0x242832, 0x7d4230][spec.paint]
export function tubeEnd(spec) {
  const shift = [0, -0.074, 0.095, 0.028, 0.052][spec.barrel]
  return -(spec.length + (isHandgun(spec) ? shift * 0.43 : shift))
}

function screw(g, s, y, z, x = 0.037) {
  g.tube(black, [s * (x - 0.004), y, z], [s * x, y, z], 0.0053, 10)
  g.tube(wear, [s * x, y, z], [s * (x + 0.0008), y, z], 0.0034, 6)
  g.box(rubber, s * (x + 0.001), y, z, 0.001, 0.0011, 0.005)
}

// Pistols have a moving upper slide, an undercut trigger guard and a
// separate magazine inserted into the grip. Co-ordinates match the FPS hand.
export function handgun(g, slide, action, s, c, inspect, z) {
  const v = s.variant
  if (v === 3) return nailer(g, slide, action, c, z, inspect)
  const w = v === 2 ? 0.061 : v === 1 ? 0.044 : 0.052
  const len = 0.147 - z - 0.022
  const center = 0.147 - len / 2
  g.rail(c, 0, -0.018, center, w, 0.044, len, 0.007)
  g.rail(iron, 0, -0.035, center - 0.034, w * 0.83, 0.019, len - 0.076, 0.006)
  action.rail(v === 1 ? steel : tint(c, 1.08), 0, 0.015, center, w + 0.004, 0.047, len, 0.011)
  action.rail(black, 0, 0.036, center, w * 0.78, 0.008, len - 0.009, 0.003)
  g.tube(black, [0, 0.008, 0.102], [0, 0.008, z + 0.006], w * 0.37, 14)
  collar(g, 0.008, z, z + 0.016, w * 0.4, 0.008, steel, 16)
  g.rail(rubber, 0, 0.04, 0.041, 0.046, 0.023, 0.118, 0.004)
  for (const side of sides) {
    action.rail(black, side * (w / 2 + 0.002), 0.018, 0.032, 0.003, 0.021, 0.057, 0.003)
    action.rail(wear, side * (w / 2 + 0.003), 0.011, 0.034, 0.003, 0.008, 0.047, 0.001)
    for (let i = 0; i < 8; i++) {
      action.rail(steel, side * (w / 2 + 0.0025), 0.016, 0.087 + i * 0.007, 0.003, 0.03, 0.004, 0.001)
      if (v !== 1)
        action.rail(steel, side * (w / 2 + 0.0025), 0.014, z + 0.038 + i * 0.007, 0.003, 0.027, 0.003, 0.001)
    }
    const tone = v === 2 ? 0x754836 : v === 1 ? 0x343b37 : rubber
    if (inspect) {
      g.tile = nylon
      g.rail(tone, side * 0.022, -0.107, 0.104, 0.014, 0.12, 0.064, 0.007)
      for (let j = 0; j < 10; j++)
        g.rail(
          tint(tone, 1.41),
          side * 0.029,
          -0.066 - j * 0.009,
          0.091 + j * 0.002,
          0.002,
          0.003,
          0.046,
          0.001,
        )
      g.tile = metal
    }
    screw(g, side, -0.054, 0.11, 0.031)
    screw(g, side, -0.144, 0.11, 0.031)
    g.rail(steel, side * 0.03, -0.013, 0.071, 0.011, 0.014, 0.035, 0.004)
    g.tube(steel, [side * 0.02, -0.029, z + 0.027], [side * 0.02, -0.026, 0.018], 0.004, 8)
  }
  g.rail(rubber, 0, -0.096, 0.105, 0.052, 0.134, 0.069, 0.012)
  g.rail(iron, 0, -0.059, 0.024, 0.016, 0.047, 0.011, 0.004)
  g.rail(steel, 0, -0.081, 0.052, 0.016, 0.009, 0.065, 0.003)
  g.tube(black, [0, -0.033, 0.055], [0, -0.069, 0.046], 0.0058, 9)
  g.rail(black, 0, -0.032, 0.121, 0.056, 0.031, 0.083, 0.01)
  if (v === 2) {
    g.tube(steel, [0, 0.009, 0.124], [0, 0.043, 0.168], 0.01, 10)
    g.rail(steel, 0, 0.035, z + 0.045, 0.047, 0.014, 0.052, 0.004)
  }
  const base = -[0.174, 0.158, 0.22, 0.186, 0.166][s.feed]
  slide.rail(iron, 0, base / 2 - 0.022, 0.106, 0.045, -base - 0.038, 0.054, 0.006)
  slide.rail(s.feed === 3 ? brass : black, 0, base, 0.105, 0.059, 0.021, 0.078, 0.005)
  for (let i = 0; i < s.stock + 1; i++)
    g.rail(s.stock === 3 ? brass : steel, 0, -0.067 - i * 0.013, 0.137, 0.058, 0.007, 0.013, 0.002)
}

function lattice(g, z, side, n, tone) {
  for (let i = 0; i < n; i++) {
    const off = z - i * 0.027
    g.rail(black, side * 0.039, 0.009, off, 0.003, 0.017, 0.021, 0.003)
    g.rail(tone, side * 0.041, -0.015, off, 0.003, 0.006, 0.02, 0.002)
  }
}

// Each line has its own shroud, exposed barrel section and front sight.
export function front(g, slide, s, c, z) {
  const f = s.family,
    v = s.variant
  const end = z + Math.min(-z * 0.35, f === 'precision' ? 0.268 : f === 'support' ? 0.17 : 0.112)
  const l = -end - 0.031,
    mid = end + l * 0.5
  const wood = (f === 'marksman' || f === 'precision') && v === 0
  const open = (f === 'pdw' && v === 2) || (f === 'support' && v === 2)
  const tube = f === 'scatter'
  const high = f === 'support'
  if (tube) {
    g.tube(black, [0, 0.01, -0.031], [0, 0.01, z], 0.022, 16)
    g.tube(steel, [0, -0.034, -0.03], [0, -0.034, -0.372], 0.019, 14)
    g.rail(steel, 0, 0.034, z / 2, 0.017, 0.009, -z - 0.01, 0.003)
    const length = v === 1 ? 0.139 : 0.229
    slide.rail(c, 0, -0.027, -0.208, 0.081, 0.079, length, 0.016)
    for (let i = 0; i < (v === 1 ? 6 : 11); i++)
      slide.rail(rubber, 0, -0.029, -0.208 + length / 2 - 0.015 - i * 0.02, 0.083, 0.08, 0.008, 0.017)
    g.rail(iron, 0, -0.01, z + 0.092, 0.048, 0.083, 0.022, 0.008)
    for (let i = 0; i < 8; i++) g.rail(rubber, 0, 0.035, z + 0.041 + i * 0.018, 0.022, 0.018, 0.009, 0.004)
    if (v === 2)
      for (let i = 0; i < 6; i++) {
        const d = 0.025 + i * 0.024
        g.tube(0x732f24, [0.046, -0.06, d], [0.046, 0.015, d], 0.011, 12)
        g.tube(brass, [0.046, 0.015, d], [0.046, 0.025, d], 0.012, 12)
        g.rail(rubber, 0.042, -0.021, d, 0.029, 0.03, 0.024, 0.002)
      }
    return
  }
  if (open) {
    g.tube(c, [0, 0, -0.027], [0, 0, end], 0.041, 16)
    for (let k = 0; k < Math.floor(l / 0.028); k++) {
      const d = -0.049 - k * 0.028
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          x = Math.cos(a),
          y = Math.sin(a)
        g.tube(black, [x * 0.038, y * 0.038, d], [x * 0.042, y * 0.042, d], 0.009, 8)
      }
    }
  } else if (wood) {
    g.rail(c, 0, -0.028, mid, 0.074, 0.068, l, 0.024)
    g.tube(steel, [0, 0.009, 0.096], [0, 0.009, end], 0.022, 16)
    g.rail(tint(c, 1.27), 0, -0.021, mid, 0.076, 0.036, l * 0.71, 0.012)
    for (const d of [end + 0.014, -0.079]) g.rail(black, 0, -0.016, d, 0.079, 0.089, 0.017, 0.015)
    for (const side of sides)
      for (let i = 0; i < 3; i++)
        g.rail(tint(c, 0.6), side * 0.038, -0.023 + i * 0.007, mid, 0.002, 0.004, l * 0.64, 0.001)
  } else {
    g.rail(iron, 0, 0, mid, 0.07, 0.07, l, 0.011)
    g.rail(c, 0, -0.008, mid, 0.077, 0.081, l - 0.008, 0.015)
    if (high) g.rail(rubber, 0, -0.038, mid, 0.089, 0.055, l - 0.027, 0.013)
    const n = Math.floor(l / 0.027)
    for (const side of sides) {
      lattice(g, -0.05, side, n, steel)
      screw(g, side, -0.012, end + 0.023, 0.043)
    }
    g.rail(black, 0, 0.033, mid, 0.048, 0.012, l, 0.003)
    for (let i = 0; i < Math.floor(l / 0.014); i++)
      g.rail(steel, 0, 0.042, -0.039 - i * 0.014, 0.041, 0.007, 0.009, 0.002)
  }
  const r = s.barrel === 4 ? 0.024 : high ? 0.021 : 0.016
  g.tube(black, [0, 0, end + 0.024], [0, 0, z + 0.012], r, 16)
  collar(g, 0, z, z + 0.031, r + 0.004, 0.009, steel, 16)
  collar(g, 0, end - 0.016, end + 0.015, 0.044, 0.036, iron, 14)
  for (const d of [z + 0.041, end - 0.031]) g.tube(steel, [0, 0, d], [0, 0, d + 0.008], r + 0.003, 12)
  if (high) {
    g.tube(steel, [0, -0.029, -0.076], [0, -0.029, z + 0.084], 0.011, 10)
    g.rail(steel, 0, 0, z + 0.09, 0.045, 0.095, 0.024, 0.008)
    for (let i = 0; i < 8; i++)
      collar(g, 0, z + 0.115 + i * 0.008, z + 0.12 + i * 0.008, 0.028, 0.018, steel, 12)
  }
  if (f === 'burst' || v === 2) {
    const d = end - 0.024
    g.rail(iron, 0, 0.012, d, 0.049, 0.067, 0.028, 0.005)
    for (const side of sides) g.tube(iron, [side * 0.021, 0.018, d], [side * 0.009, 0.063, d], 0.005, 8)
    g.rail(red, 0, 0.054, d, 0.005, 0.016, 0.01, 0.002)
  }
}

function bipod(g, z, extended, legs = g) {
  g.rail(iron, 0, -0.038, z, 0.099, 0.037, 0.046, 0.009)
  g.rail(steel, 0, -0.018, z, 0.044, 0.036, 0.035, 0.005)
  collar(g, 0, z - 0.015, z + 0.015, 0.026, 0.014, steel, 14)
  for (const side of sides) {
    const end = [
      side * (extended ? 0.087 : 0.051),
      extended ? -0.213 : -0.066,
      z + (extended ? 0.054 : 0.213),
    ]
    const start = [side * 0.038, -0.044, z]
    const mid = start.map((x, i) => x * 0.38 + end[i] * 0.62)
    legs.tube(steel, start, end, 0.009, 10)
    legs.tube(black, start, mid, 0.014, 12)
    legs.rail(rubber, ...end, 0.038, 0.024, 0.039, 0.006)
    screw(g, side, -0.038, z, 0.052)
  }
}

export function fittings(g, slide, action, s, c, z, inspect, lid = g, belt = g, legs = g) {
  const f = s.family,
    v = s.variant
  if (f === 'support') {
    const d = -0.016,
      y = -0.114
    const scale = [1, 0.82, 1.16, 1, 0.92][s.feed]
    const feed = s.feed === 3 ? brass : s.feed === 4 ? 0x666046 : steel
    if (v === 1) {
      slide.tube(rubber, [0, y, d - 0.074], [0, y, d + 0.066], 0.102 * scale, 24)
      for (const side of sides) {
        slide.tube(feed, [0, y, d + side * 0.063], [0, y, d + side * 0.076], 0.095 * scale, 24)
        slide.tube(black, [0, y, d + side * 0.071], [0, y, d + side * 0.079], 0.032, 16)
      }
    } else {
      slide.rail(c, 0, y, d, 0.128, 0.156 * scale, 0.147, 0.009)
      for (const h of [-1, 1]) slide.rail(feed, 0, y + h * 0.069 * scale, d, 0.135, 0.017, 0.154, 0.006)
      for (const side of sides)
        for (let i = 0; i < 4; i++)
          slide.rail(rubber, side * 0.065, y, -0.066 + i * 0.031, 0.005, 0.112, 0.009, 0.001)
    }
    for (let i = 0; i < 8; i++) {
      const x = -0.048 - i * 0.011,
        y = 0.012 - i * i * 0.0017
      belt.tube(brass, [x, y, -0.054], [x, y, 0.028], 0.006, 9)
      belt.tube(0x8c512e, [x, y, -0.054], [x, y, -0.068], 0.005, 8, 0.001)
      belt.tube(black, [x, y, -0.007], [x, y, 0.009], 0.007, 8)
    }
    g.rail(iron, 0, 0.003, 0.064, 0.103, 0.079, 0.235, 0.011)
    lid.rail(c, 0, 0.027, 0.063, 0.109, 0.029, 0.213, 0.008)
    for (const side of sides) {
      lid.rail(iron, side * 0.048, 0.008, 0.102, 0.018, 0.021, 0.062, 0.004)
      lid.tube(black, [side * 0.044, 0.021, -0.039], [side * 0.062, 0.021, -0.039], 0.011, 12)
      for (let i = 0; i < 5; i++)
        lid.rail(steel, side * 0.043, 0.042, 0.062 + 0.018 * i, 0.017, 0.007, 0.008, 0.002)
    }
    if (s.grip !== 4) bipod(g, z + 0.158, false)
  }
  if (f === 'precision' || f === 'marksman') {
    const wood = v === 0
    if (wood || v === 2) {
      const shade = wood ? c : steel
      g.rail(shade, 0, -0.019, 0.31, 0.069, 0.081, 0.245, 0.023)
      g.rail(shade, 0, -0.054, 0.408, 0.069, 0.122, 0.125, 0.02)
      g.rail(tint(shade, 1.21), 0, 0.014, 0.348, 0.079, 0.045, 0.156, 0.014)
      if (!wood)
        for (let i = 0; i < 5; i++) g.rail(iron, 0, -0.028, 0.24 + i * 0.024, 0.074, 0.051, 0.011, 0.005)
    }
    if (f === 'precision') {
      action.tube(steel, [0.029, 0.013, 0.095], [0.093, -0.035, 0.119], 0.009, 10)
      action.oval(black, 0.093, -0.035, 0.119, 0.024, 0.027, 0.026, 10)
      if (s.grip !== 4) bipod(g, z + 0.297, false)
      if (v === 1) {
        g.rail(steel, 0, 0.017, 0.327, 0.072, 0.036, 0.159, 0.008)
        for (let i = 0; i < 7; i++) g.rail(black, 0, -0.038, 0.269 + i * 0.018, 0.068, 0.011, 0.01, 0.003)
        g.rail(rubber, 0, -0.071, 0.39, 0.031, 0.093, 0.027, 0.004)
      }
    }
  }
  if (f === 'burst' || (f === 'assault' && v === 1)) {
    for (const side of sides) {
      const x = 0.037 * side
      g.rail(c, x, -0.016, 0.118, 0.014, 0.082, 0.182, 0.008)
      for (let i = 0; i < 5; i++)
        g.rail(iron, x * 1.22, -0.011, 0.077 + i * 0.023, 0.005, 0.049, 0.013, 0.003)
      if (v === 0 || v === 1) {
        g.tube(steel, [x, 0.025, -0.143], [x, 0.055, -0.119], 0.009, 8)
        g.rail(c, x, 0.055, -0.057, 0.015, 0.017, 0.126, 0.005)
      }
    }
    if (v === 1) g.rail(c, 0, -0.086, 0.164, 0.049, 0.08, 0.067, 0.014)
  }
  if (f === 'pdw' && v === 1) {
    for (const side of sides) {
      g.tube(steel, [side * 0.03, -0.042, 0.189], [side * 0.041, -0.052, 0.404], 0.006, 8)
      g.rail(c, side * 0.04, -0.026, 0.064, 0.019, 0.04, 0.154, 0.009)
    }
  }
  if ((f === 'assault' && v === 2) || (f === 'pdw' && v === 2)) {
    for (const side of sides) {
      g.rail(c, side * 0.034, -0.014, 0.384, 0.016, 0.082, 0.146, 0.015)
      g.rail(tint(c, 0.61), side * 0.043, -0.021, 0.384, 0.003, 0.019, 0.101, 0.006)
    }
    slide.rail(c, 0, -0.135, -0.034, 0.045, 0.098, 0.077, 0.01)
    slide.rail(iron, 0, -0.178, -0.051, 0.046, 0.065, 0.077, 0.009)
    slide.rail(black, 0, -0.207, -0.051, 0.052, 0.014, 0.081, 0.004)
  }
  if (s.barrel) {
    const y = f === 'scatter' ? 0.01 : 0
    const tone = [steel, black, iron, wear, steel][s.barrel]
    for (let i = 0; i < 4; i++)
      collar(g, y, z + 0.023 + i * 0.009, z + 0.028 + i * 0.009, 0.024, 0.014, tone, 16)
    if (s.barrel === 3)
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          x = 0.019 * Math.cos(a),
          h = y + 0.019 * Math.sin(a)
        g.tube(steel, [x, h, z + 0.02], [x, h, z + 0.077], 0.0031, 6)
      }
  }
  if (s.grip === 4) bipod(g, z + 0.158, inspect, legs)
}

export const gripAnchor = (spec, z) => (isHandgun(spec) ? 0.104 : Math.max(-0.203, z + 0.142))
export function accessoryRails(g, s, z, moving = g) {
  let laserSocket
  const pistol = isHandgun(s)
  const grip = s.grip
  const fore = gripAnchor(s, z)
  if (grip && grip !== 4) {
    const g = moving
    const shift = grip === 2 ? 0.058 : grip === 3 ? 0.021 : 0
    const down = grip === 1 ? 0.146 : grip === 3 ? 0.084 : 0.107
    if (grip < 4) {
      g.rail(iron, 0, -0.045, fore, 0.047, 0.021, 0.081, 0.006)
      g.tube(black, [0, -0.042, fore], [0, -down, fore + shift], 0.026, 10, 0.021)
      g.rail(rubber, 0, -down, fore + shift, 0.053, 0.019, 0.058, 0.005)
      for (let i = 0; i < 5; i++) {
        const t = 0.28 + i * 0.135
        g.tube(
          steel,
          [0, -0.042 - (down - 0.042) * t, fore + shift * t],
          [0, -0.045 - (down - 0.042) * t, fore + shift * t],
          0.0255,
          10,
        )
      }
    } else {
      g.tile = nylon
      const color = grip === 5 ? 0x564835 : rubber
      if (pistol) {
        for (let i = 0; i < 4; i++) g.rail(color, 0, -0.086 - 0.014 * i, 0.103, 0.066, 0.013, 0.081, 0.005)
      } else {
        g.rail(color, 0, -0.009, fore, 0.086, 0.084, 0.098, 0.017)
        for (let i = 0; i < 8; i++)
          g.rail(tint(color, 1.31), 0, -0.01, fore - 0.043 + i * 0.012, 0.087, 0.085, 0.006, 0.02)
      }
      g.tile = metal
    }
  }
  if (s.device) {
    const side = s.device === 6 ? 1 : -1
    const x = pistol ? 0 : side * 0.061
    const y = pistol ? -0.058 : 0.002
    const anchor = pistol ? -0.035 : Math.max(z + 0.129, -0.205)
    if (s.laser) laserSocket = s.device === 5 ? [x, y - 0.021, anchor - 0.085] : [x, y, anchor - 0.081]
    const torch = [3, 4, 5].includes(s.device)
    const size = torch ? (s.device === 4 ? 0.025 : 0.02) : 0.013
    g.rail(iron, pistol ? 0 : x * 0.73, y + (pistol ? 0.014 : 0), anchor, 0.042, 0.033, 0.074, 0.005)
    g.tube(steel, [x, y, anchor + 0.053], [x, y, anchor - 0.064], size, 16)
    g.tube(rubber, [x, y, anchor + 0.063], [x, y, anchor + 0.046], size + 0.003, 12)
    g.tube(black, [x, y, anchor - 0.077], [x, y, anchor - 0.035], size + 0.005, 16)
    for (const d of [0.042, 0.051, 0.062, 0.07])
      g.tube(steel, [x, y, anchor - d], [x, y, anchor - d - 0.004], size + 0.006, 14)
    g.tube(
      s.laser ? Number('0x' + s.laser.slice(1)) : 0xc0d8dd,
      [x, y, anchor - 0.078],
      [x, y, anchor - 0.081],
      size - 0.004,
      14,
    )
    g.rail(s.laser ? 0x9e3734 : 0xce864c, x, y + size, anchor, 0.013, 0.007, 0.029, 0.002)
    if (s.device === 5) {
      g.tube(steel, [x, y - 0.021, anchor + 0.029], [x, y - 0.021, anchor - 0.083], 0.009, 12)
      g.tube(0xd44029, [x, y - 0.021, anchor - 0.083], [x, y - 0.021, anchor - 0.085], 0.005, 8)
    }
  }
  if (s.mount) {
    const span = [0, 0.124, 0.092, 0.146, 0.181][s.mount]
    const tone = s.mount === 4 ? 0x735f46 : s.mount === 1 ? steel : iron
    g.rail(tone, 0, 0.048, 0.036, 0.088, 0.017, span, 0.004)
    for (const side of sides) {
      for (const d of [-1, 1]) {
        const a = 0.036 + d * (span / 2 - 0.012)
        g.rail(black, side * 0.039, 0.043, a, 0.018, 0.031, 0.021, 0.004)
        screw(g, side, 0.045, a, 0.049)
      }
      if (s.mount === 3 || s.mount === 4) {
        g.rail(tone, side * 0.043, 0.061, 0.031, 0.009, 0.038, span - 0.018, 0.004)
        for (let i = 0; i < 5; i++)
          g.rail(black, side * 0.048, 0.062, -0.017 + i * 0.023, 0.003, 0.021, 0.015)
      }
    }
    if (s.mount === 2) g.tube(wear, [-0.043, 0.05, -0.005], [-0.064, 0.047, 0.046], 0.007, 8)
  }
  return laserSocket
}

// A long focus sleeve, open objective bell and etched elevation ladder.
// Sights never move the ballistic axis, including on narrow screens.
export function focusScope(g, gun, axis, s, m) {
  const level = s.optic === 6 ? 2 : s.optic === 5 || (s.family === 'precision' && s.optic === 0) ? 1 : 0
  const front = -[0.119, 0.174, 0.22][level],
    rear = [0.091, 0.111, 0.125][level]
  const outer = 0.037 + level * 0.002
  collar(g, axis, front + 0.039, rear - 0.025, outer, 0.031, iron, 32)
  collar(g, axis, front - 0.022, front + 0.044, outer + 0.009, 0.032, steel, 28)
  collar(g, axis, front - 0.031, front - 0.019, outer + 0.012, 0.033, black, 28)
  collar(g, axis, rear - 0.035, rear + 0.012, outer + 0.006, 0.032, rubber, 32)
  for (const a of [front + 0.048, -0.066, 0.042, rear + 0.006]) {
    collar(g, axis, a, a + 0.009, outer + 0.007, 0.033, steel, 24)
  }
  for (const a of [-0.076, 0.035]) {
    collar(g, axis, a, a + 0.018, outer + 0.005, outer - 0.002, 0x6a6557, 20)
    g.rail(iron, 0, 0.049, a + 0.009, 0.074, 0.024, 0.035, 0.005)
    for (const side of sides) screw(g, side, 0.054, a + 0.009, 0.041)
  }
  g.rail(black, 0, 0.048, 0.009, 0.057, 0.02, 0.174, 0.005)
  for (let i = 0; i < 28; i++) {
    const a = (2 * Math.PI * i) / 28,
      x = (outer + 0.006) * Math.cos(a),
      y = axis + (outer + 0.006) * Math.sin(a)
    g.tube(i % 7 === 0 ? 0x999384 : steel, [x, y, rear - 0.026], [x, y, rear + 0.002], 0.002, 6)
  }
  g.tube(steel, [0, 0.124, -0.01], [0, 0.168, -0.01], 0.021, 22)
  g.tube(black, [0, 0.146, -0.01], [0, 0.162, -0.01], 0.024, 22)
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9,
      x = 0.024 * Math.sin(a),
      z = -0.01 + 0.024 * Math.cos(a)
    g.tube(i === 0 ? red : steel, [x, 0.144, z], [x, 0.161, z], 0.002, 6)
  }
  g.tube(iron, [-0.031, axis, -0.011], [-0.066, axis, -0.011], 0.018, 16)
  g.tube(steel, [-0.053, axis, -0.011], [-0.066, axis, -0.011], 0.021, 16)
  const glass = new Mesh(new CircleGeometry(0.032, 32), m.glass)
  const dot = new Mesh(new CircleGeometry(0.0011, 16), m.indicator)
  glass.position.set(0, axis, rear - 0.005)
  dot.position.set(0, axis, rear - 0.002)
  gun.add(glass, dot)
  for (const side of sides) {
    g.box(black, side * 0.016, axis, rear - 0.004, 0.026, 0.0008, 0.0006)
    g.box(black, 0, axis + side * 0.016, rear - 0.004, 0.0008, 0.026, 0.0006)
    for (let i = 1; i <= 5; i++) {
      g.box(black, side * 0.004 * i, axis, rear - 0.003, 0.00062, i % 2 ? 0.003 : 0.005, 0.00055)
    }
  }
  for (let i = 1; i <= 4; i++)
    g.box(black, 0, axis - 0.005 * i, rear - 0.003, 0.016 - 0.002 * i, 0.00078, 0.0007)
  return dot
}

export function irons(g, gun, axis, s, m, z) {
  const front = Math.max(z + 0.055, -0.404)
  const back = isHandgun(s) ? 0.109 : 0.145
  g.rail(iron, 0, 0.052, back, 0.061, 0.018, 0.035, 0.005)
  for (const side of sides) {
    g.rail(black, side * 0.019, 0.071, back, 0.014, 0.046, 0.023, 0.005)
    g.rail(0xbdcfbd, side * 0.018, 0.087, back + 0.012, 0.006, 0.004, 0.002)
  }
  g.rail(steel, 0, 0.054, front, 0.021, 0.073, 0.018, 0.005)
  g.box(black, 0, 0.087, front, 0.005, 0.014, 0.009)
  const dot = new Mesh(new RingGeometry(0.0012, 0.0023, 16), m.indicator)
  dot.position.set(0, axis, front + 0.008)
  gun.add(dot)
  return dot
}
