import { ventilation } from './flight-vent-art.mjs'
import { cabinBags } from './cabin-baggage.mjs'
import { doorTravel, releaseArm, releaseAngle } from './air-contact.mjs'
import { clinicArt } from './flight-aid-art.mjs'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { batch } from './world-batch.mjs'
import { rows, seatX, stations } from './flight-layout.mjs'
import { signage, upholstery, animatedSign } from './flight-media.mjs'
import { flightEffects } from './flight-effects.mjs'

const sides = [-1, 1]
const navy = 0x284256,
  ink = 0x293740,
  plastic = 0xbcbeb8,
  trim = 0x898e8f,
  linen = 0xe0ded4,
  floor = 0x37444a,
  dark = 0x172327,
  led = 0xffecd4,
  green = 0x83ffcc
const half = Math.PI * 0.5

// Belts and headrest covers share a UV atlas. Rounded foam padding and
// injection-moulded shells have distinct highlights, one draw per finish.
function padding(parent, fabric) {
  const entries = [[], []]
  const temp = new T.Object3D()
  function cushion(x, y, z, w, h, d, c, tilt = 0, cloth = true) {
    temp.position.set(x, y, z)
    temp.scale.set(w, h, d)
    temp.rotation.set(tilt, 0, 0)
    temp.updateMatrix()
    entries[Number(cloth)].push([temp.matrix.clone(), new T.Color(c)])
  }
  function flush() {
    for (const [i, data] of entries.entries()) {
      const mat = new T.MeshStandardMaterial(
        i ? { map: fabric, bumpMap: fabric, bumpScale: 0.0018, roughness: 0.89 } : { roughness: 0.54 },
      )
      const mesh = new T.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 1, 0.135), mat, data.length)
      data.forEach(([matrix, col], j) => {
        mesh.setMatrixAt(j, matrix)
        mesh.setColorAt(j, col)
      })
      mesh.castShadow = mesh.receiveShadow = true
      parent.add(mesh)
    }
  }
  return { cushion, flush }
}

function card(b, x, y, z, w, h, i, yaw = 0) {
  b.wall(x, y, z, w, h, yaw, 0xffffff, 'placards', 0.98, 0.96 / 16, 0.01, (15 - i + 0.02) / 16)
}

function seating(b, pad) {
  const { box, beam } = b
  for (const [index, z] of rows.entries())
    for (const s of sides) {
      const x = s * 1.35
      for (const support of [1, 1.79]) {
        const u = s * support
        box(u, 0.06, z, 0.062, 0.1, 0.753, trim)
        for (const d of sides) beam(u, 0.064, z + 0.32 * d, u, 0.386, z + 0.079 * d, 0.047, ink, 0.084)
      }
      box(x, 0.34, z, 1.38, 0.054, 0.21, trim)
      for (const sx of seatX) {
        const cx = s * sx,
          blue = index < 5 ? 0x2e596a : 0x385166
        pad(cx, 0.43, z - 0.055, 0.59, 0.145, 0.548, blue, -0.058)
        // Curved front, lumbar support, hard shell, lavatory card, tray.
        pad(cx, 0.879, z + 0.177, 0.581, 0.964, 0.168, blue, 0.129)
        pad(cx, 0.687, z + 0.053, 0.535, 0.382, 0.121, blue, 0.097)
        pad(cx, 1.18, z + 0.131, 0.495, 0.28, 0.138, 0x3e6475, 0.145)
        pad(cx, 1.306, z + 0.269, 0.419, 0.158, 0.228, linen, 0.11)
        pad(cx, 0.824, z + 0.237, 0.577, 0.789, 0.158, 0x657077, 0.131, false)
        pad(cx, 0.895, z + 0.322, 0.503, 0.369, 0.052, 0xb4b5ac, 0.131, false)
        pad(cx, 0.895, z + 0.337, 0.475, 0.341, 0.039, 0xcac7bf, 0.131, false)
        box(cx, 1.08, z + 0.39, 0.079, 0.031, 0.023, ink)
        box(cx, 0.594, z + 0.284, 0.453, 0.183, 0.043, navy, 0, 0.129)
        box(cx, 0.688, z + 0.308, 0.47, 0.026, 0.026, dark, 0, 0.129)
        for (const d of sides) {
          box(cx + d * 0.214, 0.594, z + 0.308, 0.014, 0.197, 0.018, ink, 0, 0.129)
          box(cx + d * 0.234, 0.74, z + 0.341, 0.024, 0.051, 0.016, trim)
        }
        card(b, cx, 0.995, z + 0.375, 0.305, 0.053, 1)
        card(b, cx, 1.294, z + 0.394, 0.337, 0.072, 0)
        // A corner of the safety card sticks out of the seat pocket.
        if ((index + Number(sx > 1)) % 3 !== 1) {
          box(cx + 0.055, 0.696, z + 0.291, 0.205, 0.09, 0.007, linen, 0, 0.06, 0.025)
          box(cx + 0.055, 0.723, z + 0.297, 0.202, 0.019, 0.008, 0xd08b4e, 0, 0.06, 0.025)
        }
        box(cx, 0.346, z - 0.234, 0.451, 0.048, 0.095, 0xf2ab4e)
        // Seatbelt hardware is visible from the front of the cabin.
        beam(cx - 0.27, 0.51, z - 0.061, cx + 0.056, 0.533, z - 0.197, 0.039, trim, 0.012)
        box(cx + 0.046, 0.539, z - 0.195, 0.077, 0.022, 0.053, 0xb3ada1)
      }
      for (const arm of [0.699, 1.336, 2.004]) {
        const u = s * arm
        box(u, 0.494, z + 0.115, 0.049, 0.297, 0.074, trim)
        pad(u, 0.645, z - 0.083, 0.073, 0.085, 0.515, ink, 0, false)
        box(u, 0.648, z - 0.335, 0.051, 0.038, 0.017, plastic)
      }
    }
}

