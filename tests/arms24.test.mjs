import test from 'node:test'
import assert from 'node:assert/strict'
import { createGame, deploy, land, step } from '../src/simulation.mjs'
import { recipeError, recipeGroups, recipes } from '../src/field-actions.mjs'
import { fitting, kitLimit, mountPart, partFits, removePart, swapGun, takeGun } from '../src/arms.mjs'
import { focusedLoose, looseView, restoreLoose, scavengeable } from '../src/loose.mjs'
import { placeForms, wareForms, forgeLoose } from '../src/loose-stock.mjs'
import { foundParts, scenes, skins } from '../src/loose-catalog.mjs'
import { trayOrder, seat } from '../src/tray-layout.mjs'
import { catalog } from '../src/scavenger-inventory.mjs'
import { scrapIds, weapons } from '../src/weapon-catalog.mjs'
import { skyBeacon } from '../src/throwables.mjs'
import { effect } from '../src/pockets-effect.mjs'
import { tuned } from '../src/armory.mjs'

const dt = 1 / 60
function port(seed = 12) {
  const g = createGame({ mode: 'classic', seed })
  deploy(g)
  land(g)
  quiet(g)
  return g
}
const quiet = (g) => Object.assign(g, { actors: [], horde: 0, nextPack: 1e9 })
const wait = (g, seconds, input = {}) => {
  for (let i = 0; i < seconds * 60; i++) {
    step(g, input, dt)
    quiet(g)
  }
}
const everything = (g, pick = (v) => v.scenes) => {
  const all = new Map()
  for (let x = -100; x <= 100; x += 25)
    for (let z = -100; z <= 100; z += 25) for (const o of pick(looseView(g, { ...g.player, x, z }))) all.set(o.key, o)
  return [...all.values()]
}
function bench(g) {
  const s = everything(g).find((s) => s.scene === 'etabli')
  Object.assign(g.player, { x: s.x + Math.sin(s.yaw) * 1.05, z: s.z + Math.cos(s.yaw) * 1.05, yaw: s.yaw, hp: 100 })
  return s
}

test('Fabrication · chaque recette donne vraiment son objet et consomme le matériel', () => {
  for (const [id, rec] of recipes.entries()) {
    if (!['blade', 'gun', 'throw', 'aid'].includes(rec.group) || rec.name === 'Resserrer la lame') continue
    const g = port()
    bench(g)
    const p = g.player
    p.grenades = 0
    Object.assign(g.raid.bag.items, { parts: 9, tape: 6, wood: 3, cloth: 4, alcohol: 4, ammo: 0, flare: 0, bandage: 0 })
    const before = { ...g.raid.bag.items }
    assert.ok(!recipeError(g, p, g.raid.bag, rec, weapons[g.weapon]), rec.name)
    step(g, { salvage: { kind: 'make', id, rev: g.player.packRev ?? 0 } }, dt)
    wait(g, rec.seconds + 0.5)
    for (const [k, n] of Object.entries(rec.need)) assert.equal(g.raid.bag.items[k], before[k] - n, rec.name + ' ' + k)
    if (rec.group === 'gun') {
      assert.ok(scrapIds.includes(p.spare?.id), rec.name)
      assert.ok(p.spare.ammo > 0)
    } else if (rec.group === 'blade') assert.notEqual(p.blade, 'crosse', rec.name)
    else assert.ok(p.grenades > 0 || ['ammo', 'flare', 'bandage'].some((k) => g.raid.bag.items[k] > before[k]), rec.name)
    assert.ok(recipeGroups[rec.group])
  }
})

test('Atelier · sans établi, une arme ne s’assemble pas et rien n’est dépensé', () => {
  const g = port()
  const far = { x: 0, z: 0 }
  Object.assign(g.player, far)
  Object.assign(g.raid.bag.items, { parts: 9, tape: 6, wood: 3 })
  const id = recipes.findIndex((r) => r.group === 'gun')
  assert.equal(recipeError(g, g.player, g.raid.bag, recipes[id], weapons.rifle), 'À l’établi')
  step(g, { salvage: { kind: 'make', id, rev: g.player.packRev ?? 0 } }, dt)
  wait(g, 5)
  assert.equal(g.player.spare ?? null, null)
  assert.equal(g.raid.bag.items.parts, 9)
})

test('Table de modification · monter et démonter ne crée ni pièce ni cartouche', () => {
  const g = port()
  const p = g.player
  for (const part of foundParts) {
    if (!partFits(g.weapon, part)) continue
    p.pieces = [[...part]]
    const rounds = p.ammo + p.reserve,
      old = fitting(g, p, part[0])
    assert.ok(mountPart(g, p, 0), String(part))
    assert.equal(fitting(g, p, part[0]), part[1])
    assert.deepEqual(p.pieces, old ? [[part[0], old]] : [])
    assert.equal(p.ammo + p.reserve, rounds)
    assert.ok(removePart(g, p, part[0]))
    assert.equal(fitting(g, p, part[0]), 0)
    assert.equal(p.ammo + p.reserve, rounds)
  }
  p.pieces = Array.from({ length: kitLimit }, () => [1, 1])
  assert.ok(mountPart(g, p, 0))
  p.pieces.push([1, 1])
  assert.equal(removePart(g, p, 1), false, 'trousse pleine')
})

test('Table de modification · l’ordre exige un établi et l’effet affiché vient des vrais réglages', () => {
  const g = port()
  const p = g.player
  Object.assign(p, { x: 0, z: 0, pieces: [[1, 1]] })
  step(g, { salvage: { kind: 'mount', id: 0, rev: g.player.packRev ?? 0 } }, dt)
  assert.equal(p.pieces.length, 1)
  bench(g)
  step(g, { salvage: { kind: 'mount', id: 0, rev: g.player.packRev ?? 0 } }, dt)
  assert.equal(p.pieces.length, 0)
  assert.equal(fitting(g, p, 1), 1)
  assert.match(effect(tuned('rifle'), tuned('rifle', p.mods)), /Bruit −60 %/)
})

