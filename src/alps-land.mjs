import * as T from 'three'
import { paint, randomSource } from './world-art.mjs'
import { grade, bridges, pines, boulders, obstacles } from './alps-layout.mjs'
import { nearbyRoofs, snowfallFloor, snowTracks } from './alps-tracks.mjs'

const sat = (x) => Math.max(0, Math.min(1, x))
const smooth = (x) => x * x * (3 - 2 * x)
const hash = (x, z) => {
  const a = Math.sin(23.152 * x + 31.131 * z) * 29892.553
  return a - Math.floor(a)
}
function noise(x, z) {
  const u = Math.floor(x),
    v = Math.floor(z),
    a = smooth(x - u),
    b = smooth(z - v)
  return (
    (hash(u, v) * (1 - a) + hash(u + 1, v) * a) * (1 - b) +
    (hash(u, v + 1) * (1 - a) + hash(u + 1, v + 1) * a) * b
  )
}

// Dôme centré sur l’observateur, lumière d’aube et brume de poudrerie.
function sky(parent, fog) {
  const material = new T.ShaderMaterial({
    uniforms: { horizon: { value: fog.color }, cloud: { value: 0 } },
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
    varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
    fragmentShader: `
    varying vec3 ray;
    uniform vec3 horizon;
    uniform float cloud;
    float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    float noise(vec2 p){
      vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 dir=normalize(ray);
      vec2 uv=dir.xz/max(.09,dir.y+.1)*2.;
      float clouds=noise(uv)*.6+noise(uv*2.7)*.25+noise(uv*9.)*.1+noise(uv*25.)*.05;
      float sun=max(0.,dot(dir, normalize(vec3(-110.,95.,-90.))));
      vec3 tint=mix(vec3(.098,.246,.43),vec3(.66,.77,.85),smoothstep(.42,.81,clouds));
      tint+=vec3(1.,.78,.53)*(.6*pow(sun,8.)+.77*pow(sun,88.)+7.*pow(sun,1800.));
      gl_FragColor=vec4(mix(horizon,tint,(1.-cloud)*smoothstep(.0,.56,dir.y)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
  })
  const shell = new T.Mesh(new T.SphereGeometry(440, 32, 12), material)
  shell.renderOrder = -99
  shell.userData.alpineSky = true
  parent.add(shell)
  return (p, s) => {
    shell.position.set(p.x, p.y, p.z)
    material.uniforms.cloud.value = s
  }
}

function triangles(parent, positions, colors, indices, cast = false, flat = false) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  if (indices) g.setIndex(indices)
  g.computeVertexNormals()
  const mesh = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: 0.89,
      flatShading: flat,
    }),
  )
  mesh.castShadow = cast
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

// Anneaux carrés à haute fréquence près des crêtes. La pente, l’occlusion
// dans les combes et les strates de roche modulent la rétention de neige.
function granite(x, z) {
  const r = Math.max(Math.abs(x), Math.abs(z)) - 104
  const ridge = 1 - Math.abs(2 * noise(0.016 * x, 0.016 * z) - 1)
  const outcrop = noise(x * 0.075, z * 0.075) * 10 + noise(x * 0.22, z * 0.22) * 4
  const talus = 10 * noise(x * 0.055, z * 0.055)
  const range = (0.28 + noise(x * 0.009, z * 0.009) * 0.4 + 0.34 * ridge) * Math.min(r, 150)
  return (
    grade(z) - 4 + sat(r / 14) * (talus * 0.7 + outcrop * 0.4) + sat(r / 96) * range + sat(r / 30) * outcrop
  )
}

function peaks(parent, economy) {
  const pos = [],
    colors = [],
    ix = []
  const count = economy ? 76 : 137,
    layers = economy ? 44 : 71
  const c = new T.Color(),
    cap = new T.Color(0xe4eff7),
    rock = new T.Color(0x5b6b7b)
  for (let row = 0; row <= layers; row++)
    for (let i = 0; i < 4 * count; i++) {
      const r = 103 + (row / layers) * 192
      const t = ((i % count) / count) * 2 - 1,
        side = Math.floor(i / count)
      const x = [t, 1, -t, -1][side] * r,
        z = [-1, t, 1, -t][side] * r
      const y = granite(x, z),
        dx = granite(x + 1, z) - y,
        dz = granite(x, z + 1) - y
      const striae = noise(x * 0.025 + y * 0.064, z * 0.094 - y * 0.33)
      const cover = smooth(sat(2.34 - 0.82 * Math.hypot(dx, dz) - striae * 0.83 + 0.09 * dx))
      c.copy(rock)
        .lerp(cap, cover)
        .multiplyScalar((0.72 + striae * 0.28) * (0.77 + 0.23 * sat(y / 66)))
      colors.push(c.r, c.g, c.b)
      pos.push(x, y, z)
      const k = i + row * 4 * count,
        n = ((i + 1) % (4 * count)) + row * 4 * count
      if (row) ix.push(k, n, n - 4 * count, k, n - 4 * count, k - 4 * count)
    }
  const mesh = triangles(parent, pos, colors, ix, false, true)
  const uv = []
  for (let i = 0; i < pos.length; i += 3)
    uv.push((pos[i] + pos[i + 2] + pos[i + 1] * 0.2) * 0.061, pos[i + 1] * 0.061)
  mesh.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const random = randomSource(221)
  const strata = paint(512, 512, (c, w) => {
    const data = c.createImageData(w, w)
    for (let i = 0; i < w * w; i++) {
      const x = i % w,
        y = Math.floor(i / w)
      const val = 137 + random() * 48 + noise(x * 0.087, y * 0.219) * 39 + noise(x * 0.029, y * 0.064) * 30
      data.data.set([val, val, val, 255], i * 4)
    }
    c.putImageData(data, 0, 0)
  })
  mesh.material.map = mesh.material.bumpMap = strata
  mesh.material.bumpScale = 0.1
  mesh.material.color.multiplyScalar(1.38)
  mesh.material.emissive.set(0x263346)
}

function powder(parent, random) {
  // Les deux plateaux partagent les mêmes ornières et la même carte
  // d'occlusion des pieds de murs. Découpe du vide sous les trois ponts.
  const map = paint(2048, 2048, (c, width) => {
    c.fillStyle = '#cedde6'
    c.fillRect(0, 0, width, width)
    c.scale(width / 208, width / 208)
    c.translate(104, 104)
    for (let i = 0; i < 7400; i++) {
      const x = random() * 208 - 104,
        z = random() * 208 - 104,
        r = 0.5 + random() * 5
      const gradient = c.createRadialGradient(x, z, 0, x, z, r)
      gradient.addColorStop(0, random() > 0.39 ? '#ffffff49' : '#56657922')
      gradient.addColorStop(1, '#e1e4ee00')
      c.fillStyle = gradient
      c.fillRect(x - r, z - r, r * 2, r * 2)
    }
    for (const [x, z, X, Z] of [
      ...bridges.map((x) => [x, 95, x, -91]),
      [-102, 64, 100, 64],
      [-104, -61, 103, -61],
      [-77, 19, 99, 19],
      [-100, -22, 78, -22],
    ]) {
      const n = Math.hypot(X - x, Z - z)
      c.save()
      c.translate(x, z)
      c.rotate(Math.atan2(Z - z, X - x))
      for (let i = 0; i < n; i += 0.12) {
        const edge = 0.34 * Math.sin(i * 0.22) + Math.sin(i * 0.08)
        c.fillStyle = '#75788519'
        c.fillRect(i, edge - 1.6, 0.34, 3.2)
        for (const s of [-1, 1]) {
          c.fillStyle = '#474c5e40'
          c.fillRect(i, edge + s, 0.2, 0.26)
          c.fillStyle = '#fffffe55'
          c.fillRect(i, edge + s + 0.28, 0.17, 0.11)
          c.fillStyle = random() > 0.36 ? '#41445044' : '#e4f0f649'
          c.fillRect(i, edge + (random() - 0.5) * 3, 0.1 + random() * 0.42, random() * 0.23)
        }
      }
      c.restore()
    }
    for (const { x, z, w, d } of obstacles)
      if (d !== 32)
        for (let k = 0; k < 12; k++) {
          const e = 0.05 + k * 0.144
          c.fillStyle = '#17273e0b'
          c.fillRect(x - w * 0.5 - e, z - d * 0.5 - e, w + 2 * e, d + 2 * e)
        }
    const data = c.getImageData(0, 0, width, width)
    for (let i = 0; i < data.data.length; i += 4) {
      const d = (random() - 0.5) * 24
      for (let channel = 0; channel < 3; channel++) data.data[i + channel] += d
    }
    c.putImageData(data, 0, 0)
  })
  const micro = paint(256, 256, (c, w) => {
    const data = c.createImageData(w, w)
    for (let i = 0; i < w * w; i++) {
      const a = 132 + 42 * random() + 61 * noise((i % w) * 0.071, Math.floor(i / w) * 0.11)
      data.data.set([a, a, a, 255], i * 4)
    }
    c.putImageData(data, 0, 0)
  })
  map.anisotropy = 4
  micro.repeat.set(28, 28)
  const mat = new T.MeshStandardMaterial({
    map,
    bumpMap: micro,
    bumpScale: 0.036,
    color: 0xdfecf3,
    roughness: 0.88,
  })
  // Fresh powder progressively fills the dark ruts. Keep the terrain
  // normals, shadowing and lighting as the storm passes.
  const layer = { value: 0 }
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.freshPowder = layer
    shader.fragmentShader =
      'uniform float freshPowder;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      vec3 drifts = max(vec3(0.0), vec3(.46, .615, .73) - diffuseColor.rgb);
      diffuseColor.rgb += drifts * freshPowder;`,
      )
  }
  for (const south of [false, true]) {
    const g = new T.PlaneGeometry(208, 88)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * 88 + (south ? 0 : 120)) / 208)
    const mesh = new T.Mesh(g, mat)
    mesh.rotation.x = -Math.PI * 0.5
    mesh.position.set(0, south ? 0 : 8, south ? 60 : -60)
    mesh.receiveShadow = true
    parent.add(mesh)
  }
  let then
  return (g) => {
    if (g.phase !== 'alps' || then == null || g.time < then) layer.value = 0
    else layer.value += (0.76 - layer.value) * -Math.expm1((-(g.time - then) * g.alps.storm) / 13)
    then = g.phase === 'alps' ? g.time : undefined
  }
}

