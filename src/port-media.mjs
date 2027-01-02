import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// Decode once before entering WebGL. Keeping the original pixels here allows
// world disposal and recreation without downloading the materials again.
const files = [
  new URL('./art/port-surfaces.webp', import.meta.url).href,
  new URL('./art/port-sky.webp', import.meta.url).href,
  new URL('./art/asphalt_02_diff_1k.webp', import.meta.url).href,
  new URL('./art/asphalt_02_rough_1k.webp', import.meta.url).href,
]
const scannerURL = new URL('./art/scanner.glb', import.meta.url).href
let loading, atlas, panorama, asphalt, rough, scanner
export async function preparePort() {
  if (!loading)
    loading = Promise.all([
      ...files.map(async (src) => {
        const image = new Image()
        image.src = src
        await image.decode()
        return image
      }),
      new GLTFLoader().loadAsync(scannerURL),
    ])
  try {
    ;[atlas, panorama, asphalt, rough, scanner] = await loading
  } catch (error) {
    loading = null
    throw error
  }
}

// Retain the source mesh in CPU memory. Each game owns the GPU buffers.
export function scanUnit() {
  if (!scanner) return null
  const unit = scanner.scene.clone()
  unit.traverse((part) => {
    if (!part.isMesh) return
    part.geometry = part.geometry.clone()
    part.material = part.material.clone()
    part.castShadow = part.receiveShadow = true
  })
  return unit
}

// A gutter keeps the four materials independent down to the last mip.
export function asphaltTile() {
  if (!asphalt || !rough) return null
  const tex = new T.Texture(asphalt)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 6
  tex.name = 'Asphalt 02 · Rob Tuytel'
  tex.needsUpdate = true
  tex.userData.specimen = rough
  return tex
}

export function surface(column, row) {
  if (!atlas) return null
  const side = atlas.width / 2
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side - 8
  const ctx = canvas.getContext('2d')
  ctx.drawImage(
    atlas,
    side * column + 4,
    side * row + 4,
    canvas.width,
    canvas.height,
    0,
    0,
    canvas.width,
    canvas.height,
  )
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = column === 1 ? T.MirroredRepeatWrapping : T.RepeatWrapping
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  return map
}

export function portSky() {
  const sky = new T.Texture(panorama)
  sky.wrapS = T.RepeatWrapping
  sky.colorSpace = T.SRGBColorSpace
  sky.needsUpdate = true
  return sky
}

// Low-resolution radiance probe for metal and diffuse sky bounce.
// The full panorama is sampled independently by the background and sea.
export function environmentMap() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (panorama) ctx.drawImage(panorama, 0, 0, 512, 256)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.mapping = T.EquirectangularReflectionMapping
  return map
}