function windowPanel() {
  // Cut a true rounded opening through a moulded side panel. The exterior
  // is visible from the aisle at oblique angles and through the open doors.
  const p = new T.Shape()
  p.moveTo(-0.59, 0)
  p.lineTo(0.59, 0)
  p.lineTo(0.59, 1.84)
  p.lineTo(-0.59, 1.84)
  p.closePath()
  const hole = new T.Path()
  hole.moveTo(-0.205, 1.154)
  hole.bezierCurveTo(-0.205, 0.92, 0.205, 0.92, 0.205, 1.154)
  hole.lineTo(0.205, 1.481)
  hole.bezierCurveTo(0.205, 1.711, -0.205, 1.711, -0.205, 1.481)
  hole.closePath()
  p.holes.push(hole)
  return new T.ExtrudeGeometry(p, {
    depth: 0.077,
    bevelSegments: 2,
    bevelSize: 0.013,
    bevelThickness: 0.006,
    curveSegments: 6,
  })
}
function cabinWall(parent, b) {
  const { box, beam } = b
  const count = rows.length * 2
  const frames = new T.InstancedMesh(
    windowPanel(),
    new T.MeshStandardMaterial({ color: linen, roughness: 0.58 }),
    count,
  )
  const transform = new T.Object3D()
  let n = 0

  for (const s of sides) {
    for (const [i, z] of rows.entries()) {
      transform.position.set(s * 2.293, 0.015, z)
      transform.rotation.y = -s * half
      transform.updateMatrix()
      frames.setMatrixAt(n++, transform.matrix)
      box(s * 2.186, 1.51, z - 0.588, 0.03, 0.72, 0.012, trim)
      box(s * 2.164, 0.932, z, 0.044, 0.036, 1.184, plastic)
      box(s * 2.137, 0.46, z, 0.054, 0.868, 1.182, trim)
      // A moulded shade, grab tab and recessed window seal.
      const shade = (i + 3 * s) % 5 === 0 ? 0.34 : 0.068
      box(s * 2.262, 1.634 - shade / 2, z, 0.031, shade, 0.405, plastic)
      box(s * 2.223, 1.633 - shade, z, 0.022, 0.02, 0.128, trim)
      for (const d of sides) {
        box(s * 2.201, 1.316, z + d * 0.223, 0.026, 0.434, 0.029, plastic)
        for (const t of sides)
          beam(
            s * 2.201,
            1.316 + d * 0.21,
            z + t * 0.223,
            s * 2.201,
            1.316 + d * 0.343,
            z + t * 0.12,
            0.028,
            plastic,
          )
        box(s * 2.201, 1.316 + d * 0.343, z, 0.028, 0.028, 0.241, plastic)
      }
    }
    for (const [from, to] of [
      [-10.43, -8.712],
      [-7.368, -6.67],
      [0.41, 0.648],
      [1.992, 2.29],
      [8.19, 11.02],
    ]) {
      box(s * 2.267, 1, (from + to) / 2, 0.101, 2, to - from, plastic)
    }
    // The transition stations leave a full door opening on either side.
    for (const z of stations) {
      for (const d of sides) {
        box(s * 2.199, 1.055, z + 0.665 * d, 0.183, 2.13, 0.063, trim)
        box(s * 2.105, 1.101, z + 0.665 * d, 0.046, 1.99, 0.049, linen)
      }
      box(s * 2.193, 2.117, z, 0.14, 0.121, 1.41, plastic)
    }
    // Curved shell plus luggage bins, individual latches and reading lights.
    const curve = [
      [2.285, 1.837],
      [2.219, 2.08],
      [1.98, 2.386],
      [1.596, 2.618],
      [1.15, 2.77],
      [0.6, 2.815],
      [0, 2.84],
    ]
    for (let j = 1; j < curve.length; j++) {
      const [a, y] = curve[j - 1],
        [aa, yy] = curve[j]
      beam(a * s, y, 0.302, aa * s, yy, 0.302, 0.073, linen, 21.69)
    }
    for (const [start, count] of [
      [-6.005, 6],
      [2.912, 5],
    ]) {
      for (let i = 0; i < count; i++) {
        const z = start + i * 1.176
        box(s * 1.453, 2.081, z, 1.21, 0.376, 1.167, plastic)
        box(s * 0.911, 2.23, z, 0.122, 0.493, 1.163, linen, 0, 0, s * 0.269)
        box(s * 1.198, 2.438, z, 0.566, 0.069, 1.158, linen, 0, 0, s * 0.196)
        box(s * 0.817, 2.095, z, 0.029, 0.064, 0.234, 0x5d6869, 0, 0, s * 0.269)
        box(s * 0.797, 2.108, z, 0.021, 0.029, 0.161, linen)
        box(s * 1.424, 1.873, z, 0.632, 0.046, 1.155, trim)
        for (const k of [-0.201, 0.196]) {
          b.pipe(s * (1.412 + k), 1.841, z, 0.073, 0.025, dark)
          b.pipe(s * (1.412 + k), 1.833, z, 0.052, 0.016, 0xe3edef, 'lit')
        }
        box(s * 0.905, 1.887, z, 0.057, 0.032, 1.162, i % 3 === 0 ? 0xffba70 : led, 0, 0, 0, 'lit')
      }
    }
    for (const [a, y, w, h, tint] of [
      [0.692, 2.713, 0.167, 0.05, linen],
      [0.547, 2.707, 0.101, 0.063, 0xd2ebff],
      [0.471, 2.681, 0.019, 0.041, navy],
      [0.427, 2.684, 0.015, 0.013, plastic],
    ]) {
      box(a * s, y, 0.31, w, h, 21.576, tint, 0, 0, 0, tint === 0xd2ebff ? 'lit' : '')
    }
    for (let z = -10; z < 11; z += 0.93) {
      box(s * 0.21, 2.772, z, 0.418, 0.023, 0.922, plastic)
      for (const off of [0, 0.064, 0.127]) box(s * (0.226 + off), 2.755, z, 0.024, 0.008, 0.42, trim)
    }
  }
  frames.castShadow = frames.receiveShadow = true
  parent.add(frames)
}

