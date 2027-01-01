import { rescue } from './world-aircraft.mjs'
import { rescueBoat } from './rescue-boat.mjs'
import { planeTrees } from './paris-art.mjs'
import * as T from 'three'
import { batch } from './world-batch.mjs'
import { paint, randomSource } from './world-art.mjs'
import { wardLayout, extent } from './tokyo-layout.mjs'
import { precipitation } from './storm.mjs'
import { wardChoices, wardTarget } from './tokyo-ward.mjs'

const ink = 0x141c2b,
  metal = 0x536473,
  amber = 0xffa059,
  cyan = 0x7ae1fc
const lamps = [0xff9871, 0x93f6ff, 0xff5569, 0xffdfa0, 0x56fbdc]
const cargo = [0x944737, 0x2d687b, 0x9d823f, 0x90472c, 0x314d6b, 0x45736a]
const lit = (b, x, y, z, w, h, d, c, angle = 0) => b.box(x, y, z, w, h, d, c, angle, 0, 0, 'lit')

function tower(b, o, pool) {
  const { x, z, w, h, d, tone, kind } = o
  const shop = kind === 'shop'
  const { box, wall } = b
  box(x, h / 2, z, w, h, d, shop ? ink : 0x425465)
  box(x, h - 0.16, z, w + 0.45, 0.35, d + 0.46, metal)
  for (const i of [-1, 1]) {
    box(x + w * 0.28 * i, h + 0.67, z, 3.8, 1.3, 2.2, 0x384653)
    for (const axis of [0, 1]) {
      const span = axis ? d : w
      const u = x + (axis ? i * (w / 2 + 0.03) : 0),
        v = z + (axis ? 0 : i * (d / 2 + 0.03))
      const a = axis ? (i * Math.PI) / 2 : i === 1 ? 0 : Math.PI
      const idx = (tone + axis * 3 + (i === 1 ? 1 : 0)) % 10
      const col = shop ? lamps[idx % 5] : amber
      if (shop)
        wall(
          u,
          (h + 4.4) / 2,
          v,
          span - 0.54,
          h - 4.9,
          a,
          0xffffff,
          'labels',
          span / 17,
          Math.round((h - 4) / 3) / 8,
        )
      else wall(u, h - 2.04, v, span - 1, 2.18, a, 0xffffff, 'labels', span / 18, 0.125)
      const forward = (offset, y, width, height, thickness, color) =>
        box(u + Math.sin(a) * offset, y, v + Math.cos(a) * offset, width, height, thickness, color, a)
      forward(0.18, 4.47, span, 0.19, 1.8, metal)
      forward(0.06, 3.62, span - 0.58, 1.33, 0.16, ink)
      forward(0.04, 1.52, span - 0.27, 2.98, 0.07, shop ? 0x162632 : 0x33404a)
      if (shop) {
        wall(
          u + 0.15 * Math.sin(a),
          3.6,
          v + 0.15 * Math.cos(a),
          Math.min(16, span - 0.8),
          1.2,
          a,
          0xffffff,
          'wayfinding',
          1,
          1 / 16,
          0,
          (15 - idx) / 16,
        )
        wall(
          u + 0.09 * Math.sin(a),
          1.55,
          v + 0.09 * Math.cos(a),
          span - 0.33,
          2.6,
          a,
          0x9ed7ef,
          'labels',
          span / 18,
          0.125,
          0.02,
          (tone + 0.13) / 8,
        )
        for (let j = -1; j <= 1; j++)
          box(
            u + Math.cos(a) * span * 0.43 * j,
            1.44,
            v - Math.sin(a) * span * 0.43 * j,
            0.36,
            2.88,
            0.5,
            metal,
            a,
          )
        if (idx % 2 === 1) {
          const sx = u + Math.cos(a) * span * 0.36,
            sz = v - Math.sin(a) * span * 0.36
          box(sx, 8.4, sz, 1.08, 6.7, 1.21, ink, a)
          lit(b, sx, 8.42, sz, 0.54, 6.5, 1.28, col, a)
          for (let l = 0; l < 5; l++) box(sx, 6.2 + l * 1.1, sz, 1.14, 0.085, 1.32, metal, a)
        }
      } else {
        forward(0.12, 1.49, 8, 2.95, 0.18, 0x7c8889)
        for (let k = 1; k < 11; k++) forward(0.22, k * 0.27, 8, 0.029, 0.045, 0x3c4653)
      }
      lit(b, u + Math.sin(a) * 0.67, 4.29, v + Math.cos(a) * 0.67, Math.min(span - 1, 14), 0.09, 0.12, col, a)
      pool(u + Math.sin(a) * 5, v + Math.cos(a) * 5, axis ? 14 : 10, axis ? 10 : 14, col)
    }
  }
}
function container(b, o) {
  const { x, z, w, h, d, tone } = o
  b.box(x, h / 2, z, w, h, d, cargo[tone])
  for (const a of [-1, 1]) {
    const u = x + (a * w) / 2,
      v = z + (a * d) / 2
    for (let j = 0; j <= h; j += 2.7) {
      b.box(x, j, v, w, 0.12, 0.17, metal)
      b.box(u, j, z, 0.17, 0.12, d, metal)
    }
    for (let j = -3; j <= 3; j++) b.box(x + (j * w) / 8, h / 2, v, 0.08, h, 0.15, metal)
    for (let j = -5; j <= 5; j++) b.box(u, h / 2, z + (j * d) / 12, 0.15, h, 0.09, cargo[tone])
    b.box(x + w * 0.28, h * 0.7, v, 1.34, 0.66, 0.17, 0xe5e4d1)
  }
}
function vehicle(b, { x, z, w, h, d, tone }, pool) {
  b.box(x, 1.47, z, w, h - 0.34, d - 0.2, tone % 2 ? 0x7b898d : 0x465565)
  b.box(x, 1.56, z - 2.37, w + 0.03, 0.85, 1.14, ink)
  b.box(x, 0.46, z, w + 0.01, 0.33, d, 0x212e39)
  for (const side of [-1, 1]) {
    for (const dz of [-1.77, 1.77])
      b.beam(x + side * 1.01, 0.44, z + dz, x + side * 1.29, 0.44, z + dz, 0.87, ink, 0.87, '', true)
    lit(b, x + side * 0.85, 0.79, z + 2.96, 0.29, 0.26, 0.1, 0xff4433)
    lit(b, x + side * 0.72, 0.85, z - 2.97, 0.59, 0.22, 0.11, 0xf4ddbe)
    b.box(x + side * 0.55, 1.77, z + 2.92, 0.93, 0.87, 0.08, ink)
  }
  pool(x, z + 3.4, 3.8, 5, 0xff5d46)
}
function crane(b, x, z) {
  const yellow = 0xac6235
  for (const i of [-1, 1]) {
    b.beam(x + i * 7, 0, z, x + i * 4, 29, z, 0.96, yellow)
    b.beam(x + i * 7, 0, z, x - i * 4, 16, z, 0.44, yellow)
    b.beam(x, 34, z, x + i * 17, 25, z, 0.13, metal)
    lit(b, x + i * 13, 23.5, z, 1.7, 0.3, 1.4, amber)
  }
  b.box(x, 28, z, 1, 13, 1, yellow)
  b.box(x, 24.27, z, 39, 1.67, 3, yellow)
  b.box(x - 13, 25.9, z, 4.67, 2.05, 3, metal)
  b.box(x + 3, 22.64, z, 3, 2.45, 3, ink)
  b.box(x + 3, 23, z, 3.03, 1.2, 3.02, 0x416174)
  lit(b, x, 34.65, z, 0.35, 0.21, 0.35, 0xff3311)
}
function road(b, x, z, port, pool) {
  const { box, pipe, beam } = b
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const n = (12 + i * 11) * sign
      if (port ? Math.abs(z + n) > 2 : Math.abs(z + n) > 17) box(x, 0.013, z + n, 0.14, 0.012, 4, 0xb4b5ac)
      if (port ? Math.abs(x + n) > 17 : Math.abs(x + n) > 2) box(x + n, 0.014, z, 4, 0.013, 0.14, 0xb4b5ac)
    }
    if ((x + z) % 140 === 0)
      for (let k = -4; k <= 4; k++) {
        box(x + k * 1.15, 0.016, z + sign * 7, 0.56, 0.01, 4, 0xabafa9)
        box(x + sign * 7, 0.017, z + k * 1.15, 4, 0.012, 0.56, 0xabafa9)
      }
    const u = x + sign * 8.6,
      v = z - sign * 8.6
    pipe(u, 3.78, v, 0.13, 7.56, 0x344354)
    beam(u, 7.53, v, u - sign * 2, 7.8, v, 0.15, metal)
    lit(b, u - sign * 2, 7.78, v, 1.45, 0.14, 0.46, port ? amber : cyan)
    pool(u - sign * 2, v, 9, 16, port ? amber : cyan)
  }
}
function landmark(b, { x, z, w, d, h, kind }, port) {
  const { box, beam, pipe } = b
  if (kind === 'pavilion') {
    box(x, 2.5, z, w, 5, d, 0x56352e)
    for (const i of [-1, 1]) {
      box(x, 2.6, z + (i * d) / 2, w - 0.3, 3, 0.18, 0x9c7450)
      for (let j = -5; j <= 5; j++) {
        box(x + j * 1.1, 2.5, z + (i * d) / 2, 0.12, 5, 0.24, ink)
        lit(b, x + j * 1.1, 3.98, z + i * (d / 2 + 0.24), 0.4, 0.74, 0.36, 0xff8d48)
      }
      box(x, 5.63, z + i * 2.88, w + 3, 0.52, 6.4, 0x152436, 0, i * 0.32)
      for (let j = -7; j <= 7; j++) box(x + j, 5.84, z + i * 2.97, 0.13, 0.21, 6.38, 0x405261, 0, i * 0.32)
    }
    box(x, 6.81, z, w + 3.46, 0.39, 0.61, metal)
  } else if (kind === 'water' && port) {
    box(x, -2.16, z, w, 0.18, d, 0x235572)
    box(x, -1, z + d / 2, w, 2, 0.22, 0x445464)
    box(x + w / 2, -1, z, 0.22, 2, d, 0x445464)
  } else if (kind === 'water') {
    box(x, 0.014, z, w, 0.014, d, 0x165270)
    for (let i = 1; i < d; i += 2.23) box(x, 0.024, z - d * 0.5 + i, w * 0.98, 0.012, 0.075, 0x386980)
  } else if (kind === 'rail') {
    box(x, 0.014, z, w, 0.014, d, 0x383d42)
    for (let i = -12; i <= 12; i += 8) {
      for (const dx of [-0.72, 0.72]) box(x + i + dx, 0.08, z, 0.12, 0.12, d, 0xadb4bd)
      for (let dz = -d / 2; dz < d / 2; dz += 1.55) box(x + i, 0.043, z + dz, 2.6, 0.062, 0.28, 0x523830)
    }
  } else if (kind === 'fence') {
    box(x, 1.23, z, w, 0.17, d, metal)
    box(x, 0.64, z, w, 0.08, d, metal)
    const n = Math.ceil(Math.max(w, d) / 5)
    for (let i = 0; i <= n; i++) {
      const u = x + (w > d ? w : 0) * (i / n - 0.5),
        v = z + (w > d ? 0 : d) * (i / n - 0.5)
      pipe(u, 0.64, v, 0.14, 1.3, metal)
      if (i % 3 === 0) lit(b, u, 1.38, v, 0.31, 0.16, 0.31, port ? amber : cyan)
    }
  } else if (kind === 'terminal') {
    box(x, h / 2, z, w, h, d, metal)
    box(x, 1.15, z, w - 0.19, 0.7, d + 0.03, ink)
    for (let i = -2; i < 3; i++) lit(b, x, 0.96 + i * 0.11, z, 0.58, 0.024, d + 0.042, cyan)
    lit(b, x, 1.72, z, w, 0.12, d, amber)
  } else if (kind === 'stop') {
    box(x, h / 2, z, w, h, d, 0x787777)
    for (let i = -2; i < 3; i++) box(x + i, h * 0.59, z, 0.36, 0.91, d + 0.02, 0x382c18, 0, 0, -0.52)
  } else box(x, h / 2, z, w, h, d, metal)
}

