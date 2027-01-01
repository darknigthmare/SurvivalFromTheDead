import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { batch } from './world-batch.mjs'
import { paint } from './cabin-finish.mjs'
import { stranded, convoy, floatplane, tools, hasRoutes } from './evac-layout.mjs'
import { equipment } from './dispatch-art.mjs'
import { blocked13, site13 } from './dispatch-layout.mjs'
import { service } from './evac-routes.mjs'

const source = new URL('./art/evac.glb', import.meta.url).href
let cache, loading
export async function prepareEvac() {
  loading ??= new GLTFLoader().loadAsync(source)
  try {
    cache = (await loading).scene
  } catch (error) {
    loading = null
    throw error
  }
}

const iron = 0x465964,
  black = 0x1d282c,
  orange = 0xf08b26,
  ivory = 0xe6e1ca,
  emergency = 0x92f3f3,
  west = -Math.PI * 0.5
const clamp = (n) => Math.max(0, Math.min(1, n))

// Les panneaux changent d'état avec le chronomètre du serveur. Aucun
// téléversement de texture tant que le texte affiché reste le même.
function board(parent, x, y, z, yaw, w, h, code) {
  const map = paint(864, 168, () => {})
  const screen = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  screen.position.set(x, y, z)
  screen.rotation.y = yaw
  parent.add(screen)
  let last
  return (top, bottom, ready = false) => {
    const key = top + bottom + ready
    if (key === last) return
    last = key
    const c = map.image.getContext('2d')
    const tone = ready ? '#69e7cd' : '#ffb651'
    c.fillStyle = '#07181f'
    c.fillRect(0, 0, 864, 168)
    c.strokeStyle = '#657675'
    c.lineWidth = 3
    c.strokeRect(4, 4, 856, 160)
    c.fillStyle = tone
    c.fillRect(14, 14, 140, 140)
    c.fillStyle = '#142529'
    c.font = '900 114px sans-serif'
    c.textAlign = 'center'
    c.fillText(code, 84, 124)
    c.textAlign = 'left'
    c.font = 'bold 59px sans-serif'
    c.fillStyle = '#f6ede0'
    c.fillText(top, 183, 75, 650)
    c.fillStyle = tone
    c.font = 'bold 43px monospace'
    c.fillText(bottom, 183, 134, 650)
    for (let y = 18; y < 151; y += 5) {
      c.fillStyle = 'rgba(6,23,26,.1)'
      c.fillRect(178, y, 655, 1)
    }
    map.needsUpdate = true
  }
}

function circle({ box }, { x, z }) {
  for (let i = 0; i < 64; i++) {
    const yaw = (i * Math.PI) / 32
    const X = Math.sin(yaw),
      Z = Math.cos(yaw)
    for (const [radius, segment, width, color, key] of [
      [4, 0.32, 0.157, ivory, ''],
      [3.781, 0.36, 0.078, orange, 'lit'],
    ]) {
      box(x + X * radius, 0.041, z + Z * radius, segment, 0.018, width, color, yaw, 0, 0, key)
    }
    if (i % 8 === 0) box(x + X * 3.47, 0.042, z + Z * 3.47, 0.083, 0.012, 0.39, ivory, yaw)
  }
}

function road(parent, textures) {
  const b = batch(parent, textures)
  const { box, beam, pipe } = b
  box(114, 0.001, 54, 7, 0.046, 241, 0x67696a, 0, 0, 0, 'rough')
  for (const x of [111, 117]) box(x, 0.028, 54, 0.125, 0.014, 240, ivory)
  for (let z = -62; z < 169; z += 7) box(116.38, 0.029, z, 0.18, 0.014, 3.8, orange)
  for (const z of [70, 85]) {
    box(110.61, 0.62, z, 0.91, 1.24, 0.95, 0xb7af99, 0, 0, 0, 'rough')
    box(110.61, 2.94, z, 0.41, 4.1, 0.38, iron)
    pipe(110.61, 5.25, z, 0.21, 0.36, orange, 'lit')
    for (let i = 0; i < 10; i++) box(110.353, 1.3 + i * 0.3, z, 0.11, 0.14, 0.39, orange)
    beam(110.61, 3.47, z, 110.61, 4.66, z + (z < 78 ? 1 : -1) * 1.76, 0.17, iron)
    box(110.67, 1.49, z + (z < 78 ? 1 : -1) * 0.84, 0.39, 2.98, 0.12, black)
    for (let s = 0; s < 8; s++) {
      const a = z + (z < 78 ? 1 : -1) * (0.78 + 0.12 * s)
      box(110.61, 1.45, a, 0.19, 2.92, 0.057, 0x7d817f)
    }
  }
  box(110.63, 4.68, 77.5, 0.4, 0.34, 15.46, iron)
  box(110.54, 4.58, 78, 0.52, 1.32, 6.37, black)
  for (let i = 0; i < 6; i++) box(110.57, 0.026, 74 + i * 1.6, 1.82, 0.017, 0.737, ivory)
  for (let i = 0; i < 24; i++) box(110.285, 4.52, 70.7 + i * 0.59, 0.041, 0.19, 0.272, orange, 0.0, -0.52)
  circle(b, convoy)
  b.flush()
  return board(parent, 110.26, 4.58, 78, west, 6.09, 1.175, 'C')
}

