import * as T from 'three'
import { approaches, deckPoint } from './earth-cycle.mjs'
import { batch } from './world-batch.mjs'
import { sign } from './paris-street.mjs'
import { randomSource, paint } from './world-art.mjs'
import { route, stops, panel as stationPanel } from './earth-trail.mjs'

// A clipped park / canal can extend well past the current column. Keep
// its exact intersections with the two edges before triangulating it.
function clip(points, axis, fence, sign) {
  const out = []
  let a = points.at(-1)
  for (const p of points) {
    const from = (a[axis] - fence) * sign >= 0,
      to = (p[axis] - fence) * sign >= 0
    if (from !== to) {
      const t = (fence - a[axis]) / (p[axis] - a[axis])
      out.push([a[0] + (p[0] - a[0]) * t, a[1] + (p[1] - a[1]) * t])
    }
    if (to) out.push(p)
    a = p
  }
  return out
}
function shoreline(b, data) {
  function sheet(row, y, color, key) {
    const pts = clip(clip(clip(clip(row, 0, data.left, 1), 0, data.right, -1), 1, -315, 1), 1, 315, -1)
    if (pts.length < 3) return
    const ring = pts.map(([x, z]) => new T.Vector2(x, z))
    for (const tri of T.ShapeUtils.triangulateShape(ring, [])) {
      const [a, c, d] = tri.map((i) => [ring[i].x, y, ring[i].y])
      b.quad([a, d, c, c], color, key, 4, 4)
    }
  }
  for (const [, pts] of data.green) sheet(pts, 0.004, 0x84934a, 'rough')
  for (const [, pts] of data.water) sheet(pts, 0.011, 0x345962, '')
  for (const [w, line] of approaches(data.bridges, 'deck')) {
    const [[x, z], [u, v]] = line
    const len = Math.hypot(u - x, v - z)
    if (len < 2) continue
    for (const side of [-1, 1]) {
      const dx = (-(v - z) * side * w) / (2 * len),
        dz = ((u - x) * side * w) / (2 * len)
      for (const h of [0.14, 0.59, 1.04]) b.beam(x + dx, h, z + dz, u + dx, h, v + dz, 0.066, 0x414843)
      const n = Math.ceil(len / 1.76)
      for (let j = 0; j <= n; j++)
        b.pipe(x + dx + ((u - x) * j) / n, 0.526, z + dz + ((v - z) * j) / n, 0.12, 1.05, 0x344447)
    }
  }
}

function directions(parent, textures, data, reverse) {
  const group = new T.Group()
  const b = batch(group, textures)
  const tone = reverse ? 0x64e6bb : 0xff9a41
  for (let i = 1; i < route.length; i++) {
    const p = route[i - 1],
      q = route[i]
    const n = Math.ceil(Math.hypot(p.x - q.x, p.z - q.z) / 8)
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n
      const x = p.x + (q.x - p.x) * t,
        z = p.z + (q.z - p.z) * t
      if (x < data.left || x >= data.right || deckPoint(x, z)) continue
      const yaw = Math.atan2(p.z - q.z, q.x - p.x) + (reverse ? Math.PI : 0)
      for (const s of [-1, 1]) {
        const a = yaw + s * 0.67
        for (const y of [0.059, 0.071]) {
          b.box(
            x - 0.276 * Math.cos(a),
            y,
            z + 0.276 * Math.sin(a),
            0.73,
            0.012,
            y < 0.065 ? 0.24 : 0.103,
            y < 0.065 ? 0x493b32 : tone,
            a,
            0,
            0,
            'lit',
          )
        }
      }
    }
  }
  b.flush()
  parent.add(group)
  return group
}

