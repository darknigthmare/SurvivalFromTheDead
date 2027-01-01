import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import { writeFile } from 'node:fs/promises'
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
  for (const quality of process.argv.includes('--high-only')?['high']:['low','high']) {
    const page = await browser.newPage({ viewport: { width: 832, height: 468 } })
    page.on('pageerror', (e) => issues.push(String(e)))
    page.on('console', (m) => {
      if (m.type() === 'error') issues.push(m.text())
    })
    page.setDefaultNavigationTimeout(120000)
    await page.goto('http://127.0.0.1:' + server.httpServer.address().port)
    const result = await page.evaluate(async (quality) => {
      const { GameClient, profile, preparePort, prepareWreck, prepareFleet, prepareMetro, fieldHooks } =
        await import('/scripts/measure-client.mjs')
      const { createGame, deploy, land } = await import('/src/simulation.mjs')
      const { spawn, wound } = await import('/src/sim-actors.mjs')
      await Promise.all([preparePort(), prepareWreck(), prepareFleet(), prepareMetro()])
      const settings = profile().settings
      Object.assign(settings, { quality, motion: true, fov: 66, diegetic: true })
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
      engine.start(g)
      const gl = engine.renderer.getContext()
      const frame = document.createElement('canvas')
      frame.width = innerWidth
      frame.height = innerHeight
      const draw = frame.getContext('2d')
      const grab = () => {
        engine.render()
        if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR)
          throw Error('Contexte ou programme indisponible')
        draw.drawImage(gl.canvas, 0, 0, frame.width, frame.height)
        draw.drawImage(document.querySelector('#hud'), 0, 0, frame.width, frame.height)
        return frame.toDataURL('image/jpeg', 0.93)
      }
      const cabin = grab()
      const fog = () => !!engine.photo.material.uniforms.mist.value
      const cabinMist = fog()
      const fibre = engine.gun.getObjectByName('support-hand').material.normalMap?.name
      const size = engine.photo.air?.target.width
      settings.volumetric = false
      const direct = quality === 'high' ? grab() : cabin
      const manualOff = !fog()
      settings.volumetric = true
      const sky = engine.scene.getObjectByName('Cumulus maritimes')
      const sea = engine.scene.getObjectByName('Houle côtière')
      const channels = new Set()
      engine.scene.traverse((part) => {
        const m = part.material
        if (m?.normalMap && m.aoMap && m.aoMap === m.metalnessMap && m.aoMap === m.roughnessMap)
          channels.add(m.normalMap.name.split(' · ')[0])
      })
      engine.stop()
      deploy(g)
      land(g)
      g.actors = []
      g.time = 4
      Object.assign(g.player, { x: 23.5, z: -89.5, yaw: 0.65, pitch: -0.164 })
      engine.start(g)
      const water = grab()
      const reflect = engine.photo.material.uniforms.port.value
      const time = sea?.material.uniforms.t.value
      settings.motion = false
      engine.render()
      const still = sea?.material.uniforms.t.value
      settings.motion = true
      g.weather = { rain: 0.88, flash: 0 }
      engine.controls.torch = true
      const rain = grab()
      const shadow = !!engine.photo.air?.uniforms.solar.value
      const drops = engine.photo.air?.uniforms.volume.value.x
      const fogTime = engine.photo.air?.uniforms.waterTime.value
      const cabinChanged = direct !== cabin
      const beam = engine.photo.material.uniforms.beam.value.w
      engine.controls.torch = false
      g.weather.rain = 0
      Object.assign(g.player, { x: 0, z: 0, pitch: -0.14, yaw: 0 })
      const a = spawn(g, 'armored', { x: 0, z: -1.84 })
      a.yaw = Math.PI
      const old = a.hp
      // Warm the atlas, pose and skeleton; compare the same frozen scene.
      grab()
      const clear = grab()
      for (const [x, y] of [
        [-0.08, 1.3],
        [0.03, 1.21],
        [0.045, 1.37],
        [0.02, 1.733],
      ])
        wound(g, g.player, a, 100, false, { x, y, z: a.z })
      g.events.length = 0
      const dents = grab()
      const photos = { cabin, water, rain, dents }
      let districts
      if (quality === 'high') {
        photos.clear = direct
        const { prepareParis } = await import('/src/paris-art.mjs')
        await prepareParis()
        const observe = (mode) => {
          engine.stop()
          const game = createGame({
            mode,
            seed: 543,
            cinema: false,
            halo: false,
            hooks: fieldHooks(profile().base),
          })
          deploy(game)
          land(game)
          game.actors = []
          game.time = 5
          engine.start(game)
          return game
        }
        const check = () => [
          fog(),
          engine.photo.material.uniforms.port.value,
          engine.photo.material.uniforms.wetness.value,
        ]
        const paris = observe('paris')
        Object.assign(paris.player, { x: 0, z: 53, pitch: -0.066, yaw: 0.031 })
        photos.paris = grab()
        districts = [check()]
        paris.paris.river = true
        Object.assign(paris.player, { x: 46, z: 46, yaw: 0.45, pitch: -0.14 })
        photos.seine = grab()
        districts.push(check())
        paris.paris.river = false
        paris.paris.below = true
        grab()
        districts.push(check())
        const tokyo = observe('tokyo')
        Object.assign(tokyo.player, { pitch: -0.1 })
        photos.tokyo = grab()
        districts.push(check())
      }
      return {
        cabinMist,
        manualOff,
        fibre,
        size,
        shadow,
        drops,
        fogTime,
        cabinChanged,
        districts,
        detailed: !!sky?.material.uniforms.cellNoise.value?.isData3DTexture,
        waves: !!sea,
        channels: [...channels],
        time,
        still,
        reflect,
        beam,
        hp: a.hp - old,
        marks: a.scars?.length,
        changed: clear !== dents,
        photos,
      }
    }, quality)
    assert.deepEqual(issues, [])
    const { photos, ...checks } = result
    const high = quality === 'high'
    assert.equal(checks.detailed, high)
    assert.equal(checks.waves, high)
    assert.equal(checks.reflect, high)
    assert.equal(checks.hp, 0)
    assert.equal(checks.marks, 4)
    assert.ok(checks.changed && photos.water !== photos.rain)
    assert.equal(checks.cabinMist, high)
    assert.equal(checks.manualOff, true)
    assert.match(checks.fibre, /Fabric Pattern 07/)
    if (high) {
      assert.equal(checks.size, 416)
      assert.ok(checks.shadow && checks.cabinChanged && checks.drops > 0.007 && checks.fogTime === 4)
      for (const i of [0, 1, 3]) {
        const [fog, reflect, rain] = checks.districts[i]
        assert.ok(fog && reflect && rain > 0)
      }
      assert.deepEqual(checks.districts[2], [false, false, 0])
      assert.ok(checks.time > 0 && checks.still === 0 && checks.beam > 0)
      for (const m of ['road', 'steel', 'deck', 'fabric', 'facade']) assert.ok(checks.channels.includes(m), m)
    }
    if (process.env.SHOT_DIR)
      for (const [label, photo] of Object.entries(photos))
        await writeFile(
          join(process.env.SHOT_DIR, quality + '-' + label + '.jpg'),
          Buffer.from(photo.split(',')[1], 'base64'),
        )
    console.log(quality, checks)
    await page.close()
  }
} finally {
  await browser?.close()
  await server.close()
}
