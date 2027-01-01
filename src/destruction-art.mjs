import * as T from 'three'

// One small, repeatable albedo/bump map. Wood follows the board grain;
// lacquered metal carries paint loss around its rolled edges.
function finish(wood) {
  const n = 128,
    pixels = new Uint8Array(n * n * 4)
  let seed = 87391
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let y = 0; y < n; y++) {
    const streak = rand() * 25
    for (let x = 0; x < n; x++) {
      const i = 4 * (y * n + x)
      const wave = Math.sin(x * 0.051 + y * 0.08)
      const grain = Math.cos(y * 1.63 + wave * 1.87)
      const wear = rand() < 0.012 || ((y < 4 || y > 123) && rand() < 0.29)
      const v = wood ? 180 + grain * 21 + streak + rand() * 39 : wear ? 101 : 197 + rand() * 58
      pixels[i] = v
      pixels[i + 1] = v * (wear ? 0.71 : 1)
      pixels[i + 2] = v * (wear ? 0.5 : 1)
      pixels[i + 3] = 255
    }
  }
  const map = new T.DataTexture(pixels, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.colorSpace = T.SRGBColorSpace
  map.needsUpdate = true
  return map
}

export function createDestruction(scene) {
  const root = new T.Group()
  root.visible = false
  scene.add(root)
  const grain = finish(true),
    paint = finish(false)
  const box = new T.BoxGeometry()
  const timber = new T.MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: 0.023, roughness: 0.83 })
  const lacquer = new T.MeshStandardMaterial({
    map: paint,
    bumpMap: paint,
    bumpScale: 0.008,
    metalness: 0.39,
    roughness: 0.46,
  })
  const glazing = new T.MeshPhongMaterial({
    transparent: true,
    opacity: 0.38,
    shininess: 105,
    specular: 0xffffff,
    depthWrite: false,
  })
  const flame = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.59,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const smoke = new T.MeshBasicMaterial({ transparent: true, opacity: 0.22, depthWrite: false })
  const staticPools = [],
    effects = []
  function pool(geometry, material, count, animated = false) {
    const mesh = new T.InstancedMesh(geometry, material, count)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count = 0
    mesh.visible = false
    mesh.castShadow = mesh.receiveShadow = !material.transparent
    root.add(mesh)
    ;(animated ? effects : staticPools).push(mesh)
    return mesh
  }
  const planks = pool(box, timber, 256)
  const metal = pool(box, lacquer, 2048)
  const drums = pool(new T.CylinderGeometry(0.5, 0.5, 1, 18), lacquer, 448)
  const windows = pool(box, glazing, 32)
  const chunks = pool(box, timber, 112, true)
  const shards = pool(new T.TetrahedronGeometry(0.68), glazing, 160, true)
  const scrap = pool(box, lacquer, 232, true)
  const cloud = new T.IcosahedronGeometry(0.5, 1)
  const fire = pool(cloud, flame, 72, true),
    soot = pool(cloud, smoke, 100, true)
  const pose = new T.Object3D(),
    color = new T.Color()
  const tau = Math.PI * 2
  const steel = 0x5d6866,
    black = 0x202426,
    silver = 0xdedbc8,
    red = 0xc83918
  let c, turn
  // Local X follows the long axis of a barricade, Z its normal.
  function put(pool, x, y, z, w, h, d, tint, roll = 0, pitch = 0, yaw = 0) {
    if (pool.count >= pool.instanceMatrix.count) return
    pose.position.set(c.x + (turn ? z : x), y, c.z + (turn ? -x : z))
    pose.rotation.set(pitch, yaw + (turn ? Math.PI / 2 : 0), roll, 'YXZ')
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    pool.setMatrixAt(pool.count, pose.matrix)
    pool.setColorAt(pool.count++, color.set(tint))
  }
  function furniture(g) {
    if (c.kind === 'shutter' || c.kind === 'garage') {
      const f = Math.min(1, Math.max(0, (g.time - (c.changed ?? -1)) / 0.55))
      const rise = (c.open ? f : 1 - f) * 2.5
      const h = 2.72 - rise
      put(metal, 0, 2.72 - h / 2, 0, 3.38, h, 0.12, 0x405257)
      for (let i = 0; i < Math.floor(h / 0.18); i++)
        put(metal, 0, 2.68 - 0.18 * i, 0, 3.36, 0.025, 0.165, 0x818582)
      put(metal, 0, rise + 0.06, 0, 3.4, 0.11, 0.21, 0xc7994e)
      put(metal, 0, 2.89, 0, 3.52, 0.38, 0.38, black)
    } else if (c.kind === 'bench') {
      for (const s of [-1, 1]) put(metal, 0.79 * s, 0.23, 0, 0.09, 0.46, 0.61, steel)
      for (let i = 0; i < 4; i++) put(planks, 0, 0.46, 0.16 * i - 0.24, 2.14, 0.074, 0.14, 0x926947)
      put(planks, 0, 0.74, 0.295, 2.14, 0.28, 0.05, 0x975e33)
    } else {
      const t = c.hp ? 0 : Math.min(1, (g.time - c.brokenAt) / 0.68)
      if (!t) {
        put(planks, 0, 0.48, 0, 2.64, 0.94, 1.3, 0x97633e)
        put(planks, 0, 1.01, 0, 2.8, 0.12, 1.51, 0xd6ac7d)
        for (const s of [-1, 1])
          for (const v of [-1, 1]) put(metal, 1.28 * s, 1.3, 0.7 * v, 0.074, 2.6, 0.074, steel)
      }
      for (let i = 0; i < 10; i++)
        put(
          planks,
          (i - 4.5) * 0.28,
          2.63 - 2.37 * t * t,
          0,
          0.282,
          0.1,
          1.84,
          i % 2 ? 0xc0ad82 : 0x93492c,
          0,
          0.17 + t * 0.09,
        )
    }
  }
  function barrel() {
    const dent = 1 - c.hp / c.maxHp
    put(drums, 0, 0.549, 0, 0.694, 1.08, 0.694, red, 0.042 * dent)
    for (const y of [0.04, 0.34, 0.77, 1.08]) {
      put(drums, 0, y, 0, 0.728, 0.043, 0.728, black)
      put(drums, 0, y + 0.016, 0, 0.731, 0.01, 0.731, steel)
    }
    put(drums, 0, 1.097, 0, 0.666, 0.02, 0.666, steel)
    put(drums, 0.191, 1.122, 0.086, 0.093, 0.041, 0.093, black)
    put(drums, 0, 0.927, 0, 0.707, 0.064, 0.707, 0xfabe35)
    for (const s of [-1, 1]) {
      put(metal, 0, 0.55, s * 0.346, 0.245, 0.245, 0.013, 0xffe6c6, Math.PI / 4)
      put(metal, 0, 0.586, s * 0.357, 0.037, 0.119, 0.012, black)
      put(metal, 0, 0.484, s * 0.357, 0.041, 0.039, 0.012, black)
    }
  }
  function barrier() {
    const damage = 1 - c.hp / c.maxHp
    for (const s of [-1, 1]) {
      const x = s * 1.22
      put(metal, x, 0.89, 0, 0.119, 1.78, 0.116, steel)
      put(metal, x, 0.07, 0, 0.29, 0.14, 0.56, black)
      put(metal, x, 1.68, 0, 0.13, 0.127, 0.121, 0xff9b23)
    }
    for (let i = 0; i < 7; i++) {
      if (i === 2 && damage > 0.58) continue
      const y = 0.23 + 0.242 * i
      const rot = 0.016 * Math.cos(i + c.id) + (i === 5 ? damage * 0.12 : 0)
      put(planks, 0, y, 0, 3.23, 0.211, 0.121, [0xb78b5f, 0x92704a, 0x705038][i % 3], rot)
      for (const s of [-1, 1]) {
        const x = s * 1.19
        put(metal, x, y + x * rot, 0, 0.056, 0.055, 0.144, black)
      }
    }
    for (const s of [-1, 1]) {
      put(planks, 0, 0.925, s * 0.128, 3.32, 0.16, 0.098, 0xa48460, s * 0.448)
      put(metal, 0, 1.52, s * 0.082, 1.65, 0.147, 0.027, black)
      for (let j = -4; j <= 4; j++)
        put(metal, j * 0.178, 1.52, s * 0.104, 0.091, 0.156, 0.016, 0xffb52c, -0.48)
    }
  }
  function glass() {
    for (const s of [-1, 1]) {
      put(metal, s * 1.401, 1.175, 0, 0.098, 2.35, 0.15, steel)
      put(metal, 0, 1.174 + s * 1.134, 0, 2.8, 0.082, 0.132, black)
      put(metal, s * 1.4, 0.175, 0, 0.158, 0.35, 0.19, black)
      put(windows, s * 0.686, 1.167, 0, 1.316, 2.17, 0.029, 0x8cddf9)
      put(metal, s * 0.685, 1.113, 0, 1.315, 0.026, 0.034, silver)
      for (let j = 0; j < 7; j++)
        put(metal, s * (0.184 + 0.17 * j), 1.236, 0, 0.082, 0.116, 0.039, 0xfed48c, -0.48)
    }
    put(metal, 0, 1.17, 0, 0.064, 2.21, 0.092, steel)
  }

  // Closed-form ballistic arcs give identical trajectories at 30 and 144 Hz.
  // Stop fragments at ground contact, then let the debris fade into the floor.
  function scatter(t) {
    const barrel = c.kind === 'barrel',
      glass = c.kind === 'glass'
    const count = glass ? 26 : barrel ? 13 : 9
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + c.id * 1.4
      const power = barrel ? 3.9 : glass ? 1.38 : 0.94
      const kick = power * (0.81 + 0.4 * Math.sin(a * 7))
      const y0 = 0.28 + (i % 6) * (barrel ? 0.116 : 0.285)
      const end = (kick + Math.sqrt(kick * kick + 19.62 * y0)) / 9.81
      const flight = Math.min(t, end)
      const y = y0 + kick * flight - 4.905 * flight * flight
      const travel = flight * power
      const x = Math.sin(a) * (travel + (barrel ? 0 : 1.04)),
        z = Math.cos(a) * travel
      const h = glass ? 0.021 : 0.096
      const width = glass ? 0.37 : barrel ? 0.35 : 0.89
      const sink = Math.max(0, t - 2.25) * 0.37
      const spin = a + flight * 7
      put(
        glass ? shards : barrel ? scrap : chunks,
        x,
        y + h * 0.49 - sink,
        z,
        width,
        h,
        glass ? 0.141 : 0.214,
        glass ? 0xc2ecf6 : barrel ? (i % 2 ? red : steel) : 0xb4885c,
        Math.sin(spin) * Math.min(1, y),
        Math.cos(spin) * Math.min(1, y),
        spin,
      )
    }
    if (!barrel) return
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4 + c.id
      const r = 0.39 + t * (1.12 + 0.27 * Math.cos(a * 4))
      const scale = (1 + 0.3 * Math.sin(a)) * Math.min(1, 1.52 - t * 0.53)
      if (t < 0.62) {
        const f = (2.88 + 1.6 * Math.sin(a)) * (1 - t / 0.62)
        put(
          fire,
          Math.sin(a) * r,
          0.63 + t * 2.2,
          Math.cos(a) * r,
          f,
          f * 1.36,
          f,
          i % 2 ? 0xff6909 : 0xffe5a5,
          a,
        )
      }
      if (scale > 0)
        put(
          soot,
          Math.sin(a) * r + t * 0.42,
          0.63 + t * (1.94 + 0.64 * Math.cos(a)),
          Math.cos(a) * r,
          scale * r,
          scale * r * 1.1,
          scale * r,
          0x392c22,
          a,
        )
    }
  }
  function flush(list) {
    for (const mesh of list) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  }
  let lastTime = -1,
    previous = [],
    active = false
  function update(g) {
    root.visible = (g.phase === 'ground' || g.phase === 'drop') && Boolean(g.destructibles)
    if (!root.visible) return
    const changed =
      g.destructibles.length !== previous.length ||
      g.destructibles.some((o, i) => {
        const old = previous[i]
        return (
          (o.changed != null && lastTime < o.changed + 0.6) ||
          (o.kind === 'stall' && !o.hp && lastTime < o.brokenAt + 0.74) ||
          o.open !== old.open ||
          o.hp !== old.hp ||
          o.x !== old.x ||
          o.z !== old.z ||
          o.w !== old.w
        )
      })
    if (changed) {
      lastTime = g.time
      previous = g.destructibles.map(({ hp, x, z, w, open }) => ({ hp, x, z, w, open }))
      for (const m of staticPools) m.count = 0
      for (c of g.destructibles) {
        if (c.kind === 'rubble' || c.kind === 'pillar') continue
        if (!c.hp && c.kind !== 'stall') continue
        turn = c.d > c.w
        if (['bench', 'garage', 'shutter', 'stall'].includes(c.kind)) furniture(g)
        else if (c.kind === 'barrel') barrel()
        else if (c.kind === 'glass') glass()
        else barrier()
      }
      flush(staticPools)
    }
    const before = active
    active = false
    for (const m of effects) m.count = 0
    for (c of g.destructibles) {
      const t = g.time - c.brokenAt
      if (c.hp || t < 0 || t > 3) continue
      active = true
      turn = c.d > c.w
      scatter(t)
    }
    if (before || active) flush(effects)
  }
  function dispose() {
    scene.remove(root)
    const assets = new Set([grain, paint])
    for (const mesh of root.children) {
      assets.add(mesh)
      assets.add(mesh.geometry)
      assets.add(mesh.material)
    }
    for (const item of assets) item.dispose()
  }
  return { update, dispose }
}
