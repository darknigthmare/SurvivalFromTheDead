import * as T from 'three'
import { paint as canvas } from './world-art.mjs'
import { batch } from './world-batch.mjs'
import { sign } from './paris-street.mjs'
import { bridges, leafAngle } from './earth-cycle.mjs'

const sides = [-1, 1]
const bronze = 0x9a633a,
  ink = 0x1d2429,
  chrome = 0x99a6a7,
  paint = 0x146857,
  yellow = 0xefbc43
function group(p, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  p.add(g)
  return g
}

function wheel(parent, textures, z) {
  const w = group(parent, 0, 0.345, z)
  for (const [r, tube, color] of [
    [0.321, 0.024, 0x211f20],
    [0.297, 0.012, chrome],
    [0.313, 0.003, 0xe5dcaf],
  ]) {
    const t = new T.Mesh(
      new T.TorusGeometry(r, tube, 8, 42),
      new T.MeshStandardMaterial({ color, roughness: 0.72 }),
    )
    t.rotation.y = Math.PI / 2
    w.add(t)
  }
  const b = batch(w, textures)
  b.beam(-0.073, 0, 0, 0.073, 0, 0, 0.046, chrome, 0.046, '', true)
  for (let i = 0; i < 32; i++) {
    const s = i % 2 ? 1 : -1,
      a = (i * Math.PI) / 16
    b.beam(s * 0.04, 0, 0, 0, Math.cos(a) * 0.294, Math.sin(a) * 0.294, 0.0037, chrome)
    if (i === 4 || i === 20)
      b.box(0, Math.cos(a) * 0.245, Math.sin(a) * 0.245, 0.019, 0.042, 0.08, 0xffaa22, 0, -a)
  }
  b.flush()
  return w
}

function cockpit(bike) {
  const rig = group(bike)
  const b = batch(rig, {})
  const cuff = 0x342f28,
    glove = 0x202426,
    trim = 0x49483d
  const tube = (a, c, r, tint) => b.beam(...a, ...c, r, tint, r, '', true)
  for (const s of sides) {
    const x = s * 0.364
    tube([s * 0.31, 1.023, 0.245], [s * 0.35, 1.184, -0.127], 0.129, 0x514f3f)
    for (let i = 0; i < 5; i++) {
      const u = i * 0.045
      tube(
        [s * (0.353 - u * 0.067), 1.179 - u * 0.42, -0.114 + u],
        [s * (0.349 - u * 0.067), 1.165 - u * 0.42, -0.092 + u],
        0.143 - i * 0.002,
        cuff,
      )
    }
    tube([s * 0.348, 1.167, -0.09], [s * 0.362, 1.218, -0.223], 0.087, glove)
    tube([s * 0.348, 1.171, -0.101], [s * 0.356, 1.198, -0.166], 0.117, trim)
    tube([s * 0.355, 1.175, -0.118], [s * 0.36, 1.193, -0.151], 0.119, glove)
    b.box(s * 0.36, 1.244, -0.145, 0.072, 0.036, 0.047, ink, 0, -0.31)
    b.box(s * 0.36, 1.265, -0.145, 0.046, 0.006, 0.02, 0x827d64, 0, -0.31)
    tube([x - s * 0.048, 1.219, -0.222], [x + s * 0.049, 1.219, -0.199], 0.087, glove)
    tube([x - s * 0.029, 1.201, -0.175], [x - s * 0.067, 1.193, -0.256], 0.029, trim)
    for (let i = 0; i < 4; i++) {
      const offset = (i - 1.5) * 0.023
      const u = x + s * offset,
        z = -0.255 + offset * 0.32
      tube([u, 1.235, z + 0.052], [u, 1.252, z + 0.003], 0.025, trim)
      tube([u, 1.252, z + 0.003], [u, 1.236, z - 0.034], 0.024, glove)
      tube([u, 1.236, z - 0.034], [u, 1.197, z - 0.033], 0.021, glove)
    }
  }
  b.flush()
  // The world-space grips coincide with the third person skeleton.
  // Show the detailed cuffs only when the camera is inside that skeleton.
  for (const m of rig.children) {
    const n = m.count
    m.onBeforeRender = (_renderer, _scene, camera) => {
      m.count =
        Math.hypot(camera.position.x - bike.position.x, camera.position.z - bike.position.z) < 1.07 ? n : 0
    }
  }
  const screen = canvas(256, 126, () => {})
  const lcd = new T.Mesh(new T.PlaneGeometry(0.111, 0.07), new T.MeshBasicMaterial({ map: screen }))
  lcd.position.set(0, 1.231, -0.35)
  lcd.rotation.x = -Math.PI * 0.5 + 0.34
  bike.add(lcd)
  let previous
  return (v) => {
    rig.visible = v.mounted
    const speed = Math.round(v.speed * 3.6)
    if (previous === speed) return
    previous = speed
    const c = screen.image.getContext('2d')
    c.fillStyle = '#19282a'
    c.fillRect(0, 0, 256, 126)
    c.fillStyle = '#9bffcc'
    c.font = 'bold 110px monospace'
    c.fillText(String(speed).padStart(2, '0'), 8, 100)
    c.font = 'bold 35px sans-serif'
    c.fillText('km/h', 145, 96)
    for (let i = 0; i < 6; i++) c.fillRect(147 + i * 15, 42, 11, i <= speed / 8 ? 17 : 5)
    screen.needsUpdate = true
  }
}