test('Deux armes · l’échange garde les cartouches et la troisième reste au sol', () => {
  const g = port()
  const p = g.player
  p.ammo = 11
  p.reserve = 47
  assert.ok(takeGun(g, p, { id: 'silex', code: '00000', ammo: 9, reserve: 12, fouling: 20 }).stowed)
  assert.ok(swapGun(g, p))
  assert.equal(g.weapon, 'silex')
  assert.deepEqual([p.ammo, p.reserve, p.spare.ammo, p.spare.reserve], [9, 12, 11, 47])
  assert.equal(swapGun(g, p), false, 'pendant le geste')
  wait(g, 1)
  const { left } = takeGun(g, p, { id: 'nacre', code: '00000', ammo: 5, reserve: 0, fouling: 0 })
  assert.equal(left.id, 'silex')
  assert.equal(p.spare.id, 'rifle')
})

test('Butin au sol · mêmes objets pour la même partie, tous accessibles, et pris une seule fois', () => {
  const list = (g) => everything(g, (v) => v.items)
  const a = list(port(5)),
    b = list(port(5))
  assert.deepEqual(a, b)
  assert.notDeepEqual(a, list(port(6)))
  assert.ok(a.length > 60)
  for (const t of ['gun', 'part', 'throw', 'blade', 'skin']) assert.ok(a.some((o) => o.t === t), t)
  const g = port(5)
  const p = g.player
  let taken = 0
  for (const o of a.filter((o) => o.t === 'skin' && skins[o.id].key === 'food').slice(0, 3)) {
    const s = everything(g).find((s) => o.key.startsWith(s.key + '.'))
    Object.assign(p, { x: s.x + Math.sin(s.yaw) * 0.95, z: s.z + Math.cos(s.yaw) * 0.95 })
    p.yaw = Math.atan2(p.x - o.x, p.z - o.z)
    wait(g, 0.05)
    const near = focusedLoose(g)
    assert.ok(near, 'rien à portée de ' + o.key)
    step(g, { use: true }, dt)
    assert.ok(!looseView(g).items.some((v) => v.key === near.key))
    taken++
  }
  assert.ok(taken > 0)
  g.loose = JSON.parse(JSON.stringify(g.loose))
  restoreLoose(g)
  assert.equal(Object.values(g.loose.taken).flat().length, taken)
})

test('Butin au sol · jamais en duel ni dans la peau d’un infecté', () => {
  const g = port()
  assert.ok(scavengeable(g))
  for (const key of ['duel', 'turned', 'crossing']) assert.ok(!scavengeable({ ...g, [key]: {} }), key)
})

test('Butin au sol · chaque scène, objet et accessoire a une forme saine', () => {
  for (const key of Object.keys(scenes)) assert.ok(placeForms.includes?.(key) ?? placeForms[key], key)
  for (const key of Object.keys(skins)) assert.ok(wareForms.includes?.(key) ?? wareForms[key], key)
  const jobs = [
    ...Object.keys(scenes).map((k) => ['scene', k]),
    ...Object.keys(skins).map((k) => ['ware', k]),
    ...foundParts.map(([s, v]) => ['part', s, v]),
  ]
  for (const job of jobs) {
    const f = forgeLoose(job[0], job[1], job[2] ?? 0, false)
    f.run()
    const geometry = f.geometry()
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox
    assert.ok([min.x, min.y, min.z, max.x, max.y, max.z].every(Number.isFinite), job.join(' '))
    assert.ok(min.y > -0.06, job.join(' ') + ' ' + min.y)
    geometry.dispose()
  }
})

test('Caisses et sac · chaque objet a sa case, sans chevauchement', () => {
  assert.deepEqual([...trayOrder].sort(), [...Object.keys(catalog), 'cash'].sort())
  for (let n = 1; n <= trayOrder.length; n++) {
    const keys = trayOrder.slice(-n)
    const at = keys.map((k) => seat(k, keys)).filter((s) => !s.lid)
    for (let i = 0; i < at.length; i++) {
      assert.ok(Math.abs(at[i].x) + 0.1 * at[i].scale < 0.36 && Math.abs(at[i].z) < 0.15)
      for (let j = 0; j < i; j++)
        assert.ok(Math.abs(at[i].x - at[j].x) > 0.17 || Math.abs(at[i].z - at[j].z) > 0.11, n + ' ' + i + ' ' + j)
    }
  }
})

test('Fusée · au sol elle attire, vers le ciel elle éclaire puis s’éteint', () => {
  const g = port()
  const p = g.player
  Object.assign(p, { x: 0, z: 0, pitch: 0 })
  g.raid.bag.items.flare = 2
  step(g, { flare: true }, dt)
  wait(g, 4)
  assert.ok(g.decoy?.flare && g.decoy.beacon)
  assert.equal(g.raid.bag.items.flare, 1)
  assert.equal(skyBeacon(g), null)
  p.pitch = 1.1
  step(g, { flare: true }, dt)
  wait(g, 3)
  assert.equal(g.raid.bag.items.flare ?? 0, 0)
  const up = skyBeacon(g)
  assert.ok(up && up.y > 30 && up.k > 0.5)
  const { until } = g.skyflare
  assert.ok(until - g.time > 20)
  assert.ok(skyBeacon({ ...g, time: until - 1 }).y > 3)
  assert.equal(skyBeacon({ ...g, time: until }), null)
})
