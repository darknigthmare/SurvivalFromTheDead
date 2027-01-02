import * as THREE from 'three'
import { creaseNormals } from './smoothing.mjs'

// Shapes are baked to vertex colours and normals, so even articulated models
// use one geometry, one material and one draw call for all their solid parts.
const palette = new Map()
const color = (value) => {
  if (value?.isColor) return value
  if (!palette.has(value)) palette.set(value, new THREE.Color(value))
  return palette.get(value)
}
export const tint = (value, factor) => color(value).clone().multiplyScalar(factor)
const vector = (xyz) => new THREE.Vector3(...xyz)
const rings = new Map()
function ellipse(n) {
  if (!rings.has(n)) {
    const step = (Math.PI * 2) / n
    rings.set(
      n,
      Array.from({ length: n }, (_, i) => [Math.cos(step * (i + 0.5)), Math.sin(step * (i + 0.5))]),
    )
  }
  return rings.get(n)
}

export class Assembly {
  constructor() {
    this.positions = []
    this.colors = []
    this.indices = []
    this.joints = []
    this.bone = 0
  }
  // Joint positions are absolute in the bind pose.
  joint(name, parent, x, y, z) {
    this.bone = this.joints.length
    this.joints.push({ name, parent, x, y, z })
    return this.bone
  }
  face(c, ...points) {
    const { r, g, b } = color(c)
    for (let i = 1; i < points.length - 1; i++) {
      this.positions.push(...points[0], ...points[i], ...points[i + 1])
      this.colors.push(r, g, b, r, g, b, r, g, b)
      if (this.joints.length) {
        for (let j = 0; j < 3; j++) this.indices.push(this.bone, 0, 0, 0)
      }
    }
  }
  // Connect two or more rings around the long axis. Rings are ordered
  // counterclockwise as seen from the base. Dark undersides suggest contact.
  solid(c, rings, sides) {
    const base = rings[0]
    this.face(tint(c, 0.76), ...base)
    for (let j = 1; j < rings.length; j++) {
      const lower = rings[j - 1],
        upper = rings[j]
      for (let i = 0; i < base.length; i++) {
        const k = (i + 1) % base.length
        this.face(sides ? sides(i, j) : c, lower[i], upper[i], upper[k], lower[k])
      }
    }
    this.face(c, ...rings.at(-1).slice().reverse())
  }
  // Stacked elliptical cross-sections [x, y, z, width, depth, optional y offsets].
  loft(c, sections, count = 8) {
    this.solid(
      c,
      sections.map(([x, y, z, w, d, offsets]) =>
        ellipse(count).map(([a, b], i) => [x + (a * w) / 2, y + (offsets?.[i] || 0), z + (b * d) / 2]),
      ),
    )
  }
  oval(c, x, y, z, w, h, d, n = 8) {
    if (!this.distant) {
      const steps = this.figure
        ? [-0.5, -0.43, -0.25, 0.25, 0.43, 0.5]
        : [-0.5, -0.455, -0.38, -0.26, 0, 0.26, 0.38, 0.455, 0.5]
      const rows = steps.map((t) => {
        const k = Math.max(0.42, (1 - Math.abs(2 * t) ** 2.7) ** (1 / 2.7))
        return [x, y + t * h, z, w * k, d * k]
      })
      return this.loft(c, rows, Math.max(n, this.figure ? 12 : 14))
    }
    this.loft(
      c,
      [
        [x, y - h / 2, z, w * 0.52, d * 0.52],
        [x, y - h * 0.23, z, w, d],
        [x, y + h * 0.23, z, w, d],
        [x, y + h / 2, z, w * 0.52, d * 0.52],
      ],
      n,
    )
  }
  box(c, x, y, z, w, h, d) {
    const l = x - w / 2,
      r = x + w / 2,
      a = z - d / 2,
      b = z + d / 2
    const ring = (h) => [
      [l, h, a],
      [r, h, a],
      [r, h, b],
      [l, h, b],
    ]
    this.solid(c, [ring(y - h / 2), ring(y + h / 2)])
  }
  // Barrel-oriented prism with bevelled corners.
  rail(c, x, y, z, w, h, d, bevel = Math.min(w, h) * 0.18) {
    const l = x - w / 2,
      r = x + w / 2,
      a = y - h / 2,
      b = y + h / 2,
      v = bevel
    const ring = (t) => [
      [l, b - v, t],
      [l + v, b, t],
      [r - v, b, t],
      [r, b - v, t],
      [r, a + v, t],
      [r - v, a, t],
      [l + v, a, t],
      [l, a + v, t],
    ]
    if (!this.distant && !this.figure && Math.min(w, h) > 0.009 && v > 0) {
      // Angles vraiment arrondis et bouts adoucis, sans filet clair artificiel.
      const turns = Math.min(w, h) > 0.022 ? 3 : 2
      const soft = Math.min(v * 0.7, d * 0.2, 0.006)
      const round = (t, inset) => {
        const points = []
        for (const [cx, cy, from] of [
          [l + v, b - v, Math.PI],
          [r - v, b - v, Math.PI / 2],
          [r - v, a + v, 0],
          [l + v, a + v, -Math.PI / 2],
        ])
          for (let i = 0; i <= turns; i++) {
            const angle = from - (i * Math.PI) / 2 / turns
            points.push([cx + Math.cos(angle) * (v - inset), cy + Math.sin(angle) * (v - inset), t])
          }
        return points
      }
      const worn = tint(c, 1.1)
      return this.solid(
        c,
        [
          round(z - d / 2, soft),
          round(z - d / 2 + soft, 0),
          round(z + d / 2 - soft, 0),
          round(z + d / 2, soft),
        ],
        (i) => (i % (turns + 1) === turns ? c : worn),
      )
    }
    const edge = tint(c, 1.3)
    this.solid(c, [ring(z - d / 2), ring(z + d / 2)], (i) => (i % 2 ? c : edge))
  }
  tube(c, a, b, radius, count = 8, endRadius = radius) {
    // Une section visible de près garde un contour rond. Les fils restent légers.
    if (!this.distant && count > 5)
      count = this.figure
        ? Math.max(count, radius < 0.014 ? 7 : 14)
        : Math.max(count, radius < 0.006 ? 8 : radius < 0.016 ? 14 : 22)
    const axis = vector(b).sub(vector(a)).normalize()
    const u = new THREE.Vector3(Math.abs(axis.x) > 0.85 ? 0 : 1, Math.abs(axis.x) > 0.85 ? 1 : 0, 0)
    const v = new THREE.Vector3().crossVectors(u, axis).normalize()
    u.crossVectors(axis, v)
    const ring = (origin, radius) =>
      ellipse(count).map(([x, y]) =>
        vector(origin)
          .addScaledVector(u, x * radius)
          .addScaledVector(v, y * radius)
          .toArray(),
      )
    this.solid(c, [ring(a, radius), ring(b, endRadius)])
  }
  build(tile = 0) {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    if (this.indices.length) {
      const weights = new Float32Array(this.indices.length)
      for (let i = 0; i < weights.length; i += 4) weights[i] = 1
      geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.indices, 4))
      geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4))
      geometry.userData.joints = this.joints
    }
    geometry.computeVertexNormals()
    if (tile) {
      // Planar projection per flat face avoids stretching tiny metal details.
      const normals = geometry.getAttribute('normal').array,
        uv = []
      for (let i = 0; i < this.positions.length; i += 3) {
        const x = Math.abs(normals[i]),
          y = Math.abs(normals[i + 1]),
          z = Math.abs(normals[i + 2])
        uv.push(
          this.positions[x > y && x > z ? i + 2 : i] / tile,
          this.positions[y >= x && y > z ? i + 2 : i + 1] / tile,
        )
      }
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    }
    // Les UV planaires lisent les faces d'origine. Le lissage vient ensuite.
    geometry.setAttribute('normal', new THREE.BufferAttribute(creaseNormals(this.positions, null, 50), 3))
    return geometry
  }
}