function avenue(b, x, z, a, w = 14) {
  const dx = Math.cos(a),
    dz = -Math.sin(a)
  for (const k of [-1, 1]) b.pipe(x + k * dx * w * 0.5, 2.87, z + k * dz * w * 0.5, 0.21, 5.74, metal)
  b.box(x, 5.68, z, w + 0.25, 2.13, 0.37, ink, a)
  for (const ang of [a, a + Math.PI])
    b.wall(x + 0.2 * Math.sin(ang), 5.68, z + 0.2 * Math.cos(ang), w, 2, ang, 0xffffff, 'labels', 1, 1, 0, 0)
  lit(b, x, 4.6, z, w, 0.08, 0.36, cyan, a)
}
// A covered exchange in Kiri, an overhead freight scanner at Shio.
// The canopies hang from the sign supports and leave all four approaches open.
function checkpoint(b, point, port) {
  const { x, z, code } = point
  const medical = 'HC'.includes(code) || (!port && code === 'T')
  const roof = medical ? 0x477474 : 0x9d6735
  if ('YVNZ'.includes(code)) return
  const { box, beam } = b
  for (const i of [-1, 1]) {
    const u = x + i * 7
    box(u, 2, z - 1.6, 0.46, 4, 0.46, metal)
    for (let j = 0; j < 4; j++) lit(b, u, 0.53 + j * 0.48, z - 1.6, 0.47, 0.16, 0.47, medical ? cyan : amber)
    for (const side of [-1, 1]) {
      const depth = z - 1.6 + side * 2.99
      beam(u, 2.77, z - 1.6, u, 4.06, depth, 0.14, metal)
      beam(u, 4.07, depth, x, 4.44, depth, 0.17, metal)
      box(x + i * 3.5, 4.34, depth - side * 1.52, 7.36, 0.137, 3.43, roof, 0, 0, -i * 0.054)
      lit(b, x + i * 4.06, 4.04, depth, 0.98, 0.12, 0.19, medical ? 0xe4f2ff : amber)
    }
    if (medical) {
      box(u, 3.32, z - 1.6, 1.58, 1.55, 0.61, 0x1e4352)
      lit(b, u, 3.32, z - 1.6, 1.18, 0.37, 0.67, 0x8affda)
      lit(b, u, 3.32, z - 1.6, 0.37, 1.18, 0.67, 0x8affda)
    } else {
      for (let j = 0; j < 7; j++)
        box(x + i * 5.8, 0.031, z + j * 1.21 - 4.2, 1.55, 0.014, 0.45, 0xfab442, i * 0.43)
      box(x + i * 3.8, 3.59, z - 0.35, 0.73, 0.68, 1.39, metal)
      lit(b, x + i * 3.8, 3.46, z + 0.37, 0.32, 0.13, 0.06, 0xff4340)
    }
  }
}
function signs(root, mat, layout) {
  const lights = []
  for (const point of Object.values(layout.posts)) {
    const { x, z, code, name } = point
    const label = paint(768, 128, (c) => {
      c.fillStyle = '#061728'
      c.fillRect(0, 0, 768, 128)
      c.strokeStyle = code === 'V' ? '#ff8b67' : '#61e4d9'
      c.lineWidth = 7
      c.strokeRect(4, 4, 760, 120)
      c.fillStyle = c.strokeStyle
      c.fillRect(12, 12, 116, 104)
      c.textBaseline = 'middle'
      c.textAlign = 'center'
      c.font = '900 96px sans-serif'
      c.fillStyle = '#092238'
      c.fillText(code, 69, 68)
      c.fillStyle = '#ffffff'
      c.font = '700 63px sans-serif'
      c.fillText(
        code === 'Y' ? (layout.port ? 'QUAI FRET    >    J' : 'H    <    REFUGE') : name.toUpperCase(),
        445,
        68,
        580,
      )
    })
    const b = batch(root, { ...mat, labels: label })
    checkpoint(b, point, layout.port)
    if (code === 'Y' && layout.port) avenue(b, x - 18, z, Math.PI / 2)
    else if (layout.port && 'VN'.includes(code)) avenue(b, x - 1.6, z, Math.PI / 2)
    else avenue(b, x, z + (code === 'Y' ? -18 : code === 'Z' ? 13 : -1.6), 0)
    b.flush()
    const pulse = new T.Mesh(
      new T.CylinderGeometry(0.15, 0.16, 5.4, 8),
      new T.MeshBasicMaterial({ color: 0x61e4d9 }),
    )
    pulse.position.set(x, 9.43, z + (code === 'Y' ? -18 : code === 'Z' ? 13 : -1.6))
    if (code === 'Y' && layout.port) pulse.position.set(x - 18, 9.43, z)
    if (layout.port && 'VN'.includes(code)) pulse.position.set(x - 1.6, 9.43, z)
    root.add(pulse)
    lights.push({ pulse, point })
  }
  return lights
}

