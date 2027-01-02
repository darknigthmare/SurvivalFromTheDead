// Cuisson des corps : node scripts/bake-humans.mjs <ara3d-data/assets>
//
// Les données viennent de MakeHuman, CC0 1.0 (src/art/humans-credit.txt).
// Chaque corps est formé, habillé, recalé sur le squelette du jeu puis
// simplifié. Le jeu ne lit que le résultat : src/art/humans.mjs.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deflateRawSync, gunzipSync } from 'node:zlib'
import { Matrix3, Matrix4, Quaternion, Vector3 } from 'three'
import { MeshoptSimplifier } from 'meshoptimizer'
import { bones, pack } from '../src/humans.mjs'

const source = process.argv[2]
if (!source) throw new Error('Indiquer le dossier assets de ara3d-data 1.4.0')
await MeshoptSimplifier.ready

const types = { Uint32Array, Float32Array, Uint8Array, Uint16Array, Int16Array }
function open(name) {
  const b = gunzipSync(readFileSync(join(source, name)))
  if (b.toString('ascii', 0, 4) !== 'MHP1') throw new Error(name)
  const size = b.readUInt32LE(4)
  const { meta, arrays } = JSON.parse(b.toString('utf8', 8, 8 + size))
  const start = Math.ceil((8 + size) / 4) * 4
  const data = {}
  for (const a of arrays) {
    const T = types[a.type]
    data[a.name] = new T(b.buffer.slice(b.byteOffset + start + a.offset).slice(0, a.length * T.BYTES_PER_ELEMENT))
  }
  return { meta, ...data }
}

const base = open('base.pack')
const targets = open('targets.pack')
const count = base.meta.vertexCount

// --- Forme -----------------------------------------------------------------
function shape({ female = 0, age = 0.5, muscle = 0.5, weight = 0.5, race = 'caucasian', extra = {} }) {
  const p = new Float32Array(base.positions)
  const add = (name, k) => {
    const entry = targets.meta.targets[name]
    if (!entry) throw new Error('Forme inconnue ' + name)
    if (!k) return
    const [from, n, unit] = entry
    // Indices et déplacements sont codés en différences successives.
    let v = 0
    const sum = [0, 0, 0]
    for (let i = from; i < from + n; i++) {
      v += targets.idx[i]
      for (const [a, axis] of ['x', 'y', 'z'].entries()) {
        sum[a] = ((sum[a] + ((targets[axis + 'hi'][i] << 8) | targets[axis + 'lo'][i])) << 16) >> 16
        p[3 * v + a] += k * unit * sum[a]
      }
    }
  }
  const sex = female ? 'female' : 'male'
  const ages = { young: Math.min(1, 2 - 2 * age), old: Math.max(0, 2 * age - 1) }
  const split = (x, name) => ({
    ['min' + name]: Math.max(0, 1 - 2 * x),
    ['max' + name]: Math.max(0, 2 * x - 1),
    ['average' + name]: 1 - Math.abs(2 * x - 1),
  })
  for (const [a, ka] of Object.entries(ages)) {
    add(`macrodetails/${race}-${sex}-${a}`, ka)
    for (const [m, km] of Object.entries(split(muscle, 'muscle')))
      for (const [w, kw] of Object.entries(split(weight, 'weight'))) {
        add(`macrodetails/universal-${sex}-${a}-${m}-${w}`, ka * km * kw)
        add(`macrodetails/proportions/${sex}-${a}-${m}-${w}-idealproportions`, ka * km * kw * 0.5)
      }
  }
  for (const [name, k] of Object.entries(extra)) add(name, k)
  return p
}

