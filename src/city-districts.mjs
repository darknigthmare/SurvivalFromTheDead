import * as T from 'three'
import { batch } from './world-batch.mjs'
import { districts } from './world-layout.mjs'
import { decal, face } from './city-detail.mjs'
import { districtTextures, print, wardFloor } from './city-district-art.mjs'
import { furnish } from './city-furniture.mjs'
import { paint, randomSource } from './world-art.mjs'

const ink = 0x20262d,
  trim = 0x687476,
  stone = 0xbcb8ad,
  chalk = 0xe7e2cc,
  half = Math.PI / 2
const palette = [0x287979, 0x345577, 0xc79942, 0x904933]

// Each face has the same local datum: u across the doorway, n outward.
function exterior(b, site, index, accent) {
  const { width: w, depth: d } = site
  const { box, beam, pipe } = b
  const rise = [7.2, 4.1, 0, 0][index]
  const wallColor = [0xccd0c5, 0xbfb5a4, 0xb9a893, 0xc2a16f][index]
  for (const { type, u, v, a, b: depth, h } of site.parts) {
    if (type === 'wall') box(u, h * 0.5, v, a, h, depth, wallColor, 0, 0, 0, 'rough')
  }
  box(0, 4.24, 0, w + 0.46, 0.41, d + 0.46, stone, 0, 0, 0, 'rough')
  box(0, 4.47, 0, w + 0.66, 0.13, d + 0.66, accent)
  if (rise) {
    box(0, 4.5 + rise / 2, 0, w - 0.2, rise, d - 0.16, stone)
    box(0, 4.55 + rise, 0, w + 0.36, 0.26, d + 0.33, chalk, 0, 0, 0, 'rough')
  }
  for (let i = 0; i < 4; i++) {
    const angle = i * half,
      sin = Math.sin(angle),
      cos = Math.cos(angle)
    const length = i % 2 ? d : w,
      width = i % 2 ? w : d
    const p = (u, y, n) => [cos * u + sin * (width / 2 + n), y, cos * (width / 2 + n) - sin * u]
    const panel = (u, y, n, a, h, t, c, key = '') => box(...p(u, y, n), a, h, t, c, angle, 0, 0, key)
    const gap = i === 2 ? 5 : 3.6
    // Structural jambs, transom and the recessed interior wall finish.
    panel(0, 3.54, -0.17, gap, 1.14, 0.36, wallColor, 'rough')
    panel(0, 2.95, -0.14, gap + 0.22, 0.15, 0.57, ink)
    panel(0, 3.41, -0.38, gap - 0.16, 0.89, 0.06, accent)
    print(b, i % 2 ? 12 : 13, ...p(0, 3.38, -0.424), 2.71, 0.66, angle + Math.PI)
    for (const s of [-1, 1]) {
      const center = (s * (length + gap)) / 4,
        wide = (length - gap) * 0.5
      panel(s * (gap / 2 + 0.033), 1.51, -0.14, 0.21, 3.02, 0.58, accent)
      panel(s * (gap / 2 + 0.033), 0.37, -0.14, 0.24, 0.71, 0.61, trim)
      panel(center, 0.37, 0.025, wide, 0.74, 0.071, trim, 'rough')
      panel(center, 3.66, 0.08, wide, 0.29, 0.19, accent)
      panel(s * (length / 2 - 0.17), 2.07, 0.04, 0.47, 4.14, 0.17, stone, 'rough')
      b.wall(
        ...p(center, 1.92, -0.369),
        wide - 0.06,
        3.83,
        angle + Math.PI,
        index === 3 ? 0xbaafa1 : 0xd9e1d7,
        'tile',
        wide / 3.3,
        1.6,
      )
      panel(center, 0.17, -0.41, wide, 0.25, 0.11, ink)
      panel(center, 1.09, -0.41, wide, 0.125, 0.11, accent)
      panel(center, 2.91, -0.39, wide, 0.092, 0.057, accent)
      const num = Math.max(2, Math.floor(wide / 2.5))
      for (let j = 0; j < num; j++) {
        const mid = center + (j - (num - 1) * 0.5) * 2.32
        if (index === 3) {
          panel(mid, 1.95, 0.072, 2.13, 2.6, 0.083, ink)
          decal(b, 'shutter', ...p(mid, 1.93, 0.131), 2.06, 2.56, angle, 0xbdab93)
        } else {
          panel(mid, 2.12, 0.06, 1.98, 1.78, 0.114, ink)
          decal(b, 'window', ...p(mid, 2.11, 0.124), 1.83, 1.6, angle, 0xabc0ba)
          panel(mid, 1.2, 0.111, 2.08, 0.099, 0.255, stone)
          panel(mid, 2.15, 0.152, 0.073, 1.71, 0.065, trim)
          panel(mid, 2.61, 0.156, 1.99, 0.073, 0.065, trim)
          if (index === 1)
            for (let j = -4; j <= 4; j++) panel(mid + j * 0.208, 2.13, 0.205, 0.03, 1.68, 0.04, ink)
        }
      }
      if (i === 2) {
        decal(b, 'poster', ...p(center, 1.94, 0.253), 0.72, 1, angle)
        decal(b, 'spray', ...p(center - 1, 0.61, 0.09), 2.7, 0.67, angle)
      }
      if (i % 2 === 1) {
        decal(b, 'iron', ...p(center, 0.93, 0.137), 2.13, 1.56, angle)
        decal(b, 'ivy', ...p(center + 1.69, 3.61, 0.18), 1.33, 2.18, angle)
      }
      for (let k = 0; k < 4; k++)
        decal(
          b,
          'weeds',
          ...p(center + Math.cos(k * 11) * wide * 0.37, 0.16, 0.29),
          0.72,
          0.46,
          angle + k * 0.35,
        )
    }
    // Ground floor only at the station and market; upper wards at the hospital.
    if (rise) {
      b.wall(
        ...p(0, 4.5 + rise / 2, -0.067),
        length - 0.1,
        rise,
        angle,
        wallColor,
        'facade',
        Math.floor(length / 6),
        rise > 5 ? 1 : 0.5,
      )
      const cols = Math.floor(length / 6) * 2
      for (let j = 0; j < cols; j++) {
        const u = ((j + 0.5) * length) / cols - length / 2
        for (let l = 0; l < (rise > 5 ? 2 : 1); l++) {
          const base = 4.5 + l * 3.6
          panel(u, base + 3.46, -0.05, length / cols, 0.13, 0.23, stone)
          panel(u, base + 0.61, 0.023, 1.91, 0.083, 0.32, wallColor)
          panel(u - 1.42, base + 1.84, 0.041, 0.093, 3.67, 0.147, trim)
        }
      }
    }
    if (i === 2) {
      // Suspended front canopy with weathered tie rods, no artificial blockers.
      panel(0, 3.63, 1.39, 9.52, 0.224, 3.28, index === 3 ? accent : trim)
      panel(0, 3.79, 1.45, 9.61, 0.127, 3.36, stone, 'rough')
      panel(0, 3.93, 3.01, 8.52, 1.33, 0.23, ink)
      print(b, index, ...p(0, 3.93, 3.142), 8.35, 1.17, angle)
      for (const s of [-1, 1]) {
        beam(...p(s * 4.29, 3.8, 2.95), ...p(s * 4.29, 4.58, 0.08), 0.068, trim)
        panel(s * 2.85, 3.49, 1.78, 1.46, 0.043, 0.19, 0xe3e9cd, 'lit')
      }
      if (index === 3)
        for (let j = 0; j < 15; j++) {
          const u = (j - 7) * 0.61
          panel(u, 3.33, 3.03, 0.61, 0.381, 0.078, j % 2 ? 0xb94a32 : chalk)
        }
      if (index === 0) {
        panel(0, 8.17, 0.102, 5.7, 7.26, 0.37, accent)
        panel(0, 8.23, 0.33, 0.92, 3.81, 0.18, 0xedf5e1, 'lit')
        panel(0, 8.23, 0.33, 3.81, 0.92, 0.17, 0xedf5e1, 'lit')
      }
      if (index === 2) {
        panel(0, 5.77, 0.1, 2.66, 2.71, 0.32, 0x153646)
        for (const s of [-1, 1]) {
          panel(s * 0.82, 5.78, 0.34, 0.28, 1.77, 0.15, 0xe8a947, 'lit')
          beam(...p(s * 0.82, 6.65, 0.34), ...p(0, 5.46, 0.34), 0.27, 0xe8a947, 0.14, 'lit')
        }
        // Ribbed metal vault over the ticket hall.
        for (let j = 0; j < 16; j++) {
          const arc = (t, n) =>
            p(Math.cos((t * Math.PI) / 16) * 11, 4.39 + Math.sin((t * Math.PI) / 16) * 2.31, n)
          b.quad([arc(j, 0), arc(j + 1, 0), arc(j + 1, -d), arc(j, -d)], 0x667f7e, 'steel', 0.6, 4)
          for (const n of [0, -d * 0.5, -d]) beam(...arc(j, n), ...arc(j + 1, n), 0.174, ink)
          for (const n of [0, -d])
            b.quad(
              [
                arc(j, n),
                arc(j + 1, n),
                p(Math.cos(((j + 1) * Math.PI) / 16) * 11, 4.29, n),
                p(Math.cos((j * Math.PI) / 16) * 11, 4.29, n),
              ],
              0x46676b,
              'rough',
            )
        }
      }
    } else {
      panel(0, 3.47, 0.05, 3.63, 0.93, 0.13, ink)
      print(b, index, ...p(0, 3.46, 0.129), 3.49, 0.79, angle)
      panel(0, 3.05, 0.34, 4.41, 0.138, 1.17, accent)
    }
  }
  if (index !== 2) {
    for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * 4.3,
        y = 4.63 + rise
      box(u, y + 0.54, 3.3, 2.49, 1.27, 1.93, 0x88877b, 0, 0, 0, 'steel')
      box(u, y + 1.19, 3.3, 2.54, 0.092, 2.01, stone)
      pipe(u, y + 1.27, 3.3, 1.41, 0.15, ink)
      decal(b, 'grille', u, y + 0.57, 2.32, 2.14, 0.95, Math.PI)
    }
  }
}

