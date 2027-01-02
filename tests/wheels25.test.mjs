import assert from 'node:assert/strict'
import test from 'node:test'
import { Forge, M } from '../src/forge.mjs'
import { forgeVehicle } from '../src/motor-bodies.mjs'
import { vehicles } from '../src/motor-catalog.mjs'

const TWO = ['scooter-50', 'scooter-retro', 'scooter-livraison', 'maxi-scooter', 'roadster-moto', 'moto-sport', 'moto-trail', 'moto-custom', 'moto-125', 'moto-cross', 'moto-police', 'velo', 'velo-route', 'velo-livreur', 'velo-cargo']
const WIDE = ['side-car', 'triporteur', 'quad']
const PLANT = ['chariot', 'pelleteuse', 'mini-pelle', 'chargeuse', 'tractopelle', 'bulldozer', 'rouleau', 'tracteur', 'tracteur-ancien', 'moissonneuse', 'tracteur-piste', 'tracteur-terminal', 'balayeuse']
const byId = new Map(vehicles.map((o) => [o.id, o]))
const cache = new Map()
function built(id, fine) {
  const key = id + fine
  if (!cache.has(key)) {
    const g = forgeVehicle(byId.get(id), fine).geometry()
    const P = g.attributes.position,
      N = g.attributes.normal
    const low = [Infinity, Infinity, Infinity],
      high = [-Infinity, -Infinity, -Infinity]
    let broken = 0
    for (let i = 0; i < P.count; i++) {
      const p = [P.getX(i), P.getY(i), P.getZ(i)]
      if (![...p, N.getX(i), N.getY(i), N.getZ(i)].every(Number.isFinite)) broken++
      p.forEach((v, k) => {
        low[k] = Math.min(low[k], v)
        high[k] = Math.max(high[k], v)
      })
    }
    cache.set(key, { P, low, high, broken, tris: (g.index?.count ?? P.count) / 3 })
  }
  return cache.get(key)
}

test('chaque engin refait est fini, posé au sol et aux cotes du catalogue', () => {
  for (const id of [...TWO, ...WIDE, ...PLANT]) {
    const o = byId.get(id)
    assert.ok(o, id)
    for (const fine of [true, false]) {
      const m = built(id, fine)
      assert.equal(m.broken, 0, `${id} : sommet non fini`)
      assert.ok(Math.abs(m.low[1]) < 0.05, `${id} : pied à ${m.low[1]}`)
    }
    const m = built(id, true)
    const long = (m.high[2] - m.low[2]) / o.L
    assert.ok(Math.abs(long - 1) < 0.1, `${id} : longueur ×${long.toFixed(3)}`)
  }
})

test('budgets de triangles, de près et de loin', () => {
  const check = (ids, near, far) => {
    for (const id of ids) {
      const [a, b] = [built(id, true).tris, built(id, false).tris]
      assert.ok(a < near, `${id} : ${a} triangles de près`)
      assert.ok(b < far, `${id} : ${b} triangles de loin`)
    }
  }
  check(TWO, 11200, 1700)
  check(WIDE, 16000, 2400)
  check(PLANT, 16000, 1950)
})

test('les roues ont le diamètre réel de leur catégorie', () => {
  // Diamètre extérieur attendu : vélos 700C/26", motos 17 à 21", scooters 10 à 15".
  for (const [id, low, high] of [['velo', 0.64, 0.72], ['velo-route', 0.66, 0.7], ['roadster-moto', 0.58, 0.68], ['moto-sport', 0.58, 0.68], ['moto-125', 0.56, 0.66], ['moto-cross', 0.62, 0.74], ['scooter-50', 0.4, 0.52], ['tracteur', 1.4, 1.75], ['chargeuse', 1.2, 1.7]]) {
    const o = byId.get(id)
    assert.ok(o.R * 2 >= low && o.R * 2 <= high, `${id} : ${o.R * 2} m`)
    // La roue avant est bien modélisée à cette taille, autour de son axe.
    const { P } = built(id, true)
    const z = -o.E / 2
    let top = 0
    for (let i = 0; i < P.count; i++) {
      const d = Math.hypot(P.getY(i) - o.R, P.getZ(i) - z)
      if (P.getY(i) < o.R * 0.3) top = Math.max(top, d <= o.R * 1.06 ? d : 0)
    }
    if (id !== 'tracteur') assert.ok(top > o.R * 0.94, `${id} : rayon ${top}`)
  }
})

test('les lettres sont jointes en onglet sans dépasser du trait', () => {
  const h = 1,
    bold = 0.15,
    t = (h * bold) / 2
  for (const c of '0CDEHLNOTUVWZ8') {
    const f = new Forge(true)
    f.text(c, 0, 0, 0, h, M.black, { bold })
    const P = f.geometry().attributes.position
    let low = Infinity,
      high = -Infinity
    for (let i = 0; i < P.count; i++) {
      low = Math.min(low, P.getY(i))
      high = Math.max(high, P.getY(i))
    }
    assert.ok(high <= h / 2 + t * 1.02 && low >= -h / 2 - t * 1.02, `${c} déborde : ${low} … ${high}`)
  }
})