function deckAndGalleys(b) {
  const { box, beam } = b
  box(0, -0.093, 0.24, 4.775, 0.172, 21.69, floor)
  // Flat woven carpet and guide strips along the length of the cabin.
  for (let i = 0; i < 15; i++) {
    const z = -10.42 + i * 1.44
    b.quad(
      [
        [-0.659, 0.002, z],
        [-0.659, 0.002, z + 1.44],
        [0.659, 0.002, z + 1.44],
        [0.659, 0.002, z],
      ],
      0x5c5350,
      'carpet',
    )
  }
  for (const s of sides) {
    box(s * 0.648, 0.005, 0.313, 0.039, 0.013, 21.436, trim)
    for (let i = 0; i < 43; i++)
      box(
        s * 0.615,
        0.012,
        -10.193 + i * 0.493,
        0.018,
        0.012,
        0.291,
        i % 3 === 0 ? green : led,
        0,
        0,
        0,
        'lit',
      )
    for (const z of stations) {
      for (const k of [0, 0.22, 0.44]) {
        const a = s * (0.88 + k)
        for (const d of sides)
          beam(a, 0.021, z + d * 0.127, a + s * 0.088, 0.021, z, 0.023, green, 0.029, 'lit')
      }
    }
  }
  for (const s of sides) {
    const z = s === 1 ? -10.41 : 11.0
    box(0, 1.376, z, 4.53, 2.762, 0.133, plastic)
    box(0, 1.103, z + s * 0.082, 1.42, 2.206, 0.119, ink)
    box(0, 1.061, z + s * 0.171, 1.297, 2.119, 0.053, navy)
    for (const d of sides) {
      const x = 1.469 * d
      box(x, 1.15, z + s * 0.456, 1.358, 2.29, 0.818, 0xa3a5a4)
      box(x, 0.418, z + s * 0.887, 1.245, 0.791, 0.048, ink)
      for (const a of [-0.32, 0.32]) {
        const u = x + a
        box(u, 0.437, z + s * 0.92, 0.578, 0.741, 0.061, trim)
        box(u, 0.608, z + s * 0.973, 0.239, 0.05, 0.024, dark)
        for (let j = 0; j < 4; j++) {
          box(u, 1.031 + j * 0.322, z + s * 0.893, 0.619, 0.292, 0.084, 0x616d74)
          box(u, 1.111 + j * 0.322, z + s * 0.95, 0.172, 0.051, 0.061, ink)
          box(
            u - 0.217,
            1.083 + j * 0.322,
            z + s * 0.944,
            0.025,
            0.048,
            0.019,
            j === 2 ? 0xa8e5ca : 0xd9a557,
            0,
            0,
            0,
            'lit',
          )
        }
      }
      box(x, 0.846, z + s * 0.913, 1.322, 0.052, 0.143, linen)
    }
    card(b, 0, s === 1 ? 1.641 : 1.971, z + s * 0.204, 0.847, 0.156, s === 1 ? 14 : 9, s === 1 ? 0 : Math.PI)
    card(b, 0, s === 1 ? 1.162 : 0.931, z + s * 0.204, 0.578, 0.129, 8, s === 1 ? 0 : Math.PI)
    box(0.446 * s, 1.086, z + s * 0.256, 0.204, 0.039, 0.046, trim)
    for (const [height, index] of [
      [2.334, 9],
      [2.566, 7],
    ])
      card(b, 0, height, z + s * 0.651, 1.134, 0.201, index, s === 1 ? 0 : Math.PI)
  }
  // Ceiling wayfinding boards can be read from either direction.
  for (const z of [1.32, -8.04, 8.514]) {
    box(0, 2.392, z, 1.141, 0.288, 0.089, ink)
    box(0, 2.62, z, 0.796, 0.232, 0.048, plastic)
    for (const s of sides)
      card(b, 0, 2.399, z + s * 0.046, 1.048, 0.226, z === 8.514 ? 7 : 15, s > 0 ? 0 : Math.PI)
  }
}

