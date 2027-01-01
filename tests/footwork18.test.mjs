import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Quaternion, Vector3 } from 'three'
import { createActor } from '../src/models-actors.mjs'
import { contactFloor } from '../src/models-contacts.mjs'
import { slabs } from '../src/heights-layout.mjs'
import { cargoFloor } from '../src/air-contact.mjs'

const sides = [-1, 1]
const turns = [30, 60, 120]
const boots = (a) => sides.map((s) => a.getObjectByName('ankle' + s))
const shin = Math.atan2(-0.047, 0.348)
const straight = Math.atan2(0.041, 0.404) - shin
function limits(boot) {
  const { x, y, z, order } = boot.rotation
  assert.equal(order, 'XYZ')
  assert.ok(x - shin <= 0.56001 && x - shin >= -0.78001, 'flexion de la cheville ' + (x - shin))
  assert.ok((y / 0.34) ** 2 + (z / 0.269) ** 2 < 1.00001, 'torsion et dévers de la cheville')
  const k = boot.parent.rotation
  assert.ok(Math.abs(k.z) + Math.abs(k.y) < 1e-5, 'genou latéral')
  assert.ok(straight - k.x > -1e-5 && straight - k.x < 2.48001, 'genou inversé ou fermé ' + k.x)
}
const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x))
test('Rotation sur place · le pied intérieur pivote, les tibias accompagnent les bottes sans croisement', (t) => {
  for (const hz of turns)
    for (const crouch of [0, 1]) {
      const a = createActor('player', 7)
      const feet = boots(a)
      const previous = []
      let steps = 0,
        maxYaw = 0,
        biggest = 0,
        gap = Infinity
      for (let i = 0; i < 6 * hz; i++) {
        const time = i / hz
        a.rotation.y = angle(Math.min(time, 4 - time) * 3.16)
        a.userData.animate({ time, crouch, pitch: -1.45 })
        a.updateMatrixWorld(true)
        const positions = feet.map((boot, j) => {
          limits(boot)
          const q = boot.getWorldQuaternion(new Quaternion()).premultiply(a.quaternion.clone().invert())
          const toe = new Vector3(0, 0, -1).applyQuaternion(q)
          maxYaw = Math.max(maxYaw, Math.abs(Math.atan2(toe.x, -toe.z)))
          if (previous[j]) biggest = Math.max(biggest, previous[j].angleTo(q))
          previous[j] = q
          const local = a.worldToLocal(boot.getWorldPosition(new Vector3()))
          if (local.y > 0.15) steps++
          return local
        })
        gap = Math.min(gap, positions[1].x - positions[0].x)
      }
      t.diagnostic(
        hz +
          ' Hz · accroupi ' +
          crouch +
          ' · écart min ' +
          (gap * 100).toFixed(2) +
          ' cm · cap relatif max ' +
          ((maxYaw * 180) / Math.PI).toFixed(2) +
          '°',
      )
      assert.ok(gap >= 0.141)
      assert.ok(maxYaw < 0.92 && biggest < 0.6)
      assert.ok(steps > hz)
      a.userData.dispose()
    }
})

test('Flexion, pas chassé, saut, siège, relevé, transport, chute et reprise · butées sur les deux os', () => {
  for (const kind of ['player', 'rival', 'passenger', 'walker', 'runner', 'climber', 'armored']) {
    const a = createActor(kind, 1)
    const feet = boots(a)
    for (let i = 0; i < 360; i++) {
      const time = i / 60,
        x = (i % 60) / 60
      a.rotation.y = angle(2 * Math.sin(time * 3))
      a.position.x = 0.36 * Math.sin(10 * time)
      const options = [
        { crouch: Math.sin(Math.PI * x), lean: Math.sin(time * 4), speed: 3.3, hit: x },
        { y: Math.sin(x * Math.PI), vy: Math.cos(x * Math.PI) * 5, climb: x },
        { rest: 'seat', rise: x, seated: 1 - x, seatOrigin: 1.04 },
        { carryPose: 'shouldered', crawl: x, lost: 12 },
        { dead: x, impact: { x: 1, z: 0.2, region: 'leg' } },
        { speed: 5, stumble: { at: 5, duration: 1, side: -1 } },
      ][Math.floor(time)]
      a.userData.animate({ time, ...options })
      for (const boot of feet) limits(boot)
    }
    a.userData.animate({ time: 7, speed: 0 })
    for (const boot of feet) limits(boot)
    a.userData.dispose()
  }
})

