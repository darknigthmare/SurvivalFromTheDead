import { riverRain } from './airlight.mjs'
import { precipitation } from './storm.mjs'
import * as T from 'three'
import { batch } from './world-batch.mjs'
import { planeTrees } from './paris-art.mjs'
import { localTextures, architecture } from './paris-facades.mjs'
import { daylight, lattice, river } from './paris-river.mjs'
import { roadblocks, sign } from './paris-street.mjs'
import { rescueBoat } from './rescue-boat.mjs'
import { paint, randomSource } from './world-art.mjs'
import { access, barriers, entries, relay, pier, gate } from './seine-layout.mjs'

const sides = [-1, 1]
const stone = 0xb7ac9a,
  ledge = 0xe9d9c2,
  steel = 0x273337,
  brass = 0xb78a41
const bronze = 0x456257,
  rust = 0x814736,
  ivory = 0xead8b2,
  red = 0xb63622
const deck = [-41, 47]
const span = 47

// A ten-metre repeat with two tracks of wheel wear and irregular patches.
// Different UVs for the river road, footways and the service deck.
function roadMap(random) {
  return paint(512, 512, (c, w) => {
    c.fillStyle = '#77736e'
    c.fillRect(0, 0, w, w)
    for (let j = 0; j < 80; ++j) {
      c.fillStyle = j % 3 ? '#2426240f' : '#c3b9ab10'
      c.beginPath()
      c.ellipse(random() * w, random() * w, 5 + random() * 43, 9 + random() * 28, random(), 0, Math.PI * 2)
      c.fill()
    }
    for (let i = 0; i < 10; ++i) {
      c.beginPath()
      let x = random() * w,
        y = random() * w
      c.moveTo(x, y)
      for (let j = 0; j < 21; ++j) c.lineTo((x += random() * 6 - 1.8), (y += random() * 8 - 3))
      c.strokeStyle = '#201d1a70'
      c.lineWidth = 0.4 + random()
      c.stroke()
    }
    for (const x of [70, 180, 328, 438]) {
      const t = c.createLinearGradient(x - 26, 0, x + 26, 0)
      t.addColorStop(0, '#23201c00')
      t.addColorStop(0.5, '#211e1a47')
      t.addColorStop(1, '#23201c00')
      c.fillStyle = t
      c.fillRect(x - 26, 0, 52, w)
    }
    const p = c.getImageData(0, 0, w, w)
    for (let j = 0; j < p.data.length; j += 4) {
      const noise = 52 * (random() - 0.5)
      for (let k = 0; k < 3; k++) p.data[j + k] += noise
    }
    c.putImageData(p, 0, 0)
  })
}

