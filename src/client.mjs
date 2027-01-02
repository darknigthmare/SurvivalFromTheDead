import { floorUnder } from './earth-lofts.mjs'
import { activeCases, caseFor } from './aster-record.mjs'
import { cityBirds } from './earth-flight-art.mjs'
import {armPose, displaySlots} from './grasp.mjs'
import {wear,selfView,burdenRig} from './operator.mjs'
import { RenderBudget } from './render-budget.mjs'
import { crossingCamera, landingCamera, landingWalker } from './crossing-art.mjs'
import { displayPose } from './infected-view.mjs'
import { readField } from './field-report.mjs'
import { listenTo } from './direction-finder.mjs'
import { gripPoint, handProjection, lidTravel } from './reach-anchor.mjs'
import { shoulder } from './lean.mjs'
import { strikes } from './infected-attack.mjs'
import { advanceRide, boardCamera } from './tokyo-exit.mjs'
import { eyeLine, low } from './stance.mjs'
import { scent } from './turn.mjs'
import { focusedCase } from './search.mjs'
import { previewCase,manifest as caseManifest } from './salvage.mjs'
import { departureCamera } from './ferry-departure.mjs'
import { skydive } from './skydive-art.mjs'
import { cameraFlight } from './airframe-art.mjs'
import { kitNoor } from './alps-noor.mjs'
import { grade as alpineGround } from './alps-layout.mjs'
import { updatePost } from './outpost-art.mjs'
import { updateTrails } from './trail-art.mjs'
import { localCues } from './field-sounds.mjs'
import { citySelector } from './city-visibility.mjs'
import * as T from 'three'
import { $ } from './brand.mjs'
import { environmentMap } from './port-media.mjs'
import { Photograph } from './photography.mjs'
import { fixtures, target, visitStep } from './refuge.mjs'
import { createShelter } from './refuge-art.mjs'
import { createWorld } from './world.mjs'
import { cabinInertia } from './cabin-dynamics.mjs'
import { doorContact } from './air-contact.mjs'
import { vehicleGrip } from './vehicle-contact.mjs'
import { createActor, createWeapon, createCrate } from './models.mjs'
import { laserEnabled, laserRig } from './laser.mjs'
import { tuned, zoomFov } from './armory.mjs'
import { Controls } from './input.mjs'
import { Tracers } from './tracers.mjs'
import { Effects } from './effects.mjs'
import { bladeOf } from './blade-catalog.mjs'
import { contactFit, contactRig } from './models-contact.mjs'
import { createThrowArt, immersion } from './throw-art.mjs'
import { createLooseArt } from './loose-art.mjs'
import { drawTime } from './arms.mjs'
import { handAction, procedure } from './models-reach.mjs'
import { Receiver } from './terminal.mjs'
import { HUD } from './hud.mjs'
import { equipCourier } from './earth-signals.mjs'
import { markMedic } from './dispatch-signs.mjs'
import { interior, eyes, driverCompartment } from './vehicle-interior.mjs'
import { urbanProps } from './street-utilities-art.mjs'
import { renderFleet, chaseCamera } from './fleet-art.mjs'
import { createHazardArt } from './hazard-art.mjs'
import { hidden, qualityLevel } from './visibility.mjs'
import { createDestruction } from './destruction-art.mjs'
import { handover } from './cabin-join.mjs'
import { step } from './simulation.mjs'
import { clear, clamp } from './sim-space.mjs'
import { detail } from './smoothing.mjs'

const tick = 1 / 60
const stormTint = new T.Color(0xc3d1db)

