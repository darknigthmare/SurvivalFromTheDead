import * as T from 'three'

// Données linéaires. L'axe V des DataTexture est orienté vers le haut.
// Ne jamais échantillonner le tissu voisin dans une tuile de l'atlas.
export function bakeChannels(bytes, w, h, tile = 0, slope = 1.15) {
  const packed = new Uint8ClampedArray(bytes.length)
  const normals = new Uint8ClampedArray(bytes.length)
  const dx = tile || w,
    dy = tile || h
  for (let y = 0; y < h; y++) {
    const row = y % dy
    for (let x = 0; x < w; x++) {
      const col = x % dx
      const i = 4 * (y * w + x)
      const l = bytes[col ? i - 4 : i]
      const r = bytes[col + 1 < dx ? i + 4 : i]
      const b = bytes[row ? i - 4 * w : i]
      const t = bytes[row + 1 < dy ? i + 4 * w : i]
      const nx = (slope * (l - r)) / 255,
        ny = (slope * (b - t)) / 255
      const inv = 127.5 / Math.sqrt(1 + nx * nx + ny * ny)
      normals[i] = 127.5 + nx * inv
      normals[i + 1] = 127.5 + ny * inv
      normals[i + 2] = 127.5 + inv
      normals[i + 3] = 255
      // Approximation locale du ciel masqué. Deux rayons de voisinage,
      // aucune ombre peinte sur le sommet d'un rivet ou sur une pente plane.
      const level = bytes[i]
      const small = (l + r + b + t) * 0.25
      const wide =
        col >= 4 && col + 4 < dx && row >= 4 && row + 4 < dy
          ? (bytes[i - 16] + bytes[i + 16] + bytes[i - 16 * w] + bytes[i + 16 * w]) * 0.25
          : small
      packed[i] = Math.max(92, 255 - 1.42 * Math.max(0, small - level) - 0.56 * Math.max(0, wide - level))
      packed[i + 1] = bytes[i + 1]
      packed[i + 2] = bytes[i + 2]
      packed[i + 3] = level
    }
  }
  function map(raw, name) {
    const tex = new T.DataTexture(new Uint8Array(raw.buffer), w, h)
    tex.generateMipmaps = true
    tex.magFilter = T.LinearFilter
    tex.minFilter = T.LinearMipmapLinearFilter
    tex.name = name
    tex.needsUpdate = true
    return tex
  }
  return {
    normal: map(normals, 'Normales tangentes'),
    orm: map(packed, 'Occlusion • rugosité • métal • relief'),
  }
}

const baked = new WeakMap()
// Le rendu léger garde les reliefs simples. Les lots physiques de chaque
// secteur partagent une seule paire de cartes par texture de base.
export function surfaceChannels(key, base) {
  if (!base?.image?.width || !base.userData.resolveSurface) return null
  let pair = baked.get(base)
  if (!pair) {
    const image = base.image
    const scale = Math.min(1, (base.userData.specimen ? 1024 : 512) / Math.max(image.width, image.height))
    const w = Math.round(image.width * scale),
      h = Math.round(image.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const c = canvas.getContext('2d')
    c.translate(0, h)
    c.scale(1, -1)
    c.drawImage(image, 0, 0, w, h)
    const data = c.getImageData(0, 0, w, h).data
    let measured
    if (base.userData.specimen) {
      c.drawImage(base.userData.specimen, 0, 0, w, h)
      measured = c.getImageData(0, 0, w, h).data
    }
    const metal = key === 'steel' || key === 'deck'
    const rough = { steel: 131, deck: 144, tile: 91, road: 216, facade: 202, fabric: 222 }[key] ?? 212
    for (let i = 0; i < data.length; i += 4) {
      // La luminance de la photographie n'est qu'un indice de relief.
      // Les zones de corrosion suppriment la réflexion de l'acier nu.
      const red = data[i],
        blue = data[i + 2]
      const value = red * 0.22 + data[i + 1] * 0.7 + blue * 0.08
      const oxide = Math.max(0, Math.min(1, (red - blue - 9) * 0.028))
      data[i] = value
      data[i + 1] = measured ? measured[i] : rough + 0.32 * (130 - value) + (metal ? 58 * oxide : 0)
      data[i + 2] = metal ? (1 - oxide) * (34 + value * 0.72) : 0
    }
    pair = bakeChannels(data, w, h, 0, metal ? 1.37 : 0.84)
    for (const map of [pair.normal, pair.orm]) {
      map.wrapS = base.wrapS
      map.wrapT = base.wrapT
      map.repeat.copy(base.repeat)
      map.offset.copy(base.offset)
      map.anisotropy = 2
      map.name = key + ' · ' + map.name
    }
    baked.set(base, pair)
  }
  return {
    normalMap: pair.normal,
    aoMap: pair.orm,
    roughnessMap: pair.orm,
    metalnessMap: pair.orm,
    roughness: 1,
    metalness: 1,
  }
}
