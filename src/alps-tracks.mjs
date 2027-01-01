import * as T from 'three'
import { grade, bridges, shelters, chalets, cable, heli, fires, obstacles } from './alps-layout.mjs'

// Footprints and particles use the same roof outline, including the metre
// of projecting eaves on either side of the ridge. See roof() in alps-art.
const pitched = ({ x, z, w = 18, d = 16, h = 4.4 }) => ({
  x,
  z,
  halfX: w * 0.5 + 1.04,
  halfZ: d * 0.5 + 0.995,
  peak: grade(z) + h + 0.48 * w * 0.5 + 0.44,
  pitch: 0.48,
})
const roofs = [
  ...shelters.map(pitched),
  ...chalets.map(pitched),
  { x: cable.x, z: cable.z, halfX: 7.06, halfZ: 5.345, peak: grade(cable.z) + 5.64, pitch: 0 },
]

export function nearbyRoofs(x, z, list) {
  list.length = 0
  for (const r of roofs)
    if (Math.abs(x - r.x) <= 14 + r.halfX && Math.abs(z - r.z) <= 14 + r.halfZ) list.push(r)
  return list
}

export function snowfallFloor(x, z, list = roofs) {
  if (Math.abs(z) < 16) {
    for (const b of bridges) if (Math.abs(x - b) < (b ? 3.8 : 4.8)) return grade(z)
    return -17.63
  }
  for (const r of list) {
    const u = Math.abs(x - r.x)
    if (u <= r.halfX && Math.abs(z - r.z) <= r.halfZ) return r.peak - r.pitch * u
  }
  return grade(z)
}

export function powderAt(x, z) {
  if (Math.abs(z) < 16.2 || Math.abs(x) > 103.8 || Math.abs(z) > 103.8 || snowfallFloor(x, z) > grade(z))
    return false
  if (Math.abs(x - heli.x) < 5.68 && Math.abs(z - heli.z) < 5.68) return false
  for (const f of fires) if ((x - f.x) ** 2 + (z - f.z) ** 2 < 1.6 ** 2) return false
  for (const b of obstacles)
    if (Math.abs(x - b.x) < b.w * 0.5 + 0.1 && Math.abs(z - b.z) < b.d * 0.5 + 0.1) return false
  return true
}

// One linear texture carries the shadow of the compressed snow, an
// irregular lifted lip and the height gradient for the tread's bump map.
function tread() {
  const w = 64,
    h = 128
  const data = new Uint8Array(w * h * 4)
  for (let row = 0; row < h; row++)
    for (let col = 0; col < w; col++) {
      const u = ((col + 0.5) / w) * 2 - 1,
        v = ((row + 0.5) / h) * 2 - 1
      const x = u + 0.118 * Math.exp(-((v + 0.13) ** 2) * 14)
      const toe = Math.hypot(x / 0.707, Math.max(0, Math.abs(v - 0.335) - 0.241) / 0.279)
      const heel = Math.hypot(x / 0.586, Math.max(0, Math.abs(v + 0.549) - 0.133) / 0.157)
      const gap = Math.min(toe, heel) - 1
      const grit = Math.sin(81 * x + Math.sin(174 * v)) * Math.sin(253 * v + 39 * x)
      const edge = gap + grit * 0.04
      const lug = Math.cos((v - 0.13 * Math.abs(x)) * 54) > 0.061
      const pressed = lug && Math.abs(x) > 0.066 && Math.abs(Math.abs(x) - 0.42) > 0.037
      const value = edge > 0.015 ? 239 : edge > -0.082 ? 49 : pressed ? 63 : 111
      const i = (row * w + col) * 4
      data[i] = value * 0.82 + grit * 9
      data[i + 1] = value * 0.93 + grit * 8
      data[i + 2] = value + grit * 9
      data[i + 3] = Math.min(1, Math.max(0, (0.193 - edge) * 7)) * 233
    }
  const map = new T.DataTexture(data, w, h)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.anisotropy = 4
  map.needsUpdate = true
  return map
}

