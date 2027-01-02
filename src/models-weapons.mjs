import { isHandgun, isLoose, isStockless } from './weapon-catalog.mjs'
import { frontOf, mechanism, rack, racked, shellOf } from './models-rack.mjs'
import { supportDigits, firingDigits, animateIndex, fieldGloveMaterial } from './models-gloves.mjs'
import { fitHandgun } from './weapon-scale.mjs'
import { tuned } from './armory.mjs'
import {
  finish,
  tubeEnd,
  gripAnchor,
  handgun,
  front,
  fittings,
  focusScope,
  accessoryRails,
  irons,
} from './models-forge.mjs'
import { compact, prism, furniture, magazineSize, muzzle } from './models-accessories.mjs'
import { finishes, fibreNormals } from './models-finish.mjs'
import { animateView } from './models-view.mjs'
import * as THREE from 'three'
import { Assembly, falloff, tint } from './models-geometry.mjs'
import { Surface, surfaceMap, metal, nylon, camo } from './models-surface.mjs'

// Camera space, metres. The bore lies on -Z. All sights sit on the
// same optical axis so a zoom never changes the point of impact.
const black = 0x12161a,
  steel = 0x343d42,
  gunmetal = 0x242b2e,
  silver = 0x818b8b
const orange = 0xdc6320,
  brass = 0xc89247,
  rubber = 0x191c1e,
  strap = 0x3a3931
const signal = tint(0x55fed3, 2)
const axis = 0.095
// Paint and sleeve use different areas of the character atlas. Only the
// close-up first-person meshes sample a second time for surface relief.
const paint = surfaceMap()
const materials = {
  weapon: new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: paint,
    normalMap: fibreNormals,
    normalScale: new THREE.Vector2(0.56, 0.56),
    aoMap: finishes,
    roughnessMap: finishes,
    metalnessMap: finishes,
    color: new THREE.Color(2.42, 2.48, 2.6),
    metalness: 0.67,
    roughness: 0.95,
    fog: false,
  }),
  fabric: new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: paint,
    normalMap: fibreNormals,
    normalScale: new THREE.Vector2(0.67, 0.67),
    aoMap: finishes,
    roughnessMap: finishes,
    metalnessMap: finishes,
    color: new THREE.Color(1.7, 1.71, 1.76),
    metalness: 0.71,
    roughness: 1,
    fog: false,
  }),
  glass: new THREE.MeshBasicMaterial({
    color: 0x58c4ae,
    transparent: true,
    depthWrite: false,
    opacity: 0.095,
    fog: false,
  }),
  indicator: new THREE.MeshBasicMaterial({ color: 0xff3611, fog: false }),
  flash: new THREE.SpriteMaterial({
    map: falloff(5),
    color: 0xffb345,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    fog: false,
  }),
  flame: new THREE.MeshBasicMaterial({
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    fog: false,
  }),
}

// Close gloves and gunmetal sample the same calibrated red-channel
// relief at a second scale. Fine cross-weave fades into the standard mip.
for (const material of [materials.weapon, materials.fabric]) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        `
     #include <roughnessmap_fragment>
     float groove=texelRoughness.a-.5;
     vec2 tile=floor(vRoughnessMapUv*3.);
     vec2 grainUv=(tile+.044+.912*fract(vRoughnessMapUv*6.37))/3.;
     float micro=texture2D(roughnessMap,grainUv).a-.5;
     diffuseColor.rgb*=1.+groove*.84+micro*.33;
     roughnessFactor=clamp(roughnessFactor+groove*.081+.09*micro,.22,.935);
   `,
      )
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * texelRoughness.b;')
  }
}

function mesh(g, parent, material = materials.weapon) {
  const part = new THREE.Mesh(g.build(0.22), material)
  parent.add(part)
  return part
}

function bolt(g, x, y, z, r = 0.0038) {
  const end = x + Math.sign(x) * 0.002
  g.tube(black, [x, y, z], [end, y, z], r, 10)
  g.tube(silver, [end, y, z], [end + Math.sign(x) * 0.0004, y, z], r * 0.56, 6)
}