export function door(parent, textures, map, station, which) {
  const group = new T.Group()
  parent.add(group)
  const b = batch(group, textures)
  const { box, beam } = b
  const panel = new T.Group()
  group.add(panel)
  const p = batch(panel, textures)
  const border = which === 'rupture' ? 0xb55a31 : 0x5d6e74
  p.box(0, 1.036, -0.052, 1.325, 2.104, 0.094, linen)
  p.box(0, 1.298, 0.012, 0.955, 1.256, 0.064, plastic)
  p.box(0, 1.445, 0.061, 0.41, 0.417, 0.05, ink)
  p.box(0, 1.445, 0.092, 0.299, 0.325, 0.025, 0xacbdc4)
  p.box(0, 0.52, 0.064, 1.139, 0.489, 0.162, trim)
  p.box(0, 0.514, 0.148, 1.041, 0.409, 0.022, linen)
  p.box(0.319, 1.085, 0.087, 0.205, 0.32, 0.034, dark)
  const lever = new T.Group()
  lever.position.set(0.319, 1.042, 0.214)
  panel.add(lever)
  const handle = batch(lever, textures)
  handle.beam(0, 0, -0.1, 0, 0, 0, 0.087, ink, 0.087, '', true)
  handle.box(0, releaseArm / 2, 0, 0.046, releaseArm, 0.039, 0xcc572d)
  handle.beam(-0.06, releaseArm, 0, 0.06, releaseArm, 0, 0.051, 0xec6d29, 0.051, '', true)
  handle.flush()
  const grip = new T.Object3D()
  grip.name = 'release-' + which
  grip.position.y = releaseArm
  lever.add(grip)
  card(p, 0, 0.528, 0.163, 0.767, 0.143, 13)
  p.flush()
  for (const s of sides) {
    box(s * 0.655, 1.015, 0.033, 0.077, 2.035, 0.112, border)
    beam(s * 0.582, 0.212, 0.074, s * 0.655, 0.712, 0.113, 0.043, trim)
    beam(s * 0.623, 1.756, 0.087, s * 0.524, 2.05, 0.092, 0.04, border)
    box(s * 0.546, 1.169, 0.092, 0.051, 0.502, 0.044, 0xf3955b)
  }
  box(0, 0.023, 0.049, 1.311, 0.046, 0.183, trim)
  box(0, 2.061, 0.014, 1.379, 0.31, 0.162, dark)
  b.flush()
  const label = animatedSign(group, map, 2, 1.12, 0.213, true)
  label.position.set(0, 2.072, 0.106)
  const glow = new T.Mesh(new T.BoxGeometry(1.172, 0.028, 0.022), new T.MeshBasicMaterial())
  glow.position.set(0, 1.941, 0.108)
  group.add(glow)
  return (f) => {
    const sign = f.side * (which === 'jam' || which === 'service' ? 1 : -1)
    group.position.set(sign * 2.213, 0, stations[station])
    group.rotation.y = -sign * half
    const blocked = which === 'jam' && !f.opened
    const rupture = which === 'rupture'
    panel.visible = which === 'service' || blocked || (rupture && !f.hole)
    const travel = blocked ? (f.panel ?? f.crank) : 0
    panel.position.y = -doorTravel(travel)
    lever.rotation.z = releaseAngle(travel)
    label.userData.select(
      rupture ? (f.hole ? 10 : 12) : which === 'service' ? 12 : blocked ? 4 : station ? 2 : 3,
    )
    glow.material.color.set(blocked || rupture ? 0xf08b41 : green)
  }
}