function roads(parent, b, random, economy) {
  const { box, pipe, quad } = b
  const slab = (x, z, w, d, tone, tex, u, v) => {
    const l = x - w / 2,
      r = l + w,
      n = z - d / 2,
      s = n + d
    quad(
      [
        [l, 0, s],
        [r, 0, s],
        [r, 0, n],
        [l, 0, n],
      ],
      tone,
      tex,
      u,
      v,
    )
    box(x, -0.44, z, w, 0.84, d, stone, 0, 0, 0, 'rough')
  }
  const blocks = []
  for (const side of sides) {
    // Bridge decks meet the banks at the exact collision boundary.
    slab(0, side * 57, 380, 20, 0xbcae9e, 'rough', 68, 4)
    slab(0, side * 75, 380, 16, 0xa2a19f, 'road', 24, 1)
    slab(0, side * 93, 380, 20, 0xc3b7a3, 'rough', 68, 4)
    box(0, -1.6, side * 48, 940, 2.45, 2, 0x827264, 0, 0, 0, 'rough')
    for (const z of [67, 83]) {
      box(0, 0.038, side * z, 329, 0.085, 0.32, ledge)
      box(0, 0.008, side * (z === 67 ? 67.7 : 82.3), 329, 0.011, 0.14, brass)
    }
    for (let i = -18; i <= 18; ++i) box(i * 6, 0.008, side * 75, 2.8, 0.011, 0.13, ivory)
    for (const x of deck) {
      for (let i = -4; i <= 4; ++i) box(x + i * 0.98, 0.014, side * 70, 0.54, 0.013, 3.48, 0xbab4a2)
    }
    for (const [a, end] of [
      [-144, -49],
      [-33, 42],
      [52, 144],
    ]) {
      const dock = side === -1 && a === 52
      for (const [l, r] of dock
        ? [
            [a, pier.x - 3.2],
            [pier.x + 3.2, end],
          ]
        : [[a, end]]) {
        const x = (l + r) / 2,
          z = side * 46.86
        box(x, 0.44, z, r - l, 0.91, 0.33, stone, 0, 0, 0, 'rough')
        box(x, 0.97, z, r - l, 0.17, 0.46, ledge)
        box(x, 0.12, z, r - l, 0.24, 0.54, 0x796c5c)
        for (let at = l + 2; at < r; at += 6) {
          box(at, 0.49, z, 0.45, 0.99, 0.42, 0xa29381)
          if (at < 99 && at > -99) pipe(at, 1.04, z, 0.17, 0.095, steel)
        }
      }
    }
    for (let i = -6; i <= 6; i++) {
      const h = 16 + Math.floor(random() * 4) * 3
      const x = i * 21
      blocks.push({ x, z: side * 108.1, w: 20.92, d: 16, h, faces: [side < 0 ? 0 : 2] })
      if (Math.abs(i) < 6) {
        const z = side * 82.32
        box(x + 4, 0.009, z, 0.74, 0.017, 0.46, steel)
        for (let j = 0; j < 7; ++j) box(x + 3.7 + 0.1 * j, 0.022, z, 0.05, 0.012, 0.43, 0x7d817d)
      }
    }
    // Corner blocks close the two east-west streets, never the river itself.
    for (const end of sides)
      for (const z of [61, 87]) {
        blocks.push({
          x: end * 111.3,
          z: side * z,
          w: 22,
          d: 25.9,
          h: z === 61 ? 13 : 19,
          faces: [end < 0 ? 1 : 3, side < 0 ? 0 : 2],
        })
      }
    for (let i = 0; i < (economy ? 152 : 323); i++) {
      const x = random() * 200 - 100,
        z = side * (47.4 + random() * 50)
      box(
        x,
        0.018,
        z,
        0.07 + random() * 0.14,
        0.017,
        0.16,
        i % 4 === 0 ? 0xb8aa91 : i % 2 ? 0x82572d : 0x605447,
        random() * Math.PI,
      )
    }
  }
  architecture(parent, b, random, economy, blocks)
  slab(-41, 0, 12, 94, 0xb7b6ac, 'road', 1, 7)
  for (const s of sides) {
    slab(-41 + 7 * s, 0, 2, 94, 0xc2b39f, 'rough', 1, 28)
    box(-41 + 6 * s, 0.07, 0, 0.21, 0.14, 94, stone)
    box(-41 + 5.57 * s, 0.012, 0, 0.105, 0.018, 94, ivory)
  }
  for (let i = -7; i <= 7; i++) box(-41, 0.007, i * 6, 0.126, 0.01, 2.8, ivory)
  slab(47, 0, 10, 94, 0x8c8172, 'deck', 5, 28)
  for (let z = -46; z < 47; z += 1.5) {
    box(47, 0.018, z, 9.94, 0.032, 0.041, 0x403f3c)
    for (const s of sides) box(47 + 4 * s, 0.023, z, 0.21, 0.03, 1.28, 0xc6a15b)
  }
}

