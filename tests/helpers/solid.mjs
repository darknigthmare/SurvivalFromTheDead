import assert from 'node:assert/strict'
import { Vector3 } from 'three'

// Volume signé et normales : une face retournée ou un sommet infini se voit.
export function sane(geometry, limit) {
  const p = geometry.attributes.position,
    n = geometry.attributes.normal
  assert.ok(p.array.every(Number.isFinite) && n.array.every(Number.isFinite))
  const count = (geometry.index?.count ?? p.count) / 3
  assert.ok(count > 400 && count <= limit, count + ' triangles')
  const at = (i, k) => (geometry.index ? geometry.index.getX(i * 3 + k) : i * 3 + k)
  const [a, b, c, ab, ac, m] = Array.from({ length: 6 }, () => new Vector3())
  let volume = 0,
    agree = 0,
    faces = 0
  for (let i = 0; i < count; i++) {
    a.fromBufferAttribute(p, at(i, 0))
    b.fromBufferAttribute(p, at(i, 1))
    c.fromBufferAttribute(p, at(i, 2))
    ab.subVectors(b, a)
    ac.subVectors(c, a)
    ab.cross(ac)
    volume += a.dot(ab) / 6
    if (ab.length() < 1e-10) continue
    m.set(0, 0, 0)
    for (let k = 0; k < 3; k++) m.add(c.fromBufferAttribute(n, at(i, k)))
    faces++
    if (ab.dot(m) > 0) agree++
  }
  assert.ok(volume > 0, 'volume orienté vers l’extérieur')
  assert.ok(agree / faces > 0.995, 'normales ' + agree / faces)
}