// --- Squelette -------------------------------------------------------------
// Repère du jeu : Y vers le haut, visage vers -Z, côté 1 vers +X (droite).
const rest = {
  arm: [0.181, 1.385, 0.004],
  elbow: [0.257, 1.065, 0.026],
  hand: [0.255, 0.798, -0.102],
  leg: [0.091, 0.869, 0],
  knee: [0.091, 0.465, -0.041],
  ankle: [0.091, 0.117, 0.006],
}
const sided = (name, side) => (side ? name + side : name)
function owner(name) {
  const side = name.endsWith('.L') ? -1 : name.endsWith('.R') ? 1 : 0
  const n = name.replace(/\.[LR]$/, '')
  if (/^(finger|metacarpal|wrist)/.test(n)) return sided('hand', side)
  if (/^lowerarm/.test(n)) return sided('elbow', side)
  if (/^upperarm/.test(n)) return sided('arm', side)
  if (/^(toe|foot)/.test(n)) return sided('ankle', side)
  if (/^lowerleg/.test(n)) return sided('knee', side)
  if (/^upperleg/.test(n)) return sided('leg', side)
  if (/^(root|pelvis|spine05|spine04)/.test(n)) return 'hips'
  if (/^(spine|clavicle|shoulder|breast|neck01)/.test(n)) return 'chest'
  if (/^(jaw|special04|oris05|oris06|oris07|tongue)/.test(n)) return 'jaw'
  if (/^orbicularis03/.test(n)) return sided('lid', side)
  if (/^oculi/.test(n)) return side ? sided('brow', side) : 'head'
  if (/^(levator05|risorius02)/.test(n)) return sided('cheek', side)
  return 'head'
}
const boneNames = base.meta.bones.map((b) => b.name)
const owners = boneNames.map((n) => bones.indexOf(owner(n)))
if (owners.some((i) => i < 0)) throw new Error('Os sans correspondance')

function jointsOf(p) {
  const at = (key) => {
    const ids = base.meta.joints[key]
    const v = new Vector3()
    for (const i of ids) v.add(new Vector3(p[3 * i], p[3 * i + 1], p[3 * i + 2]))
    return v.divideScalar(ids.length)
  }
  const out = {}
  for (const b of base.meta.bones) out[b.name] = { head: at(b.head), tail: at(b.tail), parent: b.parent }
  return out
}

