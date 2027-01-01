import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { chromium } from 'playwright-core'

// Both distributions must work without the checkout, a CDN or Vite.
const web = process.argv.includes('--web')
const root = new URL(web ? '../dist-web/' : '../dist/', import.meta.url)
const files = new Map([['/', await readFile(new URL('index.html', root))]])
const types = {
  js: 'text/javascript',
  css: 'text/css',
  woff2: 'font/woff2',
  webp: 'image/webp',
  jpg: 'image/jpeg',
  glb: 'model/gltf-binary',
}
if (web) {
  for (const file of await readdir(new URL('assets/', root))) {
    files.set('/assets/' + file, await readFile(new URL('assets/' + file, root)))
  }
}
const server = createServer((req, res) => {
  const data = files.get(req.url)
  if (!data) return res.writeHead(404).end()
  res.writeHead(200, {
    'Content-Type': req.url === '/' ? 'text/html; charset=utf-8' : types[req.url.split('.').pop()],
  })
  res.end(data)
}).listen(0, '127.0.0.1')
await once(server, 'listening')
const url = `http://127.0.0.1:${server.address().port}/`
let browser
const errors = []
async function open(options) {
  const page = await browser.newPage(options)
  page.setDefaultTimeout(60000)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text().slice(0, 800))
  })
  await page.route('**/*', (route) => {
    const target = route.request().url()
    if ((target.startsWith(url) && files.has(new URL(target).pathname)) || target.startsWith('data:'))
      return route.continue()
    errors.push(target)
    return route.abort()
  })
  // Read the same prompts the player sees, without importing test hooks into the game.
  await page.addInitScript(() => {
    Date.now = () => 1700000000000
    const ctx = CanvasRenderingContext2D.prototype
    const { fillText, clearRect } = ctx
    window.lines = []
    ctx.clearRect = function (...args) {
      if (this.canvas.id === 'hud') window.lines = []
      return clearRect.apply(this, args)
    }
    ctx.fillText = function (text, ...args) {
      if (this.canvas.id === 'hud') window.lines.push(String(text))
      return fillText.call(this, text, ...args)
    }
  })
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  return page
}

async function workshop() {
  const page = await open({ viewport: { width: 960, height: 540 } })
  const click = (name) => page.locator(`[data-action="${name}"]:visible`).last().click()
  await click('base')
  await click('construction')
  const garage = page.locator('[data-action="buildbase-garage"]')
  assert.equal(await garage.isDisabled(), true)
  await click('buildbase-power')
  await click('buildbase-garage')
  await page.reload()
  await click('base')
  await click('construction')
  await garage.filter({ hasText: 'En service' }).waitFor()
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('sftd.profile.v1')))
  assert.equal(profile.credits, 50)
  assert.equal(profile.base.garage, true)
  assert.equal(profile.base.power, 1)
  await click('base')
  await click('recruit')
  await click('request-mechanic')
  await page.locator('[data-action="request-mechanic"]').filter({ hasText: 'Mission active' }).waitFor()
  await click('base')
  await click('watchInfo')
  await click('defend')
  await page.waitForFunction(() => window.lines.some((l) => l.includes('VEILLE DE NUIT')))
  await page.waitForFunction(() => window.lines.some((l) => l.includes('GRILLE')))
  console.log('OK · Mission de recrutement et défense nocturne du refuge')
  await page.close()
  console.log('OK · Énergie, atelier, crédits et sauvegarde des constructions')
}

