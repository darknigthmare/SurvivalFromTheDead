import * as T from 'three'
import { batch } from './world-batch.mjs'
import { treatyStations } from './team-pact.mjs'
import { sailing } from './ferry-departure.mjs'

const ink = 0x172125,
  black = 0x0b1213,
  silver = 0xadaea0
const tint = [0x568b9e, 0xb36741]

// Boîtier étanche accroché au garde-corps. La façade, l’état de la ligne et
// le compte à rebours sont identiques pour les deux équipages.
function coastRadio(root, textures, station) {
  const radio = new T.Group()
  radio.position.set(station.x, 0, station.z)
  const { box, beam, pipe, flush } = batch(radio, textures)
  const side = station.side - 1
  const paint = tint[side]
  for (const s of [-1, 1]) {
    pipe(s * 0.38, 0.87, -0.37, 0.076, 1.76, ink)
    box(s * 0.38, 1.21, -0.26, 0.072, 0.16, 0.38, silver)
    box(s * 0.53, 1.42, -0.01, 0.04, 0.96, 0.28, paint, 0, 0, 0, 'steel')
    for (const y of [0.96, 1.9]) box(0.493 * s, y, 0.13, 0.025, 0.025, 0.03, silver)
  }
  box(0, 1.42, -0.015, 1.05, 1, 0.268, ink, 0, 0, 0, 'steel')
  box(0, 1.935, 0.036, 1.15, 0.048, 0.43, paint, 0, 0, 0, 'steel')
  box(0, 1.005, 0.124, 0.92, 0.106, 0.029, paint)
  box(-0.068, 1.536, 0.142, 0.801, 0.49, 0.063, black)
  box(0.408, 1.39, 0.16, 0.126, 0.42, 0.1, black)
  for (const y of [1.32, 1.51]) box(0.408, y, 0.23, 0.162, 0.13, 0.096, ink)
  for (let i = 0; i < 6; i++) box(-0.32, 1.104 + i * 0.024, 0.147, 0.242, 0.009, 0.054, black)
  for (let i = 0; i < 3; i++) {
    const x = -0.09 + i * 0.148
    beam(x, 1.157, 0.13, x, 1.157, 0.2, 0.11, black, 0.11, '', true)
    box(x, 1.18, 0.199, 0.012, 0.038, 0.007, silver)
  }
  for (let i = 0; i < 24; i++) {
    const at = (i) => [
      0.413 + Math.sin(i * 0.128) * 0.068,
      1.23 - i * 0.013,
      0.233 + 0.02 * Math.cos(i * 1.52),
    ]
    beam(...at(i), ...at(i + 1), 0.022, black, 0.022, '', true)
  }
  pipe(0.39, 2.088, -0.106, 0.054, 0.4, black)
  pipe(0.39, 2.51, -0.106, 0.021, 0.78, silver)
  pipe(-0.33, 2.044, 0, 0.209, 0.155, black)
  flush()
  const lamp = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 0.178, 12), new T.MeshBasicMaterial())
  lamp.position.set(-0.33, 2.186, 0)
  radio.add(lamp)
  let panel, stamp
  if (typeof document !== 'undefined') {
    const screen = document.createElement('canvas')
    screen.width = 512
    screen.height = 262
    panel = screen.getContext('2d')
    const map = new T.CanvasTexture(screen)
    map.colorSpace = T.SRGBColorSpace
    const face = new T.Mesh(
      new T.PlaneGeometry(0.748, 0.397),
      new T.MeshBasicMaterial({ map, toneMapped: false }),
    )
    face.position.set(-0.068, 1.535, 0.176)
    radio.add(face)
  }
  root.add(radio)
  return (g) => {
    const pact = g.duel.pact
    if (!pact) return
    const left = Math.max(0, Math.ceil(pact.until - g.time))
    const color =
      pact.state === 'live'
        ? '#65ecd0'
        : pact.state === 'warning'
          ? '#ff5425'
          : pact.state === 'offer'
            ? '#f7cd67'
            : pact.state === 'cooldown'
              ? '#98a2a3'
              : side
                ? '#ffb080'
                : '#8bd3ff'
    const next = [pact.state, pact.side, left].join('/')
    if (stamp === next) return
    stamp = next
    lamp.material.color.set(color)
    if (!panel) return
    panel.fillStyle = '#0a1a1b'
    panel.fillRect(0, 0, 512, 262)
    panel.fillStyle = color
    panel.font = 'bold 34px monospace'
    panel.fillText('VHF 0' + station.side + '  /  ' + station.name.toUpperCase(), 20, 47)
    panel.fillRect(20, 65, 472, 3)
    panel.font = 'bold 59px monospace'
    panel.fillText(
      {
        idle: 'TRÊVE  22 S',
        offer: pact.side === station.side ? 'ÉMISSION' : 'RÉPONDRE',
        live: 'TRÊVE',
        warning: 'RUPTURE',
        cooldown: 'ATTENDRE',
      }[pact.state],
      20,
      147,
      471,
    )
    panel.font = 'bold 43px monospace'
    panel.fillText(pact.state === 'idle' ? 'PROPOSER' : left + ' S', 20, 222)
    for (let i = 0; i < 5; i++) panel.fillRect(373 + i * 26, 225 - (i + 1) * 11, 16, (i + 1) * 11)
    radio.children.at(-1).material.map.needsUpdate = true
  }
}

