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
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.on('pageerror', (e) => issues.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') issues.push(m.text())
  })
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port, { timeout: 120000 })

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
      const { districtsAt, cityUse, strikeService, switched, supply } = await import('/src/city-services.mjs')
      const { parkedVehicles, parkedImpact, streetTick } = await import('/src/street-damage.mjs')
      const { point } = await import('/src/vehicle-impact.mjs')
      const zone = districtsAt(g)[0]
      const b = zone.panels.find((a) => a.off) ?? zone.panels[0]
      const views = {}
      const view = (q, r, dy = 0) => {
        for (let i = 0; i < 60; i++) {
          const a = (q.angle ?? 0) + i * 0.419
          const look = { x: q.x + Math.sin(a) * r, z: q.z + Math.cos(a) * r }
          if (map.solid(look.x, look.z, 0.42) || !clear(look, q, 1.43, q.y, 0, g)) continue
          face(look, q)
          p.pitch = dy
          return
        }
        throw Error('Aucun dégagement')
      }
      view(b, 1.73, -0.193)
      cityUse(g, {})
      const before = switched(supply(g), b)
      views.switch = grab()
      if (!cityUse(g, { use: true }) || before === switched(supply(g), b)) throw Error('Tableau inaccessible')
      cityUse(g, {})
      views.power = grab()
      g.prompt = null
      const hydrant = zone.hydrants.find((v) => v.feed === b.id) ?? zone.hydrants[0]
      view(hydrant, 4.35, 0.052)
      strikeService(g, hydrant)
      views.water = grab()
      const v = parkedVehicles(map).find(
        (c) =>
          !c.truck &&
          [-1, 1].some((k) => {
            const eye = point(c, k * 5.2, 2.95)
            if (map.solid(eye.x, eye.z, 0.36) || !clear(eye, point(c, k * 1.6, 1), 1.3, 1, 0.04, g))
              return false
            face(eye, c)
            p.pitch = -0.114
            return true
          }),
      )
      if (!v) throw Error('Pas de véhicule')
      const hit = (x, z, y, power) => parkedImpact(g, v, { ...point(v, x, z), y: v.y + 0.048 + y }, power)
      views.parked = grab()
      for (const k of [-1, 1]) hit(k * 0.86, 1.39, 0.31, 12)
      g.time += 2.9
      streetTick(g, 2.9)
      hit(0.85, 0.19, 1.26, 12)
      const car = hit(-0.85, 0.19, 1.26, 12)
      g.time += 0.21
      views.window = grab()
      for (let i = 0; i < 5; i++) hit(0.01, 2, 0.75, 45)
      if (!car.burn || !car.panes || car.wheels[3] === 100)
        throw Error('Dégâts incomplets ' + JSON.stringify(car))
      g.time += 3
      views.burn = grab()
      g.time += 2.3
      streetTick(g, 0.1)
      if (!car.wreck) throw Error('Explosion manquante')
      g.time += 0.26
      views.blast = grab()
      const flight = createGame({ mode: 'extraction', seed: 42, hooks: fieldHooks(profile().base) })
      engine.start(flight)
      for (const [name, left] of [
        ['cabin', 1.22],
        ['lift', 0.51],
        ['ready', 0.03],
        ['eyes', 0],
      ]) {
        flight.intro = left
        views[name] = grab()
      }
      flight.time += 0.52
      views.receiver = grab()
      return {
        views,
        details: {
          sector,
          lamps: zone.lamps.length,
          panels: zone.panels.length,
          water: zone.hydrants.length,
          windows: car.panes,
          tires: car.wheels,
        },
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
  assert.ok(shots.details.panels > 1)
} finally {
  await browser?.close()
  await server.close()
}
