import * as T from 'three'
import { cachesOf, trails } from './port-routes.mjs'
import { bevelCylinder } from './smoothing.mjs'

// Jalon de chantier : trépied lesté, hampe, fanion et feu de la piste. Il est
// posé contre la caisse et disparaît une fois la cache ouverte.
function marker({ color }) {
  const group = new T.Group()
  const steel = new T.MeshLambertMaterial({ color: 0x3d4344 })
  const cloth = new T.MeshLambertMaterial({ color, side: T.DoubleSide })
  const glow = new T.MeshBasicMaterial({ color })
  const rod = (a, b, width, material) => {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b)
    const mesh = new T.Mesh(bevelCylinder(10), material)
    mesh.scale.set(width, from.distanceTo(to), width)
    mesh.position.copy(from).add(to).multiplyScalar(0.5)
    mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), to.sub(from).normalize())
    mesh.castShadow = true
    group.add(mesh)
  }
  rod([0, 0.3, 0], [0, 3.1, 0], 0.045, steel)
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3
    rod([0, 0.5, 0], [Math.cos(a) * 0.34, 0.02, Math.sin(a) * 0.34], 0.03, steel)
  }
  rod([0, 3.06, 0], [0, 3.3, 0], 0.11, glow)
  const flag = new T.PlaneGeometry(0.72, 0.4, 10, 3)
  flag.translate(0.38, 2.72, 0)
  const p = flag.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 7) * 0.07 * p.getX(i))
  flag.computeVertexNormals()
  const mesh = new T.Mesh(flag, cloth)
  mesh.castShadow = true
  group.add(mesh)
  return group
}

export function updateTrails(client, g) {
  let group = client.trailMarks
  const visible = !!g.trails && g.phase === 'ground'
  if (!visible) {
    if (group) group.visible = false
    return
  }
  if (!group || group.userData.game !== g) {
    if (group) client.remove(group)
    group = client.trailMarks = new T.Group()
    group.userData.game = g
    for (const t of trails)
      cachesOf(g, t).forEach((cache, stage) => {
        const post = marker(t)
        post.position.set(cache.x + 0.72, 0, cache.z + 0.35)
        post.userData.trail = [t.id, stage]
        group.add(post)
      })
    const made = group
    made.userData.dispose = () =>
      made.traverse((part) => {
        part.geometry?.dispose()
        part.material?.dispose()
      })
    client.addModel(group)
  }
  group.visible = true
  for (const post of group.children) {
    const [id, stage] = post.userData.trail
    post.visible = !g.trails[id].includes(stage)
  }
}
