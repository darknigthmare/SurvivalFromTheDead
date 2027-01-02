import * as T from 'three'
import { forgeStock, stock } from './forge-stock.mjs'
import { clearCrates } from './map-stock.mjs'

// Tout le parc de la ville et son mobilier tiennent dans un seul lot, quel
// que soit le nombre de modèles différents.
export const parkingPaint = [0xa39c89, 0xe7e9e9, 0x939597, 0x829bb2, 0xdfb2a1]
const cap = 72
// Ombre portée sous la caisse : un rectangle aux bords fondus, pas une tache.
function underbody() {
  const w = 32,
    h = 64,
    data = new Uint8Array(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    const x = Math.min((i % w) + 0.5, w - 0.5 - (i % w)) / 7,
      y = Math.min(((i / w) | 0) + 0.5, h - 0.5 - ((i / w) | 0)) / 6
    const a = Math.min(1, x) * Math.min(1, y)
    data.set([255, 255, 255, Math.round(255 * a * a * (3 - 2 * a))], i * 4)
  }
  const map = new T.DataTexture(data, w, h)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return new T.MeshBasicMaterial({ color: 0x0c0a0c, map, transparent: true, opacity: 0.78, depthWrite: false })
}
export function renderParking(client, g, active) {
  const lot = g.baseSpace?.parking
  if (!lot?.cars.length || g.phase !== 'earth') return
  active.add(lot)
  let root = client.models.get(lot)
  if (!root) {
    root = parked(g.baseSpace, client.economy)
    client.models.set(lot, root)
    client.scene.add(root)
  }
  root.userData.update(g, client.economy)
}
export function parked(map, economy) {
  const lot = map.parking
  const root = new T.Group()
  root.name = 'Terre · véhicules immobilisés et mobilier'
  const goods = forgeStock({ economy, shadows: false })
  root.add(goods.root)
  const bodies = []
  for (const v of lot.cars) bodies.push({ v, item: stock(goods, { ...v, y: v.y + 0.02 }) })
  for (const v of lot.heavy ?? [])
    bodies.push({ v, item: stock(goods, { ...v, y: v.y + 0.02, yaw: v.yaw + v.turn }) })
  const known = new Map()
  const tidy = clearCrates()
  const batch = (geo, mat, n = cap) => {
    const mesh = new T.InstancedMesh(geo, mat, n)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.count = 0
    root.add(mesh)
    return mesh
  }
  const plane = new T.PlaneGeometry(1, 1)
  const soft = underbody()
  const contact = batch(plane, soft)
  contact.renderOrder = 1
  const plastic = new T.MeshBasicMaterial({ color: 0xffffff })
  const geo = new T.BoxGeometry(0.185, 0.068, 0.04)
  const lamps = batch(geo, plastic, cap * 2)
  const car = new T.Object3D()
  const helper = new T.Object3D()
  const color = new T.Color()
  const draw = (batch, x, y, z, w, h, d, angle = 0) => {
    helper.position.set(x, y, z)
    helper.scale.set(w, h, d)
    helper.rotation.x = angle
    helper.updateMatrix()
    helper.matrix.premultiply(car.matrix)
    batch.setMatrixAt(batch.count++, helper.matrix)
  }
  const near = []
  root.userData.update = (g, economy) => {
    // Les quartiers diffusés apportent leur mobilier en arrivant.
    for (const [id, list] of map.dressing ?? [])
      if (!known.has(id)) known.set(id, list.map((o) => tidy.watch(o, stock(goods, o))))
    tidy.update(g.crates)
    contact.count = lamps.count = 0
    const radius = economy ? 60 : 105
    const eye = g.player
    near.length = 0
    for (const body of bodies) {
      const { v, item } = body
      // Un véhicule touché devient un modèle animé, du même type.
      const gone = !v.bulk && !!lot.away?.has(v.id)
      item.hidden = !v.bulk && (gone || !!g.earth.damage?.[v.id])
      if (gone) continue
      body.d = (eye.x - v.x) ** 2 + (eye.z - v.z) ** 2
      if (body.d < radius * radius) near.push(body)
    }
    goods.update(eye)
    if (near.length > cap) near.sort((a, b) => a.d - b.d)
    for (const { v } of near.slice(0, cap)) {
      car.position.set(v.x, v.y + 0.048, v.z)
      car.rotation.set(Math.atan(v.slope), v.yaw, Math.atan(v.bank), 'YXZ')
      car.updateMatrix()
      draw(contact, 0, 0.012, 0, 2 * v.w + 0.7, 2 * v.l + 0.7, 1, -Math.PI / 2)
      if (v.bulk) continue
      const alarm = g.earth.alarm?.id === v.id && g.earth.alarm.until > g.time
      const armed =
        !g.earth.damage?.[v.id]?.wreck &&
        v.armed &&
        !g.earth.boots?.includes(v.id) &&
        !g.earth.recovered.includes('B')
      if (alarm ? g.time % 1 < 0.52 : armed && (g.time + v.id * 0.57) % 3.2 < 0.35)
        for (const sign of [-1, 1]) {
          lamps.setColorAt(lamps.count, color.setHex(alarm ? 0xff7f1e : 0xd43a1b))
          draw(lamps, sign * v.w * 0.76, v.truck ? 0.93 : 0.79, v.l * 0.985, 1, 1, 1)
        }
    }
    for (const child of [contact, lamps]) {
      child.visible = child.count > 0
      child.instanceMatrix.needsUpdate = true
      if (child.instanceColor) child.instanceColor.needsUpdate = true
    }
  }
  root.userData.stock = goods
  root.userData.dispose = () => {
    geo.dispose()
    plane.dispose()
    soft.map.dispose()
    soft.dispose()
    plastic.dispose()
    contact.dispose()
    lamps.dispose()
    goods.dispose()
  }
  return root
}
