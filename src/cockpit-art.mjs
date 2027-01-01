import { clinicBlocked } from './cockpit.mjs'
import * as T from 'three'
import { station, cargo } from './cargo-layout.mjs'
import { paint } from './cabin-finish.mjs'

const sides = [-1, 1]
const black = 0x14191c,
  glass = 0x0e1618,
  jade = 0x87f4cf,
  orange = 0xffac41,
  zinc = 0x909a96
const face = 0x48565b,
  frame = 0x293439
const pi = Math.PI,
  tau = 2 * pi
function panel(b, x, y, z, w, h, color, key = '') {
  b.box(x, y, z, w, h, 0.03, color, 0, 0, 0, key)
}
function tube(b, a, c, width, color = black) {
  b.beam(...a, ...c, width, color, width, '', true)
}

function deck(b) {
  const front = station.front + 0.57
  const sill = cargo.front
  b.box(0, -0.153, 10.05, 3.105, 0.298, 3.78, frame)
  b.quad(
    [
      [-1.55, 0, front],
      [1.55, 0, front],
      [1.55, 0, sill],
      [-1.55, 0, sill],
    ],
    0x818686,
    'deck',
    1,
    0.21,
  )
  b.box(0, 2.77, 9.986, 2.16, 0.093, 3.755, 0x69716c, 0, 0, 0, 'panel')
  b.box(0, 1.369, 8.68, station.post, 2.738, 1.28, face, 0, 0, 0, 'panel')
  b.box(0, 2.434, sill, 2.86, 0.58, 0.13, frame)
  b.box(0, 1.08, sill, 0.38, 2.16, 0.156, face)
  b.wall(0, 2.318, 8.125, 1.113, 0.188, pi, 0xffffff, 'exitSigns', 1, 0.5)
  b.box(0, 2.478, 8.095, 1.28, 0.071, 0.165, 0xffeeee, 0, 0, 0, 'lit')
  b.wall(0, 2.318, 8.275, 1.113, 0.188, 0, 0xffffff, 'exitSigns', 1, 0.5, 0, 0.5)
  // Two independent passages with a narrow shared power column.
  for (const s of sides) {
    const x = s * station.lane
    b.box(s * 1.345, 1.36, 8.78, 0.51, 2.72, 1.16, face, 0, 0, 0, 'panel')
    for (const z of [8.14, 9.313]) {
      b.box(x, 0.013, z, 0.895, 0.024, 0.094, zinc)
      for (let j = 0; j < 12; j++)
        b.box(x + (j - 5.5) * 0.069, 0.029, z, 0.043, 0.009, 0.088, j % 2 ? black : orange, -0.29)
    }
    b.box(s * 0.221, 1.145, 8.66, 0.081, 0.886, 0.447, frame)
    for (let i = 0; i < 5; i++) {
      const y = 0.867 + i * 0.13
      b.box(s * 0.275, y, 8.629, 0.032, 0.076, 0.279, i === 4 ? 0xbb3b29 : 0x788081)
      b.box(s * 0.303, y, 8.66, 0.053, 0.044, 0.126, black)
      b.box(s * 0.278, y, 8.531, 0.033, 0.026, 0.031, i === 4 ? orange : jade, 0, 0, 0, 'lit')
    }
    // Exterior runs along the open windscreen, between the floor and sill.
    b.box(s * 1.46, 0.635, 10.585, 0.233, 1.27, 2.65, face, 0, 0, 0, 'panel')
    b.box(s * 1.364, 2.57, 10.556, 0.528, 0.568, 2.56, 0x626963, 0, 0, s * 0.457, 'panel')
    // Vertical grab rail and extinguisher are recessed into each door jamb.
    tube(b, [s * 1.057, 0.81, 8.51], [s * 1.057, 1.49, 8.51], 0.037, zinc)
    for (const y of [0.812, 1.49]) tube(b, [s * 1.053, y, 8.51], [s * 1.131, y, 8.51], 0.032)
    b.pipe(s * 1.137, 1.038, 9.578, 0.206, 0.74, 0xc5331e)
    for (const k of sides) b.pipe(s * 1.137, 1.038 + k * 0.29, 9.578, 0.216, 0.041, black)
    b.pipe(s * 1.137, 1.458, 9.578, 0.106, 0.13, zinc)
    b.box(s * 1.13, 1.529, 9.578, 0.232, 0.037, 0.054, black)
    b.wall(s * 1.027, 1.032, 9.578, 0.16, 0.253, (-s * pi) / 2, zinc, 'placard')
    b.box(s * 0.558, 2.671, 9.944, 0.127, 0.067, 2.823, black)
    b.box(s * 0.558, 2.629, 9.944, 0.05, 0.024, 2.677, 0xffdeab, 0, 0, 0, 'lit')
    for (let k = 0; k < 8; k++) {
      const z = 9.389 + k * 0.19
      b.box(s * 0.224, 2.582, z, 0.396, 0.138, 0.176, frame)
      for (let j = 0; j < 4; j++) {
        const d = s * (0.096 + j * 0.091)
        b.pipe(d, 2.496, z, 0.035, 0.092, zinc)
        b.box(d, 2.516, z - 0.056, 0.04, 0.016, 0.018, (k + j) % 5 ? jade : orange, 0, 0, 0, 'lit')
      }
    }
  }
}