export function articulate(geometry, material) {
  const mesh = new THREE.SkinnedMesh(geometry, material)
  const joints = geometry.userData.joints
  const bones = joints.map((j) => Object.assign(new THREE.Bone(), { name: j.name }))
  for (const [i, j] of joints.entries()) {
    const parent = joints[j.parent]
    bones[i].position.set(j.x, j.y, j.z)
    if (parent) bones[i].position.sub(vector([parent.x, parent.y, parent.z]))
    const target = bones[j.parent] || mesh
    target.add(bones[i])
  }
  mesh.bind(new THREE.Skeleton(bones))
  // Conservative bound covering arm swings and a fall in any direction.
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 2.45)
  return [mesh, Object.fromEntries(bones.map((b) => [b.name, b]))]
}

// Soft radial alpha, generated without a canvas or an external image.
export function falloff(power) {
  const data = new Uint8Array(64 * 64 * 4)
  for (let i = 0; i < 64 * 64; i++) {
    const r = Math.hypot((i % 64) - 31.5, (i >> 6) - 31.5) / 32
    data.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - r * r) ** power)], i * 4)
  }
  const map = new THREE.DataTexture(data, 64, 64)
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  return map
}
const shade = new THREE.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
  map: falloff(2.6),
  opacity: 0.58,
  color: 0x170e16,
})
const plane = new THREE.PlaneGeometry(1, 1)
export function shadow(w, d) {
  const mesh = new THREE.Mesh(plane, shade)
  mesh.rotation.x = -Math.PI / 2
  mesh.scale.set(w, d, 1)
  mesh.position.y = 0.034
  return mesh
}
