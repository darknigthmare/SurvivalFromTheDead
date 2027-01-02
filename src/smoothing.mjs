import * as T from 'three'

// Le rendu économique conserve les volumes simples. Le client règle ce choix
// avant de construire une scène.
export const detail = { fine: true }

function opening(p, a, b, c) {
  const ux = p[b] - p[a],
    uy = p[b + 1] - p[a + 1],
    uz = p[b + 2] - p[a + 2],
    vx = p[c] - p[a],
    vy = p[c + 1] - p[a + 1],
    vz = p[c + 2] - p[a + 2]
  const size = Math.hypot(ux, uy, uz) * Math.hypot(vx, vy, vz)
  return Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy + uz * vz) / size)))
}

// Normales lissées tant que l'angle entre deux faces reste sous le pli. Le
// poids est l'aire de la face multipliée par l'angle au sommet. Une petite
// facette ne courbe donc jamais le grand panneau voisin et la diagonale choisie
// pour couper un quadrilatère ne penche pas la lumière. Les sommets ne sont ni ajoutés ni déplacés.
export function creaseNormals(positions, index, degrees = 42) {
  const corners = index ? index.length : positions.length / 3
  const limit = Math.cos((degrees * Math.PI) / 180)
  const normals = new Float32Array(positions.length)
  const faces = new Float32Array(corners)
  const units = new Float32Array(corners)
  const spots = new Map()
  const at = (i) => (index ? index[i] : i)
  for (let i = 0; i < corners; i += 3) {
    const a = at(i) * 3,
      b = at(i + 1) * 3,
      c = at(i + 2) * 3
    const ux = positions[b] - positions[a],
      uy = positions[b + 1] - positions[a + 1],
      uz = positions[b + 2] - positions[a + 2]
    const vx = positions[c] - positions[a],
      vy = positions[c + 1] - positions[a + 1],
      vz = positions[c + 2] - positions[a + 2]
    const x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx
    const length = Math.hypot(x, y, z)
    faces.set([x, y, z], i)
    if (length < 1e-12) continue
    units.set([x / length, y / length, z / length], i)
    for (const [p, q, r] of [
      [a, b, c],
      [b, c, a],
      [c, a, b],
    ]) {
      const angle = opening(positions, p, q, r)
      const key =
        Math.round(positions[p] * 1e4) +
        ',' +
        Math.round(positions[p + 1] * 1e4) +
        ',' +
        Math.round(positions[p + 2] * 1e4)
      const list = spots.get(key)
      if (list) list.push(i, angle)
      else spots.set(key, [i, angle])
    }
  }
  const owner = new Int32Array(positions.length / 3).fill(-1)
  for (let i = 0; i < corners; i++) {
    const v = at(i)
    const f = i - (i % 3)
    if (owner[v] < 0 && (units[f] || units[f + 1] || units[f + 2])) owner[v] = f
  }
  for (let v = 0; v < owner.length; v++) {
    const f = owner[v]
    if (f < 0) {
      normals[v * 3 + 1] = 1
      continue
    }
    const p = v * 3
    const near = spots.get(
      Math.round(positions[p] * 1e4) +
        ',' +
        Math.round(positions[p + 1] * 1e4) +
        ',' +
        Math.round(positions[p + 2] * 1e4),
    )
    let x = 0,
      y = 0,
      z = 0
    for (let k = 0; k < near.length; k += 2) {
      const n = near[k],
        angle = near[k + 1]
      const dot = units[f] * units[n] + units[f + 1] * units[n + 1] + units[f + 2] * units[n + 2]
      if (dot < limit) continue
      x += faces[n] * angle
      y += faces[n + 1] * angle
      z += faces[n + 2] * angle
    }
    const length = Math.hypot(x, y, z)
    if (length > 1e-12) normals.set([x / length, y / length, z / length], p)
    else normals.set([units[f], units[f + 1], units[f + 2]], p)
  }
  return normals
}

// Orienter chaque triangle vers l'extérieur d'un volume convexe centré.
function outward(positions, inset, index, triangle) {
  const [a, b, c] = triangle.map((i) =>
    new T.Vector3()
      .fromArray(positions, i * 3)
      .addScaledVector(new T.Vector3().fromArray(inset, i * 3), -0.1),
  )
  const n = b.clone().sub(a).cross(c.clone().sub(a))
  if (n.dot(a.clone().add(b).add(c)) < 0) triangle.reverse()
  index.push(...triangle)
}