function bicycle(parent, textures) {
  const bike = group(parent)
  bike.name = 'UV-03'
  const b = batch(bike, textures)
  const tube = (u, v, r, color) => b.beam(...u, ...v, r, color, r, '', true)
  const wheels = [wheel(bike, textures, -0.568), wheel(bike, textures, 0.54)]
  const rear = [0, 0.345, 0.54],
    joint = [0, 0.322, 0],
    head = [0, 0.905, -0.394],
    seat = [0, 0.795, 0.132]
  tube(joint, head, 0.059, paint)
  tube([0, 0.647, 0.085], [0, 0.812, -0.419], 0.049, paint)
  tube([0, 0.706, -0.456], head, 0.067, paint)
  tube(joint, seat, 0.053, paint)
  tube(seat, [0, 0.909, 0.164], 0.034, chrome)
  b.box(0, 0.914, 0.192, 0.208, 0.073, 0.193, 0x5d3523)
  b.box(0, 0.917, 0.076, 0.087, 0.063, 0.151, bronze)
  for (const s of sides) {
    const end = [s * 0.056, rear[1], rear[2]]
    tube(end, seat, 0.023, paint)
    tube(end, joint, 0.026, paint)
    tube([s * 0.056, 0.345, -0.568], [s * 0.036, 0.73, -0.452], 0.033, paint)
    tube([s * 0.101, 0.471, -0.176], [s * 0.13, 0.471, -0.193], 0.03, chrome)
    tube(end, [s * 0.102, 0.768, 0.656], 0.014, chrome)
    tube([s * 0.102, 0.768, 0.3], [s * 0.102, 0.768, 0.714], 0.014, ink)
    b.box(s * 0.141, 0.583, 0.5, 0.136, 0.328, 0.295, 0x505c45)
    b.box(s * 0.149, 0.734, 0.5, 0.159, 0.059, 0.329, 0x3e4634)
    for (const z of [0.411, 0.601]) b.box(s * 0.211, 0.579, z, 0.012, 0.33, 0.027, bronze)
  }
  for (const z of [0.313, 0.421, 0.538, 0.667]) b.box(0, 0.766, z, 0.213, 0.015, 0.022, ink)
  b.box(0, 0.758, 0.721, 0.107, 0.041, 0.018, 0xff4924, 0, 0, 0, 'lit')
  for (const z of [-0.568, 0.54]) {
    for (let i = -9; i < 10; i++) {
      const a = i * 0.142
      b.box(0, 0.345 + 0.369 * Math.cos(a), z + 0.369 * Math.sin(a), 0.068, 0.011, 0.059, paint, 0, a)
    }
  }
  tube(head, [0, 1.165, -0.329], 0.029, chrome)
  for (const s of sides) {
    tube([0, 1.163, -0.33], [s * 0.3, 1.209, -0.277], 0.027, chrome)
    tube([s * 0.282, 1.207, -0.272], [s * 0.434, 1.207, -0.218], 0.043, 0x442f25)
    tube([s * 0.28, 1.177, -0.301], [s * 0.413, 1.174, -0.282], 0.011, chrome)
    tube([s * 0.28, 1.177, -0.301], [s * 0.129, 0.91, -0.441], 0.007, ink)
    tube([s * 0.129, 0.91, -0.441], [s * 0.035, 0.65, -0.489], 0.007, ink)
    b.box(s * 0.292, 1.205, -0.265, 0.028, 0.052, 0.059, ink)
  }
  b.box(0, 1.184, -0.36, 0.129, 0.072, 0.126, ink, 0, 0.34)

  b.box(0, 0.899, -0.482, 0.107, 0.113, 0.135, ink)
  b.box(0, 0.897, -0.551, 0.099, 0.098, 0.021, 0xfff1cf, 0, 0, 0, 'lit')
  b.pipe(0.207, 1.238, -0.294, 0.081, 0.066, chrome)
  b.pipe(0.207, 1.275, -0.294, 0.063, 0.019, bronze)
  for (const s of sides) tube([0.064, 0.322 + s * 0.092, 0], [0.064, 0.345 + s * 0.033, 0.54], 0.017, ink)
  const crank = group(bike, 0, 0.322, 0)
  const c = batch(crank, textures),
    pedals = []
  for (const s of sides) {
    c.beam(s * 0.071, 0, 0, s * 0.081, s * 0.165, 0, 0.031, chrome)
    const pedal = group(crank, s * 0.147, s * 0.165, 0)
    const e = batch(pedal, textures)
    e.box(0, 0, 0, 0.132, 0.029, 0.094, ink)
    e.box(0, 0, 0.048, 0.095, 0.017, 0.007, yellow)
    e.flush()
    pedals.push(pedal)
  }
  c.flush()
  b.flush()
  sign(bike, 0, 0.657, 0.738, 0, 0.246, 'UV-03', 'V', '#0b4845')
  bike.traverse((m) => {
    if (m.isMesh) {
      m.castShadow = true
      m.receiveShadow = true
    }
  })
  const hands = cockpit(bike)
  return (g) => {
    const v = g.earth?.bike
    bike.visible = !!v && Math.hypot(g.player.x - v.x, g.player.z - v.z) < 134
    if (!bike.visible) return
    hands(v)
    bike.position.set(v.x, 0.019, v.z)
    bike.rotation.set(0, v.yaw, v.mounted ? 0 : -0.096, 'YXZ')
    for (const w of wheels) w.rotation.x = -v.metres / 0.345
    crank.rotation.x = -v.angle
    for (const p of pedals) p.rotation.x = v.angle
  }
}

