import * as T from 'three'
import { paint } from './world-art.mjs'
import { surface } from './port-media.mjs'
import { objects, trees, sites } from './heights-layout.mjs'
import { decal } from './city-detail.mjs'

const pi = Math.PI
function topography(random, economy) {
  const size = economy ? 1280 : 2560
  return paint(size, size, (c) => {
    c.scale(size / 256, size / 256)
    c.translate(128, 128)
    const rect = (color, x, z, w, d) => {
      c.fillStyle = color
      c.fillRect(x, z, w, d)
    }
    rect('#877a4e', -128, -128, 256, 256)
    rect('#55573b', -128, -128, 99, 256)
    rect('#b49a5e', 25, 10, 87, 99)
    for (const [x, z, r] of [
      [-71, -59, 72],
      [-62, 29, 44],
      [-88, 79, 64],
      [81, 9, 38],
      [36, 109, 66],
    ]) {
      const green = c.createRadialGradient(x, z, 0, x, z, r)
      green.addColorStop(0, '#2b3624c4')
      green.addColorStop(1, '#474e2300')
      rect(green, x - r, z - r, r * 2, r * 2)
    }
    for (let i = 0; i < 1657; i++) {
      const x = random() * 254 - 127,
        z = random() * 252 - 126,
        r = 1.6 + random() * 11
      const g = c.createRadialGradient(x, z, 0, x, z, r)
      g.addColorStop(0, i % 2 ? '#303a214f' : '#e9c98465')
      g.addColorStop(1, i % 2 ? '#373e2900' : '#ad885c00')
      rect(g, x - r, z - r, 2 * r, 2 * r)
    }
    for (const z of [11, 72])
      for (let x = 23; x < 99; x += 0.584) {
        rect(random() < 0.63 ? '#c198556e' : '#71593769', x, z, 0.126 + random() * 0.2, 23 + random() * 3.461)
      }
    rect('#817a69', 22, -91, 75, 79)
    for (let x = 22; x < 96; x += 6.23) rect('#191c1e49', x, -91, 0.103, 79)
    for (let z = -91; z < -12; z += 7.32) rect('#191c1e55', 22, z, 75, 0.108)
    rect('#a49883', -52, 36, 32, 28)
    for (const [x, z, tx, tz] of [
      [-9, 65, -60, 65],
      [-37, 68, -37, 32],
      [-59, 78, -59, -71],
      [-59, -29, -10, -29],
      [6, -44, 74, -44],
      [51, -26, 51, 66],
      [8, 66, 79, 66],
      [57, 66, 57, 38],
      [8, 1, 93, 1],
      [-38, 1, -101, 1],
    ]) {
      const u = x === tx ? 1 : 0,
        v = z === tz ? 1 : 0
      for (const [offset, w, color] of [
        [0, 5, '#c7a6706d'],
        [-0.97, 1.04, '#907752'],
        [1.04, 0.92, '#967d59'],
        [1.1, 0.17, '#5d5037'],
      ]) {
        c.strokeStyle = color
        c.lineWidth = w
        c.lineCap = 'round'
        c.beginPath()
        c.moveTo(x + u * offset, z + v * offset)
        c.quadraticCurveTo(
          (x + tx) * 0.5 + u * (offset + 0.93),
          (z + tz) * 0.5 + v * (offset - 0.53),
          tx + u * offset,
          tz + v * offset,
        )
        c.stroke()
      }
    }
    rect('#756b5a', -12, -128, 24, 256)
    rect('#45484a', -10.54, -128, 21.08, 256)
    for (const s of [-1, 1]) {
      for (const x of [1.054, 9.79]) rect('#e3d8b8', s * x - 0.09, -128, 0.18, 256)
      for (let i = -21; i <= 21; i++) rect('#dedac6', s * 5.415, i * 6, 0.19, 3.349)
      for (let i = 0; i < 635; i++) {
        const x = s * (2 + random() * 7),
          z = random() * 225 - 112
        rect('#0c0c1016', x, z, random() * 0.19, random() * 7)
      }
    }
    for (let i = 0; i < 12543; i++) {
      const x = random() * 211 - 105,
        z = random() * 211 - 105
      rect(i % 3 ? '#1e120928' : '#edd69e28', x, z, random() * 0.65, random() * 0.34)
    }
    // Diffuse contact shadows supplement sun shadows on smaller GPUs.
    c.shadowColor = '#161209de'
    for (const o of objects) {
      if (o.site || o.floor !== 0) continue
      c.shadowBlur = o.kind === 'pine' ? 19 : 7
      rect('#19150dd5', o.x - o.w / 2, o.z - o.d / 2, o.w, o.d)
      if (o.kind === 'pine') {
        c.fillStyle = '#14180e55'
        c.beginPath()
        c.ellipse(o.x + 0.48, o.z + 1.55, 1.56, 3.13, -0.25, 0, 2 * pi)
        c.fill()
      }
    }
    for (const s of sites) rect('#1b1b1ae3', s.x - 12, s.z - 10, 24, 20)
  })
}

