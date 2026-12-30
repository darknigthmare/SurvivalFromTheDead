import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { wreck } from './world-layout.mjs'

const source = new URL('./art/wreck.glb', import.meta.url).href
let loading, template

export async function prepareWreck() {
  if (!loading) loading = new GLTFLoader().loadAsync(source)
  try {
    template = (await loading).scene
  } catch (error) {
    loading = null
    throw error
  }
}

// Each port owns its disposable GPU resources. The parsed, CPU-only template
// can be reused after a return to the refuge, even across renderer restarts.
function airframe(economy) {
  const instance = template.clone()
  const materials = new Map()
  let atlas
  instance.traverse((part) => {
    if (!part.isMesh) return
    const original = part.material
    if (!materials.has(original)) {
      const copy = original.clone()
      if (!atlas) {
        atlas = original.map.clone()
        atlas.anisotropy = economy ? 1 : 4
      }
      copy.map = atlas
      materials.set(original, copy)
    }
    part.material = materials.get(original)
    part.geometry = part.geometry.clone()
    part.castShadow = true
    part.receiveShadow = true
  })
  return instance
}

// A soft lens bloom over the orange beacon without extra point lights.
function signal() {
  const size = 64
  const pixels = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; ++i) {
    const x = ((i % size) + 0.5) / size - 0.5
    const y = (Math.floor(i / size) + 0.5) / size - 0.5
    const a = Math.max(0, 1 - 2 * Math.hypot(x, y))
    pixels.set([255, 68 + 187 * a ** 5, 14 + 241 * a ** 8, 255 * a ** 3], 4 * i)
  }
  const map = new T.DataTexture(pixels, size, size)
  map.needsUpdate = true
  map.magFilter = T.LinearFilter
  return new T.Sprite(
    new T.SpriteMaterial({
      map,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  )
}

export function wreckSite(city, economy = false) {
  if (!template) return () => {}
  const model = airframe(economy)
  model.position.set(wreck.x, 0, wreck.z)
  const recorder = model.getObjectByName('Recorder')
  // Economy bakes shadows at landing. The removable crate must leave no trace.
  if (economy)
    recorder.traverse((part) => {
      part.castShadow = false
    })
  const beacon = signal()
  beacon.position.set(wreck.radio.x - wreck.x + 0.198, 0.698, wreck.radio.z - wreck.z - 0.179)
  recorder.add(beacon)
  city.add(model)

  return (time, recovered) => {
    recorder.visible = !recovered
    if (recovered) return
    const pulse = Math.max(0, Math.cos(time * 5.2)) ** 6
    beacon.scale.setScalar(0.6 + 1.35 * pulse)
    beacon.material.opacity = 0.52 + 0.48 * pulse
  }
}