// Matrices qui portent chaque os MakeHuman vers la pose du jeu.
function fit(p, { grip = 0.48, headScale = 1.04 }) {
  const j = jointsOf(p)
  const eye = j['eye.L'].head.clone().add(j['eye.R'].head).multiplyScalar(0.5)
  const sole = Math.min(...Array.from({ length: 13380 }, (_, i) => p[3 * i + 1]))
  const s = 1.62 / (eye.y - sole)
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI)
  const place = (v) => v.clone().applyQuaternion(turn).multiplyScalar(s)
  const shift = new Vector3(0, -sole * s, 0)
  const spine = place(j.spine02.head).add(shift)
  shift.z = 0.02 - spine.z
  const world = (v) => place(v).add(shift)
  const similarity = (q, k, from, to) => {
    // x -> q * k * (x - from) + to, avec x dans le repère MakeHuman.
    const m = new Matrix4().compose(new Vector3(), q, new Vector3(k, k, k))
    const origin = from.clone().applyMatrix4(m)
    return m.setPosition(to.clone().sub(origin))
  }
  const body = similarity(turn, s, new Vector3(), shift)
  const matrix = {}
  for (const name of boneNames) matrix[name] = body
  // La tête se règle sur les yeux, que le shader anime en repère fixe.
  const skull = similarity(turn, s * headScale, eye, new Vector3(0, 1.638, -0.128))
  for (const [i, name] of boneNames.entries()) {
    const n = bones[owners[i]]
    if (/^(head|jaw|lid|brow|cheek)/.test(n) && !/^neck/.test(name)) matrix[name] = skull
  }
  for (const [tag, side] of [
    ['.L', -1],
    ['.R', 1],
  ]) {
    const goal = (key) => new Vector3(side * rest[key][0], rest[key][1], rest[key][2])
    const limb = (joints, goals, groups) => {
      let q = turn.clone()
      for (let i = 0; i < groups.length; i++) {
        const a = j[joints[i] + tag].head,
          b = j[joints[i + 1] + tag].head
        const from = b.clone().sub(a),
          to = goal(goals[i + 1]).sub(goal(goals[i]))
        const swing = new Quaternion().setFromUnitVectors(
          from.clone().applyQuaternion(q).normalize(),
          to.clone().normalize(),
        )
        q = swing.multiply(q)
        // Longueur ajustée sur l'axe de l'os, épaisseur conservée.
        const k = to.length() / (from.length() * s)
        const axis = from.clone().normalize()
        const stretch = new Matrix4().set(
          1 + (k - 1) * axis.x * axis.x, (k - 1) * axis.x * axis.y, (k - 1) * axis.x * axis.z, 0,
          (k - 1) * axis.y * axis.x, 1 + (k - 1) * axis.y * axis.y, (k - 1) * axis.y * axis.z, 0,
          (k - 1) * axis.z * axis.x, (k - 1) * axis.z * axis.y, 1 + (k - 1) * axis.z * axis.z, 0,
          0, 0, 0, 1,
        )
        const m = new Matrix4().compose(new Vector3(), q, new Vector3(s, s, s)).multiply(stretch)
        m.setPosition(goal(goals[i]).sub(a.clone().applyMatrix4(m)))
        for (const g of groups[i]) matrix[g + tag] = m
      }
      return q
    }
    const forearm = limb(
      ['upperarm01', 'lowerarm01', 'wrist'],
      ['arm', 'elbow', 'hand'],
      [
        ['upperarm01', 'upperarm02'],
        ['lowerarm01', 'lowerarm02'],
      ],
    )
    limb(
      ['upperleg01', 'lowerleg01', 'foot'],
      ['leg', 'knee', 'ankle'],
      [
        ['upperleg01', 'upperleg02'],
        ['lowerleg01', 'lowerleg02'],
      ],
    )
    // Le pied reste à plat, pointe vers l'avant.
    const ankle = j['foot' + tag].head
    const toe = j['toe1-1' + tag].head.clone().sub(ankle).setY(0).applyQuaternion(turn).normalize()
    const flat = new Quaternion().setFromUnitVectors(toe, new Vector3(side * 0.06, 0, -1).normalize()).multiply(turn)
    const foot = similarity(flat, s, ankle, goal('ankle'))
    for (const name of boneNames) if (/^(toe|foot)/.test(name) && name.endsWith(tag)) matrix[name] = foot
    // Main : poignet dans l'axe de l'avant-bras, doigts repliés par phalange.
    const wrist = j['wrist' + tag].head
    const knuckle = j['finger3-1' + tag].head
    const reach = knuckle.clone().sub(wrist).applyQuaternion(forearm).normalize()
    const down = new Vector3(-side * 0.1, -1, -0.24).normalize()
    const bend = new Quaternion().slerp(new Quaternion().setFromUnitVectors(reach, down), 0.8)
    const q = bend.multiply(forearm)
    const hand = similarity(q, s * 0.97, wrist, goal('hand'))
    for (const name of boneNames)
      if (/^(metacarpal|wrist|finger)/.test(name) && name.endsWith(tag)) matrix[name] = hand
    const across = j['finger5-1' + tag].head.clone().sub(j['finger2-1' + tag].head).normalize()
    const along = knuckle.clone().sub(wrist).normalize()
    for (let f = 1; f <= 5; f++) {
      let m = hand
      const palm = new Vector3().crossVectors(along, across).multiplyScalar(-side).normalize()
      for (let k = 1; k <= 3; k++) {
        const name = `finger${f}-${k}${tag}`
        const { head, tail } = j[name]
        const dir = tail.clone().sub(head).normalize()
        const axis = new Vector3().crossVectors(dir, palm).normalize()
        const angle = f === 1 ? grip * 0.45 : grip * (k === 1 ? 0.9 : 1.15) * (1 + 0.06 * (f - 3))
        const curl = new Matrix4().makeRotationAxis(axis, angle)
        const pivot = new Matrix4()
          .makeTranslation(head.x, head.y, head.z)
          .multiply(curl)
          .multiply(new Matrix4().makeTranslation(-head.x, -head.y, -head.z))
        m = m.clone().multiply(pivot)
        matrix[name] = m
      }
    }
  }
  const marks = {}
  for (const side of [-1, 1]) {
    const tag = side < 0 ? '.L' : '.R'
    const at = (name) => j[name + tag].head.clone().applyMatrix4(matrix['wrist' + tag])
    marks[side] = { wrist: at('wrist'), index: at('finger2-1'), middle: at('finger3-1'), little: at('finger5-1') }
    for (const k of Object.keys(marks[side])) marks[side][k] = marks[side][k].toArray().map((x) => +x.toFixed(4))
  }
  return { matrices: boneNames.map((n) => matrix[n]), marks }
}