function receiver(g, color, smg, action) {
  g.rail(gunmetal, 0, -0.013, 0.11, 0.053, 0.069, 0.28)
  g.rail(black, 0, 0.002, 0.087, 0.063, 0.071, 0.241, 0.015)
  g.rail(color, 0, 0.002, 0.08, 0.066, 0.066, 0.235, 0.015)
  g.rail(tint(color, 0.7), 0, -0.037, 0.053, 0.064, 0.043, 0.202, 0.005)
  for (const s of [-1, 1]) {
    // Inset bolt channel, selector, captive pins and a stamped data plate.
    g.rail(gunmetal, s * 0.033, 0.008, 0.072, 0.005, 0.021, 0.149, 0.0015)
    g.rail(black, s * 0.036, 0.008, 0.049, 0.004, 0.014, 0.091, 0.001)
    action.rail(steel, s * 0.043, 0.008, 0.04, 0.021, 0.014, 0.018, 0.002)
    action.rail(silver, s * 0.036, 0.008, 0.015, 0.003, 0.012, 0.038, 0.001)
    for (let i = 0; i < 5; i++)
      action.rail(gunmetal, s * 0.052, 0.008, 0.033 + i * 0.003, 0.006, 0.014, 0.0017, 0.0004)
    g.rail(silver, s * 0.036, 0.009, 0.118, 0.004, 0.003, 0.043, 0.001)
    g.rail(black, s * 0.032, -0.032, 0.121, 0.005, 0.024, 0.052)
    for (let i = 0; i < 4; i++)
      g.box(i === 0 ? orange : silver, s * 0.035, -0.026 - i * 0.004, 0.12, 0.001, 0.0016, 0.035 - i * 0.003)
    g.rail(gunmetal, s * 0.031, -0.032, 0.006, 0.007, 0.033, 0.07)
    g.tube(steel, [0.033 * s, -0.035, -0.001], [0.039 * s, -0.025, 0.018], 0.005)
    for (const z of [-0.013, 0.049, 0.153, 0.183]) bolt(g, s * 0.033, -0.011, z)
    for (let i = 0; i < 4; i++) bolt(g, s * 0.035, -0.031, 0.166 - 0.016 * i, 0.0024)
  }
  g.rail(black, 0, -0.002, 0.225, 0.045, 0.051, 0.056)
  g.rail(smg ? steel : gunmetal, 0, -0.015, 0.264, 0.05, 0.058, 0.081)
  g.rail(black, 0, 0.035, 0.08, 0.031, 0.013, 0.205)
  for (let i = 0; i < 20; i++) g.rail(steel, 0, 0.044, -0.016 + i * 0.011, 0.043, 0.008, 0.006, 0.002)
  // Cocking grip and rear fold-down aperture.
  g.rail(black, 0, 0.027, 0.154, 0.103, 0.015, 0.022, 0.005)
  g.rail(steel, 0, 0.047, 0.142, 0.054, 0.02, 0.036)
  g.rail(rubber, 0, 0.059, 0.141, 0.032, 0.011, 0.029, 0.005)
  for (const s of [-1, 1]) {
    g.rail(black, s * 0.021, 0.055, 0.14, 0.012, 0.021, 0.04, 0.003)
    bolt(g, s * 0.026, 0.057, 0.14)
    g.box(signal, s * 0.017, 0.055, 0.1605, 0.005, 0.003, 0.0015)
  }
  g.tube(black, [0, -0.04, 0.074], [0, -0.154, 0.115], 0.033, 8, 0.029)
  g.rail(gunmetal, 0, -0.06, 0.058, 0.025, 0.014, 0.067)
}

function sight(g, gun, smg) {
  const width = smg ? 0.031 : 0.038,
    height = 0.027
  const depth = smg ? 0.062 : 0.033
  const z = 0.014
  g.rail(black, 0, 0.055, z, 0.079, 0.023, 0.099, 0.009)
  g.rail(steel, 0, 0.064, z, 0.066, 0.013, 0.088, 0.004)
  g.tube(steel, [-0.05, 0.053, 0.014], [0.048, 0.053, 0.014], 0.009, 10)
  if (smg) {
    // Tube reflex sight. Two concentric bands leave the centre unobstructed.
    for (let i = 0; i < 16; i++) {
      const t = (i * Math.PI) / 8,
        angle = ((i + 1) * Math.PI) / 8
      const ring = (a, r, d) => [r * Math.cos(a), axis + r * Math.sin(a), z + d]
      const a = ring(t, 0.036, depth / 2),
        b = ring(angle, 0.036, depth / 2)
      const c = ring(t, 0.027, depth / 2),
        d = ring(angle, 0.027, depth / 2)
      g.face(steel, a, b, d, c)
      g.face(black, c, d, ring(angle, 0.027, -depth / 2), ring(t, 0.027, -depth / 2))
      g.face(gunmetal, b, a, ring(t, 0.036, -depth / 2), ring(angle, 0.036, -depth / 2))
    }
    g.tube(black, [0, 0.126, z], [0, 0.138, z], 0.013, 10)
    g.tube(steel, [0, 0.136, z], [0, 0.138, z], 0.011, 10)
  } else {
    g.rail(steel, 0, axis + height + 0.004, z, 0.07, 0.009, depth)
    g.rail(black, 0, axis + height + 0.002, z, 0.063, 0.006, depth + 0.003)
    for (const s of [-1, 1]) {
      g.rail(steel, s * width, axis - 0.004, z, 0.008, 0.058, depth)
      g.rail(black, s * (width - 0.003), axis - 0.003, z, 0.004, 0.051, depth + 0.002)
      g.tube(
        steel,
        [s * (width - 0.011), axis + height + 0.004, z],
        [s * width, axis + height - 0.009, z],
        0.007,
      )
      g.tube(black, [s * 0.033, 0.083, z], [s * 0.049, 0.083, z], 0.011, 10)
      bolt(g, s * 0.049, 0.083, z)
    }
  }
  for (let i = 0; i < 3; i++)
    g.rail(i === 1 ? orange : black, (i - 1) * 0.017, 0.053, z + 0.05, 0.012, 0.01, 0.004)
  const glass = new THREE.Mesh(
    smg ? new THREE.CircleGeometry(0.027, 16) : new THREE.PlaneGeometry(width * 2 - 0.006, height * 2),
    materials.glass,
  )
  glass.position.set(0, axis, z)
  gun.add(glass)
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0018, 12), materials.indicator)
  dot.position.set(0, axis, z + 0.003)
  gun.add(dot)
  // Slotted adjusters and mechanical lock tabs behind the lens.
  for (const s of [-1, 1]) {
    g.tube(black, [s * 0.033, 0.053, z + 0.049], [s * 0.033, 0.053, z + 0.052], 0.004, 10)
    g.tube(silver, [s * 0.033, 0.053, z + 0.052], [s * 0.033, 0.053, z + 0.0524], 0.0025, 8)
    g.rail(black, s * 0.033, 0.053, z + 0.0528, 0.004, 0.0009, 0.0007)
    if (!smg) {
      g.rail(0x81796a, s * 0.0377, 0.094, 0.031, 0.0016, 0.049, 0.001, 0.0004)
      g.tube(steel, [s * 0.042, 0.083, z], [s * 0.05, 0.083, z], 0.009, 18)
    }
  }
  for (const y of [0.053, 0.0575]) g.box(0x967a54, 0, y, 0.067, 0.006, 0.0007, 0.001)
  g.rail(0x4b4842, 0, 0.058, 0.13, 0.024, 0.002, 0.023)
  return dot
}