test('Terre · dérivée transversale et longitudinale de la chaussée, exclusion de la contremarche', () => {
  for (const [ground, normal] of [
    [(x, z) => 0.12 * x - 0.09 * z, new Vector3(-0.12, 1, 0.09).normalize()],
    [(_x, z) => (z < 0 ? 0.165 : 0), new Vector3(0, 1, 0)],
  ]) {
    const a = createActor('player', 0)
    a.userData.animate({ time: 1, world: { phase: 'earth', baseSpace: { ground } } })
    for (const foot of boots(a)) {
      const n = new Vector3(0, 1, 0).applyQuaternion(foot.getWorldQuaternion(new Quaternion()))
      assert.ok(n.angleTo(normal) < 0.001)
      limits(foot)
    }
    a.userData.dispose()
  }
})

const stair = slabs.filter((s) => s.kind === 'step' && s.site.id === 'estate' && s.floor === 0)
function sample(hz, phase, palm) {
  const a = createActor('walker', 4)
  const feet = boots(a)
  const world = { phase }
  const support = { band: palm ? 1e-8 : 1e-5, anchors: [], count: 0, worst: 0 }
  const transition = { band: 0.003, anchors: [], count: 0, worst: 0 }
  const bands = [support, transition]
  for (let i = 0; i < 5 * hz; i++) {
    const time = i / hz
    world.phaseTime = world.time = time
    const speed = palm ? 0.53 : 1.31
    const x = 0.047 * Math.sin(4 * time) + 0.068 * Math.max(0, 1 - Math.abs(time - 2.25) * 8)
    const d = speed * time - 0.112 * Math.max(0, 1 - Math.abs(time - 3.51) * 7)
    if (phase === 'heights') {
      const step = stair[0]
      const gradient = (stair.at(-1).y - step.y) / (step.z - stair.at(-1).z)
      a.position.set(step.x + x, step.y + step.h - 0.09 + d * gradient, step.z - d)
    } else if (phase === 'plane') {
      const z = -4.43 - (1.26 - 1.26 * Math.cos(d / 1.26))
      a.position.set(x, cargoFloor(world, z), z)
    } else a.position.set(x, 0, -d)
    a.rotation.y = 0.42 * Math.sin(time * 2.7)
    a.userData.animate({ time, world, speed, crawl: +palm, lost: palm ? 13 : 0 })
    for (const f of feet) limits(f)
    const markers = palm
      ? [a.getObjectByName('hand1').localToWorld(new Vector3(-0.035, -0.054, -0.014))]
      : feet.map((f) => f.getWorldPosition(new Vector3()))
    for (const [j, m] of markers.entries()) {
      const gap = m.y - contactFloor(world, m.x, m.z, a.position.y) - (palm ? 0.004 : 0.117)
      // Include heel strike and wrist release in a second, wider band.
      // Measure from first contact, not just from the preceding frame.
      for (const b of bands) {
        const anchor = b.anchors[j]
        if (Math.abs(gap) > b.band) b.anchors[j] = null
        else if (!anchor) b.anchors[j] = m
        else {
          b.worst = Math.max(b.worst, Math.hypot(anchor.x - m.x, anchor.z - m.z))
          b.count++
        }
      }
    }
  }
  a.userData.dispose()
  return { support, transition }
}
test('Virages, poussée et recul · dérive horizontale de la cheville et de la paume sur les trois sols', (t) => {
  for (const phase of ['ground', 'plane', 'heights'])
    for (const hz of turns)
      for (const palm of [false, true]) {
        const { support, transition } = sample(hz, phase, palm)
        const report = (b) => b.count + ' mesures, ' + (b.worst * 100).toFixed(5) + ' cm'
        t.diagnostic(
          [phase, hz, palm ? 'paume' : 'cheville', report(support), report(transition)].join(' · '),
        )
        assert.ok(support.count > 0.5 * hz)
        assert.ok(support.worst < 0.001)
        assert.ok(transition.count >= support.count)
        assert.ok(transition.worst < 0.005)
      }
})
