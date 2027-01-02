// Corps anatomiques cuits hors ligne (scripts/bake-humans.mjs). Ce module ne
// connaît que le format : aucune dépendance au rendu, lisible par Node.
export const bones = [
  'hips', 'chest', 'head', 'jaw',
  ...['brow', 'cheek', 'lid', 'arm', 'elbow', 'hand', 'leg', 'knee', 'ankle'].flatMap((n) => [n + -1, n + 1]),
]
// Nature de chaque sommet. Zéro reste réservé à l'équipement modélisé.
export const kinds = { gear: 0, top: 1, bottom: 2, skin: 3, face: 4, hair: 5, eye: 6, shoe: 7, tooth: 8 }

const grid = 1 / 8192
// Chaque canal est écrit en différences, puis séparé en octets hauts et bas :
// la compression générique y gagne plus d'un tiers.
function channel(values, stride) {
  const n = values.length,
    out = new Uint8Array(n * 2)
  for (let i = 0; i < n; i++) {
    const d = ((values[i] - (i < stride ? 0 : values[i - stride])) << 16) >> 16
    const z = (d << 1) ^ (d >> 31)
    out[i] = z & 255
    out[n + i] = (z >> 8) & 255
  }
  return out
}
function restore(bytes, at, n, stride) {
  const out = new Int32Array(n)
  for (let i = 0; i < n; i++) {
    const z = bytes[at + i] | (bytes[at + n + i] << 8)
    const d = (z >>> 1) ^ -(z & 1)
    out[i] = ((d + (i < stride ? 0 : out[i - stride])) << 16) >> 16
  }
  return out
}

export function pack(files) {
  const head = [],
    chunks = []
  for (const [name, { levels, marks }] of Object.entries(files)) {
    head.push([name, levels.map((m) => [m.kind.length, m.index.length]), marks])
    for (const m of levels) {
      const n = m.kind.length
      const skin = new Uint8Array(n * 8)
      m.weights.forEach((list, i) => {
        let left = 255
        list.forEach(([bone, w], k) => {
          const value = k === list.length - 1 ? left : Math.min(left, Math.round(w * 255))
          skin[k * n + i] = bone
          skin[(4 + k) * n + i] = value
          left -= value
        })
      })
      chunks.push(
        channel(m.position.map((x) => Math.round(x / grid)), 3),
        channel(m.normal.map((x) => Math.round(x * 127)), 3),
        channel(m.uv.map((x) => Math.round(x * 32767)), 2),
        skin,
        Uint8Array.from(m.kind),
        Uint8Array.from(m.shade, (x) => Math.round(Math.min(1, x) * 255)),
        channel(m.index, 1),
      )
    }
  }
  const json = new TextEncoder().encode(JSON.stringify(head))
  const total = 4 + json.length + chunks.reduce((a, c) => a + c.length, 0)
  const out = new Uint8Array(total)
  new DataView(out.buffer).setUint32(0, json.length, true)
  out.set(json, 4)
  let at = 4 + json.length
  for (const c of chunks) {
    out.set(c, at)
    at += c.length
  }
  return out
}

export function unpack(bytes) {
  const size = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true)
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + size)))
  let at = 4 + size
  const take = (n, stride) => {
    const values = restore(bytes, at, n, stride)
    at += n * 2
    return values
  }
  const raw = (n) => bytes.subarray(at, (at += n))
  const out = {}
  for (const [name, levels, marks] of head)
    out[name] = { marks, levels: levels.map(([n, count]) => {
      const position = Float32Array.from(take(n * 3, 3), (x) => x * grid)
      const normal = Float32Array.from(take(n * 3, 3), (x) => x / 127)
      const uv = Float32Array.from(take(n * 2, 2), (x) => x / 32767)
      const skin = raw(n * 8)
      const owner = new Uint8Array(n * 4),
        weight = new Float32Array(n * 4)
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 4; k++) {
          owner[4 * i + k] = skin[k * n + i]
          weight[4 * i + k] = skin[(4 + k) * n + i] / 255
        }
      const kind = raw(n).slice()
      const shade = Float32Array.from(raw(n), (x) => x / 255)
      const index = Uint32Array.from(take(count, 1), (x) => x & 65535)
      return { position, normal, uv, owner, weight, kind, shade, index }
    }) }
  return out
}
