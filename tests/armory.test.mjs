import test from 'node:test'
import assert from 'node:assert/strict'
import { gunIds } from '../src/armory.mjs'
import { Vector3, Box3 } from 'three'
import { allotment, weapons, readMods, tuned, fitMods, zoomFov } from '../src/armory.mjs'
import { profile, loadout } from '../src/profile.mjs'
import { createGame, combat, movement, traceShot } from '../src/simulation.mjs'
import { busy } from '../src/infected.mjs'
import { advanceCondition } from '../src/survival.mjs'
import { createTeam, teamStep, snapshot } from '../src/team.mjs'
import { provision, newBase } from '../src/outpost.mjs'
import { gather } from '../src/team-refuge.mjs'
import { createActor, createWeapon } from '../src/models.mjs'

test('Les 972 configurations sont finies, bornées et reconstruites depuis le code court', () => {
  const unique = new Set()
  for (const id of ['rifle', 'smg', 'shotgun']) {
    const base = weapons[id]
    for (let i = 0; i < 81; i++)
      for (let paint = 0; paint < 4; paint++) {
        const code = i.toString(3).padStart(4, '0') + paint
        const spec = tuned(id, { [id]: code, damage: 999 })
        assert.equal(spec.code, code)
        assert.equal(spec.damage, base.damage)
        assert.equal(spec.rate, base.rate)
        assert.ok(spec.mag > 0 && spec.mag < 2 * base.mag)
        assert.ok(spec.range > 0 && spec.range <= 95)
        assert.ok(Object.isFrozen(spec))
        assert.equal(spec, tuned(id, readMods({ [id]: code })))
        for (const v of Object.values(spec)) if (typeof v === 'number') assert.ok(Number.isFinite(v))
        unique.add(spec)
      }
  }
  assert.equal(unique.size, 972)
  for (const v of [
    null,
    undefined,
    1234,
    {},
    ['12121'],
    '12321',
    '22224',
    '1102',
    '00000',
    '000000',
    '11110\n',
    '<img>',
  ]) {
    assert.deepEqual(readMods({ rifle: v, hack: '12121', smg: '11003' }), { smg: '11003' })
  }
  assert.equal(tuned('constructor').id, 'rifle')
  assert.equal(tuned('smg', { smg: '99999' }), tuned('smg'))
})

test('Sauvegarde et déploiement conservent les trois réglages et la dotation de chaque mode', () => {
  const mods = { rifle: '12212', smg: '21021', shotgun: '20123' }
  for (const weapon of gunIds) {
    const saved = profile(JSON.parse(JSON.stringify({ ...profile(), weapon, mods })))
    for (const [mode, count] of [
      ['classic', 5],
      ['hardcore', 2],
      ['zero', 0],
    ]) {
      const { player: p } = createGame({ ...loadout(saved), mode, seed: 808 })
      assert.deepEqual(p.mods, mods)
      assert.equal(p.ammo, count ? tuned(weapon, mods).mag : 0)
      assert.equal(p.ammo + p.reserve, count ? allotment(weapon, count / 5) : 0)
      p.ammo = Math.min(p.ammo, 2)
      p.reserve = 0
      fitMods(p, weapon, mods)
      assert.equal(p.ammo, count ? Math.min(2, weapons[weapon].mag) : 0)
    }
  }
})

test('Le tir, la visée, le bruit et le rechargement utilisent les valeurs montées', () => {
  for (const weapon of gunIds)
    for (const code of ['12212', '21021', '20123']) {
      const g = createGame({ weapon, mods: { [weapon]: code }, seed: 201 })
      const p = g.player
      const spec = tuned(weapon, p.mods)
      g.actors = []
      movement(g, { aim: true }, 1 / 60)
      assert.ok(Math.abs(p.aim - spec.ads / 60) < 1e-6)
      combat(g, { fire: true }, 1 / 60)
      assert.equal(p.ammo, spec.mag - 1)
      assert.equal(g.noise.radius, spec.radius)
      assert.equal(g.noise.until - g.time, spec.noise)
      combat(g, { reload: true }, 1 / 60)
      assert.ok(p.reload > 0)
      combat(g, {}, spec.reload - 0.02)
      assert.equal(p.ammo, spec.mag - 1)
      combat(g, {}, 0.025)
      assert.equal(p.ammo, spec.mag)
      assert.equal(p.reserve, allotment(weapon) - spec.mag - 1)
    }
  const view = (code) => zoomFov(75, 1, 0, tuned('rifle', { rifle: code }))
  assert.equal(view('00000'), 53)
  assert.ok(view('12212') < 53 && view('21021') > 53)
})