// L'arme en main peut changer pendant la partie : arme ramassée, bretelle,
// accessoire monté à l'établi. Une seule vue par modèle reste en mémoire.
function arm(client, g, force) {
  const spec = tuned(g.weapon, client.visit && !g.range ? null : g.player.mods)
  if (!force && client.gun?.userData.spec === spec) return
  client.gun?.removeFromParent()
  const previous = client.guns[g.weapon]
  if (previous && previous.userData.spec !== spec) {
    previous.userData.dispose()
    delete client.guns[g.weapon]
  }
  client.gun = client.guns[g.weapon] ??= createWeapon(g.weapon, spec)
  client.gunScene.add(client.gun)
}
export class GameClient {
  constructor(settings, sound, pause, finish, station) {
    this.station = station
    this.settings = settings
    this.sound = sound
    this.finish = finish
    const canvas = $('#view')
    this.openPanel = pause
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: settings.quality === 'high',
      powerPreference: 'high-performance',
    })
    this.renderer.autoClear = false
    const gl = this.renderer.getContext(),
      info = gl.getExtension('WEBGL_debug_renderer_info')
    const software = info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
    this.software = !!software
    this.scale = software ? 0.5 : 1
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = software ? T.BasicShadowMap : T.PCFSoftShadowMap
    this.photo = new Photograph(this.renderer)
    if (!software) this.photo.buffer.samples = Math.min(this.renderer.capabilities.maxSamples, 4)
    this.controls = new Controls(canvas, settings, pause)
    this.scene = new T.Scene()
    this.skydive = skydive(this.scene)
    this.viewFromPlane = new T.PerspectiveCamera()
    this.probe = environmentMap()
    this.lamp = new T.SpotLight(0xfff5dc, 0, 40, 0.43, 0.83, 1.52)
    this.lamp.shadow.mapSize.set(512, 512)
    this.lamp.shadow.camera.near = 0.25
    this.lamp.shadow.normalBias = 0.018
    this.flash = new T.PointLight(0xff9842, 0, 6, 2)
    this.scene.add(this.lamp, this.lamp.target, this.flash)
    this.effects = new Effects(this.scene)
    this.camera = new T.PerspectiveCamera(72, 1, 0.025, 825)
    this.gunScene = new T.Scene()
    this.gunCamera = new T.PerspectiveCamera(72, 1, 0.025, 5)
    this.keylight = new T.DirectionalLight(0xffcf95, 2.4)
    this.fill = new T.HemisphereLight(0xe4eeff, 0xa59486, 1.55)
    this.flare = new T.PointLight(0xff964a, 0, 1.4)
    this.flare.position.set(0.1, -0.03, -0.74)
    this.gunScene.add(this.keylight, this.fill, this.flare)
    this.destruction = createDestruction(this.scene)
    this.hazards = createHazardArt(this.scene)
    this.throwables = createThrowArt(this.scene)
    this.countFrames = 0
    this.counter = document.createElement('output')
    this.counter.className = 'frame-meter'
    this.counter.hidden = true
    $('#mission').append(this.counter)
    this.selectCity = citySelector()
    this.models = new Map()
    this.guns = {}
    this.frame = this.frame.bind(this)
  }
  economyMode() {
    return this.settings.quality === 'low' || (this.software && this.settings.quality !== 'high')
  }
  start(g, torch = g.mode === 'horde') {
    this.stop()
    const night = !!(g.earth?.night ?? g.earthNight) || g.mode === 'horde' || g.mode === 'tokyo' || g.operation === 'tokyo'
    const visit = g.phase === 'refuge'
    const economy = this.economyMode()
    this.controls.torch = torch
    if (!this.world || this.night !== night || this.visit !== visit || this.economy !== economy) {
      this.world?.dispose()
      this.selectCity = citySelector()
      this.economy = economy
      detail.fine = !economy
      this.loose?.dispose()
      this.loose = null
      this.scene.environment = this.gunScene.environment = economy ? null : this.probe
      this.scene.environmentIntensity = 0.25
      this.world = visit
        ? createShelter(this.scene, fixtures, target)
        : createWorld(this.scene, { night, economy })
      this.visit = visit
      this.night = night
    }
    this.effects.reset()
    this.throwables.reset()
    this.tracers?.reset()
    this.gesture = null
    this.looting = null
    this.nextScent = 0
    this.game = g
    this.lastFilm = 0
    this.cutAt = undefined
    this.nextContact = 0
    this.docked = false
    this.hud = new HUD($('#hud'), this.settings, this.controls.mobile)
    arm(this, g, true)
    if (this.software) {
      const simplifyMaps = (part) => {
        const mat = part.material
        for (const tex of [mat?.map, mat?.bumpMap, mat?.normalMap, mat?.roughnessMap]) {
          if (tex?.anisotropy > 1) {
            tex.anisotropy = 1
            tex.needsUpdate = true
          }
        }
      }
      this.scene.traverse(simplifyMaps)
      this.gun.traverse(simplifyMaps)
    }
    this.controls.player = g.player
    if (this.controls.aid) this.controls.aid.hidden = true
    this.accumulator = 0
    this.budget = new RenderBudget()
    this.render()
    this.resume()
  }
  stop() {
    this.pause()
    for (const obj of this.models.values()) this.remove(obj)
    this.models.clear()
    this.gun?.removeFromParent()
    this.dashboard?.dispose()
    this.dashboard = null
    this.game = null
  }
  addModel(mesh) {
    mesh.traverse((part) => {
      if (!part.isMesh || part.material.transparent || part.material.isMeshBasicMaterial) return
      part.castShadow = !this.economy && !part.userData.caster
      part.receiveShadow = true
    })
    this.scene.add(mesh)
  }
  remove(obj) {
    obj.removeFromParent()
    obj.userData.dispose?.()
  }
  packWatch(output) {
    if(!output||this.game?.net||this.game?.phase!=='ground'||this.game.vehicle||this.game.crossing)return
    this.reading=output
    this.reading.textContent="FOUILLE EN DIRECT · RESTEZ À COUVERT"
    this.last=performance.now()
    this.handle=requestAnimationFrame(this.frame)
  }
  pause() {
    this.reading=null
    this.laser?.hide()
    if (this.fence) {
      this.renderer.getContext().deleteSync(this.fence)
      this.fence = null
    }
    clearInterval(this.inputTimer)
    cancelAnimationFrame(this.handle)
    this.controls.clear()
  }
  resume() {
    if(this.reading){
      this.reading=null
      cancelAnimationFrame(this.handle)
    }
    // Réinitialiser les ombres et les matériaux si le niveau change en pause.
    if (this.game && this.economy !== this.economyMode()) return this.start(this.game, this.controls.torch)
    const button = document.querySelector('[data-control=inspect]')
    if (button) button.hidden = !this.settings.diegetic
    this.controls.active = true
    this.controls.lock()
    this.last = performance.now()
    // La cadence des commandes réseau reste indépendante du rendu 3D.
    // Le lien regroupe les impulsions et limite les envois à 30 Hz.
    clearInterval(this.inputTimer)
    if (this.game?.net) {
      this.inputTimer = setInterval(() => {
        if (this.controls.active) this.game?.net?.sample(this.controls.sample())
      }, 1000 / 60)
    }
    this.handle = requestAnimationFrame(this.frame)
  }
  frame(now) {
    if (!this.controls.active&&!this.reading)return
    if(this.reading){
      const p=this.game.player
      if(!this.reading.isConnected){this.pause();return}
      this.reading.textContent='FOUILLE EN DIRECT · '+Math.ceil(p.hp)+' PV · '+Math.floor(this.game.time)+' s'
    }
    const elapsed = clamp((now - this.last) * 0.001, 0, 0.2)
    this.last = now
    this.accumulator += elapsed
    const g = this.game
    if (g.railFilm) {
      if (advanceRide(g, now, this.controls, this.sound)) return this.finish()
      this.render()
      this.handle = requestAnimationFrame(this.frame)
      return
    }
    while (this.accumulator >= tick) {
      const simulate = this.visit ? visitStep : step
      if (!g.net) simulate(g, this.reading?{crouch:true}:this.controls.sample(), tick)
      this.accumulator -= tick
      localCues(this, g)
      for (const e of g.events) {
        if (e.type === 'station') {
          g.events.length = 0
          this.pause()
          return this.station(e.page)
        }
        if (e.type === 'workbench' && (e.slot == null || e.slot === g.player.slot)) {
          g.events.length = 0
          return this.openPanel('bag')
        }
        if (
          (e.type === 'loot' || (e.type === 'heal' && !e.completed) || e.type === 'build') &&
          (e.slot == null || e.slot === g.player.slot)
        ) {
          if (e.type === 'loot' && e.crate) this.looting = { time: g.time, phase: g.phase }
          const medical = e.type === 'heal' && !/Ration|Eau/.test(e.text ?? '')
          this.gesture = {
            crate: e.crate, parcel:e.parcel,
            start: g.time,
            phase: g.phase,
            medical,
            duration: e.parcel ? 1.334 : medical ? 1.06 : 0.68,
          }
        }
        if(e.shutter && e.shutter.slot===g.player.slot)this.gesture={...e,start:g.time,phase:g.phase,duration:.713}
        if (e.path && (e.type === 'shot' || e.type === 'allyShot' || e.type === 'enemyShot')) {
          this.tracers ??= new Tracers(this.scene)
          this.tracers.enqueue(e, g.phase, g.time)
          this.effects.strike(e, g.time, this.settings.flashes)
        }
        if (e.type === 'hit' || e.type === 'sever')
          this.effects.hit(e, g.time, g, this.settings.gore !== false)
        this.throwables.event(e, g.time)
        if (e.type === 'bladeHit' && e.hard) this.effects.hit({ ...e, plated: true }, g.time)
        this.sound.fx(e.type, e, g)
        this.hud.event(e, g.time, g)
      }
      g.events.length = 0
      if (
        g.outcome === 'extracted' &&
        g.tokyo &&
        !g.tokyo.journey &&
        this.settings.motion &&
        !document.hidden
      ) {
        const { x, z, yaw } = g.player
        g.railFilm = { start: now, time: 0, x, z, yaw }
        g.prompt = null
        break
      }
      if (g.outcome) return this.finish()
    }
    if (g.turned && this.settings.diegetic && g.time >= this.nextScent) {
      const prey = scent(g)
      if (prey) this.sound.fx('pulse', { angle: prey.angle + g.player.yaw }, g)
      this.nextScent = g.time + (prey ? Math.min(1.4, 0.42 + prey.meters / 37) : 1)
    }
    this.sound.update(g)
    // Sur un pilote logiciel, soumettre plusieurs images en retard peut
    // bloquer jusqu’aux événements clavier et aux réponses WebSocket.
    const gl = this.fence && this.renderer.getContext()
    if (!gl || gl.clientWaitSync(this.fence, 0, 0) !== gl.TIMEOUT_EXPIRED) {
      if (gl) gl.deleteSync(this.fence)
      this.fence = null
      this.adapt(elapsed)
      this.render()
    }
    this.handle = requestAnimationFrame(this.frame)
  }
  // The HUD is always full resolution. Only the 3D framebuffer scales.
  adapt(dt) {
    const ceiling = this.software ? 1 : Math.max(1, Math.min(devicePixelRatio, 1.5))
    this.scale = this.budget.sample(this.scale, dt, this.settings.quality, ceiling)
  }
  render() {
    const { scene, camera, renderer, game: g, settings: s } = this,
      p = g.player
    if (this.controls.aid) this.controls.aid.hidden = !(p.assist || p.assistTarget != null)
    // Boutons tactiles utiles seulement quand il y a de quoi s'en servir.
    const [swap, flare] = this.controls.optional ?? []
    if (swap) swap.hidden = !p.spare
    if (flare) flare.hidden = !g.raid?.bag?.items.flare
    const aspect = innerWidth / innerHeight
    const scale =
      s.quality === 'low' ? 0.55 : s.quality === 'high' ? Math.min(devicePixelRatio, 1.6) : this.scale
    const w = Math.round(scale * innerWidth),
      h = Math.round(scale * innerHeight)
    if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false)
    this.world.update(g.time, g.phase, g.extraction, g, s)
    this.effects.update(g, this.sound, s.gore !== false)
    this.destruction.update(g)
    this.hazards(g, this.economy)
    this.throwables?.update(g, { economy: this.economy, flashes: s.flashes, light: this.night ? 0.34 : g.vault || g.phase === 'metro' ? 0.5 : 1 - 0.3 * (g.weather?.rain || 0) })
    arm(this, g)
    if (!this.visit) (this.loose ??= createLooseArt(scene, this.economy)).update(g, p, h)
    updatePost(this, g)
    updateTrails(this, g)
    camera.aspect = this.gunCamera.aspect = aspect
    const gunSpec = this.gun.userData.spec
    const origin = g.phase === 'drop' && g.insert?.exit?.paths[p.slot ?? 0]
    const close = origin ? Math.max(0, 1 - g.phaseTime / 0.26) : 0
    camera.fov = zoomFov(
      s.fov,
      close ? origin.aim * close : p.aim,
      s.motion ? (close ? origin.sprint * close : p.sprint) : 0,
      gunSpec,
    )
    camera.updateProjectionMatrix()
    this.gunCamera.updateProjectionMatrix()
    const bob = s.motion ? Math.sin(g.time * 14) * 0.005 * p.speed * (1 - p.aim) : 0
    const eyePosition = shoulder(p)
    const boarding = g.tokyo?.journey?.stage === 'boarding'
    const handsBusy = boarding || g.crossing || g.drill || g.earth?.bike?.mounted || p.treatment || p.assist
    camera.position.set(eyePosition.x, p.y + eyeLine(p) + bob * (1 - low(p) * 0.63), eyePosition.z)
    camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
    if(s.motion&&p.trauma?.fracture&&p.speed>.1&&!g.vehicle&&!g.crossing){
       const limp=Math.max(0,Math.sin(g.time*6.2))**2*Math.min(1,p.speed*.36)
       camera.position.y-=.03*limp
       camera.rotation.z+=.013*limp
    }
    if (g.flight && s.motion) {
      camera.rotation.z = Math.sin(g.time * 2.13) * 0.008 + g.flight.jolt * Math.sin(g.time * 18) * 0.026
    }
    if (s.motion && p.lean) camera.rotation.z -= 0.115 * p.lean
    if (g.phase === 'plane' && s.motion) {
      const inertia = cabinInertia(g)
      camera.rotation.z += inertia.bank * 0.44
      camera.rotation.x -= inertia.pitch * 0.32
    }
    const film = g.phase === 'plane' && g.intro > 0
    if (film && s.motion) cameraFlight(g, camera)
    const transfer = handover(this,g,s,performance.now())
    this.skydive(g, camera, s, h)
    const driving = interior(g,s)
    if (driving) eyes(g,camera)
    else if (g.vehicle) chaseCamera(g, camera)
    if (g.crossing) crossingCamera(g.crossing, camera, s.motion, p.slot)
    let showSelf =
      !g.crossing &&
      !boarding &&
      !g.vehicle &&
      (s.third || g.turned) &&
      ['tokyo', 'earth', 'paris', 'alps', 'ground', 'heights', 'metro', 'bunker'].includes(g.phase) &&
      p.aim < 0.15
    if (g.railFilm) {
      boardCamera(g, camera)
      showSelf = false
    }
    if (showSelf) {
      const eye = camera.position.clone()
      camera.translateZ(2.35)
      camera.translateX(0.59)
      camera.translateY(0.39)
      const ground = g.earth
        ? (g.baseSpace.ground?.(camera.position.x, camera.position.z) ?? 0)
        : g.alps
          ? alpineGround(camera.position.z)
          : 0
      if (
        camera.position.y < ground + 0.3 ||
        !clear(eye, camera.position, eye.y, camera.position.y, 0.25, g)
      ) {
        camera.position.copy(eye)
        showSelf = false
      } else camera.lookAt(new T.Vector3(0, 0, -12).applyEuler(camera.rotation).add(eye))
    }
    if (g.earth?.bike?.mounted && !showSelf) {
      const eye = camera.position.clone()
      camera.position.x += 0.28 * Math.sin(p.yaw)
      camera.position.z += 0.28 * Math.cos(p.yaw)
      camera.position.y -= 0.105
      if (!clear(eye, camera.position, eye.y, camera.position.y, 0.12, g)) camera.position.copy(eye)
    }
    const onPier = landingCamera(g, camera, s)
    const departingFerry = onPier || departureCamera(g, camera, s)
    if (departingFerry) showSelf = false
    if (
      !this.visit &&
      !g.tokyo &&
      !g.earth &&
      !g.paris &&
      !g.alps &&
      !g.vault &&
      g.phase !== 'metro' &&
      g.phase !== 'heights'
    ) {
      const city = this.world.city
      let view = camera
      if (g.phase === 'plane' && city?.visible) {
        view = this.viewFromPlane.copy(camera, false)
        view.position.sub(city.position)
      }
      this.selectCity(scene, view, this.economy)
    }
    const nearbyLoot=previewCase(g)
    const focus =
      g.prompt?.action === 'use' && ['ground', 'plane', 'tokyo'].includes(g.phase) ? focusedCase(g) : null
    const hand = handAction(g, s, this.controls, this.gesture)
    if (hand.grabbing && !hand.medical) {
      hand.handhold = gripPoint(g, this.gesture)
      hand.gripPoint = handProjection(hand.handhold, camera, this.gunCamera)
      armPose(hand,this.gesture,camera,this.gunCamera,g)
    }
    const active = new Set()
    renderFleet(this, g, active)
    urbanProps(this,g,active)
    cityBirds(this, g, active)
    const renderNow = g.net ? performance.now() : 0
    const packed = this.economy && g.actors.length > 38
    const update = (body, model, playable = false) => {
      active.add(body)
      model.visible = true
      const sample = renderNow && strikes[body.kind] ? displayPose(body, renderNow) : null
      const shore = onPier && (playable || g.mates?.includes(body) || caseFor(g, body)) ? landingWalker(g, body) : null
      const pos = shore ?? sample ?? body
      const poseTime = sample?.time ?? g.time
      if (
        !playable &&
        !body.dead &&
        !body.rest &&
        !body.assist &&
        !body.windup &&
        !body.stagger &&
        !body.recover &&
        !body.attack &&
        !body.hit &&
        !body.parkour?.busy
      ) {
        const grade = qualityLevel(Math.hypot(body.x - p.x, body.z - p.z), this.economy, model.userData.grade)
        model.userData.grade = grade
        // Un appui articulé suit chaque image en cabine et à moyenne distance.
        // Pour les silhouettes simplifiées, décaler le corps ET la pose ensemble.
        const detailed =
          strikes[body.kind] &&
          (g.phase === 'plane' ||
            (grade < 2 && (!packed || (body.x - p.x) ** 2 + (body.z - p.z) ** 2 <= 289)))
        if (
          !detailed &&
          grade &&
          model.userData.poseTime > poseTime &&
          model.userData.poseTime - poseTime <= 0.1 &&
          (pos.x - model.position.x) ** 2 + (pos.z - model.position.z) ** 2 < 0.24 ** 2
        )
          return
        model.userData.poseTime = poseTime + (detailed ? 0 : [0, 1 / 24, 1 / 10][grade])
      }
      model.position.set(pos.x, pos.y || 0, pos.z)
      let yaw = shore?.yaw ?? (body.yaw || 0)
      if (strikes[body.kind] && !body.dead) {
        const dt = poseTime - model.userData.facedAt
        if (dt >= 0 && dt < 0.24) {
          const diff = yaw - model.rotation.y
          yaw =
            model.rotation.y +
            Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-dt * (body.windup ? 32 : 14)))
        }
        model.userData.facedAt = poseTime
      }
      model.rotation.set(0, yaw, 0)
      model.userData.animate({
        time: poseTime,
        ...(playable ? hand : body.gesture13),
        treatment: playable ? hand.treatment : s.motion && body.trauma ? procedure(body,g) : undefined,
        focused: body === focus,
        manifest: body.bag||body.rev||body===focus ? displaySlots(g,this.gesture,body,(nearbyLoot && nearbyLoot.id === body.id) ? nearbyLoot : (body.bag && body.rev && Math.hypot(body.x-p.x, body.z-p.z)<7 ? caseManifest(body):null)) : null,
        opened:
          body.bearer!=null?0:body.cash === 0 || body.rev
            ? this.gesture?.crate && this.gesture.crate.x === body.x && this.gesture.crate.z === body.z
              ? lidTravel(g.time - this.gesture.start)
              : 1
            : 0,
        crouch: low(body),
        lean: body.lean,
        crowded: packed && !!strikes[body.kind],
        distant: packed && !!strikes[body.kind] && (body.x - p.x) ** 2 + (body.z - p.z) ** 2 > 289,
        doorGrip:
          body.handle || (playable && hand.grabbing && g.flight?.crank)
            ? doorContact(g.flight, body.handle || g.flight.crank)
            : strikes[body.kind] && !body.dead && !packed
              ? vehicleGrip(g, model, body, this.models)
              : null,
        seatOrigin: body.seatOrigin,
        converted: body.converted,
        rest: body.rest,
        rise: sample?.rise ?? body.rise,
        latent: body.latent,
        alert: body.alert,
        listen: body.listen,
        fever: body.fever,
        injuries: body.injuries,
        stumble: body.stumble,
        deflect: body.deflect,
        suspicion: body.suspicion,
        tracking: body.tracking,
        ram: body.ram,
        crawl: body.crawl,
        brace: body.brace,
        assist: body.assist,
        slot: body.slot,
        windup: body.windup,
        recover: body.recover,
        stagger: body.stagger,
        crank: playable && g.earth?.bike?.mounted ? g.earth.bike.angle : null,
        speed: shore?.speed ?? body.speed,
        attack: playable ? p.recoil : body.attack,
        flashes: s.flashes,
        riding: body.ridingBike || (playable && g.vehicle?.kind === 'bike'),
        world: g,
        footfall: g.phase === 'alps' ? this.world.footfall : this.streetFeet,
        trauma: body.trauma,
        parkour: body.parkour,
        impact: body.impact,
        fall: body.fall,
        turned: body.turned,
        revival: body.revival,
        woundMask: body.opened,
        gore: s.gore !== false,
        nearby: (body.x-p.x)**2 + (body.z-p.z)**2 < (this.economy ? 10 : 16)**2,
        lost: s.gore === false ? 0 : body.lost,
        severAt: body.severAt,
        sever: body.sever,
        carryPose: shore?.carry ?? body.carryPose,
        seated: body.seated,
        litter: body.litter,
        flow: body.flow,
        wait: body.wait,
        hp: body.hp,
        pitch: body.pitch,
        ammo: body.ammo,
        melee: body.melee,
        reload:
          body.reload ??
          (body.weapon?.reloadUntil && body.weapon.reloadTime
            ? clamp(1 - (body.weapon.reloadUntil - g.time) / body.weapon.reloadTime, 0, 1)
            : 0),
        hit: body.hit,
        dead: body.dead,
        sleep: body.sleep,
        scream: body.scream,
        climb: body.climb,
        dash: body.dash,
        plates: body.plates,
        scars: body.scars,
        y: pos.y,
        vy: body.vy,
        jumpHeight:
          g.phase === 'plane'
            ? 0
            : g.phase === 'heights'
              ? (body.jumpHeight ?? 0)
              : g.phase === 'alps'
                ? Math.max(0, body.y - alpineGround(body.z))
                : g.phase === 'earth' && (g.baseSpace.ground || body.loft)
                  ? Math.max(0, body.y - floorUnder(g, body.x, body.z, body.y))
                  : body.y,
      })
    }
    const extras =
      (g.alps?.noor ? [...(g.mates ?? []), g.alps.noor] : null) ||
      (g.flight?.passengers ? [...(g.mates ?? []), ...g.flight.passengers] : null) ||
      (g.phase === 'ground' && g.sos
        ? [...(g.mates ?? []), ...activeCases(g).map(s => s.ally).filter(a => a.car == null && !a.aboard)]
        : g.mates)
    const support = g.phase === 'ground' ? g.transport?.dispatch?.people : g.phase === 'earth' && (!g.manhattan || g.manhattan.room==='street') ? g.earth?.locals : null
    const others = support ? [...(extras ?? []), ...support.filter(a=>!a.boarded&&!a.lost)] : extras
    for (const actor of others ? [...g.actors, ...others] : g.actors) {
      if (
        !showSelf && !onPier &&
        ((actor.carriedBy === p.slot && actor.carriedBy != null) ||
          (actor.slot === p.carriedBy && p.carriedBy != null))
      )
        continue
      if (g.crossing && g.mates?.includes(actor)) continue
      if (g.phase === 'drop' && actor.descent) continue
      if (actor.vehicleId != null && !actor.ridingBike) continue
      if (hidden(g, camera.position, actor, this.economy)) {
        const model = this.models.get(actor)
        if (model) {
          model.visible = false
          active.add(actor)
        }
        continue
      }
      const armed = actor.gun && !this.visit ? tuned(actor.gun, actor.mods) : undefined
      if (this.models.has(actor) && armed && this.models.get(actor).userData.armed !== armed) {
        this.remove(this.models.get(actor))
        this.models.delete(actor)
      }
      if (!this.models.has(actor)) {
        const noor = actor === g.alps?.noor
        const mesh = createActor(
          actor.turned ? 'rival' : actor.converted ? 'passenger' : actor.kind,
          noor ? 2 : actor.id,
          armed,
        )
        mesh.userData.armed = armed
        if (noor) kitNoor(mesh)
        if (actor.courier) equipCourier(mesh, actor)
        else if (actor.returned13 || support?.includes(actor)) markMedic(mesh)
        this.addModel(mesh)
        this.models.set(actor, mesh)
      }
      this.models.get(actor).userData.markMedic?.(actor)
      update(actor, this.models.get(actor))
      this.models.get(actor).userData.courierSignal?.(actor, g.time)
      if (actor.gun && actor.slot != null && !this.visit && actor.kind==='player' && Math.hypot(p.x-actor.x,p.z-actor.z)<15) {
        const mesh=this.models.get(actor)
        ;(mesh.userData.fittings??=wear(mesh))(actor,null,false,tuned(actor.gun,actor.mods),g.time)
      }
      if (actor.blade && !this.visit) {
        const mesh = this.models.get(actor)
        ;(mesh.userData.contact ??= contactFit(mesh, this.economy))(actor)
      }
    }
    for (const crate of g.crates) {
      if(!showSelf&&p.haul?.id===crate.id)continue
      if (hidden(g, camera.position, crate, this.economy, true)) {
        const mesh = this.models.get(crate)
        if (mesh) {
          mesh.visible = false
          active.add(crate)
        }
        continue
      }
      if (!this.models.has(crate)) {
        const mesh = createCrate(crate.kind)
        this.addModel(mesh)
        this.models.set(crate, mesh)
      }
      update(crate, this.models.get(crate))
    }
    const first = selfView(g,showSelf,boarding||film||departingFerry)
    if (onPier || first || ((s.third || g.turned || g.vehicle?.kind === 'bike') && !this.visit)) {
      const worn = this.models.get(p)?.userData
      if (worn && (g.turned ? !worn.turned : worn.armed !== gunSpec)) {
        this.remove(this.models.get(p))
        this.models.delete(p)
      }
      if (!this.models.has(p)) {
        const mesh = createActor(g.turned ? 'runner' : 'player', 0, gunSpec)
        mesh.userData.turned = !!g.turned
        mesh.userData.armed = gunSpec
        this.addModel(mesh)
        this.models.set(p, mesh)
      }
      update(p, this.models.get(p), true)
      if (g.vehicle?.kind === 'bike' && this.models.has(g.vehicle))
        this.models.get(p).quaternion.copy(this.models.get(g.vehicle).quaternion)
      const body=this.models.get(p)
      if(!g.turned)(body.userData.fittings??=wear(body,true))(p,g.raid?.bag,first,gunSpec,g.time)
      if (!g.turned && !this.visit) (body.userData.contact ??= contactFit(body, this.economy))(p, first)
      body.visible = first || showSelf || (onPier && body.position.distanceTo(camera.position) > 2.05) || g.vehicle?.kind === 'bike'
    }
    for (const [body, obj] of this.models) {
      if (!active.has(body)) {
        if (
          s.motion &&
          this.looting?.phase === g.phase &&
          g.time - this.looting.time < 1.6 &&
          obj.visible &&
          (body.bag||this.gesture?.crate?.id===body.id) &&
          body.kind &&
          Math.hypot(p.x - body.x, p.z - body.z) < 3.6 &&
          obj.getObjectByName('charnière')
        ) {
          obj.userData.openedAt ??= this.looting.time
          const t = g.time - obj.userData.openedAt
          if (t < 1.6) {
            obj.userData.animate({ time: g.time, opened: lidTravel(t),manifest:displaySlots(g,this.gesture,body,null) })
            obj.position.y = (body.y ?? 0) - clamp((t - 1.25) / 0.35, 0, 1) * 1.3
            continue
          }
        }
        this.remove(obj)
        this.models.delete(body)
      }
    }
    const enhanced = !this.economy
    const cabin = g.phase === 'plane'
    this.lamp.position.set(eyePosition.x, p.y + eyeLine(p) - 0.09, eyePosition.z)
    this.lamp.target.position.set(0, 0, -12).applyEuler(camera.rotation).add(this.lamp.position)
    const light = gunSpec.light
    this.lamp.angle = light.angle
    this.lamp.distance = light.distance
    this.lamp.color.setHex(light.color)
    this.lamp.intensity =
      this.controls.torch && !g.railFilm && !departingFerry && g.phase !== 'drop' ? light.intensity : 0
    this.lamp.castShadow = enhanced && !this.visit && this.lamp.intensity > 0
    this.flash.position.set(0.15, -0.12, -0.75).applyEuler(camera.rotation).add(this.lamp.position)
    const muzzle = s.flashes ? p.recoil ** 4 * gunSpec.flash : 0
    this.flash.intensity = 19 * muzzle
    let laserPoint
    const animateWeapon = () =>
      this.gun.userData.animate({
        ...p,
        ...hand,
        // Une vraie lame a son propre geste : l'arme à feu s'efface seulement.
        ...(bladeOf(p).contact ? { melee: 0 } : {}),
        flashes: s.flashes,
        time: g.time,
        aspect,
        speed: s.motion ? p.speed : 0,
        bracingSpeed: p.speed,
        survival: s.motion ? p.survival : null,
        sightScale: camera.projectionMatrix.elements[5] / this.gunCamera.projectionMatrix.elements[5],
      })
    const laserOn =
      !handsBusy && !g.railFilm && !departingFerry && laserEnabled(g, gunSpec, this.controls.active)
    const locateGun = laserOn || this.tracers?.queue.length > 0
    const mount = !locateGun ? null : showSelf ? this.models.get(p)?.getObjectByName('field-weapon') : this.gun
    if (locateGun && !showSelf) animateWeapon()
    this.tracers?.draw(g, camera, mount, showSelf ? null : this.gunCamera, w, h, s)
    if (laserOn) {
      this.laser ??= laserRig(scene)
      laserPoint = this.laser.update(g, mount, camera, showSelf ? null : this.gunCamera, scale, s)
    } else this.laser?.hide()
    if (enhanced) this.photo.expose(renderer, scene, camera, w, h, g, this.lamp, s.motion, scale >= 0.78, s.volumetric !== false)
    else {
      renderer.clear()
      renderer.render(scene, camera)
    }
    if (
      !departingFerry &&
      !g.drill &&
      !g.crossing &&
      !g.turned &&
      !boarding &&
      !g.earth?.bike?.mounted &&
      !g.railFilm &&
      (!film || transfer.lift < 1) &&
      !showSelf &&
      (!g.vehicle || p.role === 'gunner') &&
      !p.down &&
      !p.carryPose &&
      g.phase !== 'drop'
    ) {
      this.keylight.position.set(-32, 51, -167).applyQuaternion(camera.quaternion.clone().invert())
      this.keylight.color.set(g.vault ? 0xafdeea : cabin ? 0xffd0b1 : this.night ? 0xa2c8ff : 0xffd7aa)
      const rain = cabin ? 0 : g.weather?.rain || 0
      this.keylight.color.lerp(stormTint, rain)
      this.keylight.intensity = g.vault ? 1.2 : cabin ? 1.82 : this.night ? 1.25 : 3.3 - rain * 1.45
      this.fill.intensity = g.vault ? 0.86 : cabin ? 1.61 : this.night ? 1.02 : 1.55
      this.fill.groundColor.set(cabin ? 0x956960 : this.night ? 0x52667a : 0xa59486)
      this.flare.intensity = muzzle * 1.6
      this.gunScene.environmentIntensity = this.scene.environmentIntensity
      if(p.haul||this.burden)(this.burden??=burdenRig(this.gunScene))(p,g.time,s.motion)
      this.gun.visible=!p.haul
      if (!locateGun) animateWeapon()
      const away = p.melee > 0 || p.toss > 0 || this.contact
        ? (this.contact ??= contactRig(this.gunScene)).update(p, { economy: this.economy, aspect })
        : 0
      if (away) {
        this.gun.position.y -= 0.34 * away
        this.gun.position.x += 0.05 * away
        this.gun.rotation.x -= 0.55 * away
        this.gun.visible &&= away < 0.97
      }
      // Changer d'arme : elle remonte du côté de la hanche.
      const drawn = p.drawn == null ? 1 : (g.time - p.drawn) / drawTime
      if (drawn >= 0 && drawn < 1) {
        const low = (1 - drawn) ** 2 * (1 + drawn * 0.4)
        this.gun.position.y -= 0.42 * low
        this.gun.rotation.x -= 0.9 * low
        this.gun.rotation.z += 0.35 * low
      }
      renderer.clearDepth()
      renderer.render(this.gunScene, this.gunCamera)
    }
    if (driving) (this.dashboard ??= driverCompartment()).draw(this,g)
    if (this.software && g.net) {
      const gl = renderer.getContext()
      this.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      gl.flush()
    }
    this.hud.fogged = immersion(g, camera.position)
    this.hud.draw(g, camera, showSelf, laserPoint)
    if (g.drill || (g.crossing && !this.controls.inspect && !this.controls.hold.listen)) this.nextPing = 0
    else if (s.diegetic) (this.receiver ??= new Receiver()).draw(this)
    else if (this.controls.hold.listen && !g.turned && !g.intro && !g.warming && !g.ferryFilm && !g.railFilm)
      listenTo(this, g, readField(g, s), this.sound, true)
    else this.nextPing = 0
    if (transfer.cut>0) {
      const canvas=$('#hud'), ctx=canvas.getContext('2d')
      ctx.save()
      ctx.resetTransform()
      ctx.fillStyle='rgba(6,9,13,'+transfer.cut*0.94+')'
      ctx.fillRect(0,0,canvas.width,canvas.height)
      ctx.restore()
    }
    this.counter.hidden = !s.diagnostics
    if (s.diagnostics) {
      const now = performance.now()
      this.sampleFrom ??= now
      this.countFrames++
      if (now - this.sampleFrom > 850) {
        const ms = (now - this.sampleFrom) / this.countFrames
        this.counter.textContent = `${Math.round(1000 / ms)} ips · ${ms.toFixed(1)} ms · ${w} × ${h} · ${this.software ? 'logiciel' : 'WebGL 2'}`
        this.countFrames = 0
        this.sampleFrom = now
      }
    }
  }
}
