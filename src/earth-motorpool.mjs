import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { shadow } from './models-geometry.mjs'

// Preserve the licensed fleet's size, tyres and vertex colours. An entire
// street uses a single submission per model. Never clone the fleet texture.
function streetside(source) {
  source.updateWorldMatrix(true, true)
  const parts = []
  source.traverse((m) => {
    if (m.isMesh) parts.push(m.geometry.clone().applyMatrix4(m.matrixWorld))
  })
  const geometry = mergeGeometries(parts)
  for (const geo of parts) geo.dispose()
  const paint = source.material.clone()
  paint.roughness = 0.69
  paint.envMapIntensity = 0.84
  paint.side = T.FrontSide
  return { geometry, paint }
}
export const parkingPaint = [0xa39c89, 0xe7e9e9, 0x939597, 0x829bb2, 0xdfb2a1]
const cap = 48
export function renderParking(client, g, active, source) {
  const lot = g.baseSpace?.parking
  if (!lot?.cars.length || g.phase !== 'earth') return
  active.add(lot)
  let root = client.models.get(lot)
  if (!root) {
    root = parked(source)
    client.models.set(lot, root)
    client.scene.add(root)
  }
  root.userData.update(g, lot, client.economy)
}
function parked(source) {
  const root = new T.Group()
  root.name = 'Terre · véhicules immobilisés'
  const own = []
  const batch = (geo, mat, n = cap) => {
    const mesh = new T.InstancedMesh(geo, mat, n)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.count = 0
    root.add(mesh)
    return mesh
  }
  const fleet = ['car', 'truck'].map((name) => {
    const { geometry, paint } = streetside(source.getObjectByName(name))
    own.push(geometry, paint)
    const group = batch(geometry, paint)
    group.receiveShadow = true
    return group
  })
  const decal = shadow(1, 1)
  const contact = batch(decal.geometry, decal.material)
  const plastic = new T.MeshBasicMaterial({ color: 0xffffff })
  const geo = new T.BoxGeometry(0.185, 0.068, 0.04)
  own.push(geo, plastic)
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
  root.userData.update = (g, lot, economy) => {
    for (const child of root.children) child.count = 0
    const radius = economy ? 83 : 135
    const eye = g.player
    const visible = []
    for (const v of lot.cars) {
      const d = (eye.x - v.x) ** 2 + (eye.z - v.z) ** 2
      if (d < radius * radius) visible.push({ d, v })
    }
    if (visible.length > cap) visible.sort((a, b) => a.d - b.d)
    for (const { v } of visible.slice(0, cap)) {
      car.position.set(v.x, v.y + 0.048, v.z)
      car.rotation.set(Math.atan(v.slope), v.yaw, Math.atan(v.bank), 'YXZ')
      car.updateMatrix()
      const shell = fleet[Number(v.truck)]
      // Damaged vehicles are promoted to individual animated vehicles.
      if(!g.earth.damage?.[v.id]){
        shell.setMatrixAt(shell.count, car.matrix)
        shell.setColorAt(shell.count++, color.setHex(parkingPaint[v.paint]))
      }
      draw(contact, 0, 0.027, 0, 3.8 * v.w, 2.77 * v.l, 1, -Math.PI / 2)
      const alarm = g.earth.alarm?.id === v.id && g.earth.alarm.until > g.time
      const armed = !g.earth.damage?.[v.id]?.wreck && v.armed && !g.earth.boots?.includes(v.id) && !g.earth.recovered.includes('B')
      if (alarm ? g.time % 1 < 0.52 : armed && (g.time + v.id * 0.57) % 3.2 < 0.35) {
        for (const sign of [-1, 1]) {
          lamps.setColorAt(lamps.count, color.setHex(alarm ? 0xff7f1e : 0xd43a1b))
          draw(lamps, sign * v.w * 0.76, v.truck ? 0.93 : 0.79, v.l * 0.977, 1, 1, 1)
        }
      }
    }
    for (const child of root.children) {
      child.visible = child.count > 0
      child.instanceMatrix.needsUpdate = true
      if (child.instanceColor) child.instanceColor.needsUpdate = true
    }
  }
  root.userData.dispose = () => {
    for (const part of own) part.dispose()
    for (const child of root.children) child.dispose()
  }
  return root
}