function handguard(g, color, smg, length, device) {
  const z = -0.033 - length / 2
  g.rail(black, 0, 0, z, 0.058, 0.075, length)
  g.rail(color, 0, 0, z, 0.072, 0.069, length - 0.009, 0.014)
  const n = Math.floor((length - 0.016) / 0.025)
  for (const s of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const off = -0.056 - i * 0.025
      g.rail(black, s * 0.036, 0.009, off, 0.002, 0.011, 0.018, 0.001)
      g.rail(steel, s * 0.036, -0.006, off, 0.003, 0.008, 0.017, 0.001)
      g.rail(gunmetal, s * 0.036, -0.017, off, 0.002, 0.006, 0.018, 0.001)
    }
    // Clamp, hand stop, and wear strip.
    g.rail(black, s * 0.036, -0.001, -0.059, 0.009, 0.052, 0.025)
    bolt(g, s * 0.04, -0.002, -0.059)
    g.box(silver, s * 0.027, 0.027, z, 0.003, 0.003, length - 0.023)
  }
  g.rail(black, 0, 0.036, z, 0.03, 0.008, length)
  for (let i = 0; i < Math.floor(length / 0.012); i++)
    g.rail(steel, 0, 0.041, -0.044 - i * 0.012, 0.043, 0.007, 0.007, 0.002)
  const tip = -0.033 - length
  g.rail(gunmetal, 0, -0.001, tip, 0.075, 0.081, 0.017, 0.017)
  g.rail(orange, 0, -0.001, tip + 0.018, 0.074, 0.072, 0.009, 0.016)
  g.tube(black, [0, 0, tip], [0, 0, tip - 0.091], 0.016, 12)
  g.tube(steel, [0, 0, tip - 0.046], [0, 0, tip - 0.054], 0.02, 12)
  g.tube(gunmetal, [0, 0, tip - 0.061], [0, 0, tip - 0.16], 0.023, 12)
  for (let i = 0; i < 4; i++)
    g.tube(black, [0, 0, tip - 0.068 - i * 0.008], [0, 0, tip - 0.072 - i * 0.008], 0.024, 12)
  if (device) return tip - 0.16
  // Flashlight clipped to the rail.
  const light = smg ? -0.095 : -0.195
  g.rail(black, -0.039, 0.006, light, 0.03, 0.036, 0.064)
  g.tube(steel, [-0.061, 0.012, light + 0.052], [-0.061, 0.012, light - 0.055], 0.017, 10)
  g.tube(rubber, [-0.061, 0.012, light + 0.059], [-0.061, 0.012, light + 0.036], 0.018, 10)
  g.tube(black, [-0.061, 0.012, light - 0.071], [-0.061, 0.012, light - 0.039], 0.023, 12)
  g.tube(orange, [-0.061, 0.012, light - 0.06], [-0.061, 0.012, light - 0.055], 0.024, 12)
  return tip - 0.16
}

function shotgunBarrel(g, pump) {
  g.tube(black, [0, 0.01, -0.032], [0, 0.01, -0.523], 0.021, 12)
  g.tube(steel, [0, -0.034, -0.032], [0, -0.034, -0.368], 0.018, 12)
  g.rail(steel, 0, 0.029, -0.272, 0.014, 0.012, 0.493)
  g.rail(gunmetal, 0, -0.01, -0.447, 0.05, 0.09, 0.024)
  g.rail(orange, 0, 0.04, -0.497, 0.009, 0.009, 0.023)
  g.rail(black, 0, -0.035, -0.057, 0.069, 0.055, 0.046)
  pump.rail(0x86482a, 0, -0.032, -0.204, 0.079, 0.082, 0.186, 0.025)
  for (let i = 0; i < 12; i++) pump.rail(0x57321e, 0, -0.034, -0.123 - i * 0.015, 0.081, 0.079, 0.006, 0.023)
  // Side carrier with brass-capped shells.
  g.rail(black, -0.044, -0.022, 0.032, 0.022, 0.065, 0.132)
  for (let i = 0; i < 5; i++) {
    const z = -0.015 + i * 0.024
    g.tube(0x97261c, [-0.056, -0.052, z], [-0.056, 0.016, z], 0.011, 10)
    g.tube(brass, [-0.056, 0.016, z], [-0.056, 0.025, z], 0.012, 10)
    g.tube(black, [-0.056, -0.024, z], [-0.056, -0.011, z], 0.012, 10)
    g.tube(0x845431, [-0.056, 0.025, z], [-0.056, 0.026, z], 0.005)
  }
  return -0.523
}

