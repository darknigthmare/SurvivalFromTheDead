import { mapStock } from './map-stock.mjs'
import { parisItems } from './map-sites.mjs'
import { riverRain } from './airlight.mjs'
import { precipitation } from './storm.mjs'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { batch } from './world-batch.mjs'
import { localTextures, architecture, pavement } from './paris-facades.mjs'
import { quai } from './paris-river.mjs'
import { streetScene, serviceScene } from './paris-street.mjs'
import { paint, randomSource } from './world-art.mjs'
import { rescueBoat } from './rescue-boat.mjs'
import {
  clock,
  west,
  east,
  slip,
  switchboard,
  bypass,
  hatches,
  trees,
  buildings,
  piers,
  stalls,
  streetFurniture,
  undergroundWalls,
  stacks,
} from './paris-layout.mjs'
const source = new URL('./art/paris.glb', import.meta.url).href
let cache, loading
export async function prepareParis() {
  loading ??= new GLTFLoader().loadAsync(source)
  try {
    cache = (await loading).scene
  } catch (e) {
    loading = null
    throw e
  }
}

// Le même groupe de surface est affiché depuis l’avion, en descente et à pied.
export function createParis(parent, textures, economy) {
  const random = randomSource(2114)
  const b = batch(parent, localTextures(textures, random))
  const fill = new T.HemisphereLight(0xdbecff, 0xd3b9a2, 1.67)
  const sun = new T.DirectionalLight(0xffdbac, 3.8)
  sun.position.set(-96, 85, 79)
  sun.castShadow = true
  const shadow = sun.shadow
  Object.assign(shadow.camera, { left: -144, right: 144, top: 144, bottom: -144, near: 1, far: 332 })
  shadow.camera.updateProjectionMatrix()
  shadow.mapSize.setScalar(economy ? 1024 : 2048)
  shadow.autoUpdate = !economy
  shadow.needsUpdate = true
  shadow.bias = -0.00015
  shadow.normalBias = 0.063
  parent.add(sun, fill)
  const water = quai(parent, b, random)
  const shower = precipitation(parent,economy,buildings)
  pavement(parent, b, random, economy)
  architecture(parent, b, random, economy)
  planeTrees(parent, b, random)
  const signals = streetScene(parent, b)
  if (cache) {
    const kiosk = cache.clone(true)
    kiosk.position.set(clock.x, 0, clock.z - 4)
    kiosk.traverse((obj) => {
      if (obj.isMesh) obj.receiveShadow = obj.castShadow = true
    })
    parent.add(kiosk)
  }
  const boat = rescueBoat(parent, textures, slip)
  b.flush()
  const fleet = mapStock(parent, parisItems(), { economy })
  function update(g,settings) {
    fleet(g)
    for (const obj of parent.children) if (obj.isLight || obj.userData.parisSky) obj.visible = true
    signals(g.paris)
    const time=settings?.motion===false?0:g.time
    water(time)
    shower(time,g.phase==='paris'?riverRain(g.time):0,false,0)
    boat(g.time, g.extraction ? { exit: { kind: 'boat' }, progress: g.extraction.progress } : null)
  }
  update.dispose = () => sun.shadow.dispose()
  return update
}
export function createParisBasement(parent, textures, economy) {
  const fill = new T.HemisphereLight(0xb4e3fa, 0xb29c88, 0.92)
  parent.add(fill)
  const b = batch(parent, textures)
  infrastructure(parent, b)
  const panels = serviceScene(parent, b)
  b.flush()
  const headlamp = new T.PointLight(0xc5e5e9, 21, 10, 1.4)
  parent.add(headlamp)
  return (g) => {
    panels(g.paris)
    fill.intensity = g.paris.powered ? 1.31 : 0.92
    headlamp.position.set(g.player.x, 3.6, g.player.z)
  }
}

export function planeTrees(parent, b, random, positions = trees) {
  const leaf = paint(512, 512, (c, w, h) => {
    c.translate(w * 0.5, h * 0.5)
    for (let i = 0; i < 118; i++) {
      const a = random() * 6.28,
        dist = 189 * Math.sqrt(random())
      const x = Math.cos(a) * dist,
        y = Math.sin(a) * dist
      for (let k = 0; k < 70; k++) {
        const angle = random() * 6.28,
          radius = 57 * Math.sqrt(random())
        c.fillStyle = (
          random() + y / 430 > 0.42 ? ['#51462a', '#5a5130', '#35422e'] : ['#a78947', '#736539', '#978449']
        )[k % 3]
        c.beginPath()
        c.ellipse(
          x + Math.cos(angle) * radius,
          y + Math.sin(angle) * radius,
          6 + random() * 11,
          3 + random() * 8,
          angle,
          0,
          Math.PI * 2,
        )
        c.fill()
      }
    }
  })
  const crowns = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshLambertMaterial({ map: leaf, alphaTest: 0.47, side: T.DoubleSide }),
    positions.length * 10,
  )
  let k = 0
  const t = new T.Object3D()
  for (const { x, z, scatterZ = z } of positions) {
    const h = 4.46 + random() * 1.97
    b.pipe(x, h * 0.5, z, 0.49, h, 0x645240, 'rough')
    for (let i = 0; i < 5; i++) {
      const a = i * 2.48,
        dx = Math.sin(a),
        dz = Math.cos(a),
        r = 1.61 + random()
      const X = x + dx * r,
        Z = z + dz * r,
        H = h + 1.44 + random() * 1.8
      b.beam(x, h - 1.13, z, X, H, Z, 0.19, 0x594637, 0.19, '', true)
      for (let j = 0; j < 2; j++) {
        t.position.set(X, H, Z)
        t.rotation.set(j * 0.58, a + j * Math.PI * 0.5, (random() - 0.5) * 0.49)
        t.scale.set(4.5 + random(), 4 + random() * 1.2, 1)
        t.updateMatrix()
        crowns.setMatrixAt(k++, t.matrix)
      }
    }
    for (let i = 0; i < 24; i++)
      b.box(
        x + (random() - 0.5) * 5,
        0.012,
        scatterZ + (random() - 0.5) * 5,
        0.12,
        0.021,
        0.21,
        i % 2 ? 0xa47631 : 0x805934,
        random() * 6,
      )
  }
  crowns.castShadow = crowns.receiveShadow = true
  parent.add(crowns)
}