// The last three stops have no shopfront skyline. A canvas field post
// and a tapered relay mast make the far end legible from either side.
function aidPost(b, x, z) {
  const iron = 0x424e47
  for (const s of [-1, 1]) {
    const pitch = Math.atan2(0.78, 2.52)
    b.box(x, 4.24, z + s * 1.26, 5.6, 0.096, 2.72, 0xbe713f, 0, pitch * s, 0, 'rough')
    b.box(x, 3.77, z + s * 2.52, 5.6, 0.27, 0.12, 0xd99054)
    b.box(x, 3.77, z + s * 2.58, 5.6, 0.062, 0.025, 0xf5ebca)
    b.box(x, 3.84, z + s * 1.93, 2.47, 0.07, 0.11, 0xf3cb8e, 0, 0, 0, 'lit')
    for (const n of [-1, 1]) {
      const X = x + n * 2.57,
        Z = z + s * 2.43
      b.pipe(X, 1.94, Z, 0.09, 3.88, iron)
      b.pipe(X, 0.15, Z, 0.21, 0.3, iron)
      b.beam(X, 3.79, Z, X, 4.61, z, 0.09, iron)
      b.beam(X, 2.85, Z, X - n * 0.68, 3.51, Z, 0.072, iron)
      b.beam(X, 2.85, Z, X, 3.69, Z - s * 0.75, 0.072, iron)
    }
  }
}

function antenna(b, x, z) {
  const leg = (id, y) => {
    const a = (id * Math.PI) / 2 + 0.24
    const radius = 1.6 - y * 0.052
    return [x + radius * Math.cos(a), y, z + radius * Math.sin(a)]
  }
  for (let k = 0; k < 12; k++) {
    const y = k * 1.98
    const metal = k % 4 < 2 ? 0xd4cbbc : 0xaf482b
    for (let i = 0; i < 4; i++) {
      const a = leg(i, y),
        c = leg(i + 1, y),
        p = leg(i, y + 1.98),
        q = leg(i + 1, y + 1.98)
      b.beam(...a, ...p, 0.143, metal)
      b.beam(...p, ...q, 0.11, metal)
      b.beam(...a, ...q, 0.073, metal)
      b.beam(...c, ...p, 0.073, metal)
      if (!k) b.box(a[0], 0.25, a[2], 0.54, 0.5, 0.54, 0x939187)
    }
    if (k === 6 || k === 9) {
      b.box(x, y, z, 3.33, 0.16, 3.33, 0x5e655d)
      for (const s of [-1, 1]) {
        b.box(x + 1.47 * s, y + 1.15, z, 0.26, 2.39, 0.53, 0xbcbcb3)
        b.box(x, y + 1.15, z + 1.47 * s, 0.53, 2.39, 0.26, 0xcdccc5)
      }
    }
  }
  b.pipe(x, 25, z, 0.13, 2.5, 0xdad7ca)
  b.pipe(x, 26.42, z, 0.37, 0.45, 0xff3f18, 'lit')
}

