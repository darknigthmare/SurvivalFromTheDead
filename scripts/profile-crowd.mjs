// Headless gameplay/AI or repeatable Chromium render. To measure a local
// GPU, use --render on a desktop with CHROMIUM_PATH set. Report renderer.
import { createGame, deploy, land } from '../src/simulation.mjs'
import { spawn, updateActors } from '../src/sim-actors.mjs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { population, stats, summarize } from './port-meter.mjs'
if (!process.argv.includes('--render')) {
  for (let run = 1; run <= 3; run++) {
    const g = createGame({ mode: 'classic', seed: 543, actorBudget: 112 })
    deploy(g)
    land(g)
    population(g, spawn)
    const ms = []
    for (let i = 0; i < 660; i++) {
      g.events.length = 0
      g.time += 1 / 60
      const t = performance.now()
      updateActors(g, 1 / 60)
      if (i >= 60) ms.push(performance.now() - t)
    }
    console.log(JSON.stringify({ run, actors: g.actors.length, simulationMs: stats(ms) }))
  }
} else {
  const server = await createServer({
    root: process.cwd(),
    configFile: false,
    logLevel: 'error',
    server: { port: 0, host: '127.0.0.1', hmr: false },
  })
  let browser
  try {
    await server.listen()
    const args = ['--disable-gpu-vsync', '--disable-frame-rate-limit']
    if (process.argv.includes('--software')) args.push('--enable-unsafe-swiftshader')
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      args,
    })
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.setDefaultNavigationTimeout(120000)
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port)
    const runs = await page.evaluate(
      async (opts) => (await import('/scripts/port-meter.mjs')).measure(opts),
      { quality: process.argv.includes('--high') ? 'high' : 'low', walk: process.argv.includes('--walk') },
    )
    if (errors.length) throw Error(errors.join('\n'))
    runs.browser = browser.version()
    summarize(runs, process.argv.includes('--walk'))
    console.log(JSON.stringify(runs))
  } finally {
    await browser?.close()
    await server.close()
  }
}
