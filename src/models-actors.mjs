import * as THREE from 'three'
import { articulate, falloff, shadow } from './models-geometry.mjs'
import { rig } from './models-body.mjs'
import { identities } from './models-fieldkit.mjs'
import { surfaceMap } from './models-surface.mjs'

const flash = new THREE.SpriteMaterial({
  map: falloff(3.2),
  color: 0xffb13e,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
})
const rigs = new Map()
const footPose = new THREE.Quaternion()
const toeTurn = new THREE.Quaternion()
const vertical = new THREE.Vector3(0, 1, 0)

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
    fast = kind === 'runner' || kind === 'nocturnal' || kind === 'climber',
    brute = kind === 'brute'
  const size = brute ? 1.17 : fast ? 0.968 : 1
  const shade = shadow(1.37, 1.11)
  actor.scale.set(identities[kind]?.width ?? (brute ? 1.37 : fast ? 0.91 : 1), size, size)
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
  const armored = kind === 'armored'
  const shambler = kind === 'walker' || kind === 'sleeper'
  const stalker = kind === 'nocturnal'
  // Integrate distance for cadence instead of multiplying world time by the
  // current speed, which causes sudden phase jumps during pursuit or contact.
  let previous,
    travel = 0,
    shell = 1,
    cycle = (serial * 0.381966) % 1
  actor.userData.animate = ({
    time = 0,
    speed = 0,
    attack = 0,
    flashes = true,
    hit = 0,
    dead = 0,
    sleep = 0,
    scream = 0,
    climb = 0,
    dash = 0,
    plates = 1,
    y = 0,
  } = {}) => {
    if (spark) spark.visible = flashes && attack > 0.76 && !dead
    const fall = ease(dead),
      alive = 1 - fall
    const curled = kind === 'sleeper' ? ease(sleep) : 0
    const calling = kind === 'screamer' ? ease(scream) * alive : 0
    const vault = kind === 'climber' ? ease(climb) * alive : 0
    const charge = stalker ? ease(dash) * alive : 0
    const elapsed = previous == null || time < previous ? 0 : Math.min(0.16, time - previous)
    previous = time
    const response = elapsed ? 1 - Math.exp(-elapsed * 18) : 1
    speed = travel = mix(travel, Math.max(0, speed), response)
    const pace = Math.min(1, speed * 0.73) * (1 - curled) * alive
    const run = ease((speed - 1.6) / 2)
    const stance = 0.48 - 0.18 * run
    const reach = pace * (0.22 + 0.086 * run)
    cycle =
      (cycle + elapsed * Math.min(3.1, (speed * stance) / Math.max(0.3, 2 * reach)) * (1 - vault * 0.45)) % 1
    const walk = Math.cos(cycle * 2 * Math.PI) * pace
    const breath = Math.sin(time * (2.5 + 0.11 * (serial % 5)) + seed) * alive
    const twitch = Math.sin(time * 8.15 + seed) * Math.max(0, Math.sin(time * 2.7 + seed)) ** 6
    const lift = pace * sqWalk(cycle)
    const punch = ease(attack) * alive
    const strain = shambler ? 0.16 : stalker ? 0.35 : fast ? 0.255 : human ? 0.043 : brute ? 0.14 : 0.112
    const slouch = mix(strain + pace * 0.055 + charge * 0.19 + vault * 0.44, 0.73, curled)
    const pelvis = mix(0.867 - pace * (0.052 + 0.047 * run) + lift * (0.035 + 0.034 * run), 0.344, curled)
    b.root.rotation.x = fall * 1.536
    b.root.rotation.z = fall * Math.sin(seed) * 0.23
    b.root.position.y = fall * (human ? 0.24 : 0.179)
    b.hips.position.set(-walk * 0.013, mix(pelvis + breath * 0.003, 0.852, fall), curled * 0.173 * alive)
    b.hips.rotation.set(0, walk * 0.072, -walk * 0.028)
    b.chest.rotation.set(
      (-slouch + calling * 0.33 - punch * 0.218 + hit * 0.154 + breath * 0.014) * alive,
      -walk * (human ? 0.084 : 0.17) + fall * (human ? 0.57 : 0.28) + punch * 0.146,
      ((human ? 0.016 : 0.044) * walk + Math.sin(seed) * 0.09 * curled) * alive,
    )
    b.head.rotation.set(
      (0.68 * slouch +
        breath * (human ? 0.017 : 0.043) +
        calling * 0.334 +
        punch * 0.112 -
        curled * 1.144 +
        vault * 0.13) *
        alive,
      (human ? 0 : Math.sin(time * 1.3 + seed) * 0.117 + twitch * 0.076) * alive,
      (human ? walk * 0.019 : (shambler ? 0.172 : 0.057) * Math.sin(seed) + breath * 0.035 + hit * 0.27) *
        alive +
        fall * 0.33,
    )
    b.jaw.rotation.x = human
      ? 0
      : (-0.009 - 0.018 * breath - 0.147 * punch - 0.348 * calling - 0.057 * charge) * alive - 0.046 * fall
    if (armored) {
      shell = mix(shell, plates, response)
      const broken = 1 - ease(shell)
      b.plates.rotation.set(0.16 * broken + 0.026 * hit, broken * 0.41, broken * (-0.97 + 0.052 * walk))
    }
    for (const s of [-1, 1]) {
      const stride = s * walk
      // An ankle is stationary against the floor through the loaded phase
      // of the stride and lifts on its return. Both knees bend towards -Z.
      const t = (cycle + (s === 1 ? 0.5 : 0)) % 1
      const swing = Math.max(0, (t - stance) / (1 - stance))
      const rising = Math.sin(swing * Math.PI) ** 2
      const leading = reach * (t < stance ? (t * 2) / stance - 1 : Math.cos(swing * Math.PI))
      const footZ = mix(leading + 0.006, -0.321 + s * 0.053, curled) - vault * (s === 1 ? 0.35 : 0.18)
      const footY =
        0.117 +
        pace * rising * (0.119 + run * 0.173) +
        vault * (s === 1 ? 0.339 : 0.154) +
        curled * curled * 0.014
      const step = b['leg' + s],
        knee = b['knee' + s],
        ankle = b['ankle' + s]
      placeLeg(step, knee, ankle, b.hips.position.y - 0.001 - footY, footZ, pace * rising, fall, s)
      step.rotation.z = s * (0.038 + curled * 0.305 + fall * 0.18 + vault * 0.09)
      step.rotation.y = -s * (0.057 + fall * 0.34 + curled * 0.083)
      ankle.rotation.y = 0
      ankle.rotation.z = -s * (0.038 + curled * 0.305) * alive
      if (curled) {
        // Counter the outward rotation of a deeply flexed knee so the
        // resting sole stays flat, then blend back into the waking gait.
        footPose.copy(b.hips.quaternion).multiply(step.quaternion).multiply(knee.quaternion).invert()
        footPose.multiply(toeTurn.setFromAxisAngle(vertical, -s * 0.208))
        ankle.quaternion.slerp(footPose, curled * alive)
      }
      const arm = b['arm' + s],
        forearm = b['elbow' + s],
        hand = b['hand' + s]
      if (human) {
        arm.rotation.x = punch * 0.062 + breath * 0.01
        forearm.rotation.x = -punch * 0.092
        hand.rotation.x = punch * 0.026
      } else {
        const base = armored
          ? 0.41
          : stalker
            ? 0.774
            : fast
              ? 0.48
              : brute
                ? 0.61
                : 0.757 + 0.211 * Math.sin(seed + s)
        const swingArm = (fast ? 0.839 : brute ? 0.221 : 0.34) * stride
        const reach = mix(base + breath * 0.091 + swingArm + punch * (s === 1 ? 1.09 : 0.72), 1.25, curled)
        const overhead = kind === 'screamer' ? 1.75 : s === 1 ? 2.45 : 1.75
        arm.rotation.x = mix(reach + charge * 0.19, overhead, Math.max(calling, vault)) * alive - fall * 0.19
        arm.rotation.z =
          s *
          (0.056 +
            breath * 0.051 +
            punch * 0.108 +
            fall * 0.617 +
            calling * 1.04 +
            vault * 0.13 +
            charge * 0.17)
        arm.rotation.y = s * (punch * 0.14 + curled * 0.32)
        forearm.rotation.x =
          (0.139 +
            0.096 * s +
            (fast ? 0.57 : 0.081) +
            punch * 0.11 +
            vault * 0.32 +
            calling * 0.58 -
            curled * 0.145) *
          alive
        forearm.rotation.y = s * (0.099 + curled * 0.42)
        hand.rotation.x =
          (-0.233 + 0.078 * breath + 0.21 * punch - 0.334 * vault + 0.365 * calling - 0.31 * curled) * alive
        hand.rotation.z = s * (-0.047 + 0.132 * stride + curled * 0.122)
      }
    }
    if (spark?.visible) {
      // Barrel tip relative to the chest bone in bind pose.
      spark.position.set(0.132, 0.351, -0.892)
      for (const bone of [b.chest, b.hips, b.root]) {
        spark.position.applyQuaternion(bone.quaternion).add(bone.position)
      }
    }
    material.emissive.copy(hurt).multiplyScalar(hit * 0.25)
    shade.visible = y < 0.065
    shade.scale.set(1.37 + curled * 0.16, 1.11 + fall * 1.54 + curled * 0.38, 1)
    shade.position.z = fall * 0.86
  }
  actor.userData.animate()
  return actor
}