// Leave the four stair shafts open to negative world elevations. The
// textured slab mesh in each building closes the rest of the footprint.
function ground(group, maps, random, economy) {
  const xs = [-128, 128],
    zs = [-128, 128]
  for (const s of sites) {
    xs.push(s.x - 12, s.x + 12)
    zs.push(s.z - 10, s.z + 10)
  }
  xs.sort((a, b) => a - b)
  zs.sort((a, b) => a - b)
  const pos = [],
    uv = [],
    indices = []
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < zs.length; j++) {
      const a = xs[i - 1],
        b = xs[i],
        u = zs[j - 1],
        v = zs[j]
      if (sites.some((s) => Math.abs((a + b) * 0.5 - s.x) < 12 && Math.abs((u + v) * 0.5 - s.z) < 10))
        continue
      const n = pos.length / 3
      for (const [x, z] of [
        [a, v],
        [b, v],
        [b, u],
        [a, u],
      ]) {
        pos.push(x, -0.007, z)
        uv.push(x / 256 + 0.5, 0.5 - z / 256)
      }
      indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const map = topography(random, economy)
  map.anisotropy = 4
  const aggregate = surface(1, 0) ?? maps.rough.clone()
  aggregate.repeat.setScalar(65.5)
  const mat = new T.MeshStandardMaterial({ map, roughness: 0.868, bumpMap: aggregate, bumpScale: 0.053 })
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      [
        '#include <map_fragment>',
        'vec3 gravel=texture2D(bumpMap,vBumpMapUv).rgb;',
        'float clay=texture2D(bumpMap,mat2(.71,.71,-.71,.71)*vBumpMapUv*.27).g;',
        'float grit=texture2D(bumpMap,mat2(.71,.71,-.71,.71)*vBumpMapUv*3.4).g;',
        'diffuseColor.rgb*=clamp(.19+gravel.g*2.6+clay*1.41+grit*.76,.37,1.48);',
      ].join('\n'),
    )
  }
  const mesh = new T.Mesh(geo, mat)
  mesh.receiveShadow = true
  group.add(mesh)
}
function mountainLine(group, texture, random) {
  const n = 157
  const q = new T.PlaneGeometry(372, 372, n, n).rotateX(-pi / 2)
  const p = q.attributes.position,
    colors = [],
    rgb = new T.Color()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      r = Math.max(Math.abs(x), Math.abs(z)) - 104
    const ridges =
      0.52 +
      0.19 * Math.sin(0.071 * x + 0.041 * z) +
      0.174 * Math.cos(0.193 * z - 0.078 * x) +
      0.129 * Math.sin(0.161 * x - 0.01 * z)
    const height = Math.max(-4, -2 + Math.min(1, Math.max(0, r / 72)) * 54 * (ridges + 0.15 * random()))
    p.setY(i, height)
    rgb.set(height > 24 ? 0x9d8b78 : height > 13 ? 0x656044 : 0x4c5534).multiplyScalar(0.7 + random() * 0.48)
    colors.push(rgb.r, rgb.g, rgb.b)
  }
  // No triangle is allowed under a basement.
  const index = q.getIndex(),
    keep = []
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i)
    if (Math.max(Math.abs(p.getX(a)), Math.abs(p.getZ(a))) > 100)
      keep.push(a, index.getX(i + 1), index.getX(i + 2))
  }
  q.setIndex(keep)
  q.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  q.computeVertexNormals()
  const map = texture.clone()
  map.repeat.setScalar(34)
  const mesh = new T.Mesh(q, new T.MeshLambertMaterial({ vertexColors: true, map }))
  mesh.receiveShadow = true
  group.add(mesh)
}

