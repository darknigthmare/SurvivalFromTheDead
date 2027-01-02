import { surfaceChannels } from './surface-channels.mjs'
import * as T from 'three'
import { bevelled, detail } from './smoothing.mjs'
import { randomSource } from './world-art.mjs'

// Weathering reads pixel data back into JS. Keep these small working
// surfaces on the CPU until the texture is uploaded to WebGL.
export function paint(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d', { willReadFrequently: true }), width, height)
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  return map
}

// Paint mottled oxidation at several scales, then add fine machining marks.
export function weathering(ctx, random, amount = 38) {
  const { width, height } = ctx.canvas
  const octave = document.createElement('canvas')
  const tmp = octave.getContext('2d', { willReadFrequently: true })
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  for (const size of [8, 32, 128]) {
    octave.width = octave.height = size
    const pixels = tmp.createImageData(size, size)
    for (let i = 0; i < pixels.data.length; i += 4) {
      const light = random() > 0.6
      pixels.data[i] = light ? 254 : 49
      pixels.data[i + 1] = light ? 249 : 31
      pixels.data[i + 2] = light ? 228 : 27
      pixels.data[i + 3] = random() * amount
    }
    tmp.putImageData(pixels, 0, 0)
    ctx.drawImage(octave, 0, 0, width, height)
  }
  for (let i = 0; i < width * 2; i++) {
    const x = random() * width,
      y = random() * height
    ctx.fillStyle = random() > 0.45 ? '#ffe9c627' : '#241b1641'
    ctx.fillRect(x, y, random() * 2, random() ** 3 * 44)
  }
  const pixels = ctx.getImageData(0, 0, width, height)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = (random() - 0.5) * amount
    for (let k = 0; k < 3; k++) pixels.data[i + k] += value
  }
  ctx.putImageData(pixels, 0, 0)
  ctx.restore()
}

function patina(random) {
  return paint(512, 512, (c, w, h) => {
    c.fillStyle = '#ced0c9'
    c.fillRect(0, 0, w, h)
    for (const [x, y, a, b] of [
      [0, 0, w, 0],
      [0, 0, 0, h],
    ]) {
      const edge = c.createLinearGradient(x, y, a, b)
      edge.addColorStop(0, '#131413db')
      edge.addColorStop(0.005, '#e1d6b3a5')
      edge.addColorStop(0.02, '#5b40253c')
      edge.addColorStop(0.19, '#00000000')
      edge.addColorStop(0.76, '#00000000')
      edge.addColorStop(0.97, '#55483f4d')
      edge.addColorStop(1, '#0c0c0eca')
      c.fillStyle = edge
      c.fillRect(0, 0, w, h)
    }
    for (let i = 0; i < 10; i++)
      for (const [x, y] of [
        [18, 24 + i * 52],
        [494, 24 + i * 52],
        [24 + i * 52, 18],
        [24 + i * 52, 494],
      ]) {
        c.fillStyle = '#452e1e33'
        c.fillRect(x - 3, y, 6, random() * 75)
        const grad = c.createLinearGradient(x - 6, y - 5, x + 5, y + 6)
        grad.addColorStop(0, '#514c42')
        grad.addColorStop(0.43, '#fffae7')
        grad.addColorStop(0.8, '#312a21')
        grad.addColorStop(1, '#a5a18e')
        c.fillStyle = grad
        c.beginPath()
        c.arc(x, y, 5, 0, Math.PI * 2)
        c.fill()
      }
    weathering(c, random)
  })
}