async function sortie() {
  const page = await open({ viewport: { width: 960, height: 540 } })
  const click = (name) => page.click(`[data-action="${name}"]:visible`)
  const until = (prompt) => page.waitForFunction((t) => window.lines.some((l) => l.includes(t)), prompt)
  const key = (k) => page.keyboard.press(k)
  const dialog = page.locator('dialog')
  await click('modes')
  await click('jumpstyle-express')
  await click('close')
  await click('arsenal')
  await click('rack-pdw')
  await click('gun-smg')
  await click('close')
  await click('base')
  await click('buy-vest')
  await click('buy-kit')
  await click('visit')
  await until('REFUGE')
  await page.mouse.click(480, 270)
  await key('p')
  await click('home')
  await click('deploy')
  await page.waitForFunction(() => window.lines.includes('AC-130J'), null, { timeout: 90000 })
  await key('p')
  await key('p')
  await dialog.waitFor({ state: 'hidden' })
  console.log('OK · Retour du refuge et déploiement')
  await page.keyboard.down('w')
  await until('Prendre')
  await key('e')
  await until('Sauter en parachute')
  await page.keyboard.up('w')
  await key('Space')
  await until('Parachute')
  await until('Rejoignez une balise')
  await key('b')
  await dialog.waitFor()
  await key('b')
  await key('v')
  await key('t')
  await page.keyboard.down('w')
  await page.keyboard.down('Shift')
  for (const prompt of ['Récupérer', 'Prendre les munitions', 'Ouvrir']) {
    await until(prompt)
    await key('e')
  }
  await until('Appeler')
  await page.keyboard.up('w')
  await page.keyboard.up('Shift')
  await key('e')
  await until('Tenez la zone')
  // A real diversion keeps the reinforcements off the beacon while the
  // player treats bites. No changes to the game clock or enemy damage.
  await key('g')
  await until('LEURRE   ')
  console.log('OK · Collecte, appel des secours et diversion')
  const deadline = Date.now() + 60000
  while (!(await dialog.isVisible()) && Date.now() < deadline) {
    if (await page.evaluate(() => window.lines.some((l) => l.startsWith('+ ') && parseInt(l.slice(2)) < 65)))
      await key('h')
    await page.waitForTimeout(120)
  }
  assert.equal((await page.locator('#panelTitle').innerText()).toLowerCase(), 'extraction réussie')
  await click('home')
  await page.reload()
  const profile = await page.evaluate(() => JSON.parse(localStorage.getItem('sftd.profile.v1')))
  assert.equal(profile.evacs, 1)
  assert.equal(profile.weapon, 'smg')
  assert.ok(profile.loot > 0)
  assert.equal(profile.credits, 250 - 80 - 60 + profile.loot + 50)
  await click('base')
  await click('archives')
  assert.equal(await dialog.getByText('Bande chiffrée').count(), 3)
  await click('close')
  await click('equip')
  await click('close')
  await click('contracts')
  await click('claim-1')
  await click('close')
  await click('modes')
  await click('mode-signal')
  await page.locator('#lobby .mode-name').getByText('Opération', { exact: false }).waitFor()
  await click('modes')
  await click('mode-horde')
  await click('deploy')
  await page.waitForFunction(() => window.lines.includes('AC-130J'), null, { timeout: 90000 })
  await page.keyboard.down('w')
  await until('Sauter en parachute')
  await page.keyboard.up('w')
  await key('Space')
  await until('Infectés abattus')
  await page.close()
  console.log('OK · Refuge, avion, butin, extraction, sauvegarde, contrat et redéploiement de nuit')
}

async function halo() {
  const page = await open({ viewport: { width: 800, height: 450 } })
  const until = (prompt) =>
    page.waitForFunction((part) => window.lines.some((line) => line.includes(part)), prompt, {
      timeout: 150000,
    })
  // Profil vierge, interface réelle et horloge du client. L'ouverture
  // automatique ou le choix Express ne valident pas ce parcours.
  await page.click('#deploy')
  await until('NEX-13    /    APPROCHE')
  await page.keyboard.press('Space')
  await page.waitForFunction(() => window.lines.includes('AC-130J'), null, { timeout: 90000 })
  await page.keyboard.down('w')
  await until('Sauter en parachute')
  await page.keyboard.up('w')
  await page.keyboard.press('Space')
  await until('Ouvrir le parachute')
  console.log('OK · Cinématique, passage direct à la soute et chute HALO')
  await page.keyboard.press('v')
  await page.keyboard.press('Space')
  await until('Ouverture manuelle')
  await page.keyboard.press('v')
  await until('Rejoignez une balise')
  console.log('OK · Changement de caméra, ouverture manuelle et arrivée sur le port')
  await page.close()
}

