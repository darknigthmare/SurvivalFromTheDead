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

  const result = await page.evaluate(
    async (quality) => {
      const { GameClient, profile, preparePort, prepareWreck, prepareFleet, prepareMetro, createVisit } =
        await import('/scripts/measure-client.mjs')
      await Promise.all([preparePort(), prepareWreck(), prepareFleet(), prepareMetro()])
      const s = Object.assign(profile().settings, { quality, fov: 66, diegetic: true })
      const engine = new GameClient(
        s,
        { fx() {}, update() {} },
        () => {},
        () => {},
      )
      engine.resume = () => {}
      const g = createVisit({
        ...profile(),
        ward: [
          { id: 135, litter: 2 },
          { id: 134, litter: 1 },
        ],
      })
      g.player.trauma = (await import('/src/medical.mjs')).traumaState()
      engine.start(g)
      const gl = engine.renderer.getContext()
      const frame = document.createElement('canvas')
      frame.width = innerWidth
      frame.height = innerHeight
      const draw = frame.getContext('2d', { willReadFrequently: true })
      const grab = () => {
        engine.render()
        if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('Contexte WebGL indisponible')
        draw.drawImage(gl.canvas, 0, 0, frame.width, frame.height)
        return frame.toDataURL('image/jpeg', 0.965)
      }
      const views = {}
      for (const [kind, progress] of [
        ['arm', 0.63],
        ['injection', 0.51],
        ['tablet', 0.37],
        ['finger', 0.39],
        ['finger', 0.67],
        ['patch', 0.46],
        ['fracture', 0.61],
      ]) {
        g.player.treatment = { kind, progress, side: -1 }
        views[kind + '-' + Math.round(progress * 100)] = grab()
      }
      delete g.player.treatment
      Object.assign(g.player, { x: 5.8, z: -2.66, pitch: -0.34 })
      views.admissions = grab()
      return { views }
    },
    process.argv.includes('--high') ? 'high' : 'low',
  )
  const { views } = result
  console.log(Object.keys(views).join(', '))
  if (process.env.SHOT_DIR) {
    await mkdir(process.env.SHOT_DIR, { recursive: true })
    for (const [name, img] of Object.entries(views))
      await writeFile(
        join(process.env.SHOT_DIR, 'soins-' + name + '.jpg'),
        Buffer.from(img.split(',')[1], 'base64'),
      )
  }
  assert.deepEqual(issues, [])
  assert.equal(new Set(Object.values(views)).size, 8)
} finally {
  await browser?.close()
  await server.close()
}