function grip(g, left, z, fingers) {
  const glove = 0x4d483b,
    seams = 0x28271f,
    fabric = 0x525247
  if (left) {
    const palm = [-0.046, -0.061, z],
      wrist = [-0.096, -0.101, z + 0.055],
      elbow = [-0.314, -0.233, z + 0.287]
    g.tile = camo
    g.sleeve(
      0x958d73,
      wrist,
      elbow,
      [
        [0, 0.049],
        [0.09, 0.056, 0.055],
        [0.14, 0.059, 0.038],
        [0.19, 0.061, 0.01],
        [0.28, 0.062, 0.01],
        [0.34, 0.062, 0.025],
        [0.365, 0.068, 0.056],
        [0.392, 0.067, 0.061],
        [0.43, 0.076, 0.039],
        [0.471, 0.071, 0.074],
        [0.52, 0.083, 0.05],
        [0.574, 0.086, 0.084],
        [0.61, 0.079, 0.065],
        [0.64, 0.085, 0.029],
        [0.8, 0.084, 0.042],
        [1, 0.09, 0.04],
      ],
      24,
    )
    g.tile = nylon
    g.tube(tint(fabric, 0.69), [-0.123, -0.119, z + 0.084], [-0.141, -0.132, z + 0.104], 0.069, 9, 0.068)
    g.sleeve(
      strap,
      wrist,
      elbow,
      [
        [0.68, 0.089],
        [0.71, 0.09],
        [0.742, 0.088],
      ],
      18,
    )
    g.sleeve(
      0x48433a,
      wrist,
      elbow,
      [
        [0, 0.053],
        [0.035, 0.059],
        [0.08, 0.061],
        [0.105, 0.06],
      ],
      20,
    )
    g.sleeve(
      0x888273,
      wrist,
      elbow,
      [
        [0.058, 0.061],
        [0.064, 0.0616],
      ],
      20,
    )
    // Raised stitching follows the cuff on its curved rest surface.
    const axis = new THREE.Vector3(...elbow).sub(new THREE.Vector3(...wrist))
    const across = new THREE.Vector3(-0.25, 0.84, 0.21).projectOnPlane(axis.clone().normalize()).normalize()
    const out = new THREE.Vector3().crossVectors(across, axis).normalize()
    function thread(t, angle, r) {
      return new THREE.Vector3(...wrist)
        .addScaledVector(axis, t)
        .addScaledVector(across, Math.cos(angle) * r)
        .addScaledVector(out, Math.sin(angle) * r)
        .toArray()
    }
    for (const t of [0.043, 0.097])
      for (let i = -9; i < 11; i++) {
        const a = i * 0.144
        g.tube(0xbfb28e, thread(t, a, 0.0612), thread(t, a + 0.103, 0.0612), 0.00076, 4)
      }
    // Elbow-side reinforcement and keeper loop around the watch strap.
    for (const t of [0.356, 0.403]) {
      for (let i = 0; i < 9; i++) {
        const a = i * 0.131 - 0.65
        g.tube(
          0x474236,
          thread(t, a, t === 0.356 ? 0.068 : 0.072),
          thread(t, a + 0.131, t === 0.356 ? 0.068 : 0.072),
          0.0023,
          4,
        )
      }
    }
    g = fingers
    g.sleeve(
      glove,
      wrist,
      palm,
      [
        [0, 0.049],
        [0.18, 0.051, 0.043],
        [0.38, 0.047, 0.045],
        [0.69, 0.048, 0.045],
        [1, 0.049],
      ],
      20,
    )
    g.oval(glove, ...palm, 0.098, 0.091, 0.108, 14)
    // Double-stitched reinforcement on the thumb and back of the glove.
    for (const offset of [-0.018, 0.012]) {
      g.tube(seams, [-0.099, -0.078, z + 0.026 + offset], [-0.074, -0.039, z + 0.03 + offset], 0.0042, 6)
      g.tube(0x746c51, [-0.1, -0.078, z + 0.026 + offset], [-0.074, -0.038, z + 0.03 + offset], 0.0012, 5)
    }
    for (let i = 0; i < 4; i++) {
      const d = z + 0.032 - i * 0.021
      g.oval(0x34352d, -0.079, -0.04, d, 0.029, 0.035, 0.021, 7)
      g.tube(0x655b46, [-0.091, -0.046, d], [-0.084, -0.026, d], 0.003, 5)
    }
    // Segmented impact pad. Individual registration ribs keep the pad
    // readable while the hand closes on the magazine and the pump.
    for (let i = 0; i < 4; i++) {
      const x = -0.096 + i * 0.0068,
        y = -0.059 + i * 0.0094
      g.tube(0x343936, [x, y, z + 0.016], [x + 0.009, y - 0.003, z + 0.061], 0.0079, 8, 0.0068)
      for (let j = 0; j < 4; j++) {
        const d = z + 0.024 + j * 0.009
        g.tube(
          0x82775f,
          [x - 0.004 + j * 0.0017, y + 0.005, d],
          [x - 0.003 + j * 0.0017, y + 0.005, d + 0.004],
          0.00116,
          4,
        )
      }
    }
    // Keep the ranges of the five digits in the indexed glove. The
    // motion of the knuckles is baked once after vertex compaction.
    return supportDigits(g, z)
  } else {
    g.tile = camo
    g.sleeve(
      fabric,
      [0.065, -0.127, 0.142],
      [0.237, -0.214, 0.357],
      [
        [0, 0.059],
        [0.15, 0.058, 0.022],
        [0.25, 0.069, 0.061],
        [0.33, 0.072, 0.054],
        [0.46, 0.075, 0.09],
        [0.8, 0.08, 0.05],
        [1, 0.083],
      ],
      18,
    )
    g.tile = nylon
    g.loft(
      glove,
      [
        [0.041, -0.139, 0.125, 0.043, 0.05],
        [0.039, -0.128, 0.112, 0.061, 0.084, 0.013],
        [0.038, -0.113, 0.108, 0.068, 0.091, 0.022],
        [0.038, -0.097, 0.107, 0.068, 0.094, 0.012],
        [0.039, -0.084, 0.108, 0.065, 0.09, 0.019],
        [0.04, -0.069, 0.107, 0.062, 0.088, 0.012],
        [0.039, -0.052, 0.107, 0.05, 0.071, 0.011],
        [0.036, -0.047, 0.113, 0.035, 0.044],
      ],
      18,
    )
    g.tube(black, [0.056, -0.127, 0.147], [0.085, -0.139, 0.166], 0.052, 17, 0.062)
    return firingDigits(g)
  }
}

