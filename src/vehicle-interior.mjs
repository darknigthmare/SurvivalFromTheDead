import * as T from 'three'
import { flightGrip } from './models-gloves.mjs'
import { createActor } from './models-actors.mjs'
import { point } from './vehicle-impact.mjs'
import { vehiclePose } from './vehicle-smoothing.mjs'

const metal = 0x465151,
  light = 0xdcdbca,
  orange = 0xd86b2a,
  ink = 0x171d1d
export function interior(g, s) {
  return g.vehicle && g.vehicle.kind !== 'bike' && g.player.role === 'driver' && !s.third
}
export function eyes(g, camera) {
  const v = g.vehicle
  const pose = vehiclePose(v)
  const loc = point(pose, -0.35, -0.46)
  const height = (v.y ?? 0) + (v.eye ? v.eye : v.kind === 'car' ? 1.31 : v.clinic ? 1.95 : 2.08)
  camera.position.set(loc.x, height, loc.z)
  camera.rotation.set(-0.07 + Math.atan(v.slope ?? 0), pose.yaw, 0, 'YXZ')
}
function parts(node) {
  const cube = new T.BoxGeometry()
  const ball = new T.SphereGeometry(1, 16, 12)
  const palette = new Map()
  const add = (parent, x, y, z, w, h, d, color, geo = cube) => {
    if (!palette.has(color))
      palette.set(
        color,
        new T.MeshStandardMaterial({ color, roughness: 0.72, metalness: color === metal ? 0.56 : 0.11 }),
      )
    const mesh = new T.Mesh(geo, palette.get(color))
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    parent.add(mesh)
    return mesh
  }
  const box = (...params) => add(node, ...params)
  return {
    add,
    box,
    ball,
    dispose() {
      cube.dispose()
      ball.dispose()
      for (const m of palette.values()) m.dispose()
    },
  }
}
// A hinged maintenance case belongs to each vehicle, including after a
// sector transfer. Reopening an empty case reads the server's real stock.
export function luggage(root, v) {
  if (!['truck', 'car'].includes(v.kind) || v.ride) return
  const rack = new T.Group()
  root.add(rack)
  const y = v.kind === 'car' ? 0.73 : 1
  rack.position.set(0, y, v.length / 2 - 0.056)
  const { add, box, dispose } = parts(rack)
  const lid = new T.Group()
  rack.add(lid)
  lid.position.set(0, 0.27, -0.01)
  box(0, 0.095, 0, 1.14, 0.36, 0.33, ink)
  box(0, 0.273, 0, 1.04, 0.018, 0.27, metal)
  add(lid, 0, 0.053, 0.05, 1.18, 0.106, 0.37, 0x59655d)
  const load = new T.Group()
  rack.add(load)
  for (const i of [-1, 1]) {
    add(lid, i * 0.397, 0.04, 0.05, 0.058, 0.15, 0.391, orange)
    box(i * 0.39, 0.09, 0.18, 0.073, 0.25, 0.032, metal)
    add(load, i * 0.196, 0.354, 0.047, 0.294, 0.172, 0.143, 0x8e6041)
    add(load, i * 0.196, 0.359, 0.047, 0.087, 0.184, 0.161, light)
    add(load, i * 0.196, 0.359, 0.047, 0.303, 0.184, 0.031, 0x5c4a31)
  }
  return {
    dispose,
    update(g) {
      const f = Math.max(0, Math.min(1, (g.time - (v.box?.at ?? -10)) / 0.25))
      const t = v.box?.opened ? f : 1 - f
      lid.rotation.x = -1.52 * t
      load.visible = t > 0.36 && (v.box?.parts ?? 2) > 0
    },
  }
}

