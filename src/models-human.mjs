import * as T from 'three'
import { inflateSync } from 'three/examples/jsm/libs/fflate.module.js'
import archive from './art/humans.mjs'
import { bones, kinds, unpack } from './humans.mjs'

// Corps anatomiques partagés par tous les acteurs. Ils arrivent formés,
// habillés et pondérés. Ce module les pose sur le squelette du jeu, puis
// découpe dans leur surface les équipements souples : gilets, sangles, plaques.
let library
const bodies = () =>
  (library ??= unpack(inflateSync(Uint8Array.from(atob(archive), (c) => c.charCodeAt(0)))))

// Matières des équipements : suite de `kinds`, lues dans l'atlas d'origine.
export const matter = { nylon: 9, camo: 10, metal: 11, knit: 12, glass: 13 }

const crowd = {
  walker: [
    'striped', 'suit', 'clerk', 'vest', 'elder', 'docker', 'woman', 'father', 'young', 'tourist', 'worker', 'teen', 'sport',
  ],
  passenger: ['suit', 'woman', 'father', 'clerk', 'young', 'vest', 'tourist', 'docker', 'sport', 'elder', 'striped', 'teen'],
  runner: ['sport', 'young', 'teen', 'tourist'],
  screamer: ['woman', 'striped', 'clerk'],
  sleeper: ['striped', 'woman', 'father'],
  nocturnal: ['vest', 'suit', 'docker'],
  climber: ['young', 'vest', 'docker'],
  brute: ['worker'],
  armored: ['soldier'],
  player: ['soldier'],
  rival: ['soldier'],
}
export function bodyOf(kind, serial) {
  const list = crowd[kind] ?? crowd.walker
  return list[Math.abs(Math.trunc(serial)) % list.length]
}

// Teintes du haut et du bas. Les vêtements clairs prennent franchement la
// couleur, les tissus imprimés seulement une nuance.
const dyes = {
  plain: [0x7f9a8c, 0xb0654a, 0xc9b37c, 0x5c708f, 0xd8d2c2, 0x8c5563, 0x6f7f55],
  printed: [0xffffff, 0xc9d6df, 0xe6cfae, 0xb9c2a4, 0xd9b8a8],
}
export function dyeOf(kind, serial, body) {
  const n = Math.abs(Math.trunc(serial))
  if (kind === 'runner') return n & 1 ? 0xb9b27a : 0xc25a3c
  if (kind === 'nocturnal') return 0x5f6e74
  if (kind === 'climber') return 0x6d8ea0
  if (['suit', 'worker', 'elder', 'clerk'].includes(body)) return 0xffffff
  const list = ['woman', 'sport', 'young', 'docker', 'teen', 'father', 'tourist'].includes(body) ? dyes.plain : dyes.printed
  return list[(n * 3 + body.length) % list.length]
}

// Pantalons, chaussures et cheveux : une foule achète rarement le même jean.
const wash = [0xffffff, 0x6e7078, 0xb89a72, 0x8a8f78, 0x9fb0c6, 0x5b4c42, 0xc9c0ae]
const soles = [0xffffff, 0x4d4540, 0xa98a68, 0x6b6f74, 0xd9d4c8]
const manes = [0xffffff, 0x6a5f58, 0xd8b98a, 0x9a8f88, 0x574a44]
export function looksOf(kind, serial, body) {
  const n = Math.abs(Math.trunc(serial)),
    dye = dyeOf(kind, serial, body)
  if (body === 'soldier') return { dye, trouser: 0xffffff, leather: 0xffffff, strand: 0xffffff }
  const own = ['suit', 'sport', 'elder', 'clerk'].includes(body)
  return {
    dye,
    trouser: own ? 0xffffff : wash[(n * 5 + body.length) % wash.length],
    leather: body === 'suit' ? 0x3a322d : soles[(n * 2 + body.length) % soles.length],
    // Cheveux blancs : la planche d'origine est noire, il faut l'éclaircir.
    strand: body === 'elder' ? new T.Color(5.5, 5.3, 5) : manes[(n * 3 + body.length) % manes.length],
  }
}