// The Seine continues behind a pair of distant viaducts at the limits of
// the fog. Only the two crossings between the playable quays can be used.
function riverfront(parent, b, random, economy) {
  const { box, wall, pipe, beam } = b
  const trees = []
  for (const s of sides) {
    for (const bank of sides) {
      const z = bank * 67
      for (let i = 0; i < 13; i++) {
        const x = s * (134 + i * 22)
        const h = 12 + 3 * Math.floor(4 * random())
        box(x, h / 2 - 0.3, z, 22, h + 0.6, 18, stone)
        wall(x, h / 2, z - bank * 9.04, 22, h, bank < 0 ? 0 : Math.PI, 0xdbcdbb, 'facade', 1.75, h / 12)
        box(x, h + 1.34, z, 20.8, 2.71, 16, 0x44484a)
        box(x - 7, h + 2.44, z - bank * 4, 1.55, 3.17, 1.3, 0x806454)
      }
      box(s * 303, -0.5, z, 354, 1, 39.9, stone)
      for (let i = 0; i < (economy ? 8 : 13); i++) {
        const x = s * (130 + random() * 165),
          h = 24 + random() * 31
        box(x, h / 2, bank * (136 + i * 5), 17 + 14 * random(), h, 22, 0xe7d9c8, 0, 0, 0, 'skyline')
      }
    }
    const X = s * 218
    box(X, 3.04, 0, 8, 2.15, 96, 0xad9a85)
    box(X, 4.31, 0, 8.33, 0.71, 96, ledge)
    for (let i = -2; i < 3; ++i) {
      const z = i * 18.8
      box(X, 0.28, z - 9.4, 8.54, 4.95, 2.55, stone)
      for (let j = 0; j < 10; j++) {
        const pt = (t) => [X - s * 3.87, -0.13 + 2.19 * Math.sin((Math.PI * t) / 10), z - 9.4 + t * 1.88]
        beam(...pt(j), ...pt(j + 1), 0.69, stone, 0.72)
      }
      pipe(X, 5.94, z, 0.34, 3.36, steel)
    }
    // Trunks in the bank wall line keep the running lanes clear.
    for (const x of [-105, -86, -70, -57, -25, -11, 3, 14, 32, 63, 74, 96, 109]) {
      trees.push({ x, z: s * 46.41, scatterZ: s * 49.75 })
      for (const y of [0.09, 1.04]) box(x, y, s * 46.44, 1.1, 0.11, 0.93, ledge)
      box(x, 0.56, s * 46.44, 0.96, 0.94, 0.82, stone)
    }
    for (const x of [-92, -64, -16, 11, 38, 57, 90]) lantern(b, x, s * 46.58, false)
    // An apron of marked loading bays on the raised quayside.
    for (const x of [-95, -86, -77, -68, -59, -23, -14, -5, 4, 13, 22, 31, 63, 72, 81, 90, 99]) {
      box(x, 0.013, s * 64.19, 0.084, 0.016, 4.42, 0xbfb8a4)
      box(x - 0.42, 0.013, s * 61.98, 0.93, 0.016, 0.087, 0xbfb8a4)
    }
  }
  planeTrees(parent, b, random, trees)
}

function lantern(b, x, z, tall) {
  const { pipe, beam } = b
  const y = tall ? 4.7 : 3.47
  pipe(x, y / 2, z, 0.13, y, steel)
  for (const [Y, d, h, color] of [
    [0.42, 0.42, 0.84, steel],
    [0.92, 0.34, 0.22, bronze],
    [1.08, 0.27, 0.16, brass],
    [1.32, 0.23, 0.41, steel],
    [y - 0.48, 0.24, 0.13, brass],
    [y - 0.26, 0.32, 0.35, bronze],
  ])
    pipe(x, Y, z, d, h, color)
  for (const t of tall ? [-1, 0, 1] : [0]) {
    const h = y + (t ? 0 : 0.53)
    if (t) {
      beam(x, y - 0.91, z, x, h - 0.38, z + t * 0.61, 0.093, bronze)
      beam(x, h - 0.38, z + t * 0.61, x, h, z + t * 0.7, 0.072, steel)
    } else pipe(x, y + 0.17, z, 0.12, 0.73, steel)
    pipe(x, h, z + t * 0.7, 0.39, 0.12, brass)
    pipe(x, h + 0.34, z + t * 0.7, 0.317, 0.58, 0xffe6af, 'lit')
    pipe(x, h + 0.67, z + t * 0.7, 0.48, 0.13, steel)
    pipe(x, h + 0.81, z + t * 0.7, 0.22, 0.18, brass)
  }
}