// One GPU morph reopens the digits without an extra draw per phalanx.
// Twist about the knuckles, then extend the fingertips around a second
// hinge. The cuff and palm stay attached to their independent sockets.
function articulateGlove(hand, digits, z) {
  const geo = hand.geometry
  const rest = geo.attributes.position
  const open = new THREE.BufferAttribute(new Float32Array(rest.count * 3), 3)
  const wrap = new THREE.BufferAttribute(new Float32Array(rest.count * 3), 3)
  const around = new THREE.Vector3()
  const distal = new THREE.Vector3(0.028, -0.071, 0)
  const knuckle = new THREE.Vector3(-0.046, -0.077, 0)
  const thumb = new THREE.Vector3(-0.062, -0.058, z + 0.026)
  const hinge = new THREE.Vector3(0, 0, 1)
  for (let digit = 0; digit < 5; ++digit) {
    const strength = 1 - digit * 0.08
    for (let k = digits[digit]; k < digits[digit + 1]; ++k) {
      const i = geo.index.getX(k)
      around.fromBufferAttribute(rest, i)
      if (!digit) {
        around.sub(thumb).applyAxisAngle(hinge, 0.56).add(thumb)
      } else {
        const curl = Math.min(1, Math.max(0, (around.x - 0.018) / 0.02))
        around
          .sub(distal)
          .applyAxisAngle(hinge, -0.91 * curl * strength)
          .add(distal)
        const spread = Math.max(0, Math.min(1, (around.x + 0.053) / 0.04))
        around
          .sub(knuckle)
          .applyAxisAngle(hinge, -0.48 * strength * spread)
          .add(knuckle)
        around.z += (2.5 - digit) * 0.005 * spread
      }
      open.setXYZ(i, around.x - rest.getX(i), around.y - rest.getY(i), around.z - rest.getZ(i))
      // Thumb opposes the index. Roll each distal joint inward around a
      // smaller cylinder, with progressively shorter reach on digits 3–5.
      around.fromBufferAttribute(rest, i)
      if (!digit) around.sub(thumb).applyAxisAngle(hinge, -0.32).add(thumb)
      else {
        const u = Math.min(1, Math.max(0, (around.x + 0.048) / 0.072))
        const flex = Math.min(1, Math.max(0, (around.y + 0.071) * 34))
        around
          .sub(distal)
          .applyAxisAngle(hinge, 0.86 * flex * u)
          .add(distal)
        around
          .sub(knuckle)
          .applyAxisAngle(hinge, (0.18 + digit * 0.047) * u)
          .add(knuckle)
        around.z += (digit - 2.5) * 0.002 * u
      }
      wrap.setXYZ(i, around.x - rest.getX(i), around.y - rest.getY(i), around.z - rest.getZ(i))
    }
  }
  open.name = 'release'
  geo.morphTargetsRelative = true
  wrap.name = 'wrap'
  // Stitch valleys shorten under load. Keep the palm seam stationary.
  const compression = open.clone()
  compression.name = 'pressure'
  for (let i = 0; i < rest.count; i++) {
    const x = rest.getX(i),
      y = rest.getY(i),
      depth = rest.getZ(i) - z
    const load = THREE.MathUtils.smoothstep(x, -0.073, -0.015)
    const fold = Math.sin(depth * 671 + x * 197) * 0.0011
    compression.setXYZ(i, -load * x * 0.069, load * ((-0.039 - y) * 0.066 + fold), load * depth * -0.032)
  }
  // The distal index is independent of the grasp. Only the dedicated
  // treatment rig blends this shape while the injured hand is stabilised.
  const finger = new THREE.BufferAttribute(new Float32Array(rest.count * 3), 3)
  finger.name = 'index'
  for (let k = digits[4]; k < digits[5]; ++k) {
    const i = geo.index.getX(k)
    const extension = THREE.MathUtils.smoothstep(rest.getX(i), -0.008, 0.044)
    finger.setXYZ(i, -0.008 * extension, 0.035 * extension, -0.009 * extension)
  }
  geo.morphAttributes.position = [open, wrap, compression, finger]
  hand.updateMorphTargets()
}

