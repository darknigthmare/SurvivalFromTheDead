import * as T from 'three'
import { batch } from './world-batch.mjs'
import { paint, randomSource } from './world-art.mjs'
import { xs, zs, rooms, walls, ceiling, gates, furniture, spans } from './bunker-layout.mjs'
import { outfit, atlas, sign, prepareVault } from './bunker-decor.mjs'
import { createFailure } from './bunker-failure-art.mjs'
export { createFailure }

const ink = 0x202c30,
  metal = 0x526674,
  bronze = 0x936b47,
  ochre = 0xce8c39,
  teal = 0x267983,
  dark = 0x0d171c,
  luminous = 0xc0ebe5
const half = Math.PI / 2,
  sides = [-1, 1]
const angle = (s) => (s === 1 ? 0 : Math.PI)

// Le béton est éclairé localement. Les ombres de contact des murs et du
// mobilier sont calculées une fois pour garder le même relief en mode éco.
function paving(parent, textures, lamps, economy, rand) {
  const dim = economy ? 1024 : 2048,
    width = 116
  const factor = dim / width
  const map = paint(dim, dim, (c) => {
    c.translate(dim / 2, dim / 2)
    c.scale(factor, factor)
    c.fillStyle = '#748585'
    c.fillRect(-58, -58, 116, 116)
    for (const room of rooms) {
      c.fillStyle = ['Q', 'L'].includes(room.code) ? '#9eaead' : '#889490'
      c.fillRect(room.x - 9, room.z - 8, 18, 16)
    }
    for (const { x, z, col } of lamps) {
      const glow = c.createRadialGradient(x, z, 0, x, z, 6.1)
      glow.addColorStop(0, col === 0xffb76b ? '#ffcd876b' : '#efffff6b')
      glow.addColorStop(0.41, '#cad7cb29')
      glow.addColorStop(1, '#daebdc00')
      c.fillStyle = glow
      c.fillRect(x - 6.1, z - 6.1, 12.2, 12.2)
    }
    c.fillStyle = '#26373b73'
    for (let i = -57; i < 58; i += 3) {
      c.fillRect(i, -55, 0.034, 110)
      c.fillRect(-58, i, 116, 0.032)
    }
    // Les lignes conduisent les trois circuits jusqu'aux chambres.
    for (const s of sides) {
      c.fillStyle = '#dbb35e'
      for (const z of zs) for (const x of [-24, 24]) c.fillRect(x - 15, z + s * 1.93, 30, 0.089)
      for (const x of xs) for (const z of [-21, 21]) c.fillRect(x + s * 1.93, z - 13, 0.089, 26)
      c.fillStyle = '#2f5558'
      c.fillRect(-48, 0.8 * s, 96, 0.17)
      c.fillRect(48 + 0.8 * s, -42, 0.17, 84)
    }
    c.globalAlpha = 0.54
    const rough = textures.rough.image
    if (rough)
      for (let z = -58; z < 58; z += 7) for (let x = -58; x < 58; x += 7) c.drawImage(rough, x, z, 7, 7)
    c.globalAlpha = 1
    for (let i = 0; i < 980; i++) {
      c.fillStyle = rand() < 0.51 ? '#1f272918' : '#f1dfd212'
      const x = rand() * 112 - 56,
        z = rand() * 100 - 50
      c.fillRect(x, z, 0.021 + rand() * 0.16, 0.23 + rand() * 0.94)
    }
    for (const { x, z, w, d } of [...walls, ...furniture]) {
      c.shadowColor = '#080a0fea'
      c.shadowBlur = factor * 0.86
      c.fillStyle = '#252930'
      for (let i = 0; i < 2; i++) {
        c.fillRect(x - w / 2, z - d / 2, w, d)
        c.shadowBlur = factor * 0.31
      }
    }
    c.shadowBlur = 0
    for (const [x, z, r] of [
      [-1, -44, 1],
      [4, -42, 0.6],
      [44, -39, 1.5],
      [46, -36, 0.6],
      [-51, 37, 0.58],
      [2, 31, 0.7],
      [-23, 42, 0.61],
      [51, 6, 1.1],
    ]) {
      for (let i = 0; i < 212; i++) {
        const t = rand() * Math.PI * 2,
          l = rand() ** 3 * 1.61 * r
        c.beginPath()
        c.ellipse(
          x + l * Math.cos(t),
          z + 1.6 * l * Math.sin(t),
          0.042 * r * rand() + 0.025,
          0.075 * r * rand() + 0.016,
          0.26,
          0,
          Math.PI * 2,
        )
        c.fillStyle = rand() < 0.4 ? '#5c160fc2' : '#4713128c'
        c.fill()
      }
    }
  })
  map.anisotropy = 4
  const bump = textures.rough.clone()
  bump.repeat.set(28, 28)
  bump.needsUpdate = true
  const mat = new T.MeshStandardMaterial({
    map,
    roughness: 0.46,
    metalness: 0.116,
    bumpMap: bump,
    bumpScale: 0.018,
  })
  // Le plan de 116 m stocke les ombres et le marquage. Réutiliser les UV
  // métriques du relief pour garder les granulats définis au premier plan.
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
     #include <map_fragment>
     float stone = texture2D( bumpMap, vBumpMapUv ).r;
     diffuseColor.rgb *= clamp(.52 + 1.36 * stone, .38, 1.45);
   `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
     #include <roughnessmap_fragment>
     roughnessFactor=clamp(roughnessFactor+(stone-.45)*.52,.23,.74);
   `,
      )
  }
  const slab = new T.Mesh(new T.PlaneGeometry(width, width), mat)
  slab.rotation.x = -half
  slab.receiveShadow = true
  parent.add(slab)
}
function cladding(b) {
  // Les deux couches de peinture n'occupent que le parement accessible.
  for (const { x, z, w, d } of walls) {
    for (const s of sides) {
      for (const [y, h, shade, key] of [
        [2.93, 2.64, 0xd3cdbf, 'rough'],
        [1.52, 0.18, 0xc58942, 'rough'],
        [0.831, 1.2, 0x538588, 'rough'],
        [0.115, 0.23, ink, 'steel'],
      ]) {
        b.wall(x, y, z + d * 0.5 * s, w, h, angle(s), shade, key, w / 3.5, h / 3.5)
        b.wall(x + w * 0.5 * s, y, z, d, h, half * s, shade, key, d / 3.5, h / 3.5)
      }
      for (const y of [0.35, 1.06, 3.8]) {
        const h = y > 3 ? 0.21 : 0.061
        b.box(x, y, z + d * 0.5 * s, w, h, 0.076, y > 3 ? ink : metal)
        b.box(x + w * 0.5 * s, y, z, 0.076, h, d, y > 3 ? ink : metal)
      }
    }
  }
  b.quad(
    [
      [-58, ceiling, -52],
      [58, ceiling, -52],
      [58, ceiling, 52],
      [-58, ceiling, 52],
    ],
    0x586165,
    'rough',
    22,
    18,
  )
}
function electrical(b, lamps) {
  function light(x, z, col, turn = false) {
    const yaw = turn ? half : 0
    b.box(x, 3.99, z, 2.6, 0.19, 0.56, ink, yaw)
    for (const s of sides)
      b.box(x + (turn ? 0 : 1.127 * s), 3.892, z + (turn ? 1.127 * s : 0), 0.057, 0.122, 0.481, metal, yaw)
    for (const s of sides)
      b.box(
        x + (turn ? s * 0.105 : 0),
        3.88,
        z + (turn ? 0 : s * 0.105),
        2.34,
        0.056,
        0.127,
        new T.Color(col).multiplyScalar(2.42),
        yaw,
        0,
        0,
        'lit',
      )
    lamps.push({ x, z, col })
  }
  for (const room of rooms) {
    const { x, z, code } = room
    for (const s of sides) {
      b.box(x, 4.118, z + s * 3.13, 18, 0.25, 0.24, metal)
      b.box(x + s * 4.86, 3.92, z, 0.27, 0.39, 16, ink)
      for (const t of sides) {
        light(x + 3.46 * s, z + t * 3.13, ['P', 'G', 'X'].includes(code) ? 0xffb76b : luminous)
        const u = x + s * 8.78,
          v = z + t * 7.75
        b.box(u, 2.11, v, 0.43, 4.22, 0.44, ink)
        b.box(u, 1.21, v, 0.47, 0.12, 0.48, ochre)
        for (let j = 0; j < 3; j++)
          b.beam(
            x + s * 8.41,
            3.74 - j * 0.24,
            z + 3.32 * t,
            x + s * 8.41,
            3.74 - j * 0.24,
            z + 7.82 * t,
            0.15,
            j === 1 ? bronze : metal,
            0.15,
            '',
            true,
          )
      }
    }
    if (code === 'L' || code === 'Q') {
      b.box(x, 3.81, z, 0.188, 0.31, 15.92, metal)
      // Gaines d'air et supports au-dessus des paillasses. Les tronçons
      // suivent la hauteur des portiques pour ne pas couper la visée.
      for (const side of sides) {
        const u = x + side * 1.72
        b.box(u, 3.72, z, 0.57, 0.45, 15.82, 0x809394, 0, 0, 0, 'steel')
        for (let j = 0; j < 8; j++) {
          const v = z - 7 + j * 2
          b.box(u, 3.72, v, 0.601, 0.477, 0.051, ink)
          for (const t of sides) b.box(u + t * 0.31, 3.84, v, 0.036, 0.69, 0.041, metal)
        }
      }
      if (code === 'L') {
        for (const y of [2.4, 2.57, 2.74])
          b.beam(56.82, y, -49.7, 56.82, y, -34.3, 0.12, y > 2.65 ? bronze : metal, 0.12, '', true)
        for (let j = 0; j < 10; j++) {
          const v = -48.68 + 1.5 * j
          b.box(56.94, 1.9, v, 0.088, 3.49, 1.48, j === 2 ? teal : 0x9eaeab, 0, 0, 0, 'rough')
          b.box(56.861, 1.537, v, 0.084, 0.144, 1.48, teal)
          b.box(56.812, 2.58, v + 0.43, 0.103, 0.58, 0.062, ink)
          if (j % 2) {
            b.box(56.865, 0.9, v, 0.26, 0.88, 1.25, metal, 0, 0, 0, 'steel')
            b.box(56.727, 0.898, v, 0.074, 0.75, 1.1, ink)
            for (let k = 0; k < 8; k++) b.box(56.68, 0.584 + k * 0.087, v, 0.074, 0.035, 1, bronze)
          }
        }
        sign(b, 56.815, 1.964, -45.14, -half, 2, 2.93)
      }
      for (const t of sides) {
        b.box(x + 6.01 * t, 2.04, -49.92, 5.48, 3.67, 0.11, 0xd4e7df, 0, 0, 0, 'rough')
        b.box(x + 6.01 * t, 1.06, -49.85, 5.48, 0.24, 0.048, teal)
        for (let j = 0; j < 6; j++) b.box(x + 6.01 * t - 2.6 + j, 2.04, -49.846, 0.018, 3.67, 0.044, metal)
      }
    }
  }
  // Un portique et son panneau indiquent la salle de destination de chaque
  // galerie. Les voisins directs changent d'une salle à l'autre.
  function hall(x, z, turn, number) {
    const len = turn ? 30 : 26
    const box = (u, y, v, w, h, d, c, key = '') =>
      b.box(x + (turn ? v : u), y, z + (turn ? u : v), turn ? d : w, h, turn ? w : d, c, 0, 0, 0, key)
    const pipe = (u, y, width, color) =>
      b.beam(
        x + (turn ? -len / 2 : u),
        y,
        z + (turn ? u : -len / 2),
        x + (turn ? len / 2 : u),
        y,
        z + (turn ? u : len / 2),
        width,
        color,
        width,
        '',
        true,
      )
    for (const s of sides) {
      for (let j = 0; j < 3; j++)
        pipe(s * (2.49 - j * 0.23), 3.58, j === 0 ? 0.266 : 0.146, j === 0 ? bronze : metal)
      for (let j = 0; j < 3; j++) pipe(s * 2.88, 0.5 + j * 0.13, 0.081, j === 2 ? ochre : ink)
      const end = len / 2 - 0.17
      const v = s * end
      const near = number + (s === 1 ? (turn ? 1 : 3) : 0)
      const far = number + (s === -1 ? (turn ? 1 : 3) : 0)
      box(0, 3.67, v, 6, 1.16, 0.28, ink)
      sign(
        b,
        x + (turn ? v + s * 0.2 : 0),
        3.49,
        z + (turn ? 0 : v + s * 0.2),
        turn ? half * s : angle(s),
        far,
        3.76,
      )
      sign(
        b,
        x + (turn ? v - s * 0.2 : 0),
        3.49,
        z + (turn ? 0 : v - s * 0.2),
        turn ? -half * s : angle(-s),
        near,
        3.76,
      )
      for (const t of sides) box(t * 2.81, 1.9, v, 0.37, 3.8, 0.53, metal, 'steel')
      light(x + (turn ? 8 * s : 0), z + (turn ? 0 : 8 * s), luminous, turn)
    }
    for (let i = -2; i <= 2; i++) {
      const v = i * 5
      box(0, 4.067, v, 6, 0.35, 0.29, ink)
      box(0, 3.88, v, 6, 0.045, 0.36, metal)
      for (const s of sides) {
        box(2.94 * s, 2.1, v, 0.14, 4.2, 0.21, ink)
        box(2.88 * s, 3.592, v, 0.14, 0.71, 0.12, metal)
        box(2.33 * s, 3.413, v, 1.24, 0.088, 0.14, ink)
        box(2.86 * s, 0.48, v, 0.16, 0.53, 0.12, metal)
        if (i % 2 !== 0) box(2.833 * s, 2.25, v, 0.146, 0.724, 0.092, 0xebb97b, 'lit')
      }
    }
  }
  for (const [i, z] of zs.entries()) for (const [j, x] of [-24, 24].entries()) hall(x, z, true, i * 3 + j)
  for (const [i, x] of xs.entries()) for (const [j, z] of [-21, 21].entries()) hall(x, z, false, i + 3 * j)
}
function wayfinding(b) {
  sign(b, -5.7, 2.24, 34.077, 0, 15, 4.2)
  sign(b, 5.7, 2.56, 34.077, 0, 16, 4.2)
  sign(b, 0, 2.35, 49.9, Math.PI, 14, 4.69)
  sign(b, -51, 2.98, 49.87, Math.PI, 12, 4.13)
  sign(b, -51, 2.92, 46.21, Math.PI, 12, 4.42)
  sign(b, -41.97, 2.94, 41, half, 19, 3.2)
  sign(b, 52, 2.43, -47.47, 0, 10, 4.85)
  sign(b, -53, 2.38, -46.25, 0, 11, 3.61)
  sign(b, 0, 2.28, -49.91, 0, 13, 4.72)
  // Panneaux sur rails, écrans de contrôle et tablettes rabattables.
  for (const [x, z, w, y] of [
    [-51, 46.21, 4, 2.92],
    [52, -47.47, 4.61, 2.43],
    [-53, -46.25, 3, 2.38],
  ]) {
    for (const s of sides) b.box(x + w * 0.41 * s, (4.25 + y) / 2, z, 0.046, 4.25 - y, 0.057, metal)
  }
  for (const [x, z, y] of [
    [52, -46.85, 1.25],
    [-53, -46.23, 1.19],
  ]) {
    b.box(x, y - 0.083, z, 0.85, 0.079, 0.634, metal)
    b.box(x, y - 0.29, z - 0.23, 0.48, 0.384, 0.057, ink)
  }
  for (const span of spans) {
    const { x, z, vertical: v } = span
    for (const s of sides) {
      const a = v ? x : x + s * 3.25,
        d = v ? z + s * 3.25 : z
      sign(b, a, 3.31, d, v ? angle(s) : half * s, 9, 3.29)
      b.box(a, 3.9, d, 0.107, 0.69, 0.14, ink)
      b.box(a, 0.009, d, v ? 5.93 : 0.29, 0.013, v ? 0.29 : 5.93, ochre)
      for (let j = -9; j <= 9; j++) {
        const u = j * 0.306
        b.box(a + (v ? u : 0), 0.018, d + (v ? 0 : u), 0.128, 0.01, 0.32, ink, v ? 0.43 : half + 0.43)
      }
    }
  }
}