function seat(b, s) {
  const x = s * 1.057,
    z = 10.579
  b.pipe(x, 0.251, z, 0.171, 0.484, black)
  b.box(x, 0.107, z, 0.387, 0.199, 0.708, frame)
  b.box(x, 0.429, z, 0.521, 0.092, 0.524, black)
  b.box(x, 0.513, z, 0.533, 0.153, 0.524, 0x525842, 0, 0.031, 0, 'fabric')
  b.box(x, 0.896, z - 0.242, 0.52, 0.838, 0.151, 0x595c4a, 0, -0.136, 0, 'fabric')
  b.box(x, 1.346, z - 0.31, 0.346, 0.209, 0.162, 0x7d8171, 0, -0.068, 0, 'fabric')
  for (const k of sides) {
    b.box(x + k * 0.163, 0.931, z - 0.187, 0.059, 0.743, 0.168, black, 0, -0.136)
    b.box(x + k * 0.17, 0.573, z + 0.022, 0.067, 0.041, 0.468, frame)
    b.box(x + k * 0.173, 0.632, z + 0.081, 0.087, 0.042, 0.11, zinc)
    b.box(x + k * 0.253, 0.717, z, 0.042, 0.059, 0.445, frame)
    b.box(x + k * 0.249, 0.668, z - 0.112, 0.036, 0.302, 0.044, zinc)
    b.box(x + k * 0.135, 0.784, z - 0.335, 0.033, 0.174, 0.098, zinc, 0, -0.141)
  }
  b.wall(x, 0.987, z - 0.353, 0.374, 0.183, pi, zinc, 'placard')
}

function window(b, glassGroup, s) {
  // Open geometry between the glareshield and roof. The panes let the
  // active level, clouds and the wing root remain visible in flight.
  const posts = [
    [
      [0, 1.22, 12.181],
      [0, 2.31, 11.629],
    ],
    [
      [s * 0.713, 1.218, 12.024],
      [s * 0.616, 2.31, 11.539],
    ],
    [
      [s * 1.34, 1.204, 11.568],
      [s * 1.139, 2.286, 11.216],
    ],
    [
      [s * 1.426, 1.24, 10.736],
      [s * 1.237, 2.288, 10.654],
    ],
    [
      [s * 1.45, 1.24, 9.363],
      [s * 1.247, 2.288, 9.363],
    ],
  ]
  for (let i = 0; i < posts.length; i++) {
    const [bot, top] = posts[i]
    tube(b, bot, top, i === 2 ? 0.094 : 0.061, black)
    if (i === 0) continue
    const [a, c] = posts[i - 1]
    tube(b, a, bot, 0.109, frame)
    tube(b, c, top, 0.122, frame)
    if (i < 3) {
      b.beam(c[0], 2.485, c[2], top[0], 2.485, top[2], 0.273, face, 0.492, 'panel')
      b.beam(a[0], 0.655, a[2], bot[0], 0.655, bot[2], 0.261, frame, 1.212, 'panel')
    }
    if (glassGroup) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute([...a, ...bot, ...top, ...c], 3))
      geo.setIndex([0, 1, 2, 0, 2, 3])
      const pane = new T.Mesh(
        geo,
        new T.MeshBasicMaterial({
          color: 0x82c4d2,
          side: T.DoubleSide,
          transparent: true,
          opacity: 0.055,
          depthWrite: false,
        }),
      )
      glassGroup.add(pane)
    }
  }
  // Angled defogging vents and parked wiper arms.
  for (let i = 0; i < 6; i++) b.box(s * (0.19 + i * 0.164), 1.228, 11.614, 0.121, 0.046, 0.138, black)
  tube(b, [s * 0.047, 1.232, 11.941], [s * 0.512, 1.489, 11.9], 0.025, frame)
  tube(b, [s * 0.342, 1.391, 11.931], [s * 0.694, 1.594, 11.83], 0.022, black)
  // Engine cowling visible beneath the windscreen, tapering to the radome.
  const at = (t, u) => [s * (1.412 - 0.88 * t) * u, 1.192 - 0.21 * t - 0.325 * u * u, 11.76 + 1.949 * t]
  for (let i = 0; i < 8; i++) {
    const v = i / 8,
      w = (i + 1) / 8
    const points = [at(0, v), at(0, w), at(1, w), at(1, v)]
    b.quad(s > 0 ? points.reverse() : points, 0x737b77, 'panel')
  }
}