// Mechanical chronograph on the support arm. Its hands show time spent
// in the current sortie. The dial follows the cuff through every animation.
function watch(g, z) {
  const centre = new THREE.Vector3(-0.145, -0.132, z + 0.107)
  const up = new THREE.Vector3(0.218, 0.132, -0.232).normalize()
  const right = new THREE.Vector3().crossVectors(up, new THREE.Vector3(-0.21, 0.93, 0.33)).normalize()
  const normal = new THREE.Vector3().crossVectors(right, up)
  const point = (r, a, d) =>
    centre
      .clone()
      .addScaledVector(right, Math.sin(a) * r * 0.81)
      .addScaledVector(up, Math.cos(a) * r * 0.81)
      .addScaledVector(normal, d)
      .toArray()
  g.tube(0x383633, [-0.122, -0.117, z + 0.084], [-0.166, -0.146, z + 0.131], 0.069, 24)
  for (const d of [-0.018, 0.018]) {
    const center = point(d, 0, 0.001)
    g.tube(0x2a2926, center, new THREE.Vector3(...center).addScaledVector(up, 0.004).toArray(), 0.071, 24)
  }
  g.tile = metal
  g.tube(black, point(0, 0, 0.052), point(0, 0, 0.079), 0.0316, 24)
  g.tube(steel, point(0, 0, 0.079), point(0, 0, 0.081), 0.029, 24)
  g.tube(0x0b1417, point(0, 0, 0.081), point(0, 0, 0.082), 0.0267, 48)
  for (let i = 0; i < 36; i++) {
    const a = (2 * Math.PI * i) / 36
    g.tube(i % 3 ? 0x2d3031 : 0x62615c, point(0.0374, a, 0.073), point(0.0382, a, 0.077), 0.00104, 4)
  }
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30
    g.tube(i % 5 ? 0x92968d : 0xc3b9ab, point(0.03, a, 0.082), point(0.032, a, 0.082), 0.00042, 4)
  }
  for (const i of [1, 3, 5, 7]) {
    const a = (i * Math.PI) / 4
    g.tube(0x1d1b19, point(0.034, a, 0.081), point(0.034, a, 0.082), 0.0014, 6)
  }
  g.tube(steel, point(0.038, 1.57, 0.067), point(0.043, 1.57, 0.067), 0.005, 14)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    g.tube(
      i === 0 ? orange : signal,
      point(i % 3 ? 0.026 : 0.022, a, 0.082),
      point(0.03, a, 0.082),
      i % 3 ? 0.0008 : 0.0018,
      4,
    )
  }
  const dial = new THREE.Group()
  dial.scale.setScalar(0.81)
  dial.position.fromArray(point(0, 0, 0.083))
  dial.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, normal))
  for (const minute of [true, false]) {
    const hand = new Surface(metal)
    hand.tube(
      minute ? signal : tint(orange, 2),
      [0, -0.006, 0],
      [0, minute ? 0.018 : 0.025, 0],
      minute ? 0.0023 : 0.0014,
      6,
    )
    hand.tube(silver, [0, 0, 0], [0, 0, 0.001], 0.0035)
    const pointer = mesh(hand, dial)
    pointer.position.z = minute ? 0 : 0.001
  }
  return dial
}

function fire(gun, z) {
  const flash = new THREE.Group()
  flash.position.set(0, 0.01, z)
  const flame = new Assembly()
  flame.tube(0xfffbab, [0, 0, 0], [0, 0, -0.201], 0.04, 7, 0.002)
  for (let i = 0; i < 7; i++) {
    const r = i % 2 ? 0.064 : 0.137
    flame.tube(
      i % 2 ? 0xffc745 : 0xff9229,
      [0, 0, -0.022],
      [Math.cos(i * 0.9) * r, Math.sin(i * 0.9) * r, -0.091],
      0.018,
      5,
      0.002,
    )
  }
  mesh(flame, flash, materials.flame)
  const bloom = new THREE.Sprite(materials.flash)
  bloom.scale.setScalar(0.405)
  flash.add(bloom)
  gun.add(flash)
  return flash
}

// Short-lived empty cases are local to the view model. Allocate a small pool
// once so firing continuously does not churn GPU buffers.
function ejector(gun, pump, smg, fit) {
  const shape = new Surface(metal)
  const r = pump ? 0.01 : 0.005,
    h = pump ? 0.055 : fit ? 0.018 : smg ? 0.022 : 0.037
  const port = fit ? [0.021, fit.y(0.018), fit.z(0.032)] : [0.043, 0.01, 0.054]
  shape.tube(pump ? 0x96281f : brass, [0, -h / 2, 0], [0, h / 2, 0], r)
  shape.tube(0xedbc5c, [0, -h / 2, 0], [0, -h / 2 - 0.004, 0], r * 1.1)
  shape.tube(black, [0, h / 2, 0], [0, h / 2 + 0.001, 0], r * 0.72)
  const geometry = shape.build(0.062)
  const pool = Array.from({ length: pump ? 1 : 3 }, () => {
    const shell = new THREE.Mesh(geometry, materials.weapon)
    shell.name = 'spent-case'
    gun.add(shell)
    return { shell, start: -1 }
  })
  let slot = 0,
    priorKick = 0,
    priorAmmo
  return (time, kick, ammo, reset) => {
    if (reset) {
      priorAmmo = ammo
      priorKick = 0
      for (const entry of pool) entry.start = -1
    }
    if (kick > priorKick + 0.08 || ammo < priorAmmo) {
      pool[slot].start = time + (pump ? 0.15 : 0)
      slot = (slot + 1) % pool.length
    }
    priorKick = kick
    priorAmmo = ammo
    for (const { shell, start } of pool) {
      const t = time - start
      shell.visible = t >= 0 && t < 0.195
      if (!shell.visible) continue
      shell.position.set(port[0] + t * 1.6, port[1] + 1.41 * t - 4.9 * t * t, port[2] + t * 0.21)
      shell.rotation.set(t * 31, t * 17, t * 38)
    }
  }
}

