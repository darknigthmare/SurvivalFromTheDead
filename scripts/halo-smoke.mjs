// Ouvrir trois vues du même saut avec le vrai moteur et la caméra du joueur.
// Utiliser SHOT_DIR pour sauver les rendus et --software sur un hôte sans GPU.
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
  const height = page.locator('[data-setting="autoDeploy"]')
  await page.click('#select-mode')
  assert.equal(await height.inputValue(), '75')
  await height.selectOption('135')
  await page.reload({ timeout: 120000 })
  await page.click('#select-mode')
  assert.equal(await height.inputValue(), '135')
  await page.click('[data-action="jumpstyle-express"]')
  assert.equal(await height.count(), 0)
  await page.click('[data-action="jumpstyle-halo"]')
  await height.selectOption('75')
  await page.click('[data-action="mode-classic"]')
  const result = await page.evaluate(
    async (quality) => {
      const { GameClient, profile, preparePort, prepareWreck, prepareFleet, prepareMetro, fieldHooks } =
        await import('/scripts/measure-client.mjs')
      const { createGame, deploy, step } = await import('/src/simulation.mjs')
      await Promise.all([preparePort(), prepareWreck(), prepareFleet(), prepareMetro()])
      const settings = profile().settings
      Object.assign(settings, { quality, motion: true, diegetic: true })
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
      g.player.z = -6
      deploy(g)
      const p = g.player,
        d = p.descent
      for (let i = 0; i < 1400 && d.altitude > 210 && !d.openedAt; i++) step(g, {}, 1 / 60)
      if (d.altitude > 210 || d.openedAt) throw Error('Déploiement manuel à 210 m impossible')
      step(g, { jump: true }, 1 / 60)
      for (let i = 0; i < 180 && d.open < 1; i++) step(g, {}, 1 / 60)
      if (d.automatic || d.open < 1 || g.phase !== 'drop') throw Error('Déploiement manuel impossible')
      g.events.length = 0
      engine.start(g)
      const gl = engine.renderer.getContext()
      const frame = document.createElement('canvas')
      frame.width = innerWidth
      frame.height = innerHeight
      const draw = frame.getContext('2d')
      const grab = (third, pitch) => {
        settings.third = third
        p.pitch = pitch
        engine.render()
        if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('Contexte WebGL indisponible')
        const mesh = engine.scene.getObjectByName('Élévateurs et suspentes')
        if (!mesh?.visible || !mesh.geometry.drawRange.count) throw Error('Faisceaux invisibles')
        draw.drawImage(gl.canvas, 0, 0, frame.width, frame.height)
        draw.drawImage(document.querySelector('#hud'), 0, 0, frame.width, frame.height)
        return frame.toDataURL('image/jpeg', 0.94)
      }
      const views = { mains: grab(false, 0), voile: grab(false, 1.47), porteur: grab(true, 0) }
      engine.stop()
      return views
    },
    process.argv.includes('--high') ? 'high' : 'low',
  )
  assert.deepEqual(issues, [])
  assert.equal(new Set(Object.values(result)).size, 3)
  if (process.env.SHOT_DIR) {
    await mkdir(process.env.SHOT_DIR, { recursive: true })
    for (const [view, image] of Object.entries(result)) {
      await writeFile(
        join(process.env.SHOT_DIR, 'halo-' + view + '.jpg'),
        Buffer.from(image.split(',')[1], 'base64'),
      )
    }
  }
  console.log('OK · Profil HALO, conservation du seuil et déploiement manuel en trois vues WebGL.')
} finally {
  await browser?.close()
  await server.close()
}