// Feuillage à trois plans croisés, avec alpha test pour l’ombre des aiguilles.
// Chaque brindille est tracée une fois sur la texture partagée de la sapinière.
function firNeedles(random) {
  return paint(512, 1024, (c, w, h) => {
    function limb(x, y, X, Y, r, color) {
      c.beginPath()
      c.strokeStyle = color
      c.lineWidth = r
      c.moveTo(x, y)
      c.lineTo(X, Y)
      c.stroke()
    }
    c.lineCap = 'round'
    limb(256, 997, 256, 115, 12, '#462d22')
    limb(256, 994, 256, 24, 4, '#35231e')
    for (let pass = 0; pass < 2; pass++)
      for (let row = 0; row < 85; row++) {
        const side = row % 2 ? 1 : -1,
          u = 1 - row / 86
        const x = 256,
          y = 15 + u * 790
        const r = (0.62 + 0.42 * random()) * (13 + u * 193) * (pass ? 0.82 : 1)
        const reach = 0.22 + random() * 0.32
        const tip = y + reach * r
        limb(x, y, x + side * r, tip, 8 * u + 1, '#243731')
        for (let j = 1; j <= 23; j++) {
          const a = j / 23,
            A = x + side * a * r,
            B = y + a * r * reach
          const dx = side * (8 + random() * 17 + u * 18)
          const dy = u * (15 + random() * 47) - 6
          const length = 11 + u * 22
          const base = pass ? '#2a413c' : '#172a27'
          limb(A, B, A + dx, B + dy, 4 + 4 * u, base)
          for (let l = 0; l < 9; l++) {
            const t = l / 9
            const X = A + t * dx,
              Y = B + t * dy
            const color = random() < 0.6 ? base : '#435953'
            limb(X, Y, X + side * random() * length, Y + (random() - 0.34) * length, 2 + random() * 4, color)
          }
          if (random() < (pass ? 0.6 : 0.86)) {
            const tone = random() > 0.6 ? '#90b4ce' : pass ? '#dcebf7' : '#a7c3d5'
            limb(A, B - 3, A + dx * 0.75, B + dy * 0.57 - 4, 5 + u * random() * 14, tone)
            limb(A, B - 6, A + dx * 0.44, B + dy * 0.36 - 6, 4 + u * random() * 6, '#eef5fd')
          }
        }
      }
  })
}
function forest(parent, b, random, economy) {
  const material = new T.MeshLambertMaterial({
    map: firNeedles(random),
    side: T.DoubleSide,
    alphaTest: 0.47,
    color: 0xe9f0f3,
  })
  const geo = new T.PlaneGeometry(0.5, 1)
  geo.translate(0, 0.5, 0)
  const placements = []
  const rotation = new T.Object3D()
  function fir(x, z, h, y, near) {
    if (near) b.pipe(x, y + h * 0.38, z, 0.54, h * 0.8, 0x423629, 'rough')
    const angle = random() * 6.28,
      n = near ? 3 : 2
    for (let i = 0; i < n; i++) {
      rotation.rotation.y = angle + (Math.PI * i) / n
      rotation.position.set(x, y - 0.56, z)
      rotation.scale.set(h * (0.84 + random() * 0.46), h, 1)
      rotation.updateMatrix()
      placements.push(rotation.matrix.clone())
    }
  }
  for (const p of pines) fir(p.x, p.z, 9 + random() * 7, grade(p.z), true)
  for (let i = 0; i < (economy ? 221 : 410); i++) {
    const a = random() * 6.283
    const r = (107 + random() * 39) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))
    const x = r * Math.cos(a),
      z = r * Math.sin(a)
    fir(x, z, 10 + random() * 15, granite(x, z) - 3, false)
  }
  const trees = new T.InstancedMesh(geo, material, placements.length)
  for (let i = 0; i < placements.length; i++) trees.setMatrixAt(i, placements[i])
  trees.receiveShadow = trees.castShadow = true
  parent.add(trees)
}