// Ornate limestone approach with winged lamps. Bases sit just outside
// the navigable deck, along the same collision as the stone rail.
function victory(b, x, z) {
  const { box, pipe, beam } = b
  for (const [y, w, h, color] of [
    [0, 2.77, 3.8, stone],
    [2.12, 2.51, 0.47, ledge],
    [2.54, 2.24, 0.37, bronze],
    [5.06, 1.98, 4.76, stone],
    [7.54, 2.38, 0.32, ledge],
    [7.86, 2.6, 0.27, stone],
    [8.14, 2.22, 0.28, bronze],
    [8.46, 1.72, 0.34, brass],
  ])
    box(x, y, z, w, h, w, color, 0, 0, 0, color === stone ? 'rough' : '')
  for (const s of sides) {
    for (const t of sides) pipe(x + s * 0.8, 5.08, z + t * 0.8, 0.48, 4.91, ledge)
    box(x, 5.23, z + 1.01 * s, 0.95, 3.83, 0.075, bronze)
    for (const t of sides) beam(x, 5.92, z + 1.07 * s, x + t * 0.41, 5.17, z + 1.07 * s, 0.092, brass)
    for (let j = 0; j < 8; ++j) {
      const u = j / 7
      beam(
        x + s * 0.13,
        9.47 - u * 0.52,
        z,
        x + s * (1.84 - 0.87 * u),
        11.6 - 2.54 * u,
        z + 0.1 * s,
        0.19,
        brass,
        0.14,
      )
    }
  }
  pipe(x, 9.47, z, 0.46, 1.77, brass)
  pipe(x, 10.36, z, 0.81, 0.21, bronze)
  pipe(x, 10.96, z, 0.58, 0.96, 0xffde9d, 'lit')
  pipe(x, 11.51, z, 0.84, 0.2, brass)
  pipe(x, 11.79, z, 0.25, 0.38, brass)
}

