import * as T from 'three'
import { batch } from './world-batch.mjs'
import { paint } from './world-art.mjs'
import { ventFace } from './flight-vent.mjs'

export function ventilation(parent, textures) {
  const panel = new T.Group()
  panel.position.set(ventFace.x, ventFace.y, ventFace.z)
  panel.rotation.y = Math.PI
  parent.add(panel)
  const { box, beam, flush } = batch(panel, textures)
  box(0, 0, -0.045, 0.576, 0.694, 0.099, 0x414844)
  box(0, 0, 0.005, 0.535, 0.654, 0.012, 0x25292a)
  for (const s of [-1, 1]) {
    for (const n of [-1, 1])
      beam(0.239 * s, 0.301 * n, 0, 0.239 * s, 0.301 * n, 0.017, 0.011, 0x959590, 0.01, '', true)
    box(0.149 * s, -0.075, 0.041, 0.016, 0.346, 0.065, 0xe29b2e)
    for (let i = 0; i < 6; i++) box(0.149 * s, -0.21 + i * 0.051, 0.074, 0.016, 0.02, 0.004, 0x312c29)
  }
  for (let i = 0; i < 7; i++) box(0.21, -0.19 + i * 0.04, 0.025, 0.055, 0.019, 0.016, 0x14191a)
  beam(0, -0.08, 0.007, 0, -0.08, 0.066, 0.059, 0x737670, 0.059, '', true)
  flush()
  const lever = new T.Group()
  lever.position.set(0, -0.08, 0.066)
  panel.add(lever)
  const h = batch(lever, textures)
  h.beam(0, 0, 0, 0, 0.13, 0, 0.032, 0xb56831, 0.032, '', true)
  h.beam(-0.085, 0.13, 0, 0.085, 0.13, 0, 0.044, 0xdd4c22, 0.044, '', true)
  for (let i = -5; i <= 5; i++)
    h.beam(i * 0.013 - 0.002, 0.13, 0, i * 0.013 + 0.002, 0.13, 0, 0.046, 0xbc471f, 0.046, '', true)
  h.flush()
  const title = paint(512, 128, (ctx, w, h) => {
    ctx.fillStyle = '#ded9c7'
    ctx.fillRect(0, 0, w, h)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#252928'
    ctx.font = 'bold 54px Arial'
    ctx.fillText('RECIRC  •  AIR', 256, 59)
    ctx.font = 'bold 33px Arial'
    ctx.fillText('ISOLEMENT    /    90°', 256, 103)
  })
  const label = new T.Mesh(
    new T.PlaneGeometry(0.384, 0.096),
    new T.MeshStandardMaterial({ map: title, roughness: 0.72 }),
  )
  label.position.set(0, 0.224, 0.017)
  panel.add(label)
  const led = new T.Mesh(new T.BoxGeometry(0.267, 0.028, 0.019), new T.MeshBasicMaterial())
  led.position.set(0, 0.138, 0.018)
  panel.add(led)
  return (g) => {
    const v = g.flight.vent
    led.material.color.set(
      v?.active ? (Math.sin(11 * g.time) > -0.37 ? 0xff4924 : 0x722312) : v?.isolated ? 0x63fac6 : 0xd9d3ba,
    )
    lever.rotation.z = (-(v?.travel || 0) * Math.PI) / 2
  }
}
