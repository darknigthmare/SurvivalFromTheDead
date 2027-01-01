import { surfaceChannels } from './surface-channels.mjs'
import { outerRoads } from './outer-port.mjs'
import * as T from 'three'
import { asphaltTile, surface } from './port-media.mjs'
import { bounds, exits, obstacles, shore } from './world-layout.mjs'

export function randomSource(seed = 2027) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}

export function paint(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  draw(ctx, width, height)
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  return map
}

function grain(ctx, strength, random) {
  const { width, height } = ctx.canvas
  const data = ctx.getImageData(0, 0, width, height)
  for (let i = 0; i < data.data.length; i += 4) {
    const n = (random() - 0.5) * strength
    for (let k = 0; k < 3; k++) data.data[i + k] += n
  }
  ctx.putImageData(data, 0, 0)
}

function rect(ctx, color, x, y, w, h) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, h)
}

function weather(ctx, random, strength = 17) {
  const { width, height } = ctx.canvas
  for (let i = 0; i < width * 2; i++) {
    const x = random() * width,
      y = random() * height
    const length = (0.25 - random()) * random() * 95
    rect(ctx, random() < 0.6 ? '#33231810' : '#f5eada07', x, y, random() * 7, length)
  }
  grain(ctx, strength, random)
}

export function groundArt(night, random) {
  const size = bounds * 2 + 2
  const map = paint(2048, 2048, (c, w) => {
    c.scale(w / size, w / size)
    c.translate(size / 2, size / 2)
    rect(c, '#998f80', -size / 2, -size / 2, size, size)
    // Béton coulé par panneaux et chaussées.
    for (let x = -size / 2; x < size / 2; x += 6)
      for (let z = shore - 1; z < size / 2; z += 6)
        rect(c, random() > 0.5 ? '#c2b9a2' : '#b4aea0', x, z, 5.94, 5.94)
    const roads = [
      ...outerRoads,
      [0, 0, 15, 162],
      [-103 / 2, -34, 59, 8],
      [-34, -3, 94, 8],
      [-33, 0, 7, 162],
      [-49, 23, 64, 7],
      [0, -60, 162, 9],
      [0, 31, 162, 8],
      [0, 54, 162, 7],
      [37, 0, 7, 162],
      [-79, 15, 8, 192],
      [79, 15, 8, 192],
      [0, 78, 400, 8],
      [0, 96, 15, 30],
      [-60, 0, 6, 162],
    ]
    for (const [x, z, rw, rd] of roads) {
      rect(c, '#777674', x - rw / 2, z - rd / 2, rw, rd)
      if (rw > 250 || rd > 250)
        for (let i = 3; i < Math.max(rd, rw); i += 6) {
          if (rd > rw) rect(c, '#beb6a3', x, z - rd / 2 + i, 0.15, 2.46)
          else rect(c, '#beb6a3', x - rw / 2 + i, z, 2.46, 0.15)
        }
      if (rw < rd)
        for (const s of [-1, 1]) {
          rect(c, '#e1d8be', x + s * (rw / 2 - 0.55), z - rd / 2, 0.12, rd)
          rect(c, '#3c3a36', x + s * (rw / 2 - 0.1), z - rd / 2, 0.07, rd)
        }
    }
    // Chaussée périphérique, passages protégés et voies prioritaires.
    for (let i = 2 - bounds; i < bounds; i += 5) {
      rect(c, '#e1d8be', i, 78, 2.85, 0.17)
      if (i > shore) for (const x of [-79, 79]) rect(c, '#e1d8be', x, i, 0.16, 2.4)
    }
    for (const z of [74.6, 81.4]) rect(c, '#e1d8be', -bounds, z, 2 * bounds, 0.12)
    for (const x of [-54, 41])
      for (let j = 0; j < 8; j++) rect(c, '#dcd5be', x - 1.6, 74.4 + j * 0.96, 3, 0.52)
    for (const [x, z] of [
      [-79, 10],
      [79, -30],
    ])
      for (let j = 0; j < 8; j++) rect(c, '#dcd5be', x - 3.6 + j * 0.96, z - 1.5, 0.52, 3)
    for (let z = -79; z < bounds; z += 5) {
      rect(c, '#ded5bd', -0.18, z, 0.12, 2.4)
      rect(c, '#ded5bd', 0.06, z, 0.12, 2.4)
      for (const x of [-14, 34, 60]) rect(c, '#f8eaca', z, x, 2.5, 0.1)
    }
    for (const z of [-25, -6.8, 24, 49]) for (let i = -6.5; i < 7; i++) rect(c, '#d4cbb7', i, z, 0.55, 2.3)
    for (const { x, z, kind } of exits) {
      c.save()
      c.translate(x, z)
      c.fillStyle = '#384748'
      c.beginPath()
      c.arc(0, 0, 5.25, 0, Math.PI * 2)
      c.fill()
      c.lineWidth = 0.32
      c.strokeStyle = '#ffcb5c'
      c.stroke()
      if (kind === 'boat') {
        c.strokeStyle = '#7adaff'
        c.stroke()
        c.fillStyle = '#cef7ff'
        c.textAlign = 'center'
        c.font = '900 5px sans-serif'
        c.fillText('B', 0, 1.8)
      } else {
        for (const s of [-1, 1]) rect(c, '#dceae3', s * 1.1 - 0.35, -2, 0.7, 4)
        rect(c, '#dceae3', -1, -0.35, 2, 0.7)
      }
      c.restore()
    }
    for (let i = 0; i < 800; i++) {
      let x = (random() - 0.5) * size,
        z = (random() - 0.5) * size
      // Éclats, fissures et traces de pneus.
      c.beginPath()
      c.moveTo(x, z)
      for (let k = 0; k < 8; k++) {
        x += (random() - 0.35) * 0.8
        z += random() - 0.5
        c.lineTo(x, z)
      }
      c.strokeStyle = '#191e2255'
      c.lineWidth = 0.025 + random() * 0.05
      c.stroke()
    }
    for (let i = 0; i < 130; i++) {
      const x = (random() - 0.5) * 12,
        z = (random() - 0.5) * size
      const length = random() * 7,
        shift = random() * 2 - 1
      for (const s of [-1, 1]) {
        c.beginPath()
        c.moveTo(x + s * 0.94, z)
        c.quadraticCurveTo(x + s * 0.94, z + length * 0.45, x + s * 0.94 + shift, z + length)
        c.strokeStyle = '#2926213b'
        c.lineWidth = 0.22
        c.stroke()
      }
    }
    for (let i = 0; i < 8500; i++) {
      const x = (random() - 0.5) * size,
        z = (random() - 0.5) * size
      rect(
        c,
        random() < 0.7 ? '#24140932' : '#f0e2d936',
        x,
        z,
        0.04 + random() * 0.22,
        0.04 + random() * 0.23,
      )
    }
    // Real directional shadows are applied by the renderer. Only the local
    // contact darkening around obstacles belongs in the ground albedo.
    for (const { x, z, w, d, kind } of obstacles) {
      for (const r of [0.08, 0.17, 0.31, 0.52, 0.9]) {
        rect(c, '#0c182726', x - w / 2 - r, z - d / 2 - r, w + 2 * r, d + 2 * r)
      }
      if (kind === 'car') {
        c.fillStyle = '#291510b0'
        for (let i = 0; i < 92; i++) {
          const r = random() ** 2 * 0.25
          c.beginPath()
          c.arc(x + (random() - 0.5) * 5, z + (random() - 0.5) * 4, r, 0, Math.PI * 2)
          c.fill()
        }
      }
    }
    if (night) {
      for (let z = -67; z <= 72; z += 24) {
        for (const x of [-6, 6]) {
          const pool = c.createRadialGradient(x, z, 0, x, z, 9)
          pool.addColorStop(0, '#ffb762c9')
          pool.addColorStop(0.4, '#ffa6565c')
          pool.addColorStop(1, '#ff914700')
          rect(c, pool, x - 9, z - 9, 18, 18)
        }
      }
      for (const { x, z } of exits) {
        const grad = c.createRadialGradient(x, z, 0, x, z, 9)
        grad.addColorStop(0, '#2bf1d947')
        grad.addColorStop(1, '#2bf1d900')
        rect(c, grad, x - 9, z - 9, 18, 18)
      }
    }
  })
  map.anisotropy = 4
  return map
}