// Les portes du laboratoire se rétractent dans les retours du paroi.
// Le monte-charge est un cul-de-sac. Un rideau matérialise sa fermeture.
function security(parent, b, textures) {
  const leaves = gates.map(({ x, z, d }) => {
    const gate = new T.Group()
    parent.add(gate)
    gate.position.set(x, 0, z)
    gate.rotation.y = d > 2 ? half : 0
    const frame = batch(gate, textures)
    frame.box(0, 1.96, 0, 6, 3.92, 0.36, 0x697471, 0, 0, 0, 'steel')
    for (let j = 0; j < 13; j++) frame.box(0, j * 0.291, 0, 6, 0.037, 0.39, ink)
    for (const s of sides) {
      frame.wall(0, 1.6, s * 0.202, 6, 0.21, angle(s), 0xf0b969, 'caution', 12, 1)
      frame.box(0, 2.1, s * 0.206, 1.12, 0.069, 0.049, 0xff653b, 0, 0, 0, 'lit')
    }
    frame.flush()
    return gate
  })
  const indicators = []
  for (const lift of [true, false]) {
    const x = lift ? 48 : -56.8,
      z = lift ? 49.81 : 0,
      turn = lift ? Math.PI : half
    const cx = lift ? 48 : -52,
      cz = lift ? 45 : 0
    b.box(x, 1.9, z, 5.77, 3.9, 0.36, ink, turn)
    b.box(
      x + Math.sin(turn) * 0.21,
      1.41,
      z + Math.cos(turn) * 0.21,
      4.35,
      2.81,
      0.12,
      0x65938b,
      turn,
      0,
      0,
      'steel',
    )
    sign(b, x + Math.sin(turn) * 0.32, 3.36, z + Math.cos(turn) * 0.32, turn, lift ? 17 : 18, 4.9)
    for (const s of sides) {
      b.box(
        x + Math.sin(turn) * 0.3 + Math.cos(turn) * s * 2.39,
        1.51,
        z + Math.cos(turn) * 0.3 - Math.sin(turn) * s * 2.39,
        0.14,
        3.02,
        0.16,
        ochre,
        turn,
      )
      b.box(cx + s * 2.93, 0.008, cz, 0.13, 0.012, 5.99, ochre)
      b.box(cx, 0.008, cz + s * 2.93, 5.81, 0.012, 0.13, ochre)
    }
    const trim = new T.Mesh(new T.BoxGeometry(3.92, 0.11, 0.08), new T.MeshBasicMaterial())
    trim.position.set(x + Math.sin(turn) * 0.34, 2.72, z + Math.cos(turn) * 0.34)
    trim.rotation.y = turn
    parent.add(trim)
    indicators.push(trim.material.color)
  }
  const blind = new T.Group()
  blind.position.set(48, 0, 49.34)
  parent.add(blind)
  const q = batch(blind, textures)
  for (let i = 0; i < 15; i++) {
    q.box(0, 0.1 + i * 0.196, 0, 4.71, 0.19, 0.12, 0x743c26)
    q.box(0, 0.031 + i * 0.196, 0, 4.71, 0.046, 0.179, ink)
  }
  q.wall(0, 1.46, -0.106, 4.71, 0.28, Math.PI, 0xefaf6a, 'caution', 8, 1)
  q.flush()
  return (g) => {
    const v = g.vault
    for (const gate of leaves) {
      gate.visible = !v.power || g.time - v.openAt < 0.68
      gate.position.y = v.power ? Math.min(4.5, (g.time - v.openAt) * 6.7) : 0
    }
    indicators[0].setHex(v.closed ? 0xef4024 : v.dossier ? 0x59ffbf : 0xf5bd55)
    indicators[1].setHex(v.dossier ? 0x59ffbf : 0xf5bd55)
    blind.visible = v.closed
    if (v.closed) blind.position.y = Math.max(0, 3.1 - (g.time - v.closedAt) * 6.17)
  }
}

