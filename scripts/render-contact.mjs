// Vignettes des armes blanches et des grenades, rendues depuis les modèles du
// jeu. À lancer à la racine du dépôt après toute retouche de leur géométrie.
import { mkdir, writeFile, mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { bladeIds } from '../src/blade-catalog.mjs'
import { grenadeIds } from '../src/throwable-catalog.mjs'

const dir = 'src/art/contact'
await mkdir(dir, { recursive: true })
const server = await createServer({
  configFile: false,
  server: { host: '127.0.0.1', port: 0, hmr: false },
  optimizeDeps: { noDiscovery: true, include: ['three'] },
  cacheDir: await mkdtemp(join(tmpdir(), 'massilia-contact-')),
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
    route.fulfill({ contentType: 'text/html', body: '<main></main>' }),
  )
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/preview.html')
  await page.evaluate(async () => {
    const { contactStudio } = await import('/src/contact-studio.mjs')
    const studio = contactStudio(640, 320)
    window.photo = (kind, id) => studio.photo(kind, id)
  })
  for (const [kind, ids] of [
    ['blade', bladeIds],
    ['throw', grenadeIds],
  ])
    for (const id of ids) {
      const uri = await page.evaluate(([kind, id]) => window.photo(kind, id), [kind, id])
      const data = Buffer.from(uri.split(',')[1], 'base64')
      if (!uri.startsWith('data:image/webp') || data.length < 1400) throw Error('Image vide ' + id)
      await writeFile(join(dir, id + '.webp'), data)
      console.log(id, data.length)
    }
} finally {
  await browser?.close()
  await server.close()
}
