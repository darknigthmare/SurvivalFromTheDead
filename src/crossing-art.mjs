import { pierMonitor } from './crossing-panel.mjs'
import { sailPose } from './crossing-pose.mjs'
import { crewDeck } from './crossing-crew-art.mjs'
import * as T from 'three'
import { batch } from './world-batch.mjs'
import { berths, blackBox, pilot, waters, sailSpeed, canSail } from './crossing.mjs'
const ink = 0x203035,
  orange = 0xf86312
export function crossingObjects(city, boat, textures) {
  const marks = new T.Group(),
    buoy = new T.Group(),
    cargo = new T.Group(),
    smoke = new T.Group()
  city.add(marks)
  marks.add(buoy)
  boat.add(cargo, smoke)
  const b = batch(marks, textures),
    radio = batch(buoy, textures),
    pack = batch(cargo, textures)
  const { x } = pilot,
    z = -78.935
  b.box(x, 0.78, z - 1.42, 0.73, 1.56, 0.42, ink, 0, 0, 0, 'steel')
  b.box(x, 1.24, z - 1.172, 0.51, 0.313, 0.08, 0x458995, 0, 0, 0, 'lit')
  b.pipe(x - 0.18, 1.89, z - 1.42, 0.04, 0.68, ink)
  for (const s of [-1, 1]) {
    for (const level of [0.14, 1.475])
      b.pipe(x + s * 0.296, level, z - 1.203, 0.031, 0.051, 0x92a19d, 'steel')
    b.box(x + s * 0.29, 1.25, z - 1.136, 0.032, 0.407, 0.114, 0x354b51, 0, 0, 0, 'steel')
    b.box(x + s * 0.082, 1.012, z - 1.189, 0.071, 0.026, 0.057, s === 1 ? 0x75dfc7 : 0xff9f22, 0, 0, 0, 'lit')
  }
  b.box(x, 1.454, z - 1.11, 0.61, 0.039, 0.19, ink, 0, -0.078, 0, 'steel')
  b.box(x, 0.46, z - 1.2, 0.51, 0.18, 0.033, 0x313d3b)
  for (let i = 0; i < 4; i++)
    b.box(x, 0.4 + i * 0.04, z - 1.169, 0.43, 0.014, 0.078, ink, 0, 0.24, 0, 'steel')
  for (const s of [-1, 1]) {
    b.box(x + s * 0.128, 1.934, z - 1.39, 0.109, 0.64, 0.115, 0x9fe0fa, 0, 0, -s * 0.426, 'lit')
    b.box(x + s * 0.175, 0.76, z - 1.152, 0.18, 0.08, 0.063, orange)
    const X = berths[1].x + s * 2.35
    b.pipe(X, 0.21, -89.7, 0.32, 6.21, ink)
    b.pipe(X, 3.54, -89.7, 0.33, 0.51, 0x66e8d1, 'lit')
    b.beam(X, 1, -89.7, X, 0.79, -81.4, 0.086, ink)
    b.beam(X, -1.47, -89.7, X, -2.16, -81.4, 0.14, ink)
  }
  b.box(berths[1].x, -0.68, -85.35, 4.7, 0.42, 9.3, 0x69716c, 0, -0.116, 0, 'steel')
  for (let i = 0; i < 24; i++)
    b.box(berths[1].x, -0.96 + i * 0.047, -89.8 + i * 0.38, 4.71, 0.12, 0.166, 0x927963)
  // Port and starboard spars signal the entrance to the navigation channel.
  for (const { x, z } of berths)
    for (const side of [-1, 1]) {
      const a = x + side * 7.2
      b.pipe(a, -1.96, z + 5.23, 0.86, 0.54, ink)
      b.pipe(a, -1.13, z + 5.23, 0.192, 1.45, ink)
      b.pipe(a, -0.42, z + 5.23, 0.29, 0.45, side < 0 ? 0x65ffc3 : 0xff7c56, 'lit')
    }
  for (const x of [waters.minX - 3, waters.maxX + 3])
    for (let i = 0; i <= 4; i++) {
      const z = waters.minZ + i * 21
      b.pipe(x, -1.87, z, 0.86, 0.61, orange)
      b.pipe(x, -1.46, z, 0.53, 0.27, 0xffd989, 'lit')
    }
  for (const y of [0.24, 0.7]) {
    radio.pipe(0, y, 0, 1.41, 0.4, orange)
    radio.pipe(0, y + 0.23, 0, 1.43, 0.083, ink)
  }
  radio.pipe(0, 1, 0, 0.91, 0.35, 0xecc486)
  radio.pipe(0, 2, 0, 0.194, 2.1, ink)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5
    radio.beam(
      0.54 * Math.cos(a),
      1,
      0.54 * Math.sin(a),
      0.24 * Math.cos(a),
      2.71,
      0.24 * Math.sin(a),
      0.074,
      orange,
    )
  }
  radio.pipe(0, 2.71, 0, 0.92, 0.162, orange)
  radio.pipe(0, 3.09, 0, 0.36, 0.66, 0xffc362, 'lit')
  const flare = new T.Sprite(
    new T.SpriteMaterial({
      map: textures.flare,
      color: 0xff9f22,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  flare.position.y = 3.3
  buoy.add(flare)
  pack.box(0, 0.84, -3.22, 0.93, 0.58, 0.72, orange, 0, 0, 0, 'steel')
  for (const s of [-1, 1]) pack.box(s * 0.321, 0.84, -3.22, 0.08, 0.59, 0.757, ink)
  pack.box(0, 0.98, -3.611, 0.38, 0.16, 0.03, 0xffcf88, 0, 0, 0, 'lit')
  b.flush()
  radio.flush()
  pack.flush()
  for (let i = 0; i < 9; i++) {
    const plume = new T.Sprite(
      new T.SpriteMaterial({ color: 0x372f2b, map: textures.flare, transparent: true, depthWrite: false }),
    )
    smoke.add(plume)
  }
  const refresh = pierMonitor(marks, z)
  let deck
  return (g, time) => {
    const q = g?.crossing
    refresh(g)
    if (q?.manifest) deck ??= crewDeck(boat, marks, textures)
    deck?.(q, time)
    marks.visible = !!q || canSail(g)
    cargo.visible = q?.stage === 'in'
    buoy.visible = !cargo.visible
    let x = blackBox.x,
      z = blackBox.z
    // A free-floating marker is pushed away at fender contact.
    if (q) {
      const d = Math.hypot(x - q.x, z - q.z)
      if (d < 6) {
        const a = Math.atan2(x - q.x, z - q.z)
        x = q.x + 6 * Math.sin(a)
        z = q.z + 6 * Math.cos(a)
      }
    }
    buoy.position.set(x, -2 + 0.115 * Math.sin(time * 2.4), z)
    buoy.rotation.z = 0.112 * Math.sin(time * 2.11)
    flare.scale.setScalar(5 + 11 * Math.max(0, Math.sin(time * 4.32)) ** 6)
    smoke.visible = q?.engine === 'failed' || q?.engine === 'repair'
    if (smoke.visible)
      for (const [i, p] of smoke.children.entries()) {
        const t = (time * 0.44 + i / 9) % 1
        p.position.set(0.56 + 1.94 * t * t, 0.75 + 4.2 * t, -5.24 - 2.7 * t)
        p.material.opacity = (1 - t) * 0.92
        p.scale.setScalar(1.34 + t * 3.93)
      }
  }
}

export function crossingPose(q, time, waterline, boat, trail, beacon) {
  q = sailPose(q)
  const speed = q.speed / sailSpeed
  waterline.visible = true
  waterline.position.set(q.x, -2, q.z)
  waterline.rotation.y = Math.PI + q.yaw
  boat.position.y = 0.075 * Math.sin(time * 2.18) + 0.115 * speed
  boat.rotation.set(
    0.022 * Math.cos(2.8 * time) - 0.094 * speed,
    0,
    0.036 * Math.sin(time * 1.76) - 0.165 * q.turn * speed,
  )
  trail.material.uniforms.clock.value = time
  trail.material.uniforms.speed.value = Math.max(0, speed)
  beacon.material.opacity = 0.13 + 0.87 * Math.max(0, Math.cos(time * 9.2)) ** 16
}
export function crossingCamera(q, camera, motion, slot) {
  q = sailPose(q)
  const seat = q.stations?.indexOf(slot) ?? 0
  const mechanic = seat === 1 && (q.engine === 'repair' || q.engine === 'failed') && !q.towing
  const watch = seat >= 2
  const side = seat === 2 ? 1 : -1
  const follow = mechanic ? 9.6 : 13.8 + q.speed * 0.14
  const yaw = q.yaw + (watch ? 0.4 * side : mechanic ? -0.28 : 0)
  camera.position.set(q.x + Math.sin(yaw) * follow, mechanic ? 2.95 : 6.15, q.z + Math.cos(yaw) * follow)
  camera.rotation.set(mechanic ? -0.424 : -0.37, yaw, motion ? q.turn * q.speed * 0.00121 : 0, 'YXZ')
}