function crossings(b, economy) {
  const { box, pipe, beam } = b
  for (const x of deck) {
    const ornate = x < 0
    const width = ornate ? 16 : 10
    for (const z of [-23.5, 0, 23.5]) {
      box(x, -1.7, z, width + 1.7, 2.4, 1.98, stone, 0, 0, 0, 'rough')
      for (const s of sides) pipe(x + s * (width / 2 + 0.9), -1.81, z, 1.96, 2.53, stone)
    }
    for (const s of sides) {
      const X = x + s * (width / 2 + 0.12)
      box(X, -0.51, 0, 0.426, 0.71, 94, ornate ? stone : steel)
      box(X, 0.1, 0, 0.37, 0.22, 94, ornate ? stone : rust)
      for (const y of [0.26, 0.91, 1.08]) box(X, y, 0, 0.093, 0.072, 94, y > 1 && ornate ? brass : steel)
      const n = economy ? 70 : 124
      for (let j = 0; j < n; ++j) {
        const z = -span + (94 * (j + 0.5)) / n
        box(X, 0.527, z, 0.081, 1.066, 0.071, steel)
        if (ornate && !economy) {
          for (const t of sides) {
            beam(X, 0.29, z, X, 0.584, z + t * 0.319, 0.04, bronze)
            beam(X, 0.584, z + t * 0.319, X, 0.89, z, 0.04, bronze)
          }
          box(X, 0.59, z, 0.11, 0.13, 0.093, brass)
        }
      }
      if (ornate) {
        for (const t of sides) victory(b, X + s * 1.31, t * 44.65)
        for (let k = -3; k <= 3; k++) lantern(b, X, k * 11.75, true)
        for (let i = 0; i < 4; i++) {
          const arch = (j) => [
            X + 0.22 * s,
            -1.96 + 1.47 * Math.sin((Math.PI * j) / 14),
            -span + (i + j / 14) * 23.5,
          ]
          for (let j = 0; j < 14; j++) {
            const [a, y, d] = arch(j)
            beam(a, y, d, ...arch(j + 1), 0.31, bronze)
            beam(a, y, d, a, -0.32, d, 0.095, brass)
          }
        }
      } else {
        // Deep steel through-truss. All braces are outside the 10 m passage.
        for (let i = 0; i <= 16; ++i) {
          const z = -span + i * 5.875
          const h = 5.5 + 2.61 * Math.sin((Math.PI * i) / 16)
          box(X, h / 2, z, 0.28, h, 0.38, bronze)
          box(X, 0.83, z, 0.43, 1.66, 0.64, steel)
          box(X, h, z, 0.49, 0.64, 0.66, rust)
          if (i % 2 === 0) box(X - s * 0.216, 3.17, z, 0.115, 0.17, 0.76, 0xb9fbff, 0, 0, 0, 'lit')
          if (s === 1) {
            box(x, h, z, 10.37, 0.37, 0.42, bronze)
            for (const t of sides) beam(x + 5.12 * t, h - 1.61, z, x + 3.5 * t, h, z, 0.197, steel)
          }
          if (i < 16) {
            const H = 5.5 + 2.61 * Math.sin((Math.PI * (i + 1)) / 16)
            beam(X, h, z, X, H, z + 5.875, 0.42, bronze)
            beam(X, 0.56, z, X, H, z + 5.875, 0.17, steel)
            beam(X, h, z, X, 0.56, z + 5.875, 0.17, steel)
            beam(X, h, z, x - 5.12 * s, H, z + 5.875, 0.109, rust)
          }
        }
      }
    }
  }
}

function freight(b) {
  const { box, wall } = b
  roadblocks(
    b,
    barriers.filter((obj) => obj.kind === 'wall'),
    barriers.filter((obj) => obj.kind === 'car' || obj.kind === 'bus'),
  )
  for (const { x, z, w, d, h, kind } of barriers) {
    if (kind !== 'box') continue
    box(x, h / 2, z, w, h, d, 0x807766, 0, 0, 0, 'rough')
    for (const side of sides) {
      for (const level of [0.11, h - 0.11]) box(x, level, z, w + 0.017, 0.08, d + 0.068, steel)
      box(x + side * w * 0.38, h / 2, z, 0.12, h + 0.038, d + 0.08, bronze)
      box(x, h / 2, z + side * d * 0.36, w + 0.061, h + 0.065, 0.065, brass)
      wall(
        x,
        h * 0.56,
        z + side * (0.008 + d / 2),
        1.24,
        0.19,
        side > 0 ? 0 : Math.PI,
        0xffffff,
        'caution',
        3,
      )
    }
  }
}