export function pierRadios(city, textures) {
  const root = new T.Group()
  root.name = 'VHF · Trêve des deux rives'
  city.add(root)
  const posts = treatyStations.map((s) => coastRadio(root, textures, s))
  return (g) => {
    root.visible = !!g?.duel?.ferry && !g.ferryFilm
    if (root.visible) for (const update of posts) update(g)
  }
}

// Six places par semi-rigide. Les deux coques textiles et les bottes
// épousent la banquette arrière. Gilet orange et brassard aux couleurs du camp.
function passenger(side) {
  const person = new T.Group()
  person.name = 'Gilet de sauvetage'
  const { box, beam, pipe, flush } = batch(person, {})
  const coat = side ? 0x564f42 : 0x33444a
  const stripe = tint[side]
  const limb = (from, to, size, color) => beam(...from, ...to, size, color, size, '', true)
  const orange = 0xe95a25
  const ovals = []
  const oval = (x, y, z, rx, ry, rz, c) => {
    ovals.push({ x, y, z, rx, ry, rz, c })
  }
  oval(0, 1.19, 0, 0.199, 0.168, 0.172, coat)
  oval(0, 1.5, 0.04, 0.235, 0.313, 0.163, coat)
  oval(0, 1.519, 0.094, 0.253, 0.25, 0.175, orange)
  oval(0, 1.908, 0.102, 0.142, 0.193, 0.14, 0x182122)
  oval(0, 1.919, 0.143, 0.123, 0.133, 0.117, side ? 0xb57f60 : 0xc79573)
  oval(0, 1.865, 0.224, 0.107, 0.084, 0.068, black)
  oval(0, 1.99, 0.112, 0.159, 0.068, 0.168, black)
  oval(0, 1.829, 0.285, 0.042, 0.038, 0.022, silver)
  oval(0, 2.022, 0.114, 0.154, 0.132, 0.16, coat)
  oval(0, 1.957, 0.239, 0.131, 0.069, 0.056, 0x405457)
  box(0, 2.017, 0.226, 0.255, 0.033, 0.162, coat)
  box(0, 1.535, 0.267, 0.036, 0.387, 0.019, black)
  for (const y of [1.404, 1.534]) box(0, y, 0.248, 0.42, 0.043, 0.046, ink)
  for (const s of [-1, 1]) {
    oval(s * 0.146, 1.932, 0.103, 0.034, 0.067, 0.057, black)
    oval(s * 0.168, 1.932, 0.103, 0.011, 0.036, 0.032, stripe)
    box(s * 0.125, 2.035, 0.199, 0.026, 0.043, 0.041, 0xc0b89e)
    limb([s * 0.208, 1.632, 0.179], [s * 0.14, 1.728, 0.048], 0.084, orange)
    limb([s * 0.117, 1.296, 0.14], [s * 0.114, 1.269, 0.209], 0.072, orange)
    const hip = [s * 0.121, 1.17, 0.016],
      knee = [s * 0.145, 1.108, 0.397],
      ankle = [s * 0.15, 0.741, 0.349]
    limb(hip, knee, 0.172, coat)
    oval(...knee, 0.083, 0.086, 0.084, coat)
    limb(knee, ankle, 0.15, coat)
    oval(s * 0.147, 0.661, 0.405, 0.091, 0.092, 0.16, black)
    box(s * 0.147, 0.593, 0.41, 0.178, 0.035, 0.28, black)
    const shoulder = [s * 0.225, 1.64, 0.084],
      elbow = [s * 0.289, 1.35, 0.143],
      wrist = [s * 0.161, 1.243, 0.354]
    oval(...shoulder, 0.093, 0.092, 0.097, coat)
    limb(shoulder, elbow, 0.151, coat)
    limb(elbow, wrist, 0.131, coat)
    limb([s * 0.245, 1.57, 0.097], [s * 0.26, 1.499, 0.115], 0.157, stripe)
    oval(...wrist, 0.073, 0.064, 0.088, ink)
    box(s * 0.119, 1.649, 0.233, 0.098, 0.061, 0.022, 0xd5cfaa)
    box(s * 0.119, 1.509, -0.102, 0.1, 0.047, 0.03, orange)
  }
  pipe(0, 1.815, 0.088, 0.19, 0.16, black)
  flush()
  const shell = new T.InstancedMesh(new T.SphereGeometry(1, 12, 8), new T.MeshLambertMaterial(), ovals.length)
  const matrix = new T.Matrix4()
  for (const [i, o] of ovals.entries()) {
    matrix.makeScale(o.rx, o.ry, o.rz).setPosition(o.x, o.y, o.z)
    shell.setMatrixAt(i, matrix)
    shell.setColorAt(i, new T.Color(o.c))
  }
  person.add(shell)
  return person
}

