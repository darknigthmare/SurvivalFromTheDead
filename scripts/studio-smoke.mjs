import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { join } from 'node:path'

const server = await createServer({
  root: process.cwd(),
  configFile: false,
  server: { host: '127.0.0.1', port: 0, hmr: false },
  logLevel: 'error',
})
const issues = []
let browser
try {
  await server.listen()
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: process.argv.includes('--software') ? ['--enable-unsafe-swiftshader'] : [],
  })
  const page = await browser.newPage()
  page.on('pageerror', (e) => issues.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text())
  })
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port)
  const shots = await page.evaluate(async () => {
    const { createWeapon, createActor } = await import('/src/models.mjs')
    const { flightGrip, fieldGloveMaterial } = await import('/src/models-gloves.mjs')
    const T = await import('/node_modules/three/build/three.module.js')
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    renderer.setSize(960, 600)
    renderer.toneMapping = T.ACESFilmicToneMapping
    const lens = new T.PerspectiveCamera(36, 1.6, 0.005, 6)
    const scene = new T.Scene()
    const hemi = new T.HemisphereLight(0xfffaff, 0x776551, 1)
    const key = new T.DirectionalLight()
    key.position.set(1, 1.7, -0.5)
    const rim = new T.DirectionalLight()
    rim.position.set(-1.5, 0.4, 1)
    scene.add(hemi, key, rim)
    const setup = [
      ['jour', 0xffe6cd, 3.8, 0xc0e2ff, 2, 0x313738],
      ['soute', 0xff8046, 1.65, 0xffdbcd, 3, 0x261d1b],
      ['nuit', 0x79bcff, 2.1, 0x6ab5ff, 3.3, 0x101c2a],
    ]
    const hand = flightGrip(1),
      gun = createWeapon('rifle'),
      actor = createActor('armored', 2)
    const mat = fieldGloveMaterial()
    const waitFor = async () => {
      const until = performance.now() + 15000
      while (!mat.normalMap.image || !mat.aoMap.image) {
        if (performance.now() > until) throw Error('Chargement du tissu')
        await new Promise((resolve) => setTimeout(resolve, 30))
      }
    }
    await waitFor()
    if (mat.aoMap.image.width !== 1024 || mat.normalMap.image.width !== 1024) throw Error('Définition tissu')
    const frames = {}
    function render(id, model, from, to) {
      scene.add(model)
      lens.position.set(...from)
      lens.lookAt(...to)
      renderer.render(scene, lens)
      const gl = renderer.getContext()
      if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error(id)
      frames[id] = renderer.domElement.toDataURL('image/jpeg', 0.95).split(',')[1]
      scene.remove(model)
    }
    function shoot(id, model, from, to) {
      for (const [name, a, b, c, d, e] of setup) {
        key.color.setHex(a)
        key.intensity = b
        rim.color.setHex(c)
        rim.intensity = d
        scene.background = new T.Color(e)
        render(id + '-' + name, model, from, to)
      }
    }
    actor.userData.animate({
      time: 2,
      scars: [
        [-1, 42, 1280],
        [-1, -70, 1310],
        [-1, 21, 1395],
        [2, 322, 1750],
      ],
    })
    shoot('plaque', actor, [-0.21, 1.49, -0.99], [0, 1.51, 0])
    gun.userData.animate({ time: 1, ammo: 30 })
    // Camera follows the right-hand mesh in its local frame.
    for (const [id, q] of [
      ['index', 0],
      ['appui', 1],
    ]) {
      gun.userData.animate({ time: 1 + q * 0.1, ammo: 30 - q })
      const glove = gun.getObjectByName('firing-hand')
      const at = (...v) => glove.localToWorld(new T.Vector3(...v)).toArray()
      shoot(id, gun, at(0.32, -0.115, -0.04), at(0, -0.061, 0.066))
    }
    for (const [id, q] of [
      ['ouverture', 0],
      ['frein', 1],
    ]) {
      hand.userData.hold(q)
      shoot(id, hand, [-0.285, -0.13, -0.163], [0, -0.021, -0.035])
    }
    renderer.dispose()
    return frames
  })
  assert.deepEqual(issues, [])
  assert.equal(new Set(Object.values(shots)).size, 15)
  for (const [id, bytes] of Object.entries(shots)) {
    const data = Buffer.from(bytes, 'base64')
    assert.ok(data.length > 12000, id)
    if (process.env.SHOT_DIR) await writeFile(join(process.env.SHOT_DIR, id + '.jpg'), data)
  }
  console.log('15 vues WebGL distinctes · tissu ARM et normal 1024 · jour, soute, nuit')
} finally {
  await browser?.close()
  await server.close()
}
