import * as T from 'three'
import { $ } from './brand.mjs'
import { createRefuge, visitStep } from './refuge.mjs'
import { createWorld } from './world.mjs'
import { createActor, createWeapon, createCrate } from './models.mjs'
import { Controls } from './input.mjs'
import { Effects } from './effects.mjs'
import { HUD } from './hud.mjs'
import { step } from './simulation.mjs'
import { clear, clamp } from './sim-space.mjs'

const tick = 1 / 60

export class GameClient {
  constructor(settings, sound, pause, finish, station) {
    this.station = station
    this.settings = settings
    this.sound = sound
    this.finish = finish
    const canvas = $('#view')
    this.renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
    this.renderer.autoClear = false
    const gl = this.renderer.getContext(),
      info = gl.getExtension('WEBGL_debug_renderer_info')
    const software = info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
    this.scale = software ? 0.55 : 1
    this.controls = new Controls(canvas, settings, pause)
    this.scene = new T.Scene()
    this.effects = new Effects(this.scene)
    this.camera = new T.PerspectiveCamera(72, 1, 0.025, 550)
    this.gunScene = new T.Scene()
    this.gunCamera = new T.PerspectiveCamera(72, 1, 0.025, 5)
    const sun = new T.DirectionalLight(0xffdcb9, 2.4)
    sun.position.set(-1, 4, 1)
    this.gunScene.add(new T.HemisphereLight(0xe4eeff, 0xa59486, 1.9), sun)
    this.models = new Map()
    this.guns = {}
    this.frame = this.frame.bind(this)
  }
  start(g) {
    this.stop()
    const night = g.mode === 'horde'
    const visit = g.phase === 'refuge'
    if (!this.world || this.night !== night || this.visit !== visit) {
      this.world?.dispose()
      this.world = visit ? createRefuge(this.scene) : createWorld(this.scene, { night })
      this.visit = visit
      this.night = night
    }
    this.effects.reset()
    this.game = g
    this.hud = new HUD($('#hud'), this.settings, this.controls.mobile)
    this.gun = this.guns[g.weapon] ??= createWeapon(g.weapon)
    this.gunScene.add(this.gun)
    this.controls.player = g.player
    this.accumulator = 0
    this.smooth = 0
    this.sampleWindow = 0
    this.render()
    this.resume()
  }
  stop() {
    this.pause()
    for (const obj of this.models.values()) this.remove(obj)
    this.models.clear()
    this.gun?.removeFromParent()
    this.game = null
  }
  remove(obj) {
    obj.removeFromParent()
    obj.userData.dispose?.()
  }
  pause() {
    cancelAnimationFrame(this.handle)
    this.controls.clear()
  }
  resume() {
    this.controls.active = true
    this.controls.lock()
    this.last = performance.now()
    this.handle = requestAnimationFrame(this.frame)
  }
  frame(now) {
    if (!this.controls.active) return
    const elapsed = clamp((now - this.last) * 0.001, 0, 0.2)
    this.last = now
    this.accumulator += elapsed
    const g = this.game
    while (this.accumulator >= tick) {
      const simulate = this.visit ? visitStep : step
      simulate(g, this.controls.sample(), tick)
      this.accumulator -= tick
      for (const e of g.events) {
        if (e.type === 'station') {
          g.events.length = 0
          this.pause()
          return this.station(e.page)
        }
        if (e.type === 'hit') this.effects.hit(e, g.time)
        this.sound.fx(e.type, e, g)
        this.hud.event(e, g.time)
      }
      g.events.length = 0
      if (g.outcome) return this.finish()
    }
    this.sound.update(g)
    this.adapt(elapsed)
    this.render()
    this.handle = requestAnimationFrame(this.frame)
  }
  // The HUD is always full resolution. Only the 3D framebuffer scales.
  adapt(dt) {
    if (this.settings.quality !== 'auto') return
    this.smooth += dt
    if (++this.sampleWindow < 60) return
    const mean = this.smooth / this.sampleWindow
    if (mean > 1 / 40) this.scale = Math.max(0.5, this.scale - 0.12)
    if (mean < 1 / 54) this.scale = Math.min(1, this.scale + 0.08)
    this.sampleWindow = this.smooth = 0
  }
  render() {
    const { scene, camera, renderer, game: g, settings: s } = this,
      p = g.player
    const aspect = innerWidth / innerHeight
    const scale =
      s.quality === 'low' ? 0.55 : s.quality === 'high' ? Math.min(devicePixelRatio, 1.6) : this.scale
    const w = Math.round(scale * innerWidth),
      h = Math.round(scale * innerHeight)
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false)
    this.world.update(g.time, g.phase, g.extraction)
    this.effects.update(g, this.sound)
    camera.aspect = this.gunCamera.aspect = aspect
    camera.fov = s.fov - p.aim * 22 + (s.motion ? p.sprint * 4 : 0)
    camera.updateProjectionMatrix()
    this.gunCamera.updateProjectionMatrix()
    const bob = s.motion ? Math.sin(g.time * 14) * 0.005 * p.speed * (1 - p.aim) : 0
    camera.position.set(p.x, p.y + 1.6 + bob, p.z)
    camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
    let showSelf = s.third && g.phase === 'ground' && p.aim < 0.15
    if (showSelf) {
      const eye = camera.position.clone()
      camera.translateZ(2.35)
      camera.translateX(0.59)
      camera.translateY(0.39)
      if (camera.position.y < 0.3 || !clear(eye, camera.position, eye.y, camera.position.y, 0.25)) {
        camera.position.copy(eye)
        showSelf = false
      } else camera.lookAt(new T.Vector3(0, 0, -12).applyEuler(camera.rotation).add(eye))
    }
    const active = new Set()
    const update = (body, model, playable = false) => {
      active.add(body)
      model.position.set(body.x, body.y || 0, body.z)
      model.rotation.y = body.yaw || 0
      model.userData.animate({
        time: g.time,
        speed: body.speed,
        attack: playable ? p.recoil : body.attack,
        hit: body.hit,
        dead: body.dead,
      })
    }
    for (const actor of g.actors) {
      if (!this.models.has(actor)) {
        const mesh = createActor(actor.kind, actor.id)
        scene.add(mesh)
        this.models.set(actor, mesh)
      }
      update(actor, this.models.get(actor))
    }
    for (const crate of g.crates) {
      if (!this.models.has(crate)) {
        const mesh = createCrate(crate.kind)
        scene.add(mesh)
        this.models.set(crate, mesh)
      }
      update(crate, this.models.get(crate))
    }
    if (s.third && !this.visit) {
      if (!this.models.has(p)) {
        const mesh = createActor('player', 0)
        scene.add(mesh)
        this.models.set(p, mesh)
      }
      update(p, this.models.get(p), true)
      this.models.get(p).visible = showSelf
    }
    for (const [body, obj] of this.models) {
      if (!active.has(body)) {
        this.remove(obj)
        this.models.delete(body)
      }
    }
    renderer.clear()
    renderer.render(scene, camera)
    if (!showSelf && g.phase !== 'drop') {
      this.gun.userData.animate({ ...p, time: g.time, aspect, speed: s.motion ? p.speed : 0 })
      renderer.clearDepth()
      renderer.render(this.gunScene, this.gunCamera)
    }
    this.hud.draw(g, camera, showSelf)
  }
}
