import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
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
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  page.on('pageerror', (e) => issues.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text())
  })
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port, { timeout: 120000 })

  await page.click('#select-mode')
  await page.click('[data-action="mode-earth"]')
  const night = page.locator('[data-setting="earthNight"]')
  assert(await night.isChecked())
  await night.uncheck()
  await page.reload({ timeout: 120000 })
  await page.click('#select-mode')
  await page.click('[data-action="mode-earth"]')
  assert(!(await night.isChecked()))
  await night.check()
  const shots = await page.evaluate(
    async ({ quality, sector }) => {
      const { GameClient, profile, preparePort, prepareWreck, prepareFleet, prepareMetro, fieldHooks } =
        await import('/scripts/measure-client.mjs')
      const { createGame, deploy, land, step } = await import('/src/simulation.mjs')
      const { clear, distance } = await import('/src/sim-space.mjs')
      await Promise.all([preparePort(), prepareWreck(), prepareFleet(), prepareMetro()])
      const s = Object.assign(profile().settings, { quality, fov: 66, diegetic: true })
      const engine = new GameClient(
        s,
        { fx() {}, update() {} },
        () => {},
        () => {},
      )
      engine.resume = () => {}
      const g = createGame({
        mode: 'earth',
        sector,
        seed: 42,
        earthNight: true,
        hooks: fieldHooks(profile().base),
      })
      deploy(g)
      land(g)
      const p = g.player,
        q = g.earth,
        map = g.baseSpace
      for (let i = 0; i < 48; i++) step(g, {}, 1 / 60)
      const face = (a, b) => {
        Object.assign(p, {
          x: a.x,
          z: a.z,
          y: map.ground?.(a.x, a.z) ?? 0,
          yaw: Math.atan2(a.x - b.x, a.z - b.z),
          pitch: -0.055,
        })
      }
      const local = q.locals[0]
      face(p, local)
      engine.start(g)
      const gl = engine.renderer.getContext()
      const frame = document.createElement('canvas')
      frame.width = innerWidth
      frame.height = innerHeight
      const draw = frame.getContext('2d')
      const grab = () => {
        engine.render()
        if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('Contexte WebGL indisponible')
        draw.drawImage(gl.canvas, 0, 0, frame.width, frame.height)
        draw.drawImage(document.querySelector('#hud'), 0, 0, frame.width, frame.height)
        return frame.toDataURL('image/jpeg', 0.962)
      }
      const street = grab()
      const root = engine.scene.getObjectByName('Terre · véhicules immobilisés')
      if (!root || !engine.models.get(local)) throw Error('Appelant ou véhicules absents')
      const lot = map.parking.cars
      for (const c of lot) {
        const look = { x: c.x - c.dx * 9 + c.dz * 3, z: c.z - c.dz * 9 - c.dx * 3 }
        if (!clear(look, c.boot, 0, 0, 0.33, g)) continue
        face(look, { x: c.x + 9 * c.dx, z: c.z + 9 * c.dz })
        break
      }
      const lane = grab()
      const car = lot.find((c) => c.armed)
      face(car.boot, car)
      step(g, {}, 1 / 60)
      const prompt = g.prompt?.text
      const hatch = grab()
      step(g, { use: true }, 1 / 60)
      if (!q.boots?.includes(car.id)) throw Error('Coffre inaccessible ' + prompt)
      return {
        views: { street, lane, hatch },
        details: { sector, residents: q.locals.length, parked: lot.length, actors: g.actors.length, prompt },
      }
    },
    { quality: process.argv.includes('--high') ? 'high' : 'low', sector: process.env.SECTOR || 'nyc' },
  )
  if (process.env.SHOT_DIR) {
    await mkdir(process.env.SHOT_DIR, { recursive: true })
    for (const [name, img] of Object.entries(shots.views))
      await writeFile(
        join(process.env.SHOT_DIR, shots.details.sector + '-' + name + '.jpg'),
        Buffer.from(img.split(',')[1], 'base64'),
      )
  }
  console.log(shots.details)
  assert.deepEqual(issues, [])
  assert.match(shots.details.prompt, /Alarme/)
} finally {
  await browser?.close()
  await server.close()
}