function dock(parent, textures) {
  const b = batch(parent, textures)
  const { box, beam, pipe } = b
  for (let i = 0; i < 17; i++) {
    const y = -0.043 - 0.081 * i,
      z = -80.65 - 0.317 * i
    box(58, y, z, 2.31, 0.104, 0.309, 0x9a8b68, 0, 0, 0, 'rough')
    if (i % 3 === 0) box(58, y + 0.062, z + 0.084, 2.31, 0.024, 0.044, orange)
  }
  for (const s of [-1, 1]) {
    const x = 58 + s * 1.09
    beam(x, -0.097, -80.49, x, -1.47, -85.91, 0.158, iron, 0.224)
    for (const y of [0.52, 1]) beam(x, y, -80.58, x, y - 1.305, -85.76, 0.074, ivory)
    for (let i = 0; i < 5; i++) {
      const h = 1 - 0.326 * i,
        z = -80.58 - i * 1.295
      pipe(x, h - 0.537, z, 0.071, 1.153, iron)
      pipe(x, h + 0.056, z, 0.087, 0.113, emergency, 'lit')
    }
    const X = 58 + s * 2.88
    pipe(X, 0.68, -80.66, 0.25, 1.41, orange)
    pipe(X, 1.53, -80.66, 0.209, 0.251, emergency, 'lit')
    for (let i = 0; i < 3; i++) pipe(X, 0.27 + 0.39 * i, -80.66, 0.275, 0.177, black)
    beam(X, 0.66, -80.73, 58 + s * 1.23, -1.323, -86.84, 0.037, black)
  }
  box(58, -1.524, -86.63, 3.17, 0.273, 1.43, 0x57534c, 0, 0, 0, 'deck')
  for (let i = 0; i < 15; i++)
    box(56.56 + i * 0.207, -1.372, -86.63, 0.197, 0.082, 1.32, 0xc0ad8e, 0, 0, 0, 'rough')
  for (const x of [52.13, 54.32]) {
    pipe(x, 1.19, -80.77, 0.164, 2.47, iron)
    pipe(x, 2.487, -80.77, 0.138, 0.139, orange, 'lit')
  }
  box(53.22, 1.91, -80.71, 3.471, 0.767, 0.19, black)
  circle(b, floatplane)
  b.flush()
  return board(parent, 53.22, 1.91, -80.588, 0, 3.31, 0.656, 'A')
}

