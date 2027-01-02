import { paint, randomSource } from './world-art.mjs'

// Les surfaces accessoires sont rangées dans deux atlas. Les UV gardent
// une marge pour éviter les coutures dans les niveaux de détail lointains.
const opaque = [
  'window',
  'enamel',
  'rope',
  'grille',
  'roof',
  'timber',
  'shutter',
  'stone',
  'front',
  'rear',
  'plate',
  'tarmac',
  'crate',
  'poster',
  'seal',
  'drain',
]
const cutouts = [
  'palm',
  'weeds',
  'iron',
  'ivy',
  'mesh',
  'vents',
  'rag',
  'wheel',
  'leaves',
  'paper',
  'danger',
  'crossing',
  'stop',
  'spray',
  'stains',
  'tape',
]

function tile(name) {
  const opaqueIndex = opaque.indexOf(name)
  const i = opaqueIndex < 0 ? cutouts.indexOf(name) : opaqueIndex
  return [
    opaqueIndex < 0 ? 'cutouts' : 'details',
    0.242,
    0.242,
    (i % 4) * 0.25 + 0.004,
    0.75 - Math.floor(i / 4) * 0.25 + 0.004,
  ]
}

// Verre, laque et optiques brillent, le bois et la pierre non. Un seul matériau
// suffit : l'éclat se lit dans la case de l'atlas.
const gloss = { window: [0.07, 0.3], enamel: [0.3, 0.12], front: [0.12, 0.2], rear: [0.16, 0.1], plate: [0.4, 0], drain: [0.5, 0.4] }
export function lacquer(material) {
  const compile = material.onBeforeCompile,
    cells = Object.entries(gloss).map(([name, [rough, metal]]) => {
      const i = opaque.indexOf(name)
      return `if(place.x==${(i % 4).toFixed(1)}&&place.y==${(3 - Math.floor(i / 4)).toFixed(1)}){shine=${rough.toFixed(2)};alloy=${metal.toFixed(2)};}`
    })
  material.onBeforeCompile = function (shader, renderer) {
    compile?.call(this, shader, renderer)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor=roughness;
        float alloy=0.;
        float glare=0.;
        {
          vec2 place=floor(vMapUv*4.);
          float shine=-1.;
          ${cells.join('\n          ')}
          // La rouille et la poussière ternissent la laque là où le motif fonce.
          float worn=1.-smoothstep(.25,.72,dot(texture2D(map,vMapUv).rgb,vec3(.333)));
          if(shine>0.){glare=shine<.1?4.2:1.7*(1.-.7*worn);}
          if(shine>0.)roughnessFactor=mix(shine,min(1.,shine+.45),shine<.1?0.:worn);
        }`,
      )
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=alloy;')
      // La rue assombrit l'ambiance, pas le ciel reflété dans une vitre.
      .replace(
        '#include <aomap_fragment>',
        '#include <aomap_fragment>\nreflectedLight.indirectSpecular*=1.+glare;',
      )
  }
  material.customProgramCacheKey = () => 'laque'
  return material
}

export function face(b, vertices, name, color = 0xffffff) {
  b.quad(vertices, color, ...tile(name))
}
// Une portion [u0, v0, u1, v1] du motif. Une tôle découpée en bandes garde
// ainsi un seul dessin continu.
export function strip(b, vertices, name, color, [u0, v0, u1, v1]) {
  const [key, w, h, ox, oy] = tile(name)
  b.quad(vertices, color, key, w * (u1 - u0), h * (v1 - v0), ox + w * u0, oy + h * v0)
}
export function decal(b, name, x, y, z, w, h, yaw, color = 0xffffff) {
  b.wall(x, y, z, w, h, yaw, color, ...tile(name))
}

function draw(c, name, r) {
  function fill(color, x = 0, y = 0, w = 256, h = 256) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function line(color, width, ...points) {
    c.beginPath()
    c.strokeStyle = color
    c.lineWidth = width
    for (const [x, y] of points) c.lineTo(x, y)
    c.stroke()
  }
  function disk(x, y, radius, fill) {
    c.fillStyle = fill
    c.beginPath()
    c.arc(x, y, radius, 0, Math.PI * 2)
    c.fill()
  }
  function text(txt, x, y, size, color = '#fff', max = 225) {
    c.font = '900 ' + size + 'px sans-serif'
    c.textAlign = 'center'
    c.fillStyle = color
    c.fillText(txt, x, y, max)
  }
  function fade(...colors) {
    const grad = c.createLinearGradient(0, 0, 0, 256)
    colors.forEach((v, i) => grad.addColorStop(i / (colors.length - 1), v))
    fill(grad)
  }
  function grime(n = 340) {
    for (let i = 0; i < n; i++) {
      const x = r() * 256,
        y = r() * 256
      fill(r() > 0.45 ? '#140e094d' : '#fff7e22a', x, y, r() * 5, r() ** 3 * 29 + 1)
    }
  }
  switch (name) {
    case 'window': {
      fade('#14191c', '#556368', '#778285', '#465057', '#18252b', '#0e1418')
      for (let j = 0; j < 38; j++) fill('#11151733', r() * 256, 179 - r() * 102, r() * 35, 180)
      for (let i = 0; i < 5; i++) line('#c4d2d320', r() * 11, [r() * 130, 192], [r() * 110 + 89, 28])
      for (let i = 0; i < 11; i++) {
        const a = i * 2.39
        let x = 169,
          y = 76
        for (let j = 1; j <= 7; j++) {
          const u = x + 6 * Math.cos(a) + r() * 7 - 3.5,
            v = y + 9 * Math.sin(a) + r() * 8 - 4
          line('#d0d5ccbd', 1.4, [x, y], [u, v])
          x = u
          y = v
        }
      }
      for (let j = 0; j < 10; j++) disk(166 + r() * 10, 74 + r() * 12, r() * 4, '#c7cdbc97')
      for (let i = 0; i < 31; i++) fill('#00000011', r() * 256, 0, 1.3, 256)
      break
    }
    case 'enamel':
      fade('#9c9b9b', '#e6e5e3', '#e9e9de', '#bfc1bf', '#b8bab6', '#7f807b', '#565348')
      for (let i = 0; i < 360; i++) {
        fill('#301c1255', r() * 256, 256 - r() ** 3 * 142, r() * 6, 3 + r() * 8)
        line('#f9efce41', r() * 1.7, [24 + r() * 206, 150 + r() * 89], [r() * 256, 169 + r() * 54])
      }
      grime(120)
      break
    case 'wheel':
      disk(128, 128, 127, '#0c0f11')
      for (const [size, col] of [
        [121, '#2e302f'],
        [117, '#161718'],
        [96, '#393634'],
        [91, '#242326'],
        [81, '#777875'],
        [78, '#bfc1b6'],
        [73, '#151616'],
        [63, '#41403e'],
      ])
        disk(128, 128, size, col)
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6
        line('#989b98', 13, [128, 128], [128 + Math.cos(a) * 72, 128 + Math.sin(a) * 72])
        line('#d4c9ba', 3, [128, 128], [128 + Math.cos(a) * 72, 128 + Math.sin(a) * 72])
        if (j % 2 === 0) disk(128 + Math.cos(a) * 23, 128 + Math.sin(a) * 23, 4, '#1c2021')
      }
      disk(128, 128, 16, '#514f4a')
      disk(128, 128, 11, '#aba79f')
      break
    case 'grille':
      fill('#12181a')
      for (let k = 4; k < 256; k += 26) {
        fill('#52575a', 0, k, 256, 7)
        fill('#bec2b9', 0, k, 256, 2)
      }
      for (let k = 8; k < 256; k += 19) fill('#17161980', k, 0, 2, 256)
      break
    case 'roof':
      fill('#2e241d')
      for (let j = -1; j < 11; j++)
        for (let k = -1; k < 16; k++) {
          const x = k * 17 + (j % 2) * 9,
            y = j * 26
          const gradient = c.createLinearGradient(x, y, x + 16, y)
          gradient.addColorStop(0, '#705548')
          gradient.addColorStop(0.26, '#d7ad8f')
          gradient.addColorStop(0.6, '#a57354')
          gradient.addColorStop(1, '#674734')
          fill(gradient, x, y, 17, 24)
          fill(r() > 0.5 ? '#fff6b42a' : '#18120c41', x, y, 17, 24)
          fill('#f2d1af99', x, y + 21, 17, 2)
        }
      break
    case 'timber':
    case 'crate':
      fill('#382c23')
      for (let j = 0; j < 8; j++) {
        fill(r() > 0.45 ? '#996e47' : '#b68c64', 1, j * 32, 254, 30)
        for (let i = 0; i < 94; i++)
          fill(r() < 0.6 ? '#27170838' : '#f1d8a678', r() * 256, j * 32 + r() * 30, r() * 92, 1)
        for (const x of [7, 249]) disk(x, 14 + j * 32, 2.4, '#433730')
      }
      if (name === 'crate') {
        fill('#ede0b7', 151, 140, 77, 74)
        for (let i = 0; i < 31; i++) fill('#272116', 155 + i * 2, 176, 1 + r() * 1.8, 28)
        text('M A S', 188, 169, 18, '#211d1a', 62)
        text('↑ ↑', 65, 72, 48, '#29231f', 87)
        text('FRAGILE', 65, 94, 15, '#27211e', 87)
      }
      grime(320)
      break
    case 'shutter':
      fill('#353636')
      for (let y = 0; y < 256; y += 9) {
        fill('#8b918d', 0, y, 256, 7)
        fill('#d7d2c3', 0, y, 256, 2)
      }
      grime(520)
      break
    case 'stone':
    case 'tarmac':
      fade('#83817b', '#b8b2a1', '#a7a69d', '#989586', '#685e54')
      for (let i = 0; i < 1400; i++)
        disk(r() * 256, r() * 256, r() ** 3 * 5, r() > 0.7 ? '#ece7dc34' : '#2722192e')
      if (name === 'stone') {
        for (let y = 0; y < 256; y += 64) {
          fill('#231f1e7a', 0, y, 256, 2)
          fill('#eadecf88', 0, y + 2, 256, 2)
          fill('#231f1e7a', (y * 2) % 256, y, 2, 64)
        }
      }
      grime(320)
      break
    case 'front':
    case 'rear':
      fade('#121414', '#f8f2d1', '#b5bebd', '#3a3835')
      for (const x of [56, 156]) {
        disk(x, 124, 62, '#393b3b')
        disk(x, 124, 56, '#ecdfce')
        disk(x, 124, 35, '#908a81')
        disk(x, 124, 27, '#f8f5de')
      }
      fill(name === 'rear' ? '#960900dd' : '#e1840099', 208, 0, 48, 256)
      if (name === 'rear') fill('#9c0600dd', 0, 0, 256, 157)
      for (let i = 1; i < 256; i += 4) fill('#251a123f', 0, i, 256, 1)
      break
    case 'plate':
      fill('#ebdfc4')
      fill('#234676', 0, 0, 24, 256)
      fill('#214375', 232, 0, 24, 256)
      text('MA-037-LN', 128, 193, 167, '#252526', 190)
      break
    case 'poster':
      fill('#e4dfc7')
      fill('#b83218', 7, 8, 242, 80)
      text('QUARANTAINE', 128, 44, 31, '#fff')
      text('ZONE 13', 128, 77, 34, '#fff')
      text('FERMETURE DU PORT', 128, 112, 19, '#111')
      for (let i = 0; i < 13; i++) fill('#323533', 19, 120 + 6 * i, 154 + 56 * r(), 2 + r())
      text('NE PAS FRANCHIR', 128, 235, 17, '#7a2317')
      grime(185)
      break
    case 'seal':
      fill('#202728')
      text('S F T D   /   2 7 G 1', 128, 54, 30)
      text('MRS  304981', 128, 106, 38)
      for (const [i, t] of ['MGW    30500 KG', 'TARE     2250 KG', 'NET     28250 KG'].entries())
        text(t, 128, 148 + 36 * i, 23, '#d6ceaa')
      grime()
      break
    case 'drain':
      fill('#282925')
      for (let i = 4; i < 256; i += 12) fill('#70706a', i, 0, 5, 256)
      for (let i = 4; i < 256; i += 48) fill('#565651', 0, i, 256, 7)
      grime()
      break
    case 'palm':
      line('#7b7539', 6, [128, 244], [128, 101], [128, 4])
      for (let j = 28; j < 224; j += 3.8) {
        for (const sign of [-1, 1]) {
          const y = j + sign * 0.5,
            length = Math.sin(((j - 20) * Math.PI) / 218) * (74 + r() * 40)
          c.fillStyle = ['#35492b', '#4a5935', '#8e8b52', '#606d40', '#4e6335'][Math.floor(r() * 5)]
          c.beginPath()
          c.moveTo(128, y)
          c.quadraticCurveTo(128 + length * sign * 0.54, y - 19, 128 + length * sign, y - 4 - r() * 20)
          c.quadraticCurveTo(128 + length * sign * 0.48, y - 8, 128, y + 5)
          c.fill()
        }
      }
      break
    case 'weeds':
      for (let j = 0; j < 90; j++) {
        const x = 45 + r() * 166,
          h = r() ** 1.5 * 200 + 40,
          dx = r() * 74 - 37
        c.fillStyle = ['#85703e', '#646738', '#455328', '#907d4a', '#c7b985'][j % 5]
        c.beginPath()
        c.moveTo(x, 256)
        c.quadraticCurveTo(x, 256 - h * 0.7, x + dx, 256 - h)
        c.lineTo(x + 7, 256)
        c.fill()
        if (j % 5 === 0) disk(x + dx, 256 - h, 3, '#b29862')
      }
      break
    case 'iron':
      for (let i = 7; i < 256; i += 17) {
        fill('#182122', i, 0, 3, 256)
        fill('#767873', i, 0, 1, 256)
        for (const y of [26, 107, 223]) disk(i + 1, y, 4, '#292b2c')
      }
      for (const y of [3, 20, 224, 242]) fill('#1d2323', 0, y, 256, 9)
      break
    case 'ivy':
    case 'leaves':
      for (let i = 0; i < 19; i++) {
        const x = r() * 256,
          len = r() ** 2 * 203 + 39
        line('#384020', 2, [x, 0], [x + 10, len])
        for (let y = 0; y < len; y += 4)
          disk(
            x + Math.sin(y) * 10 + 10,
            y,
            r() * 9 + 3,
            ['#455227', '#344323', '#707539'][Math.floor(r() * 3)],
          )
      }
      break
    case 'mesh':
      for (let j = -252; j < 520; j += 21) {
        line('#41494b', 1.6, [j, 0], [j + 189, 256])
        line('#727b77', 1.6, [j, 0], [j - 189, 256])
      }
      break
    case 'vents':
      for (let i = 0; i < 200; i++) disk(128, 128, 126 - i * 0.61, i % 9 < 3 ? '#a1a198' : '#252729')
      for (let i = 0; i < 18; i++)
        line('#1a1b1b', 2, [128, 128], [128 + 127 * Math.cos(i * 0.349), 128 + 127 * Math.sin(i * 0.349)])
      disk(128, 128, 27, '#515453')
      break
    case 'rag':
      for (let i = 0; i < 256; i++) {
        const s = Math.floor(179 + Math.sin(i * 0.17) * 20 + r() * 12)
        fill('rgb(' + s + ',' + (s - 9) + ',' + (s - 20) + ')', i, 0, 1, 236 + Math.sin(i * 0.04) * 16)
      }
      break
    case 'rope':
      for (let i = 0; i < 38; i++) line('#4b4236', 2, [r() * 256, 0], [r() * 256, 256])
      break
    case 'paper':
      fill('#c9bc95', 12, 16, 226, 223)
      text('LE PORT', 128, 60, 44, '#4e4737')
      fill('#948972', 19, 67, 218, 58)
      for (let i = 0; i < 13; i++)
        for (let j = 0; j < 3; j++) fill('#433f36', 20 + j * 73, 135 + 7 * i, 46 + 18 * r(), 3)
      break
    case 'danger':
      c.fillStyle = '#ffcb34'
      c.beginPath()
      c.moveTo(126, 5)
      c.lineTo(250, 237)
      c.lineTo(5, 237)
      c.fill()
      line('#151515', 12, [126, 22], [238, 228], [18, 228], [126, 22])
      text('!', 128, 206, 142, '#151515')
      break
    case 'crossing':
      fill('#245791')
      c.fillStyle = '#e2dbc8'
      c.beginPath()
      c.moveTo(126, 15)
      c.lineTo(245, 233)
      c.lineTo(11, 233)
      c.fill()
      disk(139, 94, 13, '#141920')
      line('#141920', 17, [155, 204], [124, 159], [137, 112])
      line('#141920', 17, [89, 206], [116, 181], [124, 153])
      line('#141920', 10, [90, 157], [135, 122], [161, 149])
      break
    case 'stop':
      disk(128, 128, 122, '#d5cdc0')
      disk(128, 128, 113, '#bb2e1f')
      fill('#ebe4d9', 36, 103, 184, 47)
      break
    case 'spray':
      text('NEX-13', 128, 131, 75, '#281f1c')
      line('#69271b', 8, [18, 205], [226, 28])
      line('#69271b', 10, [29, 32], [215, 189])
      for (let i = 0; i < 51; i++) fill('#291e19', 27 + 201 * r(), 112, 1 + r() * 3, r() ** 3 * 84)
      break
    case 'stains':
      for (let i = 0; i < 570; i++)
        disk(128 + Math.sin(i) * r() * 96, 128 + Math.cos(i) * r() * 96, r() ** 2 * 21, '#2b1d13')
      break
    case 'tape':
      fill('#d4a331')
      text('DANGER', 128, 176, 128, '#201915')
      break
  }
  if (opaque.includes(name))
    for (let j = 0; j < 1000; j++)
      fill(r() > 0.64 ? '#fff5cd31' : '#16140f35', r() * 256, r() * 256, r() * 3, r() * 4)
}

export function detailTextures() {
  const r = randomSource(578)
  const atlas = (names) =>
    paint(1024, 1024, (c) => {
      names.forEach((name, i) => {
        c.save()
        c.translate((i % 4) * 256, Math.floor(i / 4) * 256)
        c.beginPath()
        c.rect(0, 0, 256, 256)
        c.clip()
        draw(c, name, r)
        c.restore()
      })
    })
  return { details: atlas(opaque), cutouts: atlas(cutouts) }
}
