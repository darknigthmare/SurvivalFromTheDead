import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Le bonnet suit le crâne et la trousse suit le torse, y compris au sol.
// Aucun changement du squelette partagé par les autres passagers.
export function kitNoor(actor) {
  const head = actor.getObjectByName('head')
  const chest = actor.getObjectByName('chest')
  if (!head || !chest) return
  const resources = []
  const material = (color) => {
    const m = new T.MeshStandardMaterial({ color, roughness: 0.86 })
    resources.push(m)
    return m
  }
  const red = material(0xad3024),
    edge = material(0x711f1e),
    ivory = material(0xf4eedc),
    rubber = material(0x262d30)
  const add = (parent, geometry, mat, x, y, z) => {
    const mesh = new T.Mesh(geometry, mat)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    resources.push(geometry)
    return mesh
  }
  const cap = add(
    head,
    new T.SphereGeometry(1, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.57),
    red,
    0,
    0.165,
    0.004,
  )
  cap.scale.set(0.103, 0.109, 0.126)
  cap.rotation.x = -0.14
  const hem = add(head, new T.CylinderGeometry(0.104, 0.108, 0.042, 24), edge, 0, 0.151, 0.002)
  hem.scale.z = 1.148
  hem.rotation.x = -0.13
  const stripe = add(head, new T.CylinderGeometry(0.108, 0.109, 0.008, 24), ivory, 0, 0.157, 0.002)
  stripe.scale.z = 1.148
  stripe.rotation.x = -0.13
  for (const sign of [-1, 1]) {
    const ear = add(head, new T.SphereGeometry(1, 12, 8), edge, 0.087 * sign, 0.081, 0.013)
    ear.scale.set(0.025, 0.056, 0.046)
  }
  const box = (x, y, z, w, h, d, r, mat) => add(chest, new RoundedBoxGeometry(w, h, d, 2, r), mat, x, y, z)
  box(0, 0.271, 0.183, 0.307, 0.386, 0.168, 0.044, red)
  box(0, 0.235, 0.259, 0.284, 0.221, 0.067, 0.028, edge)
  box(0, 0.251, 0.298, 0.137, 0.039, 0.011, 0.003, ivory)
  box(0, 0.251, 0.298, 0.039, 0.137, 0.012, 0.003, ivory)
  for (const s of [-1, 1]) {
    box(0.103 * s, 0.371, 0.266, 0.028, 0.163, 0.012, 0.003, rubber)
    box(0.103 * s, 0.332, 0.274, 0.047, 0.03, 0.021, 0.005, ivory)
  }
  const dispose = actor.userData.dispose
  actor.userData.dispose = () => {
    for (const resource of resources) resource.dispose()
    dispose?.()
  }
}
