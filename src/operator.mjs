import { isHandgun } from './weapon-catalog.mjs'
import * as T from 'three'
import { Surface, nylon, metal, surfaceMap } from './models-surface.mjs'
import { supplyMesh } from './loot-art.mjs'
import { flightGrip } from './models-gloves.mjs'
import { createCrate } from './models.mjs'
import { liftWrist, ramp } from './models-motion.mjs'

const cache = new Map()
const fabric = new T.MeshStandardMaterial({
  vertexColors: true,
  map: surfaceMap(),
  roughness: 0.72,
  metalness: 0.1,
})
const ink = 0x202426,
  sage = 0x676851,
  steel = 0x879293
function fitting(parent, key, x, y, z, make) {
  if (!cache.has(key)) {
    const g = new Surface(nylon)
    make(g)
    cache.set(key, g.build(0.38))
  }
  const m = new T.Mesh(cache.get(key), fabric)
  m.castShadow = m.receiveShadow = true
  m.name = key
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
function holster(g) {
  for (const y of [-0.126, -0.23]) {
    g.rail(ink, 0, y, 0.003, 0.198, 0.039, 0.192, 0.019)
    g.rail(steel, 0.094, y, 0.009, 0.012, 0.045, 0.054)
  }
  g.rail(sage, 0.103, -0.168, 0, 0.066, 0.184, 0.131, 0.018)
  g.rail(ink, 0.132, -0.161, 0, 0.024, 0.149, 0.106, 0.009)
  for (let i = 0; i < 4; i++) g.box(steel, 0.145, -0.113 - i * 0.03, 0.034, 0.004, 0.006, 0.006)
  g.tube(ink, [0.112, -0.115, -0.031], [0.112, -0.066, 0.084], 0.023, 8)
  for (let i = 0; i < 4; i++)
    g.rail(0x30332b, 0.112, -0.093 + i * 0.006, 0.029 + 0.012 * i, 0.056, 0.059, 0.009)
  g.tile = metal
  g.box(steel, 0.111, -0.093, -0.025, 0.034, 0.053, 0.092)
  g.box(ink, 0.111, -0.067, -0.062, 0.018, 0.013, 0.018)
}
function plate(g) {
  g.rail(0x424a48, 0, 0, 0, 0.329, 0.123, 0.039, 0.013)
  g.rail(sage, 0, 0, -0.013, 0.301, 0.104, 0.029)
  for (let i = 0; i < 6; i++) g.rail(ink, (i - 2.5) * 0.045, 0, -0.029, 0.042, 0.026, 0.014, 0.004)
  for (const s of [-1, 1]) {
    g.rail(ink, s * 0.119, 0.1, 0.047, 0.061, 0.123, 0.03)
    g.rail(steel, s * 0.119, 0.093, 0.028, 0.068, 0.04, 0.019)
    g.rail(sage, s * 0.119, 0.102, 0.016, 0.045, 0.062, 0.012)
  }
  g.rail(0xd8bd7a, 0, 0.034, -0.03, 0.095, 0.013, 0.004)
}
function loader(g) {
  g.tile = metal
  g.rail(ink, 0, 0, 0, 0.061, 0.142, 0.046)
  for (const x of [-0.016, 0.016]) g.rail(0x3e4442, x, 0, -0.023, 0.008, 0.113, 0.005)
  g.rail(steel, 0, 0.069, 0, 0.068, 0.013, 0.052)
  g.rail(0xc9a058, 0, 0.042, 0, 0.066, 0.012, 0.05)
  g.tile = nylon
  g.rail(sage, 0, -0.026, -0.008, 0.076, 0.084, 0.063, 0.009)
  for (const i of [-1, 1]) g.rail(0x393e31, 0, -0.028 + i * 0.024, -0.042, 0.078, 0.013, 0.009)
}
// The colour pass hides geometry above the collar and arms replaced by the
// view rig. The depth-only shadow pass still sees the complete human figure.
function maskHead(mesh) {
  const mat = mesh.material,
    prior = mat.onBeforeCompile
  const mask = { value: 0 }
  const test = mesh.skeleton.bones
    .flatMap((b, i) =>
      /^(head|jaw|elbow|hand|receiver|magazine)/.test(b.name)
        ? ['skinIndex.x==' + i + '.0']
        : /^arm/.test(b.name)
          ? ['(skinIndex.x==' + i + '.0 && position.y<1.32)']
          : [],
    )
    .join('||')
  mat.customProgramCacheKey = () => 'operator-' + test
  mat.onBeforeCompile = (sh, r) => {
    prior(sh, r)
    sh.uniforms.selfView = mask
    sh.vertexShader =
      'varying float operatorHide;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
   operatorHide=(${test}||position.y>1.47)?1.0:0.0;`,
      )
    sh.fragmentShader =
      'varying float operatorHide; uniform float selfView;\n' +
      sh.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nif(selfView*operatorHide>.5)discard;',
      )
  }
  const mats = new Set()
  mesh.skeleton.getBoneByName('receiver').traverse((m) => {
    if (m.isMesh && m.material && m.visible && !m.material.transparent) mats.add(m.material)
  })
  return (fps) => {
    mask.value = +fps
    for (const m of mats) m.colorWrite = m.depthWrite = !fps
  }
}
export function wear(actor, local = false) {
  const mesh = actor.children[0].getObjectForDistance(0),
    b = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b]))
  const mask = local ? maskHead(mesh) : null
  const chestZ = b.chest.position.z
  const hard = fitting(b.chest, 'Plaque balistique', 0, 0.304, -0.199, plate)
  const belt = fitting(b.leg1, 'Étui de cuisse', 0, 0, 0, holster)
  const mags = [-1, 0, 1].map((i) => fitting(b.chest, 'Porte-chargeur', 0.092 * i, 0.167, -0.235, loader))
  const kits = ['medkit', 'water', 'parts'].map((k, i) => {
    const m = supplyMesh(k)
    m.scale.setScalar(i === 0 ? 0.68 : 0.82)
    m.position.set(i === 0 ? -0.204 : i === 1 ? 0.186 : 0, i === 2 ? -0.22 : -0.128, i === 2 ? 0.2 : 0.076)
    m.rotation.set(Math.PI * 0.5, 0, i === 0 ? Math.PI * 0.54 : i === 1 ? -Math.PI * 0.52 : Math.PI)
    b.pack.add(m)
    return m
  })
  let token
  return (p, bag, fps, spec, time) => {
    mask?.(fps)
    b.chest.position.z = chestZ
    const flags = p.loadFlags
    const items = bag?.items
    const count = Math.ceil((p.reserve ?? 0) / (spec?.mag || 30))
    hard.visible = (p.armor ?? 0) > 0
    belt.visible = !isHandgun(spec)
    for (let i = 0; i < 3; i++) {
      const m = mags[i]
      m.visible = i < count
      m.position.y =
        0.167 +
        (i === Math.min(2, count - 1) && p.reload
          ? 0.037 * ramp(p.reload, 0.28, 0.39) * (1 - ramp(p.reload, 0.52, 0.62))
          : 0)
      kits[i].visible = items ? !!items[kits[i].name] : !!(flags & (1 << i))
    }
    const load = items ? Object.values(items).reduce((a, v) => a + Math.min(3, v), 0) : flags ? 5 : 0
    if (token) token.visible = false
    const relay = p.handover
    if (p.haul) {
      b.receiver.visible = false
      for (const s of [-1, 1]) liftWrist(b, s, 0.32 * s, 0.97, -0.424)
    } else {
      b.receiver.visible = true
      if (!fps && relay && time - relay.start < 1.334) {
        const t = (time - relay.start) / 1.334,
          k = relay.out ? t : 1 - t
        if (!token || token.name !== relay.key) {
          token?.removeFromParent()
          token = supplyMesh(relay.key)
          token.scale.setScalar(0.81)
          token.position.set(0.03, 0.012, -0.041)
          b['hand-1'].add(token)
        }
        const extend = ramp(k, 0.083, 0.46) * (1 - ramp(k, 0.634, 0.96))
        token.visible = k > 0.089 && k < 0.499
        liftWrist(b, -1, -0.172, 1.043 + 0.177 * extend, -0.261 - 0.351 * extend)
      }
    }
    b.pack.scale.z = 0.87 + Math.min(0.32, load * 0.027)
    b.pack.rotation.x += Math.sin(time * 10) * 0.012 * Math.min(1, (p.speed ?? 0) * 0.32)
    if (fps) {
      // Leave the aiming eye, muzzle trace and collision capsule untouched.
      // Set the pelvis behind the eye so the feet remain in the lower field.
      const view = ramp(-p.pitch, 0.47, 1.32)
      const offset = 0.193 + 0.09 * view
      const balance = view * (1 - Math.min(1, (p.speed ?? 0) * 0.24)) * (1 - (p.crouch || 0))
      b.hips.position.z -= 0.138 * balance
      b.hips.position.y -= 0.029 * balance
      b.chest.position.z = chestZ + 0.146 * view + 0.122 * balance
      b['leg-1'].rotation.x += 0.281 * balance
      b['ankle-1'].rotation.x -= 0.281 * balance
      b.leg1.rotation.x += 0.147 * balance
      b.ankle1.rotation.x -= 0.147 * balance
      b.chest.rotation.x += 0.394 * view
      b.head.rotation.x -= 0.394 * view
      actor.translateZ(offset)
      actor.translateX((p.lean || 0) * 0.047)
      for (const n of actor.children) if (n.isSprite) n.visible = false
    }
  }
}
export const selfView = (g, third, modal) =>
  !third &&
  !modal &&
  !g.crossing &&
  !g.vehicle &&
  !g.turned &&
  !g.railFilm &&
  !g.earth?.bike?.mounted &&
  g.phase !== 'drop' &&
  !g.player.down &&
  !g.player.seated &&
  !g.player.carryPose &&
  !g.player.parkour?.busy

export function burdenRig(scene) {
  const group = new T.Group()
  const rack = new Map()
  for (const s of [-1, 1]) {
    const hand = flightGrip(s)
    hand.name = 'Main de portage'
    hand.position.set(0.368 * s, 0.26, 0.116)
    hand.rotation.set(-0.088, -s * 0.379, s * 0.736)
    hand.userData.hold(0.61)
    hand.getObjectByName('Commande de frein').visible = false
    group.add(hand)
  }
  scene.add(group)
  group.name = 'Brancard de caisse'
  return (p, time, motion) => {
    group.visible = !!p.haul
    if (!p.haul) return
    const k = p.haul.kind
    if (!rack.has(k)) {
      const c = createCrate(k)
      rack.set(k, c)
      group.add(c)
    }
    for (const [id, m] of rack) m.visible = id === k
    const step = motion ? Math.min(1, p.speed * 0.44) : 0
    group.scale.setScalar(0.66)
    group.position.set(0.012 * step * Math.sin(time * 7), -0.407 + 0.008 * step * Math.sin(time * 14), -0.627)
    group.rotation.set(0.053 + 0.02 * step * Math.cos(time * 7), 0, 0.017 * step * Math.sin(time * 7))
  }
}
export function fatigueOverlay(p, c, w, h, t, motion) {
  const load = Math.max(
    p.trauma?.bleed ? 0.59 : 0,
    Math.max(0, 1 - p.hp / 42),
    Math.max(0, (p.survival?.fatigue || 0) - 0.66),
  )
  if (!load) return
  const dark = load * (motion ? 0.53 + 0.11 * Math.cos(5.8 * t) : 0.45)
  const shade = c.createRadialGradient(w / 2, h / 2, 0.25 * h, w / 2, h / 2, 0.53 * Math.hypot(w, h))
  shade.addColorStop(0, 'rgba(24,8,7,0)')
  shade.addColorStop(0.58, 'rgba(21,8,5,' + dark * 0.23 + ')')
  shade.addColorStop(1, 'rgba(27,4,0,' + dark + ')')
  c.fillStyle = shade
  c.fillRect(0, 0, w, h)
}