test('Une crosse légère réduit la fatigue de sprint et agrandit la gerbe du Bastion', () => {
  function run(code) {
    const g = createGame({ weapon: 'shotgun', mods: { shotgun: code }, seed: 16 })
    g.phase = 'ground'
    Object.assign(g.player, { sprint: 1, speed: 5 })
    advanceCondition(g, g.player, 1)
    return [g.player.survival.fatigue, tuned(g.weapon, g.player.mods).spread]
  }
  const [light, wide] = run('00020'),
    [stock, normal] = run('00000'),
    [heavy, tight] = run('00010')
  assert.ok(light < stock && stock < heavy)
  assert.ok(wide > normal && normal > tight)
})

test('Escouade · le choix du refuge utilise les accessoires du bon joueur sans inventer des balles', () => {
  const g = createTeam(['rifle', 'rifle'], 812)
  provision(g, newBase(), ['lab', 'lab'])
  const [a, b] = g.squad
  fitMods(a, a.gun, { rifle: '12212', shotgun: '20123' })
  fitMods(b, b.gun, { rifle: '00101' })
  a.reserve += 6
  gather(g)
  a.choice = 'shotgun'
  a.ready = b.ready = true
  teamStep(g)
  const sa = snapshot(g, 0),
    sb = snapshot(g, 1)
  assert.equal(sa.weapon, 'shotgun')
  assert.equal(sa.player.ammo, 6)
  assert.equal(sa.player.reserve, 40 - 6 + 6)
  assert.equal(sb.player.ammo, 22)
  assert.equal(sb.player.reserve, 128)
  assert.deepEqual(sb.mates[0].mods, sa.player.mods)
  assert.equal(sb.mates[0].gun, sa.weapon)
})

test('Optiques, bouche, crosse et chargeur sont visibles au banc, en visée et sur le corps', () => {
  for (const [id, code] of [
    ['rifle', '12212'],
    ['smg', '21021'],
    ['shotgun', '11110'],
  ]) {
    const spec = tuned(id, { [id]: code })
    const preview = createWeapon(id, spec, true)
    const size = new Box3().setFromObject(preview).getSize(new Vector3())
    assert.ok(size.z > 0.8 && size.y > 0.22)
    assert.ok(!preview.getObjectByName('hand'))
    preview.traverse((part) => {
      if (part.isMesh)
        for (const attr of Object.values(part.geometry.attributes))
          assert.ok(attr.array.every(Number.isFinite))
    })
    const gun = createWeapon(id, spec)
    gun.userData.animate({ time: 0.5, aim: 1 })
    const dot = gun.getObjectByName('reticle').getWorldPosition(new Vector3())
    assert.ok(Math.hypot(dot.x, dot.y) < 0.00001)
    assert.ok(gun.userData.tip < tunedTip(id))
    const actor = createActor('player', 0, spec)
    const socket = actor.getObjectByName('field-weapon')
    assert.equal(socket.userData.spec, spec)
    assert.equal(socket.parent.name, 'receiver')
    actor.userData.animate({ time: 1, attack: 0.82, reload: 0.31 })
    actor.updateMatrixWorld(true)
    assert.ok(socket.matrixWorld.elements.every(Number.isFinite))
    assert.ok(socket.getObjectByName('bolt').position.z > 0)
    actor.userData.dispose()
    gun.userData.dispose()
    preview.userData.dispose()
  }
  function tunedTip(id) {
    const gun = createWeapon(id, tuned(id), true)
    const tip = gun.userData.tip
    gun.userData.dispose()
    return tip
  }
})

test('Le silencieux laisse dormir un infecté à 20 m mais sacrifie le tir à 85 m', () => {
  for (const [code, quiet] of [
    ['00000', false],
    ['01000', true],
  ]) {
    const g = createGame({ weapon: 'rifle', mods: { rifle: code }, seed: 201 })
    const p = g.player
    const target = { x: p.x, y: p.y, z: p.z - 85, radius: 0.3, height: 1.8, hp: 100 }
    g.actors = [target]
    // Unobstructed test lane. The HUD uses the catalogue weapon and the
    // authoritative projectile uses the fitted weapon. Both must agree.
    for (const gun of [weapons.rifle, tuned('rifle', p.mods)]) {
      assert.equal(traceShot(g, 0, 0, gun)?.hit, quiet ? undefined : target)
    }
    g.actors = []
    combat(g, { fire: true }, 1 / 60)
    const sleeper = { sleep: 1, x: p.x + 20, z: p.z }
    busy(g, sleeper, 1 / 60)
    assert.equal(sleeper.sleep === 1, quiet)
  }
})