// --- Maillages -------------------------------------------------------------
// Atlas de scripts/humans-atlas.py, en pixels.
const sheet = 2048,
  tall = 4096
const outfits = ['m03', 'suit', 'm05', 'f01', 'sport', 'm02', 'work', 'uniform', 'hood', 'crew', 'tee', 'shorts', 'stripe', 'floral']
const cells = {
  face: (i) => [(i % 5) * 408, i < 5 ? 0 : 2048, 400, 736],
  skin: (i) => [(i % 5) * 260, (i < 5 ? 0 : 2048) + 740, 256, 256],
  cloth: (key) => {
    const i = outfits.indexOf(key)
    return [(i % 4) * 512, 1024 + (i >> 3) * 2048 + ((i % 8) >> 2) * 512, 512, 512]
  },
  hair: (i) => (i < 3 ? [1300 + 188 * i, 740, 184, 184] : [1300 + 188 * (i - 3), 2788, 184, 184]),
  shoe: () => [1864, 740, 184, 184],
  flat: (i) => [1310 + 60 * i, 940, 50, 50],
}
const wrap = (x) => x - Math.floor(x)
function texel([x, y, w, h], u, v) {
  return [(x + 0.5 + u * (w - 1)) / sheet, 1 - (y + 0.5 + (1 - v) * (h - 1)) / tall]
}
export const kinds = { top: 1, bottom: 2, skin: 3, face: 4, hair: 5, eye: 6, shoe: 7, tooth: 8 }

function influences(refs, weights) {
  const sum = new Map()
  for (let r = 0; r < refs.length; r++)
    for (let i = base.wOff[refs[r]]; i < base.wOff[refs[r] + 1]; i++)
      sum.set(base.wBone[i], (sum.get(base.wBone[i]) ?? 0) + base.wVal[i] * weights[r])
  return sum
}

function assemble(spec) {
  const p = shape(spec)
  const { matrices, marks } = fit(p, spec)
  const deleted = new Uint8Array(count)
  const parts = []
  // Un vêtement suit trois sommets du corps plus un décalage mis à l'échelle.
  const proxy = (file, map, cover = true) => {
    const q = open('proxies/' + file + '.pack')
    const scale = q.meta.scale
      ? q.meta.scale.map(([a, b, d], axis) => Math.abs(p[3 * a + axis] - p[3 * b + axis]) / d)
      : [1, 1, 1]
    const n = q.meta.vertexCount
    const positions = new Float32Array(n * 3),
      skin = []
    for (let i = 0; i < n; i++) {
      const refs = [...q.refs.subarray(3 * i, 3 * i + 3)]
      const w = [...q.weights.subarray(3 * i, 3 * i + 3)]
      for (let a = 0; a < 3; a++)
        positions[3 * i + a] =
          p[3 * refs[0] + a] * w[0] + p[3 * refs[1] + a] * w[1] + p[3 * refs[2] + a] * w[2] +
          q.offsets[3 * i + a] * scale[a]
      skin.push(influences(refs, w))
    }
    if (cover && q.deleteVerts) {
      if (q.deleteVerts.length === count) q.deleteVerts.forEach((d, i) => d && (deleted[i] = 1))
      else for (const i of q.deleteVerts) deleted[i] = 1
    }
    parts.push({ file, positions, skin, sizes: q.faceSizes, verts: q.faceVerts, uvi: q.faceUVs, uvs: q.uvs, map })
  }
  proxy('outfit_' + spec.outfit, { type: 'cloth', key: spec.cloth, budget: spec.clothBudget ?? 3900 })
  proxy('shoes_shoes02', { type: 'shoe', budget: 700 })
  if (spec.hair) proxy('hair_' + spec.hair[0], { type: 'hair', key: spec.hair[1], budget: spec.hair[2] }, false)
  proxy('eyes_low-poly', { type: 'eye', budget: 172 }, false)
  proxy('teeth_teeth_base', { type: 'tooth', budget: 220 }, false)
  const skin = Array.from({ length: count }, (_, i) => influences([i], [1]))
  const sizes = new Uint8Array(base.meta.faceCount).fill(4)
  const bodyPart = (type, budget) => ({
    positions: p, skin, sizes, verts: base.faceVerts, uvi: base.faceUVs, uvs: base.uvs,
    map: { type, budget },
    solid: (ids) => ids.every((i) => i < 13380),
    keep: (ids, uv) => {
      if (ids.every((i) => deleted[i])) return false
      const head = uv.every(([u, v]) => u > 0.622 && u < 0.996 && 1 - v > 0.172 && 1 - v < 0.858)
      return head === (type === 'face')
    },
  })
  parts.push(bodyPart('face', spec.faceBudget ?? 3300), bodyPart('skin', 1900))
  const meshes = parts.map((part) => skinned(part, matrices, spec)).filter(Boolean)
  // La semelle touche le sol : le décalage se répartit entre genou et cheville.
  const sole = meshes.find((m) => m.type === 'shoe').position.reduce((a, y, i) => (i % 3 === 1 ? Math.min(a, y) : a), 1)
  for (const m of meshes)
    for (let i = 1; i < m.position.length; i += 3) {
      const t = Math.max(0, Math.min(1, (0.44 - m.position[i]) / 0.3))
      m.position[i] -= (sole - 0.004) * t
    }
  occlude(meshes)
  roots(meshes)
  return { meshes, marks }
}