export function createWeapon(id, spec = tuned(id), inspect = false) {
  const old = racked(spec)
  const pump = isLoose(spec),
    pistol = isHandgun(spec),
    smg = spec.family === 'pdw'
  const color = finish(spec)
  const end = tubeEnd(spec)
  const gun = new THREE.Group()
  gun.userData.spec = spec
  gun.userData.dispose = () => {
    gun.traverse((part) => {
      if (part.isMesh && !part.userData.shared) part.geometry.dispose()
    })
  }
  const main = new Surface(metal),
    slide = new Surface(metal),
    hands = new Surface(nylon)
  const action = new Surface(metal),
    fingers = new Surface(nylon)
  const plan = old ? rack(main, slide, action, spec, color, gun, materials) : undefined
  if (plan) {
    // La forme complète vient du râtelier.
  } else if (pistol) handgun(main, slide, action, spec, color, inspect, end)
  else {
    receiver(main, color, smg, action)
    if (id === 'shotgun' && !spec.barrel) shotgunBarrel(main, slide)
    else if (id === 'rifle' || id === 'smg') handguard(main, color, smg, -end - 0.193, spec.device)
    else front(main, slide, spec, color, end)
    if (spec.family !== 'support') magazineSize(main, slide, spec)
    furniture(main, color, spec, inspect)
  }
  const linked = spec.family === 'support' && !inspect
  const lidPanel = linked ? new Surface(metal) : undefined
  const beltLinks = linked ? new Surface(metal) : undefined
  const legs = spec.bipod && !inspect ? new Surface(metal) : null
  if (!old) fittings(main, slide, action, spec, color, end, inspect, lidPanel, beltLinks, legs || main)
  gun.userData.laserSocket = accessoryRails(main, spec, end, spec.mode === 'pump' ? slide : main)
  const bipod = legs && mesh(legs, gun)
  if (bipod) {
    bipod.name = 'bipod'
    bipod.geometry.translate(0, 0.044, -end - 0.158)
    bipod.position.set(0, -0.044, end + 0.158)
  }
  const optic = spec.optic || (spec.family === 'precision' ? 5 : spec.family === 'marksman' ? 1 : 0)
  let dot = plan?.dot
  if (dot) {
    // Hausse et guidon déjà montés.
  } else if (optic === 7) dot = irons(main, gun, axis, spec, materials, end)
  else if ([3, 5, 6].includes(optic)) dot = focusScope(main, gun, axis, spec, materials)
  else if (optic === 1) dot = prism(main, gun, axis, materials)
  else if (optic === 2) dot = compact(main, gun, axis, materials)
  else if (optic === 4 || pistol) {
    dot = compact(main, gun, axis, materials)
    if (optic === 4) {
      main.rail(steel, 0, 0.125, 0.028, 0.056, 0.005, 0.028, 0.002)
      for (const sign of [-1, 1]) main.rail(color, sign * 0.032, 0.083, 0.025, 0.007, 0.044, 0.032, 0.004)
    }
  } else dot = sight(main, gun, smg)
  gun.userData.hinged = spec.family === 'twin'
  const sights = plan && !spec.optic ? plan.axis : axis
  const nose = muzzle(main, spec, end)
  const crown = old ? frontOf(main, slide, action) : nose
  const fit = pistol && fitHandgun(gun, [main, slide, action])
  const tip = fit ? fit.z(crown) : crown
  gun.userData.tip = tip
  gun.userData.bore = plan ? (fit ? fit.y(plan.bore) : plan.bore) : fit ? fit.y(0.008) : pump ? 0.01 : 0
  gun.userData.receiverIndices = main.vertices.length
  if (inspect) {
    mesh(main, gun).name = 'receiver'
    mesh(slide, gun).name = spec.mode === 'pump' || old || pump ? 'pump' : 'magazine'
    mesh(action, gun).name = 'bolt'
    return gun
  }
  const firing = new Surface(nylon)
  const trigger = grip(firing, false)
  const rightHand = mesh(firing, gun, fieldGloveMaterial())
  animateIndex(rightHand, trigger)
  rightHand.name = 'firing-hand'
  const lid = linked ? mesh(lidPanel, gun) : null
  const belt = linked ? mesh(beltLinks, gun) : null
  if (linked) {
    lid.name = 'feed-cover'
    belt.name = 'feed-belt'
    lid.geometry.translate(0, -0.021, 0.039)
    lid.position.set(0, 0.021, -0.039)
  }
  const gripZ = pistol ? 0.059 : smg ? -0.131 : -0.211
  const digits = grip(hands, true, gripZ, fingers)
  const bareIndexCount = hands.vertices.length
  const dial = watch(hands, gripZ)
  mesh(main, gun).name = 'receiver'
  const support = mesh(hands, gun, materials.fabric)
  support.userData.bareIndexCount = bareIndexCount
  support.add(dial)
  const magazine = mesh(slide, gun)
  const flash = fire(gun, tip)
  flash.name = 'muzzle-flash'
  flash.position.y = gun.userData.bore
  // Le revolver, le double et l'arbalète ne projettent pas d'étui au tir.
  const eject = old && spec.family !== 'lever' ? () => {} : ejector(gun, pump && !old, smg, fit)
  const hand = mesh(fingers, gun, fieldGloveMaterial())
  articulateGlove(hand, digits, gripZ)
  const bolt = mesh(action, gun)
  let round
  let slack
  if (plan?.slack) {
    slack = mesh(plan.slack, gun)
    slack.name = 'slack-cord'
  }
  if (old && pump) {
    round = mesh(shellOf(spec), gun)
    round.name = 'cartridge'
  } else if (pump) {
    const shell = new Surface(metal)
    shell.tube(0xb22f21, [0, 0, -0.041], [0, 0, 0.018], 0.011, 12)
    shell.tube(brass, [0, 0, 0.018], [0, 0, 0.028], 0.0116, 12)
    shell.tube(silver, [0, 0, 0.028], [0, 0, 0.029], 0.004, 10)
    round = mesh(shell, gun)
    round.name = 'cartridge'
  }
  const gauze = new Surface(metal)
  gauze.rail(0xeeead6, 0, 0, 0, 0.115, 0.071, 0.036, 0.009)
  gauze.rail(0x697469, 0, 0, 0, 0.094, 0.069, 0.043, 0.005)
  for (const z of [-0.023, 0.023]) {
    gauze.box(0xffddd3, 0, 0, z, 0.011, 0.036, 0.002)
    gauze.box(0xffddd3, 0, 0, z, 0.036, 0.011, 0.002)
    gauze.box(0xe46227, 0.038, 0, z, 0.012, 0.07, 0.002)
  }
  const dressing = mesh(gauze, hand)
  dressing.name = 'field-dressing'
  dressing.position.set(-0.04, -0.032, gripZ)
  hand.name = 'support-hand'
  support.name = 'support-sleeve'
  bolt.name = 'bolt'
  dot.name = 'reticle'
  magazine.name = pump ? 'pump' : 'magazine'
  animateView({
    gun,
    pump,
    smg,
    axis: fit ? fit.y(sights) : sights,
    dot,
    dial,
    flash,
    eject,
    support,
    hand,
    dressing,
    gripZ,
    attachmentZ: gripAnchor(spec, end),
    bipod,
    magazine,
    bolt,
    round,
    lid,
    belt,
    rightHand,
    drive: plan && mechanism(spec, plan, fit, { magazine, bolt, rightHand, slack }),
  })
  return gun
}