export function textureSet(random, night) {
  const facade =
    surface(0, 0) ??
    paint(512, 512, (c) => {
      rect(c, '#fffae8', 0, 0, 512, 512)
      for (let floor = 0; floor < 2; floor++) {
        const y = floor * 256
        rect(c, '#99897d', 0, y, 512, 12)
        rect(c, '#b3a498', 0, y + 12, 512, 12)
        for (let j = 0; j < 2; j++) {
          const x = 128 + j * 256
          rect(c, '#ad9c84', x - 57, y + 43, 114, 154)
          rect(c, '#fffceb', x - 57, y + 39, 114, 148)
          rect(c, '#383c40', x - 50, y + 44, 100, 147)
          rect(c, '#111a22', x - 45, y + 47, 90, 135)
          const light = night && j + floor === 1
          for (let pane = 0; pane < 3; pane++)
            for (let col = 0; col < 2; col++) {
              rect(
                c,
                light ? '#ffbf6a' : ['#3e4a4b', '#25363d', '#576262', '#102029'][Math.floor(random() * 4)],
                x - 43 + col * 44,
                y + 51 + pane * 43,
                40,
                40,
              )
            }
          for (const s of [-1, 1]) {
            const sx = x + s * 78 - 22
            rect(c, '#1c3037', sx, y + 40, 44, 154)
            for (let m = 0; m < 22; m++) rect(c, '#526962', sx + 3, y + 44 + m * 6, 38, 4)
          }
          rect(c, '#766d60', x - 68, y + 196, 136, 18)
          rect(c, '#fcfff5', x - 68, y + 188, 136, 11)
        }
      }
      weather(c, random)
    })
  const steel =
    surface(0, 1) ??
    paint(512, 512, (c) => {
      rect(c, '#999896', 0, 0, 512, 512)
      for (let i = 0; i < 512; i += 32) {
        rect(c, '#545659', i, 0, 5, 512)
        rect(c, '#b8b8b8', i + 6, 0, 9, 512)
        rect(c, '#fff5ec', i + 14, 0, 3, 512)
        rect(c, '#e0dbd5', i + 17, 0, 15, 512)
        for (const y of [15, 490]) rect(c, '#4e4b46', i + 22, y, 5, 6)
      }
      weather(c, random)
    })
  const rough =
    surface(1, 1) ??
    paint(512, 512, (c) => {
      rect(c, '#d2d1ca', 0, 0, 512, 512)
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 4000; i++) {
          const width = random() * (j + 1) ** 3
          rect(
            c,
            random() < 0.6 ? '#5c544910' : '#ffe6c420',
            random() * 512,
            random() * 512,
            width,
            width * random(),
          )
        }
      grain(c, 94, random)
    })
  const deck = paint(512, 1024, (c, w, h) => {
    const shade = c.createLinearGradient(0, 0, w, 0)
    shade.addColorStop(0, '#444a4a')
    shade.addColorStop(0.24, '#989c98')
    shade.addColorStop(0.5, '#aaadaa')
    shade.addColorStop(0.76, '#989c98')
    shade.addColorStop(1, '#444a4a')
    rect(c, shade, 0, 0, w, h)
    for (let i = 0; i < 24; i++) {
      const y = (i * h) / 24
      for (const x of [36, 111, 172, 244, 268, 340, 401, 476]) {
        rect(c, '#494c4c', x, y + 3, 4, 4)
        rect(c, '#d7e5df', x, y + 3, 4, 1)
      }
    }
    for (let i = 0; i < 1300; i++) {
      const x = random() * w,
        y = random() * h
      rect(c, random() < 0.7 ? '#30200c24' : '#ffffff21', x, y, random() * 1.7, random() * 66)
    }
    // Traces de contamination dans l'axe du passage.
    for (let j = 0; j < 42; j++) {
      const y = 290 + random() * 422
      const x = 256 + Math.sin(y * 0.018) * 41 + (random() - 0.5) * 95
      const size = random() ** 3 * 16 + 3
      for (let i = 0; i < 55; i++) {
        c.fillStyle = i % 4 === 0 ? '#802812de' : '#4b1108cf'
        const a = random() * Math.PI * 2
        const d = random() ** 3 * size * 2
        const radius = (0.3 + random() ** 3 * size * 0.8) / (1 + d * 0.08)
        c.beginPath()
        c.ellipse(
          x + d * Math.cos(a),
          y + d * Math.sin(a),
          radius * 0.78,
          radius * 1.55,
          -0.33,
          0,
          Math.PI * 2,
        )
        c.fill()
      }
    }
    grain(c, 39, random)
  })
  const skyline = paint(256, 256, (c) => {
    rect(c, '#889098', 0, 0, 256, 256)
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const on = night && random() < 0.23
        rect(c, '#445056', i * 32 - 1, j * 32 + 4, 32, 24)
        rect(c, on ? '#ffc27e' : random() > 0.4 ? '#313841' : '#5c6872', i * 32, j * 32 + 5, 28, 21)
        rect(c, '#d0c8b7', i * 32, j * 32 + 26, 32, 2)
      }
  })
  const labels = paint(1024, 1024, (c) => {
    const names = [
      'MASSILIA',
      'DOUANE',
      'CAFÉ • PORT',
      'QUARANTAINE',
      '04   /   FRET',
      'POLICE',
      'NEX—13',
      'SORTIE   ▼',
    ]
    for (let i = 0; i < 8; i++) {
      const y = i * 128
      rect(
        c,
        ['#123e46', '#9d3821', '#1c464c', '#db4423', '#1c363c', '#20374e', '#bb321b', '#215b4c'][i],
        0,
        y,
        1024,
        128,
      )
      rect(c, '#f9dfa6', 4, y + 4, 1016, 120)
      rect(c, '#000000a0', 8, y + 8, 1008, 112)
      c.fillStyle = '#fffbec'
      c.font = '900 96px sans-serif'
      c.textAlign = 'center'
      c.fillText(names[i], 512, y + 97, 992)
    }
    weather(c, random)
  })
  const caution = paint(256, 128, (c) => {
    rect(c, '#141920', 0, 0, 256, 128)
    c.fillStyle = '#ffbb2a'
    for (let x = -128; x <= 256; x += 128) {
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x + 64, 0)
      c.lineTo(x + 192, 128)
      c.lineTo(x + 128, 128)
      c.fill()
    }
    weather(c, random, 33)
  })
  const flare = paint(128, 128, (c) => {
    const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, '#ffffffff')
    grad.addColorStop(0.09, '#ffffffe7')
    grad.addColorStop(0.28, '#ffffff6f')
    grad.addColorStop(0.62, '#ffffff1d')
    grad.addColorStop(1, '#ffffff00')
    rect(c, grad, 0, 0, 128, 128)
  })
  return { facade, steel, rough, labels, caution, flare, skyline, deck }
}