const sides = [-1, 1]
const v = (a) => new T.Vector3(...a)
function along(from, to, start, end, twist) {
  // Rotation la plus courte, puis étirement sur l'axe de l'os seulement.
  const a = to.clone().sub(from),
    b = end.clone().sub(start)
  const q = new T.Quaternion()
    .setFromUnitVectors(a.clone().applyQuaternion(twist).normalize(), b.clone().normalize())
    .multiply(twist)
  const k = b.length() / a.length() - 1,
    n = a.clone().normalize()
  const stretch = new T.Matrix4().set(
    1 + k * n.x * n.x, k * n.x * n.y, k * n.x * n.z, 0,
    k * n.y * n.x, 1 + k * n.y * n.y, k * n.y * n.z, 0,
    k * n.z * n.x, k * n.z * n.y, 1 + k * n.z * n.z, 0,
    0, 0, 0, 1,
  )
  const m = new T.Matrix4().makeRotationFromQuaternion(q).multiply(stretch)
  return { q, m: m.setPosition(start.clone().sub(from.clone().applyMatrix4(m))) }
}
const frame = (a, c) => {
  const x = a.clone().normalize(),
    z = new T.Vector3().crossVectors(x, c).normalize()
  return new T.Matrix4().makeBasis(x, new T.Vector3().crossVectors(z, x), z)
}
// Sens des doigts puis de l'index vers l'auriculaire, arme épaulée.
const grips = {
  [-1]: { reach: [0.86, 0.2, -0.46], across: [0.42, 0.1, 0.9] },
  1: { reach: [-0.24, -0.12, -1], across: [0, -1, 0.16] },
}

