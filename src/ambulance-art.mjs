import * as T from 'three'
import { Assembly } from './models-geometry.mjs'
import { paint } from './world-art.mjs'
import { local } from './vehicle-impact.mjs'

const enamel = 0xe7e6dc,
  cream = 0xb7bdba,
  black = 0x11151a,
  rubber = 0x21242a
const glass = 0x233d49,
  steel = 0x76828b,
  chrome = 0xa9b8bf,
  teal = 0x007e89
const blue = 0x0954b3,
  navy = 0x0d334b,
  amber = 0xf6ac1f,
  red = 0xce3525
const chassis = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.39, metalness: 0.32 })
let prototype, decals, doors, optics, bedding

// La caisse et les deux battants sont cotés en mètres dans le repère du
// châssis. Les roues sont les seuls enfants entraînés par les essieux.
function wheel() {
  const a = new Assembly()
  for (const [radius, depth, tint] of [
    [0.39, 0.191, black],
    [0.368, 0.228, rubber],
    [0.313, 0.236, black],
    [0.279, 0.245, steel],
    [0.221, 0.253, rubber],
    [0.113, 0.294, chrome],
  ]) {
    a.tube(tint, [-depth / 2, 0, 0], [depth / 2, 0, 0], radius, 24)
  }
  for (let i = 0; i < 24; i++) {
    const y = Math.cos((i * Math.PI) / 12),
      z = Math.sin((i * Math.PI) / 12)
    a.tube(0x191c1e, [-0.093, y * 0.37, z * 0.37], [0.093, y * 0.37, z * 0.37], 0.024, 5)
    if (i % 3) continue
    for (const s of [-1, 1]) {
      a.tube(steel, [0.129 * s, 0, 0], [0.129 * s, y * 0.242, z * 0.242], 0.036, 6)
      a.tube(black, [0.144 * s, y * 0.074, z * 0.074], [0.16 * s, y * 0.074, z * 0.074], 0.019, 6)
    }
  }
  return a.build()
}
function cab(a) {
  function belt(y, front, rear, w) {
    return [
      [-w + 0.147, y, front],
      [w - 0.147, y, front],
      [w, y, front + 0.18],
      [w, y, rear - 0.08],
      [w - 0.07, y, rear],
      [-w + 0.07, y, rear],
      [-w, y, rear - 0.08],
      [-w, y, front + 0.18],
    ]
  }
  a.rail(black, 0, 0.397, 0, 1.58, 0.32, 5.51)
  for (const [color, ...rings] of [
    [rubber, [0.28, -2.712, -0.48, 0.875], [0.435, -2.86, -0.48, 0.977], [0.619, -2.847, -0.48, 0.988]],
    [enamel, [0.617, -2.825, -0.48, 0.984], [0.924, -2.786, -0.48, 0.978], [1.205, -2.36, -0.48, 0.966]],
    [glass, [1.199, -2.35, -0.53, 0.963], [1.465, -2.17, -0.53, 0.95], [2.075, -1.753, -0.53, 0.912]],
    [enamel, [2.074, -1.761, -0.53, 0.919], [2.189, -1.676, -0.53, 0.92], [2.241, -1.529, -0.53, 0.839]],
  ])
    a.solid(
      color,
      rings.map(([y, f, r, w]) => belt(y, f, r, w)),
    )
  a.rail(black, 0, 0.734, -2.844, 0.941, 0.43, 0.052)
  for (let i = 0; i < 6; i++)
    a.rail(i === 5 ? chrome : rubber, 0, 0.571 + i * 0.066, -2.88, 0.914, 0.025, 0.048)
  a.rail(steel, 0, 0.78, -2.905, 0.16, 0.13, 0.021)
  a.rail(cream, 0, 0.402, -2.867, 0.478, 0.104, 0.018)
  for (const s of [-1, 1]) {
    const strut = (c, a0, b, r) => a.tube(c, [a0[0] * s, a0[1], a0[2]], [b[0] * s, b[1], b[2]], r)
    strut(enamel, [0.88, 1.164, -2.265], [0.828, 2.104, -1.656], 0.085)
    strut(rubber, [0.966, 1.21, -0.739], [0.916, 2.115, -0.739], 0.083)
    strut(black, [0.968, 1.17, -1.833], [0.93, 2.09, -1.61], 0.022)
    strut(black, [0.2, 1.247, -2.357], [0.62, 1.413, -2.222], 0.017)
    strut(black, [0.263, 1.424, -2.224], [0.782, 1.388, -2.247], 0.019)
    strut(black, [0.291, 1.23, -2.32], [0.648, 1.32, -2.273], 0.013)
    strut(rubber, [0.936, 1.306, -2.031], [1.116, 1.359, -2.042], 0.043)
    a.rail(rubber, 1.152 * s, 1.496, -2.027, 0.216, 0.33, 0.13, 0.045)
    a.rail(chrome, 1.152 * s, 1.502, -1.956, 0.172, 0.25, 0.016)
    a.rail(black, 0.692 * s, 0.839, -2.784, 0.436, 0.191, 0.092)
    a.rail(0xe4ddbd, 0.642 * s, 0.852, -2.842, 0.287, 0.113, 0.034)
    a.rail(amber, 0.828 * s, 0.852, -2.821, 0.063, 0.113, 0.035)
    a.rail(0xb4c9cd, 0.702 * s, 0.46, -2.827, 0.15, 0.082, 0.038)
    a.rail(teal, 0.989 * s, 1.009, -1.49, 0.051, 0.172, 1.76)
    a.rail(amber, 0.992 * s, 0.884, -1.461, 0.048, 0.036, 1.71)
    a.rail(black, 1.01 * s, 1.147, -0.913, 0.049, 0.048, 0.241)
    a.rail(black, 0.991 * s, 0.797, -0.683, 0.037, 0.826, 0.015)
    a.rail(rubber, 0.932 * s, 0.356, -1.026, 0.321, 0.123, 0.662)
  }
  a.rail(steel, 0, 2.227, -1.136, 1.412, 0.072, 0.46)
  a.rail(blue, 0, 2.283, -1.136, 1.53, 0.12, 0.362)
  a.rail(cream, 0, 2.294, -1.136, 0.62, 0.107, 0.38)
}
function cell(a) {
  a.rail(steel, 0, 0.556, 1.017, 2.08, 0.29, 3.54, 0.064)
  a.rail(enamel, 0, 1.51, -0.614, 2.106, 2.21, 0.17, 0.086)
  a.rail(enamel, 0, 2.512, 1.055, 2.124, 0.223, 3.515, 0.072)
  a.rail(cream, 0, 2.658, 1.08, 1.362, 0.189, 1.32, 0.091)
  a.rail(black, 0, 2.721, 1.066, 1.03, 0.102, 0.724)
  for (let i = -5; i <= 5; i++) a.rail(steel, i * 0.091, 2.789, 1.066, 0.036, 0.034, 0.732)
  for (const s of [-1, 1]) {
    a.rail(enamel, 0.992 * s, 1.42, 1.065, 0.144, 2.07, 3.515)
    for (const [h, y, c] of [
      [0.15, 0.501, rubber],
      [0.18, 1.017, teal],
      [0.048, 1.157, amber],
      [0.091, 2.318, blue],
    ]) {
      a.box(c, 1.064 * s, y, 1.061, 0.014, h, 3.498)
      a.box(c, 1.071 * s, y, 1.08, 0.008, h * 0.8, 3.45)
    }
    a.box(steel, 1.071 * s, 1.386, -0.574, 0.01, 1.848, 0.018)
    a.box(rubber, 1.069 * s, 1.36, -0.43, 0.052, 0.059, 0.197)
    for (let i = 0; i < 11; i++)
      a.box(i % 2 ? 0xd4e1b5 : amber, 1.072 * s, 0.727, -0.468 + i * 0.31, 0.018, 0.105, 0.27)
    for (const z of [-0.54, 2.707]) {
      a.rail(rubber, 1.054 * s, 2.419, z, 0.047, 0.165, 0.167)
      a.rail(blue, 1.079 * s, 2.419, z, 0.019, 0.123, 0.118)
    }
    a.rail(steel, 0.947 * s, 1.504, 2.806, 0.216, 2.06, 0.112)
    a.rail(black, 0.953 * s, 1.197, 2.871, 0.146, 0.707, 0.054)
    for (const [y, color] of [
      [0.924, red],
      [1.112, 0xaecbd5],
      [1.285, amber],
      [1.465, red],
      [2.37, blue],
    ]) {
      a.rail(color, 0.952 * s, y, 2.899, 0.118, 0.141, 0.029)
    }
    a.rail(steel, 0.923 * s, 2.61, 1.59, 0.08, 0.048, 2.014)
    for (const z of [-1.89, 1.89]) {
      // Passage de roue cintré et retour de la bavette.
      a.rail(black, 0.943 * s, 0.521, z, 0.235, 0.354, 1.02)
      a.tube(black, [0.975 * s, 0.402, z], [1.064 * s, 0.402, z], 0.476, 24)
      for (let i = 0; i < 12; i++) {
        const point = (j) => [
          1.052 * s,
          0.407 + 0.469 * Math.sin((Math.PI * j) / 12),
          z + 0.473 * Math.cos((Math.PI * j) / 12),
        ]
        a.tube(rubber, point(i), point(i + 1), 0.048, 6)
      }
      a.box(rubber, 0.903 * s, 0.321, z + 0.453, 0.268, 0.431, 0.039)
    }
    a.box(steel, 0.792 * s, 1.127, 1.158, 0.213, 0.886, 2.681)
    for (let i = 0; i < 7; i++) {
      a.box(cream, 0.676 * s, 0.86, 0.216 + 0.336 * i, 0.038, 0.246, 0.278)
      a.box(black, 0.655 * s, 0.86, 0.216 + 0.336 * i, 0.016, 0.028, 0.132)
    }
    a.tube(chrome, [0.692 * s, 2.266, -0.287], [0.692 * s, 2.266, 2.732], 0.028)
    a.rail(0xe8ecdb, 0.456 * s, 2.389, 1.329, 0.146, 0.07, 1.876)
    a.rail(amber, 0.319 * s, 1.058, 1.392, 0.041, 0.09, 2.039)
    for (const z of [0.63, 2.181]) a.tube(black, [0.25 * s, 0.688, z], [0.25 * s, 1.2, z], 0.024)
  }
  a.rail(black, 0, 0.434, 2.818, 2.106, 0.151, 0.208)
  a.rail(chrome, 0, 0.328, 2.952, 1.408, 0.076, 0.333)
  for (let i = -8; i <= 8; i++) a.box(rubber, i * 0.076, 0.373, 2.983, 0.043, 0.012, 0.188)
  a.rail(steel, 0, 1.12, 1.384, 0.647, 0.103, 2.151)
  a.rail(teal, 0, 1.21, 1.384, 0.593, 0.102, 2.068)
  a.rail(cream, 0, 1.288, 0.631, 0.496, 0.102, 0.379)
}
function door(s) {
  const a = new Assembly()
  const x = -0.418 * s
  a.rail(black, x, 0, 0, 0.842, 1.799, 0.066)
  a.rail(enamel, x, 0.001, 0.025, 0.801, 1.765, 0.075)
  a.rail(black, x, 0.27, 0.049, 0.639, 0.592, 0.063, 0.025)
  a.rail(glass, x, 0.269, 0.092, 0.592, 0.532, 0.035)
  a.rail(steel, x, 0.442, 0.111, 0.561, 0.044, 0.014)
  a.rail(teal, x, -0.387, 0.076, 0.794, 0.097, 0.025)
  for (let i = -2; i <= 2; i++) {
    const c = i % 2 ? amber : red
    const left = x + i * 0.152 - 0.076
    const right = left + 0.152
    const quad = [
      [left, -0.805, 0.078],
      [right, -0.805, 0.078],
      [right + s * 0.077, -0.499, 0.078],
      [left + s * 0.077, -0.499, 0.078],
    ]
    a.face(c, ...quad)
  }
  a.rail(black, -0.729 * s, -0.202, 0.087, 0.081, 0.185, 0.049)
  for (const y of [-0.644, 0.565]) a.tube(chrome, [0, y, 0.052], [0, y + 0.151, 0.052], 0.041)
  return a.build()
}

