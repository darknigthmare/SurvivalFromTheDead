import { supplyCord } from './service-cable.mjs'
import { streetWater } from './microclimate.mjs'
import { connected } from './outer-port.mjs'
import { poweredDistrict } from './outer-workshops.mjs'
import { tokyoDistrict } from './tokyo-art.mjs'
import { createManhattan } from './manhattan-art.mjs'
import { createSeine } from './seine-art.mjs'
import { clouds } from './cloud-banks.mjs'
import { releaseTime } from './exit-path.mjs'
import { aircraft, outskirts } from './airframe-art.mjs'
import { flightPath, INTRO } from './halo.mjs'
import { earthDistricts } from './earth-art.mjs'
import { createParis, createParisBasement } from './paris-art.mjs'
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
  if (!economy) for (const texture of Object.values(textures)) texture.userData.resolveSurface = true
  const root = new T.Group()
  const city = new T.Group()
  const plane = new T.Group()
  const sun = new T.DirectionalLight(night ? 0x95bdff : 0xffe6c6, night ? 1.15 : 2.45)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(economy ? 1024 : 2048)
  sun.shadow.autoUpdate = !economy
  const ambient = new T.HemisphereLight(0xd9eaff, 0x927c71, 1.58)
  const emergency = new T.PointLight(0xff6042, 22, 10, 1.5)
  const alert = new T.PointLight(0xff7048, 18, 8, 1.5)
  emergency.position.set(-1.06, 2.19, -1.88)
  alert.position.set(1.06, 2.19, 3.13)
  plane.add(emergency, alert)
  root.add(plane, city, sun, sun.target, ambient)
  const uplands = new T.Group()
  root.add(uplands)
  let heights
  const vaultRoot = new T.Group(),
    shoring = new T.Group()
  const bunkerFog = new T.FogExp2(0x162732, 0.028)
  scene.add(vaultRoot)
  city.add(shoring)
  let vault, streets
  const manhattan = createManhattan(scene, textures, economy)
  const tokyo = tokyoDistrict(scene, textures, economy)
  const nightFog = new T.Fog(0x10223b, 15, 155)
  const streetFog = new T.Fog(0x334458, 18, 245)
  const regions = earthDistricts(scene, textures, economy)
  const capital = new T.Group()
  const sewers = new T.Group()
  scene.add(capital, sewers)
  const parisFog = new T.Fog(0xdac6b1, 21, 357)
  const tunnelFog = new T.Fog(0x132129, 3, 64)
  const seine = new T.Group()
  scene.add(seine)
  let paris, basement, bridges
  function parisSector() {
    paris ??= createParis(capital, textures, economy)
    return capital
  }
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
  const haze = new T.Fog(night ? 0x3e5774 : 0xc0c0bc, night ? 5 : 6, night ? 148 : 243)
  const cabinHaze = new T.Fog(night ? 0x394467 : 0xd4d7cf, 12, 585)
  scene.background = haze.color
  const sky = atmosphere(root, night, random, economy)
  const updateHold = cabin(plane, textures)
  const district = port(city, textures, random, night, economy)
  const service = poweredDistrict(city)
  const roadSigns = heightsEntrances(city, textures)
  const transitSigns = accesses(city)
  const wreck = wreckSite(city, economy)
  const mission = missionSite(city, textures)
  const shower = precipitation(city, economy)
  const cord = economy ? null : supplyCord(city)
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
  const frame = aircraft(scene, textures)
  const cloudBanks = clouds(scene, night, economy)
  // Les trois ponts de cabine restent présents au-delà du dernier pas,
  // même lorsque la destination possède sa propre scène et ses lumières.
  const boarding = new T.Group()
  boarding.add(plane, airliner)
  scene.add(boarding)
  const suburbs = new T.Group()
  city.add(suburbs)
  let lastPlane, civil, below
  function update(time, phase, extraction, game, settings) {
    if (below) {
      below.position.set(0, 0, 0)
      for (const obj of below.children)
        if (obj.userData.hideOnFlight) {
          obj.visible = true
          delete obj.userData.hideOnFlight
        }
    }
    below = null
    cord?.(game)
    frame.update(game)
    cloudBanks.update(game, settings)
    const departing = phase === 'drop' && game.insert?.exit && releaseTime(game) <= 0.54
    boarding.visible = !!departing || phase === 'plane'
    if (departing) {
      boarding.position.copy(frame.group.position)
      const cabin = game.insert.exit.cabin
      airliner.visible = !!cabin
      plane.visible = !cabin
      if (cabin) {
        civil ??= civilCabin(airliner, textures, night, economy)
        civil({ flight: cabin, time }, settings)
      }
    } else boarding.position.set(0, 0, 0)
    if (phase === 'plane' && game?.intro) time = INTRO - game.intro
    summits.visible = !!game?.alps
    vaultRoot.visible = !!game?.vault
    seine.visible = !!game?.paris?.river
    capital.visible = !!game?.paris && !game.paris.below && !seine.visible
    sewers.visible = !!game?.paris?.below
    const earth = regions.show(
      game?.earth?.id ??
        (phase === 'plane' && ['nyc', 'monaco'].includes(game?.operation)
          ? game.operation
          : phase === 'plane' && game?.mode === 'earth'
            ? game.sector
            : null),
      game,
    )
    manhattan(game, earth)
    const neon = tokyo(game)
    if (neon && game.tokyo) {
      root.visible = lower.visible = false
      lastPlane = undefined
      nightFog.far = phase === 'drop' ? 490 : game.tokyo.outage ? 104 : 157
      scene.fog = nightFog
      scene.background = nightFog.color
      scene.environmentIntensity = 0.19
      return
    }
    if (game?.earth) {
      root.visible = lower.visible = false
      lastPlane = undefined
      const evening = game.earth.night ?? game.earthNight
      const surfaceFog = evening ? streetFog : parisFog
      surfaceFog.far = phase === 'drop' ? 750 : evening ? 245 : 310
      scene.fog = game.manhattan?.room && game.manhattan.room !== 'street' ? tunnelFog : surfaceFog
      scene.background = scene.fog.color
      scene.environmentIntensity = evening ? 0.19 : 0.48
      return
    }
    if (capital.visible || sewers.visible || seine.visible) {
      root.visible = lower.visible = false
      lastPlane = undefined
      parisFog.far = phase === 'drop' ? 720 : 357
      scene.fog = sewers.visible ? tunnelFog : parisFog
      scene.background = scene.fog.color
      scene.environmentIntensity = sewers.visible ? 0.12 : 0.48
      if (seine.visible) {
        bridges ??= createSeine(seine, textures, economy)
        bridges(game, settings)
      } else if (sewers.visible) {
        basement ??= createParisBasement(sewers, textures, economy)
        basement(game, settings)
      } else {
        parisSector()
        paris(game, settings)
      }
      return
    }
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
    const exterior = inCabin && game?.intro > 2.42
    const passengerFlight = !!(inCabin && game?.flight)
    if (
      !departing &&
      (airliner.visible !== (passengerFlight && !exterior) ||
        plane.visible !== (inCabin && !passengerFlight && !exterior))
    ) {
      airliner.visible = passengerFlight && !exterior
      lastPlane = undefined
    }
    if (phase !== 'ground' && sun.target.position.lengthSq()) {
      sun.target.position.set(0, 0, 0)
      sun.position.set(-32, 51, -167)
      sun.shadow.needsUpdate = true
    }
    if (inCabin !== lastPlane) {
      scene.background = haze.color
      lastPlane = inCabin
      if (!departing) plane.visible = inCabin && !passengerFlight && !exterior
      city.visible = !inCabin && !inHeights
      scene.fog = inCabin ? cabinHaze : haze
      // Fit the shadow map tightly to the two play spaces.
      const radius = passengerFlight ? 14 : inCabin ? 14 : 86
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
      ambient.intensity = passengerFlight ? (night ? 1.13 : 1.94) : inCabin ? 1.59 : night ? 0.83 : 1.49
      ambient.color.set(inCabin ? 0xe7f0f3 : night ? 0x9abbee : 0xc5ddfb)
      ambient.groundColor.set(inCabin ? 0x836f65 : night ? 0x5c5770 : 0xb29b86)
      sun.position.set(inCabin ? 0 : -32, inCabin ? 14 : 51, -167)
      sun.intensity = inCabin ? 3.2 : night ? 1.25 : 4.55
      scene.environmentIntensity = inCabin ? 0.37 : night ? 0.14 : 0.54
      if (passengerFlight) {
        sun.position.set(99, 29, -33)
        sun.intensity = night ? 1.03 : 3.74
        scene.environmentIntensity = night ? 0.11 : 0.28
      }
    }
    // Quantise the shadow volume to keep detail around the player on
    // the enlarged map. Static shadows on economy only redraw on a crossing.
    if (phase === 'ground' && game?.player) {
      const x = Math.round(game.player.x / 12) * 12,
        z = Math.round(game.player.z / 12) * 12
      if (sun.target.position.x !== x || sun.target.position.z !== z) {
        sun.target.position.set(x, 0, z)
        sun.position.set(x - 32, 51, z - 167)
        sun.shadow.needsUpdate = true
      }
    }
    if (inCabin) {
      emergency.intensity = 1.84 + (settings?.flashes ? 1.24 * Math.sin(time * 5) : 0)
      alert.intensity = 2.12 + (settings?.flashes ? 1.24 * Math.sin(time * 5 + 1.6) : 0)
    }
    const rain = game?.weather?.rain || 0
    const flash = settings?.flashes && !inCabin ? game?.weather?.flash || 0 : 0
    haze.color.copy(dryFog).lerp(wetFog, rain)
    haze.far = (night ? 148 : 243) * (1 - 0.5 * rain) + (phase === 'drop' ? game.player.y * 1.93 : 0)
    const path = inCabin ? flightPath(game) : null
    if (inCabin) {
      if (path.op === 'alps') {
        alpine ??= createAlps(summits, textures, economy, snowFog)
        below = summits
      } else if (neon) below = neon
      else if (earth) below = earth
      else if (path.op === 'paris') below = parisSector()
      else below = city
      below.visible = true
      if (below !== city) {
        for (const obj of below.children)
          if (obj.visible && (obj.isLight || obj.userData.parisSky || obj.userData.alpineSky)) {
            obj.userData.hideOnFlight = true
            obj.visible = false
          }
      }
      below.position.set(-path.x, -path.y, -path.z)
      city.visible = below === city
      if (game?.intro > 2.42) {
        sun.position.set(72, 113, -110)
        ambient.intensity = 2.1
        sun.intensity = night ? 1.6 : 4.7
      } else if (!passengerFlight) {
        sun.position.set(0, 14, -167)
        ambient.intensity = 1.59
        sun.intensity = 3.2
      } else {
        sun.position.set(99, 29, -33)
        sun.intensity = night ? 1.03 : 3.74
      }
    }
    suburbs.visible = city.visible && (inCabin || phase === 'drop' || phase === 'ground')
    if (suburbs.visible && !suburbs.children.length) outskirts(suburbs, textures)
    sun.color.copy(drySun).lerp(wetSun, rain)
    if (!inCabin) {
      sun.intensity = (night ? 1.25 : 3.46) * (1 - 0.64 * rain) + 2.8 * flash
      ambient.intensity = (night ? 0.83 : 1.81) + flash * 0.91
      scene.environmentIntensity = (night ? 0.14 : 0.54) * (1 - 0.58 * rain)
    }
    if (inHeights) {
      heights ??= createHeights(uplands, textures, economy, roadSigns)
      heights(game)
      sky(time, false, rain, flash, null, 0, null, settings?.motion, game.player.y < -0.25)
      return
    }
    if (passengerFlight) {
      civil ??= civilCabin(airliner, textures, night, economy)
      civil(game, settings)
      sky(time, true, rain, flash, path, 0, null, settings?.motion)
      return
    }
    if (inCabin) {
      if (plane.visible) updateHold(game, time)
      supplies(time)
    } else {
      helicopter(time, extraction?.exit.kind && extraction.exit.kind !== 'yard' ? null : extraction)
      wreck(time, game?.mission?.recovered)
      if (game) mission(game)
      shoring.visible = !!game?.slabs?.[0]?.outdoor
      if (shoring.visible) {
        streets ??= createFailure(shoring, textures, awnings)
        streets(game, settings)
      }
      district?.(time, streetWater(game?.weather), game?.player)
      service(game)
      shower(time, rain, night, flash)
      boat(time, extraction, game)
      if (game) evacuation(game, settings)
    }
    sky(
      time,
      inCabin,
      rain,
      flash,
      path,
      phase === 'drop' ? game.player.y : 0,
      game?.crossing,
      settings?.motion,
    )
    particles(time, inCabin, connected(game))
  }
  update(0, 'plane')
  function dispose() {
    root.add(frame.group, boarding, cloudBanks.group)
    manhattan.release?.(root)
    tokyo.release(root)
    if (scene.fog === nightFog) scene.fog = oldFog
    if (scene.background === nightFog.color) scene.background = oldBackground
    regions.release(root)
    scene.remove(capital, sewers)
    root.add(capital, sewers, seine)
    bridges?.dispose()
    paris?.dispose()
    if (scene.fog === streetFog || scene.fog === parisFog || scene.fog === tunnelFog) scene.fog = oldFog
    if (
      scene.background === streetFog.color ||
      scene.background === parisFog.color ||
      scene.background === tunnelFog.color
    )
      scene.background = oldBackground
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
      if (obj.isInstancedMesh || obj.isBatchedMesh) resources.add(obj)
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
          mat.metalnessMap,
          mat.uniforms?.tex?.value,
          mat.uniforms?.skyNoise?.value,
          mat.uniforms?.cellNoise?.value,
          mat.uniforms?.panorama?.value,
        ])
          if (tex) resources.add(tex)
      }
    })
    for (const object of resources) object.dispose()
  }
  return { update, dispose, city, get footfall() { return alpine?.footfall } }
}