// La peau s'assombrit sous la naissance des cheveux : sans cette ombre, la
// coiffure a l'air posée comme un casque.
function roots(meshes) {
  const hair = meshes.find((m) => m.type === 'hair')
  if (!hair) return
  const grid = new Map(),
    cell = 0.03
  const key = (x, y, z) => [x, y, z].map((k) => Math.floor(k / cell)).join()
  for (let i = 0; i < hair.kind.length; i++) {
    const p = hair.position.slice(3 * i, 3 * i + 3)
    const k = key(...p)
    grid.has(k) ? grid.get(k).push(p) : grid.set(k, [p])
  }
  const face = meshes.find((m) => m.type === 'face')
  for (let i = 0; i < face.kind.length; i++) {
    const p = face.position.slice(3 * i, 3 * i + 3)
    let best = 1
    for (const dx of [-cell, 0, cell])
      for (const dy of [-cell, 0, cell])
        for (const dz of [-cell, 0, cell])
          for (const q of grid.get(key(p[0] + dx, p[1] + dy, p[2] + dz)) ?? [])
            best = Math.min(best, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))
    const t = Math.max(0, Math.min(1, (best - 0.006) / 0.02))
    face.shade[i] *= 0.3 + 0.7 * t * t * (3 - 2 * t)
  }
}

// Lumière du ciel reçue par chaque sommet : aisselles, entrejambe, dessous du
// menton et col restent sombres sans ombre dynamique. Marche dans des voxels.
function occlude(meshes) {
  const cell = 0.0125
  const key = (x, y, z) => Math.floor(x / cell + 64) + 128 * (Math.floor(y / cell) + 160 * Math.floor(z / cell + 64))
  const full = new Uint8Array(128 * 160 * 128)
  for (const m of meshes) {
    if (m.type === 'tooth') continue
    for (let i = 0; i < m.index.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => m.position.slice(3 * m.index[i + k], 3 * m.index[i + k] + 3))
      for (let u = 0; u <= 4; u++)
        for (let v = 0; v <= 4 - u; v++)
          full[key(...[0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * u) / 4 + ((c[k] - a[k]) * v) / 4))] = 1
    }
  }
  const rays = Array.from({ length: 40 }, (_, i) => {
    const y = 1 - (2 * i + 1) / 40,
      a = i * 2.39996
    return [Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)]
  })
  for (const m of meshes) {
    m.shade = []
    for (let i = 0; i < m.kind.length; i++) {
      const p = m.position.slice(3 * i, 3 * i + 3),
        n = m.normal.slice(3 * i, 3 * i + 3)
      let open = 0,
        sum = 0
      for (const d of rays) {
        const facing = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]
        if (facing <= 0.05) continue
        const w = facing * (1 + 0.5 * d[1])
        sum += w
        let hit = 0
        for (let t = 0.03; t < 0.3; t += cell) {
          const q = [0, 1, 2].map((k) => p[k] + n[k] * 0.012 + d[k] * t)
          if (q[1] < 0) {
            hit = 0.5
            break
          }
          if (full[key(...q)]) {
            hit = 1 - t / 0.3
            break
          }
        }
        open += w * (1 - hit)
      }
      m.shade.push(sum ? Math.max(0.2, (open / sum) ** 1.25) : 1)
    }
  }
}

