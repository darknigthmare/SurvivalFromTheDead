import * as T from 'three'
import { batch } from './world-batch.mjs'

const ink = 0x171f24,
  steel = 0x424e50,
  orange = 0xf87921,
  windowTint = 0x233d48

export function airdrop(plane, textures) {
  const cargo = new T.Group()
  const b = batch(cargo, textures)
  b.box(0, 0, 0, 1.3, 1.16, 1.28, 0x645c39, 0, 0, 0, 'rough')
  for (const s of [-1, 1]) {
    b.box(0.4 * s, 0, 0, 0.12, 1.2, 1.31, ink)
    b.box(0, 0, 0.4 * s, 1.32, 1.2, 0.12, ink)
  }
  for (let i = 0; i < 16; i++) {
    const a = (2 * Math.PI * i) / 16
    const point = (angle, k) => [Math.cos(angle) * k, 5.6 + 1.6 * Math.cos(k * 0.56), Math.sin(angle) * k]
    const alt = a + Math.PI / 8
    b.beam(...point(a, 3), 0, 0.6, 0, 0.036, ink)
    for (let k = 0; k < 3; k++) {
      const corners = [point(a, k), point(alt, k), point(alt, k + 1), point(a, k + 1)]
      const color = i % 4 < 2 ? 0xa35d30 : 0x544d37
      b.quad(corners, color)
      b.quad(corners.reverse(), color)
    }
  }
  b.flush()
  const other = cargo.clone()
  plane.add(cargo, other)
  return (time) => {
    const f = (time * 1.25) % 31
    cargo.position.set(-5.4 - f * 0.21, -5.4 - f * 0.92, -36 + f * 0.08)
    cargo.rotation.set(0, time * 0.33, Math.sin(time) * 0.15)
    other.position.set(6 + f * 0.044, 1.35 - f * 0.85, -46 + f * 0.17)
    other.rotation.set(0, -time * 0.18, Math.cos(time) * 0.17)
  }
}

export function rescue(city, textures) {
  const helicopter = new T.Group(),
    rotor = new T.Group(),
    tail = new T.Group()
  city.add(helicopter)
  const b = batch(helicopter, textures)
  const { box, beam, pipe } = b
  box(0, 0.1, 0, 2.4, 1.87, 4.35, steel)
  box(0, 0.09, 2.36, 2.27, 1.61, 1.06, windowTint)
  box(0, 0.02, 3.09, 2.06, 1.12, 0.93, windowTint, 0, 0.55)
  box(0, -0.52, 2.77, 2.29, 0.6, 1.89, steel)
  box(0, -0.39, 3.44, 2.17, 0.23, 0.7, orange)
  box(0, 1.15, 0.06, 2.37, 0.37, 4.8, ink)
  box(0, 1.38, -0.76, 1.8, 0.53, 2.69, steel)
  box(0, -0.79, 0.11, 2.53, 0.2, 5.16, orange)
  pipe(0, 1.85, 0, 0.2, 1.4, ink)
  pipe(0, 2.44, 0, 0.52, 0.36, steel)
  for (const s of [-1, 1]) {
    box(s * 1.215, 0.06, -0.34, 0.04, 1.51, 2.05, ink)
    box(s * 1.214, 0.38, 1.35, 0.04, 0.96, 1.01, windowTint)
    box(s * 1.22, 0.13, -1.7, 0.06, 1.75, 0.54, orange)
    beam(s * 1.13, 0.91, 2.68, s * 1.04, -0.26, 3.61, 0.12, steel)
    beam(s * 0.69, -0.61, 1.32, s * 1.32, -1.44, 1, 0.12, steel)
    beam(s * 0.69, -0.61, -1.42, s * 1.32, -1.44, -1.22, 0.12, steel)
    beam(s * 1.32, -1.42, -2.61, s * 1.32, -1.42, 2.1, 0.15, ink)
    beam(s * 1.32, -1.42, 2.1, s * 1.32, -1.1, 2.58, 0.15, ink)
    box(s * 1.24, 1.05, 1, 0.08, 0.14, 0.12, s === 1 ? 0x59ff88 : 0xff2311, 0, 0, 0, 'lit')
    box(s * 0.73, -0.71, 3.72, 0.38, 0.16, 0.12, 0xfffae7, 0, 0, 0, 'lit')
  }
  beam(0, 0.91, 2.68, 0, -0.26, 3.61, 0.13, steel)
  beam(0, 0.12, -1.43, 0, 1.15, -7.7, 0.76, steel)
  beam(0, 0.39, -7.38, 0, 3, -8.34, 0.29, orange, 0.89)
  box(0, 0.38, -6.76, 3.49, 0.12, 0.87, steel)
  b.flush()
  const rotors = batch(rotor, textures),
    rudder = batch(tail, textures)
  for (const s of [-1, 1]) {
    for (const angle of [0, Math.PI / 2]) {
      rotors.box(s * 3.48 * Math.cos(angle), 0, s * 3.48 * Math.sin(angle), 6.64, 0.065, 0.28, ink, -angle)
      rotors.box(s * 6.86 * Math.cos(angle), 0, s * 6.86 * Math.sin(angle), 0.33, 0.066, 0.29, orange, -angle)
      if (s > 0) rudder.box(0, 0, 0, 0.085, 2.5, 0.18, ink, 0, angle)
    }
  }
  rotors.flush()
  rudder.flush()
  rotor.position.set(0, 2.44, 0)
  tail.position.set(0.28, 1.76, -7.84)
  helicopter.add(rotor, tail)
  helicopter.visible = false
  return (time, extraction) => {
    helicopter.visible = !!extraction
    if (!extraction) return
    const {
      exit: { x, z },
      progress,
    } = extraction
    const a = (1 - progress) ** 2
    helicopter.position.set(x + 4 * a, 4.2 + 14 * a + 0.2 * Math.sin(time * 4), z - 4.8 - 68 * a)
    helicopter.rotation.set(0.16 * a, 0.3 + 0.81 * (1 - a), 0.045 * Math.sin(time * 2.7))
    rotor.rotation.y = time * 41
    tail.rotation.x = -time * 62
  }
}
