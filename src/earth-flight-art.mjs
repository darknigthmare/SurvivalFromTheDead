import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { flockSites, birdPose, startle } from './earth-birds.mjs'
import { distance } from './sim-space.mjs'

// Low bodies and folded wings are separate from the animated flapping plane.
// Stagger take-off in each flock. Never use the simulation random stream.
function pigeon() {
  const parts = []
  function part(x, y, z, w, h, d, color, angle = 0) {
    const geo = new T.SphereGeometry(1, 9, 6)
    geo.scale(w, h, d).rotateX(angle).translate(x, y, z)
    const rgb = new Float32Array(geo.attributes.position.count * 3)
    const tint = new T.Color(color)
    for (let j = 0; j < rgb.length; j += 3) tint.toArray(rgb, j)
    geo.setAttribute('color', new T.BufferAttribute(rgb, 3))
    parts.push(geo)
  }
  part(0, 0, 0, 0.066, 0.077, 0.14, 0x9396a2, 0.26)
  part(0, 0.068, -0.088, 0.048, 0.077, 0.049, 0x475b5c, -0.22)
  part(0, 0.125, -0.108, 0.042, 0.044, 0.048, 0x5c6474)
  part(0, 0.123, -0.159, 0.016, 0.012, 0.025, 0x423e39)
  part(0, -0.021, 0.151, 0.053, 0.016, 0.087, 0x353b46, 0.09)
  for (const side of [-1, 1]) {
    part(0.039 * side, 0.128, -0.122, 0.004, 0.006, 0.007, 0xda8d3e)
    part(side * 0.023, -0.113, 0.016, 0.008, 0.055, 0.006, 0xbd705c)
    part(side * 0.023, -0.16, 0.009, 0.017, 0.007, 0.026, 0xb47c68)
  }
  const geo = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  return geo
}
function flockMesh() {
  const root = new T.Group()
  const kit = (geo, mat, cap) => {
    const mesh = new T.InstancedMesh(geo, mat, cap)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    root.add(mesh)
    return mesh
  }
  const bodies = kit(pigeon(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), 50)
  const wing = new T.SphereGeometry(1, 9, 5).scale(0.156, 0.014, 0.078).translate(0.149, 0, 0.043)
  const wings = kit(wing, new T.MeshStandardMaterial({ color: 0x626979, roughness: 0.88 }), 100)
  root.userData.dispose = () => {
    for (const obj of root.children) {
      obj.geometry.dispose()
      obj.material.dispose()
      obj.dispose()
    }
  }
  return { root, bodies, wings }
}
const flocks = new WeakMap()
const model = new T.Object3D(),
  arm = new T.Object3D(),
  p = {}
export function cityBirds(client, g, active) {
  if (g.phase !== 'earth' || !g.earth?.locals || g.net) return
  const q = g.earth
  active.add(q)
  if (!client.models.has(q)) {
    const flock = flockMesh()
    const { root } = flock
    root.name = 'Terre · pigeons de rue'
    flocks.set(root, { ...flock, sites: flockSites(g), next: 0 })
    client.models.set(q, root)
    client.scene.add(root)
  }
  const flock = flocks.get(client.models.get(q))
  const { bodies, wings, sites } = flock
  if (g.time >= flock.next) {
    flock.next = g.time + 0.13
    startle(g, sites)
  }
  bodies.count = wings.count = 0
  for (const f of sites) {
    if (distance(g.player, f.a) > (client.economy ? 40 : 65)) continue
    for (let i = 0; i < 5; i++) {
      birdPose(f, i, g.time, p)
      model.position.set(p.x, p.y, p.z)
      model.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
      model.updateMatrix()
      bodies.setMatrixAt(bodies.count++, model.matrix)
      const closed = Math.min(1, Math.max(0, Math.abs((g.time - f.start - 0.071 * i) / 2.5 - 0.5) * 8 - 3))
      for (const side of [-1, 1]) {
        arm.position.set(0.043 * side, 0.031, 0)
        arm.rotation.set(0, side === 1 ? -0.99 * closed : Math.PI + 0.99 * closed, p.bend, 'YXZ')
        arm.scale.set(1 - 0.51 * closed, 1, 1)
        arm.updateMatrix()
        wings.setMatrixAt(wings.count++, arm.matrix.premultiply(model.matrix))
      }
    }
  }
  bodies.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true
}
