import * as T from 'three'
import { batch } from './world-batch.mjs'
import { outfit } from './earth-rooms-art.mjs'
import { loftable } from './earth-lofts.mjs'
import { programs } from './earth-program.mjs'
import { first, floorAt, riseOf, slab, storey } from './loft-plan.mjs'

// Étages visitables. La façade percée est fixe ; l'intérieur détaillé n'existe
// qu'à portée de regard, sinon des vitres sombres ferment les baies.
const shade = (c, k) => (Math.min(255, Math.round(((c >> 16) & 255) * k)) << 16) | (Math.min(255, Math.round(((c >> 8) & 255) * k)) << 8) | Math.min(255, Math.round((c & 255) * k))
const maker = (b, local, lift, yaw) => (u, y, d, W, H, D, color, key = '', turn = 0, tilt = 0, roll = 0) => {
  if (W <= 0.001 || H <= 0.001 || D <= 0.001) return
  const p = local(u, d)
  b.box(p.x, lift + y, p.z, W, H, D, color, yaw + turn, tilt, roll, key)
}
const styles = {
  nyc: { trim: 0xc9bda6, frame: 0x3c3a36 },
  monaco: { trim: 0xefe2c9, frame: 0xe7e2d6, shutter: 0x55705f, rail: true },
  utrecht: { trim: 0xe6dfd0, frame: 0xf0ede4 },
  berlin: { trim: 0xcfc8b8, frame: 0xdedacf },
}
export function masonry(b, room, u, y, d, W, H, yaw, tint) {
  const p = room.local(u, d), m = 6.2
  b.wall(p.x, y, p.z, W, H, yaw, tint, 'masonry', W / m, H / m, (u - W / 2) / m, (y - H / 2) / m)
}
export function loftFront(b, room, lofts, w, h, yaw, tint, city) {
  const box = maker(b, room.local, lofts.lift, yaw)
  const look = styles[city] ?? styles.utrecht
  const deep = 0.16, mid = -0.04, top = floorAt(lofts.count) + storey
  // Corps du mur, puis son parement aux joints continus d'un bord à l'autre.
  const clad = (u, y, W, H) => {
    if (W < 0.01 || H < 0.01) return
    box(u, y, mid, W, H, deep, tint)
    masonry(b, room, u, lofts.lift + y, mid - deep / 2 - 0.004, W, H, yaw, tint)
  }
  for (let k = 1; k <= lofts.count; k++) {
    const y = floorAt(k) - 0.02, next = y + storey
    const list = lofts.floors[k].windows
    const sill = list[0][2] + y, head = list[0][3] + y
    clad(0, (y + sill) / 2, w, sill - y)
    clad(0, (head + next) / 2, w, next - head)
    let from = -w / 2
    for (const [u, W] of [...list, [w / 2 + 1, 2]]) {
      const to = u - W / 2
      clad((from + to) / 2, (sill + head) / 2, to - from, head - sill)
      from = u + W / 2
    }
    for (const [u, W] of list) {
      const H = head - sill, m = (sill + head) / 2
      box(u, sill - 0.03, mid - 0.07, W + 0.24, 0.07, deep + 0.12, look.trim)
      box(u, head + 0.09, mid - 0.05, W + 0.28, 0.18, deep + 0.04, look.trim)
      for (const s of [-1, 1]) {
        box(u + s * (W / 2 + 0.06), m, mid - 0.045, 0.12, H, deep + 0.03, look.trim)
        box(u + s * (W / 2 - 0.025), m, mid + 0.01, 0.05, H, 0.07, look.frame)
        if (look.shutter) {
          const c = u + s * (W / 2 + 0.34)
          if (Math.abs(c) + 0.27 > w / 2) continue
          box(c, m, mid - 0.12, 0.5, H + 0.06, 0.035, look.shutter)
          for (let q = 0; q < 9; q++) box(c, sill + 0.1 + (q * (H - 0.2)) / 8, mid - 0.143, 0.4, 0.07, 0.014, shade(look.shutter, q % 2 ? 0.86 : 1.1), '', 0, 0.35)
        }
      }
      box(u, sill + 0.025, mid + 0.01, W, 0.05, 0.07, look.frame)
      box(u, head - 0.025, mid + 0.01, W, 0.05, 0.07, look.frame)
      // Garde-corps en fer, sous la ligne de tir.
      if (look.rail) {
        for (const q of [0.06, 0.2]) box(u, sill + q, mid - 0.13, W, 0.02, 0.02, 0x2d302f)
        for (let q = 0; q <= 8; q++) box(u + (q / 8 - 0.5) * W, sill + 0.13, mid - 0.13, 0.014, 0.15, 0.014, 0x2d302f)
      }
    }
    box(0, y - 0.05, mid - 0.06, w, 0.14, deep + 0.06, look.trim)
  }
  // Toiture de l'étage le plus haut : sans elle, le soleil entrerait par-dessus.
  const roof = Math.max(0.2, Math.min(1, h - lofts.lift - top - 0.1))
  box(0, top - 0.05 + roof / 2, room.depth / 2 + 0.05, room.width + 0.1, roof, room.depth, 0x6b665e)
  const rest = h - lofts.lift - top
  if (rest > 0.05) {
    // Un attique trop bas pour une fenêtre reste en maçonnerie pleine.
    const p = room.local(0, -0.1)
    if (rest < 2.6) masonry(b, room, 0, h - rest / 2, -0.1, w, rest, yaw, tint)
    else b.wall(p.x, h - rest / 2, p.z, w, rest, yaw, tint, 'facade', Math.max(1, Math.round(w / 2.79)) / 4, Math.max(1, Math.round(rest / 3.12)) / 4)
    box(0, top + 0.02, mid - 0.06, w, 0.16, deep + 0.1, look.trim)
  }
}
function veil(b, room, lofts, yaw) {
  const box = maker(b, room.local, lofts.lift, yaw)
  for (let k = 1; k <= lofts.count; k++)
    for (const [u, W, lo, hi] of lofts.floors[k].windows) {
      const y = floorAt(k) - 0.02, m = y + (lo + hi) / 2
      box(u, m, 0.01, W, hi - lo, 0.02, 0x2b383c)
      box(u, m, -0.01, 0.045, hi - lo, 0.03, 0xd8d3c5)
      box(u, m + 0.22, -0.01, W, 0.04, 0.03, 0xd8d3c5)
    }
}
const wallpaper = { sejour: [0xcfc1a4, 0xb9c0b0, 0xcbb39c], chambre: [0xb9c3c6, 0xcdb9ae, 0xc6c8b2], plateau: [0xc9ccc8], reunion: [0xbfc6c9], soins: [0xd6dfda] }
const boards = { sejour: 0x8c6a48, chambre: 0x9a7853, plateau: 0x747a7c, reunion: 0x6c7477, soins: 0xb9c6c2 }