export class Figure {
  constructor(name, distant, joints, armed) {
    const { levels, marks } = bodies()[name]
    const mesh = levels[distant ? 1 : 0]
    this.name = name
    this.distant = distant
    this.joints = joints
    this.mesh = mesh
    this.position = mesh.position.slice()
    this.normal = mesh.normal.slice()
    this.parts = []
    this.hidden = new Set()
    if (armed) this.shoulder(marks)
    const n = mesh.kind.length
    // Part du tronc, des bras et des jambes dans chaque sommet : les
    // découpes d'équipement s'y appuient plutôt que sur des boîtes.
    this.region = { trunk: new Float32Array(n), arm: new Float32Array(n), leg: new Float32Array(n) }
    for (let i = 0; i < 4 * n; i++) {
      const bone = bones[mesh.owner[i]]
      const key = /^(hips|chest)/.test(bone) ? 'trunk' : /^(arm|elbow)/.test(bone) ? 'arm' : /^(leg|knee)/.test(bone) ? 'leg' : null
      if (key) this.region[key][i >> 2] += mesh.weight[i]
    }
  }
  // Repose les bras mous du corps cuit sur la garde de l'arme.
  shoulder(marks) {
    const at = (name) => {
      const j = this.joints.find((b) => b.name === name)
      return new T.Vector3(j.x, j.y, j.z)
    }
    const moves = new Map()
    for (const s of sides) {
      const mark = Object.fromEntries(Object.entries(marks[s]).map(([k, p]) => [k, v(p)]))
      const reach = mark.middle.clone().sub(mark.wrist),
        across = mark.little.clone().sub(mark.index)
      const turn = frame(v(grips[s].reach), v(grips[s].across)).multiply(frame(reach, across).invert())
      // Le joint du jeu est au creux de la paume, pas au poignet.
      const inside = new T.Vector3().crossVectors(reach, across).normalize().multiplyScalar(0.03 * -s)
      const grasp = mark.wrist.clone().addScaledVector(reach, 0.95).add(inside)
      const hand = turn.clone().setPosition(at('hand' + s).sub(grasp.clone().applyMatrix4(turn)))
      const wrist = mark.wrist.clone().applyMatrix4(hand)
      const rest = [v([s * 0.181, 1.385, 0.004]), v([s * 0.257, 1.065, 0.026])]
      const upper = along(rest[0], rest[1], rest[0], at('elbow' + s), new T.Quaternion())
      const fore = along(rest[1], mark.wrist, at('elbow' + s), wrist, upper.q)
      moves.set('arm' + s, upper.m).set('elbow' + s, fore.m).set('hand' + s, hand)
    }
    const { owner, weight } = this.mesh
    const p = new T.Vector3(),
      n = new T.Vector3(),
      q = new T.Vector3(),
      sum = new T.Vector3(),
      dir = new T.Vector3()
    for (let i = 0; i < this.mesh.kind.length; i++) {
      if (![0, 1, 2, 3].some((k) => weight[4 * i + k] && moves.has(bones[owner[4 * i + k]]))) continue
      p.fromArray(this.position, 3 * i)
      n.fromArray(this.normal, 3 * i)
      sum.set(0, 0, 0)
      dir.set(0, 0, 0)
      for (let k = 0; k < 4; k++) {
        const w = weight[4 * i + k],
          m = moves.get(bones[owner[4 * i + k]])
        sum.addScaledVector(m ? q.copy(p).applyMatrix4(m) : p, w)
        dir.addScaledVector(m ? q.copy(n).transformDirection(m) : n, w)
      }
      sum.toArray(this.position, 3 * i)
      dir.normalize().toArray(this.normal, 3 * i)
    }
  }
  // Ajoute le corps lui-même. `tone(kind, x, y, z, i)` rend une couleur, et
  // peut changer la matière en rendant [couleur, matière].
  body(tone) {
    const { kind, shade, uv, index } = this.mesh
    const n = kind.length
    const part = { ...this.blank(n), index: Array.from(index) }
    part.position.set(this.position)
    part.normal.set(this.normal)
    part.uv.set(uv)
    const color = new T.Color()
    for (let i = 0; i < n; i++) {
      let t = tone?.(kind[i], this.position[3 * i], this.position[3 * i + 1], this.position[3 * i + 2], i) ?? 0xffffff
      part.kind[i] = kind[i]
      if (Array.isArray(t)) [t, part.kind[i]] = t
      color.set(t)
      color.multiplyScalar(shade[i]).toArray(part.color, 3 * i)
    }
    this.skin(part, Array.from({ length: n }, (_, i) => [[i, 1]]))
    this.parts.push(part)
  }
  // Retire du dessin les points du corps recouverts par du matériel rigide.
  hide(test) {
    for (let i = 0; i < this.mesh.kind.length; i++)
      if (test(this.mesh.kind[i], this.position[3 * i], this.position[3 * i + 1], this.position[3 * i + 2])) this.hidden.add(i)
  }
  blank(n) {
    return {
      position: new Float32Array(3 * n),
      normal: new Float32Array(3 * n),
      color: new Float32Array(3 * n),
      uv: new Float32Array(2 * n).fill(0.5),
      kind: new Float32Array(n),
      skinIndex: new Uint16Array(4 * n),
      skinWeight: new Float32Array(4 * n),
    }
  }
  skin(part, mixes) {
    const ids = (this.ids ??= bones.map((name) => this.joints.findIndex((b) => b.name === name)))
    for (const [i, mix] of mixes.entries()) {
      const sum = new Map()
      for (const [j, w] of mix)
        for (let k = 0; k < 4; k++) {
          const own = this.mesh.weight[4 * j + k] * w
          if (own) sum.set(ids[this.mesh.owner[4 * j + k]], (sum.get(ids[this.mesh.owner[4 * j + k]]) ?? 0) + own)
        }
      const top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4)
      const total = top.reduce((a, b) => a + b[1], 0)
      for (const [k, [bone, w]] of top.entries()) {
        part.skinIndex[4 * i + k] = bone
        part.skinWeight[4 * i + k] = w / total
      }
    }
  }
  // Coque épaisse : garde les points du vêtement où `field` est positif,
  // coupe net sur la frontière, décale de `lift` mètres et ferme la tranche.
  // field([x, y, z], normale, parts du corps) -> nombre
  shell({ color, kind = matter.nylon, lift = 0.01, field, bone, on = [kinds.top, kinds.bottom], puff = 0, cover = false }) {
    const { index, kind: source, shade } = this.mesh
    const points = [],
      seen = new Map(),
      triangles = [],
      rims = []
    const score = new Map()
    const read = (i) => {
      if (!score.has(i)) {
        const p = [this.position[3 * i], this.position[3 * i + 1], this.position[3 * i + 2]]
        const n = [this.normal[3 * i], this.normal[3 * i + 1], this.normal[3 * i + 2]]
        const { trunk, arm, leg } = this.region
        score.set(i, field(p, n, { trunk: trunk[i], arm: arm[i], leg: leg[i] }))
      }
      return score.get(i)
    }
    const point = (i, j = i, t = 0) => {
      const tag = i === j ? i : i < j ? i + '/' + j : j + '/' + i
      if (!seen.has(tag)) {
        seen.set(tag, points.length)
        points.push([i, j, t])
      }
      return seen.get(tag)
    }
    for (let f = 0; f < index.length; f += 3) {
      const ids = [index[f], index[f + 1], index[f + 2]]
      if (!on.includes(source[ids[0]])) continue
      const s = ids.map(read)
      if (s.every((x) => x <= 0)) continue
      const poly = [],
        cut = []
      for (let k = 0; k < 3; k++) {
        const a = ids[k],
          b = ids[(k + 1) % 3],
          sa = s[k],
          sb = s[(k + 1) % 3]
        if (sa > 0) poly.push(point(a))
        if (sa > 0 !== sb > 0) {
          const id = point(a, b, sa / (sa - sb))
          poly.push(id)
          cut.push([id, sa > 0])
        }
      }
      for (let k = 1; k < poly.length - 1; k++) triangles.push(poly[0], poly[k], poly[k + 1])
      if (cut.length === 2) rims.push(cut[0][1] ? [cut[0][0], cut[1][0]] : [cut[1][0], cut[0][0]])
    }
    if (!triangles.length) return
    // Le tissu entièrement caché par une coque opaque n'est plus dessiné.
    if (cover) for (const [i, value] of score) if (value > 0.022) this.hidden.add(i)
    const n = points.length,
      closed = !this.distant
    const edge = new Map()
    if (closed) for (const pair of rims) for (const i of pair) if (!edge.has(i)) edge.set(i, n + edge.size)
    const part = this.blank(n + 2 * edge.size)
    const tone = new T.Color(color),
      a = new T.Vector3(),
      b = new T.Vector3(),
      na = new T.Vector3(),
      nb = new T.Vector3()
    const mixes = []
    const write = (at, [i, j, t], amount, dark) => {
      a.fromArray(this.position, 3 * i).lerp(b.fromArray(this.position, 3 * j), t)
      na.fromArray(this.normal, 3 * i).lerp(nb.fromArray(this.normal, 3 * j), t).normalize()
      const inside = Math.min(1, Math.max(0, (read(i) * (1 - t) + read(j) * t) / 0.03))
      a.addScaledVector(na, amount + (amount > 0.003 ? puff * Math.sqrt(inside) : 0)).toArray(part.position, 3 * at)
      na.toArray(part.normal, 3 * at)
      const light = (0.45 + 0.55 * (shade[i] * (1 - t) + shade[j] * t)) * dark
      part.color.set([tone.r * light, tone.g * light, tone.b * light], 3 * at)
      part.kind[at] = kind
      mixes[at] = [
        [i, 1 - t],
        [j, t],
      ]
    }
    points.forEach((p, i) => write(i, p, lift, 1))
    for (const [i, at] of edge) {
      write(at, points[i], lift, 0.8)
      write(at + edge.size, points[i], 0.001, 0.4)
    }
    for (const [i, j] of rims) {
      if (!closed) break
      const p = edge.get(i),
        q = edge.get(j)
      triangles.push(p, p + edge.size, q + edge.size, p, q + edge.size, q)
    }
    part.index = triangles
    if (bone === undefined) this.skin(part, mixes)
    else for (let i = 0; i < mixes.length; i++) part.skinIndex[4 * i] = bone, (part.skinWeight[4 * i] = 1)
    this.parts.push(part)
  }
  // Profondeur de la tenue sous un point de la face avant (ou du dos).
  depth(x, y, sign = -1) {
    let best = 0
    const { index, kind } = this.mesh,
      p = this.position,
      { trunk } = this.region
    for (let f = 0; f < index.length; f += 3) {
      const [a, b, c] = [3 * index[f], 3 * index[f + 1], 3 * index[f + 2]]
      if (kind[index[f]] !== kinds.top && kind[index[f]] !== kinds.bottom) continue
      // En garde, les manches passent devant la poitrine : elles ne comptent pas.
      if (Math.min(trunk[index[f]], trunk[index[f + 1]], trunk[index[f + 2]]) < 0.55) continue
      const det = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1])
      if (Math.abs(det) < 1e-9) continue
      const u = ((x - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (y - p[a + 1])) / det
      const t = ((p[b] - p[a]) * (y - p[a + 1]) - (x - p[a]) * (p[b + 1] - p[a + 1])) / det
      if (u < 0 || t < 0 || u + t > 1) continue
      const z = p[a + 2] + u * (p[b + 2] - p[a + 2]) + t * (p[c + 2] - p[a + 2])
      if (z * sign > best * sign) best = z
    }
    return best
  }
  // Une seule géométrie pour le corps, les coques et le matériel rigide.
  merge(gear) {
    const list = [...this.parts]
    if (this.hidden.size) {
      const shown = []
      const { index } = list[0]
      for (let f = 0; f < index.length; f += 3)
        if (![0, 1, 2].every((k) => this.hidden.has(index[f + k]))) shown.push(index[f], index[f + 1], index[f + 2])
      list[0].index = shown
    }
    if (gear) {
      const n = gear.attributes.position.count
      list.push({
        ...Object.fromEntries(Object.entries(gear.attributes).map(([k, a]) => [k, a.array])),
        kind: new Float32Array(n).map((_, i) => gear.userData.kinds?.[i] ?? 0),
        index: gear.index.array,
      })
    }
    const sizes = { position: 3, normal: 3, color: 3, uv: 2, kind: 1, skinIndex: 4, skinWeight: 4 }
    const total = list.reduce((a, p) => a + p.kind.length, 0)
    const out = new T.BufferGeometry()
    for (const [name, size] of Object.entries(sizes)) {
      const array = name === 'skinIndex' ? new Uint16Array(total * size) : new Float32Array(total * size)
      let at = 0
      for (const p of list) {
        array.set(p[name], at)
        at += p[name].length
      }
      out.setAttribute(name, new T.BufferAttribute(array, size))
    }
    const index = []
    let from = 0
    for (const p of list) {
      for (const i of p.index) index.push(from + i)
      from += p.kind.length
    }
    out.setIndex(index)
    out.userData.joints = this.joints
    return out
  }
}