async function earth() {
  const page = await open({ viewport: { width: 1180, height: 760 } })
  const click = (name) => page.locator(`[data-action="${name}"]:visible`).last().click()
  await click('base')
  await click('journal')
  await page.getByRole('heading', { name: 'Le vol fantôme' }).waitFor()
  await click('base')
  await click('close')
  await page.click('#select-mode')
  await click('jumpstyle-express')
  await click('mode-earth')
  await page.focus('#globe')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await page.locator('[data-geo]').count(), 4)
  const downloaded = page.waitForEvent('download')
  await page.click('#database')
  const data = JSON.parse(await readFile(await (await downloaded).path(), 'utf8'))
  assert.ok(data.cities.nyc.houses.length > 1000)
  await page.click('[data-geo=berlin]')
  await click('sector-berlin')
  await page.reload()
  await page.locator('#select-mode').filter({ hasText: 'Berlin' }).waitFor()
  await click('deploy')
  const until = (t) => page.waitForFunction((t) => window.lines.some((l) => l.includes(t)), t)
  await page.waitForFunction(() => window.lines.includes('AC-130J'), null, { timeout: 90000 })
  await page.keyboard.down('w')
  await until('Sauter en parachute')
  await page.keyboard.up('w')
  await page.keyboard.press('Space')
  await until('0/3')
  await page.keyboard.press('m')
  await page.waitForSelector('#tactical')
  const chart = page.locator('.survey-controls')
  const box = await page.locator('#tactical').boundingBox()
  await page.mouse.click(box.x + box.width * 0.62, box.y + box.height * 0.52)
  await chart.getByText('Rue accessible', { exact: false }).waitFor()
  const [lat, lon] = await chart.locator('input').all()
  const x = await lat.inputValue(),
    y = await lon.inputValue()
  if (!x.startsWith('52.') || !y.startsWith('13.')) throw Error('Inversion des axes à Berlin')
  await lat.fill('90')
  await chart.getByText('Viser').click()
  await chart.getByText('hors du secteur', { exact: false }).waitFor()
  await chart.getByText('Effacer').click()
  if (await lon.inputValue()) throw Error('Effacement incomplet')
  await lat.fill(x)
  await lon.fill(y)
  await lon.press('Enter')
  await chart.getByText('Rue accessible', { exact: false }).waitFor()
  if (process.env.SHOT_DIR) await page.screenshot({ path: process.env.SHOT_DIR + '/gps.jpg', quality: 94 })
  await page.close()
  console.log('OK · Carrières, globe, export ODbL, première rue, repère WGS84 et carte de Berlin')
}
async function terminal() {
  const page = await open({ viewport: { width: 1024, height: 576 } })
  const until = (text) =>
    page.waitForFunction((t) => window.lines.some((v) => v.includes(t)), text, { timeout: 120000 })
  const click = (name) => page.click('[data-action="' + name + '"]:visible')
  const key = (k) => page.keyboard.press(k)
  await click('modes')
  await click('jumpstyle-express')
  await click('mode-tokyo')
  await click('deploy')
  await page.waitForFunction(() => window.lines.includes('AC-130J'), null, { timeout: 90000 })
  await key('i')
  await until('Rabattre')
  await key('i')
  await until('Radio derrière')
  await page.keyboard.down('w')
  await until('Sauter en parachute')
  await page.keyboard.up('w')
  await key('Space')
  await until('Interphone')
  await key('l')
  await until('Profil bas')
  await page.keyboard.down('o')
  await until('ÉCOUTE')
  await page.keyboard.up('o')
  await key('l')
  await page.keyboard.down('w')
  await until('Décrocher')
  await page.keyboard.up('w')
  await key('e')
  await until('G diesel')
  await key('i')
  await until('Changer de balise')
  await key('e')
  await until('Groupe diesel')
  await key('e')
  await until('F · Clinique')
  await key('i')
  await until('F · Clinique')
  await key('m')
  await page.waitForSelector('dialog.field-kit #tactical')
  await key('m')
  await key('b')
  await page.waitForSelector('dialog.field-kit [data-action=antidote]')
  await page.close()
  console.log('OK · GPS en vol, saut, interphone, guidage alternatif, carte et sac')
}
async function mobile() {
  const page = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const tap = (selector) => page.tap(selector)
  await tap('#deploy')
  await tap('#pause')
  await page.waitForSelector('dialog[open]')
  await page.setViewportSize({ width: 844, height: 390 })
  await tap('[data-action=resume]')
  await tap('[data-control=fire]')
  await tap('[data-control=torch]')
  await tap('[data-control=map]')
  await page.waitForSelector('#tactical')
  await tap('.dismiss')
  await tap('[data-control=bag]')
  for (const action of ['resume', 'pause', 'abort', 'leave', 'home']) {
    await tap(`[data-action="${action}"]:visible`)
  }
  await page.waitForSelector('#deploy')
  await page.close()
  console.log('OK · Émulation tactile, rotation, carte, sac, pause et abandon')
}

try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  })
  if (process.argv.includes('--field')) await terminal()
  else if (process.argv.includes('--earth')) await earth()
  else if (process.argv.includes('--halo')) await halo()
  else {
    await workshop()
    await sortie()
    await mobile()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  server.close()
}