function fixture(b, index, accent, site, r) {
  const { box, beam, pipe } = b
  const w = site.width,
    d = site.depth
  const tone = index === 3 ? 0xffbe7e : 0xd9faea
  // Exposed service ceiling, light trays and fire pipes.
  for (let i = -5; i <= 5; i++) box(i * 2.35, 3.98, 0, 0.137, 0.172, d - 0.5, trim)
  for (const z of [-5, 0, 5]) {
    box(0, 3.86, z, w - 0.55, 0.194, 0.22, ink)
    beam(-w * 0.5 + 0.35, 3.78, z + 0.35, w * 0.5 - 0.35, 3.78, z + 0.35, 0.087, 0x8c4129, 0.087, '', true)
    for (const x of [-8, 0, 8]) {
      box(x, 3.63, z, 2.52, 0.164, 0.51, trim)
      for (const s of [-1, 1]) {
        pipe(x + s * 0.88, 3.79, z, 0.035, 0.21, trim)
        box(x, 3.54, z + s * 0.13, 2.38, 0.053, 0.094, x === -8 && z === -5 ? 0x344344 : tone, 0, 0, 0, 'lit')
      }
    }
  }
  for (const s of [-1, 1]) {
    const x = s * 1.72
    box(x, 2.73, -1.34, 3.24, 0.76, 0.14, ink)
    print(b, 4 + index * 2 + (s > 0 ? 0 : 1), x, 2.73, -1.42, 3.13, 0.69, Math.PI)
    print(b, s < 0 ? 13 : 12, x, 2.73, -1.26, 3.13, 0.69, 0)
    for (const t of [-1, 1]) pipe(x + t * 1.32, 3.55, -1.34, 0.039, 0.92, trim)
    // Sign boards on the far wall and duplicate emergency lamps by the exits.
    const z = d / 2 - 0.49
    if (index === 2) {
      box(s * 7, 1.55, z, 6.17, 3.04, 0.084, ink)
      decal(b, 'shutter', s * 7, 1.56, z - 0.056, 5.83, 2.84, Math.PI)
      if (s < 0) print(b, 15, s * 7, 2.41, z - 0.081, 3.71, 0.69, Math.PI)
      b.wall(s * 7, 1.2, z - 0.095, 5.97, 0.28, Math.PI, 0xb99465, 'caution', 12)
    } else {
      box(s * 7, 1.91, z, 2.51, 1.53, 0.1, ink)
      print(b, [18, 17, 16, 19][index], s * 7, 1.91, z - 0.057, 2.38, 1.4, Math.PI)
    }
    pipe(s * 2.32, 2.05, z, 0.19, 0.53, 0x9f291e)
    pipe(s * 2.32, 2.26, z, 0.18, 0.19, 0xff653e, 'lit')
    for (let i = 0; i < 5; i++) {
      const n = -d / 2 + 1.5 + i * 1.22
      if (i === 2) continue
      decal(b, i % 2 ? 'poster' : 'danger', s * (w * 0.5 - 0.379), 1.81, n, 0.73, 0.92, -s * half)
    }
  }
  if (site.id === 'metro') {
    for (let z = -7.8; z < 9; z += 3.8) {
      for (const s of [-1, 1]) {
        beam(13.45 * s, 2.15, z, 11.44 * s, 3.55, z, 0.19, ink)
        beam(11.44 * s, 3.55, z, 5.68 * s, 3.84, z, 0.19, trim)
        beam(5.68 * s, 3.84, z, 0, 3.91, z, 0.19, ink)
        box(s * 11.52, 3.74, z, 0.09, 0.5, 0.21, trim)
      }
    }
    for (let i = 0; i < 7; i++) {
      const u = -10.21 + i * 1.29
      pipe(u, 3.78, -2.62, 0.054, 0.36, ink)
    }
    box(-6.43, 3.24, -2.62, 8.35, 0.76, 0.14, ink)
    print(b, 15, -6.43, 3.26, -2.704, 4.9, 0.61, Math.PI)
  }
  if (site.id === 'hospital') {
    // Oxygen / vacuum outlets and ceiling-mounted privacy screens at beds.
    for (const x of [5.4, 9.4]) {
      box(x, 1.44, 9.52, 2.71, 0.255, 0.166, trim)
      for (let i = 0; i < 6; i++)
        box(x - 1 + i * 0.36, 1.45, 9.41, 0.138, 0.119, 0.091, i % 2 ? chalk : accent)
      box(x, 2.66, 9.43, 2.32, 0.081, 0.29, 0xffedb6, 0, 0, 0, 'lit')
      for (let j = 0; j < 9; j++) {
        const u = x - 0.93 + j * 0.228
        box(u, 0.071, 7.88, 0.18, 0.06, 0.17, 0x535550)
      }
    }
    for (let j = 0; j < 7; j++) {
      const x = -13.45 + j * 0.037
      const z = 5.56 + j * 0.19
      box(x, 1.62, z, 0.19, 2.7, 0.26, j % 2 ? 0x667f7c : 0x859d94, 0.43)
      pipe(x, 3.27, z, 0.019, 0.69, trim)
    }
    beam(-13.49, 3.6, 5.28, -13.21, 3.6, 6.96, 0.059, trim)
    for (const x of [-10.05, -9.6, -9.15]) {
      beam(x, 2.04, 9.44, x, 0.075, 9.44, 0.05, accent)
      beam(x, 0.075, 9.44, -8.6, 0.065, 6.71, 0.036, ink)
    }
    box(-9.57, 2.07, 9.41, 1.75, 0.65, 0.24, trim)
    decal(b, 'danger', -9.57, 2.05, 9.275, 0.45, 0.45, Math.PI)
  }
  // Papers and drag marks make the crossed paths legible in a dark room.
  for (let i = 0; i < 61; i++) {
    const x = (r() - 0.5) * (w - 1.6),
      z = (r() - 0.5) * (d - 1.8)
    const angle = r() * 6.28,
      a = Math.cos(angle),
      b0 = Math.sin(angle)
    const point = (u, v) => [x + u * a + v * b0, 0.039 + r() * 0.012, z + v * a - u * b0]
    const size = 0.07 + r() * 0.131
    face(b, [point(-size, size), point(size, size), point(size, -size), point(-size, -size)], 'paper')
  }
}