export function relayStands(parent, b, textures) {
  const lights = []
  for (const [i, p] of stops.entries()) {
    const { z, code } = p,
      { x, z: Z } = stationPanel(i)
    const panel = i ? p.name.toUpperCase() : 'TRAVERSÉE'
    if (i === 3) aidPost(b, x, Z)
    if (i === 5) antenna(b, x - 3.6, Z - 1.42)
    const sub = i === 0 ? 'OUEST  /  5,2 km' : i === 5 ? 'RETOUR  /  T0' : i + ' km  /  JOURNAL'
    b.pipe(x, 2.52, Z, 0.068, 5.04, 0x2d3b39)
    b.box(x, 0.74, Z, 0.77, 1.48, 0.57, 0x566664, 0, 0, 0, 'steel')
    b.box(x, 1.13, Z, 0.65, 0.29, 0.585, 0x71d2c8, 0, 0, 0, 'lit')
    for (const s of [-1, 1]) {
      b.box(x + s * 0.392, 0.94, Z, 0.032, 0.87, 0.45, 0x20332e)
      b.box(x + s * 0.417, 1.16, Z, 0.031, 0.26, 0.38, 0x8be4c6, 0, 0, 0, 'lit')
      for (let j = 0; j < 4; j++) b.box(x + s * 0.421, 0.61 + j * 0.063, Z, 0.04, 0.027, 0.29, 0x616d66)
    }
    b.box(x, 3.28, Z, 0.32, 0.2, 3.96, 0x303636, i ? 0 : Math.PI * 0.5)
    for (const s of [-1, 1]) {
      if (i) sign(parent, x + 0.166 * s, 3.28, Z, (s * Math.PI) / 2, 3.96, panel, code, '#204959', sub)
      b.box(x, 4.32 + s * 0.17, Z, 1.09 + s * 0.36, 0.06, 0.076, 0xd1cdc1)
      if (!i) sign(parent, x, 3.28, Z + s * 0.19, s > 0 ? 0 : Math.PI, 4, panel, code, '#204959', sub)
    }
    const lamp = new T.Sprite(
      new T.SpriteMaterial({
        map: textures.flare,
        color: 0xff842f,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    lamp.position.set(x, 5.05, Z)
    parent.add(lamp)
    lights.push(lamp)
    for (let k = 0; k < 32; k++) {
      const a = (k * Math.PI) / 16
      b.box(p.x + 2 * Math.cos(a), 0.055, z - 2 * Math.sin(a), 0.124, 0.02, 0.28, 0xff963a, a, 0, 0, 'lit')
    }
  }
  return (t) =>
    lights.forEach((lamp, i) => {
      const on = !t?.done && i === (t?.index ?? 0)
      lamp.scale.setScalar(on ? 6.6 : 2.5)
      lamp.material.color.setHex(on ? 0xff9635 : 0x73ffbf)
    })
}

function retire(obj) {
  obj.removeFromParent()
  obj.traverse((child) => {
    child.geometry?.dispose()
    if (child.userData.ownMap) child.material.map?.dispose()
    child.material?.dispose()
    if (child.isInstancedMesh) child.dispose()
  })
}

// Keep GPU objects for the camera's local horizon only. Ground and trim
// share material maps with the next column, so retire geometry, never maps.
export function streamDistrict(parent, map, textures, sun, build) {
  const active = new Map()
  const leaves = foliage()
  const { stream } = map
  let centre = Infinity
  return (g) => {
    const x = g.phase === 'earth' ? g.player.x : 0
    const reverse = g.earth?.trail?.leg === 'retour'
    const wanted = stream.nearby(x)
    for (const [id, entry] of active)
      if (!wanted.includes(id)) {
        retire(entry.group)
        active.delete(id)
      }
    for (const id of wanted) {
      if (!active.has(id)) {
        const column = stream.at(id)
        const group = new T.Group()
        group.name = 'utrecht-' + id
        const update = build(group, column)
        const b = batch(group, textures)
        shoreline(b, column)
        vegetation(group, b, column, map, leaves)
        for (let k = column.left; k < column.right; k += 8) {
          const w = Math.min(8, column.right - k)
          for (const s of [-1, 1]) {
            b.box(k + w / 2, 0.67, s * map.r, w, 1.34, 0.4, 0x978568, 0, 0, 0, 'rough')
            b.box(k + w / 2, 1.16, s * map.r, w, 0.21, 0.45, 0xf5c080, 0, 0, 0, 'caution')
          }
        }
        b.flush()
        const out = directions(group, textures, column, false)
        const back = directions(group, textures, column, true)
        // Three multiplies each instance by the float view matrix on
        // the GPU. Shift the batch pivot in double precision first.
        const origin = 0.5 * (column.left + column.right)
        group.traverse((o) => {
          // Une enseigne a déjà son propre pivot : seuls les lots se décalent.
          if (!o.isMesh) return
          if (o.position.x) {
            o.userData.ownMap = true
            return
          }
          if (o.isInstancedMesh) {
            const a = o.instanceMatrix.array
            for (let i = 12; i < a.length; i += 16) a[i] -= origin
            o.boundingSphere = null
          } else o.geometry.translate(-origin, 0, 0)
          o.position.x += origin
        })
        parent.add(group)
        active.set(id, { group, out, back, update })
        sun.shadow.needsUpdate = true
      }
      const entry = active.get(id)
      entry.update(g)
      entry.out.visible = !reverse && !g.earth?.trail?.done
      entry.back.visible = reverse
    }
    if (Math.abs(x - centre) > 91) {
      centre = x
      sun.position.x = x - 180
      sun.target.position.x = x
      sun.target.updateMatrixWorld()
      sun.shadow.needsUpdate = true
    }
  }
}

function foliage() {
  const rand = randomSource(5621)
  return paint(256, 256, (c) => {
    for (let i = 0; i < 158; i++) {
      const a = rand() * 6.28,
        r = Math.sqrt(rand())
      const x = 126 + Math.sin(a) * 97 * r,
        y = 129 + Math.cos(a) * 102 * r
      for (let j = 0; j < 24; j++) {
        c.fillStyle = (
          rand() > y / 236 ? ['#708348', '#8c8d4a', '#5b6433'] : ['#454d29', '#4b5c3c', '#333d29']
        )[j % 3]
        c.beginPath()
        c.ellipse(
          x + rand() * 39 - 19,
          y + rand() * 34 - 17,
          rand() * 8 + 2,
          rand() * 5 + 2,
          rand() * Math.PI,
          0,
          2 * Math.PI,
        )
        c.fill()
      }
    }
  })
}

function vegetation(group, b, column, map, leaves) {
  const random = randomSource(column.left)
  const plants = []
  const matrix = new T.Object3D()
  const open = (x, z) => {
    if (map.solid(x, z, 0.65)) return false
    if (route.some((p) => Math.abs(p.x - x) < 5 && Math.abs(p.z - z) < 5)) return false
    return !column.roads.some(([w, [[u, v], [p, q]]]) => {
      const dx = p - u,
        dz = q - v,
        t = Math.max(0, Math.min(1, ((x - u) * dx + (z - v) * dz) / (dx * dx + dz * dz)))
      return Math.hypot(u + dx * t - x, v + dz * t - z) < w / 2 + 1
    })
  }
  const scatter = (x, z, h) => {
    b.pipe(x, h * 0.46, z, 0.18 + h * 0.033, h, 0x594634)
    for (let i = 0; i < 3; i++) {
      const a = i * 2.39,
        x1 = x + Math.sin(a) * h * 0.24,
        z1 = z + Math.cos(a) * h * 0.24
      const high = h * (0.98 + random() * 0.32)
      b.beam(x, h * 0.65, z, x1, high, z1, 0.12, 0x574635)
      plants.push({ x: x1, z: z1, h: high, w: h * (0.66 + random() * 0.22), a })
    }
  }
  if (column.left < -2510) {
    // Windbreaks and the banks of the canal, away from the mapped paths.
    for (let i = 0; i < 132; i++) {
      const x = column.left + random() * (column.right - column.left),
        z = (random() - 0.5) * 480
      if (open(x, z)) scatter(x, z, 3.52 + random() * 5.33)
    }
  }
  for (const [, pts] of column.green) {
    for (let i = 0; i < pts.length; i += 3) {
      const [x, z] = pts[i]
      if (x < column.left || x > column.right || Math.abs(z) >= 241 || !open(x, z)) continue
      scatter(x, z, 3.47 + random() * 3.92)
    }
  }
  if (!plants.length) return
  const mesh = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshLambertMaterial({ map: leaves, alphaTest: 0.47, side: T.DoubleSide }),
    plants.length * 2,
  )
  let k = 0
  for (const { x, z, h, w, a } of plants)
    for (let j = 0; j < 2; j++) {
      matrix.position.set(x, h, z)
      matrix.scale.set(w, w, 1)
      matrix.rotation.set(j * 0.43, a + j * Math.PI * 0.5, 0)
      matrix.updateMatrix()
      mesh.setMatrixAt(k++, matrix.matrix)
    }
  mesh.castShadow = mesh.receiveShadow = true
  group.add(mesh)
}
