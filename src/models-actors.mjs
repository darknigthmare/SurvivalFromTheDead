import * as THREE from 'three'
import { articulate, falloff, shadow } from './models-geometry.mjs'
import { rig } from './models-body.mjs'
import { surfaceMap } from './models-surface.mjs'

const flash = new THREE.SpriteMaterial({
  map: falloff(3.2),
  color: 0xffb13e,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
})
const rigs = new Map()

export function createActor(kind, variant = 0) {
  // Bot ids can also arrive as strings such as "ia-2".
  const serial = Number.isFinite(variant) ? variant : parseInt(String(variant).split('-').at(-1), 10) || 0
  const v = serial & (kind === 'walker' ? 3 : kind === 'rival' ? 1 : 0)
  const key = kind + v
  if (!rigs.has(key)) rigs.set(key, rig(kind, v))
  const farKey = 'far-' + key
  if (!rigs.has(farKey)) rigs.set(farKey, rig(kind, v, true))
  const material = new THREE.MeshPhongMaterial({
    vertexColors: true,
    map: surfaceMap(),
    specular: 0x121412,
    shininess: 11,
  })
  const [mesh, b] = articulate(rigs.get(key), material)
  mesh.castShadow = mesh.receiveShadow = true
  const actor = new THREE.Group()
  const human = kind === 'rival' || kind === 'player',
    fast = kind === 'runner',
    brute = kind === 'brute'
  const size = brute ? 1.17 : fast ? 0.968 : 1
  const shade = shadow(1.37, 1.11)
  actor.scale.set(brute ? 1.37 : fast ? 0.91 : 1, size, size)
  // Distant models share the pose, skeleton texture and material with their
  // near counterpart. Only one version is submitted for each visible actor.
  const far = new THREE.SkinnedMesh(rigs.get(farKey), material)
  far.bind(mesh.skeleton, mesh.bindMatrix)
  far.boundingSphere = mesh.boundingSphere
  far.castShadow = far.receiveShadow = true
  const lod = new THREE.LOD()
  lod.addLevel(mesh, 0)
  lod.addLevel(far, 19, 0.14)
  actor.add(lod, shade)
  const spark = human ? new THREE.Sprite(flash) : null
  if (spark) {
    spark.position.set(0.132, 1.4, -0.906)
    spark.scale.setScalar(0.54)
    actor.add(spark)
  }
  actor.userData.dispose = () => {
    mesh.skeleton.dispose()
    material.dispose()
  }
  const seed = serial * 1.91
  const hurt = new THREE.Color(0xc45642)
  actor.userData.animate = ({ time = 0, speed = 0, attack = 0, hit = 0, dead = 0 } = {}) => {
    if (spark) spark.visible = attack > 0.76 && !dead
    const pace = Math.min(1, speed * 0.52) * (1 - dead)
    const phase = time * (fast ? 12.8 : brute ? 5.7 : human ? 9.5 : 6.7) + seed
    const breath = Math.sin(time * 2.7 + seed),
      walk = Math.sin(phase) * pace
    const fall = dead * dead * (3 - 2 * dead)
    b.root.rotation.x = fall * 1.55
    b.root.position.y = fall * (human ? 0.21 : 0.17)
    b.hips.position.y = 0.87 + Math.abs(walk) * 0.036 + breath * 0.004 - pace * 0.037
    b.hips.rotation.y = walk * 0.113
    b.chest.rotation.x =
      ((human ? -0.047 : fast ? -0.305 : -0.163) -
        pace * 0.066 -
        attack * (human ? 0.03 : 0.24) +
        hit * 0.178) *
      (1 - fall)
    b.chest.rotation.z = human ? 0 : walk * 0.073 + breath * 0.023
    b.chest.rotation.y = walk * (human ? -0.09 : -0.24) + fall * (human ? 0.54 : 0.24)
    b.head.rotation.x = human ? 0.037 : 0.112 + breath * 0.072 + attack * 0.19
    b.head.rotation.z = human ? walk * 0.01 : Math.sin(seed) * 0.207 + breath * 0.047 + hit * 0.27
    b.head.rotation.y = human ? 0 : Math.sin(time * 1.47 + seed) * 0.117
    for (const s of [-1, 1]) {
      const stride = s * walk
      const bend = fall * (s === 1 ? 0.41 : 0.078)
      const leg = b['leg' + s]
      leg.rotation.x = stride * (fast ? 0.74 : 0.53) + pace * 0.179 + bend
      leg.rotation.z = s * fall * (s === 1 ? 0.25 : 0.13)
      leg.rotation.y = -s * fall * 0.44
      b['knee' + s].rotation.x = -Math.max(0, -s * Math.cos(phase)) * pace * 0.78 - pace * 0.114 - bend * 2.15
      const arm = b['arm' + s],
        forearm = b['elbow' + s]
      if (!human) {
        const reach = fast ? 0.66 : 0.91 + 0.23 * Math.sin(seed + s)
        arm.rotation.x =
          reach +
          breath * 0.091 -
          stride * (fast ? 0.78 : 0.29) +
          attack * (s === 1 ? 1.07 : 0.63) -
          fall * 1.04
        arm.rotation.z = s * (0.098 + breath * 0.061 + attack * 0.139 + fall * 0.571)
        forearm.rotation.x = 0.18 + 0.133 * s + (fast ? 0.39 : 0.018) + attack * 0.12
        forearm.rotation.y = 0.064 * s
      } else {
        arm.rotation.x = attack * 0.082
        forearm.rotation.x = -attack * 0.092
      }
    }
    material.emissive.copy(hurt).multiplyScalar(hit * 0.33)
    shade.scale.y = 1.11 + fall * 1.54
    shade.position.z = fall * 0.86
  }
  actor.userData.animate()
  return actor
}
