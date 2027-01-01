import * as T from 'three'
import { batch } from './world-batch.mjs'
import { randomSource } from './world-art.mjs'
import { terrain } from './earth-altitude.mjs'
import { marine, quayDistance } from './earth-coast.mjs'

// Only the central atlas participates in collision and navigation. Each outer
// tile has one stable silhouette. The roof furniture and tree trunks fade into
// the fog before the renderer drops the tile. Use local coordinates for LOD
// selection so the same geometry also works on the moving cabin backdrop.
export function horizon(parent, textures, key, map, economy) {
  const tiles = new Map(),
    random = randomSource(7193)
  const { r, west = -r, city } = map
  const park = key === 'berlin',
    dutch = key === 'utrecht',
    coast = key === 'monaco'
  const layer = new T.Group()
  layer.name = 'Horizon · ' + key
  parent.add(layer)
  if (!coast) {
    const floor = batch(layer, textures)
    const w = west - 1000,
      e = r + 1000,
      s = r + 1000
    floor.quad(
      [
        [w, -0.106, s],
        [e, -0.106, s],
        [e, -0.106, -s],
        [w, -0.106, -s],
      ],
      park ? 0x889453 : dutch ? 0x969465 : 0xc2bdb3,
      'rough',
      (e - w) / 7,
      (2 * s) / 7,
    )
    floor.flush()
  }
  function tile(x, z) {
    const i = Math.floor(x / 224),
      j = Math.floor(z / 224)
    const id = i + ':' + j
    if (!tiles.has(id)) {
      const lod = new T.LOD()
      lod.position.set(i * 224 + 112, 0, j * 224 + 112)
      const shell = new T.Group(),
        detail = new T.Group()
      // The buildings themselves never swap geometry. Only their small parts
      // belong to the distance switch, avoiding an outline jump on descent.
      const cluster = new T.Group()
      cluster.add(shell, lod)
      detail.position.copy(lod.position).negate()
      lod.addLevel(detail, 0)
      lod.addLevel(new T.Group(), economy ? 278 : 402, 0.13)
      const outer = new T.LOD()
      outer.position.copy(lod.position)
      cluster.position.copy(lod.position).negate()
      outer.addLevel(cluster, 0)
      outer.addLevel(new T.Group(), 1030, 0.04)
      layer.add(outer)
      tiles.set(id, { shell: batch(shell, textures), detail: batch(detail, textures) })
    }
    return tiles.get(id)
  }
  const palette = coast ? [0xf5dfc2, 0xdfd5c6, 0xcac0ad] : [0xd7d3c7, 0xc4bfb8, 0xe3e4e6]
  function building(x, z, w, d, yaw, h) {
    if (coast && (marine(x, z) || quayDistance(x, z) < Math.min(18, Math.max(w, d) * 0.51))) return
    const base = coast ? terrain(x, z) : 0,
      foundation = coast ? 17 : 0.24
    const { shell, detail } = tile(x, z)
    shell.box(
      x,
      base + (h - foundation) * 0.5,
      z,
      w,
      h + foundation,
      d,
      palette[Math.floor(3 * random())],
      yaw,
      0,
      0,
      'skyline',
    )
    detail.box(x, base + h + 0.08, z, w + 0.33, 0.42, d + 0.33, 0x73726e, yaw)
    if (w > 7 && d > 8) {
      detail.box(x, base + h + 0.96, z, Math.min(w * 0.4, 5), 1.81, Math.min(d * 0.5, 4), 0x969a98, yaw)
      if (random() < 0.18) detail.pipe(x, base + h + 3.1, z, 0.16, 3.8, 0x525554)
    }
  }
  for (const [x, z, w, d, a, n] of city?.skyline ?? [])
    building(x, z, w, d, a / 100, n ? Math.min(n * 3.1 + 1, 85) : 7 + random() * 17)
  const trees = []
  function canopy(x, z) {
    const h = 7 + random() * 10
    trees.push([x, z, h, random()])
    tile(x, z).detail.pipe(x, h * 0.27, z, 0.31, h * 0.56, 0x4c4231)
  }
  const space = park ? 22 : dutch ? 36 : 43
  for (let i = west - 820; i < r + 820; i += space)
    for (let j = -r - 820; j < r + 820; j += space) {
      const x = i + random() * 12,
        z = j + random() * 12
      const dist = Math.max(west - x, x - r, Math.abs(z) - r)
      if (dist < (city?.skyline ? 365 : park ? 9 : dutch ? 86 : 29)) continue
      if (park && dist < 315) {
        if (Math.min(Math.abs(z), Math.abs(x - 0.47 * z)) > 12) {
          canopy(x, z)
          canopy(x + 6, z + 8)
        }
        continue
      }
      if (dutch && x < -2200 && random() < 0.72) {
        if (random() < 0.7) canopy(x, z)
        continue
      }
      const h = dutch
        ? 7 + random() * 8
        : park
          ? 12 + random() * 11
          : 10 + random() * (key === 'tokyo' ? 72 : 34)
      building(x, z, 11 + random() * 15, 13 + random() * 13, random() * 0.2, h)
    }
  if (park) {
    const roads = batch(layer, textures)
    for (const angle of [0, -Math.atan2(1, 0.47)])
      for (const sign of [-1, 1]) {
        const x = Math.cos(angle) * sign * 305,
          z = -Math.sin(angle) * sign * 305
        roads.box(x, -0.06, z, 350, 0.11, 17, 0x665f55, angle, 0, 0, 'rough')
      }
    roads.flush()
  }
  if (trees.length) {
    const canopy = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 0),
      new T.MeshLambertMaterial({ flatShading: true }),
      trees.length,
    )
    const a = new T.Object3D()
    trees.forEach(([x, z, h, spin], i) => {
      a.position.set(x, h * 0.7, z)
      a.scale.set(4 + spin * 2, h * 0.46, 5.4)
      a.rotation.set(spin, spin * 6, 0.16)
      a.updateMatrix()
      canopy.setMatrixAt(i, a.matrix)
      canopy.setColorAt(i, new T.Color(spin < 0.5 ? 0x445033 : 0x627048))
    })
    layer.add(canopy)
  }
  for (const { shell, detail } of tiles.values()) {
    shell.flush()
    detail.flush()
  }
  layer.traverse((child) => {
    child.castShadow = false
    child.receiveShadow = false
  })
  return layer
}