export function fittings() {
  const random = randomSource(48717)
  const panel = patina(random)
  const fabric = paint(512, 512, (c, w, h) => {
    c.fillStyle = '#bcafa1'
    c.fillRect(0, 0, w, h)
    for (let x = -w; x < 2 * w; x += 128) {
      for (const s of [-1, 1]) {
        const line = new Path2D()
        line.moveTo(x, 0)
        line.lineTo(x + s * h, h)
        c.strokeStyle = '#352b1e63'
        c.lineWidth = 6
        c.stroke(line)
        c.strokeStyle = '#fff9e2'
        c.lineWidth = 1
        c.setLineDash([6, 3])
        c.stroke(line)
        c.setLineDash([])
      }
    }
    for (let i = 0; i < 14; i++) {
      const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      const x = random() * w,
        y = random() * h
      grad.addColorStop(0, '#100d0b72')
      grad.addColorStop(1, '#1c130a00')
      c.save()
      c.translate(x, y)
      c.rotate(random() * Math.PI)
      c.scale(1.7, 0.15)
      c.fillStyle = grad
      c.fillRect(0, 0, 128, 128)
      c.restore()
    }
    weathering(c, random, 62)
  })
  const window = paint(256, 256, (c, w, h) => {
    const glow = c.createLinearGradient(0, 0, 0, h)
    glow.addColorStop(0, '#aed3ec')
    glow.addColorStop(0.49, '#fffced')
    glow.addColorStop(0.73, '#ffd3a0')
    glow.addColorStop(1, '#93735a')
    c.fillStyle = glow
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 320; j++) {
      const x = random() * w,
        y = random() * h
      c.fillStyle = '#2e29211c'
      c.fillRect(x, y, random() * 5, random() * 90)
    }
    const shade = c.createRadialGradient(128, 128, 36, 128, 128, 130)
    shade.addColorStop(0, '#00000000')
    shade.addColorStop(0.8, '#280f0011')
    shade.addColorStop(1, '#281909e6')
    c.fillStyle = shade
    c.fillRect(0, 0, w, h)
  })
  const placard = paint(512, 256, (c, w, h) => {
    c.fillStyle = '#efebcb'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#93290d'
    c.fillRect(0, 0, w, 52)
    c.font = '900 38px sans-serif'
    c.fillStyle = '#faf8df'
    c.fillText('ATTENTION', 21, 40)
    c.fillStyle = '#18181b'
    c.font = 'bold 32px monospace'
    c.fillText('TYPE C   /   S.13', 22, 96)
    for (let i = 0; i < 34; i++) c.fillRect(22 + i * 6, 117, 1 + random() * 4, 89)
    for (let i = 0; i < 7; i++) c.fillRect(246, 117 + i * 14, 139 + 98 * random(), 6)
    c.font = 'bold 22px monospace'
    c.fillText('RAVITAILLEMENT    FR  043-017', 22, 238)
    weathering(c, random, 26)
  })
  return { panel, fabric, window, placard }
}

// Build one indexed mesh for many independently curved components, keeping
// smooth normals on cushions, glazing and the tapered rescue fuselage.
export function lofts(group, map, specular = 0x262522, emissive = false) {
  const pos = [],
    uv = [],
    indices = [],
    colors = []
  const color = new T.Color()
  function surface(u, v, fn, tint, repeat = 1, cut) {
    const start = pos.length / 3
    for (let j = 0; j <= v; j++)
      for (let i = 0; i <= u; i++) {
        const s = i / u,
          t = j / v
        const [x, y, z, shade = 1] = fn(s, t)
        pos.push(x, y, z)
        uv.push(...(typeof repeat === 'function' ? repeat(s, t) : [s * repeat, t]))
        color.set(tint)
        colors.push(color.r * shade, color.g * shade, color.b * shade)
        if (i < u && j < v && !cut?.((i + 0.5) / u, (j + 0.5) / v)) {
          const n = start + j * (u + 1) + i
          indices.push(n, n + 1, n + 1 + u, n + 1, n + 2 + u, n + 1 + u)
        }
      }
  }
  function flush() {
    const geo = new T.BufferGeometry()
    geo.setIndex(indices)
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.computeVertexNormals()
    const base = { map: map || null, vertexColors: true, side: T.DoubleSide }
    const channels = !emissive && surfaceChannels('fabric', map)
    const mat = emissive
      ? new T.MeshBasicMaterial(base)
      : channels
        ? new T.MeshStandardMaterial({ ...base, ...channels })
        : new T.MeshPhongMaterial({ ...base, specular, shininess: 28 })
    const mesh = new T.Mesh(geo, mat)
    mesh.castShadow = mesh.receiveShadow = !emissive
    group.add(mesh)
  }
  return { surface, flush }
}

export function finishMetal(group, maps) {
  const replacements = new Map()
  for (const mesh of group.children) {
    const old = mesh.material
    if (!old?.isMeshLambertMaterial) continue
    if (!replacements.has(old)) {
      const deck = old.map === maps.deck
      const paint = old.map === maps.panel
      const material = new T.MeshPhongMaterial({
        vertexColors: true,
        map: old.map,
        specular: deck ? 0x797470 : paint ? 0x302a26 : 0x252327,
        shininess: deck ? 29 : paint ? 23 : 45,
      })
      if (deck || paint) {
        material.bumpMap = old.map
        material.bumpScale = deck ? 0.009 : 0.004
        material.specularMap = old.map
      }
      if (detail.fine) bevelled(material)
      replacements.set(old, material)
    }
    mesh.material = replacements.get(old)
  }
  for (const mat of replacements.keys()) mat.dispose()
}
