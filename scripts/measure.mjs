import { chromium } from 'playwright-core'

// Local Vite only. Run after starting the development server. Sample a
// repeatable street view including the weapon, not just the final draw call.
const port = Number(process.argv[2] || 3000)
const quality = process.argv[3] || 'low'
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  page.on('pageerror', console.error)
  // Empêcher le rechargement Vite d’interrompre une série de mesures.
  await page.routeWebSocket('**/*', () => {})
  await page.goto(`http://127.0.0.1:${port}/`)
  const data = await page.evaluate(async (quality) => {
    const {
      GameClient,
      step,
      createGame,
      profile,
      preparePort,
      prepareWreck,
      prepareFleet,
      prepareMetro,
      fieldHooks,
    } = await import('/scripts/measure-client.mjs')
    const start = performance.now()
    await Promise.all([preparePort(), prepareWreck(), prepareFleet(), prepareMetro()])
    const settings = profile().settings
    settings.quality = quality
    const c = new GameClient(
      settings,
      { fx() {}, update() {} },
      () => {},
      () => {},
      () => {},
    )
    document.querySelector('#mission').hidden = false
    document.querySelector('#lobby').hidden = true
    const g = createGame({ seed: 11, hooks: fieldHooks(profile().base) })
    g.player.z = -5
    step(g, { jump: true }, 1 / 60)
    for (let i = 0; i < 370; i++) step(g, {}, 1 / 60)
    c.start(g)
    c.pause()
    const info = c.renderer.info
    info.autoReset = false
    async function render() {
      info.reset()
      c.render()
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    for (let i = 0; i < 5; i++) await render()
    const readyMs = Math.round(performance.now() - start)
    const runs = []
    for (let r = 0; r < 3; r++) {
      const samples = []
      for (let i = 0; i < 15; i++) {
        g.player.yaw = 0.12 * Math.sin((i * Math.PI * 2) / 15)
        const t = performance.now()
        await render()
        samples.push(Math.round(performance.now() - t))
      }
      samples.sort((a, b) => a - b)
      runs.push({
        medianMs: samples[7],
        maxMs: samples.at(-1),
        calls: info.render.calls,
        triangles: info.render.triangles,
      })
    }
    return { quality, software: c.software, readyMs, runs, memory: info.memory }
  }, quality)
  console.log(JSON.stringify(data))
} finally {
  await browser.close()
}