// Preserve metre-scale painted markings, mix two scales of aggregate and
// modulate gloss with damp areas. One ground draw, independent of street count.
export function roadSurface(night, random, economy = false) {
  const map = groundArt(night, random)
  const aggregate =
    (!economy ? asphaltTile() : null) ??
    surface(1, 0) ??
    paint(64, 64, (c) => {
      rect(c, '#777777', 0, 0, 64, 64)
      grain(c, 60, random)
    })
  const depth = bounds - shore + 2
  map.repeat.y = depth / (2 * bounds + 2)
  aggregate.repeat.set((2 * bounds + 2) / 4, depth / 4)
  aggregate.userData.resolveSurface = !economy
  const rain = { value: 0 }
  const mat = new T.MeshStandardMaterial({
    map,
    roughness: 0.74,
    metalness: 0.015,
    bumpMap: aggregate,
    bumpScale: 0.055,
    ...surfaceChannels('road', aggregate),
  })
  mat.userData.wetness = rain
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.streetRain = rain
    shader.fragmentShader = 'uniform float streetRain;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec3 gravel=texture2D(bumpMap,vBumpMapUv).rgb;
      float wear=texture2D(bumpMap,mat2(.72,.69,-.69,.72)*vBumpMapUv*.41).r;
      float damp=smoothstep(.22,.37,1.-texture2D(bumpMap,vBumpMapUv*.28,2.).r-.58);
      float puddle = smoothstep(.1,.45,damp+.1*wear);
      float wet = streetRain*(.33+.67*puddle);
      float aggregate=clamp(0.23+gravel.g*2.35+wear*1.1,.33,1.52);
      diffuseColor.rgb*=aggregate*(.86-damp*.17-wet*.26);
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      roughnessFactor=mix(clamp(.43+.46*roughnessFactor+.17*aggregate-damp*.22,.47,.97),.17,wet);
    `,
      )
  }
  return mat
}
