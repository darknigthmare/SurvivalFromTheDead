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
  for (const quality of ['high']) {
    const page = await browser.newPage({ viewport: { width: 900, height: 506 } })
    page.on('pageerror', (e) => issues.push(String(e)))
    page.on('console', (m) => {
      if (m.type() === 'error') issues.push(m.text())
    })
    page.setDefaultNavigationTimeout(120000)
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port)
    const result = await page.evaluate(async (quality) => {
      const { GameClient, profile, preparePort, prepareWreck, prepareFleet, prepareMetro, fieldHooks } =
        await import('/scripts/measure-client.mjs')
      const { createGame, deploy, land } = await import('/src/simulation.mjs')
      await Promise.all([preparePort(), prepareWreck(), prepareFleet(), prepareMetro()])
      const settings = profile().settings
      Object.assign(settings, { quality, motion: true, fov: 66, diegetic: true })
      const engine = new GameClient(
        settings,
        { fx() {}, update() {} },
        () => {},
        () => {},
      )
      engine.resume = () => {}
      const g = createGame({
        mode: 'classic',
        seed: 543,
        halo: true,
        cinema: false,
        hooks: fieldHooks(profile().base),
      })
      deploy(g)
      land(g)
      g.actors = []
      g.time = 5
      engine.start(g)
      const gl = engine.renderer.getContext()
      const frame = document.createElement('canvas')
      frame.width = innerWidth
      frame.height = innerHeight
      const draw = frame.getContext('2d')
      const grab = () => {
        engine.render()
        if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR)
          throw Error('Contexte ou programme indisponible')
        draw.drawImage(gl.canvas, 0, 0, frame.width, frame.height)
        draw.drawImage(document.querySelector('#hud'), 0, 0, frame.width, frame.height)
        return frame.toDataURL('image/jpeg', 0.93)
      }
      const { workshops } = await import('/src/outer-port.mjs')
      const b = workshops[0]
      Object.assign(g.player, { x: b.x - 0.97, z: b.z - 1, yaw: -0.088, pitch: -0.062 })
      g.weather = { rain: 0.87, film: 0.78, flash: 0 }
      engine.controls.torch = true
      const closed = grab()
      const photo = engine.photo.material.uniforms
      const aperture = photo.gates.value.toArray()
      const north = g.destructibles.find((c) => c.kind === 'garage' && c.x === b.x && c.z === b.doors[0].z)
      north.open = true
      const open = grab()
      const gap = photo.gates.value.toArray()
      const cable = engine.scene.getObjectByName('Dévidoir · cordon souple')
      let rock = false
      engine.scene.traverse((part) => {
        if (
          part.material?.bumpMap?.name?.startsWith('Asphalt') &&
          part.material?.roughnessMap?.image.width === 1024
        )
          rock = true
      })
      const photos = { closed, open }
      const cord = !!cable?.visible
      engine.stop()
      const city = (sector) => {
        const h = createGame({ mode: 'earth', sector, seed: 543, cinema: false, halo: false })
        deploy(h)
        land(h)
        h.actors = []
        h.time = 5
        engine.start(h)
        return h
      }
      const ny = city('nyc'),
        room = ny.baseSpace.shops[0]
      Object.assign(ny.player, room.local(0, -3.95), { yaw: Math.atan2(-room.tz, room.tx), pitch: 0.045 })
      photos.avenue = grab()
      Object.assign(ny.player, room.local(0.05, 1.05), { pitch: -0.19 })
      engine.controls.torch = true
      photos.shop = grab()
      engine.stop()
      const m = city('monaco')
      const { flights, ground } = await import('/src/earth-altitude.mjs')
      const f = flights[79]
      const [x, z] = f.pt(0.35, 0)
      Object.assign(m.player, { x, z, y: ground(x, z), yaw: Math.atan2(-f.dx, -f.dz), pitch: -0.18 })
      photos.monaco = grab()
      engine.stop()
      return { rock, aperture, gap, cord, photos }
    }, quality)
    const { photos, ...checks } = result
    console.log(checks)
    if (process.env.SHOT_DIR)
      for (const [id, url] of Object.entries(photos))
        await writeFile(join(process.env.SHOT_DIR, id + '.jpg'), Buffer.from(url.split(',')[1], 'base64'))
    assert.deepEqual(issues, [])
    assert.ok(photos.closed !== photos.open && photos.shop !== photos.avenue)
    assert.deepEqual(checks.aperture, [0, 1])
    assert.deepEqual(checks.gap, [1, 1])
    assert.ok(checks.cord && checks.rock)
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