function lift(parent, textures, b, i) {
  const root = group(parent, b.x, 0, b.z)
  root.rotation.y = b.yaw
  const t = batch(root, textures),
    moving = []
  const length = b.half,
    width = b.width
  t.box(0, 0.016, 0, 2 * length + 0.08, 0.047, width + 0.4, 0x255461)
  for (const side of sides) {
    const end = side * length
    t.box(end + side * 0.37, 0.017, 0, 0.85, 0.063, width + 0.49, 0x8e9489)
    const leaf = group(root, end, 0.04, 0)
    const board = batch(leaf, textures)
    board.box(-end * 0.5, -0.149, 0, length, 0.334, width, 0x4b575a, 0, 0, 0, 'steel')
    for (let j = 0; j < length - 0.4; j += 0.55)
      board.box(-side * (j + 0.26), 0.025, 0, 0.49, 0.032, width - 0.13, 0x54605c)
    const barrier = group(root, side * (length + 0.91), 0.88, -(width + 0.37) / 2)
    const gate = batch(barrier, textures)
    gate.box(0, 0, (width + 0.37) / 2, 0.143, 0.152, width + 0.37, 0xddd8bb)
    for (let j = -width / 2; j < width / 2; j += 0.57)
      gate.box(0, 0, j + (width + 0.37) / 2, 0.16, 0.155, 0.245, 0xb33e24)
    gate.flush()
    for (const edge of sides) {
      const z = edge * (width * 0.5 - 0.045)
      const m = Math.ceil(length / 1.26)
      for (let j = 0; j <= m; j++) board.pipe((-end * j) / m, 0.608, z, 0.113, 1.16, ink)
      for (const h of [0.24, 0.64, 1.12])
        board.box(-end * 0.5, h, z, length, 0.069, 0.078, h > 1 ? yellow : ink)
      board.box(-end * 0.5, 0.032, z - edge * 0.18, length, 0.06, 0.098, 0xf6da85)
      t.box(end, 0.807, z, 0.53, 1.63, 0.37, ink)
      t.box(end, 0.735, z, 0.57, 0.45, 0.384, yellow, 0, 0, 0, 'caution')
      t.pipe(end, 2.24, z, 0.121, 1.8, chrome)
      t.box(end, 3.06, z, 0.37, 0.756, 0.32, ink)
      t.box(side * (length + 0.91), 0.535, z, 0.27, 1.07, 0.31, paint)
      t.box(end, 5.08, z, 0.27, 4.76, 0.25, 0x53646a)
      t.beam(end, 7.36, z, end + side * 2.7, 1.47, z, 0.119, ink)
      const cable = group(root)
      const rope = batch(cable, textures)
      rope.box(0, 0.5, 0, 0.038, 1, 0.038, chrome)
      rope.flush()
      const light = new T.Mesh(new T.BoxGeometry(0.4, 0.226, 0.199), new T.MeshBasicMaterial())
      root.add(light)
      moving.push((value, go) => {
        light.position.set(end, go ? 2.894 : 3.214, z)
        light.material.color.setHex(go ? 0x69ff9c : 0xff391e)
        const x = end * 0.83 * Math.cos(value)
        const dy = 7.36 - 0.04 - Math.abs(end) * 0.83 * Math.sin(value)
        cable.position.set(end - x, 7.36 - dy, z)
        cable.rotation.z = -Math.atan2(x, dy)
        cable.scale.y = Math.hypot(x, dy)
      })
    }
    t.box(end, 7.36, 0, 0.34, 0.28, width + 0.35, 0x37484c)
    t.box(end, 5.77, 0, 0.22, 0.85, width + 0.29, ink)
    sign(
      root,
      end + 0.123 * side,
      5.77,
      0,
      (side * Math.PI) / 2,
      Math.min(width + 0.28, 3.8),
      'PONT MOBILE',
      b.code,
      '#175250',
      'ATTENDRE LE VERT',
    )
    board.flush()
    moving.push((value, go) => {
      leaf.rotation.z = -side * value
      barrier.rotation.x = -Math.PI * 0.5 * (1 - Math.min(1, value / 0.19))
    })
  }
  t.flush()
  return (g) => {
    root.visible = !!g.earth?.locks && Math.abs(g.player.x - b.x) < 225
    if (!root.visible) return
    const s = g.earth.locks[i]
    const theta = leafAngle(b, s.lift)
    for (const move of moving) move(theta, s.lift === 0)
  }
}
export function canals(parent, textures) {
  const bike = bicycle(parent, textures)
  const spans = bridges.map((b, i) => lift(parent, textures, b, i))
  return (g) => {
    bike(g)
    for (const update of spans) update(g)
  }
}