// Translucent dust shafts through sun-facing doors. Height falls along the
// direction of the port sun. Side doors never light the opposite solid wall.
function shafts(group, site, texture, night) {
  if (night) return
  const width = site.turn ? 3.11 : 4.22
  const depth = site.d / 2
  const beam = new T.BufferGeometry()
  const corners = [
    -width / 2,
    2.86,
    -depth + 0.1,
    width / 2,
    2.86,
    -depth + 0.1,
    width / 2 + 1.55,
    0.062,
    -depth + 8.8,
    -width / 2 + 1.55,
    0.062,
    -depth + 8.8,
  ]
  beam.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
  beam.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2))
  beam.setIndex([0, 1, 2, 0, 2, 3])
  const plume = new T.Mesh(
    beam,
    new T.MeshBasicMaterial({
      map: texture,
      color: 0xffd69a,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      opacity: 0.115,
    }),
  )
  plume.position.set(site.x, 0, site.z)
  group.add(plume)
  return plume
}

export function buildDistricts(city, textures, night, economy) {
  const maps = { ...textures, ...districtTextures() }
  const r = randomSource(2117)
  const dust =
    night || economy
      ? null
      : paint(128, 128, (c) => {
          for (let i = 0; i < 128; i++) {
            const p = Math.sin((Math.PI * i) / 128)
            const grad = c.createLinearGradient(0, 0, 0, 128)
            grad.addColorStop(0, 'rgba(255,255,255,' + p * (0.55 + r() * 0.45) + ')')
            grad.addColorStop(1, '#ffffff00')
            c.fillStyle = grad
            c.fillRect(i, 0, 1, 128)
          }
        })
  const hubs = districts.map((site, index) => {
    const { x, z, turn } = site
    const group = new T.Group()
    group.name = site.name
    group.position.set(x, 0, z)
    group.rotation.y = turn * half
    city.add(group)
    const b = batch(group, maps)
    const accent = palette[index]
    exterior(b, site, index, accent)
    wardFloor(group, site, maps.tile, accent, night)
    b.flush()
    const detail = new T.Group()
    group.add(detail)
    const props = batch(detail, maps)
    furnish(props, detail, site, accent, r)
    fixture(props, index, accent, site, r)
    props.flush()
    group.traverse((mesh) => {
      if (mesh.material?.map === maps.cutouts) {
        mesh.material.alphaTest = 0.34
        mesh.material.side = T.DoubleSide
      }
    })
    return { site, detail, plume: dust ? shafts(city, site, dust, night) : null }
  })
  // Only the two fixtures closest to the occupied room need local lights.
  const key = new T.PointLight(0xdbfffd, 0, 8.5, 2)
  const rim = new T.PointLight(0xff723e, 0, 6.8, 2)
  if (!economy) city.add(key, rim)
  return (time, rain, player) => {
    let lit = false
    for (const { site, detail, plume } of hubs) {
      if (plume) plume.material.opacity = 0.115 * (1 - rain)
      const distance = player ? Math.hypot(player.x - site.x, player.z - site.z) : Infinity
      detail.visible = distance < 57
      if (distance >= 22 || economy) continue
      lit = true
      const power = T.MathUtils.clamp((22 - distance) / 6, 0, 1)
      key.position.set(site.x, 3.35, site.z)
      key.intensity = power * (night ? 27 : 18)
      const u = site.id === 'market' ? 8 : -8
      const v = 5
      rim.position.set(
        site.x + (site.turn ? v * site.turn : u),
        3.29,
        site.z + (site.turn ? -u * site.turn : v),
      )
      rim.intensity = power * (night ? 15 : 10)
      rim.color.setHex(site.id === 'metro' ? 0x71d2e8 : 0xff7846)
    }
    if (!lit) key.intensity = rim.intensity = 0
  }
}
