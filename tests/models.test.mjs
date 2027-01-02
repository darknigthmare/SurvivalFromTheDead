import assert from 'node:assert/strict'
import test from 'node:test'
import { readFile } from 'node:fs/promises'
import { Vector3 } from 'three'
import { wreck } from '../src/world-layout.mjs'
import { createActor, createWeapon, createCrate } from '../src/models.mjs'

function checkPose(object, pose) {
  object.userData.animate(pose)
  object.updateMatrixWorld(true)
  object.traverse((part) => {
    assert.ok(part.matrixWorld.elements.every(Number.isFinite), part.name)
  })
}

function checkMesh(object) {
  let vertices = 0
  object.traverse((part) => {
    if (!part.isMesh) return
    const attributes = part.geometry.attributes
    vertices += attributes.position.count
    for (const [key, attr] of Object.entries(attributes)) {
      assert.equal(attr.count, attributes.position.count, key)
      assert.ok(attr.array.every(Number.isFinite), key)
    }
  })
  assert.ok(vertices > 0)
}

test('les acteurs proches et lointains partagent une pose et des coordonnées de texture valides', () => {
  for (const kind of [
    'player',
    'rival',
    'walker',
    'runner',
    'brute',
    'screamer',
    'sleeper',
    'climber',
    'armored',
    'nocturnal',
  ]) {
    const actor = createActor(kind, 3)
    checkMesh(actor)
    const lod = actor.children.find((part) => part.isLOD)
    const near = lod.getObjectForDistance(1)
    const far = lod.getObjectForDistance(50)
    assert.equal(far.skeleton, near.skeleton)
    assert.ok(near.material.isMeshStandardMaterial)
    assert.equal(near.material.roughnessMap, near.material.metalnessMap)
    assert.ok(near.geometry.index.count / 3 < 24000)
    assert.ok(far.geometry.index.count / 3 < 4200)
    assert.ok(far.geometry.attributes.position.count < near.geometry.attributes.position.count)
    for (const mesh of [near, far]) {
      const { uv, skinIndex } = mesh.geometry.attributes
      assert.ok(uv.array.every((value) => value >= 0 && value <= 1))
      assert.ok(skinIndex.array.every((index) => index < mesh.skeleton.bones.length))
    }
    checkPose(actor, { time: 12, speed: 4, attack: 0.9, hit: 0.4 })
    checkPose(actor, { time: 13, sleep: 1, climb: 0.6, dash: 1, plates: 0.3, scream: 1, y: 0.92 })
    checkPose(actor, { time: 14, dead: 1 })
    actor.userData.dispose()
  }
})

test('armes et caisses restent valides au changement de pose et de format d’écran', () => {
  for (const id of ['rifle', 'smg', 'shotgun']) {
    const weapon = createWeapon(id)
    checkMesh(weapon)
    checkPose(weapon, { time: 0.5, aim: 1, recoil: 0.8, aspect: 16 / 9, ammo: 3 })
    checkPose(weapon, { time: 3, reload: 0.5, aspect: 9 / 16, ammo: 0 })
  }
  for (const kind of ['medical', 'treasure', 'supply', 'ammo']) checkMesh(createCrate(kind))
})

test('le GLB autonome place sa boîte noire amovible au repère jouable du port', async () => {
  const file = await readFile(new URL('../src/art/wreck.glb', import.meta.url))
  assert.equal(file.toString('ascii', 0, 4), 'glTF')
  assert.equal(file.readUInt32LE(4), 2)
  assert.equal(file.readUInt32LE(8), file.length)
  assert.equal(file.toString('ascii', 16, 20), 'JSON')
  const gltf = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)))
  assert.ok(gltf.buffers.every((buffer) => !buffer.uri))
  assert.ok(
    gltf.images.length && gltf.images.every((image) => !image.uri && gltf.bufferViews[image.bufferView]),
  )
  const recorder = gltf.nodes.find((node) => node.name === 'Recorder')
  const fuselage = gltf.nodes.find((node) => node.name === 'Carlingue')
  assert.ok(recorder && fuselage && recorder.mesh !== fuselage.mesh)
  // Les deux objets sont exportés en coordonnées locales du site, Y vers le haut.
  const parts = gltf.meshes[recorder.mesh].primitives.map((p) => gltf.accessors[p.attributes.POSITION])
  const x = wreck.radio.x - wreck.x
  const z = wreck.radio.z - wreck.z
  assert.ok(parts.some((p) => p.min[0] <= x && x <= p.max[0] && p.min[2] <= z && z <= p.max[2]))
})

const at = (skeleton, name) => skeleton.getBoneByName(name).getWorldPosition(new Vector3())
const closeTo = (a, b, epsilon = 0.001) => assert.ok(Math.abs(a - b) < epsilon, `${a} vs ${b}`)

