import * as T from 'three'
import { cloudRadius, smoke } from './senses.mjs'
import { contactMaterial } from './models-blades.mjs'
import { signalModels, throwableGeometry, throwableModels } from './models-throwables.mjs'
import { skyBeacon } from './throwables.mjs'

// Engins en vol, fumée, souffle et éclats. Tout est dérivé de l'heure et des
// événements du jeu : la cadence d'affichage ne change ni portée ni durée.
const capacity = { puffs: 8 * 30 + 48, sparks: 40 }
const hash = (n) => {
  const v = Math.sin(n * 127.1) * 43758.5453
  return v - Math.floor(v)
}
function billboards(count, additive) {
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  const spot = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  const look = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage)
  const seed = new T.InstancedBufferAttribute(new Float32Array(count), 1).setUsage(T.DynamicDrawUsage)
  geo.setAttribute('spot', spot)
  geo.setAttribute('look', look)
  geo.setAttribute('seed', seed)
  geo.instanceCount = 0
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: `attribute vec4 spot,look;attribute float seed;varying vec2 v;varying vec4 tint;varying float s,near;
      void main(){
        v=position.xy;tint=look;s=seed;
        vec4 c=modelViewMatrix*vec4(spot.xyz,1.);
        float a=seed*6.283,co=cos(a),si=sin(a);
        c.xy+=mat2(co,-si,si,co)*position.xy*spot.w;
        near=smoothstep(.12,1.1,-c.z);
        gl_Position=projectionMatrix*c;
      }`,
    fragmentShader: `varying vec2 v;varying vec4 tint;varying float s,near;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
      void main(){
        float r=length(v);
        float w=n(v*2.3+s*37.)*.62+n(v*5.1-s*19.)*.38;
        float a=smoothstep(1.,${additive ? '.0' : '.28'},r+(w-.5)*.55)*tint.a*near;
        if(a<.004)discard;
        ${additive ? 'vec3 c=tint.rgb*(.55+.9*w);' : 'vec3 c=tint.rgb*(.72+.42*w+.1*v.y);'}
        gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.visible = false
  return {
    mesh,
    reset: () => (geo.instanceCount = 0),
    put(x, y, z, size, r, g, b, a, s) {
      const i = geo.instanceCount
      if (i >= count || a <= 0 || size <= 0) return
      spot.setXYZW(i, x, y, z, size)
      look.setXYZW(i, r, g, b, a)
      seed.setX(i, s)
      geo.instanceCount++
    },
    flush() {
      mesh.visible = geo.instanceCount > 0
      if (!mesh.visible) return
      spot.needsUpdate = look.needsUpdate = seed.needsUpdate = true
    },
    dispose() {
      geo.dispose()
      mat.dispose()
    },
  }
}

export function createThrowArt(scene) {
  const root = new T.Group()
  root.name = 'Engins et fumée'
  const veil = billboards(capacity.puffs, false),
    glare = billboards(capacity.sparks, true)
  veil.mesh.renderOrder = 4
  glare.mesh.renderOrder = 5
  root.add(veil.mesh, glare.mesh)
  scene.add(root)
  const pools = new Map()
  const pose = new T.Object3D()
  let bursts = []
  const pool = (kind, economy) => {
    let mesh = pools.get(kind)
    if (!mesh) {
      mesh = new T.InstancedMesh(throwableGeometry(kind), contactMaterial(economy), 24)
      mesh.name = 'Vol · ' + kind
      mesh.frustumCulled = false
      pools.set(kind, mesh)
      root.add(mesh)
    }
    mesh.material = contactMaterial(economy)
    mesh.castShadow = !economy
    return mesh
  }
  return {
    root,
    reset() {
      bursts = []
      veil.reset()
      glare.reset()
      veil.flush()
      glare.flush()
      for (const m of pools.values()) m.visible = false
    },
    event(e, time) {
      if ((e.type === 'explosion' && e.kind === 'grenade') || e.type === 'flash' || e.type === 'blaze')
        bursts.push({ type: e.type, x: e.x, y: e.y, z: e.z, at: time })
      if (bursts.length > 12) bursts.shift()
    },
    update(g, { economy = false, flashes = true, light = 1 } = {}) {
      const time = g.time
      for (const m of pools.values()) m.count = 0
      for (const item of g.throws ?? []) {
        if (!throwableModels.includes(item.kind) && !signalModels.includes(item.kind)) continue
        const mesh = pool(item.kind, economy)
        if (mesh.count >= 24) continue
        const roll = item.still ? 0 : time * 9 + item.id
        pose.position.set(item.x, item.y + (item.still ? 0 : 0.01), item.z)
        pose.rotation.set(item.still ? Math.PI / 2 : roll, item.id * 1.7 + roll * 0.31, 0, 'YXZ')
        pose.updateMatrix()
        mesh.setMatrixAt(mesh.count++, pose.matrix)
      }
      if (g.decoy?.beacon) {
        const lit = g.decoy.flare
        const mesh = pool(lit ? 'fusee' : 'balise', economy)
        if (mesh.count < 24) {
          pose.position.set(g.decoy.x, (g.decoy.y || 0) + (lit ? 0.018 : 0.055), g.decoy.z)
          pose.rotation.set(lit ? Math.PI / 2 : 0, 0.7, 0, 'YXZ')
          pose.updateMatrix()
          mesh.setMatrixAt(mesh.count++, pose.matrix)
        }
      }
      for (const m of pools.values()) {
        m.visible = m.count > 0
        if (m.visible) m.instanceMatrix.needsUpdate = true
      }
      veil.reset()
      glare.reset()
      const shade = 0.52 * light
      for (const c of g.clouds ?? []) {
        const r = cloudRadius(c, time)
        if (!r) continue
        const age = time - c.start,
          left = c.until - time,
          k = r / smoke.radius
        const n = economy ? 15 : 30
        // Cœur opaque : ce que l'IA ne voit plus, le joueur ne le voit plus.
        for (let i = 0; i < 3; i++)
          veil.put(c.x, c.y + r * (0.22 + 0.2 * i), c.z, r * 0.72, shade, shade, shade * 1.02, Math.min(1, k * 1.4) * Math.min(1, left / smoke.fade), 0.2 + i * 0.3)
        for (let i = 0; i < n; i++) {
          // Répartition de Fibonacci dans la demi-boule que lit l'IA.
          const s = hash(i + (c.id ?? 0) * 31),
            a = i * 2.39996 + age * 0.05 * (s - 0.4)
          const h = (i + 0.5) / n
          const radial = Math.sqrt(1 - h * h) * (0.3 + 0.62 * Math.sqrt(s))
          const tone = shade * (0.86 + 0.22 * hash(i * 3.1) + 0.12 * h)
          veil.put(
            c.x + Math.cos(a) * radial * r,
            c.y + 0.35 + h * r * 0.68 + 0.08 * Math.sin(age * 0.7 + i),
            c.z + Math.sin(a) * radial * r,
            r * (economy ? 0.62 : 0.5) * (0.85 + 0.35 * s),
            tone * 0.97, tone, tone * 1.02,
            0.86 * Math.min(1, k * 1.6) * Math.min(1, left / smoke.fade + 0.05),
            s + age * 0.012 * (s > 0.5 ? 1 : -1),
          )
        }
      }
      // Fusée au sol : flamme courte, fumée rousse qui monte.
      if (g.decoy?.flare) {
        const d = g.decoy,
          y = (d.y || 0) + 0.05,
          x = d.x + Math.sin(0.7) * 0.11,
          z = d.z + Math.cos(0.7) * 0.11
        glare.put(x, y + 0.03, z, 0.5 + 0.05 * Math.sin(time * 37), 1.9, 0.34, 0.2, 0.55, 0.1)
        glare.put(x, y + 0.02, z, 0.13, 3, 1.9, 1.5, 0.95, 0.6)
        for (let i = 0; i < 4; i++) {
          const q = (time * 2.6 + i / 4) % 1
          glare.put(x + Math.sin(i * 2.4 + time) * q * 0.16, y + q * 0.34, z + Math.cos(i * 2.4) * q * 0.16, 0.05 * (1 - q), 2.6, 0.9, 0.4, 1 - q, hash(i))
        }
        for (let i = 0; i < 7; i++) {
          const q = (time * 0.24 + i / 7) % 1
          veil.put(x + q * 0.5 * Math.sin(i), y + 0.15 + q * 2.3, z + q * 0.4, 0.1 + q * 0.5, 0.62 * light + 0.16, 0.3 * light + 0.05, 0.27 * light + 0.04, 0.34 * (1 - q) * Math.min(1, q * 6), hash(i))
        }
      }
      const sky = skyBeacon(g)
      if (sky) {
        glare.put(sky.x, sky.y, sky.z, sky.rising ? 1.2 : 8, 2.1, 0.62, 0.42, sky.rising ? 0.9 : 0.6 * sky.k, 0.1)
        glare.put(sky.x, sky.y, sky.z, sky.rising ? 0.45 : 2.1, 3, 2.5, 2.1, 1, 0.5)
        if (!sky.rising) veil.put(sky.x, sky.y + 2.1, sky.z, 0.75, 0.75, 0.55, 0.46, 0.9, 0.3)
        for (let i = 0; i < (economy ? 8 : 16); i++) {
          const q = (i + ((time * 2) % 1)) / (economy ? 8 : 16)
          veil.put(sky.x + Math.sin(i) * q * 0.9, sky.y + (sky.rising ? -q * 14 : 1 + q * 9), sky.z + q * q * 2, 0.3 + q * 1.1, 0.7 * light + 0.2, 0.52 * light + 0.1, 0.48 * light + 0.08, 0.3 * (1 - q), hash(i))
        }
      }
      bursts = bursts.filter((b) => time >= b.at && time - b.at < 2.2)
      for (const b of bursts) {
        const t = time - b.at
        if (b.type === 'flash') {
          if (flashes && t < 0.16) {
            const k = 1 - t / 0.16
            glare.put(b.x, b.y + 0.15, b.z, 0.8 + t * 16, 2.4, 2.5, 2.7, k, 0.2)
            glare.put(b.x, b.y + 0.15, b.z, 0.5 + t * 5, 3, 3, 3, k, 0.7)
          }
          if (t < 1.5)
            for (let i = 0; i < 5; i++)
              veil.put(b.x + Math.sin(i * 2.4) * t * 0.5, b.y + 0.2 + t * 0.6, b.z + Math.cos(i * 2.4) * t * 0.5, 0.25 + t * 0.55, shade, shade, shade, 0.3 * (1 - t / 1.5), hash(i))
          continue
        }
        if (b.type === 'blaze') {
          if (t < 0.45)
            for (let i = 0; i < 6; i++) {
              const a = i * 2.4
              glare.put(b.x + Math.sin(a) * t * 4, b.y + 0.15 + t * 1.6, b.z + Math.cos(a) * t * 4, 0.35 + t * 1.3, 1.7, 0.62, 0.14, 0.8 * (1 - t / 0.45), hash(i))
            }
          continue
        }
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4,
            s = hash(i + b.x),
            reach = (0.4 + s) * (1 - Math.exp(-t * 7))
          if (t < 0.3 && flashes)
            glare.put(b.x + Math.sin(a) * reach, b.y + 0.3 + s * t * 5, b.z + Math.cos(a) * reach, 0.5 + t * 4, 2, 0.95, 0.32, 0.85 * (1 - t / 0.3), s)
          veil.put(
            b.x + Math.sin(a) * reach * 1.5, b.y + 0.35 + t * (0.5 + s), b.z + Math.cos(a) * reach * 1.5,
            0.4 + reach * 0.75 + t * 0.35, 0.2 * light, 0.185 * light, 0.17 * light, 0.62 * (1 - t / 2.2), s,
          )
        }
      }
      veil.flush()
      glare.flush()
    },
    dispose() {
      scene.remove(root)
      veil.dispose()
      glare.dispose()
      for (const m of pools.values()) m.dispose()
      pools.clear()
    },
  }
}
// Épaisseur du nuage autour de l'œil : la vue du joueur se bouche aussi.
export function immersion(g, eye) {
  let k = 0
  for (const c of g.clouds ?? []) {
    const r = cloudRadius(c, g.time)
    if (r) k = Math.max(k, 1 - Math.hypot(eye.x - c.x, eye.y - c.y - 0.9, eye.z - c.z) / r)
  }
  return Math.min(1, Math.max(0, k * 2.2))
}