function flight(box, b, local, s, lift, k) {
  const base = k ? floorAt(k) : 0.07, rise = floorAt(k + 1) - base
  const n = k ? 17 : 19, go = s.run / n, W = 2 * s.hw, step = rise / n
  const tone = 0x8a6747, riser = 0xd2c8b4
  for (let i = 0; i < n; i++) {
    const d = s.from + (i + 0.5) * go, y = base + (i + 1) * step
    box(s.u, y - 0.018, d - 0.012, W - 0.06, 0.036, go + 0.028, tone)
    box(s.u, y - step / 2 - 0.016, s.from + i * go + 0.01, W - 0.06, step - 0.03, 0.018, riser)
  }
  const a = Math.atan2(rise, s.run), long = Math.hypot(rise, s.run)
  for (const e of [-1, 1]) box(s.u + e * (s.hw - 0.02), base + rise / 2 - 0.02, s.from + s.run / 2, 0.045, 0.3, long, 0xb9a888, '', 0, a)
  box(s.u, base + rise / 2 - 0.2, s.from + s.run / 2, W - 0.05, 0.05, long - 0.25, 0xd6cfbf, '', 0, a)
  // Main courante et balustres du côté ouvert ; lisse murale de l'autre.
  const open = s.u - s.side * (s.hw - 0.03), rail = (u, d0, d1, y0, t, color) => {
    const at = (d) => base + ((d - s.from) / s.run) * rise + y0
    const p = local(u, d0), q = local(u, d1)
    b.beam(p.x, lift + at(d0), p.z, q.x, lift + at(d1), q.z, t, color, t, '', true)
  }
  rail(open, s.from, s.to, 0.98, 0.055, 0x5f432d)
  rail(s.u + s.side * (s.hw - 0.07), s.from + 0.2, s.to - 0.1, 0.95, 0.04, 0x5f432d)
  for (let i = 0; i < n; i++) {
    const d = s.from + (i + 0.5) * go, y = base + (i + 1) * step
    box(open, y + 0.4, d, 0.022, 0.84, 0.022, 0x34302c)
  }
  for (const [d, y] of [[s.from + 0.03, base], [s.to - 0.03, base + rise - 0.1]]) {
    box(open, y + 0.56, d, 0.085, 1.1, 0.085, 0x6a4c34)
    box(open, y + 1.13, d, 0.12, 0.05, 0.12, 0x5f432d)
  }
}
function interior(textures, room, lofts, yaw, city, economy, open) {
  const group = new T.Group()
  group.name = 'étages'
  group.position.set(room.x, 0, room.z)
  const b = batch(group, textures)
  const local = (u, d) => {
    const p = room.local(u, d)
    return { x: p.x - room.x, z: p.z - room.z }
  }
  const { lift, stair: s, count } = lofts, { width: W, depth: D } = room
  const box = maker(b, local, lift, yaw)
  const n = room.i * 31 + room.j, { accent } = programs[room.program]
  let seed = 977 + n * 1201
  const rand = () => (seed = (Math.imul(seed, 48271) >>> 0) % 2147483647) / 2147483647
  const cut = s.u - s.side * (s.hw + 0.02), far = (-s.side * W) / 2
  const lamps = []
  flight(box, b, local, s, lift, 0)
  // À plusieurs, les étages restent fermés : la volée est barrée et cela se voit.
  if (!open) for (const y of [1, 1.4, 1.8]) box(s.u, y, s.shut - 0.05, 2 * s.hw, 0.17, 0.035, 0xb99a72, '', 0, 0, (y - 1.4) * 0.12)
  for (let k = 1; k <= count; k++) {
    const y = floorAt(k), high = y + storey - slab, plan = lofts.floors[k], tall = high - y
    const wall = wallpaper[plan.use][(n + k) % wallpaper[plan.use].length], floor = boards[plan.use]
    const planks = plan.use === 'sejour' || plan.use === 'chambre'
    // Sol en lames ou en dalles, chape et sous-face, trémie ouverte.
    const deck = (u0, u1, d0, d1) => {
      const lo = Math.min(u0, u1), hi = Math.max(u0, u1)
      if (k > 1) box((lo + hi) / 2, y - 0.15, (d0 + d1) / 2, hi - lo, 0.24, d1 - d0, 0xd9d5ca)
      else box((lo + hi) / 2, y - 0.012, (d0 + d1) / 2, hi - lo, 0.014, d1 - d0, 0x6b5844)
      if (planks && !economy) {
        const m = Math.max(1, Math.round((hi - lo) / 0.14))
        for (let i = 0; i < m; i++) box(lo + ((i + 0.5) * (hi - lo)) / m, y - 0.014, (d0 + d1) / 2, (hi - lo) / m - 0.004, 0.028, d1 - d0, shade(floor, 0.9 + ((i * 7 + n) % 5) * 0.045))
      } else box((lo + hi) / 2, y - 0.014, (d0 + d1) / 2, hi - lo, 0.028, d1 - d0, floor)
    }
    deck(cut, far, 0.02, D)
    const wallSide = (s.side * W) / 2
    deck(cut, wallSide, 0.02, s.from)
    deck(cut, wallSide, s.to, D)
    for (const e of [-1, 1]) {
      box(e * (W / 2 + 0.03), y + tall / 2, D / 2, 0.1, tall + 0.3, D, wall)
      box(e * (W / 2 - 0.03), y + 0.06, D / 2, 0.02, 0.12, e === s.side ? 0.001 : D, 0xe3ddcd)
      box(e * (W / 2 - 0.045), high - 0.04, D / 2, 0.05, 0.08, D, 0xe3ddcd)
    }
    box(0, y + tall / 2, D + 0.04, W + 0.2, tall + 0.3, 0.1, wall)
    box(0, y + 0.06, D - 0.02, W, 0.12, 0.02, 0xe3ddcd)
    // Revers de la façade : allège, linteau, trumeaux, tapées et rideaux.
    const list = plan.windows, [, , lo, hi] = list[0]
    box(0, y + lo / 2, 0.075, W, lo, 0.07, wall)
    box(0, y + (hi + tall) / 2, 0.075, W, tall - hi, 0.07, wall)
    let from = -W / 2
    for (const [u, w] of [...list, [W / 2 + 1, 2]]) {
      box((from + u - w / 2) / 2, y + (lo + hi) / 2, 0.075, u - w / 2 - from, hi - lo, 0.07, wall)
      from = u + w / 2
    }
    list.forEach(([u, w], i) => {
      box(u, y + lo + 0.012, 0.09, w + 0.1, 0.03, 0.16, 0xe9e4d6)
      for (const e of [-1, 1]) box(u + e * (w / 2 + 0.035), y + (lo + hi) / 2, 0.118, 0.07, hi - lo + 0.1, 0.02, 0xe3ddcd)
      box(u, y + hi + 0.05, 0.118, w + 0.16, 0.08, 0.02, 0xe3ddcd)
      if (planks) {
        const tone = [0x8f5a45, 0x66745c, 0x9a8a63, 0x5b6a7d][(n + k) % 4]
        box(u, y + hi + 0.16, 0.17, w + 0.5, 0.025, 0.025, 0x4b3a2a)
        for (const e of [-1, 1]) for (let q = 0; q < 4; q++) box(u + e * (w / 2 + 0.05 + q * 0.055), y + 1.24, 0.17 + (q % 2) * 0.025, 0.06, 2.3, 0.03, shade(tone, q % 2 ? 0.88 : 1.05), '', (q % 2 ? 0.4 : -0.4) * e)
      } else for (let q = 0; q < 4; q++) box(u, y + hi - 0.03 - q * 0.035, 0.13, w + 0.04, 0.006, 0.05, 0xd8dad4, '', 0, 0.5)
      // Radiateur en fonte sous une fenêtre sur deux.
      if (i % 2 === 0 && Math.abs(u - s.u) > 1.1) {
        for (let q = 0; q < 9; q++) box(u - 0.36 + q * 0.09, y + 0.42, 0.165, 0.07, 0.56, 0.1, 0xdad7cc)
        box(u, y + 0.13, 0.165, 0.8, 0.03, 0.05, 0xdad7cc)
      }
    })
    for (const [u, d, a, c] of plan.walls) {
      box(u, y + tall / 2, d, a, tall, c, wall)
      const end = u - room.side * (a / 2)
      box(end, y + tall / 2, d, 0.04, tall, c + 0.05, 0xe3ddcd)
      for (const e of [-1, 1]) box(u, y + 0.06, d + e * (c / 2 + 0.008), a, 0.12, 0.016, 0xe3ddcd)
      // Un cadre côté rue, une étagère côté fond.
      box(u, y + 1.62, d - c / 2 - 0.015, 0.62, 0.46, 0.025, 0x3a3128)
      box(u, y + 1.62, d - c / 2 - 0.03, 0.54, 0.38, 0.012, [0x8fa39a, 0xc39a5c, 0x8a5343, 0x6f8494][(n + k) % 4])
      box(u, y + 1.57, d - c / 2 - 0.038, 0.54, 0.12, 0.01, [0x4e6a58, 0x77502f, 0xd2bb94, 0x3c4d5c][(n + k) % 4])
    }
    if (plan.use === 'chambre' || plan.use === 'soins') {
      // Coin d'eau carrelé : sol clair et faïence à mi-hauteur.
      const w0 = plan.walls[0], back = w0[1] + 0.07
      box(w0[0], y + 0.004, (back + D) / 2, w0[2], 0.012, D - back, 0xcfd6d2, 'tile')
      box(room.side * (W / 2 - 0.035), y + 0.7, (back + D) / 2, 0.02, 1.4, D - back - 0.02, 0xdde4e0, 'tile')
    } else if (planks) {
      const sofa = plan.fixtures.find((f) => f[5] === 'table-basse')
      if (sofa) {
        box(sofa[0], y + 0.005, sofa[1], 1.5, 0.012, 2.1, 0x7c3f35)
        box(sofa[0], y + 0.009, sofa[1], 1.22, 0.012, 1.8, 0xb99b6c)
        box(sofa[0], y + 0.013, sofa[1], 0.9, 0.012, 1.45, 0x8a4a3c)
      }
    }
    // Garde-corps de la trémie : côté ouvert, et au droit du vide en haut.
    const open = s.u - s.side * (s.hw + 0.02)
    const fence = (u0, d0, u1, d1) => {
      const m = Math.max(2, Math.round(Math.hypot(u1 - u0, d1 - d0) / 0.13))
      for (let i = 0; i <= m; i++) {
        const big = i === 0 || i === m
        box(u0 + ((u1 - u0) * i) / m, y + (big ? 0.53 : 0.48), d0 + ((d1 - d0) * i) / m, big ? 0.08 : 0.022, big ? 1.06 : 0.92, big ? 0.08 : 0.022, big ? 0x6a4c34 : 0x34302c)
      }
      const p = local(u0, d0), q = local(u1, d1)
      b.beam(p.x, lift + y + 0.97, p.z, q.x, lift + y + 0.97, q.z, 0.06, 0x5f432d, 0.06, '', true)
    }
    if (k < count) {
      flight(box, b, local, s, lift, k)
      fence(open, s.from + 0.5, open, s.to - 0.05)
    } else {
      fence(open, s.from + 0.05, open, s.to - 0.05)
      fence(open, s.from + 0.05, s.u + s.side * s.hw, s.from + 0.05)
      box(0, high + 0.1, D / 2, W, 0.2, D, 0xdedace)
    }
    // Suspensions : une par pièce, allumée par le secours de l'immeuble.
    const mid = s.side * -0.5
    for (const d of plan.walls.length ? [plan.walls[0][1] / 2, (plan.walls[0][1] + D) / 2] : [D * 0.3, D * 0.7]) {
      if (planks) {
        box(mid, high - 0.2, d, 0.014, 0.4, 0.014, dark)
        const p = local(mid, d)
        b.pipe(p.x, lift + high - 0.45, p.z, 0.36, 0.2, 0xe2d2ae)
        box(mid, high - 0.56, d, 0.2, 0.02, 0.2, 0xffe3ac, 'lit')
      } else {
        box(mid, high - 0.035, d, 0.62, 0.05, 1.24, 0xc9ccc8)
        box(mid, high - 0.064, d, 0.52, 0.012, 1.14, 0xf3f0dc, 'lit')
      }
      const p = room.local(mid, d)
      lamps.push({ x: p.x, y: lift + high - 0.6, z: p.z, radius: 6, power: 0.8, color: 0xffdca6, kind: 'room' })
    }
    outfit({ b, local, base: lift + y, yaw, fixtures: plan.fixtures, kind: programs[room.program].kind, accent, n: n + k, rand, economy })
    if (!economy) for (let q = 0; q < 6; q++) box(s.side * -(0.1 + rand() * (W / 2 - 0.7)), y + 0.004 + q * 0.0007, 0.7 + rand() * (D - 1.4), 0.21, 0.003, 0.297, q % 3 ? 0xe2ddca : 0xb9a06a, '', rand() * 3)
  }
  b.flush()
  return { group, lamps }
}
const dark = 0x26292a
const near = { open: 38, close: 52 }
// Gère les intérieurs d'un bloc : bâtis à l'approche, rendus au départ.
export function loftScenes(parent, textures, rooms, lighting, city, economy) {
  const list = rooms.map(({ room, lofts, yaw }) => {
    const panes = new T.Group()
    panes.name = 'vitres'
    const b = batch(panes, textures)
    veil(b, room, lofts, yaw)
    b.flush()
    parent.add(panes)
    lighting.receive(panes)
    return { room, lofts, yaw, panes, made: null }
  })
  const drop = (e) => {
    e.made.group.removeFromParent()
    e.made.group.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
      if (o.isInstancedMesh) o.dispose()
    })
    for (const l of e.made.lamps) lighting.lamps.delete(l)
    e.made = null
    e.panes.visible = true
  }
  parent.addEventListener('removed', () => list.forEach((e) => e.made && drop(e)))
  return (g) => {
    const p = g.phase === 'earth' ? g.player : null
    let built = false
    for (const e of list) {
      const d = p ? Math.hypot(p.x - e.room.x, p.z - e.room.z) : Infinity
      if (e.made && d > near.close) drop(e)
      else if (!e.made && d < near.open && !built) {
        // Un seul immeuble par image pour garder la cadence.
        built = true
        e.made = interior(textures, e.room, e.lofts, e.yaw, city, economy, loftable(g))
        parent.add(e.made.group)
        lighting.receive(e.made.group)
        for (const l of e.made.lamps) lighting.lamps.add(l)
        e.panes.visible = false
      }
    }
  }
}
