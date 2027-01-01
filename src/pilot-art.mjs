import * as T from 'three'
import { batch } from './world-batch.mjs'
import { paint } from './world-art.mjs'
import { tape, pilotDesk, endings } from './pilot.mjs'

const ink = 0x141d20,
  edge = 0x657376,
  plate = 0xc5c9b8,
  signal = 0xe78a34

// Flight recorder deck, relay transmitter and tamper-evident transit case.
// Their bases sit on existing cupboards so the player never clips a new solid.
function unit(parent, maps, site, kind, shelter = false) {
  const box = new T.Group()
  box.name = 'Ligne 07 / ' + kind
  box.position.set(site.x, shelter ? 1.345 : 1.26, site.z + (shelter ? 0 : 0.65))
  box.rotation.y = shelter ? 0.8 : Math.PI
  parent.add(box)
  const b = batch(box, maps)
  b.box(0, 0.2, 0, 0.92, 0.4, 0.32, kind === 'seal' ? 0x776a51 : 0x36454c)
  for (const s of [-1, 1]) {
    b.box(s * 0.44, 0.2, 0, 0.051, 0.42, 0.346, ink)
    b.box(s * 0.32, 0.023, 0, 0.15, 0.046, 0.38, ink)
    for (const y of [0.045, 0.36])
      b.beam(s * 0.42, y, 0.15, s * 0.42, y, 0.178, 0.021, plate, 0.022, '', true)
  }
  const motion = []
  if (kind === 'tape') {
    b.box(0, 0.22, 0.17, 0.74, 0.32, 0.035, 0x927969)
    for (const s of [-1, 1]) {
      const disc = new T.Group()
      disc.position.set(s * 0.205, 0.226, 0.211)
      box.add(disc)
      const wheel = batch(disc, maps)
      wheel.beam(0, 0, -0.019, 0, 0, 0.006, 0.143, ink, 0.143, '', true)
      for (let j = 0; j < 3; j++) {
        const a = (j * 2 * Math.PI) / 3
        wheel.beam(0, 0, 0.014, Math.sin(a) * 0.141, Math.cos(a) * 0.141, 0.014, 0.042, plate, 0.016)
      }
      wheel.beam(0, 0, 0.015, 0, 0, 0.038, 0.028, edge, 0.028, '', true)
      wheel.flush()
      motion.push(disc)
    }
    b.box(0, 0.061, 0.21, 0.45, 0.02, 0.014, ink)
  } else if (kind === 'seal') {
    for (const s of [-1, 1]) {
      b.box(s * 0.259, 0.2, 0.162, 0.072, 0.414, 0.028, edge)
      b.box(s * 0.259, 0.228, 0.186, 0.094, 0.103, 0.028, plate)
      b.box(s * 0.259, 0.223, 0.204, 0.028, 0.043, 0.014, ink)
    }
    b.box(0, 0.263, 0.175, 0.92, 0.031, 0.018, ink)
    b.box(0, 0.242, 0.189, 0.19, 0.128, 0.017, 0x842f1f, 0, 0, 0.1)
    b.box(0, 0.242, 0.2, 0.083, 0.048, 0.013, plate)
  } else {
    for (let i = 0; i < 8; i++) b.box(-0.267, 0.35 - i * 0.027, 0.166, 0.215, 0.013, 0.014, ink)
    b.box(0.14, 0.256, 0.169, 0.44, 0.178, 0.026, ink)
    b.box(0.14, 0.256, 0.185, 0.38, 0.107, 0.011, 0x28413b)
    for (let i = 0; i < 16; i++)
      b.box(-0.031 + i * 0.022, 0.249, 0.2, 0.009, 0.024 * (1 + (i % 3)), 0.008, 0xb5e7cc, 0, 0, 0, 'lit')
    for (let i = 0; i < 5; i++)
      b.beam(0.3 - i * 0.091, 0.086, 0.168, 0.3 - i * 0.091, 0.086, 0.215, 0.036, edge, 0.036, '', true)
    b.beam(-0.384, 0.4, -0.07, -0.437, 1.08, -0.07, 0.013, ink)
    b.pipe(-0.384, 0.49, -0.07, 0.035, 0.19, edge)
  }
  b.box(0, 0.574, -0.09, 0.94, 0.328, 0.082, ink)
  b.box(0, 0.416, -0.09, 0.944, 0.023, 0.094, signal)
  const [code, title, sub] =
    kind === 'tape'
      ? ['P', 'BANDE 07', 'FORT    /    RÉGIE']
      : kind === 'seal'
        ? ['S', shelter ? 'SOUS SCELLÉ' : 'SCELLER', 'ARCHIVES    /    07']
        : ['R', shelter ? 'SAMIA' : 'RELAIS', 'VHF    /    121.5']
  const map = paint(512, 160, (c) => {
    c.fillStyle = '#19282b'
    c.fillRect(0, 0, 512, 160)
    c.fillStyle = kind === 'seal' ? '#9ae2c8' : '#ffc17c'
    c.fillRect(15, 15, 124, 130)
    c.font = '900 110px sans-serif'
    c.fillStyle = '#101517'
    c.fillText(code, 33, 119, 90)
    c.fillStyle = '#fff3d4'
    c.font = '700 54px sans-serif'
    c.fillText(title, 162, 79, 335)
    c.fillStyle = '#aec3be'
    c.font = 'bold 33px sans-serif'
    c.fillText(sub, 164, 128, 321)
    for (let y = 0; y < 160; y += 4) {
      c.fillStyle = '#00000022'
      c.fillRect(0, y, 512, 1)
    }
  })
  if (shelter) maps['pilot' + kind] = map
  const screen = new T.Mesh(new T.PlaneGeometry(0.91, 0.292), new T.MeshBasicMaterial({ map }))
  screen.position.set(0, 0.578, -0.043)
  box.add(screen)
  b.flush()
  const led = new T.Mesh(new T.SphereGeometry(0.021, 10, 6), new T.MeshBasicMaterial())
  led.position.set(0.364, 0.087, 0.185)
  box.add(led)
  return (time, show, ready, active, finished) => {
    box.visible = show
    if (!show) return
    const blink = 0.5 + 0.5 * Math.sin(time * (active ? 6 : 2))
    screen.material.color.setScalar(finished || ready ? 1 : 0.42)
    led.material.color.setHex(finished ? 0x62ffba : ready ? 0xff942b : 0x651e15)
    led.scale.setScalar((active ? 1.73 : 1) * (finished ? 1 : 0.68 + 0.45 * blink))
    for (const disc of motion) disc.rotation.z = active ? -time * 4.8 : 0
  }
}

export function pilotPlatform(parent, maps) {
  const layouts = { tape, ...endings }
  let devices
  return (g) => {
    const q = g.pilot
    if (!q && !devices) return
    devices ??= Object.entries(layouts).map(([id, site]) => ({
      id,
      site,
      update: unit(parent, maps, site, id),
    }))
    for (const { id, site, update } of devices)
      update(
        g.time,
        !!q && !g.metro.aboard,
        id === 'tape' || (q?.played && g.metro.power && !q.choice),
        q?.task?.code === site.code,
        id === 'tape' ? q?.played : q?.choice === id,
      )
  }
}

export function pilotArchive(parent, maps) {
  const items = new Map()
  return (g) => {
    const selected = g?.watch ? null : g?.base?.pilotLog?.at(-1)
    if (selected && !items.has(selected)) items.set(selected, unit(parent, maps, pilotDesk, selected, true))
    for (const [id, update] of items) update(g.time, id === selected, true, id === 'relay', true)
  }
}