// Pose, triangule, puis partage les sommets dont position et UV coïncident.
function skinned(part, matrices, spec) {
  const n = part.positions.length / 3
  const posed = new Float32Array(n * 3)
  const v = new Vector3(),
    out = new Vector3(),
    tmp = new Vector3()
  const weights = []
  for (let i = 0; i < n; i++) {
    v.fromArray(part.positions, 3 * i)
    out.set(0, 0, 0)
    let total = 0
    const own = new Map()
    for (const [b, w] of part.skin[i]) {
      out.addScaledVector(tmp.copy(v).applyMatrix4(matrices[b]), w)
      total += w
      own.set(owners[b], (own.get(owners[b]) ?? 0) + w)
    }
    if (total) out.divideScalar(total)
    out.toArray(posed, 3 * i)
    const top = [...own].sort((a, b) => b[1] - a[1]).slice(0, 4)
    const sum = top.reduce((a, b) => a + b[1], 0) || 1
    weights.push(top.map(([b, w]) => [b, w / sum]))
  }
  // Îlots : sépare haut et bas d'une tenue cousue en un seul maillage.
  const parent = Int32Array.from({ length: part.uvs.length / 2 }, (_, i) => i)
  const root = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]]
    return i
  }
  const faces = [],
    hidden = []
  for (let f = 0, c = 0; f < part.sizes.length; c += part.sizes[f++]) {
    const size = part.sizes[f]
    let ids = [...part.verts.subarray(c, c + size)],
      uvi = [...part.uvi.subarray(c, c + size)]
    const uv = uvi.map((i) => [part.uvs[2 * i], part.uvs[2 * i + 1]])
    if (part.solid && !part.solid(ids)) continue
    const list = part.keep && !part.keep(ids, uv) ? hidden : faces
    for (let i = 1; i < size; i++) parent[root(uvi[i])] = root(uvi[0])
    for (let i = 1; i < size - 1; i++)
      if (new Set([ids[0], ids[i], ids[i + 1]]).size === 3)
        list.push([ids[0], ids[i], ids[i + 1], uvi[0], uvi[i], uvi[i + 1]])
  }
  if (!faces.length) return null
  const level = new Map()
  for (const f of faces)
    for (let i = 0; i < 3; i++) {
      const r = root(f[3 + i])
      const e = level.get(r) ?? [0, 0]
      e[0] += posed[3 * f[i] + 1]
      e[1]++
      level.set(r, e)
    }
  const normals = new Float32Array(n * 3)
  const a = new Vector3(),
    b = new Vector3(),
    d = new Vector3()
  for (const f of [...faces, ...hidden]) {
    const q = [0, 1, 2].map((i) => new Vector3().fromArray(posed, 3 * f[i]))
    d.crossVectors(b.subVectors(q[1], q[0]), a.subVectors(q[2], q[0]))
    for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) normals[3 * f[i] + k] += d.getComponent(k)
  }
  const { type, key } = part.map
  const seen = new Map()
  const mesh = { position: [], normal: [], uv: [], weights: [], kind: [], index: [], budget: part.map.budget, type }
  for (const f of faces)
    for (let i = 0; i < 3; i++) {
      const id = f[i],
        u = f[3 + i]
      const tag = id + ',' + u
      if (!seen.has(tag)) {
        seen.set(tag, mesh.kind.length)
        mesh.position.push(...posed.subarray(3 * id, 3 * id + 3))
        a.fromArray(normals, 3 * id).normalize()
        mesh.normal.push(a.x, a.y, a.z)
        let [s, t] = [part.uvs[2 * u], part.uvs[2 * u + 1]]
        if (type !== 'skin' && type !== 'face') [s, t] = [s === 1 ? 1 : wrap(s), t === 1 ? 1 : wrap(t)]
        let cell
        if (type === 'cloth') cell = cells.cloth(key)
        else if (type === 'hair') cell = cells.hair(key)
        else if (type === 'shoe') cell = cells.shoe()
        else if (type === 'skin') cell = cells.skin(spec.skin)
        else if (type === 'face') {
          cell = cells.face(spec.skin)
          s = (s - 0.62) / 0.377
          t = 1 - (1 - t - 0.17) / 0.69
        } else {
          cell = cells.flat(type === 'eye' ? 2 : 0)
          s = 0.1 + 0.8 * s
          t = 0.1 + 0.8 * t
        }
        mesh.uv.push(...texel(cell, s, t))
        mesh.weights.push(weights[id])
        const [sum, c] = level.get(root(u))
        mesh.kind.push(type === 'cloth' ? (sum / c > (spec.split ?? 1.02) ? kinds.top : kinds.bottom) : kinds[type])
      }
      mesh.index.push(seen.get(tag))
    }
  return mesh
}

