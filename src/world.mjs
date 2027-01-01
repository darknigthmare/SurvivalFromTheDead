import { createAlps } from './alps-art.mjs'
import { routeScenery } from './evac-art.mjs'
import * as T from 'three'
import { randomSource, textureSet } from './world-art.mjs'
import { createHeights, heightsEntrances } from './heights-art.mjs'
import { createVault, createFailure } from './bunker-art.mjs'
import { awnings } from './bunker-layout.mjs'
import { accesses, createMetro } from './metro-art.mjs'
import { port } from './world-city.mjs'
import { airdrop, rescue } from './world-aircraft.mjs'
import { rescueBoat } from './rescue-boat.mjs'
import { exits } from './world-layout.mjs'
import { cabin } from './world-cabin.mjs'
import { civilCabin } from './flight-cabin.mjs'
import { wreckSite } from './crash-art.mjs'
import { missionSite } from './mission-art.mjs'
import { precipitation } from './storm.mjs'
import { atmosphere, effects } from './world-air.mjs'

export function createWorld(scene, { night = false, economy = false } = {}) {
  const random = randomSource()
  const textures = textureSet(random, night)
  const root = new T.Group()
  const city = new T.Group()
  const plane = new T.Group()
  const sun = new T.DirectionalLight(night ? 0x95bdff : 0xffd69f, night ? 1.15 : 2.45)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(economy ? 1024 : 2048)
  sun.shadow.autoUpdate = !economy
  const ambient = new T.HemisphereLight(0xd9eaff, 0x927c71, 1.58)
  const emergency = new T.PointLight(0xff2911, 22, 10, 1.5)
  const alert = new T.PointLight(0xff3011, 18, 8, 1.5)
  emergency.position.set(-1.6, 2.7, 0.3)
  alert.position.set(1.7, 2.7, 4.6)
  plane.add(emergency, alert)
  root.add(plane, city, sun, ambient)
  const uplands = new T.Group()
  root.add(uplands)
  let heights
  const vaultRoot = new T.Group(),
    shoring = new T.Group()
  const bunkerFog = new T.FogExp2(0x162732, 0.028)
  scene.add(vaultRoot)
  city.add(shoring)
  let vault, streets
  const summits = new T.Group()
  const snowFog = new T.Fog(0xd5e1ed, 12, 446)
  scene.add(summits)
  let alpine
  const lower = new T.Group()
  const metroFog = new T.FogExp2(0x132632, 0.035)
  let subway
  scene.add(root, lower)
  const oldFog = scene.fog,
    oldBackground = scene.background
  const haze = new T.Fog(night ? 0x3e5774 : 0xdcbfa3, night ? 5 : 6, night ? 148 : 243)
  const cabinHaze = new T.Fog(night ? 0x394467 : 0xffddbc, 8, 118)
  scene.background = haze.color
  const sky = atmosphere(root, night, random)
  cabin(plane, textures)
  const district = port(city, textures, random, night, economy)
  const roadSigns = heightsEntrances(city, textures)
  const transitSigns = accesses(city)
  const wreck = wreckSite(city, economy)
  const mission = missionSite(city, textures)
  const shower = precipitation(city, economy)
  const dryFog = haze.color.clone(),
    drySun = sun.color.clone(),
    wetFog = new T.Color(night ? 0x324359 : 0x81949e),
    wetSun = new T.Color(0xc5d7eb)
  const particles = effects(plane, city, textures, random, night)
  const supplies = airdrop(plane, textures)
  const helicopter = rescue(city, textures)
  const boat = rescueBoat(
    city,
    textures,
    exits.find((e) => e.kind === 'boat'),
  )
  const evacuation = routeScenery(city, textures, economy)
  const airliner = new T.Group()
  root.add(airliner)
  let lastPlane, civil
  function update(time, phase, extraction, game, settings) {
    summits.visible = !!game?.alps
    vaultRoot.visible = !!game?.vault
    if (vaultRoot.visible) {
      root.visible = lower.visible = false
      vault ??= createVault(vaultRoot, textures, economy)
      scene.fog = bunkerFog
      scene.background = bunkerFog.color
      scene.environmentIntensity = 0.14
      vault(game, settings)
      lastPlane = undefined
      return
    }
    if (summits.visible) {
      root.visible = lower.visible = false
      lastPlane = undefined
      scene.fog = snowFog
      scene.background = snowFog.color
      scene.environmentIntensity = 0.41
      alpine ??= createAlps(summits, textures, economy, snowFog)
      alpine(game, settings)
      return
    }
    const underground = phase === 'metro' || (phase === 'end' && !!game?.metro)
    root.visible = !underground
    lower.visible = underground
    if (underground) {
      subway ??= createMetro(lower, textures, economy, transitSigns)
      scene.background = metroFog.color
      scene.fog = metroFog
      scene.environmentIntensity = 0.085
      subway(game, settings)
      lastPlane = undefined
      return
    }
    const inHeights = phase === 'heights' || (phase === 'end' && !!game?.heights)
    if (uplands.visible !== inHeights) {
      uplands.visible = inHeights
      sun.shadow.needsUpdate = true
      lastPlane = undefined
    }
    const inCabin = phase === 'plane' || (phase === 'end' && lastPlane)
    const passengerFlight = !!(inCabin && game?.flight)
    if (airliner.visible !== passengerFlight) {
      airliner.visible = passengerFlight
      lastPlane = undefined
    }
    if (inCabin !== lastPlane) {
      scene.background = haze.color
      lastPlane = inCabin
      plane.visible = inCabin && !passengerFlight
      city.visible = !inCabin && !inHeights
      scene.fog = inCabin ? cabinHaze : haze
      // Fit the shadow map tightly to the two play spaces.
      const radius = passengerFlight ? 14 : inCabin ? 11 : 131
      const shadow = sun.shadow
      Object.assign(shadow.camera, {
        left: -radius,
        right: radius,
        bottom: -radius,
        top: radius,
        near: 1,
        far: 325,
      })
      shadow.camera.updateProjectionMatrix()
      shadow.bias = inCabin ? -0.000015 : -0.00012
      shadow.normalBias = inCabin ? 0.009 : 0.067
      shadow.needsUpdate = true
      ambient.intensity = passengerFlight ? (night ? 1.13 : 1.94) : inCabin ? 1.24 : night ? 0.83 : 1.49
      ambient.color.set(inCabin ? 0xb7d4ee : night ? 0x9abbee : 0xc5ddfb)
      ambient.groundColor.set(inCabin ? 0x705457 : night ? 0x5c5770 : 0xb29b86)
      sun.position.set(inCabin ? 0 : -32, inCabin ? 14 : 51, -167)
      sun.intensity = inCabin ? 3.2 : night ? 1.25 : 4.55
      scene.environmentIntensity = inCabin ? 0.21 : night ? 0.14 : 0.54
      if (passengerFlight) {
        sun.position.set(99, 29, -33)
        sun.intensity = night ? 1.03 : 3.74
        scene.environmentIntensity = night ? 0.11 : 0.28
      }
    }
    if (inCabin) {
      emergency.intensity = 17 + 11 * Math.sin(time * 5)
      alert.intensity = 23 + 14 * Math.sin(time * 5 + 1.6)
    }
    const rain = game?.weather?.rain || 0
    const flash = settings?.flashes && !inCabin ? game?.weather?.flash || 0 : 0
    haze.color.copy(dryFog).lerp(wetFog, rain)
    haze.far = (night ? 148 : 243) * (1 - 0.5 * rain)
    sun.color.copy(drySun).lerp(wetSun, rain)
    if (!inCabin) {
      sun.intensity = (night ? 1.25 : 4.55) * (1 - 0.64 * rain) + 2.8 * flash
      ambient.intensity = (night ? 0.83 : 1.49) + flash * 0.91
      scene.environmentIntensity = (night ? 0.14 : 0.54) * (1 - 0.58 * rain)
    }
    if (inHeights) {
      heights ??= createHeights(uplands, textures, economy, roadSigns)
      heights(game)
      sky(time, false, rain, flash)
      return
    }
    if (passengerFlight) {
      civil ??= civilCabin(airliner, textures, night, economy)
      civil(game, settings)
      sky(time, true, rain, flash)
      return
    }
    if (inCabin) supplies(time)
    else {
      helicopter(time, extraction?.exit.kind ? null : extraction)
      wreck(time, game?.mission?.recovered)
      if (game) mission(game)
      shoring.visible = game?.mode === 'bunker' && !!game.slabs
      if (shoring.visible) {
        streets ??= createFailure(shoring, textures, awnings)
        streets(game, settings)
      }
      district?.(time, rain, game?.player)
      shower(time, rain, night, flash)
      boat(time, extraction)
      if (game) evacuation(game, settings)
    }
    sky(time, inCabin, rain, flash)
    particles(time, inCabin)
  }
  update(0, 'plane')
  function dispose() {
    scene.remove(summits)
    root.add(summits)
    alpine?.dispose()
    if (scene.fog === snowFog) scene.fog = oldFog
    if (scene.background === snowFog.color) scene.background = oldBackground
    scene.remove(vaultRoot)
    root.add(vaultRoot)
    scene.remove(root, lower)
    root.add(lower)
    sun.shadow.dispose()
    if (scene.fog === bunkerFog || scene.fog === metroFog || scene.fog === haze || scene.fog === cabinHaze)
      scene.fog = oldFog
    if (
      scene.background === bunkerFog.color ||
      scene.background === haze.color ||
      scene.background === metroFog.color
    )
      scene.background = oldBackground
    const resources = new Set(Object.values(textures))
    root.traverse((obj) => {
      if (obj.isInstancedMesh) resources.add(obj)
      if (obj.geometry) resources.add(obj.geometry)
      if (obj.material) {
        const mat = obj.material
        resources.add(mat)
        for (const tex of [
          mat.map,
          mat.aoMap,
          mat.bumpMap,
          mat.normalMap,
          mat.roughnessMap,
          mat.uniforms?.tex?.value,
          mat.uniforms?.skyNoise?.value,
          mat.uniforms?.panorama?.value,
        ])
          if (tex) resources.add(tex)
      }
    })
    for (const object of resources) object.dispose()
  }
  return { update, dispose }
}