function kit(parent, textures) {
  const group = new T.Group()
  parent.add(group)
  group.position.set(tools.x, 0, tools.z)
  const b = batch(group, textures)
  const { box, pipe, beam } = b
  box(0, 0.224, 0, 1.24, 0.434, 0.652, orange)
  for (const y of [0.065, 0.39, 0.53]) box(0, y, 0, 1.252, 0.054, 0.678, black)
  box(0, 0.455, 0, 1.219, 0.132, 0.634, orange)
  for (const s of [-1, 1]) {
    for (const x of [-0.513, -0.341, 0.341, 0.513]) box(x, 0.282, s * 0.325, 0.092, 0.464, 0.036, iron)
    for (const x of [-0.231, 0.231]) box(x, 0.42, s * 0.348, 0.078, 0.152, 0.025, ivory)
    box(s * 0.174, 0.59, 0, 0.039, 0.127, 0.066, black)
    box(0, 0.213, s * 0.342, 0.388, 0.058, 0.018, emergency, 0, 0, 0, 'lit')
  }
  box(0, 0.651, 0, 0.39, 0.034, 0.064, iron)
  pipe(0, 0.674, -0.308, 0.061, 1.348, black)
  pipe(0, 1.41, -0.308, 0.092, 0.101, emergency, 'lit')
  for (const x of [-0.31, 0.31]) beam(x, 0.536, -0.308, 0, 0.938, -0.308, 0.034, iron)
  box(0, 1.162, -0.311, 1.445, 0.315, 0.094, black)
  b.flush()
  board(group, 0, 1.161, -0.252, 0, 1.376, 0.267, 'K')('KIT MOTEUR', 'CIGALE  /  QUAI A', true)
  board(group, 0, 1.161, -0.371, Math.PI, 1.376, 0.267, 'K')('KIT MOTEUR', 'CIGALE  /  QUAI A', true)
  return group
}

function trucks(parent, economy, parts) {
  const fleet = new T.Group()
  fleet.rotation.y = -west
  parent.add(fleet)
  const { geometry, material } = parts('Pneu')
  const wheels = new T.InstancedMesh(geometry, material, 18)
  wheels.instanceMatrix.setUsage(T.DynamicDrawUsage)
  wheels.castShadow = !economy
  const bases = []
  fleet.add(wheels)
  const cab = parts('Calanques'),
    panel = parts('Porte')
  const bulb = new T.Mesh(new T.CylinderGeometry(0.144, 0.144, 0.171, 10), new T.MeshBasicMaterial())
  const shade = paint(64, 64, (c) => {
    const gradient = c.createRadialGradient(32, 32, 14, 32, 32, 32)
    gradient.addColorStop(0, 'rgba(12,9,13,.83)')
    gradient.addColorStop(1, 'rgba(10,9,12,0)')
    c.fillStyle = gradient
    c.fillRect(0, 0, 64, 64)
  })
  const contact = new T.Mesh(
    new T.PlaneGeometry(10.27, 4.82),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }),
  )
  contact.rotation.x = -Math.PI * 0.5
  contact.position.y = 0.016
  const crest = paint(256, 128, (c) => {
    c.fillStyle = '#302e29'
    c.fillRect(0, 0, 256, 128)
    c.fillStyle = '#F27732'
    c.fillRect(11, 11, 234, 11)
    c.fillStyle = '#eee2c2'
    c.font = '900 48px monospace'
    c.fillText('SEC-13', 20, 76)
    c.font = 'bold 26px monospace'
    c.fillText('DÉTACHEMENT', 20, 106)
  })
  const label = new T.Mesh(new T.PlaneGeometry(0.835, 0.417), new T.MeshLambertMaterial({ map: crest }))
  label.position.set(-3.152, 1.719, -1.276)
  label.rotation.y = Math.PI
  let door
  for (const x of [-12, 0, 12]) {
    const truck = cab.clone()
    truck.position.x = x
    const sliding = panel.clone()
    truck.add(sliding, contact.clone(), label.clone())
    if (!x) door = sliding
    for (const z of [-1.045, 1.045]) {
      const light = bulb.clone()
      light.position.set(2.739, 3.297, z * 0.781)
      truck.add(light)
      for (const axle of [-2.96, -1.47, 2.69]) bases.push([x + axle, 0.589, z])
    }
    fleet.add(truck)
  }
  const m = new T.Matrix4()
  let previousOffset
  return (elapsed, flash, rescue) => {
    const offset = rescue
      ? rescue.truck - 76.08
      : elapsed < 12
        ? (12 - elapsed) ** 1.68 * 1.52
        : elapsed > 32
          ? -((elapsed - 32) ** 1.72) * 1.22
          : 0
    fleet.visible = offset > -138
    if (!fleet.visible) return
    if (previousOffset !== offset) {
      fleet.position.set(113.72, 0.035, 76.08 + offset)
      bases.forEach((v, i) => wheels.setMatrixAt(i, m.makeRotationZ(offset / 0.601).setPosition(...v)))
      wheels.instanceMatrix.needsUpdate = true
      previousOffset = offset
    }
    door.position.x = rescue
      ? rescue.stage === 'run'
        ? 0
        : 0.925
      : 0.925 * clamp((elapsed - 12) * 2) * clamp((32 - elapsed) * 2)
    bulb.material.color.set(flash && Math.sin(elapsed * 8.15) > 0.28 ? 0xfffdb1 : 0xff7816)
  }
}