function simplify(mesh, target) {
  let index = new Uint32Array(mesh.index)
  const position = new Float32Array(mesh.position)
  if (index.length / 3 > target) {
    const n = mesh.kind.length
    const attributes = new Float32Array(n * 5)
    for (let i = 0; i < n; i++) {
      attributes.set(mesh.normal.slice(3 * i, 3 * i + 3), 5 * i)
      attributes.set(mesh.uv.slice(2 * i, 2 * i + 2), 5 * i + 3)
    }
    ;[index] = MeshoptSimplifier.simplifyWithAttributes(
      index, position, 3, attributes, 5, [0.25, 0.25, 0.25, 1.5, 1.5], null, target * 3, 1, [],
    )
    // Les cartes de cheveux et les dents n'ont pas de surface fermée à tenir.
    if (index.length / 3 > target * 1.25 && ['hair', 'tooth', 'cloth', 'skin', 'shoe', 'face'].includes(mesh.type)) {
      ;[index] = MeshoptSimplifier.simplifySloppy(index, position, 3, null, target * 3, 1)
    }
  }
  const map = new Map(),
    out = { position: [], normal: [], uv: [], weights: [], kind: [], shade: [], index: [] }
  for (const i of index) {
    if (!map.has(i)) {
      map.set(i, out.kind.length)
      out.position.push(...mesh.position.slice(3 * i, 3 * i + 3))
      out.normal.push(...mesh.normal.slice(3 * i, 3 * i + 3))
      out.uv.push(...mesh.uv.slice(2 * i, 2 * i + 2))
      out.weights.push(mesh.weights[i])
      out.kind.push(mesh.kind[i])
      out.shade.push(mesh.shade[i])
    }
    out.index.push(map.get(i))
  }
  return out
}

function join_(list) {
  const out = { position: [], normal: [], uv: [], weights: [], kind: [], shade: [], index: [] }
  for (const m of list) {
    const from = out.kind.length
    for (const key of ['position', 'normal', 'uv', 'weights', 'kind', 'shade']) for (const x of m[key]) out[key].push(x)
    for (const i of m.index) out.index.push(from + i)
  }
  return out
}

// --- Distribution ----------------------------------------------------------
const short = ['short02', 0, 1300],
  tail = ['ponytail01', 1, 1700],
  swept = ['short04', 2, 1000],
  cropped = ['short01', 3, 1500],
  bob = ['bob01', 4, 1500],
  long = ['long01', 5, 1500],
  afro = ['afro01', 6, 1500]
