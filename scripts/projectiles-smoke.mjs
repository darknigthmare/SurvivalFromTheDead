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
      const { visitStep } = await import('/src/refuge.mjs')
      const { Tracers } = await import('/src/tracers.mjs')
      await Promise.all([preparePort(), prepareWreck(), prepareFleet(), prepareMetro()])
      const s = Object.assign(profile().settings, { quality, fov: 66, diegetic: true })
      const engine = new GameClient(
        s,
        { fx() {}, update() {} },
        () => {},
        () => {},
      )
      engine.resume = () => {}
      const g = createVisit(profile())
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
      const pixels = () => draw.getImageData(0, 0, frame.width, frame.height).data
      const batch = (engine.tracers = new Tracers(engine.scene))
      // Render the same game state with and without the projected round.
      // Keep muzzle flash and weapon motion in both frames.
      visitStep(g, { fire: true }, 1 / 60)
      const shot = g.events.find((e) => e.type === 'shot')
      if (!shot?.path) throw Error('Aucun tir')
      g.time += 0.022
      g.player.recoil = 0.62
      const off = grab(),
        before = pixels()
      batch.enqueue(shot, g.phase, g.time)
      const start = grab()
      batch.flying[0].started -= 0.021
      const middle = grab(),
        after = pixels()
      let count = 0,
        x = 0,
        y = 0
      for (let i = 0; i < before.length; i += 4) {
        if (after[i] - before[i] > 36 && after[i + 1] - before[i + 1] > 10) {
          count++
          x += (i / 4) % innerWidth
          y += Math.floor(i / 4 / innerWidth)
        }
      }
      batch.flying[0].started -= 0.035
      const end = grab()
      s.third = true
      batch.flying[0].started += 0.025
      const side = grab()
      return {
        views: { off, start, middle, end, side },
        pixels: count,
        x: x / count,
        y: y / count,
        volley: shot.path,
      }
    },
    process.argv.includes('--high') ? 'high' : 'low',
  )
  const { views, ...details } = result
  console.log(JSON.stringify(details))
  if (process.env.SHOT_DIR) {
    await mkdir(process.env.SHOT_DIR, { recursive: true })
    for (const [name, img] of Object.entries(views))
      await writeFile(
        join(process.env.SHOT_DIR, 'tir-' + name + '.jpg'),
        Buffer.from(img.split(',')[1], 'base64'),
      )
  }
  assert.deepEqual(issues, [])
  assert(result.pixels >= 6, 'La traînée doit rester visible avec l’arme au premier plan')
  assert(result.x > 960 * 0.32 && result.x < 960 * 0.76)
} finally {
  await browser?.close()
  await server.close()
}