function infrastructure(parent, b) {
  const { box, beam, pipe } = b
  const vault = 0x5e625c,
    brick = 0x948878,
    steel = 0x343e41,
    cable = 0x873727,
    amber = 0xffd294
  for (const { x, z, w, d } of undergroundWalls) {
    box(x, 2.52, z, w, 5.24, d, vault, 0, 0, 0, 'rough')
    if (Math.abs(x) > 100 || Math.abs(z) > 106) continue
    for (const s of [-1, 1]) {
      const top = z + (s * d) / 2,
        Z = x + (s * w) / 2
      box(x, 0.49, top, w, 0.98, 0.08, steel, 0, 0, 0, 'rough')
      box(Z, 0.49, z, 0.08, 0.98, d, steel, 0, 0, 0, 'rough')
      box(x, 1.08, top, w, 0.117, 0.096, 0xc58a46)
      box(Z, 1.08, z, 0.096, 0.117, d, 0xc58a46)
    }
  }
  box(10, -0.18, -39, 154, 0.36, 78, 0x626568, 0, 0, 0, 'rough')
  box(10, 5.14, -39, 154, 0.26, 78, 0x373a35, 0, 0, 0, 'rough')
  for (let x = -52; x < 74; x += 6) {
    for (const s of [-1, 1]) {
      const z = -34 + 6 * s
      box(x, 3.54, z, 0.39, 1.16, 0.41, brick)
      box(x, 4.23, z, 0.67, 0.29, 0.69, steel)
      beam(x, 3.25, z, x, 4.91, z - s * 2.2, 0.36, brick)
      box(x, 0.03, z - s * 0.22, 5.91, 0.039, 0.096, 0xd3984f)
    }
    box(x, 4.94, -34, 0.4, 0.34, 13.3, vault)
    for (let i = 0; i < 4; i++)
      beam(
        x,
        4.21,
        -39 + i * 0.37,
        x + 6,
        4.21,
        -39 + i * 0.37,
        0.24,
        i === 1 ? cable : steel,
        0.24,
        '',
        true,
      )
    box(x, 4.51, -34, 2.49, 0.12, 0.51, steel)
    box(x, 4.41, -34, 2.31, 0.09, 0.38, x % 12 === 2 ? amber : 0xd9fbff, 0, 0, 0, 'lit')
  }
  for (let z = -68; z < -39; z += 4) {
    for (const s of [-1, 1]) {
      const X = s * 4.86
      box(X, 1.3, z, 0.21, 2.6, 0.41, brick)
      beam(X, 2.58, z, s * 2.42, 4.8, z, 0.41, brick)
      box(s * 3, 0.018, z, 0.091, 0.022, 3.72, 0xd49d54)
    }
    box(0, 4.91, z, 5.22, 0.31, 0.44, brick)
    box(0, 4.63, z, 2.66, 0.08, 0.32, amber, 0, 0, 0, 'lit')
  }
  for (let i = 0; i < 8; i++) {
    const X = -48 + i * 14
    for (const s of [-1, 1]) {
      box(X, 0.012, -34 + s * 2.2, 14, 0.021, 0.16, steel)
      box(X, 0.012, -34 + s * 2.6, 13.93, 0.031, 0.072, 0xc69e67)
    }
    for (let j = 0; j < 8; j++) box(X - 6 + j * 1.72, 0.009, -34, 0.36, 0.016, 4.28, vault)
  }
  for (const { x, z, w, d, h, kind } of stacks) {
    if (kind) continue
    box(x, h * 0.5, z, w, h, d, 0x7d6953, 0, 0, 0, 'rough')
    for (const s of [-1, 1]) {
      box(x + w * 0.39 * s, h * 0.5, z, 0.12, h + 0.066, d + 0.094, steel)
      box(x, h - 0.16, z, w + 0.077, 0.16, d + 0.062, steel)
      box(x, 0.15, z, w + 0.077, 0.16, d + 0.062, steel)
    }
  }
  const mat = new T.MeshStandardMaterial({ color: 0x273034, metalness: 0.27, roughness: 0.36 })
  const water = new T.Mesh(new T.PlaneGeometry(108, 1.85), mat)
  water.rotation.x = -Math.PI * 0.5
  water.position.set(6, 0.024, -34)
  water.receiveShadow = true
  parent.add(water)
  for (const x of [-43, -12, 16, 45, 68]) {
    const lamp = new T.PointLight(0xffad6b, 24, 11, 1.4)
    lamp.position.set(x, 3.7, -34)
    if (x === -12 || x === 45) parent.add(lamp)
  }
}