export const cast = {
  striped: { outfit: 'male_casualsuit03', cloth: 'm03', skin: 0, hair: short, age: 0.62, muscle: 0.45, weight: 0.42,
    extra: { 'cheek/l-cheek-volume-decr': 0.7, 'cheek/r-cheek-volume-decr': 0.7 } },
  suit: { outfit: 'male_elegantsuit01', cloth: 'suit', skin: 1, hair: null, age: 0.9, muscle: 0.4, weight: 0.68 },
  vest: { outfit: 'male_casualsuit05', cloth: 'm05', skin: 2, hair: null, race: 'african', age: 0.55, muscle: 0.6, weight: 0.5 },
  woman: { outfit: 'female_casualsuit01', cloth: 'f01', skin: 3, hair: bob, female: 1, age: 0.55, muscle: 0.5, weight: 0.45 },
  sport: { outfit: 'female_casualsuit01', cloth: 'sport', skin: 3, hair: tail, female: 1, age: 0.5, muscle: 0.7, weight: 0.35 },
  young: { outfit: 'male_casualsuit02', cloth: 'm02', skin: 4, hair: swept, race: 'asian', age: 0.5, muscle: 0.5, weight: 0.36 },
  docker: { outfit: 'male_casualsuit01', cloth: 'hood', skin: 5, hair: cropped, age: 0.55, muscle: 0.7, weight: 0.6, clothBudget: 3500 },
  teen: { outfit: 'male_casualsuit04', cloth: 'crew', skin: 2, hair: afro, race: 'african', age: 0.5, muscle: 0.35, weight: 0.3, clothBudget: 3200 },
  father: { outfit: 'male_casualsuit06', cloth: 'tee', skin: 9, hair: null, race: 'african', age: 0.95, muscle: 0.4, weight: 0.95, clothBudget: 3200 },
  clerk: { outfit: 'female_elegantsuit01', cloth: 'stripe', skin: 6, hair: bob, race: 'african', female: 1, age: 0.7, muscle: 0.45, weight: 0.6, clothBudget: 3500 },
  elder: { outfit: 'toigo_dress_with_tiered_skirt', cloth: 'floral', skin: 7, hair: bob, female: 1, age: 0.97, muscle: 0.35, weight: 0.6, clothBudget: 3500 },
  tourist: { outfit: 'female_casualsuit02', cloth: 'shorts', skin: 8, hair: long, race: 'asian', female: 1, age: 0.55, muscle: 0.5, weight: 0.4, clothBudget: 3200 },
  worker: { outfit: 'male_worksuit01', cloth: 'work', skin: 0, hair: null, age: 0.6, muscle: 0.95, weight: 0.85 },
  soldier: { outfit: 'male_casualsuit03', cloth: 'uniform', skin: 1, hair: null, age: 0.55, muscle: 0.8, weight: 0.5, grip: 0.95 },
}
const files = {}
for (const [name, spec] of Object.entries(cast)) {
  const { meshes: parts, marks } = assemble(spec)
  const near = join_(parts.map((m) => simplify(m, m.budget)))
  const far = join_(
    parts
      .filter((m) => !['eye', 'tooth'].includes(m.type))
      .map((m) => simplify(m, { cloth: 760, face: 380, skin: 240, hair: 240, shoe: 130 }[m.type])),
  )
  files[name] = { levels: [near, far], marks }
  const ys = near.position.filter((_, i) => i % 3 === 1)
  console.log(
    name.padEnd(8), 'près', near.index.length / 3, 'loin', far.index.length / 3, 'sommets', near.kind.length,
    'hauteur', Math.min(...ys).toFixed(3), Math.max(...ys).toFixed(3),
    parts.map((m) => m.type + ' ' + m.index.length / 3).join(', '),
  )
}
const bytes = deflateRawSync(pack(files), { level: 9 })
const text = `// Généré par scripts/bake-humans.mjs. Données MakeHuman CC0 1.0, voir humans-credit.txt.\nexport default '${bytes.toString('base64')}'\n`
writeFileSync(new URL('../src/art/humans.mjs', import.meta.url), text)
console.log('src/art/humans.mjs', text.length)
