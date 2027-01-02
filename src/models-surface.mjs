import * as T from 'three'
import { Assembly, tint } from './models-geometry.mjs'

// One original diffuse atlas shared by all human rigs and view models.
// Keep an inset around each island to prevent neighbouring tiles bleeding
// into the face or fabric when the mip level changes.
const islands = [
  [0, 0, 1, 1],
  [1, 0, 2, 1],
  [2, 0, 3, 1],
  [0, 1, 1, 2],
  [1, 1, 2, 2],
  [2, 1, 3, 2],
  [0, 2, 1, 3],
  [1, 2, 2, 3],
  [2, 2, 3, 3],
]
export const faceA = 0,
  faceB = 1,
  faceC = 2,
  shirt = 3,
  denim = 4,
  camo = 5,
  metal = 6,
  nylon = 7,
  skin = 8,
  glass = 9

let atlas
export function surfaceMap() {
  if (!atlas && typeof document !== 'undefined') {
    atlas = new T.TextureLoader().load(new URL('./art/models-atlas.webp', import.meta.url).href)
    atlas.colorSpace = T.SRGBColorSpace
    atlas.anisotropy = 4
  }
  return atlas || null
}

const oscillate = (x) => Math.abs((((x % 2) + 2) % 2) - 1)

export class Surface extends Assembly {
  constructor(tile = nylon) {
    super()
    this.tile = tile
    this.vertices = []
  }
  face(color, ...points) {
    for (let i = 1; i < points.length - 1; i++) this.vertices.push(points[0], points[i], points[i + 1])
    for (const point of points) point.tile ??= this.tile
    super.face(color, ...points)
  }
  rail(c, x, y, z, w, h, d, bevel) {
    if (this.distant) super.box(c, x, y, z, w, h, d)
    else if (this.figure && Math.min(w, h) > 0.029) this.pad(c, x, y, z, w, h, d)
    else super.rail(c, x, y, z, w, h, d, bevel)
  }
  // Poche ou boîtier rembourré : section en superellipse, bouts fondus.
  pad(c, x, y, z, w, h, d) {
    const r = Math.min(w, h, d) * 0.3
    const rows = [
      [0.5 * d, 0.78],
      [0.5 * d - 0.3 * r, 0.94],
      [0.5 * d - r, 1],
      [r - 0.5 * d, 1],
      [0.3 * r - 0.5 * d, 0.94],
      [-0.5 * d, 0.78],
    ]
    const bend = (t) => Math.sign(t) * Math.abs(t) ** 0.42
    this.sweep(c, rows, 16, ([t, k], u) => {
      const a = (u - 0.5) * 2 * Math.PI
      const inset = (1 - k) * r * 2.2
      const px = bend(Math.sin(a)) * (w / 2 - inset),
        py = -bend(Math.cos(a)) * (h / 2 - inset)
      const p = [x + px, y + py, z + t]
      p.uv = [oscillate((px + t) * 4), oscillate((py + t * 0.3) * 4)]
      p.shade = 0.92 + 0.08 * k
      return p
    })
  }
  tube(c, a, b, r, n, tip) {
    super.tube(c, a, b, r, this.distant ? 4 : n, tip)
  }
  // Sweep a closed, continuously shaded cross-section over an ordered set
  // of curves. A split UV seam on the back allows wraparound clothing.
  sweep(c, rows, n, makePoint, closeBase = true) {
    if (this.distant) {
      n = Math.min(11, n)
      rows = rows.filter((_, i) => i === 0 || i === rows.length - 1 || i % 3 === 1)
    }
    const rings = rows.map((row, j) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const p = makePoint(row, i / n, j)
        p.normal = new T.Vector3()
        if (p.seam) p.seam.normal = p.normal
        p.tile ??= this.tile
        return p
      }),
    )
    const ab = new T.Vector3(),
      ac = new T.Vector3()
    for (let j = 1; j < rings.length; ++j) {
      for (let i = 0; i < n; ++i) {
        const a = rings[j - 1][i],
          b = rings[j][i],
          d = rings[j - 1][i + 1],
          e = rings[j][i + 1]
        ab.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
        ac.set(d[0] - a[0], d[1] - a[1], d[2] - a[2])
        ab.cross(ac).normalize()
        for (const p of [a, b, d, e]) p.normal.add(ab)
        // A seam can switch UV islands without a hard edge in the normal
        // field, for instance where the face turns into the side of the jaw.
        if (a.seam && b.seam && e.seam && d.seam) this.face(c, a.seam, b.seam, e.seam, d.seam)
        else this.face(c, a, b, e, d)
      }
    }
    for (const ring of rings) {
      ring[0].normal.add(ring[n].normal)
      ring[n].normal.copy(ring[0].normal)
      for (const p of ring) p.normal.normalize()
    }
    if (closeBase) this.face(tint(c, 0.73), ...rings[0].slice(0, n))
    this.face(c, ...rings.at(-1).slice(0, n).reverse())
  }
  loft(c, sections, count = this.figure ? 18 : 12) {
    const min = sections[0][1],
      height = Math.max(0.001, sections.at(-1)[1] - min)
    this.sweep(c, sections, count, ([x, y, z, w, d, wrinkle = 0], u, j) => {
      const angle = (u - 0.5) * Math.PI * 2
      const fold = Math.sin(angle * 5.0 + j * 0.65) + Math.cos(angle * 3.0 - j * 0.81)
      // Gather at the belt and drape around the edge of the rib cage.
      const cloth = this.tile === shirt && d > 0.19
      const drape = cloth ? Math.sin(22 * (y - min) + 1.2 * Math.sin(angle * 2)) : 0
      const scale = 1 + wrinkle * fold + 0.018 * drape
      const p = [
        x + Math.sin(angle) * w * scale * 0.5,
        y + wrinkle * fold * 0.051,
        z -
          Math.cos(angle) * d * scale * 0.5 -
          (cloth ? 0.011 * Math.max(0, Math.cos(angle)) * Math.exp(-((y - 1.355) ** 2) / 0.003) : 0),
      ]
      const collar = this.tile === shirt ? 0.22 : 0
      p.uv = [oscillate(2 * u + 0.5), 1 - ((1 - collar) * (y - min)) / height]
      p.shade = 1 + wrinkle * fold * 2 + 0.077 * drape
      return p
    })
  }
  // Limb and sleeve profiles are specified along their bone, with variable
  // widths, compressed folds and a consistent weave along the long axis.
  sleeve(c, start, end, rows, count = this.figure ? 16 : 12) {
    const origin = new T.Vector3(...start)
    const axis = new T.Vector3(...end).sub(origin)
    const v = new T.Vector3().crossVectors(new T.Vector3(1, 0, 0), axis).normalize()
    const right = new T.Vector3().crossVectors(axis, v).normalize()
    // Keep eight samples around the face and trunk. Distant sleeves
    // and legs occupy only a handful of pixels across the elbow or knee.
    this.sweep(c, rows, this.distant ? 9 : count, ([along, r, crease = 0], u, j) => {
      const a = u * Math.PI * 2
      const wave = Math.sin(4 * a + j * 0.94) + Math.cos(a * 3 - j * 0.17)
      // Pronator and extensor masses taper to the radial and ulnar ridges.
      // Keep cuffs circular while breaking up the underlying skin profile.
      const flesh = this.tile === skin
      const muscle = flesh
        ? Math.sin(Math.PI * along) *
          (0.082 * Math.cos(a * 2 - 0.7 * along) + 0.055 * Math.sin(a * 3 + along))
        : 0
      const tendon = flesh ? along ** 4 * 0.045 * Math.sin(a * 7) : 0
      const radius = r * (1 + wave * crease + muscle + tendon)
      const p = origin
        .clone()
        .addScaledVector(axis, along + crease * 0.09 * wave)
        .addScaledVector(right, Math.cos(a) * radius)
        .addScaledVector(v, Math.sin(a) * radius)
        .toArray()
      p.uv = [u, this.tile === shirt ? 0.22 + 0.73 * along : along]
      p.shade = 1 + wave * crease * 3 + muscle + tendon
      return p
    })
  }
  build(tile = 0.48) {
    const geometry = super.build(tile)
    const { normal, uv, color } = geometry.attributes
    for (const [i, p] of this.vertices.entries()) {
      if (p.normal) {
        p.index = undefined
        normal.setXYZ(i, p.normal.x, p.normal.y, p.normal.z)
      }
      const [x, y, x2, y2] = islands[p.tile === glass ? metal : p.tile]
      const u = p.uv?.[0] ?? oscillate(uv.getX(i) + 0.51)
      const v = p.uv?.[1] ?? oscillate(uv.getY(i) + 0.47)
      const border = p.tile < 3 ? 0.004 : 0.037
      uv.setXY(
        i,
        (x + (border + u * (1 - 2 * border)) * (x2 - x)) / 3,
        1 - (y + (border + v * (1 - 2 * border)) * (y2 - y)) / 3,
      )
      const shade = (p.shade || 1) * (p.tile === nylon ? 1.83 : p.tile === metal ? 1.63 : 1)
      for (let j = 0; j < 3; j++) color.array[3 * i + j] *= shade
    }
    // Reuse vertices across adjacent faces with continuous normals and UVs.
    // The renderer only has to skin each shared point once per cache line.
    const remap = new Uint32Array(this.vertices.length)
    const glassy = []
    let count = 0
    geometry.setIndex(
      this.vertices.map((p, i) => {
        if (p.normal && p.index !== undefined) return p.index
        if (p.normal) p.index = count
        remap[count] = i
        if (p.tile === glass) glassy[count] = 13
        return count++
      }),
    )
    // Drop duplicate attribute tuples as well. Sharing index entries alone
    // leaves unused copies of the bind pose and skin data in every LOD.
    if (count < this.vertices.length)
      for (const [name, attr] of Object.entries(geometry.attributes)) {
        const { array, itemSize } = attr
        const compact = new array.constructor(count * itemSize)
        for (let j = 0; j < count; j++) {
          const from = remap[j] * itemSize
          for (let k = 0; k < itemSize; k++) compact[j * itemSize + k] = array[from + k]
        }
        geometry.setAttribute(name, new T.BufferAttribute(compact, itemSize, attr.normalized))
      }
    geometry.userData.kinds = glassy
    return geometry
  }
}
