import { divideReward } from './operations.mjs'
import { wardGoal, wardTarget, stepWard } from './tokyo-ward.mjs'
import { board, journeyGoal, journeyTarget, travel } from './tokyo-journey.mjs'
import { focusedCase } from './search.mjs'
import { createSpace, navigator, distance, clear, street, clamp } from './sim-space.mjs'
import { safeSpawn, spawn } from './sim-actors.mjs'
import { alarm, stageTension } from './tension.mjs'
import { placeCrate } from './sim-supplies.mjs'
import { loot } from './match.mjs'

// A fictional railway terminus. The same footprints drive the shutters,
// routing, collision map and the visible depot.
export const panels = Object.fromEntries(
  [
    ['I', 0, 48, 'Interphone', 0.75, 'Décrocher'],
    ['G', 21, 36, 'Groupe diesel', 3.2, 'Amorcer le diesel · alarme'],
    ['F', -87, 82, 'Clinique', 1.45, 'Retirer le fusible de secours'],
    ['B', -76, 24, 'Sous-station', 1.8, 'Poser le fusible · silencieux'],
    ['A', -14, -32, 'Aiguillage', 2.4, 'Orienter la voie 3'],
    ['L', -40, -50, 'Secours', 2, 'Réarmer le réseau'],
    ['X', 5, -78, 'Voie 3', 1, 'Monter dans la rame'],
  ].map(([code, x, z, name, duration, action]) => [code, { code, x, z, name, duration, action }]),
)
const walls = []
function block(kind, x, z, w, d, h) {
  walls.push({ kind, x, z, w, d, h })
}
for (const x of [-106, 106]) block('tower', x, 0, 9, 220, 38)
for (const x of [-87, -53, -18, 18, 53, 87]) {
  block('tower', x, 105, 30, 12, 24 + (Math.abs(x) % 15))
  block('tower', x, -102, 31, 16, 30 + (Math.abs(x) % 25))
}
block('track', 0, -88, 220, 11, 1.3)
for (const [x, z, w, d, h] of [
  [-42, 88, 44, 17, 21],
  [46, 89, 51, 17, 33],
  [85, 83, 13, 30, 18],
  [-89, 55, 18, 27, 42],
  [-45, 46, 28, 30, 26],
  [34, 47, 19, 29, 25],
  [81, 42, 18, 37, 48],
  [-84, 13, 54, 9, 10],
  [-28, 13, 36, 9, 10],
  [60, 13, 100, 9, 10],
  [-82, -23, 16, 45, 33],
  [86, -19, 16, 36, 35],
  [-53, -35, 16, 19, 6],
  [44, -27, 34, 11, 6],
  [-25, -7, 14, 9, 5],
  [12, -50, 13, 15, 4],
])
  block('tower', x, z, w, d, h)
for (const x of [-68, -31, 30, 68]) for (const z of [-8, -62]) block('column', x, z, 1.35, 1.35, 7)
for (const [x, z, w, d] of [
  [-13, 35, 3, 7],
  [20, 66, 8, 2.5],
  [53, 57, 3, 8],
  [-69, 64, 3, 6],
  [5, -16, 3, 8],
  [-56, -70, 9, 3],
  [49, -47, 3, 8],
])
  block('van', x, z, w, d, 2.5)
for (const x of [-12, 12, 43, -42]) block('bench', x, -65, 8, 1, 1.06)
for (const { x, z, code } of Object.values(panels))
  if (code !== 'X') block('cabinet', x, z - 1.42, 1.5, 0.62, 1.67)