function instruments(b, s) {
  const x = s * 0.86
  panel(b, s * 0.67, 0.948, 11.481, 1.329, 0.481, frame)
  b.box(s * 0.681, 0.586, 11.655, 1.385, 1.166, 0.344, face, 0, 0, 0, 'panel')
  b.box(s * 0.676, 1.214, 11.637, 1.384, 0.088, 0.529, black)
  const center = s * 0.352
  panel(b, center, 0.98, 11.438, 0.565, 0.361, black)
  for (const k of sides)
    for (let j = 0; j < 4; j++) {
      panel(b, center + k * 0.255, 0.861 + j * 0.079, 11.408, 0.026, 0.044, zinc)
      panel(b, center + k * 0.255, 0.864 + j * 0.079, 11.39, 0.017, 0.007, j === 2 ? orange : jade, 'lit')
    }
  // Yoke and control column in front of each seat.
  tube(b, [s * 0.971, 0.074, 11.261], [s * 0.971, 0.892, 11.112], 0.057, black)
  b.box(s * 0.971, 0.937, 11.103, 0.216, 0.102, 0.056, frame)
  for (const k of sides) {
    tube(b, [s * 0.971 + k * 0.074, 0.918, 11.09], [s * 0.971 + k * 0.183, 0.981, 11.097], 0.034)
    tube(b, [s * 0.971 + k * 0.183, 0.975, 11.097], [s * 0.971 + k * 0.186, 1.091, 11.091], 0.042)
    panel(b, s * 0.971 + k * 0.186, 1.099, 11.089, 0.046, 0.031, 0xaa2d1f)
    for (let j = 0; j < 3; j++) {
      const d = x + k * 0.129 + (j - 1) * 0.144
      b.box(d, 0.738, 11.399, 0.047, 0.044, 0.08, j === 0 ? zinc : black)
    }
  }
  for (let j = 0; j < 4; j++) {
    const d = s * (0.745 + j * 0.144)
    for (const [w, z, color] of [
      [0.132, 11.418, black],
      [0.115, 11.397, 0x485451],
      [0.097, 11.39, glass],
    ])
      tube(b, [d, 1.062, 11.459], [d, 1.062, z], w, color)
    for (let i = 0; i < 8; i++) {
      const angle = (tau * i) / 8
      panel(
        b,
        d + 0.041 * Math.cos(angle),
        1.062 + 0.041 * Math.sin(angle),
        11.374,
        0.006,
        0.007,
        i < 2 ? orange : zinc,
        'lit',
      )
    }
    tube(
      b,
      [d, 1.062, 11.366],
      [d + 0.029 * Math.cos(j + 2), 1.062 + 0.029 * Math.sin(j + 2), 11.366],
      0.006,
      0xffbf54,
    )
    tube(b, [d, 0.873, 11.46], [d, 0.873, 11.396], 0.097, black)
    tube(b, [d, 0.873, 11.409], [d, 0.873, 11.377], 0.073, zinc)
    panel(b, d, 0.888, 11.356, 0.012, 0.031, black)
  }
  for (let j = 0; j < 5; j++) {
    const d = s * (0.093 + j * 0.129)
    b.box(d, 0.73, 11.375, 0.11, 0.037, 0.135, frame)
    panel(b, d, 0.736, 11.304, 0.063, 0.017, j !== 1 ? jade : orange, 'lit')
    b.box(d, 0.689, 11.326, 0.024, 0.093, 0.092, 0x888a7f)
  }
}

