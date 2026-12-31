import { DataTexture, LinearFilter, LinearMipmapLinearFilter } from 'three'

// Procedural details use the same nine UV islands as the original colour
// atlas. Red is relief, green perceptual roughness, blue metalness. Build
// just one texture for the entire crowd; camera motion never reseeds it.
function surfaceDetails(n) {
  const edge = n * 3
  const pixels = new Uint8ClampedArray(edge * edge * 4)
  const roughness = [147, 146, 153, 214, 209, 211, 114, 192, 161]
  let seed = 217
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296 - 0.5
  }
  for (let id = 0; id < 9; id++) {
    const tx = (id % 3) * n,
      ty = (2 - Math.floor(id / 3)) * n
    const fabric = id === 3 || id === 4 || id === 5 || id === 7
    const twill = id === 4 || id === 5
    const woven = new Float32Array(n * 2)
    for (let i = 0; i < woven.length; i++) woven[i] = Math.cos(i * Math.PI * (twill ? 0.51 : 0.44))
    for (let j = 0; j < n; j++) {
      const lathe = noise()
      for (let i = 0; i < n; i++) {
        const offset = ((ty + j) * edge + tx + i) * 4
        const grain = noise()
        let relief = 128,
          r = roughness[id],
          alloy = 0
        if (fabric) {
          const weft = woven[j],
            warp = woven[i],
            rib = twill ? woven[j + i] : warp * weft
          const thread = (warp + weft + rib * 1.63) * 0.28
          const stitch = id === 7 && j % 30 < 2 ? 1 : 0
          relief += 69 * thread + 22 * grain + 23 * stitch
          r += 16 * thread - 38 * grain - 14 * stitch
        } else if (id === 6) {
          const wear = noise() > 0.476 ? 1 : 0
          relief += 23 * lathe + 12 * grain - 36 * wear
          alloy = 158 + 35 * grain + 45 * wear
          r += 52 * lathe + 27 * grain - 28 * wear
        } else {
          const follicle = noise() > 0.455 ? 1 : 0
          relief += 19 * grain - 29 * follicle
          r += 23 * grain + 13 * follicle
        }
        pixels[offset] = relief
        pixels[offset + 1] = r
        pixels[offset + 2] = alloy
        pixels[offset + 3] = 255
      }
    }
  }
  const map = new DataTexture(new Uint8Array(pixels.buffer), edge, edge)
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.anisotropy = 4
  map.name = 'Massilia • peau, métal et tissage'
  map.needsUpdate = true
  return map
}

export const finishes = surfaceDetails(192)
