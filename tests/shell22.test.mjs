import test from 'node:test'
import assert from 'node:assert/strict'
import { Color } from 'three'
import { earthSpace } from '../src/earth-space.mjs'
import { vehicleById } from '../src/motor-catalog.mjs'
import { forgeVehicle } from '../src/motor-bodies.mjs'
import { shellHeight } from '../src/vehicle-shell.mjs'
import { traceVehicle, point } from '../src/vehicle-impact.mjs'
import { parkedVehicles } from '../src/street-damage.mjs'
import { unpark } from '../src/earth-parking.mjs'
import { clearCrates, mapStock } from '../src/map-stock.mjs'
import { portItems } from '../src/map-sites.mjs'
import { forgeMaterial } from '../src/forge-stock.mjs'

// Hauteur réelle du modèle sur une coupe en travers.
function skyline(model, share) {
  const v = vehicleById.get(model)
  const g = forgeVehicle(v, false).geometry(),
    p = g.attributes.position,
    ix = g.index.array,
    z = (-v.L / 2) * share
  let y = 0
  for (let i = 0; i < ix.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const a = ix[i + k],
        b = ix[i + ((k + 1) % 3)],
        za = p.getZ(a),
        zb = p.getZ(b)
      if (za === zb || (za - z) * (zb - z) > 0) continue
      const t = (z - za) / (zb - za)
      if (Math.abs(p.getX(a) + (p.getX(b) - p.getX(a)) * t) < v.W * 0.35)
        y = Math.max(y, p.getY(a) + (p.getY(b) - p.getY(a)) * t)
    }
  return y
}
// Terrain nu : seule la caisse est mesurée, pas le mur ou la voiture d’à côté.
const open = { solid: () => false, visible: () => true }
const cities = ['nyc', 'monaco', 'utrecht', 'berlin']

test('Rue · une balle de côté s’arrête sur le nez visible de chaque fourgon', () => {
  const heights = new Map()
  for (const city of cities) {
    const map = earthSpace(city)
    for (const v of parkedVehicles(map)) {
      if (!v.truck) continue
      for (const share of [0.55, 0.66, 0.73, 0.8]) {
        const key = v.model + share
        if (!heights.has(key)) heights.set(key, skyline(v.model, share))
        const real = Math.min(heights.get(key), v.h)
        const along = -share * v.l
        const fire = (h) => {
          const a = point(v, 3, along),
            b = point(v, -3, along)
          const base = (q) => v.y + 0.048 + v.slope * ((q.x - v.x) * v.dx + (q.z - v.z) * v.dz) + v.bank * ((q.z - v.z) * v.dx - (q.x - v.x) * v.dz)
          return traceVehicle({ vehicles: [v], baseSpace: open, phase: 'earth' }, a, b, base(a) + h, base(b) + h)
        }
        assert.ok(fire(real - 0.3), `${city} ${v.model} ${share} laisse passer à ${(real - 0.28).toFixed(2)} m`)
        assert.ok(!fire(real + 0.35), `${city} ${v.model} ${share} arrête au-dessus de ${real.toFixed(2)} m`)
        assert.ok(Math.abs(shellHeight(v, share * v.l) - real) < 0.35, v.model + share)
      }
    }
  }
})

test('Reprise · un joueur pris dans un véhicule ajouté retrouve la chaussée', () => {
  for (const city of ['nyc', 'monaco']) {
    const map = earthSpace(city)
    const at = map.parking.heavy[0]
    const p = { x: at.x, z: at.z, y: 0 },
      calm = { ...map.street(0, 0), y: 0 }
    const before = { ...calm }
    unpark({ baseSpace: map, squad: [p, calm], actors: [{ x: at.x, z: at.z, radius: 0.4 }], crates: [{ x: at.x, z: at.z }] })
    assert.ok(!map.parking.carAt(p.x, p.z, 0.32))
    assert.ok(!map.solid(p.x, p.z, 0.32))
    assert.deepEqual([calm.x, calm.z], [before.x, before.z])
  }
})

test('Décor · un petit objet s’efface devant une caisse, un volume solide jamais', () => {
  const items = portItems()
  const small = items.find((o) => o.loose),
    solid = items.find((o) => !o.loose)
  const tidy = clearCrates()
  const a = tidy.watch(small, { x: small.x, z: small.z }),
    b = tidy.watch(solid, { x: solid.x, z: solid.z })
  tidy.update([{ id: 1, x: small.x + 0.3, z: small.z }, { id: 2, x: solid.x, z: solid.z }])
  assert.equal(a.hidden, true)
  assert.ok(!b.hidden)
  tidy.update([])
  assert.equal(a.hidden, false)
})

test('Rendu · la peinture d’une épave ne teinte pas la matière entière', () => {
  const m = forgeMaterial(false, true)
  assert.ok(m.userData.paint.value instanceof Color)
  assert.equal(m.color.getHex(), 0xffffff)
  const shader = { uniforms: {}, vertexShader: '#include <color_vertex>', fragmentShader: '' }
  m.onBeforeCompile(shader)
  assert.match(shader.vertexShader, /vColor\.rgb\*paint,finish\.z/)
  assert.ok(shader.uniforms.paint)
  assert.ok(mapStock)
})