function avionics() {
  const m = paint(1024, 328, () => {})
  const c = m.image.getContext('2d')
  m.anisotropy = 4
  let last = ''
  function refresh(g, t) {
    const cp = g?.cockpit ?? {}
    const v = Math.floor(t * 9) % 720
    const key = v + '-' + (cp.channel ?? '') + cp.fault + !!cp.task
    if (key === last) return
    last = key
    c.fillStyle = '#061316'
    c.fillRect(0, 0, 1024, 328)
    for (let i = 0; i < 2; i++) {
      const id = i ? 'guide' : 'medical'
      c.save()
      c.translate(i * 512, 0)
      const blocked = i === 0 && clinicBlocked(g)
      const off = blocked || cp.fault || (cp.channel && cp.channel !== id)
      const hue = off ? '#a45542' : i ? '#ffbf63' : '#7efad5'
      const live = cp.channel === id
      c.fillStyle = off ? '#2a1812' : '#143338'
      c.fillRect(8, 9, 496, 50)
      c.fillStyle = hue
      c.font = '700 36px monospace'
      c.fillText(i ? '02   /   TOUR' : '01   /   CLINIQUE', 24, 47)
      c.fillStyle = '#0c3544'
      c.fillRect(28, 78, 221, 153)
      c.save()
      c.beginPath()
      c.rect(28, 78, 221, 153)
      c.clip()
      c.translate(138, 154 + Math.sin(v * 0.04) * 2)
      c.rotate(Math.sin(0.024 * v) * 0.098)
      c.fillStyle = '#895537'
      c.fillRect(-191, 0, 391, 142)
      c.fillStyle = '#edf6ee'
      c.fillRect(-150, -1.5, 300, 3)
      for (let k = -4; k <= 4; k++) {
        c.fillRect(-31, k * 16, 62, 1.5)
        c.fillRect(-55, k * 16, 12, 2.2)
      }
      c.restore()
      c.fillStyle = hue
      c.font = '700 25px monospace'
      c.fillText('ALT ' + Math.max(0, Math.round(2350 - (310 * t) / 24)) + ' M', 277, 105)
      c.fillText('CAP  181°', 277, 142)
      c.fillText('VHF ' + (i ? '119.7' : '124.4'), 277, 179)
      c.fillText(live ? 'REÇU' : cp.fault ? 'RÉARMER' : 'PRÊT', 277, 222)
      c.globalAlpha = live || off ? 0.36 : 1
      c.fillRect(28, 247, 452, 2)
      c.font = '700 33px monospace'
      c.fillText(
        blocked
          ? 'INDISPONIBLE'
          : cp.fault
            ? 'PANNE   /   BUS'
            : live
              ? 'TRANSMIS'
              : cp.channel
                ? 'OCCUPÉ'
                : i
                  ? 'GUIDAGE DE VOILE'
                  : 'TROUSSE AU SOL',
        26,
        298,
      )
      if (cp.task?.id === id) c.fillRect(28, 310, 452 * cp.task.progress, 6)
      c.restore()
    }
    m.needsUpdate = true
  }
  return {
    mesh(s) {
      const geo = new T.PlaneGeometry(0.461, 0.299)
      const uv = geo.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 * uv.getX(i) + (s < 0 ? 0.5 : 0))
      const panel = new T.Mesh(geo, new T.MeshBasicMaterial({ map: m }))
      panel.position.set(s * 0.352, 0.98, 11.412)
      panel.rotation.y = pi
      return panel
    },
    refresh,
  }
}

export function cargoCockpit(b, group) {
  deck(b)
  const gauges = group ? avionics() : null
  for (const s of sides) {
    seat(b, s)
    window(b, group, s)
    instruments(b, s)
    if (group) group.add(gauges.mesh(s))
  }
  if (!group) return
  const light = new T.PointLight(0xffddb5, 2.23, 4.71, 1.71)
  light.position.set(0, 2.364, 9.978)
  group.add(light)
  const led = new T.Mesh(new T.BoxGeometry(0.152, 0.091, 0.031), new T.MeshBasicMaterial({ color: jade }))
  led.position.set(0, 1.397, 8.023)
  group.add(led)
  let fault = false
  return (g, t) => {
    if (g?.phase !== 'plane') return
    const cp = g.cockpit ?? {}
    if (fault !== !!cp.fault) {
      fault = !!cp.fault
      light.color.set(fault ? 0xff4924 : 0xffddb5)
    }
    led.material.color.set(fault ? 0xf75119 : cp.channel ? jade : orange)
    const p = g.player
    if (p.z > 6.56 || (p.z > 3 && Math.abs(p.yaw) > 1.21)) gauges.refresh(g, t)
  }
}
