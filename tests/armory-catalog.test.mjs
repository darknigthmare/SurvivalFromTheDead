import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Box3, Vector3 } from 'three'
import { createWeapon } from '../src/models-weapons.mjs'
import { allotment,
  tuned,
  readMods,
  gunIds,
  compatible,
  limits,
  braced,
  shotCone,
  weapons,
  fitMods,
  zoomFov,
} from '../src/armory.mjs'
import { families, familyGuns, fireModes } from '../src/weapon-catalog.mjs'
import { shelves, configure, recipes } from '../src/workshop-items.mjs'
import { profile, loadout } from '../src/profile.mjs'
import { createGame, combat } from '../src/simulation.mjs'
import { pierce } from '../src/combat-ballistics.mjs'
import { createTeam, snapshot, teamStep } from '../src/team.mjs'
import { newBase, provision } from '../src/outpost.mjs'
import { gather } from '../src/team-refuge.mjs'

test('36 armes en douze familles, silhouettes de série et fiches issues du catalogue', () => {
  const ids = Object.keys(families).flatMap((family) => {
    const guns = familyGuns(family)
    assert.equal(guns.length, 3)
    return guns
  })
  assert.equal(ids.length, 36)
  assert.deepEqual(new Set(ids), new Set(gunIds))
  assert.equal(new Set(ids.map((id) => weapons[id].name)).size, 36)
  for (const id of ids) {
    const w = tuned(id)
    assert.ok(fireModes[w.mode])
    assert.equal(w.rate * 60, w.rpm)
    assert.equal(w.mag, weapons[id].mag)
    const picture = readFileSync(new URL('../src/art/armory/' + id + '.webp', import.meta.url))
    assert.equal(picture.toString('ascii', 8, 12), 'WEBP')
    assert.ok(picture.length > 1400)
  }
})

test('Chaque référence compatible est sélectionnable, sérialisable et bornée', () => {
  assert.equal(shelves.length, limits.length)
  assert.equal(
    limits.reduce((a, b) => a + b),
    48,
  )
  for (const id of gunIds) {
    for (const [k, [, items]] of shelves.entries()) {
      assert.equal(items.length, limits[k] + 1)
      for (let j = 0; j < items.length; j++) {
        const p = { weapon: id }
        configure(p, String(k) + j)
        const w = tuned(id, p.mods)
        assert.equal(w.parts[k], compatible(id, k, j) ? j : 0)
        assert.equal(w, tuned(id, readMods(JSON.parse(JSON.stringify(p.mods || {})))))
        assert.ok(w.mag > 0 && w.mag < 2 * weapons[id].mag)
        assert.ok(w.range > 0 && w.range <= 95)
        assert.ok(w.ads > 0 && w.reload > 0 && w.kick > 0 && w.pen > 0)
        assert.ok(zoomFov(75, 1, 0, w) > 0)
      }
    }
    for (const name of Object.keys(recipes)) {
      const p = { weapon: id }
      configure(p, name)
      const w = tuned(id, p.mods)
      assert.ok(w.parts.every((v, k) => compatible(id, k, v)))
      configure(p, 'origine')
      assert.deepEqual(p.mods, {})
    }
  }
  assert.deepEqual(
    readMods({
      rifle: '299999999',
      smg: '11111x111',
      shotgun: '000004000',
      silex: '600000000',
      cairn: '123424224',
    }),
    { cairn: '123424224' },
  )
})

test('Les tirs coup par coup imposent un relâchement, les rafales continuent après celui-ci', () => {
  const trigger = (g, fire, n = 1) => {
    for (let i = 0; i < n; i++) {
      g.time += 1 / 60
      combat(g, { fire }, 1 / 60)
    }
  }
  for (const id of ['silex', 'belvedere', 'figueras', 'casside', 'goeland', 'caire']) {
    const g = createGame({ weapon: id, seed: 470 })
    g.actors = []
    const mag = g.player.ammo
    const per = weapons[id].mode === 'burst' ? 3 : 1
    trigger(g, true, 120)
    assert.equal(g.player.ammo, mag - per)
    trigger(g, false)
    trigger(g, true)
    trigger(g, false, 24)
    assert.equal(g.player.ammo, mag - 2 * per)
  }
  const g = createGame({ weapon: 'arsin', seed: 22 })
  trigger(g, true)
  combat(g, { reload: true }, 1 / 60)
  trigger(g, false, 17)
  assert.equal(g.player.burstLeft, 0)
  assert.equal(g.player.ammo, weapons.arsin.mag - 1)
})