// Draw a separate whorl of pine branchlets for each of the two species.
// Several inclined cutouts follow three-dimensional branch silhouettes.
// Trunk, brace and needles all project real shadows.
function bough(random) {
  return paint(512, 512, (c) => {
    c.lineCap = 'round'
    function stroke(x, z, tx, tz, w, tint) {
      c.strokeStyle = tint
      c.lineWidth = w
      c.beginPath()
      c.moveTo(x, z)
      c.lineTo(tx, tz)
      c.stroke()
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * pi * 2
      const length = 116 + random() * 91
      const cx = 246 + Math.cos(a) * length,
        cy = 221 + Math.sin(a) * length * 0.795
      stroke(256, 416, cx, cy, 7, '#594635')
    }
    for (let j = 0; j < 220; j++) {
      const a = random() * pi * 2,
        r = Math.sqrt(random())
      const x = 256 + Math.cos(a) * r * 221,
        y = 223 + Math.sin(a) * r * 156 + r * 44
      stroke(256, 346, x, y, 0.862, '#5d5231')
      for (let stem = 0; stem < 8; stem++) {
        const ax = x + (random() - 0.5) * 53,
          ay = y + (random() - 0.5) * 61
        stroke(x, y, ax, ay, 1.82, '#494c2f')
        for (let l = 0; l < 14; l++) {
          const angle = random() * 6.28
          const len = 8 + random() * 25
          const v = 1 - ay / 512 + random() * 0.637
          const tint =
            v < 0.61
              ? '#243323'
              : v < 0.78
                ? '#334126'
                : v < 0.937
                  ? '#505b32'
                  : v < 1.17
                    ? '#748045'
                    : '#a3a45c'
          stroke(
            ax,
            ay,
            ax + Math.cos(angle) * len,
            ay + Math.sin(angle) * len * 0.87 - 11,
            1.34 + random() * 2.76,
            tint,
          )
        }
      }
    }
  })
}
function plants(group, b, random, economy) {
  const clusters = []
  function tuft(x, y, z, w, h, angle, lean, tint) {
    clusters.push([x, y, z, w, h, angle, lean, tint])
  }
  const { beam } = b
  for (const o of trees) {
    const { x, z, w, h } = o
    const dx = (random() - 0.5) * 1.23,
      dz = (random() - 0.5) * 1.271
    const crown = o.variant > 0.57
    const stem = crown ? 0.695 : 0.557
    beam(x, 0, z, x + dx * 0.6, h * stem, z + dz * 0.6, w, 0x795b43, w, 'rough', true)
    beam(
      x + dx * 0.6,
      h * (stem - 0.02),
      z + dz * 0.6,
      x + dx,
      h * 0.947,
      z + dz,
      w * 0.57,
      0x6d5a41,
      w * 0.57,
      '',
      true,
    )
    const count = economy ? 6 : 9
    for (let j = 0; j < count; j++) {
      const f = j / count,
        a = j * 2.39 + o.variant * 4
      const lift = crown ? 0.667 + 0.241 * f : 0.413 + 0.494 * f
      const radius = h * (crown ? 0.219 : 0.179) * (1.26 - 0.811 * f)
      const u = x + dx * lift + Math.cos(a) * radius,
        v = z + dz * lift + Math.sin(a) * radius
      const y = h * lift
      const w2 = radius * 1.69 + 0.87
      const h2 = h * (crown ? 0.236 : 0.334)
      if (!economy || j % 2 === 0)
        beam(x + dx * lift, y - 0.84, z + dz * lift, u, y, v, w * 0.222, 0x594632, w * 0.222, '', true)
      const tint = new T.Color(j % 2 ? 0xa9b696 : 0xe4e4b7).multiplyScalar(0.69 + f * 0.42)
      tuft(u, y, v, w2, h2, -a, 0.88 + random() * 0.512, tint)
      tuft(u, y + 0.288, v, w2, h2 * 1.119, pi * 0.5 - a, (random() - 0.5) * 0.81, tint)
      if (!economy) tuft(u, y + 0.108, v, w2 * 0.86, h2 * 1.169, -a + 0.132, (random() - 0.5) * 0.633, tint)
    }
    for (let k = 0; k < 2; k++) {
      const a = k * 1.46 + o.variant * 2.361
      decal(b, 'weeds', x, 0.447, z, 1.817, 0.98, a, 0x98a762)
    }
  }
  // The outer belt gives the forest depth behind the perimeter wall.
  for (let i = 0; i < 220; i++) {
    const side = i % 4,
      u = 221 * random() - 110,
      v = (side < 2 ? 1 : -1) * (110 + random() * 7)
    const x = side % 2 ? u : v,
      z = side % 2 ? v : u,
      y = 6.131 + random() * 6.21
    for (let j = 0; j < 3; j++) tuft(x, y, z, 8.7, 12.611, (j * pi) / 3, 0.07, 0x767f69)
  }
  for (let i = 0; i < (economy ? 240 : 646); i++) {
    const x = random() * 198 - 99,
      z = random() * 198 - 99
    if (
      Math.abs(x) < 11 ||
      (x > 20 && z < -8) ||
      sites.some((s) => Math.abs(x - s.x) < 12.4 && Math.abs(z - s.z) < 10.3)
    )
      continue
    const w = 0.95 + random() * 1.41
    decal(b, 'weeds', x, w * 0.224, z, w, w * 0.497, random() * pi, x > 0 ? 0xc6a056 : 0x9f984a)
  }
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 18; i++) {
      const x = 28 + i * 3.6,
        z = 14 + j * 2.53
      if (Math.abs(x - 52) < 4.35 || Math.abs(x - 56) < 2.78) continue
      if (i % 4 === 0) b.box(x, 0.533, z, 0.084, 1.197, 0.086, 0x826145)
      tuft(x, 0.591, z, 4.14, 1.746, 0.11, 0.08, 0xb7af66)
    }
  const map = bough(random)
  const mat = new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest: 0.39 })
  const temp = new T.Object3D()
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, clusters.length)
  for (const [i, [x, y, z, w, h, a, r, tint]] of clusters.entries()) {
    temp.position.set(x, y, z)
    temp.rotation.set(r, a, 0, 'YXZ')
    temp.scale.set(w, h, 1)
    temp.updateMatrix()
    mesh.setMatrixAt(i, temp.matrix)
    mesh.setColorAt(i, tint.isColor ? tint : new T.Color(tint))
  }
  mesh.castShadow = !economy
  mesh.receiveShadow = true
  group.add(mesh)
}
export function landscape(group, b, maps, random, economy) {
  ground(group, maps, random, economy)
  mountainLine(group, maps.rough, random)
  plants(group, b, random, economy)
}