// A single indexed mesh. Write positions only at touchdown and fade the
// existing vertices by cumulative snowfall, independent of render rate.
export function snowTracks(parent, economy) {
  const cap = economy ? 128 : 384
  const geo = new T.BufferGeometry()
  const attribute = (name, channels, dynamic = false) => {
    const a = new T.BufferAttribute(new Float32Array(cap * 4 * channels), channels)
    if (dynamic) a.setUsage(T.DynamicDrawUsage)
    geo.setAttribute(name, a)
    return a
  }
  const pos = attribute('position', 3, true),
    color = attribute('color', 4, true)
  const normal = attribute('normal', 3),
    uv = attribute('uv', 2)
  const indices = []
  for (let i = 0; i < cap * 4; i += 4) {
    indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3)
    for (let j = 0; j < 4; j++) normal.setY(i + j, 1)
  }
  geo.setIndex(indices)
  geo.setDrawRange(0, 0)
  const map = tread()
  const mesh = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      transparent: true,
      alphaTest: 0.008,
      depthWrite: false,
      vertexColors: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      map,
      bumpMap: map,
      bumpScale: 0.011,
      roughness: 0.97,
    }),
  )
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.name = 'Empreintes · Aiguille Blanche'
  parent.add(mesh)
  const centre = new T.Vector3(),
    birth = new Float64Array(cap)
  let cover = 0,
    next = 0,
    count = 0,
    then
  function update(g) {
    if (g.phase !== 'alps' || then == null || g.time < then) {
      geo.setDrawRange(0, 0)
      mesh.visible = false
      count = next = cover = 0
      then = g.phase === 'alps' ? g.time : undefined
      return
    }
    if (then === g.time) return
    cover += ((g.time - then) * (1 + 5 * g.alps.storm ** 2)) / 72
    then = g.time
    if (!count) return
    // Once the last print has filled, stop drawing and uploading entirely.
    if (cover - birth[(next + cap - 1) % cap] >= 1) {
      count = next = 0
      geo.setDrawRange(0, 0)
      mesh.visible = false
      return
    }
    for (let i = 0; i < count; i++) {
      const q = Math.max(0, 1 - (cover - birth[i]))
      const alpha = q * q * (3 - 2 * q)
      for (let j = 0; j < 4; j++) color.setW(i * 4 + j, alpha)
    }
    color.needsUpdate = true
  }
  update.footfall = (ankle, side, human) => {
    if (then == null) return
    ankle.updateWorldMatrix(true, false)
    const m = ankle.matrixWorld
    const { x, y, z } = centre.set(0, -0.114, -0.0675).applyMatrix4(m)
    if (Math.abs(y - grade(z)) > 0.064 || !powderAt(x, z)) return
    const e = m.elements
    const a = Math.atan2(e[8], e[10]),
      c = Math.cos(a),
      s = Math.sin(a)
    const w = 0.086 * Math.hypot(e[0], e[1], e[2]),
      h = 0.173 * Math.hypot(e[8], e[9], e[10])
    birth[next] = cover
    for (let j = 0; j < 4; j++) {
      const i = next * 4 + j,
        dx = j & 1 ? w : -w,
        dz = j >= 2 ? h : -h
      pos.setXYZ(i, x + dx * c + dz * s, grade(z) + 0.004, z - dx * s + dz * c)
      uv.setXY(i, side === 1 ? j & 1 : 1 - (j & 1), j < 2 ? 1 : 0)
      color.setXYZW(i, human ? 1 : 0.73, human ? 1 : 0.77, human ? 1 : 0.81, 1)
    }
    next = (next + 1) % cap
    count = Math.min(cap, count + 1)
    geo.setDrawRange(0, 6 * count)
    mesh.visible = true
    pos.needsUpdate = color.needsUpdate = uv.needsUpdate = true
  }
  return update
}