export function civilCabin(parent, textures, night, economy) {
  const placards = signage(),
    carpet = upholstery()
  const b = batch(parent, { ...textures, placards, carpet })
  cabinWall(parent, b)
  deckAndGalleys(b)
  b.flush()
  const economyCabin = new T.Group(),
    ward = new T.Group()
  parent.add(economyCabin, ward)
  let madeSeats = false,
    aidUpdate
  const doors = ['jam', 'rupture', 'exit', 'service'].map((which, i) =>
    door(parent, { ...textures, placards }, placards, i >> 1, which),
  )
  const vent = ventilation(parent, textures)
  const effects = flightEffects(parent, night, economy)
  const luggage = cabinBags(parent, textures)
  return (g, settings) => {
    const f = g.flight
    economyCabin.visible = !f.aid
    ward.visible = f.aid
    if (f.aid) {
      aidUpdate ??= clinicArt(ward, textures)
      aidUpdate(g)
    } else if (!madeSeats) {
      const seats = batch(economyCabin, { ...textures, placards })
      const fabric = padding(economyCabin, carpet)
      seating(seats, fabric.cushion)
      seats.flush()
      fabric.flush()
      madeSeats = true
    }
    vent(g)
    luggage(g)
    for (const update of doors) update(f)
    effects(g, settings)
  }
}