test('Prisme, laser, lampe, bipied et canon influencent les données utilisées pendant la partie', () => {
  const id = 'narval'
  const stock = tuned(id)
  const modified = tuned(id, { narval: '600004542' })
  assert.ok(modified.light.distance > stock.light.distance)
  assert.ok(modified.laser)
  const p = { speed: 0, vy: 0, aim: 1, volley: 1 }
  assert.ok(braced(modified, p))
  assert.ok(!braced(modified, { ...p, speed: 1 }))
  assert.ok(shotCone(modified, p, true) < shotCone(stock, p, true))
  assert.ok(shotCone(modified, p, false) < shotCone(stock, p, false))
  assert.ok(zoomFov(70, 1, 0, modified) < zoomFov(70, 1, 0, stock))
  const barrier = { kind: 'barricade', w: 2, d: 0.1 }
  assert.ok(pierce(modified, barrier, 0, 0, 15) > pierce(stock, barrier, 0, 0, 15))
})

test('Le profil garde les 36 armes, le refuge retrouve la bonne et le réseau limite les pièces visibles', () => {
  const p = profile()
  for (const id of gunIds) {
    configure(p, id)
    configure(p, 'tenue')
  }
  const saved = profile(JSON.parse(JSON.stringify(p)))
  assert.equal(Object.keys(saved.mods).length, 36)
  assert.equal(new TextEncoder().encode(JSON.stringify(saved.mods)).length < 1024, true)
  for (const id of gunIds) {
    saved.weapon = id
    const equip = loadout(saved)
    assert.equal(equip.weapon, id)
    const state = createGame({ ...equip, seed: 88 })
    assert.equal(state.player.ammo, tuned(id, saved.mods).mag)
    assert.equal(state.player.ammo + state.player.reserve, allotment(id))
  }
  const g = createTeam(['silex', 'emeraude'], 503)
  for (const s of g.squad) fitMods(s, s.gun, saved.mods)
  provision(g, newBase(), ['lab', 'lab'])
  gather(g)
  g.squad[0].choice = 'narval'
  for (const s of g.squad) s.ready = true
  teamStep(g)
  const view = snapshot(g, 1)
  assert.deepEqual(view.player.mods, { emeraude: saved.mods.emeraude })
  assert.deepEqual(view.mates[0].mods, { narval: saved.mods.narval })
  assert.equal(view.mates[0].gun, 'narval')
  assert.equal(Object.keys(g.squad[0].mods).length, 36)
})

test('Géométries d’atelier, optiques et cinématiques de chargement des 36 armes', () => {
  const shapes = new Set()
  for (const [i, id] of gunIds.entries()) {
    const p = { weapon: id }
    const stock = createWeapon(id, tuned(id), true)
    const bounds = new Box3().setFromObject(stock).getSize(new Vector3())
    if (weapons[id].family === 'pistol')
      assert.ok(bounds.z > 0.16 && bounds.z < 0.29 && bounds.y > 0.15 && bounds.y < 0.21, id)
    else if (weapons[id].family === 'revolver')
      assert.ok(bounds.z > 0.16 && bounds.z < 0.4 && bounds.y > 0.1 && bounds.y < 0.21, id)
    else assert.ok(bounds.z > 0.2 && bounds.z < 1.6 && bounds.y > 0.18, id)
    shapes.add([bounds.z, bounds.y, stock.getObjectByName('receiver').geometry.index.count].join('/'))
    stock.userData.dispose()
    for (let k = 0; k < limits.length; k++) configure(p, '' + k + (1 + (i % limits[k])))
    const w = tuned(id, p.mods)
    const gun = createWeapon(id, w)
    gun.traverse((part) => {
      if (part.isMesh)
        for (const attr of Object.values(part.geometry.attributes))
          assert.ok(attr.array.every(Number.isFinite), id)
    })
    for (const pose of [
      { time: 1, aim: 1 },
      { time: 1.04, recoil: 1, ammo: 2 },
      { time: 1.21, ammo: 2 },
      { time: 2, reload: 0.46, ammo: 2 },
    ]) {
      gun.userData.animate(pose)
      gun.updateMatrixWorld(true)
      if (pose.aim) {
        const center = gun.getObjectByName('reticle').getWorldPosition(new Vector3())
        assert.ok(Math.hypot(center.x, center.y) < 0.00001, id)
      }
      gun.traverse((part) => assert.ok(part.matrixWorld.elements.every(Number.isFinite), id))
    }
    gun.userData.dispose()
  }
  assert.equal(shapes.size, 36)
})