function markings() {
  const map = paint(1024, 512, (c, w, h) => {
    c.fillStyle = '#063860'
    c.textAlign = 'center'
    c.font = '900 122px sans-serif'
    c.fillText('AMBULANCE', 684, 223, 632)
    c.fillRect(386, 255, 597, 7)
    c.font = 'bold 59px sans-serif'
    c.fillText('MASSILIA   /   13', 684, 335, 611)
    c.save()
    c.translate(179, 241)
    c.fillStyle = '#095b9e'
    for (let i = 0; i < 3; i++) {
      c.rotate(Math.PI / 3)
      c.fillRect(-44, -176, 88, 352)
    }
    c.fillStyle = '#e7e6dc'
    c.fillRect(-5, -123, 10, 250)
    c.lineWidth = 7
    c.strokeStyle = '#e7e6dc'
    c.beginPath()
    c.moveTo(-26, -98)
    for (let i = 0; i < 4; i++) c.bezierCurveTo(41, -82 + i * 49, 28, -62 + i * 49, -24, -48 + i * 49)
    c.stroke()
    c.restore()
  })
  map.anisotropy = 4
  const material = new T.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.5, roughness: 0.5 })
  const labels = new T.Group()
  const geometry = new T.PlaneGeometry(3.12, 0.979)
  for (const s of [-1, 1]) {
    const label = new T.Mesh(geometry, material)
    label.position.set(1.079 * s, 1.75, 1.073)
    label.rotation.y = (s * Math.PI) / 2
    labels.add(label)
  }
  return labels
}
export function ambulanceShell() {
  if (!prototype) {
    const a = new Assembly()
    cab(a)
    cell(a)
    prototype = new T.Mesh(a.build(), chassis)
    prototype.name = 'ambulance'
    const tire = wheel()
    for (const s of [-1, 1])
      for (const end of [-1, 1]) {
        const w = new T.Mesh(tire, chassis)
        w.position.set(s * 0.95, 0.39, end * 1.89)
        w.name = end === -1 ? 'Front' : 'Rear'
        prototype.add(w)
      }
  }
  return prototype.clone()
}
function lamps() {
  const a = new Assembly()
  for (const s of [-1, 1]) {
    a.rail(0xffffff, s * 0.57, 2.285, -1.136, 0.436, 0.103, 0.38)
    a.rail(0xffffff, s * 0.952, 2.37, 2.923, 0.118, 0.123, 0.025)
    a.rail(0xffffff, s * 0.271, 0.711, -2.917, 0.156, 0.075, 0.016)
    for (const z of [-0.54, 2.707]) a.rail(0xffffff, s * 1.099, 2.419, z, 0.019, 0.122, 0.119)
  }
  return a.build()
}
function blanket() {
  const a = new Assembly()
  a.oval(0x46392e, 0, 1.43, 0.51, 0.225, 0.264, 0.245, 12)
  a.oval(0xc8bfa9, 0, 1.351, 1.355, 0.575, 0.328, 1.543, 12)
  for (const z of [0.944, 1.733]) a.oval(navy, 0, 1.38, z, 0.598, 0.335, 0.052, 12)
  a.oval(black, 0, 1.321, 2.233, 0.384, 0.198, 0.23)
  return a.build()
}
export function ambulanceEquipment(shell, v) {
  doors ??= [-1, 1].map(door)
  optics ??= lamps()
  bedding ??= blanket()
  const patient = new T.Mesh(bedding, chassis)
  const led = new T.Mesh(optics, new T.MeshBasicMaterial({ color: 0x1d7ffc, toneMapped: false }))
  shell.add(patient, led)
  if (typeof document !== 'undefined') {
    decals ??= markings()
    shell.add(decals.clone())
  }
  const panels = doors.map((geometry, i) => {
    const part = new T.Mesh(geometry, chassis)
    part.position.set((i ? 1 : -1) * 0.84, 1.557, 2.793)
    shell.add(part)
    return part
  })
  let last
  return {
    update(g, settings) {
      const loaded = v.clinic.patient != null || !!v.clinic.evacuee
      const boarding = (p) =>
        p?.carrySlot != null && Math.hypot(p.x - v.x, p.z - v.z) < 5.3 && local(v, p).z > -0.9
      const open =
        v.hp > 0 &&
        Math.abs(v.v) < 0.2 &&
        (boarding(g.player) || g.mates?.some(boarding) || (loaded && v.clinic.progress < 0.2))
      const blend =
        last == null || settings.motion === false ? 1 : 1 - Math.exp(-11 * Math.max(0, g.time - last))
      last = g.time
      for (const [i, panel] of panels.entries()) {
        const angle = open ? (i ? 1 : -1) * 1.57 : 0
        panel.rotation.y += (angle - panel.rotation.y) * blend
      }
      patient.visible = loaded
      led.visible = Boolean(v.hp && (loaded || v.seats[0] != null))
      if (led.visible) {
        const level = settings.flashes === false ? 0.6 : 0.8 + 0.72 * Math.sin(g.time * 11)
        led.material.color.setRGB(0.052 * level, 0.582 * level, 2.91 * level)
      }
    },
    dispose() {
      led.material.dispose()
    },
  }
}
