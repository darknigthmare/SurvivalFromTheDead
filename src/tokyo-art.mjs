import { horizon } from './horizon-art.mjs'
import { wardDistrict } from './tokyo-ward-art.mjs'
import { leverAngle } from './reach-anchor.mjs'
import { runningLine } from './tokyo-journey-art.mjs'
import { rideView } from './tokyo-exit.mjs'
import { precipitation } from './storm.mjs'
import * as T from 'three'
import { batch } from './world-batch.mjs'
import { paint, randomSource } from './world-art.mjs'
import { panels, barriers, shutters, trainState, tokyoTarget } from './tokyo.mjs'
const lamps = ['#ff8955', '#8ee5fe', '#ff4c63', '#f8e6bf', '#59edcd']
const shop = [
  '本  屋   BOOKS',
  '薬 局   CLINIC',
  '日  影   HIKAGE',
  '居酒屋   IZAKAYA',
  'カメラ   CAMERA',
  '北口   NORTH',
  '東口   EAST',
  'ホテル   HOTEL',
  '珈 琲   COFFEE',
  '電 気   DENKI',
]
function stationSigns(textures, rnd = randomSource(2110)) {
  const glass = paint(768, 768, (c) => {
    c.fillStyle = '#192334'
    c.fillRect(0, 0, 768, 768)
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 6; i++) {
        const x = i * 128,
          y = j * 96
        c.fillStyle = '#35404c'
        c.fillRect(x + 4, y + 6, 122, 82)
        c.fillStyle = '#0a111f'
        c.fillRect(x + 7, y + 9, 116, 77)
        c.fillStyle = rnd() > 0.72 ? (rnd() > 0.5 ? '#ad8661' : '#6b898a') : '#172336'
        c.fillRect(x + 9, y + 10, 112, 68)
        c.fillStyle = '#111f32b7'
        c.fillRect(x + 10, y + 13, 111, rnd() * 54)
        c.fillStyle = '#0e1625'
        c.fillRect(x + 52, y + 8, 5, 78)
        c.fillStyle = '#70859877'
        c.fillRect(x + 8, y + 84, 115, 3)
        for (let k = 0; k < 12; k++) c.fillRect(x + 10, y + 13 + 5 * k, 110, 0.48)
      }
  })
  const signs = paint(1024, 1024, (c) => {
    for (let i = 0; i < 16; i++) {
      const y = i * 64,
        col = lamps[i % lamps.length]
      c.fillStyle = '#0b131f'
      c.fillRect(0, y, 1024, 64)
      c.strokeStyle = col
      c.lineWidth = 2
      c.strokeRect(4, y + 3, 1016, 58)
      c.font = '700 47px sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.shadowColor = col
      c.shadowBlur = 10
      c.fillStyle = col
      c.fillText(
        i < 10
          ? shop[i] + '      •      ' + shop[i]
          : [
              '03    東京     TOKYO    /    NIGHT LINE',
              '西   ←   F   CLINIQUE      G   DIESEL   →',
              '←    A    AIGUILLAGE      /     03    ↑',
              'L  SECOURS   ←      03   QUAI    →',
              'X     03      DERNIÈRE RAME     03    X',
              '←    B    SOUS-STATION     /     03    ↑',
            ][i - 10],
        512,
        y + 33,
        975,
      )
      c.shadowBlur = 0
    }
  })
  const mat = { ...textures, labels: glass, wayfinding: signs }
  return mat
}
function district(parent, textures, economy) {
  const root = new T.Group()
  parent.add(root)
  const rnd = randomSource(2110)
  const rain = precipitation(root, economy, [
    { x: 0, z: -62, d: 12, w: 141 },
    { x: 0, z: -8, d: 12, w: 141 },
    { x: 0, z: 13, w: 220, d: 8 },
  ])
  const mat = stationSigns(textures, rnd)
  const b = batch(root, mat),
    { box, wall, pipe, beam } = b
  const metal = 0x465564,
    ink = 0x142232
  function sign(x, y, z, w, h, ang, i) {
    box(x, y, z, w + 0.14, h + 0.18, 0.24, ink, ang)
    wall(
      x + 0.14 * Math.sin(ang),
      y,
      z + 0.14 * Math.cos(ang),
      w,
      h,
      ang,
      0xffffff,
      'wayfinding',
      1,
      1 / 16,
      0,
      (15 - i) / 16,
    )
  }
  function strip(x, y, z, w, h, d, color) {
    box(x, y, z, w, h, d, color, 0, 0, 0, 'lit')
  }
  function sill(x, y, z, w, h, d) {
    box(x, y, z, w, h, d, metal, 0, 0, 0, 'steel')
  }
  function lamp(x, z, height) {
    pipe(x, height * 0.5, z, 0.12, height, ink)
    beam(x, height, z, x + 1.5, height + 0.15, z, 0.14, metal)
    strip(x + 1.4, height, z, 0.86, 0.12, 0.43, 0xffddb1)
  }
  // Nocturnal reflection noise follows the long axis of the street.
  const street = paint(1024, 1024, (c) => {
    c.fillStyle = '#32353c'
    c.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 115000; i++) {
      c.fillStyle = rnd() > 0.48 ? '#bfc4dd24' : '#090b16aa'
      c.fillRect(rnd() * 1024, rnd() * 1024, rnd() * 5, rnd() * 2)
    }
    for (let i = 0; i < 17; i++) {
      c.fillStyle = '#181e253f'
      c.fillRect(i * 61, 0, 2, 1024)
    }
  })
  const bed = new T.Mesh(
    new T.PlaneGeometry(410, 410),
    new T.MeshStandardMaterial({
      map: street,
      bumpMap: street,
      bumpScale: 0.043,
      roughness: 0.34,
      metalness: 0.18,
    }),
  )
  street.repeat.set(18, 18)
  bed.rotation.x = -Math.PI / 2
  root.add(bed)
  const shimmer = paint(128, 256, (c) => {
    for (let i = 0; i < 6500; i++) {
      const x = rnd() - 0.5,
        y = rnd() - 0.5
      c.fillStyle = 'rgba(255,255,255,' + 0.32 * Math.pow(Math.max(0, 1 - 4 * (x * x + y * y)), 2) + ')'
      c.fillRect(60 + x * 128, 128 + y * 256, 2 + rnd() * 10, rnd() * 2.2)
    }
  })
  const reflections = []
  function pool(x, z, w, d, color) {
    reflections.push([x, z, w, d, color])
  }
  for (let i = 0; i < 56; i++) {
    const a = (i / 56) * 2 * Math.PI,
      h = rnd() * 91 + 14,
      rad = 147 + rnd() * 38,
      x = Math.cos(a) * rad,
      z = Math.sin(a) * rad
    box(x, h / 2, z, 12, h, 14, 0x283644)
    wall(
      x - 7.06 * Math.cos(a),
      h / 2,
      z - 7.06 * Math.sin(a),
      12,
      h,
      -a - Math.PI / 2,
      0x78829d,
      'labels',
      0.75,
      h / 25,
    )
    strip(x, h + 0.5, z, 0.29, 0.45, 0.29, 0xf25138)
  }
  function build(row, i) {
    const { kind, x, z, w, d, h } = row
    if (kind === 'track') return
    if (kind === 'van') {
      const a = w > d ? Math.PI / 2 : 0
      box(x, 0.87, z, w, 1.14, d, 0x727c83, 0, 0, 0, 'steel')
      box(x, 1.77, z, 2.4, 0.95, 5.7, 0x22303c, a)
      box(x, 2.31, z, 2.5, 0.19, 5.9, 0x9b9c9b, a)
      for (const side of [-1, 1])
        for (const end of [-1, 1]) {
          const tx = x + side * (w > d ? 2.45 : 1.28),
            tz = z + end * (w > d ? 1.28 : 2.45)
          box(tx, 0.44, tz, w > d ? 0.86 : 0.33, 0.88, d > w ? 0.86 : 0.33, ink)
          const len = Math.max(w, d),
            cw = Math.min(w, d)
          beam(
            tx - (w > d ? 0 : 0.26),
            0.45,
            tz - (w > d ? 0.26 : 0),
            tx + (w > d ? 0 : 0.26),
            0.45,
            tz + (w > d ? 0.26 : 0),
            0.38,
            0x15161a,
          )
          beam(
            tx - (w > d ? 0 : 0.28),
            0.45,
            tz - (w > d ? 0.28 : 0),
            tx + (w > d ? 0 : 0.28),
            0.45,
            tz + (w > d ? 0.28 : 0),
            0.22,
            0x60666c,
          )
          const px = x + (w > d ? side * len * 0.5 : side * cw * 0.5),
            pz = z + (w > d ? end * cw * 0.5 : end * len * 0.5)
          box(px, 0.48, pz, 0.19, 0.28, 0.16, 0x232627)
          for (const n of [0, 1, 2]) {
            const dx = (n + 0.2) * 0.91
            box(
              x + side * (w > d ? dx : 1.215),
              1.78,
              z + end * (w > d ? 1.215 : dx),
              w > d ? 0.08 : 0.065,
              1.08,
              w > d ? 0.065 : 0.08,
              0x969da4,
            )
          }
          strip(
            x + side * (w > d ? w * 0.5 + 0.03 : 0.83),
            0.9,
            z + end * (w > d ? 0.83 : d * 0.5 + 0.03),
            w > d ? 0.1 : 0.42,
            0.16,
            d > w ? 0.1 : 0.42,
            end > 0 ? 0xc85544 : 0xe9c296,
          )
        }
      return
    }
    if (kind === 'column') {
      sill(x, h / 2, z, w, h, d)
      box(x, 1.5, z, w + 0.15, 1, d + 0.15, 0xc0862e)
      return
    }
    if (kind === 'bench') {
      sill(x, 0.59, z, w, 0.16, d)
      sill(x, 0.88, z - 0.34, w, 0.36, 0.15)
      for (const off of [-3, 0, 3]) sill(x + off, 0.27, z, 0.2, 0.6, 0.77)
      return
    }
    if (kind === 'cabinet') {
      // Fixed two-sided plates and real swing clearances. The fuse socket,
      // vent grille and pull handle are split from the enamel cabinet.
      sill(x, 0.82, z, w, h, d)
      sill(x, 0.12, z, w + 0.14, 0.24, d + 0.12)
      for (const a of [-1, 1]) {
        sill(x + a * 0.54, 1.96, z, 0.078, 0.86, 0.084)
        const v = z + a * (d * 0.5 + 0.047)
        box(x, 0.92, v, 1.39, 1.42, 0.09, ink)
        sill(x, 0.92, v + a * 0.032, 1.34, 1.37, 0.064)
        box(x, 0.97, v + a * 0.086, 0.31, 0.6, 0.06, 0x151719)
        for (let i = 0; i < 10; i++) box(x - 0.43, 0.56 + i * 0.054, v + a * 0.08, 0.31, 0.027, 0.02, ink)
        for (let k = 0; k < 3; k++)
          for (let j = 0; j < 4; j++)
            box(x + 0.28 + k * 0.091, 1.18 - j * 0.115, v + a * 0.079, 0.073, 0.086, 0.04, 0xaabaa8)
        for (const sign of [-1, 1]) box(x + sign * 0.61, 1.27, v + a * 0.079, 0.04, 0.62, 0.034, ink)
        for (const y of [0.35, 1.52])
          for (let i = 0; i < 4; i++)
            box(x - 0.51 + 0.32 * i, y, v + a * 0.082, 0.22, 0.027, 0.02, i % 2 ? 0x0d1318 : 0xe69639)
        box(x + 0.4, 0.57, v + a * 0.09, 0.36, 0.19, 0.04, ink)
        strip(x + 0.4, 0.57, v + a * 0.12, 0.3, 0.056, 0.02, 0xf5a039)
      }
      sill(x, 1.72, z, w + 0.12, 0.105, d + 0.17)
      sill(x, 2.64, z, 1.5, 0.05, 0.33)
      return
    }
    box(x, h / 2, z, w, h, d, 0x5f6575, 0, 0, 0, 'rough')
    for (const [a, span, ext] of [
      [0, w, d],
      [Math.PI, w, d],
      [Math.PI / 2, d, w],
      [-Math.PI / 2, d, w],
    ]) {
      const u = x + Math.sin(a) * (ext / 2 + 0.03),
        v = z + Math.cos(a) * (ext / 2 + 0.03)
      if (Math.max(Math.abs(u), Math.abs(v)) > 108) continue
      const bays = Math.max(1, Math.floor(span / 5))
      if (h > 6)
        wall(
          u,
          (h + 4) / 2,
          v,
          span - 0.36,
          h - 4,
          a,
          0xb1b5c3,
          'labels',
          Math.max(0.5, bays / 4),
          h / 28,
          rnd(),
          rnd(),
        )
      wall(u, 1.7, v, span - 0.32, 3.2, a, 0x8e96aa, 'labels', bays / 4, 0.125, 0, 0.25)
      for (let j = 0; j <= bays; j++) {
        const offset = span * (j / bays - 0.5)
        box(u + Math.cos(a) * offset, 1.87, v - Math.sin(a) * offset, 0.2, 3.74, 0.33, metal, a)
      }
      box(u, 4.93, v, span, 0.17, 1.08, metal, a)
      if (span > 5 && span < 55) {
        const type = (i + Math.round(2 * Math.abs(a))) % 10
        sign(u, 3.91, v, Math.min(span - 0.2, 15), 1.27, a, type)
        pool(u + Math.sin(a) * 3.1, v + Math.cos(a) * 3.1, Math.min(span, 11), 14, lamps[type % 5])
        if (h > 17) {
          const glow = new T.Color(lamps[type % 5]).getHex()
          box(u, 8.5, v, 0.9, 6.65, 0.87, ink)
          for (let j = 0; j < 8; j++) strip(u, 5.9 + j * 0.75, v, 1.01, 0.22, 0.98, glow)
        }
      }
    }
    for (let k = 1; k < 5; k++) box(x + ((k - 2.5) * w) / 6, h + 0.62, z, 2.1, 1.2, 2, metal)
  }
  barriers.forEach(build)
  for (const x of [-64, -16, 16, 63])
    for (let i = 0; i < 9; i++) box(x, 0.013, 24 + i * 8, 0.15, 0.014, 4, 0xb7b9b5)
  for (let i = 0; i < 13; i++) box((i - 6) * 1.3, 0.012, 56, 0.66, 0.01, 6, 0xcdd2cc)
  for (let i = 0; i < 7; i++) {
    const x = -62 + i * 20
    lamp(x, 66, 8)
    pool(x + 1.4, 67, 6, 13, 0xe6a66f)
    if (i < 6)
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 6; k++) {
          const y = (v) => 7.83 - j * 0.3 - 0.7 * Math.sin((Math.PI * v) / 6)
          beam(x + (k * 20) / 6, y(k), 66, x + ((k + 1) * 20) / 6, y(k + 1), 66, 0.033, ink)
        }
  }
  for (const x of [-68, -31, 30, 68]) beam(x, 7, -63, x, 7, -7, 0.6, metal)
  for (const z of [-62, -8]) box(0, 7.3, z, 141, 0.43, 12, metal)
  for (const x of [-65, -36, -8, 8, 36, 65]) {
    strip(x, 6.96, -58, 11, 0.12, 0.24, 0xb1edff)
    pool(x, -60, 15, 20, 0x66acff)
  }
  sign(0, 8.5, 17.4, 26, 2.8, 0, 10)
  sign(0, 4.7, 48, 16, 1.23, 0, 11)
  for (const x of [-7.87, 7.87]) pipe(x, 2.37, 48, 0.15, 4.74, metal)
  sign(0, 5.28, 17.62, 17, 1.14, 0, 12)
  sign(-51, 4.78, 17.9, 12, 1.05, 0, 15)
  sign(-14, 4.8, -33, 17, 1.08, 0, 13)
  sign(5, 5.82, -81, 23, 1.84, 0, 14)
  for (const x of [-6.5, 16.5]) pipe(x, 2.92, -81, 0.28, 5.84, metal)
  strip(0, 0.034, -80, 206, 0.031, 0.24, 0xf4bf5d)
  for (const z of [-84, -86]) sill(0, 0.1, z, 218, 0.25, 0.24)
  for (let i = -49; i <= 49; i++) box(i * 2, 0.021, -80.6, 1.7, 0.044, 0.7, 0xeab751)
  // Blue floor conduit to the fuse station, amber strips for a mains failure.
  for (let j = 0; j < 14; j++) strip(-76, 0.031, 27 + j * 4, 0.14, 0.026, 2.3, 0x6abbd3)
  for (let j = 0; j < 7; j++) strip(-16 - 3.6 * j, 0.035, -33 - 2.2 * j, 0.7, 0.033, 0.27, 0xff9752)
  b.flush()
  const lights = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map: shimmer,
      transparent: true,
      blending: T.AdditiveBlending,
      opacity: 0.66,
      depthWrite: false,
    }),
    reflections.length,
  )
  const tmp = new T.Object3D()
  reflections.forEach(([x, z, w, d, color], i) => {
    tmp.position.set(x, 0.04, z)
    tmp.rotation.x = -Math.PI / 2
    tmp.scale.set(w, d, 1)
    tmp.updateMatrix()
    lights.setMatrixAt(i, tmp.matrix)
    lights.setColorAt(i, new T.Color(color))
  })
  root.add(lights)
  const hem = new T.HemisphereLight(0xb7d7ff, 0xa4705a, 1.34)
  const moon = new T.DirectionalLight(0xb4dcff, 1.71)
  moon.position.set(45, 76, -30)
  parent.add(hem, moon)
  const spot = new T.PointLight(0x5bd9ff, 100, 14, 1.65)
  parent.add(spot)
  const gates = shutters.map((r) => {
    const door = new T.Group()
    root.add(door)
    const b = batch(door, textures)
    b.box(r.x, 2.5, r.z, r.w, 5, 0.65, 0x5b7480, 0, 0, 0, 'steel')
    for (let i = 0; i < 17; i++) b.box(r.x, 0.2 + i * 0.29, r.z, r.w, 0.074, 0.83, ink)
    b.box(r.x, 0.11, r.z, r.w, 0.22, 0.93, 0xfc8a38, 0, 0, 0, 'lit')
    b.flush()
    return door
  })
  const indicators = Object.values(panels).map((panel) => {
    const { x, z, code } = panel
    const display = paint(256, 128, (c) => {
      c.fillStyle = '#0e1c27'
      c.fillRect(0, 0, 256, 128)
      c.fillStyle = '#dcf9ff'
      c.font = 'bold 86px monospace'
      c.textAlign = 'center'
      c.fillText(code, 128, 81)
      c.font = 'bold 23px sans-serif'
      c.fillText(panel.name.toUpperCase(), 128, 112, 250)
    })
    const plate = new T.Mesh(new T.BoxGeometry(1.38, 0.74, 0.1), new T.MeshBasicMaterial({ map: display }))
    plate.position.set(x, 2.23, z - 1.42)
    root.add(plate)
    if (code === 'X') plate.position.set(x, 3.8, z - 3)
    const rear = plate.clone()
    rear.rotation.y = Math.PI
    rear.position.z -= 0.015
    root.add(rear)
    const tower = new T.Mesh(new T.CylinderGeometry(0.083, 0.09, 0.29, 12), new T.MeshBasicMaterial())
    tower.position.set(x, code === 'X' ? 4.33 : 2.81, plate.position.z)
    root.add(tower)
    const bar = new T.Mesh(new T.BoxGeometry(1, 0.065, 0.09), tower.material)
    bar.position.set(x, 1.4, z - 0.938)
    if (code !== 'X') root.add(bar)
    const dial = new T.Mesh(
      new T.BoxGeometry(0.115, 0.47, 0.12),
      new T.MeshStandardMaterial({ color: 0xeeb252 }),
    )
    dial.position.set(x, 0.979, z - 0.876)
    if (code !== 'X') root.add(dial)
    const handle = new T.Mesh(
      new T.CylinderGeometry(0.062, 0.062, 0.27, 14),
      new T.MeshStandardMaterial({ color: 0x212324 }),
    )
    handle.position.set(0, 0.204, 0.128)
    handle.rotation.x = Math.PI / 2
    dial.add(handle)
    const head = plate.clone()
    head.scale.set(2.4, 2.4, 1)
    head.position.y = 5.28
    if (code !== 'I' && code !== 'X') {
      root.add(head)
      const pole = new T.Mesh(
        new T.CylinderGeometry(0.045, 0.045, 2.3, 9),
        new T.MeshStandardMaterial({ color: metal }),
      )
      pole.position.set(x - 0.56, 3.76, z - 1.47)
      root.add(pole)
    }
    return { plate, tower, panel, bar, dial }
  })
  const train = new T.Group()
  parent.add(train)
  const rail = batch(train, textures)
  const skin = 0x9caab1,
    teal = 0x146578,
    chrome = 0x8c918d,
    glassBlue = 0x182439
  for (const x of [-42, -21, 0, 21, 42]) {
    // Open geometry on the platform side, sill, lintel and actual vestibules.
    rail.box(x, -0.1, -85.7, 20.52, 0.36, 3.8, 0x354351, 0, 0, 0, 'steel')
    rail.box(x, 3.2, -85.65, 20.52, 0.28, 3.87, skin)
    rail.box(x, 3.45, -85.65, 19.5, 0.22, 2.83, 0x4c5a62)
    rail.box(x, 0.567, -87.5, 20.52, 1.13, 0.18, 0x718082)
    rail.box(x, 2.77, -87.5, 20.52, 0.68, 0.18, 0x718082)
    rail.box(x, 1.16, -87.37, 20.52, 0.081, 0.242, chrome)
    for (let j = -9; j <= 9; j++) {
      const px = x + j
      rail.box(px, 1.58, -87.29, 0.087, 1.25, 0.04, chrome)
      if (j % 2 === 0) {
        rail.box(px, 3.64, -85.9, 1.55, 0.28, 1.12, metal)
        rail.box(px, 3.1, -85.7, 0.071, 0.18, 3.51, 0x676f6b)
        rail.box(px, 0.374, -86.91, 1.98, 0.25, 0.68, 0x295a75)
        rail.box(px, 0.724, -87.18, 1.98, 0.52, 0.22, 0x37658a, 0, 0.09)
        rail.box(px, 0.21, -86.98, 1.92, 0.26, 0.45, ink)
      }
      if (j % 2 === 1 || j % 2 === -1) {
        rail.pipe(px, 1.54, -86.37, 0.043, 2.98, chrome)
        if (Math.abs(j) !== 5) rail.pipe(px, 1.54, -84.62, 0.043, 2.98, chrome)
      }
      for (const side of [-1, 1]) {
        rail.box(px, 2.45, -85.61 + side * 0.76, 0.019, 0.36, 0.027, 0x616052)
        rail.box(px, 2.257, -85.61 + side * 0.76, 0.134, 0.034, 0.057, 0xf5c371)
      }
    }
    for (const side of [-1, 1]) {
      if (Math.abs(x + side * 10.15) > 29) {
        rail.box(x + side * 10.15, 1.57, -85.6, 0.18, 3.13, 3.61, 0x51616a)
        rail.box(x + side * 10.04, 1.26, -85.67, 0.08, 2.31, 1.46, ink)
        rail.box(x + side * 9.98, 1.25, -85.67, 0.06, 2.22, 1.31, chrome)
        rail.box(x + side * 9.94, 1.68, -85.67, 0.04, 0.86, 0.92, glassBlue)
      }
      rail.box(x, 2.666, -85.61 + side * 0.76, 20, 0.044, 0.044, chrome)
      rail.box(x, 2.995, -85.61 + side * 0.47, 19.87, 0.05, 0.17, 0xffe6bc, 0, 0, 0, 'lit')
      rail.box(x + side * 5.15, 0.087, -83.66, 2.3, 0.048, 0.32, 0xc0ad76)
      rail.box(x + side * 5.15, 2.89, -83.71, 2.3, 0.48, 0.26, skin)
      rail.box(x + side * 5.15, 2.94, -83.51, 1.61, 0.26, 0.12, ink)
      rail.box(x + side * 5.15, 2.94, -83.42, 0.84, 0.042, 0.08, 0xffc383, 0, 0, 0, 'lit')
    }
    for (const [dx, span] of [
      [-8.28, 3.96],
      [0, 8.0],
      [8.28, 3.96],
    ]) {
      const u = x + dx
      rail.box(u, 0.665, -83.72, span, 1.23, 0.27, skin)
      rail.box(u, 2.82, -83.72, span, 0.53, 0.27, skin)
      rail.box(u, 0.83, -83.548, span, 0.25, 0.1, teal)
      rail.box(u, 0.63, -83.548, span, 0.048, 0.1, ink)
      rail.box(u, 1.31, -83.61, span, 0.067, 0.2, ink)
      rail.box(u, 2.55, -83.61, span, 0.073, 0.2, ink)
      const n = dx === 0 ? 4 : 2
      for (let i = 0; i <= n; i++) {
        const lateral = u - span * 0.5 + (i * span) / n
        rail.box(lateral, 1.916, -83.7, 0.176, 1.32, 0.27, chrome)
        rail.box(lateral, 1.916, -83.538, 0.112, 1.25, 0.06, ink)
        if (i < n) rail.box(lateral + span / (2 * n), 1.93, -83.626, 0.053, 1.22, 0.056, chrome)
      }
    }
  }
  rail.flush()
  const interior = new T.PointLight(0xffdbac, 19, 8, 1.61)
  interior.position.set(4.5, 2.7, -85.55)
  train.add(interior)
  const halves = []
  for (const side of [-1, 1])
    for (const code of ['R', 'S', 'other']) {
      const leaf = new T.Group()
      train.add(leaf)
      const t = batch(leaf, textures)
      for (let x = -42; x <= 42; x += 21)
        for (const d of [-1, 1]) {
          const key = x === 0 && d === 1 ? 'R' : x === 21 && d === -1 ? 'S' : 'other'
          if (key !== code) continue
          const y = x + d * 5.15 + side * 0.54
          t.box(y, 0.65, -83.53, 1.07, 1.3, 0.22, metal)
          t.box(y, 2.56, -83.53, 1.07, 0.33, 0.22, metal)
          t.box(y, 1.01, -83.52, 1.076, 0.27, 0.25, 0x146578)
          for (const s of [-1, 1]) t.box(y + s * 0.481, 1.851, -83.53, 0.1, 1.17, 0.23, ink)
          t.box(y - side * 0.424, 0.87, -83.65, 0.064, 0.55, 0.09, chrome)
        }
      t.flush()
      halves.push({ leaf, side, code })
    }
  const running = runningLine(parent, train, textures)
  return (g) => {
    const q = g.tokyo
    const target = q ? tokyoTarget(g) : panels.I
    const state = trainState(g)
    if (g.railFilm) {
      const car = rideView(g)
      state.open = car.open
      state.x = car.offset
    }
    const trip = q?.journey
    running(trip)
    root.position.x = -(trip?.metres ?? 0)
    root.visible = !trip || trip.metres < 170
    const dark = q?.outage
    rain(g.time + (g.railFilm?.time ?? 0), g.phase === 'tokyo' && !trip ? 0.93 : 0, true, 0.46)
    train.visible = q?.called != null
    train.position.x = state.x
    for (const { leaf, side, code } of halves) {
      leaf.position.x = code === (trip?.route ?? 'R') ? side * state.open * 1.14 : 0
    }
    interior.position.x = trip ? g.player.x : 4.5
    interior.intensity = trip ? 14 + Math.sin(g.time * 4) * 0.5 : 19
    lights.material.opacity = dark ? 0.19 : 0.74
    hem.intensity = dark ? 0.58 : 1.44
    moon.intensity = dark ? 0.83 : 1.66
    spot.intensity = trip || g.railFilm ? 18 : 100
    spot.position.set(target.x, 3, target.z + 1)
    spot.color.setHex(dark ? 0xff773c : 0x50c7ff)
    for (const [i, d] of gates.entries())
      d.position.y = q?.power && (!i || q.power === 'B') ? Math.min(1, (g.time - q.openedAt) / 1.6) * 5.24 : 0
    for (const { tower, panel, bar, dial } of indicators) {
      const ready = panel === target,
        current = q?.work ?? q?.remoteWork,
        work = current?.code === panel.code ? current.elapsed / panel.duration : 0
      tower.material.color.setHex(
        panel.code === 'X' && state.open === 1 ? 0x75ffbc : ready ? (dark ? 0xff6a24 : 0x61ffdc) : 0xdb803c,
      )
      const used =
        q &&
        (panel.code === 'I'
          ? q.radio
          : panel.code === 'F'
            ? q.fuse
            : panel.code === 'A'
              ? q.signal
              : panel.code === 'L'
                ? q.signal && !q.outage && q.power === 'G'
                : panel.code === q.power)
      if (used) tower.material.color.setHex(0x567d86)
      bar.scale.x = work || 1
      dial.rotation.z = leverAngle(used ? 1 : work)
    }
  }
}
export function tokyoDistrict(scene, textures, economy) {
  const root = new T.Group()
  root.visible = false
  scene.add(root)
  const areas = new Map()
  const show = (g) => {
    root.visible = g?.mode === 'tokyo' || (g?.operation === 'tokyo' && g.phase !== 'refuge')
    if (!root.visible) return null
    const key = g.tokyo?.ward?.route ?? 'station'
    if (!areas.has(key)) {
      const group = new T.Group()
      root.add(group)
      if(key==='station')horizon(group,textures,'tokyo',{r:190},economy)
      const update =
        key === 'station'
          ? district(group, textures, economy)
          : wardDistrict(group, stationSigns(textures), economy, key)
      areas.set(key, { group, update })
    }
    for (const [id, area] of areas) area.group.visible = id === key
    areas.get(key).update(g)
    return root
  }
  show.release = (parent) => parent.add(root)
  return show
}