const mix = (a, b, t) => a + (b - a) * t
function ease(t) {
  t = Math.min(1, Math.max(0, t))
  return t * t * (3 - 2 * t)
}
const sqWalk = (cycle) => Math.sin(2 * Math.PI * cycle) ** 2
const thighLength = Math.hypot(0.404, 0.041),
  shinLength = Math.hypot(0.348, 0.047)
const thighRest = Math.atan2(0.041, 0.404),
  shinRest = Math.atan2(-0.047, 0.348)
function placeLeg(leg, knee, ankle, dy, dz, rising, fall, s) {
  const cosine = (dy * dy + dz * dz - thighLength ** 2 - shinLength ** 2) / (2 * thighLength * shinLength)
  const bend = Math.acos(Math.min(1, Math.max(-1, cosine)))
  const hip =
    Math.atan2(-dz, dy) + Math.atan2(shinLength * Math.sin(bend), thighLength + shinLength * Math.cos(bend))
  const slack = s === 1 ? 0.4 : 0.116
  leg.rotation.x = mix(hip - thighRest, slack, fall)
  knee.rotation.x = mix(-bend + thighRest - shinRest, -2.16 * slack, fall)
  ankle.rotation.x = mix(bend - hip + shinRest - rising * 0.29, 0.197, fall)
}
