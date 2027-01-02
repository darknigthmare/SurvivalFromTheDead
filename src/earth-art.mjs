import { portHercule } from './earth-harbor-art.mjs'
import { marine } from './earth-coast.mjs'
import { horizon } from './horizon-art.mjs'
import { openShop, rearExit } from './earth-shops-art.mjs'
import { loftScenes } from './earth-lofts-art.mjs'
import { loftsOf } from './earth-lofts.mjs'
import { openRoom } from './earth-rooms-art.mjs'
import { tongues } from './earth-program.mjs'
import * as T from 'three'
import { canals } from './earth-cycle-art.mjs'
import { approaches } from './earth-cycle.mjs'
import { earthPosts } from './earth.mjs'
import { earthSpace, heightOf, site } from './earth-space.mjs'
import { batch } from './world-batch.mjs'
import { streamDistrict, relayStands } from './earth-trail-art.mjs'
import { terrain } from './earth-altitude.mjs'
import { hillside, hillsideRoad, reliefScene } from './earth-relief-art.mjs'
import { randomSource } from './world-art.mjs'
import { asphaltTile } from './port-media.mjs'

import { earthMaterials, streetFronts, tiergarten } from './earth-detail.mjs'
import { evening } from './earth-evening.mjs'
import { roadside } from './earth-sidewalk.mjs'
const paints = {
  nyc: [0x945b45, 0xc3ac98, 0xb37c64, 0xa58c7b],
  monaco: [0xe8c9a7, 0xf3ddc1, 0xcba37a, 0xe4c888],
  utrecht: [0x99553c, 0x966748, 0xcc986e, 0xb9947a],
  berlin: [0xb2aa99, 0xf1dfb3, 0x9d8b7c, 0xb0998e],
}
function block(parent, b, textures, key, economy, map, city, lighting, posts) {
  const rows = map.stream ? approaches(city.roads, 'road') : city.roads
  const streets = roadside(parent, b, map, key, economy, rows, posts, map.stream ? city : null)
  const fronts = streetFronts(parent, b, map, key, economy, streets.bay)
  const grass = key === 'berlin'
  const roadLines = []
  const asphalt = batch(parent, { rough: textures.earthAsphalt ?? textures.rough })
  for (const [w, line] of rows)
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        [u, v] = line[j],
        dx = u - x,
        dz = v - z,
        len = Math.hypot(dx, dz)
      if (len < 0.1) continue
      if (map.ground) {
        hillsideRoad(b, x, z, u, v, w, asphalt, !!textures.earthAsphalt)
        continue
      }
      roadLines.push([x, z, u, v, w])
      const yaw = -Math.atan2(dz, dx),
        a = (x + u) / 2,
        c = (v + z) / 2
      b.box(a, 0.007, c, len + w * 0.46, 0.018, w + 1.5, 0xa8a399, yaw, 0, 0, 'rough')
      if (w > 2) {
        const point = (t, s) => [x + (dx * t - dz * s) / len, 0.026, z + (dz * t + dx * s) / len]
        const half = w * 0.5,
          l = -w * 0.215,
          r = len + w * 0.215
        asphalt.quad(
          [point(l, half), point(r, half), point(r, -half), point(l, -half)],
          textures.earthAsphalt ? 0xe6e1d7 : 0x454549,
          'rough',
          (r - l) / 4,
          w / 4,
        )
      } else b.box(a, 0.017, c, len + w * 0.43, 0.018, w, 0x84827b, yaw, 0, 0, 'rough')
      if (w < 6) continue
      for (const s of [-1, 1]) {
        const side = s * (w / 2 + 0.1)
        if (len > 5)
          b.box(a - (side * dz) / len, 0.066, c + (side * dx) / len, len - 0.45, 0.13, 0.23, 0xbaafa2, yaw)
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
    }
  function plain(x0, z0, x1, z1, w, yaw, i, j, h, tint) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2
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
    } else if (map.ground) {
      const n = Math.max(1, Math.floor(w / 5))
      for (let k = 0; k < n; k++) {
        const u = x0 + ((x1 - x0) * (k + 0.5)) / n,
          v = z0 + ((z1 - z0) * (k + 0.5)) / n
        const level = terrain(u, v)
        b.wall(u, level - 1.6, v, w / n, 3.2, yaw, 0x948378, 'rough', 1.17, 0.71)
        fronts.wall(u, v, yaw, w / n, Math.max(1, h - level), i, j + k, tint, level)
      }
    } else fronts.wall(x, z, yaw, w, h, i, j, tint)
  }
  const tall = []
  const homes = new Map((map.shops ?? []).map((s) => [s.i, s]))
  // Pieds, murs et couvertures utilisent le même anneau ENU que les collisions.
  city.houses.forEach(([levels, points, code], i) => {
    i = code ?? i
    const base = map.ground ? Math.max(...points.map(([x, z]) => terrain(x, z))) : 0
    const h = base + (map.stream ? levels : heightOf(levels, i))
    const ring = points.slice(0, -1).map(([x, z]) => new T.Vector2(x, z))
    if (T.ShapeUtils.area(ring) > 0) ring.reverse()
    const tint = paints[key][i % 4]
    const shop = homes.get(i)
    for (let j = 0; j < ring.length; j++) {
      const a = ring[j],
        c = ring[(j + 1) % ring.length],
        w = a.distanceTo(c)
      if (w < 0.1) continue
      const x = (a.x + c.x) / 2,
        z = (a.y + c.y) / 2,
        yaw = Math.atan2(a.y - c.y, c.x - a.x)
      if (shop?.j === j && !shop.drawn) {
        openShop(parent, b, shop, w, h, yaw, tint, economy)
        continue
      }
      if (shop?.rear?.j === j) {
        rearExit(parent, b, shop, x, z, w, h, yaw, tint, tongues[key])
        continue
      }
      // Une façade ouverte se partage : mur, devanture, mur.
      const open = shop?.drawn && shop.j === j
      const face = open ? Math.min(shop.width + 1.1, 2 * (w / 2 - Math.abs(shop.off))) : 0
      const from = open ? w / 2 + shop.off - face / 2 : w
      if (open) {
        const lofts = loftsOf(map, shop)
        openRoom(parent, b, shop, face, h, yaw, tint, economy, key, lofts)
        if (lofts) tall.push({ room: shop, lofts, yaw })
      }
      for (const [start, end] of open ? [[0, from], [from + face, w]] : [[0, w]]) {
        if (end - start < 0.05) continue
        const along = (d) => [a.x + ((c.x - a.x) * d) / w, a.y + ((c.y - a.y) * d) / w]
        plain(...along(start), ...along(end), end - start, yaw, i, j + (start ? 5 : 0), h, tint)
      }
    }
    for (const tri of T.ShapeUtils.triangulateShape(ring, [])) {
      const [a, c, d] = tri.map((k) => [ring[k].x, h, ring[k].y])
      b.quad([a, d, c, c], key === 'monaco' ? 0x9d5034 : 0x6a6661, 'rough', 2, 2)
    }
  })
  // Lisière de Tiergarten et repère de la place, habillage fictif.
  if (grass) tiergarten(parent, b, randomSource(870), roadLines, economy)
  const select = fronts.finish()

  b.flush()
  for (const obj of parent.children)
    if (
      obj.isMesh &&
      (obj.material.map === textures.facade || (obj.material.map === textures.store && textures.store))
    )
      obj.castShadow = true

  const start = parent.children.length
  asphalt.flush()
  // The same projected coordinate gives the same texel at intersections,
  // even where two short OSM segments overlap or a column is unloaded.
  for (const mesh of parent.children.slice(start)) {
    const { position, uv } = mesh.geometry.attributes
    for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / 4, -position.getZ(i) / 4)
  }
  streets.finish()
  lighting.section(parent, streets.sources)
  const upstairs = loftScenes(parent, textures, tall, lighting, key, economy)
  return (g) => {
    upstairs(g)
    select(g)
    streets.update(g)
  }
}
function build(parent, textures, key, economy) {
  const road = asphaltTile()
  if (road) {
    road.userData.resolveSurface = !economy
    road.anisotropy = economy ? 1 : 4
  }
  textures = { ...earthMaterials(textures, key), earthAsphalt: road }
  const map = earthSpace(key),
    { city, r } = map,
    b = batch(parent, textures)
  const grass = key === 'berlin'

  const sun = new T.DirectionalLight(key === 'monaco' ? 0xffdfa8 : 0xffe6c8, 3.8)
  sun.position.set(-180, 258, 263)
  if (map.ground) sun.position.multiplyScalar(1.7)
  sun.castShadow = true
  const sh = sun.shadow
  Object.assign(sh.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: map.ground ? 1420 : 870 })
  sh.camera.updateProjectionMatrix()
  sh.mapSize.setScalar(economy ? 1024 : 2048)
  sh.normalBias = 0.09
  sh.bias = -0.0002
  sh.autoUpdate = false
  sh.needsUpdate = true
  const ambient = new T.HemisphereLight(0xdbecff, 0xd3b9a2, 2.14)
  parent.add(sun, ambient)
  const lighting = evening(parent, map, key, textures, sun, ambient, economy)
  const western = map.west ? map.west - 96 : -400
  horizon(parent, textures, key, map, economy)
  const water = map.ground ? portHercule(parent, b) : null
  if (map.ground) {
    hillside(b)
    reliefScene(parent, b)
  } else if (map.stream) {
    for (let x = western; x < 400; x += 32)
      for (let z = -330; z < 330; z += 30) {
        b.quad(
          [
            [x, 0, z + 30],
            [x + 32, 0, z + 30],
            [x + 32, 0, z],
            [x, 0, z],
          ],
          x < -2630 ? 0xc0ad83 : 0xf9f6ec,
          x < -2630 ? 'rough' : 'paving',
          6,
          6,
        )
      }
  } else
    b.quad(
      [
        [western, 0, 400],
        [400, 0, 400],
        [400, 0, -400],
        [western, 0, -400],
      ],
      grass ? 0x7d8243 : 0xfaf8f5,
      grass ? 'rough' : 'paving',
      (400 - western) / 5.4,
      148,
    )
  for (const a of [-1, 1])
    for (let i = -r; i <= r; i += 8) {
      for (const [x, z, yaw] of [
        [a * r, i, Math.PI / 2],
        [i, a * r, 0],
      ]) {
        if (map.stream && yaw === 0) continue
        const X = map.stream && x < 0 ? map.west : x,
          Y = map.ground ? terrain(X, z) : 0
        if (map.ground && marine(X, z)) continue
        // Discontinuous barriers keep the evacuation boundary readable without
        // enclosing the approach in a solid orange rectangle.
        const j = (i + r) / 8
        const rail = grass || j % 5 === 1 || j % 5 === 4
        const length = rail ? 7.95 : 7.61
        const dx = Math.cos(yaw) * length * 0.5,
          dz = -Math.sin(yaw) * length * 0.5
        const ya = map.ground ? terrain(X - dx, z - dz) : Y
        const yb = map.ground ? terrain(X + dx, z + dz) : Y
        if (rail) {
          for (const h of [0.49, 0.95])
            b.beam(X - dx, ya + h, z - dz, X + dx, yb + h, z + dz, 0.09, grass ? 0x655638 : 0x858681)
          for (const a of [-1, 0, 1]) {
            const x = X + a * dx,
              Z = z + a * dz
            b.pipe(x, (map.ground ? terrain(x, Z) : 0) + 0.46, Z, 0.12, 1.15, 0x4f5652)
          }
        } else {
          const slope = Math.atan2(yb - ya, length)
          const run = Math.hypot(length, yb - ya)
          b.box(X, (ya + yb) / 2 - 0.28, z, run, 2.24, 0.5, 0xa9a89f, yaw, 0, slope, 'rough')
          if (j % 5 === 0)
            b.box(X, (ya + yb) / 2 + 0.74, z, run * 0.81, 0.128, 0.53, 0xe5ca84, yaw, 0, slope, 'caution')
        }
      }
    }
  const lamps = []
  const posts = earthPosts(map)
  const signals = posts.map((p) => ({
    x: p.x,
    z: p.z,
    y: (map.ground?.(p.x, p.z) ?? 0) + 3.33,
    radius: 5.85,
    power: 0.91,
    kind: 'signal',
  }))
  for (const [i, p] of posts.entries()) {
    const { x, z } = p
    const floor = map.ground?.(x, z) ?? 0
    const light = new T.Mesh(
      new T.SphereGeometry(0.21, 10, 8),
      new T.MeshBasicMaterial({ color: i === 3 ? 0xfffee1 : 0xff6a21 }),
    )
    light.position.set(x, floor + 3.33, z)
    parent.add(light)
    lamps.push(light)
    b.box(x, floor + 0.45, z, 0.73, 0.9, 0.56, 0x5b584a, 0, 0, 0, 'steel')
    b.pipe(x, floor + 1.78, z, 0.09, 3.02, 0x252523)
    b.box(x, floor + 1.17, z, 0.58, 0.35, 0.34, 0x272726)
    b.box(x, floor + 1.17, z, 0.46, 0.17, 0.36, 0x86ffe0, 0, 0, 0, 'lit')
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12,
        rad = i === 3 ? 5 : 3
      b.box(
        x + Math.sin(a) * rad,
        map.ground ? terrain(x + Math.sin(a) * rad, z + Math.cos(a) * rad) + 0.147 : 0.05,
        z + Math.cos(a) * rad,
        rad * 0.17,
        0.025,
        0.11,
        i === 3 ? 0xffffeb : 0xff9a52,
        a,
      )
    }
  }
  const transport = map.stream ? canals(parent, textures) : null
  const stations = map.stream ? relayStands(parent, b, textures) : null
  b.flush()
  if (map.stream) lighting.section(parent, [])
  const select = map.stream
    ? streamDistrict(parent, map, textures, sun, (group, part) =>
        block(group, batch(group, textures), textures, key, economy, map, part, lighting, posts),
      )
    : block(parent, batch(parent, textures), textures, key, economy, map, city, lighting, posts)
  const update = (g) => {
    water?.(g)
    select(g)
    for (const [i, l] of signals.entries()) {
      const taken = g.earth?.recovered.includes('ABC'[i])
      l.color = taken ? 0x68ffc7 : i === 3 ? 0xfffee1 : 0xff6a21
      l.power = taken ? 0.41 : 0.88
    }
    lighting.update(g, signals)
    stations?.(g.earth?.trail)
    transport?.(g)
    lamps.forEach((lamp, i) => {
      const taken = g.earth?.recovered.includes('ABC'[i])
      lamp.material.color.setHex(signals[i].color)
      lamp.scale.setScalar(taken ? 0.65 : 1 + 0.16 * Math.cos(g.time * 4))
    })
  }
  update.dispose = lighting.dispose
  return update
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
    for (const { group, update } of districts.values()) {
      update.dispose()
      for (const light of group.children) light.shadow?.dispose()
      root.add(group)
    }
  }
  return { show, release }
}