test('les chutes articulées s’appuient sur le sol et la dernière pose reste stable', () => {
  const point = new Vector3()
  for (const kind of [
    'player',
    'rival',
    'walker',
    'runner',
    'brute',
    'armored',
    'sleeper',
    'climber',
    'nocturnal',
    'screamer',
  ]) {
    const actor = createActor(kind, 5)
    const mesh = actor.children[0].getObjectForDistance(1)
    const { skeleton } = mesh
    checkPose(actor, { time: 2, speed: 5 })
    const start = at(skeleton, 'head')
    for (const t of [0.18, 0.37, 0.53, 0.77, 0.89, 1]) {
      checkPose(actor, { time: 2 + t * 0.416, dead: t })
      skeleton.update()
      let min = Infinity
      for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
        mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld)
        min = Math.min(min, point.y)
      }
      // Verify the actual blended vertices rather than the solver's estimate.
      assert.ok(min >= -0.002 && min <= 0.004, `${kind} chute ${t} sol ${min}`)
    }
    const end = at(skeleton, 'head')
    assert.ok(start.y - end.y > 0.9, kind)
    assert.ok(at(skeleton, 'knee1').distanceTo(at(skeleton, 'knee-1')) > 0.07)
    checkPose(actor, { time: 5, dead: 1 })
    assert.equal(end.distanceTo(at(skeleton, 'head')), 0)
    actor.userData.dispose()
  }
})

test('la foulée suit le déplacement latéral et la blessure modifie la pose', () => {
  const healthy = createActor('runner', 1),
    hurt = createActor('runner', 1)
  const skeleton = (actor) => actor.children[0].getObjectForDistance(1).skeleton
  let left = Infinity,
    right = -Infinity
  for (let i = 0; i < 65; i++) {
    for (const a of [healthy, hurt]) {
      a.position.x = i * 0.055
      checkPose(a, { time: 1 + i / 60, speed: 3.3, hp: a === hurt && i > 8 ? 8 : 56 })
    }
    const foot = at(skeleton(healthy), 'ankle-1').sub(healthy.position)
    if (i > 18) {
      right = Math.max(right, foot.x)
      left = Math.min(left, foot.x)
    }
  }
  assert.ok(right - left > 0.4)
  assert.ok(at(skeleton(healthy), 'hand1').distanceTo(at(skeleton(hurt), 'hand1')) > 0.05)
  healthy.userData.dispose()
  hurt.userData.dispose()
})

test('la selle et les poignées de la moto restent alignées, le fusil revient après la descente', () => {
  const actor = createActor('player')
  const { skeleton } = actor.children[0].getObjectForDistance(1)
  for (const speed of [0, 5, 12]) {
    checkPose(actor, { time: 1 + speed * 0.01, speed, riding: true, attack: 1 })
    closeTo(at(skeleton, 'hips').y, 1.005)
    closeTo(at(skeleton, 'hips').z, 0.18)
    for (const s of [-1, 1]) {
      const palm = at(skeleton, 'hand' + s)
      assert.ok(palm.distanceTo(new Vector3(s * 0.364, 1.207, -0.25)) < 0.012)
      assert.ok(s * at(skeleton, 'ankle' + s).x > 0.23)
    }
    assert.ok(skeleton.getBoneByName('receiver').scale.x < 0.001)
    assert.equal(actor.children.find((c) => c.isSprite).visible, false)
  }
  checkPose(actor, { time: 2 })
  assert.equal(skeleton.getBoneByName('receiver').scale.x, 1)
  actor.userData.dispose()
})

test('le rechargement suit le chargeur en troisième personne et libère la main à la fin', () => {
  const actor = createActor('rival')
  const { skeleton } = actor.children[0].getObjectForDistance(1)
  for (const t of [0.235, 0.335, 0.436, 0.599, 0.677]) {
    checkPose(actor, { time: t * 2, reload: t })
    closeTo(at(skeleton, 'magazine').distanceTo(at(skeleton, 'hand-1')), Math.hypot(0.037, 0.128), 0.012)
  }
  checkPose(actor, { time: 2, reload: 0 })
  assert.ok(at(skeleton, 'magazine').distanceTo(at(skeleton, 'hand-1')) > 0.15)
  actor.userData.dispose()
})

test('les mécanismes et gants FPS restent synchronisés, la visée reste centrée', () => {
  for (const id of ['rifle', 'smg', 'shotgun']) {
    const gun = createWeapon(id)
    const find = (name) => gun.getObjectByName(name)
    const hand = find('support-hand'),
      pump = id === 'shotgun'
    checkPose(gun, { time: 1, ammo: 6, aim: 1 })
    const dot = find('reticle').getWorldPosition(new Vector3())
    closeTo(dot.x, 0)
    closeTo(dot.y, 0)
    checkPose(gun, { time: 1.04, ammo: 5, recoil: 1, flashes: false })
    checkPose(gun, { time: 1.251, ammo: 5 })
    if (pump) {
      closeTo(find('pump').position.z, 0.093)
      closeTo(hand.position.z, 0.093)
    }
    let showedShell = false
    for (let i = 0; i <= 100; i++) {
      const reload = i / 100
      checkPose(gun, { time: 2 + i * 0.02, ammo: 2, reload })
      if (pump) showedShell ||= find('cartridge').visible
      else if (i >= 23 && i <= 68) {
        const mag = find('magazine')
        const palm = hand.localToWorld(new Vector3(-0.046, -0.061, id === 'smg' ? -0.131 : -0.211))
        const base = mag.localToWorld(new Vector3(-0.043, -0.119, -0.012))
        assert.ok(palm.distanceTo(base) < 0.001)
      }
    }
    if (pump) assert.ok(showedShell)
    closeTo(hand.position.length(), 0)
    closeTo(find('bolt').position.length(), 0)
  }
})
