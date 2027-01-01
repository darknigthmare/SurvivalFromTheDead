// Headless gameplay/AI or repeatable Chromium render. To measure a local
// GPU, use --render on a desktop with CHROMIUM_PATH set. Report renderer.
import { createGame, deploy, land } from '../src/simulation.mjs'
import { spawn, updateActors } from '../src/sim-actors.mjs'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
function population(g, add) {
  g.actors.length = 0
  g.horde = 0
  const types = ['walker', 'armored', 'runner', 'screamer', 'climber', 'nocturnal', 'brute', 'sleeper']
  Object.assign(g.player, { x: 0, z: 0, pitch: -0.08, yaw: 0, armor: 0 })
  g.player.hp = 1e7
  for (let i = 0; i < 112; i++) {
    const a = add(g, types[i % 8], { x: ((i % 4) - 1.5) * 0.995, z: -3 - Math.floor(i / 4) * 1.02 })
    Object.assign(a, { yaw: Math.PI, enlisted: true })
  }
}
function stats(samples) {
  const n = samples.length,
    ms = samples.slice().sort((a, b) => a - b)
  const round = (x) => Number(x.toFixed(3))
  return {
    n,
    mean: round(ms.reduce((a, b) => a + b) / n),
    median: round(ms[Math.floor(n / 2)]),
    p99: round(ms[Math.ceil(0.99 * n) - 1]),
    p95: round(ms[Math.ceil(0.95 * n) - 1]),
    worst: round(ms.at(-1)),
  }
}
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
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port)
    await page.addScriptTag({ content: population.toString() })
    const runs = await page.evaluate(
      async ({ quality, walk }) => {
        const loadStart = performance.now()
        const { GameClient, profile, preparePort, prepareWreck, prepareFleet, prepareMetro, fieldHooks } =
          await import('/scripts/measure-client.mjs')
        const { createGame, deploy, land } = await import('/src/simulation.mjs')
        const { spawn } = await import('/src/sim-actors.mjs')
        await Promise.all([preparePort(), prepareWreck(), prepareFleet(), prepareMetro()])
        const s = profile().settings
        s.quality = quality
        const engine = new GameClient(
          s,
          { fx() {}, update() {} },
          () => {},
          () => {},
        )
        engine.resume = () => {}
        const g = createGame({
          mode: 'classic',
          seed: 543,
          actorBudget: 112,
          hooks: fieldHooks(profile().base),
        })
        deploy(g)
        land(g)
        window.population(g, spawn)
        if (walk) g.actors.length = 0
        g.player.hp = 100
        engine.start(g)
        const gl = engine.renderer.getContext(),
          info = engine.renderer.info
        const gpu = gl.getExtension('WEBGL_debug_renderer_info')
        const renderer = gpu ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : 'anonyme'
        info.autoReset = false
        const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
        const timer = []
        const render = async (i, measured = false) => {
          if (walk) {
            // Closed 12 m tracking shot down a clear lane and back, no crowd.
            const t = (i * Math.PI * 2) / 30
            g.player.z = 3 * Math.cos(t)
            g.player.yaw = 0.75 * Math.sin(t)
            g.time += 0.1
          } else {
            g.player.yaw = 0.12 * Math.sin((i * Math.PI * 2) / 15)
            g.time += 1 / 60
          }
          info.reset()
          const start = performance.now()
          const query = ext && measured ? gl.createQuery() : null
          if (query) gl.beginQuery(ext.TIME_ELAPSED_EXT, query)
          engine.render()
          if (query) gl.endQuery(ext.TIME_ELAPSED_EXT)
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
          gl.flush()
          const cpu = performance.now() - start
          let status
          while ((status = gl.clientWaitSync(sync, 0, 0)) === gl.TIMEOUT_EXPIRED)
            await new Promise((r) => setTimeout(r, 0))
          if (status === gl.WAIT_FAILED) throw Error('Échec de mesure WebGL')
          gl.deleteSync(sync)
          const elapsed = performance.now() - start
          if (query) {
            if (
              gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE) &&
              !gl.getParameter(ext.GPU_DISJOINT_EXT)
            )
              timer.push(gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6)
            gl.deleteQuery(query)
          }
          if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('Incident WebGL')
          return [cpu, elapsed, info.render.calls, info.render.triangles]
        }
        const runs = []
        for (let i = 0; i < 5; i++) await render(i)
        const warmedMs = performance.now() - loadStart
        for (let j = 0; j < 3; j++) {
          const rows = []
          for (let i = 0; i < (walk ? 30 : 15); i++) rows.push(await render(i, true))
          runs.push(rows)
        }
        return {
          runs,
          warmedMs,
          timer,
          webgl: gl.getParameter(gl.VERSION),
          memory: { ...info.memory },
          programs: info.programs.length,
          actors: g.actors.length,
          renderer,
          quality,
          resolution: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        }
      },
      { quality: process.argv.includes('--high') ? 'high' : 'low', walk: process.argv.includes('--walk') },
    )
    if (errors.length) throw Error(errors.join('\n'))
    runs.browser = browser.version()
    const walk = process.argv.includes('--walk')
    runs.scene = walk ? 'port-track-v17' : 'port-112-v17'
    runs.software = /swiftshader|llvmpipe|software|basic render/i.test(runs.renderer)
    runs.gpuMs =
      !runs.software && runs.timer.length === (walk ? 90 : 45) && runs.timer.every((n) => n > 0)
        ? stats(runs.timer)
        : null
    delete runs.timer
    runs.runs = runs.runs.map((rows) =>
      Object.fromEntries(
        ['submitMs', 'fenceMs', 'calls', 'triangles'].map((k, i) => [k, stats(rows.map((r) => r[i]))]),
      ),
    )
    console.log(JSON.stringify(runs))
  } finally {
    await browser?.close()
    await server.close()
  }
}