export const barriers = walls
export const shutters = [
  { x: 0, z: 13, w: 20, d: 0.92, h: 6 },
  { x: -51.5, z: 13, w: 11, d: 0.92, h: 6 },
]
const spaces = []
export function platformSpace(mask) {
  return (spaces[mask] ??= createSpace([...walls, ...shutters.filter((_, i) => !(mask & (1 << i)))], 0, 69))
}
const radio = (g, text) => g.events.push({ type: 'radio', text })
export function flyTokyo(g) {
  g.baseSpace = platformSpace(0)
  g.tokyo = {
    power: null,
    radio: false,
    fuse: false,
    signal: false,
    outage: false,
    called: null,
    connected: false,
    work: null,
    doors: 0,
    openedAt: null,
  }
  g.destructibles = []
  g.vehicles = []
  Object.assign(g.player, { x: 0, z: 69 })
}
export function landTokyo(g) {
  g.phase = 'tokyo'
  stageTension(g)
  // The terminal is sealed until electricity returns. Land south of the barriers.
  if (g.player.z < 23) Object.assign(g.player, street(g.player.x, 28, g))
  g.navigate = navigator(g)
  g.transport = null
  for (const [i, [x, z]] of [
    [-24, 74],
    [-76, 82],
    [62, 21],
    [17, -3],
    [31, -54],
    [-83, -64],
    [52, 33],
    [0, -72],
  ].entries())
    placeCrate(g, ['supply', 'medical', 'ammo', 'treasure'][i % 4], { x, z })
  for (const [i, [x, z]] of [
    [17, 51],
    [-22, 36],
    [-69, 37],
    [59, 64],
    [91, 69],
    [-12, 93],
    [-81, 95],
    [-16, 22],
    [68, 33],
    [67, 78],
    [-75, 54],
    [-59, 24],
    [-42, 74],
    [35, 79],
  ].entries()) {
    const loc = street(x, z, g)
    if (safeSpawn(g, loc, 12)) spawn(g, ['walker', 'sleeper', 'runner', 'walker'][i % 4], loc)
  }
  radio(g, 'Tokyo · Ici la ligne de nuit. Décrochez l’interphone du parvis.')
}
function wave(g, points, loud) {
  const count = loud ? alarm(g, points.length) : points.length
  for (let i = 0; i < count; i++) {
    const [x, z] = points[i % points.length]
    const at = street(x + (i < points.length ? 0 : 4), z, g)
    if (g.actors.length >= g.actorBudget || !safeSpawn(g, at, 9)) continue
    const a = spawn(g, ['walker', 'runner', 'walker', loud ? 'screamer' : 'sleeper'][i % 4], at)
    if (a && loud) a.rally = { ...g.player, until: g.time + 14, navigate: navigator(g) }
  }
  if (loud) {
    g.noise = { x: g.player.x, z: g.player.z, until: g.time + 9 }
    g.events.push({ type: 'call' })
  }
  g.wave++
}
export function tokyoTarget(g) {
  const q = g.tokyo
  if (q.ward) return wardTarget(g)
  if (q.journey) return journeyTarget(g)
  if (!q.radio) return panels.I
  if (!q.power)
    return q.fuse
      ? panels.B
      : distance(g.player, panels.F) < distance(g.player, panels.G)
        ? panels.F
        : panels.G
  if (!q.signal) return panels.A
  return q.outage ? panels.L : panels.X
}
export function trainState(g) {
  const q = g.tokyo
  if (q?.journey) return { x: 0, open: q.journey.open, seconds: 0 }
  const elapsed = q?.called == null ? -1 : g.time - q.called
  const motion = clamp(elapsed / 10, 0, 1)
  return {
    x: -142 * (1 - motion) ** 2,
    open: clamp((elapsed - 10) / 1.15, 0, 1),
    seconds: Math.max(0, Math.ceil(11.15 - elapsed)),
  }
}
export function tokyoGoal(g) {
  const q = g.tokyo,
    to = tokyoTarget(g)
  if (g.tokyo.assembly) return g.tokyo.assembly
  if (q.remoteWork) {
    const t = q.remoteWork
    return (
      'J' +
      (t.slot + 1) +
      ' · ' +
      panels[t.code].name +
      ' · ' +
      Math.floor((100 * t.elapsed) / panels[t.code].duration) +
      ' %'
    )
  }
  if (q.ward) return wardGoal(g)
  if (q.journey) return journeyGoal(g)
  if (q.work)
    return (
      panels[q.work.code].name +
      ' · ' +
      Math.floor((q.work.elapsed / panels[q.work.code].duration) * 100) +
      ' %'
    )
  if (q.radio && !q.power && !q.fuse) return 'G diesel · alarme   /   F fusible · discret'
  if (q.power && !q.doors) return 'Ouverture des volets'
  if (q.called != null && !g.extraction) {
    const { seconds } = trainState(g)
    return 'X · Voie 3 · ' + (seconds ? 'Train dans ' + seconds + ' s' : 'Portes ouvertes')
  }
  return to.code + ' · ' + to.name + ' · ' + Math.ceil(distance(g.player, to)) + ' m'
}
function complete(g, code) {
  const q = g.tokyo
  const pay = (amount) => {
    if (g.squad) return divideReward(g, amount)
    g.player.loot += amount
    loot(g.match, 'local', amount)
  }
  switch (code) {
    case 'I':
      q.radio = true
      radio(g, 'Groupe diesel à l’est. Pour éviter le bruit, prenez un fusible à la clinique ouest.')
      break
    case 'F':
      q.fuse = true
      g.player.medkits++
      radio(g, 'Fusible et pansement récupérés. Suivez les fils bleus jusqu’à B.')
      break
    case 'G':
    case 'B':
      g.events.push({ type: 'door', x: panels[code].x, z: panels[code].z })
      q.power = code
      q.openedAt = g.time
      pay(code === 'G' ? 100 : 205)
      if (code === 'G')
        wave(
          g,
          [
            [76, 66],
            [39, 72],
            [11, 35],
            [96, 50],
            [29, 24],
            [71, 82],
          ],
          true,
        )
      radio(
        g,
        code === 'G'
          ? 'Diesel en surcharge · Accès central ouvert'
          : 'Réseau stabilisé · Les deux accès sont sous tension',
      )
      break
    case 'A':
      q.signal = true
      pay(125)
      if (q.power === 'G') {
        q.outage = true
        wave(
          g,
          [
            [-44, -9],
            [-64, -45],
            [32, -51],
            [58, -36],
            [77, -62],
          ],
          true,
        )
        radio(g, 'Surtension · Suivez les feux de secours ambre jusqu’au levier L.')
        return
      }
      break
    case 'L':
      q.outage = false
      pay(55)
      break
    case 'X':
      return board(g)
  }
  if (q.signal && !q.outage && q.called == null) {
    q.called = g.time
    wave(
      g,
      [
        [-40, -29],
        [-62, -67],
        [65, -42],
        [51, -15],
        [18, -9],
      ],
      false,
    )
    radio(g, 'Rame de secours en approche · Voie 3. Montez au feu vert.')
    g.events.push({ type: 'call' })
  }
}
export function stepTokyo(g, input, dt, pickup, distraction) {
  const q = g.tokyo,
    p = g.player
  g.prompt = null
  if (g.decoy && g.time >= g.decoy.until) g.decoy = null
  if (input.decoy && !g.squad) distraction(g)
  if (q.ward) return stepWard(g, input, dt, pickup)
  if (q.journey) return travel(g, input, dt, pickup)
  if (q.called != null && g.time - q.called >= 8.25 && !q.braking) {
    q.braking = true
    g.events.push({ type: 'trainBrake', x: panels.X.x, z: -84 })
  }
  if (q.braking && g.time - q.called >= 10 && !q.arrived) {
    q.arrived = true
    g.events.push({ type: 'door', x: panels.X.x, z: -83 })
  }
  if (q.power && !q.doors && g.time >= q.openedAt + 1.6) {
    q.doors = q.power === 'B' ? 3 : 1
    g.baseSpace = platformSpace(q.doors)
    g.navigate = navigator(g)
    wave(
      g,
      [
        [-45, -11],
        [-9, -9],
        [34, -8],
        [-22, -44],
        [40, -65],
        [-47, -58],
        [71, -26],
        [4, -72],
        [8, -35],
      ],
      false,
    )
  }
  const near = (a) => distance(a, p) < (a.code === 'X' ? 4.5 : 2.55) && clear(p, a, 0.9, 0.9, 0.1, g)
  if (q.work && (!g.squad || q.work.slot === p.slot)) {
    const panel = panels[q.work.code]
    if (!near(panel) || input.fire || input.melee || input.sprint || input.use) {
      q.work = null
      g.extraction = null
      radio(g, 'Contact perdu · Action interrompue')
      return
    }
    q.work.elapsed += dt
    const ratio = q.work.elapsed / panel.duration
    if (g.extraction) g.extraction.progress = ratio
    if (ratio >= 1 - 1e-8) {
      q.work = null
      return complete(g, panel.code)
    }
    g.prompt = { action: 'use', text: panel.action + ' · ' + Math.ceil(100 * ratio) + ' % · Annuler' }
    return
  }
  const panel = Object.values(panels).find(near)
  if (panel) {
    if (q.work) {
      g.prompt = {
        action: 'use',
        text: 'J' + (q.work.slot + 1) + ' · ' + panels[q.work.code].name + ' en cours',
      }
      return
    }
    const id = panel.code
    if (g.squad && id === 'X' && g.extraction) return
    if (
      (id === 'I' && q.radio) ||
      (id === 'G' && q.power) ||
      (id === 'F' && (q.power || q.fuse)) ||
      (id === 'B' && q.power) ||
      (id === 'A' && q.signal) ||
      (id === 'L' && !q.outage)
    )
      return
    const reason =
      !q.radio && id !== 'I'
        ? 'D’abord l’interphone I'
        : id === 'B' && !q.fuse
          ? 'Fusible F requis'
          : id === 'A' && !q.doors
            ? 'Ouvrir la gare'
            : id === 'X' && trainState(g).open < 1
              ? 'Portes fermées'
              : null
    g.prompt = { action: 'use', text: reason || panel.action }
    if (!reason && input.use && !input.fire && !input.sprint && !input.melee) {
      if (!(g.squad && id === 'X')) q.work = { code: id, elapsed: 0, ...(g.squad ? { slot: p.slot } : {}) }
      if (id === 'X') g.extraction = { exit: { ...panel, kind: 'rail' }, progress: 0 }
      g.events.push({ type: 'build' })
    }
    return
  }
  const item = focusedCase(g, p, 2.55)
  if (item) {
    g.prompt = { action: 'use', text: 'Fouiller la caisse' }
    if (input.use) pickup(g, item)
  }
}