// Une arme posée au sol : mêmes pièces qu'à l'établi, couchée sur le flanc
// gauche, bouche vers +X après la rotation de l'appelant.
let grounded
export function layWeapon(spec, shadows = true) {
  const gun = createWeapon(spec.id, spec, true)
  if (!grounded) {
    grounded = materials.weapon.clone()
    grounded.fog = true
    grounded.onBeforeCompile = materials.weapon.onBeforeCompile
  }
  for (const part of [...gun.children])
    if (part.material === materials.weapon) {
      part.material = grounded
      part.castShadow = shadows
      part.receiveShadow = true
    } else part.removeFromParent()
  gun.rotation.z = Math.PI / 2
  const box = new THREE.Box3().setFromObject(gun)
  gun.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2)
  const root = new THREE.Group()
  root.name = 'Arme au sol · ' + spec.id
  root.add(gun)
  root.userData.dispose = gun.userData.dispose
  return root
}

// The close TPS rig carries the same assembly as the bench. Solid pieces
// follow the grip and magazine sockets. The shared distant LOD keeps its
// simplified receiver so a squad at long range costs no extra draw calls.
export function equipModel(bones, spec) {
  const gun = createWeapon(spec.id, spec, true)
  // Seat the butt against the shoulder instead of shrinking the entire
  // assembly to hide it inside the chest. Keep a little bend at the elbow.
  const rear = new THREE.Box3().setFromObject(gun).max.z
  bones.receiver.position.z = isHandgun(spec) || isStockless(spec) ? -0.411 : 0.09 - rear - 0.046
  gun.name = 'field-weapon'
  gun.position.set(0, 0.067, -0.09)
  bones.receiver.add(gun)
  const coating = materials.weapon.clone()
  coating.fog = true
  coating.onBeforeCompile = materials.weapon.onBeforeCompile
  for (const part of gun.children) {
    if (part.material === materials.weapon) {
      part.material = coating
      part.castShadow = part.receiveShadow = true
    } else part.visible = false
  }
  const magazine = gun.getObjectByName('magazine')
  const pump = gun.getObjectByName('pump')
  const bolt = gun.getObjectByName('bolt')
  if (magazine) {
    bones.magazine.add(magazine)
    magazine.position.set(0, 0.101, 0.027)
  }
  const glow = spec.flash === 1 ? null : materials.flash.clone()
  if (glow) glow.opacity *= spec.flash
  return {
    glow,
    muzzle: new THREE.Vector3(0, gun.userData.bore, gun.userData.tip).add(gun.position),
    animate(recoil) {
      if (!racked(spec)) bolt.position.z = recoil * 0.046
      if (pump && !racked(spec)) pump.position.z = recoil * 0.075
    },
    dispose() {
      coating.dispose()
      glow?.dispose()
      magazine?.geometry.dispose()
      gun.userData.dispose()
    },
  }
}