function illumination(parent, lamps, economy) {
  const ambient = new T.HemisphereLight(0xc0e2fa, 0x7d8480, 1.09)
  parent.add(ambient)
  const sources = []
  for (let i = 0; i < (economy ? 2 : 5); i++) {
    const lamp = new T.PointLight(0xe5f5ff, 24, 10.6, 1.72)
    sources.push(lamp)
    parent.add(lamp)
  }
  const alarm = new T.PointLight(0xff3d19, 0, 10, 1.61)
  parent.add(alarm)
  return (g, settings) => {
    const p = g.player
    for (const l of lamps) l.dist = (l.x - p.x) ** 2 + (l.z - p.z) ** 2
    lamps.sort((a, b) => a.dist - b.dist)
    for (const [i, l] of sources.entries()) {
      const { x, z, col } = lamps[i]
      l.color.setHex(col)
      l.position.set(x, 3.66, z)
      l.intensity =
        (g.vault.power ? 36 : 24) *
        (i !== sources.length - 1 ? 1 : Math.min(1, (lamps[i + 1].dist - lamps[i].dist) * 0.3))
    }
    const current = lamps[0]
    alarm.position.set(current.x, 3.32, current.z)
    const siren = g.vault.dossier && !g.vault.closed
    alarm.intensity = siren ? (settings?.flashes ? 21 + 18 * Math.cos(g.time * 5) : 16) : 0
  }
}
function contacts(parent, textures, economy) {
  const mat = new T.MeshBasicMaterial({
    map: textures.flare,
    color: 0x020608,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const geom = new T.PlaneGeometry(1, 1)
  geom.rotateX(-half)
  const mesh = new T.InstancedMesh(geom, mat, 64)
  mesh.frustumCulled = false
  parent.add(mesh)
  const m = new T.Matrix4()
  return (g) => {
    let count = 0
    function shade(o, r) {
      if (count === 64 || Math.hypot(g.player.x - o.x, g.player.z - o.z) > (economy ? 19 : 39)) return
      m.makeScale(r, 1, r * 0.91)
      m.setPosition(o.x, 0.019, o.z)
      mesh.setMatrixAt(count++, m)
    }
    for (const a of g.actors) shade(a, a.hp ? 1.8 : 2.33)
    for (const c of g.crates) shade(c, 1.66)
    for (const s of g.slabs) if (!s.fallen) for (const p of s.support) if (p.hp) shade(p, 2.09)
    mesh.count = count
    mesh.instanceMatrix.needsUpdate = true
  }
}
export function createVault(parent, textures, economy) {
  void prepareVault()
  const rand = randomSource(7194),
    lamps = []
  const maps = { ...textures, wayfinding: atlas() }
  const b = batch(parent, maps)
  cladding(b)
  electrical(b, lamps)
  paving(parent, maps, lamps, economy, rand)
  wayfinding(b)
  const machinery = outfit(parent, b, maps, rand)
  const doors = security(parent, b, maps)
  b.flush()
  const lights = illumination(parent, lamps, economy)
  const shade = contacts(parent, maps, economy)
  const collapse = createFailure(parent, maps, spans)
  return (g, settings) => {
    machinery(g)
    doors(g)
    shade(g)
    lights(g, settings)
    collapse(g, settings)
  }
}
