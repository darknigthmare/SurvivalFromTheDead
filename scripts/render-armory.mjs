// Run from the repository root with Chromium installed. The local Three.js
// workshop renders every catalogue entry once, including its stock optic.
import { mkdir, writeFile, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { gunIds } from '../src/armory.mjs'

const dir = 'src/art/armory'
await mkdir(dir, { recursive: true })
const cacheDir = await mkdtemp(join(tmpdir(), 'massilia-armory-'))
const server = await createServer({
  configFile: false,
  server: { host: '127.0.0.1', port: 0, hmr: false },
  optimizeDeps: { noDiscovery: true, include: ['three'] },
  cacheDir,
})
await server.listen()
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage'],
  })
  const page = await browser.newPage()
  await page.route('**/preview.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<style>canvas{width:640px;height:246px}</style><main></main>',
    }),
  )
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/preview.html')
  await page.evaluate(async () => {
    const { presentation } = await import('/src/workshop-art.mjs')
    const { tuned } = await import('/src/armory.mjs')
    const { surfaceMap } = await import('/src/models-surface.mjs')
    const bench = presentation()
    for (let i = 0; i < 200 && !surfaceMap().image?.width; i++)
      await new Promise((resolve) => setTimeout(resolve, 30))
    if (!surfaceMap().image?.width) throw Error('Missing material atlas')
    window.photo = async (id) => {
      const spec = tuned(id)
      bench.install(document.querySelector('main'), spec)
      bench.draw(1.77, 0.135, 0.965)
      return new Promise((resolve) =>
        requestAnimationFrame(() => {
          const pixels = bench.canvas.toDataURL('image/webp', 0.94)
          resolve(pixels)
        }),
      )
    }
  })
  // Des noms en argument limitent le rendu aux seules armes modifiées.
  const chosen = process.argv.slice(2)
  for (const id of gunIds.filter((id) => !chosen.length || chosen.includes(id))) {
    const uri = await page.evaluate((id) => window.photo(id), id)
    const data = Buffer.from(uri.split(',')[1], 'base64')
    if (!uri.startsWith('data:image/webp') || data.length < 1400) throw Error('Empty frame ' + id)
    await writeFile(join(dir, id + '.webp'), data)
    console.log(id, data.length)
  }
} finally {
  await browser?.close()
  await server.close()
}
