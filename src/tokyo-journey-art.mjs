import * as T from 'three'
import { batch } from './world-batch.mjs'
import { paint } from './world-art.mjs'
import { sign } from './paris-street.mjs'
import { destination, trainPosts } from './tokyo-journey.mjs'

const ink = 0x172b37,
  steel = 0x748489,
  ivory = 0xc6ceca,
  amber = 0xffb35e,
  mint = 0x6bfdc6,
  red = 0xff4249
const sides = [-1, 1]
function group(parent) {
  const g = new T.Group()
  parent.add(g)
  return g
}
function tunnel(parent, textures) {
  const shell = group(parent),
    b = batch(shell, textures)
  b.box(0, 6.6, -85.3, 18.05, 0.48, 18, 0x263344)
  b.box(0, -1.16, -85.3, 18.05, 0.48, 18, 0x203140)
  for (const s of sides) {
    const z = -85.3 + s * 6.66
    b.box(0, 2.38, z, 18.08, 7.77, 0.5, 0x394857, 0, 0, 0, 'rough')
    for (let i = 0; i < 6; i++) b.box(i * 3 - 7.5, 2.35, z - s * 0.34, 0.27, 7.71, 0.32, 0x263340)
    for (const y of [0.35, 0.58, 3.54, 3.87]) b.beam(-9, y, z - s * 0.56, 9, y, z - s * 0.56, 0.109, steel)
    b.box(0, 1.56, z - s * 0.46, 18, 0.29, 0.12, 0x255160)
    b.box(1, 2.62, z - s * 0.55, 4.14, 0.42, 0.25, ink)
    b.box(1, 2.63, z - s * 0.7, 3.97, 0.23, 0.087, 0xa0e7f8, 0, 0, 0, 'lit')
    b.box(-4, 0.88, z - s * 0.51, 0.75, 1.16, 0.33, 0x9c3426)
    b.box(-4, 1.29, z - s * 0.72, 0.41, 0.13, 0.09, red, 0, 0, 0, 'lit')
    for (let j = 0; j < 3; j++)
      b.box(5 + j * 0.35, 1.55, z - s * 0.59, 0.128, 0.39, 0.066, amber, 0, 0, -0.36, 'lit')
  }
  b.flush()
  // Nine copies share geometry and material buffers.
  const sections = [shell]
  for (let i = 1; i < 9; i++) {
    const c = shell.clone()
    parent.add(c)
    sections.push(c)
  }
  return (r) => {
    const distance = r.metres
    for (const [i, o] of sections.entries()) {
      const x = (i - 4) * 18 - (distance % 18)
      o.position.x = x
      o.visible = x > 56 - distance && (!r.route || x < r.remaining + destination(r.route).x - 22.1)
    }
  }
}

