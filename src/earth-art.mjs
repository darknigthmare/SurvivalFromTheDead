import * as T from 'three'
import { earthPosts } from './earth.mjs'
import { earthSpace, heightOf, site } from './earth-space.mjs'
import { batch } from './world-batch.mjs'
import { randomSource } from './world-art.mjs'

import { earthMaterials, streetFronts, tiergarten } from './earth-detail.mjs'
import { daylight } from './paris-river.mjs'
const paints = {
  nyc: [0x945b45, 0xc3ac98, 0xb37c64, 0xa58c7b],
  monaco: [0xe8c9a7, 0xf3ddc1, 0xcba37a, 0xe4c888],
  utrecht: [0x99553c, 0x966748, 0xcc986e, 0xb9947a],
  berlin: [0xb2aa99, 0xf1dfb3, 0x9d8b7c, 0xb0998e],
}
function build(parent, textures, key, economy) {
  textures = earthMaterials(textures, key)
  daylight(parent)
  const map = earthSpace(key),
    { city, r } = map,
    rand = randomSource(870),
    b = batch(parent, textures)
  const grass = key === 'berlin'
  const fronts = streetFronts(parent, b, map, key, economy)
  const sun = new T.DirectionalLight(key === 'monaco' ? 0xffdfa8 : 0xffe6c8, 3.8)
  sun.position.set(-180, 258, 263)
  sun.castShadow = true
  const sh = sun.shadow
  Object.assign(sh.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 870 })
  sh.camera.updateProjectionMatrix()
  sh.mapSize.setScalar(economy ? 1024 : 2048)
  sh.normalBias = 0.09
  sh.bias = -0.0002
  sh.autoUpdate = false
  sh.needsUpdate = true
  parent.add(sun, new T.HemisphereLight(0xdbecff, 0xd3b9a2, 2.14))
  b.quad(
    [
      [-400, 0, 400],
      [400, 0, 400],
      [400, 0, -400],
      [-400, 0, -400],
    ],
    grass ? 0x7d8243 : 0xfaf8f5,
    grass ? 'rough' : 'paving',
    148,
    148,
  )
  const roadLines = []
  for (const [w, line] of city.roads)
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        [u, v] = line[j],
        dx = u - x,
        dz = v - z,
        len = Math.hypot(dx, dz)
      if (len < 0.1) continue
      roadLines.push([x, z, u, v, w])
      const yaw = -Math.atan2(dz, dx),
        a = (x + u) / 2,
        c = (v + z) / 2
      b.box(a, 0.007, c, len + w * 0.46, 0.018, w + 1.5, 0xa8a399, yaw, 0, 0, 'rough')
      b.box(a, 0.017, c, len + w * 0.43, 0.018, w, w > 2 ? 0x454549 : 0x84827b, yaw, 0, 0, 'rough')
      if (w < 6) continue
      for (const s of [-1, 1]) {
        const side = s * (w / 2 + 0.1)
        if (len > 5)
          b.box(a - (side * dz) / len, 0.052, c + (side * dx) / len, len - 0.45, 0.098, 0.23, 0xbaafa2, yaw)
      }
      if (len > 5) {
        for (let d = 2; d < len - 2; d += 7)
          b.box(x + (dx * d) / len, 0.029, z + (dz * d) / len, 2.4, 0.007, 0.13, 0xcabea7, yaw)
        if (len > 14)
          for (let i = -2; i <= 2; i++)
            b.box(
              x + dx * 0.17 - (dz * 0.94 * i) / len,
              0.034,
              z + dz * 0.17 + (dx * 0.94 * i) / len,
              2.1,
              0.008,
              0.42,
              0xc3baa9,
              yaw,
            )
      }
      for (let d = 7; d < len; d += 32) {
        const X = x + (d * dx - w * dz * 0.54) / len,
          Z = z + (d * dz + w * dx * 0.54) / len
        b.pipe(X, 2.4, Z, 0.105, 4.8, 0x353837)
        b.pipe(X, 0.36, Z, 0.22, 0.72, 0x313334)
        b.box(X, 4.75, Z, 0.39, 0.19, 1.1, 0x252528, yaw)
        b.box(X, 4.64, Z, 0.33, 0.06, 0.98, 0xffdb9c, yaw, 0, 0, 'lit')
      }
    }
  // Pieds, murs et couvertures utilisent le même anneau ENU que les collisions.
  city.houses.forEach(([levels, points], i) => {
    const h = heightOf(levels, i)
    const ring = points.slice(0, -1).map(([x, z]) => new T.Vector2(x, z))
    if (T.ShapeUtils.area(ring) > 0) ring.reverse()
    const tint = paints[key][i % 4]
    for (let j = 0; j < ring.length; j++) {
      const a = ring[j],
        c = ring[(j + 1) % ring.length],
        w = a.distanceTo(c)
      if (w < 0.1) continue
      const x = (a.x + c.x) / 2,
        z = (a.y + c.y) / 2,
        yaw = Math.atan2(a.y - c.y, c.x - a.x)
      if (grass) {
        b.wall(
          x,
          h / 2,
          z,
          w,
          h,
          yaw,
          i ? 0xc7b394 : 0xb68d6e,
          i ? 'facade' : 'rough',
          Math.max(1, w / 6),
          Math.max(1, h / 6),
        )
        if (w > 2) b.box(x, h * 0.16, z, w, h * 0.32, 0.16, 0x6a5441, yaw)
      } else fronts.wall(x, z, yaw, w, h, i, j, tint)
    }
    for (const tri of T.ShapeUtils.triangulateShape(ring, [])) {
      const [a, c, d] = tri.map((k) => [ring[k].x, h, ring[k].y])
      b.quad([a, d, c, c], key === 'monaco' ? 0x9d5034 : 0x6a6661, 'rough', 2, 2)
    }
  })
  // Lisière de Tiergarten et repère de la place, habillage fictif.
  if (grass) tiergarten(parent, b, rand, roadLines, economy)
  const select = fronts.finish()
  for (const a of [-1, 1])
    for (let i = -r; i <= r; i += 8) {
      for (const [x, z, yaw] of [
        [a * r, i, Math.PI / 2],
        [i, a * r, 0],
      ]) {
        b.box(x, 0.7, z, 7.99, 1.4, 0.6, 0x776a57, yaw, 0, 0, 'rough')
        b.box(x, 1.24, z, 7.98, 0.19, 0.63, 0xe09b45, yaw, 0, 0, 'caution')
      }
    }
  const lamps = []
  for (const [i, p] of earthPosts(map).entries()) {
    const { x, z } = p
    const light = new T.Mesh(
      new T.SphereGeometry(0.21, 10, 8),
      new T.MeshBasicMaterial({ color: i === 3 ? 0xfffee1 : 0xff6a21 }),
    )
    light.position.set(x, 3.33, z)
    parent.add(light)
    lamps.push(light)
    b.box(x, 0.45, z, 0.73, 0.9, 0.56, 0x5b584a, 0, 0, 0, 'steel')
    b.pipe(x, 1.78, z, 0.09, 3.02, 0x252523)
    b.box(x, 1.17, z, 0.58, 0.35, 0.34, 0x272726)
    b.box(x, 1.17, z, 0.46, 0.17, 0.36, 0x86ffe0, 0, 0, 0, 'lit')
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12,
        rad = i === 3 ? 5 : 3
      b.box(
        x + Math.sin(a) * rad,
        0.05,
        z + Math.cos(a) * rad,
        rad * 0.17,
        0.025,
        0.11,
        i === 3 ? 0xffffeb : 0xff9a52,
        a,
      )
    }
  }
  b.flush()
  for (const obj of parent.children)
    if (
      obj.isMesh &&
      (obj.material.map === textures.facade || (obj.material.map === textures.store && textures.store))
    )
      obj.castShadow = true
  return (g) => {
    select(g)
    lamps.forEach((lamp, i) => {
      const taken = g.earth?.recovered.includes('ABC'[i])
      lamp.material.color.setHex(taken ? 0x68ffc7 : i === 3 ? 0xfffee1 : 0xff6a21)
      lamp.scale.setScalar(taken ? 0.65 : 1 + 0.16 * Math.cos(g.time * 4))
    })
  }
}
export function earthDistricts(scene, textures, economy) {
  const districts = new Map()
  function show(key, game) {
    for (const district of districts.values()) district.group.visible = false
    if (!key) return
    key = site(key)
    if (!districts.has(key)) {
      const group = new T.Group()
      scene.add(group)
      districts.set(key, { group, update: build(group, textures, key, economy) })
    }
    const { group, update } = districts.get(key)
    group.visible = true
    update(game)
    return group
  }
  function release(root) {
    for (const { group } of districts.values()) {
      for (const light of group.children) light.shadow?.dispose()
      root.add(group)
    }
  }
  return { show, release }
}