function surface(root, port, rnd) {
  const asphalt = paint(512, 512, (c) => {
    c.fillStyle = '#353941'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 58000; i++) {
      c.fillStyle = rnd() > 0.35 ? '#8795a930' : '#09141b90'
      c.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 3, 1)
    }
    for (let i = 0; i < 5; i++) {
      c.fillStyle = '#08152252'
      c.fillRect(rnd() * 512, 0, 1.4, 512)
    }
  })
  const mat = new T.MeshStandardMaterial({
    map: asphalt,
    bumpMap: asphalt,
    bumpScale: 0.036,
    roughness: 0.36,
    metalness: 0.18,
  })
  function plate(x, z, w, d) {
    const geo = new T.PlaneGeometry(w, d)
    const uv = geo.attributes.uv
    for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * w) / 13, (uv.getY(i) * d) / 13)
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(x, 0, z)
    mesh.rotation.x = -Math.PI / 2
    root.add(mesh)
  }
  if (!port) plate(0, 0, 1120, 1120)
  else {
    plate(70, 0, 980, 1120)
    plate(-490, 32, 140, 1056)
  }
}
function reflected(root, spots, rnd) {
  const texture = paint(128, 256, (c) => {
    for (let i = 0; i < 5900; i++) {
      const u = rnd() - 0.5,
        v = rnd() - 0.5,
        f = Math.max(0, 1 - 4 * (u * u + v * v))
      c.fillStyle = 'rgba(255,255,255,' + 0.32 * f * f + ')'
      c.fillRect(60 + u * 128, 128 + v * 256, 2 + rnd() * 10, rnd() * 2.2)
    }
  })
  const mat = new T.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity: 0.61,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, spots.length)
  const tmp = new T.Object3D()
  tmp.rotation.x = -Math.PI / 2
  spots.forEach(([x, z, w, d, tint], i) => {
    tmp.position.set(x, 0.037, z)
    tmp.scale.set(w, d, 1)
    tmp.updateMatrix()
    mesh.setMatrixAt(i, tmp.matrix)
    mesh.setColorAt(i, new T.Color(tint))
  })
  root.add(mesh)
}
export function wardDistrict(root, mat, economy, route) {
  const layout = wardLayout(route)
  const { port, obstacles, posts } = layout
  const rnd = randomSource(port ? 704 : 283)
  surface(root, port, rnd)
  const rain = precipitation(root, economy, [{ x: 0, z: 0, w: 0, d: 0 }])
  const patches = new Map(),
    spots = []
  const pool = (x, z, w, d, tint) => {
    if (
      layout.water.some(
        (area) => Math.abs(x - area.x) * 2 <= w + area.w && Math.abs(z - area.z) * 2 <= d + area.d,
      )
    )
      return
    spots.push([x, z, w, d, tint])
  }
  const pavement = batch(root, mat)
  function tile(x, z) {
    const u = Math.floor(x / 140) * 140 + 70,
      v = Math.floor(z / 140) * 140 + 70,
      key = u + '/' + v
    if (!patches.has(key)) {
      const chunk = new T.Group()
      root.add(chunk)
      patches.set(key, { x: u, z: v, chunk, b: batch(chunk, mat) })
    }
    return patches.get(key).b
  }
  for (const o of obstacles) {
    const b = tile(o.x, o.z)
    if (o.kind === 'tree') continue
    if (o.kind === 'shop' || o.kind === 'hangar') tower(b, o, pool)
    else if (o.kind === 'van') vehicle(b, o, pool)
    else if (o.kind === 'container') container(b, o)
    else landmark(o.kind === 'pavilion' || o.kind === 'stop' ? b : pavement, o, port)
  }
  if (layout.gardens.length) {
    planeTrees(
      root,
      {
        box: (x, y, z, ...args) => tile(x, z).box(x, y, z, ...args),
        beam: (x, y, z, ...args) => tile(x, z).beam(x, y, z, ...args),
        pipe: (x, y, z, ...args) => tile(x, z).pipe(x, y, z, ...args),
      },
      rnd,
      obstacles.filter((o) => o.kind === 'tree'),
    )
    for (const { x, z } of layout.gardens) {
      pavement.box(x, 0.005, z, 52, 0.01, 52, 0x344337)
      for (const i of [-1, 1]) {
        pavement.box(x, 0.013, z + i * 15, 4, 0.015, 22, 0x8c8275)
        for (let j = -1; j < 2; j++) lit(pavement, x + j * 5.5, 0.039, z + i * 10, 0.46, 0.017, 0.46, amber)
      }
    }
  }
  for (let x = 70 - extent; x < extent; x += 70)
    for (let z = 70 - extent; z < extent; z += 70) {
      if (port && x < -420 && z === -490) continue
      if ((port ? x : z) === 0 && !layout.crossings.includes(port ? z : x)) continue
      const b = tile(x, z)
      road(b, x, z, port, pool)
      if (port && x !== 0 && x % 140 === 0 && z % 210 === 0) crane(b, x + 35, z + 35)
    }
  for (const k of layout.crossings) {
    if (port) crane(pavement, 0, k + 10.78)
    else
      for (const i of [-1, 1]) {
        const x = k + i * 9.78
        for (const z of [-17, 17]) pavement.box(x, 4.46, z, 0.68, 9, 0.69, 0x697584)
        for (let j = 0; j < 20; j++) {
          const arc = (n) => 8.9 - 5.3 * Math.sin((n * Math.PI) / 20)
          const z = -17 + 1.7 * j
          pavement.beam(x, arc(j), z, x, arc(j + 1), z + 1.7, 0.24, 0x98b1c8)
          pavement.pipe(x, arc(j) * 0.5, z, 0.084, arc(j), metal)
          lit(pavement, x, arc(j) + 0.14, z, 0.17, 0.1, 0.17, cyan)
        }
      }
  }
  const { x, z } = posts.Z
  if (port) {
    for (const i of [-1, 1]) {
      crane(pavement, x + i * 48, z - 4)
      for (let j = 0; j < 9; j++) {
        const u = x + i * (9 + 6 * j)
        pavement.pipe(u, 0.54, z - 5.3, 0.29, 1.08, metal)
        lit(pavement, u, 1.12, z - 5.3, 0.34, 0.15, 0.34, amber)
      }
    }
  }
  for (let i = 0; i < 48; i++) {
    const a = (2 * Math.PI * i) / 48
    lit(pavement, x + 5.5 * Math.sin(a), 0.045, z + 5.5 * Math.cos(a), 0.58, 0.024, 0.18, 0x7affbb, a)
  }
  pavement.flush()
  for (const { b } of patches.values()) b.flush()
  reflected(root, spots, rnd)
  const lamps = signs(root, mat, layout)
  const hem = new T.HemisphereLight(port ? 0xc5d5eb : 0xbeebff, 0xa88470, 1.51)
  const moon = new T.DirectionalLight(0xb2d9ff, 1.7)
  const task = new T.PointLight(0x49ffdb, 103, 17, 1.71)
  moon.position.set(45, 76, -30)
  root.add(hem, moon, task)
  const evac = port ? rescueBoat(root, mat, posts.Z) : rescue(root, mat)
  return (g) => {
    const goal = wardTarget(g)
    const open = wardChoices(g)
    for (const { chunk, x, z } of patches.values()) {
      chunk.visible = Math.abs(g.player.x - x) < 254 && Math.abs(g.player.z - z) < 254
    }
    rain(g.time, 0.84, true, 0.49)
    task.position.set(goal.x, 3.8, goal.z + 0.4)
    task.intensity = 108 + 31 * Math.cos(g.time * 3)
    const alarm = g.tokyo.ward.pass === 'V' && goal === posts.T
    task.color.setHex(alarm ? 0xff6524 : goal === posts.Z ? 0xd4e7ed : 0x49ffdb)
    for (const { pulse, point } of lamps) {
      pulse.material.color.setHex(point === goal ? 0xffbe53 : open.includes(point) ? 0x63ffe4 : 0x505664)
      pulse.scale.y = point === goal ? 0.86 + 0.14 * Math.cos(g.time * 4) : 0.48
    }
    evac(g.time, g.extraction)
  }
}