function platform(parent, textures, code) {
  const stage = group(parent),
    b = batch(stage, textures)
  const safe = code === 'R',
    tone = safe ? mint : amber
  const screen = safe ? '#124e53' : '#723020'
  b.box(0, -0.22, -78.6, 24, 0.43, 10.48, 0xb7b8ac, 0, 0, 0, 'rough')
  b.box(0, 3, -73.8, 24, 6.2, 0.37, 0x708482, 0, 0, 0, 'tile')
  b.box(0, 5.51, -81.3, 25, 0.33, 20, 0x303d49)
  b.box(0, 1.24, -74.08, 24, 0.26, 0.29, safe ? 0x186c65 : 0xc5531c)
  for (let i = -16; i <= 16; i++) b.box(i * 0.7, 0.053, -82.41, 0.63, 0.057, 0.37, tone, 0, 0, 0, 'lit')
  for (const s of sides) {
    b.box(s * 11.52, 2.7, -78.47, 0.36, 5.48, 10.41, ink, 0, 0, 0, 'steel')
    for (const z of [-75.2, -79, -82.08]) {
      b.box(s * 5, 2.7, z, 0.64, 5.4, 0.74, ivory)
      b.box(s * 5, 2, z, 0.72, 0.44, 0.82, safe ? 0x247667 : 0x9a3e22)
      b.box(0, 5.17, z, 23, 0.4, 0.49, steel)
      b.box(0, 4.93, z, 21, 0.14, 0.31, safe ? 0xacf7ff : 0xff9b58, 0, 0, 0, 'lit')
    }
    for (const x of [3.78, 8.16]) {
      b.box(s * x, 0.53, -74.85, 3.44, 0.15, 0.6, ink)
      b.box(s * x, 0.9, -74.58, 3.44, 0.67, 0.18, 0x215467)
      for (const pin of [-1, 1]) b.box(s * x + pin, 0.29, -74.85, 0.106, 0.54, 0.45, steel)
    }
    for (let j = 0; j < 19; j++) b.box(s * (2.25 + j * 0.467), 2.48, -74.11, 0.055, 4.78, 0.09, ink)
  }
  b.box(0, 1.43, -74.13, 3.82, 2.95, 0.36, ink)
  for (const s of sides) {
    b.box(0.81 * s, 1.42, -74.38, 1.54, 2.79, 0.16, 0x485c5d, 0, 0, 0, 'steel')
    b.box(0.81 * s, 1.69, -74.52, 1.16, 1.17, 0.085, 0x172636)
    b.box(1.75 * s, 1.42, -74.52, 0.083, 2.81, 0.06, tone, 0, 0, 0, 'lit')
    b.box(0.14 * s, 1.1, -74.57, 0.09, 0.7, 0.08, steel)
    b.pipe(1.65 * s, 0.54, -76, 0.125, 1.1, steel)
    b.pipe(1.65 * s, 1.185, -76, 0.15, 0.24, tone, 'lit')
  }
  for (const x of [-1, 0, 1]) b.box(x, 0.063, -76, 0.83, 0.052, 0.15, tone, 0, 0, 0, 'lit')
  sign(
    stage,
    0,
    3.77,
    -74.44,
    Math.PI,
    5.52,
    safe ? 'REFUGE KIRI' : 'TRIAGE EST',
    'Y',
    screen,
    'SORTIE    /    ÉVACUATION',
  )
  for (const s of sides)
    sign(
      stage,
      7.7 * s,
      3.15,
      -74.35,
      Math.PI,
      5.24,
      safe ? 'KIRI   /   04' : 'HIGASHI   /   05',
      '03',
      screen,
      'LIGNE DE NUIT',
    )
  b.flush()
  stage.visible = false
  return (r) => {
    stage.visible = r.route === code && r.remaining < 138
    if (stage.visible) stage.position.x = destination(code).x + r.remaining
  }
}

// Petits afficheurs de destination. Les deux boîtiers lisent la même
// urne et ne chargent la texture que lors d’un changement de résultat.
function ballotBoard(parent, x) {
  const map = paint(512, 128, () => {})
  const screen = new T.Mesh(
    new T.PlaneGeometry(0.71, 0.178),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  )
  screen.position.set(x, 1.73, -86.414)
  parent.add(screen)
  screen.visible = false
  const c = map.image.getContext('2d')
  let last = ''
  return (r) => {
    const b = r.ballot
    screen.visible = !!b && r.stage === 'choice'
    if (!screen.visible) return
    const caption = b.waiting.length
      ? 'ATTENTE   ' + b.waiting.map((i) => 'J' + (i + 1)).join('  ')
      : (b.R === b.S ? 'ÉGALITÉ   ' : 'DÉPART   ') + b.winner + '    ' + Math.ceil(2 * (1 - r.confirm)) + ' s'
    const key = [b.R, b.S, caption].join('/')
    if (last === key) return
    last = key
    c.fillStyle = '#0c191d'
    c.fillRect(0, 0, 512, 128)
    c.textAlign = 'center'
    c.font = 'bold 54px monospace'
    c.fillStyle = '#75ffcb'
    c.fillText('R  ' + b.R, 128, 55)
    c.fillStyle = '#ffc775'
    c.fillText('S  ' + b.S, 384, 55)
    c.fillStyle = '#e3f5ff'
    c.font = 'bold 34px monospace'
    c.fillText(caption, 256, 110, 474)
    map.needsUpdate = true
  }
}