export function driverCompartment() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(67, 1, 0.025, 4)
  const { add, box, ball, dispose } = parts(scene)
  const sun = new T.DirectionalLight(0xffecc8, 2.4)
  sun.position.set(-2, 2, -1)
  scene.add(sun, new T.HemisphereLight(0xcfdef4, 0x96826a, 1.45))
  const wheel = new T.Group()
  scene.add(wheel)
  wheel.position.set(0, -0.364, -0.563)
  const rim = new T.TorusGeometry(0.181, 0.016, 10, 52)
  add(wheel, 0, 0, 0, 1, 1, 1, ink, rim)
  add(wheel, 0, 0, 0.005, 0.089, 0.073, 0.035, 0x242b2d, ball)
  add(wheel, 0, -0.11, 0, 0.028, 0.131, 0.021, metal)
  add(wheel, 0, 0.01, 0.042, 0.054, 0.008, 0.003, light)
  for (const side of [-1, 1]) {
    const x = 0.174 * side
    add(wheel, 0.115 * side, 0.014, 0, 0.109, 0.039, 0.025, metal)
    const grip = flightGrip(side)
    grip.rotation.set(0.21, 0, side * 1.22)
    grip.position.set(x, 0.051, 0).sub(new T.Vector3(0, -0.032, -0.059).applyQuaternion(grip.quaternion))
    grip.userData.hold(0.78)
    grip.getObjectByName('Commande de frein').visible = false
    wheel.add(grip)
  }
  box(0, -0.52, -0.96, 3, 0.42, 0.49, 0x252928).rotation.x = 0.12
  box(0, -0.337, -0.95, 2.9, 0.05, 0.46, 0x3e4543)
  box(0, -0.318, -0.954, 0.62, 0.135, 0.29, ink)
  box(0, -0.26, -0.945, 0.649, 0.047, 0.31, 0x383c3b)
  for (let i = 0; i < 18; i++) box(0.46 + i * 0.018, -0.329, -0.71, 0.008, 0.061, 0.016, ink)
  for (const sign of [-1, 1]) {
    const mast = box(sign * 0.865, 0.11, -1.02, 0.089, 1.32, 0.109, 0x363b36)
    mast.rotation.z = sign * 0.25
    mast.rotation.x = 0.3
    box(0.334 * sign, -0.316, -0.69, 0.019, 0.021, 0.017, sign > 0 ? orange : light)
  }
  box(0, 0.73, -1.06, 2.8, 0.24, 0.68, 0x46443d)
  box(0, 0.461, -0.79, 0.019, 0.191, 0.034, ink)
  box(0, 0.303, -0.773, 0.435, 0.145, 0.045, ink)
  const canvas = document.createElement('canvas')
  canvas.width = 768
  canvas.height = 132
  const ctx = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const gauges = new T.Mesh(
    new T.PlaneGeometry(0.395, 0.086),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  )
  gauges.position.set(0, -0.288, -0.717)
  gauges.rotation.x = -0.24
  scene.add(gauges)
  const mirror = new T.WebGLRenderTarget(384, 106)
  const seats = new T.Scene()
  const reflected = new T.PerspectiveCamera(36, 384 / 106, 0.08, 4.2)
  reflected.rotation.y = Math.PI
  const riders = []
  seats.add(new T.HemisphereLight(0xffeedb, 0x735951, 2.1))
  function cabinPassengers(renderer, v, g) {
    let count = 0
    for (const i of [2, 3]) {
      const slot = v.seats[i]
      let rider = riders[i]
      if (slot == null) {
        if (rider) rider.visible = false
        continue
      }
      if (!rider) {
        rider = riders[i] = createActor('player', slot)
        rider.position.set(i === 2 ? -0.68 : 0.68, -1.64, 0.96)
        seats.add(rider)
      }
      rider.visible = true
      rider.userData.animate({ time: g.time, slot, pitch: -0.08, lean: v.turning * 0.17 })
      count++
    }
    if (count) {
      renderer.clearDepth()
      renderer.render(seats, reflected)
    }
  }
  const rear = new T.PerspectiveCamera(28, 384 / 106, 0.08, 180)
  const glass = new T.Mesh(
    new T.PlaneGeometry(0.41, 0.119),
    new T.MeshBasicMaterial({ map: mirror.texture, toneMapped: false }),
  )
  glass.position.set(0, 0.303, -0.746)
  glass.scale.x = -1
  scene.add(glass)
  let last,
    next = -1
  function update(v, night) {
    const value = Math.round(Math.abs(v.v) * 3.6)
    const gear = v.v < -0.2 ? 'R' : v.v > 0.2 ? 'D' : 'N'
    const fuel = Math.ceil(v.fuel)
    const motor = Math.round(v.engine)
    const belts = v.seats.map((s) => (s == null ? '–' : String(s + 1))).join(' ')
    const sign = [value, gear, fuel, motor, belts, v.braking, night].join('-')
    if (sign === last) return
    last = sign
    ctx.fillStyle = '#061316'
    ctx.fillRect(0, 0, 768, 132)
    const write = (text, x, y, size, color = '#b5e8e4') => {
      ctx.font = 'bold ' + size + 'px monospace'
      ctx.fillStyle = color
      ctx.fillText(text, x, y)
    }
    write(gear, 15, 91, 72, v.braking ? '#f68c62' : '#6febbe')
    write(String(value).padStart(3, '0'), 82, 92, 76)
    write('km/h', 225, 93, 26)
    write('GAZOLE ' + fuel, 317, 53, 28, fuel < 18 ? '#f78745' : undefined)
    write('MOTEUR ' + motor, 317, 105, 28, motor < 40 ? '#ff7857' : undefined)
    write('SIÈGES', 574, 53, 27)
    write(belts, 570, 106, 38)
    map.needsUpdate = true
  }
  return {
    draw(client, g) {
      const { renderer, scene: world, camera: player } = client
      const v = g.vehicle
      const time = performance.now()
      // Cache only the rear view for a few frames, never the driving camera.
      if (next < time) {
        next = time + (client.software ? 230 : client.economy ? 122 : 67)
        const pose = vehiclePose(v)
        const tail = point(pose, 0, v.length * 0.46)
        rear.position.set(tail.x, player.position.y + 0.04, tail.z)
        rear.rotation.set(-0.069, pose.yaw + Math.PI, 0, 'YXZ')
        const target = renderer.getRenderTarget()
        const shadow = renderer.shadowMap.autoUpdate
        renderer.shadowMap.autoUpdate = false
        try {
          renderer.setRenderTarget(mirror)
          renderer.clear()
          renderer.render(world, rear)
          cabinPassengers(renderer, v, g)
        } finally {
          renderer.setRenderTarget(target)
          renderer.shadowMap.autoUpdate = shadow
        }
      }
      wheel.rotation.set(-0.24, 0, -v.turning * 0.63, 'XYZ')
      update(v, client.night)
      sun.intensity = client.night ? 0.56 : 2.1
      const ratio = Math.max(0.56, Math.min(1, player.aspect / 1.53))
      scene.scale.set(ratio, 1, 1)
      camera.aspect = player.aspect
      camera.updateProjectionMatrix()
      renderer.clearDepth()
      renderer.render(scene, camera)
    },
    dispose() {
      for (const rider of riders) rider?.userData.dispose()
      for (const grip of wheel.children.filter((o) => o.isGroup))
        grip.traverse((part) => part.geometry?.dispose())
      dispose()
      rim.dispose()
      gauges.geometry.dispose()
      gauges.material.dispose()
      map.dispose()
      glass.geometry.dispose()
      glass.material.dispose()
      mirror.dispose()
    },
  }
}