function stones(parent) {
  const tint = new T.Color(),
    frost = new T.Color(0xb9cfdc)
  const pos = [],
    colors = []
  const g = new T.IcosahedronGeometry(1, 3)
  const p = g.attributes.position
  for (const { x, z, w, d, h } of boulders) {
    for (let i = 0; i < p.count; i++) {
      const X = p.getX(i),
        Y = p.getY(i),
        Z = p.getZ(i)
      const wear = noise(X * 6 + z, Y * 5 - Z * 2)
      const sx = (t) => Math.sign(t) * Math.pow(Math.abs(t), 0.67) * (0.94 + 0.1 * wear)
      pos.push(x + sx(X) * w * 0.52, grade(z) + Y * h * (0.96 + 0.12 * wear), z + sx(Z) * d * 0.5)
      tint
        .set(0x494850)
        .lerp(frost, sat(5 * (Y - 0.54 + wear * 0.37)))
        .multiplyScalar(0.52 + wear * 0.48)
      colors.push(tint.r, tint.g, tint.b)
    }
  }
  g.dispose()
  triangles(parent, pos, colors, null, true)
}

export function squall(parent, random, economy) {
  const count = economy ? 720 : 2350
  const g = new T.BufferGeometry(),
    positions = new T.BufferAttribute(new Float32Array(count * 3), 3)
  g.setAttribute('position', positions)
  const map = paint(32, 32, (c) => {
    const glow = c.createRadialGradient(16, 16, 2, 16, 16, 15)
    glow.addColorStop(0, '#ffffff')
    glow.addColorStop(1, '#ffffff00')
    c.fillStyle = glow
    c.fillRect(0, 0, 32, 32)
  })
  const snow = new T.Points(
    g,
    new T.PointsMaterial({
      map,
      color: 0xffffff,
      size: 0.063,
      transparent: true,
      opacity: 0.81,
      depthWrite: false,
    }),
  )
  snow.frustumCulled = false
  parent.add(snow)
  const seeds = Array.from({ length: count }, () => [
    random() * 28,
    random() * 14,
    random() * 28,
    random() + 0.66,
  ])
  let then = 0,
    wind = 0
  const wrap = (v, m) => v - m * Math.floor(v / m + 0.5)
  const roofs = []
  return (p, s, time) => {
    if (time < then) wind = 0
    else wind += Math.min(0.2, time - then) * (1 + 7 * s)
    then = time
    const n = Math.floor(count * (0.145 + 0.855 * s))
    nearbyRoofs(p.x, p.z, roofs)
    let visible = 0
    for (let i = 0; i < n; i++) {
      const [x, y, z, k] = seeds[i]
      const dx = wrap(x - p.x + wind * k, 28)
      const dy = wrap(y - p.y - time * 1.77 * k, 14)
      const dz = wrap(z - p.z + 0.6 * Math.sin(x + time * k), 28)
      if (p.y + 2 + dy <= snowfallFloor(p.x + dx, p.z + dz, roofs) + 0.032) continue
      positions.setXYZ(visible++, dx, dy, dz)
    }
    g.setDrawRange(0, visible)
    snow.position.set(p.x, p.y + 2, p.z)
    positions.needsUpdate = true
  }
}

