import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { beds, pallets } from './flight-layout.mjs'
import { batch } from './world-batch.mjs'
import { paint } from './world-art.mjs'

let pending
let template
export async function prepareMedevac() {
  if (template) return
  pending ??= new GLTFLoader().loadAsync(new URL('./art/medevac.glb', import.meta.url).href)
  const { scene } = await pending.catch((error) => {
    pending = null
    throw error
  })
  if (template) return
  // The artist's source keeps every fastener editable. Reuse two GPU
  // buffers per plane, instanced at the four bed stations.
  scene.updateMatrixWorld(true)
  const byMaterial = new Map()
  scene.traverse((o) => {
    if (!o.isMesh) return
    if (!byMaterial.has(o.material)) byMaterial.set(o.material, [])
    byMaterial.get(o.material).push(o.geometry.clone().applyMatrix4(o.matrixWorld))
  })
  template = Array.from(byMaterial, ([material, shapes]) => {
    const merged = mergeGeometries(shapes)
    for (const g of shapes) g.dispose()
    return { material, geometry: merged }
  })
  pending = null
}

function ecg() {
  return paint(512, 288, (c) => {
    c.fillStyle = '#06181a'
    c.fillRect(0, 0, 512, 288)
    c.strokeStyle = '#1f3b3e'
    c.lineWidth = 1
    for (let i = 8; i < 512; i += 14) {
      c.beginPath()
      c.moveTo(i, 0)
      c.lineTo(i, 288)
      c.moveTo(0, i)
      c.lineTo(512, i)
      c.stroke()
    }
    c.fillStyle = '#e2f5ee'
    c.font = 'bold 22px Arial'
    c.fillText('ASTER  07     /     ECG', 17, 32)
    for (const [j, color, readout] of [
      [0, '#83ecad', '83'],
      [1, '#56dcff', '97'],
    ]) {
      c.fillStyle = color
      c.strokeStyle = color
      c.font = 'bold 70px Arial'
      c.fillText(readout, 392, 124 + 121 * j)
      c.beginPath()
      c.lineWidth = 4
      for (let x = 14; x < 368; x++) {
        const s = (x % 141) / 141
        const wave = j ? Math.sin(s * 6.283) * 11 : 0
        const dip = (centre, width) => Math.exp(-((s - centre) ** 2) / width)
        const y =
          95 +
          120 * j +
          wave +
          13 * dip(0.34, 0.0007) -
          56 * dip(0.389, 0.00054) +
          28 * dip(0.441, 0.00041) -
          10 * dip(0.672, 0.004)
        c.lineTo(x, y)
      }
      c.stroke()
    }
  })
}