function blockade(parent, maps) {
  const group = new T.Group()
  group.name = 'seine-gate'
  const b = batch(group, maps)
  const { box, pipe, beam } = b
  const { x, z, w, d, h } = gate
  for (let i = 0; i < 4; i++) {
    const X = x + w * ((i + 0.5) / 4 - 0.5)
    box(X, 0.37, z, w / 4 - 0.02, 0.74, d, 0x807474, 0, 0, 0, 'rough')
    box(X, 1.4, z, w / 4 - 0.03, h - 0.8, d - 0.17, red)
    for (const s of sides) {
      box(X + s * 1.89, 1.31, z, 0.11, 1.74, d, steel)
      box(X, s < 0 ? 0.82 : h - 0.19, z, w / 4, 0.08, d - 0.12, ivory)
      pipe(X + s * 1.54, h - 0.09, z, 0.32, 0.17, steel)
      pipe(X + s * 1.54, h + 0.071, z, 0.235, 0.197, 0xff4a17, 'lit')
      for (let k = -2; k <= 2; k++) {
        const a = X + k * 0.67
        beam(a - 0.2, 0.91, z + s * 0.737, a + 0.2, 1.88, z + s * 0.737, 0.28, 0xf3dbbc, 0.052)
      }
    }
  }
  for (const side of sides)
    sign(
      group,
      x,
      1.43,
      z + side * 0.82,
      side < 0 ? Math.PI : 0,
      5.37,
      'PONT FERMÉ',
      '!',
      '#8c201e',
      'PASSERELLE EST · S',
    )
  b.flush()
  parent.add(group)
  return group
}

function notices(parent, b) {
  const { box, beam } = b
  for (const { x, name, code } of access) {
    const service = code === 'S'
    const z = service ? 47 : 44.65,
      y = service ? 4.93 : 5.25
    const width = service ? 5.46 : 6.32
    if (!service) {
      for (const s of sides) {
        beam(x + s * 8.44, 5.12, z, x + s * 2.44, 6.18, z, 0.091, steel)
        beam(x + s * 8.44, 4.83, z, x + s * 5.67, 5.63, z, 0.127, bronze)
      }
      box(x, 6.18, z, 4.88, 0.1, 0.1, steel)
    }
    for (const s of sides) {
      box(x + s * 2.41, y + 0.57, z, 0.063, service ? 0.59 : 0.77, 0.067, steel)
      box(x + s * 2.41, y + 0.78, z + 0.15, 0.39, 0.069, 0.13, ivory, 0, 0, 0, 'lit')
    }
    box(x, y, z, width + 0.094, width * 0.242 + 0.09, 0.17, steel)
    sign(
      parent,
      x,
      y,
      z + 0.09,
      0,
      width,
      name.toUpperCase(),
      code,
      service ? '#724023' : '#1f4643',
      service ? 'EST  /  SERVICE' : 'OUEST  /  RIVE DROITE',
    )
    sign(parent, x, y, z - 0.09, Math.PI, width, 'RIVE GAUCHE', code, '#18403b', 'RETOUR AU SECTEUR SUD')
  }
}