function cabinets(parent, b) {
  const lamps = []
  for (const { x, code } of Object.values(trainPosts)) {
    const accent = code === 'R' ? mint : code === 'D' ? red : amber
    const text = code === 'R' ? 'REFUGE' : code === 'S' ? 'TRIAGE' : 'VERROU'
    const sub = code === 'D' ? 'ISOLER ARRIÈRE' : code === 'R' ? '256 m  /  ABRI' : '144 m  /  RISQUE'
    b.box(x, 1.24, -86.91, 0.68, 1.19, 0.47, ink)
    b.box(x, 1.31, -86.61, 0.49, 0.51, 0.19, steel)
    b.box(x, 1.17, -86.49, 0.33, 0.15, 0.077, accent, 0, 0, 0, 'lit')
    b.box(x, 1.55, -86.4, 0.45, 0.12, 0.19, ink)
    for (const s of sides)
      sign(
        parent,
        x + 0.06 * s,
        2.43,
        -85.42,
        (s * Math.PI) / 2,
        1.91,
        text,
        code,
        code === 'R' ? '#155047' : code === 'D' ? '#76252a' : '#76421c',
        sub,
      )
    b.box(x, 2.43, -85.42, 0.109, 0.5, 1.96, ink)
    const lamp = new T.Mesh(new T.BoxGeometry(0.154, 0.091, 1.81), new T.MeshBasicMaterial({ color: accent }))
    lamp.position.set(x, 2.119, -85.42)
    parent.add(lamp)
    lamps.push({ lamp, code, board: code !== 'D' ? ballotBoard(parent, x) : null })
  }
  return (r) => {
    for (const { lamp, code, board } of lamps) {
      board?.(r)
      const on = code === 'D' ? !r.sealed : r.sealed && (!r.route || code === r.route)
      lamp.visible = on
    }
  }
}
function lineMap(parent) {
  const chart = paint(1024, 160, (c) => {
    c.fillStyle = '#111f29'
    c.fillRect(0, 0, 1024, 160)
    c.font = '700 36px sans-serif'
    c.fillStyle = '#c2dae8'
    c.fillText('03    LIGNE DE NUIT', 34, 42)
    c.fillStyle = '#438fb1'
    c.fillRect(51, 76, 923, 9)
    for (const [x, color, caption] of [
      [85, '#f57868', 'D    VERROU'],
      [444, '#74f3c5', 'R    REFUGE'],
      [774, '#ffc471', 'S    TRIAGE'],
    ]) {
      c.fillStyle = color
      c.beginPath()
      c.arc(x, 81, 15, 0, 6.29)
      c.fill()
      c.fillText(caption, x - 39, 138)
    }
  })
  const panel = new T.Mesh(new T.PlaneGeometry(3.43, 0.536), new T.MeshBasicMaterial({ map: chart }))
  for (let i = -26; i < 30; i += 10) {
    const copy = panel.clone()
    copy.position.set(i, 2.797, -87.29)
    parent.add(copy)
  }
}

export function runningLine(parent, train, textures) {
  const moving = group(parent),
    b = batch(train, textures)
  moving.visible = false
  const roll = tunnel(moving, textures)
  const platforms = ['R', 'S'].map((c) => platform(moving, textures, c))
  const guide = cabinets(train, b)
  lineMap(train)
  const gates = []
  for (const x of [-10.5, 10.5]) {
    b.box(x, -0.06, -85.45, 1.43, 0.285, 2.73, 0x455158)
    for (const s of sides) {
      b.box(x, 1.52, -85.45 + s * 1.35, 1.09, 3.07, 1.02, ink)
      for (let j = -4; j <= 4; j++) b.box(x + j * 0.123, 1.42, -85.45 + s * 0.86, 0.062, 2.85, 0.091, steel)
      b.box(x, 2.86, -85.46, 1.24, 0.39, 3.3, ink)
      b.box(x + s * 0.624, 2.73, -85.41, 0.056, 0.076, 1.59, x < 0 ? red : mint, 0, 0, 0, 'lit')
      if (x < 0) {
        const gate = group(train),
          f = batch(gate, textures)
        f.box(x, 1.36, -85.49, 0.25, 2.69, 0.99, steel, 0, 0, 0, 'steel')
        f.box(x, 1.69, -85.49, 0.28, 0.96, 0.75, 0x202936)
        f.box(x, 0.97, -85.49, 0.318, 0.13, 0.98, 0xff603a, 0, 0, 0, 'lit')
        f.flush()
        gates.push({ s, gate })
      }
    }
  }
  const exitBeacons = []
  for (const code of ['R', 'S']) {
    const { x } = destination(code)
    const lamp = new T.Mesh(new T.BoxGeometry(2.07, 0.157, 0.41), new T.MeshBasicMaterial({ color: mint }))
    lamp.position.set(x, 2.654, -83.9)
    train.add(lamp)
    exitBeacons.push({ lamp, code })
  }
  b.flush()
  return (r) => {
    moving.visible = !!r
    for (const { gate, s } of gates) gate.position.z = s * (1.53 - 1.04 * (r?.gate ?? 0))
    for (const { lamp, code } of exitBeacons) lamp.visible = r?.route === code
    if (!r) return
    guide(r)
    roll(r)
    for (const update of platforms) update(r)
  }
}