function bayLabels() {
  return paint(512, 1024, (c) => {
    for (const [i, t] of [
      'SOINS',
      'RATIONS',
      'MUNITIONS',
      'ASTER   /   07',
      'UNITÉ MÉDICALE',
      'DÉGAGER  L’ALLÉE',
      'TRANSPORT SANITAIRE',
      'PUSH    /    TIRER',
    ].entries()) {
      c.fillStyle = i < 3 ? '#a44721' : '#245864'
      c.fillRect(0, i * 128, 512, 128)
      c.font = 'bold 69px Arial'
      c.textAlign = 'center'
      c.fillStyle = '#f8efd5'
      c.fillText(t, 256, 89 + 128 * i, 462)
    }
  })
}
const sides = [-1, 1]
export function clinicArt(parent, textures) {
  if (template)
    for (const { material, geometry } of template) {
      const mesh = new T.InstancedMesh(geometry.clone(), material.clone(), beds.length)
      beds.forEach((bed, i) => mesh.setMatrixAt(i, new T.Matrix4().makeTranslation(bed.x, 0, bed.z)))
      mesh.castShadow = mesh.receiveShadow = true
      parent.add(mesh)
    }
  const signs = bayLabels(),
    screen = ecg()
  const b = batch(parent, { ...textures, bay: signs })
  const { box, beam, pipe } = b
  const white = 0xe6e1d3,
    blue = 0x23727a,
    metal = 0xa9b8b8,
    frame = 0x344452,
    amber = 0xe78e3b
  const label = (x, y, z, w, h, i, yaw = 0) =>
    b.wall(x, y, z, w, h, yaw, 0xffffff, 'bay', 0.988, 0.12, 0.006, (7 - i) / 8 + 0.0025)
  const monitors = []
  const oscilloscope = new T.MeshBasicMaterial({ map: screen })
  const sweep = { value: 0 }
  oscilloscope.onBeforeCompile = (shader) => {
    shader.uniforms.sweep = sweep
    shader.fragmentShader =
      'uniform float sweep;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
    if(vMapUv.x<.71&&vMapUv.y<.85){
       float age=fract(sweep-vMapUv.x/.71);
       diffuseColor.rgb*=1.24-.75*age;
       diffuseColor.rgb+=vec3(.11,.29,.16)*(1.-smoothstep(.0,.017,age));
    }`,
      )
  }
  for (const [i, bed] of beds.entries()) {
    const { x, z } = bed
    const s = Math.sign(x)
    if (!template) {
      box(x, 0.66, z, 0.691, 0.151, 1.957, metal)
      box(x, 0.771, z, 0.676, 0.103, 1.912, blue)
      box(x, 1.374, z + 0.957, 0.533, 0.32, 0.184, white)
      for (const t of sides) {
        pipe(x + t * 0.2, 1.011, z + 0.912, 0.031, 0.629, metal)
        for (const d of sides) pipe(x + t * 0.24, 0.295, z + d * 0.795, 0.07, 0.59, frame)
      }
    }
    const display = new T.Mesh(new T.PlaneGeometry(0.341, 0.193), oscilloscope)
    display.position.set(x - 0.04, 1.373, z + 1.069)
    parent.add(display)
    monitors.push(display)
    // Slotted locking rails and isolation screens on separate tracks.
    for (const t of sides) {
      box(x + t * 0.264, 0.013, z, 0.088, 0.028, 2.38, metal)
      for (let j = 0; j < 20; j++) box(x + t * 0.264, 0.028, z - 1.11 + j * 0.117, 0.038, 0.002, 0.033, frame)
    }
    box(s * 1.807, 1.071, z + 1.145, 0.25, 1.342, 0.244, frame)
    for (let j = 0; j < 3; j++) {
      box(s * 1.807, 0.654 + j * 0.264, z + 1.277, 0.214, 0.215, 0.032, white)
      box(s * 1.807, 0.713 + j * 0.264, z + 1.302, 0.086, 0.036, 0.023, blue)
    }
    // A pleated privacy curtain is drawn back against the pressure shell.
    for (let k = 0; k < 8; k++) {
      const cz = z - 0.924 + 0.125 * k
      box(
        s * (2.013 + 0.033 * (k % 2)),
        1.126,
        cz,
        0.041,
        1.441,
        0.165,
        k % 2 ? 0x4c8792 : 0x5e919c,
        s * (k % 2 ? 0.58 : -0.58),
      )
      pipe(s * 2.013, 1.852, cz, 0.033, 0.091, metal)
    }
    box(x, 0.071, z + 0.638, 0.478, 0.071, 0.102, amber)
    label(s * 1.806, 1.626, z + 1.281, 0.226, 0.083, 3)
  }
  const lights = [],
    loads = []
  for (const [i, crate] of pallets.entries()) {
    const { x, z } = crate
    box(x, 0.085, z, 1.202, 0.121, 1.098, frame)
    // The packages slide into the lower hold through a lift. Fixed rollers,
    // cage and green dispatch indicator remain aligned to the collision volume.
    const load = new T.Group()
    loads.push(load)
    parent.add(load)
    for (const t of sides) {
      for (const d of sides) box(x + 0.579 * t, 0.733, z + 0.528 * d, 0.049, 1.252, 0.054, metal)
      box(x + 0.584 * t, 1.348, z, 0.051, 0.056, 1.105, metal)
      box(x, 1.348, z + 0.529 * t, 1.2, 0.056, 0.054, frame)
      beam(x + 0.56 * t, 0.18, z + 0.499, x + 0.56 * t, 1.251, z - 0.503, 0.032, metal)
    }
    for (let j = 0; j < 7; j++)
      beam(
        x - 0.535,
        0.151,
        z - 0.455 + j * 0.151,
        x + 0.535,
        0.151,
        z - 0.455 + j * 0.151,
        0.044,
        metal,
        0.044,
        '',
        true,
      )
    const payload = cargoPallet(i, signs)
    payload.position.set(x, 0, z)
    load.add(payload)
    const light = new T.Mesh(
      new T.BoxGeometry(0.152, 0.054, 0.062),
      new T.MeshBasicMaterial({ color: amber }),
    )
    light.position.set(x, 1.35, z + 0.562)
    parent.add(light)
    lights.push(light)
  }
  for (const s of sides) {
    box(s * 0.858, 2.066, 0.835, 0.081, 0.059, 16.566, metal)
    for (let i = 0; i < 32; i++) box(s * 0.686, 0.022, -6.538 + i * 0.474, 0.095, 0.011, 0.158, 0xe3c05b)
    label(0, 2.397, 8.514 + s * 0.05, 1.046, 0.239, 4, s === 1 ? 0 : Math.PI)
  }
  b.flush()
  return (g) => {
    const f = g.flight
    for (const [i, m] of monitors.entries()) {
      const occupant = f.passengers.find((a) => !a.rescued && a.litter === i + 1)
      m.visible = !!occupant
    }
    sweep.value = (g.time * 0.58) % 1
    for (const [i, m] of lights.entries()) {
      const p = f.pallets[i],
        load = loads[i]
      const u = p.launched ? Math.min(1, (g.time - p.at) / 0.68) : 0
      load.position.y = -1.42 * u * u * (3 - 2 * u)
      load.visible = u < 1
      m.material.color.set(p.launched ? 0x72ffd3 : 0xff9a34)
      m.scale.x = 1 + (f.task?.target === p ? f.task.progress * 3 : 0)
    }
  }
}

// 1.20 x 1.00 m pallet. Model the two fork openings, feet and deck boards
// separately from the fixed lift. The loaded stack stays within its footprint.
export function cargoPallet(i, signs) {
  const load = new T.Group()
  const base = new T.Group()
  base.name = 'palette'
  load.add(base)
  const wood = batch(base, {})
  for (const z of [-0.434, 0, 0.434]) {
    wood.box(0, 0.184, z, 1.2, 0.022, 0.132, 0x806344)
    for (const x of [-0.524, 0, 0.524]) wood.box(x, 0.233, z, 0.151, 0.078, 0.131, 0x986f4d)
  }
  for (const x of [-0.537, 0, 0.537]) wood.box(x, 0.283, 0, 0.126, 0.022, 1, 0xa88456)
  for (let n = 0; n < 7; n++) {
    const z = (n - 3) * 0.146
    wood.box(0, 0.305, z, 1.2, 0.022, 0.124, n % 2 ? 0xb59565 : 0xc2a876)
    for (const x of [-0.537, 0, 0.537]) wood.pipe(x, 0.316, z, 0.013, 0.002, 0x444442)
  }
  wood.flush()
  const sign = Math.sign(pallets[i].x)
  const cargo = batch(load, { bay: signs })
  const amber = 0xe78e3b,
    metal = 0xa9b8b8,
    frame = 0x344452
  cargo.box(0, 0.527, 0, 1.137, 0.422, 0.922, 0x405e56)
  cargo.box(0, 0.767, 0, 1.18, 0.065, 0.947, 0x253d39)
  cargo.box(0, 1.006, 0, 1.074, 0.423, 0.872, 0xe6e1d3)
  cargo.box(0, 1.255, 0, 1.119, 0.094, 0.915, metal)
  for (const t of sides) {
    cargo.box(0.337 * t, 0.821, 0, 0.064, 1.002, 0.954, amber)
    cargo.box(0.337 * t, 1.317, 0, 0.064, 0.043, 0.913, amber)
    cargo.box(0.337 * t, 1.021, 0.483, 0.109, 0.081, 0.017, frame)
    for (const d of sides) {
      cargo.box(0.534 * t, 0.798, 0.433 * d, 0.067, 0.962, 0.065, metal)
      cargo.beam(t * 0.506, 0.325, 0.483 * d, -t * 0.514, 0.736, 0.483 * d, 0.026, 0x8e9b86)
    }
    cargo.box(0, 0.855, t * 0.436, 1.124, 0.049, 0.048, frame)
  }
  cargo.wall(0, 1.025, 0.439, 0.554, 0.165, 0, 0xffffff, 'bay', 0.988, 0.12, 0.006, (7 - i) / 8 + 0.0025)
  cargo.wall(
    -sign * 0.574,
    1.062,
    0,
    0.64,
    0.154,
    (-sign * Math.PI) / 2,
    0xffffff,
    'bay',
    0.988,
    0.12,
    0.006,
    (7 - i) / 8 + 0.0025,
  )
  cargo.flush()
  return load
}