let atlas
export function humanMap() {
  if (!atlas && typeof document !== 'undefined') {
    atlas = new T.TextureLoader().load(new URL('./art/humans.webp', import.meta.url).href)
    atlas.colorSpace = T.SRGBColorSpace
    atlas.anisotropy = 8
  }
  return atlas || null
}

// Lecture de matière commune aux deux niveaux de détail. Le corps lit son
// atlas ; l'équipement découpé projette l'atlas d'origine sur sa surface.
export const wardrobe = {
  vertex: 'attribute float kind;\nvarying float vKind;\nvarying vec3 restNormal;\n',
  assign: 'vKind=kind;\nrestNormal=normal;\n',
  fragment: `
varying float vKind;
varying vec3 restNormal;
uniform sampler2D humanMap;
uniform vec3 dye;
uniform vec3 trouser;
uniform vec3 leather;
uniform vec3 strand;
float body=0.;
vec2 fine=vec2(0.);
float weaveDepth=1.;
vec2 tileUv(vec2 p,vec2 cell){ return (cell+.04+.92*abs(fract(p*.5)*2.-1.))/3.; }
`,
  map: `
#ifdef USE_MAP
body=floor(vKind+.5);
fine=vMapUv;
vec4 cloth;
if(body<.5) cloth=texture2D(map,vMapUv);
else if(body<8.5){
  cloth=texture2D(humanMap,vMapUv);
  if(body==5.){
    // Mèches : le bord de la coiffure se défait au lieu de trancher net.
    float lock=fract(sin(dot(floor(restPosition.xz*vec2(900.,500.)),vec2(12.99,78.23)))*43758.5);
    if(cloth.a<.34+.34*lock)discard;
    cloth.rgb*=strand;
  }
  bool flesh=body==3.||body==4.;
  fine=flesh?tileUv(vMapUv*48.,vec2(2.,0.)):tileUv(vMapUv*104.,body==2.?vec2(1.,1.):vec2(0.,1.));
  weaveDepth=flesh?.55:body==1.||body==2.?.8:body==7.?.4:0.;
  if(body==1.)cloth.rgb*=dye;
  // Le bleu d'origine cède la place à la teinture choisie.
  if(body==2.)cloth.rgb=mix(vec3(dot(cloth.rgb,vec3(.3,.59,.11))),cloth.rgb,min(trouser.r,min(trouser.g,trouser.b))>.99?1.:.28)*trouser*(trouser.r>.99&&trouser.b>.99?1.:1.45);
  if(body==7.)cloth.rgb*=leather;
}else{
  vec3 axis=abs(restNormal);
  vec2 flat_=axis.x>max(axis.y,axis.z)?restPosition.zy:axis.y>axis.z?restPosition.xz:restPosition.xy;
  vec2 cell=body==10.?vec2(2.,1.):body==11.?vec2(0.,0.):body==12.?vec2(0.,1.):vec2(1.,0.);
  fine=tileUv(flat_*(body==10.?2.3:body==12.?7.:5.),cell);
  cloth=texture2D(map,fine);
  if(body==9.)cloth.rgb*=1.83;
  if(body==11.)cloth.rgb*=1.5;
  if(body==13.){cloth.rgb=vec3(.02,.035,.045);weaveDepth=0.;}
}
diffuseColor*=vec4(cloth.rgb,1.);
#endif
`,
}