export function createSnowfield(parent, b, fog, economy) {
  const random = randomSource(719)
  const horizon = sky(parent, fog)
  peaks(parent, economy)
  forest(parent, b, random, economy)
  stones(parent)
  const accumulation = powder(parent, random)
  const tracks = snowTracks(parent, economy)
  const snow = squall(parent, random, economy)
  const fill = new T.HemisphereLight(0xd0e5ff, 0xb7c5d5, 2.12)
  const sun = new T.DirectionalLight(0xffe6c6, 3.32)
  sun.position.set(-110, 95, -90)
  sun.castShadow = true
  const shadow = sun.shadow
  Object.assign(shadow.camera, { left: -147, right: 147, top: 147, bottom: -147, near: 1, far: 370 })
  shadow.camera.updateProjectionMatrix()
  shadow.mapSize.setScalar(economy ? 1024 : 2048)
  shadow.autoUpdate = !economy
  shadow.needsUpdate = true
  shadow.bias = -0.00015
  shadow.normalBias = 0.068
  parent.add(sun, fill)
  const mist = fog.color.clone(),
    blizzard = new T.Color(0xa6bacd)
  function update(g) {
    const { player: p, alps: a } = g,
      s = a.storm
    horizon(p, s)
    snow(p, s, g.time)
    accumulation(g)
    tracks(g)
    fog.color.copy(mist).lerp(blizzard, s)
    fog.near = 7 + 6 * (1 - s)
    fog.far = 54 + 302 * (1 - s) ** 3 + (g.phase === 'drop' ? Math.max(0, p.y) * 2 : 0)
    sun.intensity = 3.28 - 2.7 * s
  }
  update.dispose = () => sun.shadow.dispose()
  update.footfall = tracks.footfall
  return update
}