// The four codes are the same as the map and HUD. The ring marks the
// interaction centre. The frame is inset from it to leave the player room.
function waypoints(parent, b, maps) {
  const { pipe, box, beam } = b
  const lights = []
  for (const goal of [...entries, relay, pier]) {
    const { x, z, code } = goal
    const dir = goal === relay ? -1 : 1
    const Z = z + dir * 2.49
    const color = goal === pier ? 0x68ffcf : goal === relay ? 0xffad48 : 0x9fdcff
    const tint = goal === pier ? '#103d3b' : goal === relay ? '#64351e' : '#214059'
    const title = goal === pier ? 'VEDETTE' : goal === relay ? 'COORDINATION' : 'RIVE GAUCHE'
    const sub =
      goal === pier ? 'EMBARQUEMENT NORD' : goal === relay ? 'RADIO  /  SECTEUR 03' : 'RETOUR AU SUD'
    for (const s of sides) {
      pipe(x + s * 2.16, 1.74, Z, 0.126, 3.48, steel)
      pipe(x + s * 2.16, 0.27, Z, 0.31, 0.54, bronze)
      box(x + s * 2.16, 0.63, Z, 0.175, 0.14, 0.175, color, 0, 0, 0, 'lit')
      beam(x + s * 2.16, 2.43, Z, x + s * 1.44, 3.28, Z, 0.12, steel)
      sign(parent, x, 3.21, Z + 0.13 * s, s > 0 ? 0 : Math.PI, 4.67, title, code, tint, sub)
    }
    box(x, 3.21, Z, 4.78, 1.2, 0.246, steel)
    box(x, 2.61, Z, 3.95, 0.07, 0.264, color, 0, 0, 0, 'lit')
    pipe(x, 3.92, Z, 0.44, 0.25, steel)
    pipe(x, 4.21, Z, 0.29, 0.38, color, 'lit')
    const glow = new T.Sprite(
      new T.SpriteMaterial({
        map: maps.flare,
        color,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    glow.position.set(x, 4.26, Z)
    glow.scale.setScalar(5.2)
    glow.name = 'seine-' + code
    parent.add(glow)
    lights.push(glow)
    for (let j = 0; j < 32; ++j) {
      const t = (Math.PI * j) / 16
      const X = x + 1.86 * Math.cos(t),
        near = z - 1.86 * Math.sin(t)
      const height = Math.abs(near - 83) < 0.28 ? 0.089 : 0.013
      box(X, height, near, 0.238, 0.011, 0.31, steel, t)
      box(X, height + 0.01, near, 0.098, 0.013, 0.25, color, t, 0, 0, 'lit')
    }
  }
  const { x, z } = relay
  box(x + 2.15, 0.69, z - 2.49, 1.18, 1.38, 0.91, steel, 0, 0, 0, 'steel')
  box(x + 2.15, 1.11, z - 2, 0.91, 0.31, 0.076, 0x91cfbd, 0, 0, 0, 'lit')
  for (let k = 0; k < 6; k++) box(x + 2.15, 0.44 + 0.06 * k, z - 2, 0.85, 0.03, 0.06, bronze)
  pipe(x + 2.16, 4.78, z - 2.49, 0.079, 5.9, steel)
  for (let k = 0; k < 4; ++k) box(x + 2.16, 6.27 + 0.42 * k, z - 2.49, 1.84 - 0.32 * k, 0.062, 0.062, steel)
  return (time, relayed) => {
    for (const light of lights) {
      const active = light.name === (relayed ? 'seine-N' : 'seine-R')
      light.material.opacity = active ? 0.64 + 0.33 * Math.cos(4.4 * time) : 0.31
      light.scale.setScalar(active ? 7.12 : 3.83)
    }
  }
}

export function createSeine(parent, textures, economy) {
  const random = randomSource(2114)
  const maps = { ...localTextures(textures, random), road: roadMap(random) }
  const b = batch(parent, maps)
  daylight(parent)
  lattice(b)
  const water = river(parent, 0)
  const shower=precipitation(parent,economy,[{x:0,z:0,w:0,d:0}])
  roads(parent, b, random, economy)
  riverfront(parent, b, random, economy)
  crossings(b, economy)
  freight(b)
  notices(parent, b)
  const guide = waypoints(parent, b, maps)
  b.flush()
  const gateGroup = blockade(parent, maps)
  const boat = rescueBoat(parent, textures, pier, -1)

  const fill = new T.HemisphereLight(0xdbecff, 0xd3b9a2, 1.67)
  const sun = new T.DirectionalLight(0xffdbac, 3.8)
  sun.position.set(-96, 85, 79)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -144, right: 144, top: 144, bottom: -144, near: 1, far: 332 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.setScalar(economy ? 1024 : 2048)
  sun.shadow.autoUpdate = !economy
  sun.shadow.needsUpdate = true
  sun.shadow.bias = -0.00015
  sun.shadow.normalBias = 0.063
  parent.add(sun, fill)
  function update(g,settings) {
    const closed = !!g.paris?.closed
    if (gateGroup.visible !== closed) sun.shadow.needsUpdate = true
    gateGroup.visible = closed
    const time=settings?.motion===false?0:g.time
    water(time)
    shower(time,g.phase==='paris'?riverRain(g.time):0,false,0)
    guide(g.time, g.paris?.relayed)
    boat(g.time, g.extraction)
  }
  update.dispose = () => sun.shadow.dispose()
  return update
}