// Boîte à 24 sommets. Les douze arêtes et les huit coins relient des sommets
// existants, tous confondus tant que le shader n'a pas ouvert le chanfrein.
export function bevelBox() {
  const geometry = new T.BoxGeometry()
  const positions = geometry.attributes.position.array
  const normals = geometry.attributes.normal.array
  const inset = new Float32Array(positions.length)
  const corners = new Map()
  for (let i = 0; i < 24; i++) {
    const sign = [0, 1, 2].map((k) => Math.sign(positions[i * 3 + k]))
    const axis = [0, 1, 2].findIndex((k) => Math.abs(normals[i * 3 + k]) > 0.5)
    for (let k = 0; k < 3; k++) inset[i * 3 + k] = k === axis ? 0 : sign[k]
    const key = sign.join()
    if (!corners.has(key)) corners.set(key, [])
    corners.get(key)[axis] = i
  }
  // Les six faces d'abord : ce préfixe suffit à la passe d'ombre.
  const index = [...geometry.index.array]
  geometry.userData.solid = index.length
  for (const triple of corners.values()) outward(positions, inset, index, triple.slice())
  for (let along = 0; along < 3; along++) {
    const [u, v] = [0, 1, 2].filter((k) => k !== along)
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        const pick = (end) => {
          const sign = []
          sign[along] = end
          sign[u] = a
          sign[v] = b
          return corners.get(sign.join())
        }
        const low = pick(-1),
          high = pick(1)
        outward(positions, inset, index, [low[u], high[u], high[v]])
        outward(positions, inset, index, [low[u], high[v], low[v]])
      }
  }
  geometry.setIndex(index)
  geometry.setAttribute('inset', new T.BufferAttribute(inset, 3))
  return geometry
}

// Cylindre unitaire avec la même couronne chanfreinée à chaque extrémité.
export function bevelCylinder(segments) {
  const positions = [],
    normals = [],
    uv = [],
    inset = [],
    index = [],
    rims = []
  const add = (x, y, z, n, t, i) => {
    positions.push(x, y, z)
    normals.push(...n)
    uv.push(...t)
    inset.push(...i)
    return positions.length / 3 - 1
  }
  const side = [[], []],
    cap = [[], []]
  for (const [e, y] of [-0.5, 0.5].entries()) {
    const up = Math.sign(y)
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2
      const s = Math.sin(a),
        c = Math.cos(a)
      side[e].push(add(s / 2, y, c / 2, [s, 0, c], [i / segments, e], [0, up, 0]))
      cap[e].push(add(s / 2, y, c / 2, [0, up, 0], [0.5 + c / 2, 0.5 + (s * up) / 2], [s, 0, c]))
    }
    const centre = add(0, y, 0, [0, up, 0], [0.5, 0.5], [0, 0, 0])
    for (let i = 0; i < segments; i++) {
      outward(positions, inset, index, [centre, cap[e][i], cap[e][i + 1]])
      outward(positions, inset, rims, [side[e][i], side[e][i + 1], cap[e][i + 1]])
      outward(positions, inset, rims, [side[e][i], cap[e][i + 1], cap[e][i]])
    }
  }
  for (let i = 0; i < segments; i++) {
    outward(positions, inset, index, [side[0][i], side[0][i + 1], side[1][i + 1]])
    outward(positions, inset, index, [side[0][i], side[1][i + 1], side[1][i]])
  }
  const geometry = new T.BufferGeometry()
  geometry.userData.solid = index.length
  index.push(...rims)
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('inset', new T.Float32BufferAttribute(inset, 3))
  geometry.setIndex(index)
  return geometry
}

// Dans la passe d'ombre, l'arête chanfreinée est plate : elle ne projette rien.
// Le maillage n'y dessine que son volume simple, sans appel ni tampon de plus.
export function simpleShadow(mesh) {
  const solid = mesh.geometry.userData.solid
  if (!solid) return mesh
  mesh.onBeforeShadow = (r, o, c, s, geometry) => geometry.setDrawRange(0, solid)
  mesh.onAfterShadow = (r, o, c, s, geometry) => geometry.setDrawRange(0, Infinity)
  return mesh
}

// Un câble reste léger. Un bidon ou une roue montrent leur contour.
export const ROUND = { visible: 0.11, sides: 18 }
// Sous quatre centimètres, le chanfrein passe sous le pixel à deux mètres.
export const visibleEdge = (w, h, d) => Math.min(w, h, d) >= 0.04

// Largeur du chanfrein en mètres, identique dans le shader et les tests.
export const BEVEL = { metres: 0.032, share: 0.17 }
export const bevelWidth = (w, h, d) => Math.min(BEVEL.metres, BEVEL.share * Math.min(w, h, d))

// L'échelle vient de la matrice d'instance. Une poutre de dix mètres et un
// boulon gardent ainsi une arête régulière, sans déformation.
export function bevelled(material) {
  const compile = material.onBeforeCompile
  const key = material.customProgramCacheKey
  material.onBeforeCompile = function (shader, renderer) {
    compile?.call(this, shader, renderer)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n#ifdef USE_INSTANCING\nattribute vec3 inset;\n#endif')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 span = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          float bevel = min(${BEVEL.metres.toFixed(4)}, ${BEVEL.share.toFixed(4)} * min(span.x, min(span.y, span.z)));
          transformed -= inset * bevel / max(span, vec3(1e-5));
        #endif`,
      )
  }
  material.customProgramCacheKey = function () {
    return (key?.call(this) ?? '') + '|chanfrein'
  }
  return material
}
