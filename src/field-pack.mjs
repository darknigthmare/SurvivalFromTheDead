import * as T from 'three'
import { Surface, nylon, camo, surfaceMap } from './models-surface.mjs'
import { flightGrip } from './models-gloves.mjs'
import { tray } from './loot-art.mjs'
import { ramp } from './models-motion.mjs'
let frame, cover, zip, digits
const ink = 0x1d2325,
  sage = 0x67684c,
  edge = 0x444834
function parts() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, map: surfaceMap() })
  const g = new Surface(nylon),
    lid = new Surface(camo),
    clip = new Surface(nylon)
  g.rail(ink, 0, 0.079, 0, 0.766, 0.104, 0.493, 0.038)
  g.rail(sage, 0, 0.116, 0, 0.749, 0.115, 0.484, 0.033)
  for (const x of [-0.372, 0.372]) {
    g.rail(sage, x, 0.138, 0, 0.066, 0.148, 0.482, 0.017)
    g.rail(edge, x, 0.223, 0, 0.037, 0.018, 0.446, 0.01)
    for (let j = 0; j < 20; j++) g.box(0xb9a382, x, 0.234, (j - 9.5) * 0.021, 0.014, 0.006, 0.009)
  }
  for (const s of [-1, 1]) {
    g.rail(edge, 0, 0.139, 0.23 * s, 0.74, 0.148, 0.049, 0.015)
    g.rail(sage, 0, 0.192, 0.23 * s, 0.745, 0.042, 0.054, 0.009)
    for (let i = 0; i < 36; i++) g.box(0xc9bb9e, (i - 17.5) * 0.02, 0.216, 0.233 * s, 0.009, 0.006, 0.013)
    g.rail(sage, 0.122 * s, 0.179, 0, 0.013, 0.081, 0.423, 0.004)
    g.rail(ink, 0.233 * s, 0.137, 0.258, 0.052, 0.158, 0.016, 0.006)
    g.rail(0xb9a87a, 0.233 * s, 0.161, 0.268, 0.067, 0.042, 0.012, 0.005)
    g.rail(edge, 0.233 * s, 0.164, 0.277, 0.039, 0.037, 0.007, 0.002)
  }
  g.rail(ink, 0, 0.179, 0, 0.704, 0.049, 0.012)
  lid.rail(ink, 0, 0, 0.231, 0.764, 0.046, 0.483, 0.021)
  lid.rail(sage, 0, 0.018, 0.231, 0.746, 0.055, 0.457, 0.021)
  for (let j = 0; j < 5; j++) lid.rail(edge, 0, 0.047, 0.086 + j * 0.069, 0.682, 0.013, 0.031)
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 0.219
    lid.rail(sage, x, -0.036, 0.233, 0.201, 0.026, 0.354, 0.009)
    for (let i = 0; i < 8; i++) lid.rail(ink, x, -0.054, 0.102 + i * 0.036, 0.199, 0.012, 0.016, 0.004)
    lid.rail(edge, x, -0.065, 0.205, 0.05, 0.016, 0.302, 0.005)
    lid.rail(0xbcab7b, x, -0.073, 0.32, 0.067, 0.016, 0.048)
    lid.rail(ink, x, -0.082, 0.32, 0.045, 0.009, 0.024)
  }
  clip.rail(0xb8a179, 0, 0.009, 0, 0.042, 0.022, 0.028, 0.004)
  clip.rail(ink, 0, 0.036, 0.008, 0.021, 0.047, 0.014)
  clip.tube(0xed8d43, [0, 0.037, 0], [0, 0.089, 0.013], 0.009, 8)
  frame = new T.Mesh(g.build(0.36), mat)
  cover = new T.Mesh(lid.build(0.29), mat)
  zip = new T.Mesh(clip.build(0.35), mat)
  digits = flightGrip(-1)
  digits.userData.hold(0.62)
  digits.getObjectByName('Commande de frein').visible = false
  digits.rotation.set(-0.27, -0.11, -0.26)
}
export function fieldPack() {
  if (!frame) parts()
  const root = new T.Group(),
    flap = cover.clone(),
    tab = zip.clone(),
    glove = digits.clone()
  glove.name = 'Tirette en main'
  flap.name = 'Rabat à sangles'
  flap.position.set(0, 0.255, -0.228)
  root.add(frame.clone(), flap, tab, glove)
  const contents = tray(root)
  root.userData.animate = ({ opened: t, manifest: c }) => {
    const pull = ramp(t, 0.04, 0.48),
      flip = ramp(t, 0.4, 1)
    flap.rotation.x = -1.935 * flip
    const x = 0.365 - 0.73 * pull
    tab.position.set(x, 0.227, 0.232)
    glove.position.set(x, 0.34, 0.29 + ramp(t, 0.49, 0.79) * 0.305)
    glove.visible = t < 0.789
    contents(flip, c)
  }
  return root
}
