import { surfaceChannels } from './surface-channels.mjs'
import { lacquer } from './city-detail.mjs'
import { cityDetail } from './city-visibility.mjs'
import * as T from 'three'
import { bevelBox, bevelCylinder, bevelled, creaseNormals, detail, ROUND, simpleShadow, visibleEdge } from './smoothing.mjs'

// Bâtiments et accessoires statiques. Un seul lot par couple forme / matériau.
// Les grandes surfaces partagent leurs textures, avec leurs propres UV en mètres.
export function batch(parent, textures, split = false) {
  const pools = new Map(),
    surfaces = new Map(),
    materials = new Map()
  const transform = new T.Object3D()
  const color = new T.Color()
  const unitY = new T.Vector3(0, 1, 0)
  const v = new T.Vector3()
  function material(key) {
    if (!materials.has(key)) {
      const basic = key === 'lit' || key === 'labels' || key === 'wayfinding'
      const options = { vertexColors: true, map: textures[key] || null }
      const physical =
        options.map &&
        (['steel', 'rough', 'deck', 'facade', 'masonry', 'tile'].includes(key) ||
          (options.map.userData.resolveSurface && ['panel', 'fabric'].includes(key)))
      let material
      if (basic) material = new T.MeshBasicMaterial(options)
      else if (physical) {
        const metal = key === 'steel' || key === 'deck'
        material = new T.MeshStandardMaterial({
          ...options,
          roughness: key === 'tile' ? 0.36 : metal ? 0.53 : 0.84,
          metalness: metal ? 0.37 : 0.01,
          color: metal ? 0xfefdfa : 0xffffff,
          ...(surfaceChannels(key, options.map) ?? {
            bumpMap: options.map,
            bumpScale: key === 'tile' ? 0.004 : metal ? 0.018 : 0.025,
          }),
        })
        material.color.multiplyScalar(metal ? 1.54 : 1.22)
      } else if (key === 'details' && options.map && detail.fine) {
        material = lacquer(new T.MeshStandardMaterial({ ...options, roughness: 0.84 }))
      } else {
        material = new T.MeshLambertMaterial(options)
      }
      if (detail.fine && key !== 'skyline') bevelled(material)
      materials.set(key, material)
    }
    return materials.get(key)
  }
  // `soft` : arête visible de près. Les pièces fines restent des volumes simples.
  function store(shape, key, tint, soft, pool = '') {
    // Découpage spatial des petits objets pour le rejet hors champ.
    const { x, z } = transform.position
    const cell =
      split && Math.abs(x) < 201 && Math.abs(z) < 201 && !key
        ? '/' + Math.floor(x / 40) + '/' + Math.floor(z / 40)
        : ''
    const id = shape + key + cell + pool
    if (!pools.has(id)) pools.set(id, { shape, key, items: [] })
    transform.updateMatrix()
    pools.get(id).items.push([transform.matrix.clone(), new T.Color(tint), soft && detail.fine && key !== 'skyline'])
  }
  function box(x, y, z, w, h, d, tint, ry = 0, rx = 0, rz = 0, key = '') {
    transform.position.set(x, y, z)
    transform.scale.set(w, h, d)
    transform.rotation.set(rx, ry, rz, 'YXZ')
    store('box', key, tint, visibleEdge(w, h, d))
  }
  // Carton et papier : arête franche, jamais de chanfrein.
  function crisp(x, y, z, w, h, d, tint, ry = 0) {
    transform.position.set(x, y, z)
    transform.scale.set(w, h, d)
    transform.rotation.set(0, ry, 0, 'YXZ')
    store('box', '', tint, false, '=')
  }
  function beam(x1, y1, z1, x2, y2, z2, width, tint, depth = width, key = '', round = false) {
    transform.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2)
    v.set(x2 - x1, y2 - y1, z2 - z1)
    transform.scale.set(width, v.length(), depth)
    transform.quaternion.setFromUnitVectors(unitY, v.normalize())
    const soft = round ? Math.max(width, depth) >= ROUND.visible : visibleEdge(width, transform.scale.y, depth)
    store(round ? 'round' : 'box', key, tint, soft)
  }
  function pipe(x, y, z, width, height, tint, key = '') {
    beam(x, y - height / 2, z, x, y + height / 2, z, width, tint, width, key, true)
  }
  function quad(corners, tint, key = '', u = 1, v = 1, ox = 0, oy = 0) {
    if (!surfaces.has(key)) surfaces.set(key, { positions: [], colors: [], uv: [], indices: [] })
    const { positions, colors, uv, indices } = surfaces.get(key)
    const n = positions.length / 3
    color.set(tint)
    for (const point of corners) {
      positions.push(...point)
      colors.push(color.r, color.g, color.b)
    }
    uv.push(ox, oy, ox + u, oy, ox + u, oy + v, ox, oy + v)
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  function wall(x, y, z, width, height, yaw, tint, key = '', u = 1, v = 1, ox = 0, oy = 0) {
    const dx = (Math.cos(yaw) * width) / 2,
      dz = (-Math.sin(yaw) * width) / 2
    quad(
      [
        [x - dx, y - height / 2, z - dz],
        [x + dx, y - height / 2, z + dz],
        [x + dx, y + height / 2, z + dz],
        [x - dx, y + height / 2, z - dz],
      ],
      tint,
      key,
      u,
      v,
      ox,
      oy,
    )
  }
  function label(x, y, z, w, yaw, index) {
    wall(x, y, z, w, w / 7, yaw, 0xffffff, 'labels', 0.99, 0.12, 0.005, (7 - index) / 8 + 0.0025)
  }
  function instances(shape, key, items, soft) {
    const geo = soft
      ? shape === 'box'
        ? bevelBox()
        : bevelCylinder(ROUND.sides)
      : shape === 'box'
        ? new T.BoxGeometry()
        : new T.CylinderGeometry(0.5, 0.5, 1, 8)
    const p = geo.attributes.position
    // Un volume sans chanfrein partage le même shader et n'y change rien.
    if (detail.fine && !geo.attributes.inset)
      geo.setAttribute('inset', new T.BufferAttribute(new Float32Array(p.count * 3), 3))
    const colors = []
    for (let i = 0; i < p.count; i++) {
      const a = key === 'lit' ? 1 : 0.86 + p.getY(i) * 0.28
      colors.push(a, a, a)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const mesh = new T.InstancedMesh(geo, material(key), items.length)
    items.forEach(([m, t], i) => {
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, t)
    })
    mesh.castShadow = mesh.receiveShadow = key !== 'lit' && key !== 'skyline'
    parent.add(mesh)
    return simpleShadow(mesh)
  }
  function flush() {
    for (const { shape, key, items } of pools.values()) {
      const soft = items.filter((item) => item[2])
      if (split && items.length >= (soft.length ? 6 : 18)) {
        const plain = instances(shape, key, items, false)
        if (soft.length) cityDetail(instances(shape, key, items, true), items, plain)
        else cityDetail(plain, items)
        continue
      }
      const thin = items.filter((item) => !item[2])
      if (soft.length) instances(shape, key, soft, true)
      if (thin.length) instances(shape, key, thin, false)
    }
    for (const [key, { positions, colors, uv, indices }] of surfaces) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      g.setIndex(indices)
      if (detail.fine) g.setAttribute('normal', new T.BufferAttribute(creaseNormals(positions, indices), 3))
      else g.computeVertexNormals()
      const mesh = new T.Mesh(g, material(key))
      mesh.receiveShadow = key !== 'lit'
      parent.add(mesh)
    }
    pools.clear()
    surfaces.clear()
  }
  return { box, crisp, beam, pipe, quad, wall, label, flush }
}
