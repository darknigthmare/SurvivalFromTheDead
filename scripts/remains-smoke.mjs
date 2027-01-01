import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { join } from 'node:path'

const folder = process.env.SFTD_CORPS_VIEWS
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
  if (folder) await mkdir(folder, { recursive: true })
  const page = await browser.newPage({ viewport: { width: 960, height: 720 } })
  page.on('pageerror', (e) => issues.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text())
  })
  // A dedicated scene avoids applying a saved character profile or audio settings.
  await page.route('**/pose19', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<body style="margin:0"></body>' }),
  )
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/pose19')
  const frames = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { createActor } = await import('/src/models-actors.mjs')
    const { createGame, deploy, land } = await import('/src/simulation.mjs')
    const { updateActors, wound } = await import('/src/sim-actors.mjs')
    const { fallenNodes } = await import('/src/combat-remains.mjs')
    const canvas = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    canvas.setSize(960, 720)
    canvas.shadowMap.enabled = true
    canvas.shadowMap.type = T.PCFSoftShadowMap
    document.body.appendChild(canvas.domElement)
    const scene = new T.Scene()
    scene.background = new T.Color(0x474e51)
    scene.add(new T.HemisphereLight(0xfff8e6, 0xc0d5f3, 1.51))
    const key = new T.DirectionalLight(0xffefda, 3.8)
    key.position.set(-2, 3, -2)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    Object.assign(key.shadow.camera, { top: 1.75, bottom: -1.75, left: -1.75, right: 1.75 })
    key.shadow.camera.updateProjectionMatrix()
    key.shadow.normalBias = 0.002
    const rear = new T.DirectionalLight(0xc1dbff, 2.4)
    rear.position.set(1, 2, 2)
    scene.add(key, rear)
    const ground = new T.Mesh(
      new T.PlaneGeometry(46, 46),
      new T.MeshStandardMaterial({ color: 0x575955, roughness: 0.92 }),
    )
    ground.receiveShadow = true
    ground.rotation.x = -Math.PI * 0.5
    scene.add(ground)
    const camera = new T.PerspectiveCamera(36, 4 / 3, 0.01, 60)
    const g = createGame({ weapon: 'rifle', seed: 214, mode: 'classic' })
    deploy(g)
    land(g)
    const a = g.actors.find((a) => a.kind === 'rival')
    g.actors = [a]
    g.vehicles = []
    g.destructibles = []
    g.horde = 0
    g.rivals = 1
    g.coverVersion++
    Object.assign(a, { x: 0, z: -5, y: 0, yaw: Math.PI })
    const actor = createActor('rival', a.id)
    actor.rotation.y = a.yaw
    scene.add(actor)
    const frames = {}
    function capture(model, state, name, eye, target) {
      model.userData.animate({ ...state, nearby: true, time: g.time, world: g })
      camera.position.set(...eye)
      camera.lookAt(...target)
      canvas.render(scene, camera)
      frames[name] = {
        calls: canvas.info.render.calls,
        png: canvas.domElement.toDataURL('image/png').split(',')[1],
      }
    }
    const step = (n) => {
      for (let i = 0; i < n; ++i) {
        g.time += 1 / 60
        updateActors(g, 1 / 60)
      }
    }
    const upright = [
      [0.56, 1.27, 2.14],
      [0, 0.97, 0],
    ]
    capture(actor, a, 'before', ...upright)
    wound(g, g.player, a, 305, false, { x: 0, y: 0.72, z: -5 })
    step(80)
    const nodes = fallenNodes(g, a)
    const pos = [nodes.hips.x, 0, nodes.hips.z + 5]
    const top = [[pos[0] + 2.4, 2.7, pos[2]], pos]
    capture(actor, a, 'ground', ...top)
    for (const part of [2, 8, 32, 64]) {
      wound(g, g.player, a, 42, false, { part, ...nodes.ribs })
      capture(actor, a, 'ground-shot', ...top)
      step(17)
    }
    capture(actor, a, 'ground-shot', ...top)
    capture(actor, { ...a, gore: false }, 'off', ...top)
    for (let n = 0; n < 16 * 60 && !a.turned; n++) step(1)
    if (!a.turned) throw Error('Le rival ne se relève pas.')
    capture(actor, a, 'wake', ...top)
    step(105)
    capture(actor, a, 'returned', ...top)
    scene.remove(actor)
    const walker = createActor('walker', 3)
    scene.add(walker)
    capture(walker, { hp: 36, opened: 96 }, 'viscera', [0.13, 1.37, -1.23], [0.025, 1.19, 0])
    capture(walker, { hp: 36, opened: 96, gore: false }, 'viscera-off', [0.13, 1.37, -1.23], [0.025, 1.19, 0])
    return frames
  })
  for (const [name, frame] of Object.entries(frames)) {
    assert.ok(frame.calls > 0)
    if (folder) await writeFile(join(folder, name + '.png'), Buffer.from(frame.png, 'base64'))
  }
  assert.notEqual(frames.viscera.png, frames['viscera-off'].png)
  assert.notEqual(frames.off.png, frames['ground-shot'].png)
  assert.deepEqual(issues, [])
  console.log('Corps 0.19, WebGL', Object.keys(frames))
} finally {
  await browser?.close()
  await server.close()
}