export function convoy(city, waterline, boat, trail, exit, wake) {
  const hulls = [{ root: waterline, boat, trail }]
  const reserve = new T.Group()
  reserve.visible = false
  city.add(reserve)
  const pool = [[], []]
  let riders = [],
    previous
  function load(film) {
    for (const rider of riders) reserve.add(rider)
    for (let i = hulls.length; i < Math.ceil(film.seats.length / 6); i++) {
      const root = new T.Group(),
        other = boat.clone(true),
        spray = wake()
      root.add(other, spray)
      hulls.push({ root, boat: other, trail: spray })
      city.add(root)
    }
    const counts = [0, 0]
    riders = film.seats.map((slot, i) => {
      const side = slot % 2
      const body = (pool[side][counts[side]++] ??= pool[side][0]?.clone(true) ?? passenger(side))
      const s = i % 2 ? 1 : -1
      body.position.set(0.84 * s, 0, -1.45 - Math.floor((i % 6) / 2) * 0.971)
      body.rotation.y = -s * 0.48
      body.userData.seat = slot
      hulls[Math.floor(i / 6)].boat.add(body)
      return body
    })
  }
  return (time, active) => {
    if (active && previous !== active) load(active)
    previous = active
    for (const [i, h] of hulls.entries()) {
      h.root.visible = !!active && (i === 0 || i * 6 < active.seats.length)
      if (!h.root.visible) continue
      const { x, z, yaw, speed } = sailing(exit, active, i)
      h.root.position.set(x, -2, z)
      h.root.rotation.y = yaw
      h.boat.position.y = 0.069 * Math.sin(2.83 * time + i) + 0.115 * speed
      h.boat.rotation.set(
        0.024 * Math.cos(time * 2.8 + i) - 0.052 * speed,
        0,
        0.043 * Math.sin(time * 1.93 + i) - 0.079 * speed,
      )
      h.trail.material.uniforms.clock.value = time
      h.trail.material.uniforms.speed.value = speed
    }
    for (const [i, p] of riders.entries()) {
      p.visible = !!active
      p.rotation.x = 0.021 * Math.cos(time * 2.8 + i * 0.2)
    }
  }
}