export function routeScenery(city, textures, economy) {
  if (!cache) return () => {}
  const yard = new T.Group()
  city.add(yard)
  // Les instances sont mutualisées entre les trois camions, isolées du cache
  // du chargeur pour que le démontage du monde reste sans effet sur la source.
  function parts(name) {
    const object = cache.getObjectByName(name).clone()
    object.traverse((o) => {
      if (!o.isMesh) return
      o.geometry = o.geometry.clone()
      o.material = o.material.clone()
      o.receiveShadow = true
      o.castShadow = !economy
    })
    return object
  }
  const plane = parts('Cigale'),
    prop = parts('Helice')
  plane.add(prop)
  yard.add(plane)
  const wrecks = new T.Group()
  city.add(wrecks)
  const door = parts('Porte')
  for (const [z, yaw, roll] of [
    [stranded.z, Math.PI / 2, 0.055],
    [stranded.z - 10.2, Math.PI / 2, -0.124],
  ]) {
    const van = parts('Calanques')
    van.position.set(-110.35, -0.171, z)
    van.rotation.set(roll, yaw, 0.026, 'YXZ')
    van.traverse((object) => {
      if (!object.isMesh) return
      object.material.color.multiplyScalar(0.45)
    })
    for (const side of [-1, 1])
      for (const x of [-2.96, -1.47, 2.69]) {
        if (x > 0 && side === 1) continue
        const wheel = parts('Pneu')
        wheel.position.set(x, 0.589, side * 1.045)
        van.add(wheel)
      }
    van.add(z === stranded.z ? door : parts('Porte'))
    wrecks.add(van)
  }
  const register = board(yard, -108.98, 3.16, stranded.z, Math.PI / 2, 4.76, 0.92, 'F')
  const motor = kit(yard, textures)
  const announce = road(yard, textures)
  const repair = dock(yard, textures)
  const drive = trucks(yard, economy, parts)
  const dispatch = equipment(yard, textures, board, circle)
  return (game, settings) => {
    if (game.phase === 'end') return
    yard.visible = !game.duel && hasRoutes(game.operation === 'bunker' ? 'bunker' : game.mode)
    if (!yard.visible) return
    dispatch(game)
    const distress = blocked13(site13(game)) ? site13(game) : null
    const { time, phaseTime, transport } = game
    const { elapsed, wait, left, open, canBoard } = service(phaseTime)
    const forcing = transport?.searcher != null
    door.position.x = transport?.salvaged ? 1.14 : 0
    register(
      'SECOURS   /   13',
      transport?.salvaged
        ? 'FOURGON OUVERT'
        : forcing
          ? 'ALARME   ' + Math.ceil(5 - transport.search) + ' s'
          : 'PORTE BLOQUÉE',
      !!transport?.salvaged,
    )
    motor.visible = !transport?.kit
    announce(
      distress ? 'DÉTACHEMENT 13' : 'CONVOI EST',
      distress
        ? distress.route
          ? 'DÉTOUR ' + (distress.route === 'S' ? 'SUD' : 'NORD')
          : 'EN PANNE · RADIO 13'
        : open
          ? (canBoard ? 'DÉPART  ' : 'FERMETURE  ') + Math.ceil(left) + ' s'
          : 'ARRIVÉE  ' + Math.ceil(wait) + ' s',
      canBoard,
    )
    repair(
      'HYDRAVION',
      transport?.repaired
        ? 'EMBARQUEMENT'
        : transport?.technician != null
          ? 'MOTEUR  ' + Math.floor(transport.repair * 100) + ' %'
          : transport?.kit
            ? 'KIT DISPONIBLE'
            : 'KIT  K  REQUIS',
      transport?.repaired,
    )
    drive(elapsed, settings?.flashes, distress)
    plane.position.set(59.18, -2.015 + 0.044 * Math.sin(time * 0.96), -88.92)
    plane.rotation.set(0.013 * Math.cos(0.61 * time), -0.32, 0.019 * Math.sin(0.85 * time), 'YXZ')
    prop.rotation.x = transport?.repaired ? time * 28 : 0.63
  }
}
