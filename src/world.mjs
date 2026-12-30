import * as T from 'three'
import { randomSource, textureSet } from './world-art.mjs'
import { port } from './world-city.mjs'
import { airdrop, rescue } from './world-aircraft.mjs'
import { cabin } from './world-cabin.mjs'
import { atmosphere, effects } from './world-air.mjs'

export function createWorld(scene, { night = false } = {}) {
  const random = randomSource()
  const textures = textureSet(random, night)
  const root = new T.Group()
  const city = new T.Group()
  const plane = new T.Group()
  const sun = new T.DirectionalLight(night ? 0x95bdff : 0xffd69f, night ? 1.15 : 2.45)
  const ambient = new T.HemisphereLight(0xd9eaff, 0x927c71, 1.58)
  const emergency = new T.PointLight(0xff2911, 22, 10, 1.5)
  const alert = new T.PointLight(0xff3011, 18, 8, 1.5)
  emergency.position.set(-1.6, 2.7, 0.3)
  alert.position.set(1.7, 2.7, 4.6)
  plane.add(emergency, alert)
  root.add(plane, city, sun, ambient)
  scene.add(root)
  const oldFog = scene.fog,
    oldBackground = scene.background
  const haze = new T.Fog(night ? 0x405778 : 0xf3c2a1, night ? 6 : 14, night ? 119 : 182)
  const cabinHaze = new T.Fog(night ? 0x394467 : 0xffddbc, 6, 79)
  scene.background = haze.color
  const sky = atmosphere(root, night, random)
  cabin(plane, textures)
  port(city, textures, random, night)
  const particles = effects(plane, city, textures, random, night)
  const supplies = airdrop(plane, textures)
  const helicopter = rescue(city, textures)
  let lastPlane
  function update(time, phase, extraction) {
    const inCabin = phase === 'plane' || (phase === 'end' && lastPlane)
    if (inCabin !== lastPlane) {
      lastPlane = inCabin
      plane.visible = inCabin
      city.visible = !inCabin
      scene.fog = inCabin ? cabinHaze : haze
      ambient.intensity = inCabin ? 1.52 : night ? 0.99 : 1.75
      ambient.color.set(inCabin ? 0xb7d4ee : night ? 0x9abbee : 0xd9eaff)
      ambient.groundColor.set(inCabin ? 0x705457 : night ? 0x5c5770 : 0xa99a92)
      sun.position.set(inCabin ? 0 : -63, 60, -97)
      sun.intensity = inCabin ? 1.85 : night ? 1.15 : 2.45
    }
    if (inCabin) {
      emergency.intensity = 17 + 11 * Math.sin(time * 5)
      alert.intensity = 23 + 14 * Math.sin(time * 5 + 1.6)
    }
    if (inCabin) supplies(time)
    else helicopter(time, extraction)
    sky(time, inCabin)
    particles(time, inCabin)
  }
  update(0, 'plane')
  function dispose() {
    scene.remove(root)
    if (scene.fog === haze || scene.fog === cabinHaze) scene.fog = oldFog
    if (scene.background === haze.color) scene.background = oldBackground
    const resources = new Set(Object.values(textures))
    root.traverse((obj) => {
      if (obj.isInstancedMesh) resources.add(obj)
      if (obj.geometry) resources.add(obj.geometry)
      if (obj.material) {
        const mat = obj.material
        resources.add(mat)
        for (const tex of [mat.map, mat.aoMap, mat.uniforms?.tex?.value, mat.uniforms?.skyNoise?.value])
          if (tex) resources.add(tex)
      }
    })
    for (const object of resources) object.dispose()
  }
  return { update, dispose }
}