test('Le changement de famille garde les anciens codes et retire les références absentes', () => {
  const old = profile({
    weapon: 'smg',
    mods: { rifle: '11201', smg: '21021', shotgun: '20123', ancien: '10101' },
  })
  const previous = structuredClone(old.mods)
  configure(old, 'familyprecision')
  configure(old, 'distance')
  const saved = profile(JSON.parse(JSON.stringify(old)))
  assert.equal(saved.weapon, 'belvedere')
  assert.deepEqual(saved.mods, { ...previous, belvedere: '562304634' })
  configure(saved, 'origine')
  assert.deepEqual(saved.mods, previous)
  configure(saved, 'smg')
  assert.equal(tuned(saved.weapon, saved.mods).code, '21021')
  const retired = profile({ weapon: 'introuvable', mods: { ...previous, smg: '210219999' } })
  assert.equal(retired.weapon, 'rifle')
  assert.equal(tuned('smg', retired.mods).code, '00000')
  assert.equal(tuned('shotgun', retired.mods).code, '20123')
})

test('Le capot et la bande suivent le remplacement de la caisse sur la Vigie', () => {
  const model = createWeapon('vigie')
  const cover = model.getObjectByName('feed-cover')
  const belt = model.getObjectByName('feed-belt')
  const box = model.getObjectByName('magazine')
  const animate = (reload) => model.userData.animate({ time: reload, reload, ammo: 2 })
  animate(0.26)
  assert.ok(cover.rotation.x < -1)
  animate(0.45)
  assert.ok(!belt.visible)
  assert.ok(box.position.y < -0.17)
  animate(0.71)
  assert.ok(belt.visible && cover.rotation.x < -0.8)
  animate(1)
  assert.equal(cover.rotation.x + 0, 0)
  assert.equal(box.position.length(), 0)
  model.userData.dispose()
})

test('La main accompagne le levier de la carabine à verrou, la glissière du pistolet reste ouverte à vide', () => {
  const rifle = createWeapon('narval')
  const hand = rifle.getObjectByName('firing-hand')
  const handle = rifle.getObjectByName('bolt')
  rifle.userData.animate({ time: 1, ammo: 4 })
  rifle.userData.animate({ time: 1.04, recoil: 1, ammo: 3 })
  rifle.userData.animate({ time: 1.32, ammo: 3 })
  assert.ok(hand.position.length() > 0.05 && handle.position.z > 0.07)
  const palm = hand.localToWorld(new Vector3(0.032, -0.09, 0.113))
  const grip = handle.localToWorld(new Vector3(0.093, -0.035, 0.119))
  assert.ok(palm.distanceTo(grip) < 0.00001)
  rifle.userData.animate({ time: 1.92, ammo: 3 })
  assert.equal(hand.position.length(), 0)
  rifle.userData.dispose()
  const pistol = createWeapon('silex')
  const slide = pistol.getObjectByName('bolt')
  pistol.userData.animate({ time: 1, ammo: 0 })
  assert.ok(slide.position.z > 0.035)
  pistol.userData.animate({ time: 1.94, ammo: 0, reload: 0.99 })
  assert.ok(slide.position.z < 0.001)
  pistol.userData.dispose()
})
