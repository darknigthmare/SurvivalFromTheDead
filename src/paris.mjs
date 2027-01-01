import { parisPulse } from './distant-horde.mjs'
import { access, entries, relay, pier, obstacles, gate } from './seine-layout.mjs'
import { divideReward } from './operations.mjs'
import { readyForTransit } from './team-carry.mjs'
import { clear, createSpace, distance, navigator, street } from './sim-space.mjs'
import { safeSpawn, spawn } from './sim-actors.mjs'
import { placeCrate } from './sim-supplies.mjs'
import { loot } from './match.mjs'
import {
  landing,
  clock,
  west,
  east,
  switchboard,
  bypass,
  line,
  slip,
  hatches,
  parisObstacles,
  catacombs,
  contacts,
  sleepers,
  provisions,
  parcels,
} from './paris-layout.mjs'

let surface, lower, bridges, restricted
export function parisSpace(below = false, river = false, closed = false) {
  if (river)
    return closed
      ? (restricted ??= createSpace([...obstacles, gate], 47, 83))
      : (bridges ??= createSpace(obstacles, 47, 83))
  return below
    ? (lower ??= createSpace(catacombs, 0, -35))
    : (surface ??= createSpace(parisObstacles, landing.x, landing.z))
}
const say = (g, text, type = 'radio') => g.events.push({ type, text })
const reach = (g, target, range = 2.65) =>
  distance(g.player, target) <= range && clear(g.player, target, 0, 0, 0, g)
const radius = 4.55
const waiting = 8

export function flyParis(g) {
  g.baseSpace = parisSpace()
  g.vehicles = []
  g.destructibles = []
  if (g.squad) {
    for (const p of g.squad) p.z = landing.z
  } else Object.assign(g.player, landing)
  g.paris = {
    below: false,
    river: false,
    closed: false,
    relayed: false,
    receiver: false,
    west: false,
    east: false,
    double: false,
    descents: 0,
    powered: false,
    secure: false,
    waves: new Set(),
    pending: [],
    recording: null,
    copy: 0,
    hidden: null,
    gateUntil: 0,
    pursued: 0,
  }
}

function populate(g, enemies, boxes) {
  for (const [x, z, kind] of enemies) {
    const spot = { x, z }
    if (safeSpawn(g, spot, 12)) spawn(g, kind, spot)
  }
  for (const [x, z, kind] of boxes) placeCrate(g, kind, { x, z })
}
export function landParis(g) {
  g.phase = 'paris'
  g.transport = null
  populate(g, contacts, provisions)
  say(g, 'Jules · Cherchez mon récepteur au pied de la grande horloge.')
}

const cells = {
  relay: [
    [-55, -57, 'runner'],
    [-63, -91, 'walker'],
    [-40, -81, 'screamer'],
  ],
  pier: [
    [49, -72, 'runner'],
    [92, -77, 'armored'],
    [66, -55, 'walker'],
    [44, -58, 'runner'],
  ],
  west: [
    [-80, -14, 'runner'],
    [-63, -32, 'walker'],
    [-68, -44, 'runner'],
    [-94, -15, 'walker'],
  ],
  dock: [
    [-26, -59, 'walker'],
    [22, -69, 'runner'],
    [14, -58, 'walker'],
    [-26, -73, 'runner'],
    [-34, -70, 'walker'],
  ],
  double: [
    [-15, -71, 'armored'],
    [23, -59, 'screamer'],
  ],
}

function alert(g, target, id) {
  const q = g.paris
  g.noise = { ...target, until: g.time + 10 }
  if (q.waves.has(id)) return
  q.waves.add(id)
  g.wave++
  for (const [x, z, kind] of cells[id]) {
    const point = street(x, z, g)
    if (
      g.actors.length + q.pending.length >= g.actorBudget ||
      !safeSpawn(g, point, 11) ||
      g.actors.some((e) => distance(e, point) < 1.9)
    )
      continue
    const e = spawn(g, kind, point)
    if (e) e.enlisted = true
  }
}

function storeLayer(g) {
  return {
    waiting: g.paris.pending,
    actors: g.actors,
    crates: g.crates,
    scents: g.scents ?? [],
    noise: g.noise,
    decoy: g.decoy,
  }
}

// Les galeries conservent leurs objets fouillés et leurs victimes comme la
// rue. Les poursuivants proches empruntent le même accès avec un délai.
function changeLayer(g, hatch) {
  const q = g.paris,
    p = g.player
  if (!together(g, hatch)) return
  const previous = storeLayer(g)
  const following = g.actors
    .filter(
      (a) =>
        a.hp &&
        !a.sleep &&
        !a.call &&
        !a.vault &&
        distance(a, hatch) < 9 &&
        clear(a, hatch, 0, 0, a.radius, g),
    )
    .slice(0, 2)
  q.below = !q.below
  if (q.below) q.descents++
  g.baseSpace = parisSpace(q.below)
  g.navigate = navigator(g)
  const { waiting: pending = [], ...next } = q.hidden ?? {
    actors: [],
    crates: [],
    scents: [],
    noise: null,
    decoy: null,
  }
  q.pending = pending
  Object.assign(g, next)
  Object.assign(p, { x: hatch.x, z: hatch.z, y: 0, vy: 0, speed: 0 })
  p.yaw = q.below ? (hatch === hatches[0] ? 0 : hatch === hatches[1] ? Math.PI / 2 : Math.PI) : Math.PI
  p.pitch = 0
  if (g.squad) arrive(g, hatch)
  if (!q.hidden) populate(g, sleepers, parcels)
  q.hidden = previous
  // Ne jamais dupliquer une entité lors d’un changement de scène.
  for (const actor of following) {
    if (g.actors.length + q.pending.length >= g.actorBudget) break
    previous.actors.splice(previous.actors.indexOf(actor), 1)
    Object.assign(actor, {
      x: p.x + (q.pending.length % 2 ? -1.35 : 1.35),
      z: p.z - 0.66,
      y: 0,
      target: null,
      waypoint: null,
      think: 0,
      attack: 0,
      pushX: 0,
      pushZ: 0,
      lastSeen: null,
      rally: null,
      enlisted: true,
      cooldown: 0.84,
      arriveAt: g.time + 1.4 + q.pending.length * 0.48,
    })
    q.pursued++
    q.pending.push(actor)
  }
  g.horde = g.actors.filter((a) => a.hp).length
  q.gateUntil = g.time + 1.15
  q.previous = hatch
  g.prompt = null
  say(
    g,
    (q.below ? 'Galeries · ' : 'Surface · ') +
      hatch.name +
      (following.length ? ' · Infectés sur vos traces' : ''),
  )
}
function charge(g, amount) {
  if (g.squad) return divideReward(g, amount)
  loot(g.match, 'local', amount)
  g.player.loot += amount
}
function recorded(g, beacon) {
  const q = g.paris
  if (beacon === line) {
    q.secure = true
    q.recording = null
    q.copy = 0
    say(g, 'Last Horizon · Ligne sécurisée. À 06 h 17, le second pilote appelait depuis le sol.')
    return
  }
  q[beacon.key] = true
  q.double = q.west && q.east
  q.recording = null
  q.copy = 0
  charge(g, q.double ? 220 : 120)
  if (q.double) say(g, 'Jules · Trois minutes d’écart. Même piste, même immatriculation.')
  else say(g, 'Jules · Signal de ' + beacon.stamp + ' reçu. Gagnez le quai ou vérifiez l’autre piste.')
}
function progress(g, dt) {
  const q = g.paris
  if (q.recording) {
    if (!reach(g, q.recording, 2.8)) {
      q.recording = null
      q.copy = 0
      say(g, 'Fréquence perdue · Revenez au poste', 'message')
    } else {
      q.copy = Math.min(1, q.copy + dt / q.recording.duration)
      if (q.copy >= 1 - 1e-8) recorded(g, q.recording)
    }
  }
  if (!g.extraction) return
  const exit = q.river ? pier : slip
  if (g.squad) {
    const crew = g.squad.filter((p) => !p.left),
      ride = g.extraction
    const here = (p) => distance(p, exit) <= radius && clear(p, exit, 0, 0, 0, g)
    if (!crew.some((p) => p.hp && !p.disconnected && here(p))) {
      g.extraction = null
      say(g, 'Départ annulé · Équipe éloignée')
      return
    }
    ride.ready = crew.filter((p) => readyForTransit(p) && here(p)).length
    ride.total = crew.length
    if (ride.ready < ride.total) {
      ride.progress = 0
      return
    }
  } else if (!reach(g, exit, radius)) {
    g.extraction = null
    say(g, 'Vedette rappelée · Revenez dans le cercle du quai', 'message')
    return
  }
  g.extraction.progress += dt / waiting
  if (g.extraction.progress >= 1 - 1e-8) return 'extracted'
}

function nearby(g, input, pickup) {
  const q = g.paris
  const use = (text, action) => {
    if (input.use) action()
    else g.prompt = { action: 'use', text }
  }
  const locked = (text) => {
    g.prompt = { action: 'use', text }
  }
  if (q.recording || g.extraction) {
    // Une opération partagée ne doit pas geler les sacoches des équipiers.
    if (g.squad) return supply(g, pickup, use)
    return
  }
  if (q.river) {
    const back = entries.findIndex((e) => reach(g, e))
    if (back >= 0 && g.time >= q.gateUntil) return use('Retour sur la rive gauche', () => cross(g, back))
    if (!q.relayed && reach(g, relay))
      return use('Rétablir la coordination du secteur', () => {
        q.relayed = true
        charge(g, 320)
        say(g, 'Rive droite · Partez au nord, ou revenez vers la rive gauche')
        if (!q.secure) alert(g, relay, 'relay')
      })
    if (reach(g, pier, radius)) {
      if (!q.relayed) return locked('Activez la coordination R')
      return use('Départ nord · Tenez 8 s', () => {
        g.extraction = { exit: pier, progress: 0 }
        alert(g, pier, 'pier')
        g.events.push({ type: 'call' })
      })
    }
  } else if (!q.below) {
    const index = access.findIndex((e) => reach(g, e))
    if (index >= 0 && g.time >= q.gateUntil) {
      if (!q.east && !q.west) return locked('Traversée après réception du signal O ou E')
      return use('Traverser la Seine · ' + access[index].name, () => cross(g, index))
    }
  }
  const hatch = !q.river && hatches.find((s) => reach(g, s))
  if (hatch) {
    if (g.time >= q.gateUntil)
      return use(hatch.code + ' · ' + (q.below ? 'Remonter vers ' : 'Descendre sous ') + hatch.name, () =>
        changeLayer(g, hatch),
      )
    return
  }
  if (q.below && !q.secure && reach(g, line, 2.8)) {
    if (!q.receiver) return locked('Récepteur requis · Horloge J')
    return use('Sécuriser la vedette · Ligne directe, 3 s', () => {
      q.recording = line
      g.noise = { ...line, until: g.time + 5 }
    })
  }
  if (!q.river && !q.powered && reach(g, q.below ? bypass : switchboard))
    return use('Alimenter la verrière', () => {
      q.powered = true
      say(g, 'Verrière alimentée · Poste E disponible')
    })
  if (!q.below && !q.river) {
    if (!q.receiver && reach(g, clock))
      return use('Prendre le récepteur de Jules', () => {
        q.receiver = true
        say(g, 'Jules · Boulevard à l’ouest ou verrière à l’est. Un seul signal suffit.')
      })
    for (const beacon of [west, east])
      if (!q[beacon.key] && reach(g, beacon, 2.8)) {
        if (!q.receiver) return locked('Récepteur requis · Horloge J')
        if (beacon === east && !q.powered) return locked('Poste E hors service · Disjoncteur D')
        return use(
          'Capter ' + beacon.stamp + ' · ' + (beacon === west ? '5 s, alarme' : '2,5 s, silencieux'),
          () => {
            q.recording = beacon
            if (beacon === west) alert(g, beacon, 'west')
          },
        )
      }
    if (reach(g, slip, radius)) {
      if (!q.receiver) return locked('Récepteur requis · Horloge J')
      if (!q.west && !q.east) return locked('Captez le signal O ou E')
      return use('Appeler la vedette · Tenez 8 s', () => {
        g.extraction = { exit: slip, progress: 0 }
        alert(g, slip, 'dock')
        if (q.double && !q.secure) alert(g, slip, 'double')
        g.events.push({ type: 'call' })
      })
    }
  }
  supply(g, pickup, use)
}
function supply(g, pickup, use) {
  let best = 2.53,
    crate
  for (const c of g.crates)
    if (reach(g, c, best)) {
      crate = c
      best = distance(g.player, c)
    }
  if (crate)
    use(
      crate.flight
        ? 'Colis Aster 07'
        : { medical: 'Soins', treasure: 'Objets de valeur', ammo: 'Munitions', supply: 'Provisions' }[
            crate.kind
          ],
      () => pickup(g, crate),
    )
}

function pulse(g) {
  parisPulse(g)
  const q = g.paris
  if (
    q.river &&
    !q.closed &&
    !q.secure &&
    g.time >= q.failureAt &&
    ![...(g.squad ?? [g.player]), ...g.actors].some((p) => Math.abs(p.x + 41) < 9 && Math.abs(p.z - 39) < 2)
  ) {
    q.closed = true
    g.baseSpace = parisSpace(false, true, true)
    g.navigate = navigator(g)
    say(g, 'Pont des Cendres condamné · Passerelle ouverte à l’est')
  }
  const pending = g.paris.pending
  while (pending.length && pending[0].arriveAt <= g.time && g.actors.length < g.actorBudget) {
    g.actors.push(pending.shift())
    ++g.horde
  }
  if (g.decoy && g.time >= g.decoy.until) g.decoy = null
}

export function stepParis(g, input, dt, pickup, distraction) {
  g.prompt = null
  pulse(g)
  if (input.decoy) distraction(g)
  nearby(g, input, pickup)
  return progress(g, dt)
}

export function parisTarget(g) {
  const q = g.paris
  if (q.river) return q.relayed ? pier : relay
  if (q.below) {
    if (q.recording === line) return line
    if (q.west || q.east) return hatches[2]
    if (!q.receiver) return hatches[0]
    if (!q.powered) return bypass
    return hatches[1]
  }
  if (!q.receiver) return clock
  if (q.east || q.west) return slip
  if (q.recording) return q.recording
  return g.player.x > 0 ? (q.powered ? east : switchboard) : west
}
export function parisGoal(g) {
  const q = g.paris
  if (g.extraction?.ready < g.extraction?.total)
    return 'Évacuation · ' + g.extraction.ready + '/' + g.extraction.total
  if (q.river && !g.extraction) {
    const obj = parisTarget(g)
    return (
      obj.code +
      ' · ' +
      obj.name +
      ' · ' +
      Math.ceil(distance(g.player, obj)) +
      ' m' +
      (q.closed
        ? ' · Pont est'
        : q.secure
          ? ''
          : ' · Fermeture ouest ' + Math.max(0, Math.ceil(q.failureAt - g.time)) + ' s')
    )
  }
  if (g.extraction) return 'Vedette · Tenez ' + Math.ceil((1 - g.extraction.progress) * waiting) + ' s'
  if (q.recording) return 'Signal ' + q.recording.stamp + ' · ' + Math.floor(q.copy * 100) + ' %'
  const target = parisTarget(g)
  const goal = q.below
    ? target.code + ' · ' + target.name
    : !q.receiver
      ? 'J · Récepteur de Jules'
      : q.west || q.east
        ? 'B · Vedette ou P/S · Seine'
        : q.powered
          ? 'O ou E · Fréquence'
          : 'O · Boulevard ou D puis E'
  return goal + ' · ' + Math.ceil(distance(g.player, target)) + ' m'
}

function together(g, gate) {
  if (!g.squad) return true
  const active = g.squad.filter((p) => !p.left)
  const ready = active.filter(
    (p) => readyForTransit(p) && distance(p, gate) < 5 && clear(p, gate, 0, 0, 0, g),
  )
  if (ready.length === active.length) return true
  g.prompt = { action: 'use', text: 'Regroupement · ' + ready.length + '/' + active.length }
  return false
}
function arrive(g, at) {
  for (const p of g.squad ?? [g.player]) {
    if (p.left) continue
    const slot = p.slot ?? 0
    Object.assign(p, {
      ...street(at.x + (slot % 2 ? 1 : -1) * Number(!!g.squad), at.z + Math.floor(slot / 2) * 1.3, g),
      y: 0,
      vy: 0,
      pitch: 0,
      yaw: g.player.yaw,
      prompt: null,
      speed: 0,
    })
  }
}
function cross(g, index) {
  const q = g.paris
  const from = q.river ? entries : access,
    to = q.river ? access : entries
  if (!together(g, from[index])) return
  const prev = storeLayer(g),
    next = q.riverHidden
  q.river = !q.river
  q.riverHidden = prev
  q.pending = next?.waiting ?? []
  for (const key of ['actors', 'crates', 'scents', 'noise', 'decoy'])
    g[key] = next?.[key] ?? (['noise', 'decoy'].includes(key) ? null : [])
  g.baseSpace = parisSpace(false, q.river, q.closed)
  g.navigate = navigator(g)
  g.player.yaw = q.river ? 0 : Math.PI
  arrive(g, to[index])
  if (!next) {
    q.failureAt = g.time + 21
    populate(
      g,
      [
        [-61, 68, 'walker'],
        [-28, 53, 'walker'],
        [-42, 20, 'runner'],
        [-39, -13, 'walker'],
        [70, 62, 'walker'],
        [48, 26, 'walker'],
        [47, -14, 'runner'],
        [45, -45, 'sleeper'],
        [76, -84, 'walker'],
        [4, -74, 'screamer'],
        [-29, -50, 'walker'],
        [-65, -88, 'armored'],
        [23, -97, 'walker'],
      ],
      [
        [-56, 83, 'medical'],
        [62, 64, 'ammo'],
        [-38, -15, 'supply'],
        [45, -35, 'treasure'],
        [-72, -72, 'ammo'],
        [12, -90, 'medical'],
        [80, -59, 'supply'],
      ],
    )
  }
  g.horde = g.actors.filter((a) => a.hp).length
  q.gateUntil = g.time + 1.3
  g.prompt = null
  say(
    g,
    q.river
      ? q.closed
        ? 'Pont fermé · Passerelle est ouverte'
        : q.secure
          ? 'Ligne protégée · Les deux ponts restent ouverts'
          : 'Vanne ouest instable · Repli par la passerelle est'
      : 'Rive gauche · Quai B',
  )
}

export function parisUse(g, input, pickup, carrying) {
  if (
    carrying &&
    !reach(g, g.paris.river ? pier : slip, radius) &&
    ![...entries, ...access, ...hatches].some((a) => reach(g, a))
  )
    return
  nearby(g, input, pickup)
}
export function teamParisStep(g, dt) {
  pulse(g)
  const lead = g.player
  const point = g.paris.recording
  if (point) {
    const member = g.squad.find(
      (p) =>
        p.hp &&
        !p.left &&
        !p.disconnected &&
        !p.carryPose &&
        distance(p, point) <= 2.8 &&
        clear(p, point, 0, 0, 0, g),
    )
    if (member) g.player = member
    else {
      g.paris.recording = null
      g.paris.copy = 0
      say(g, 'Fréquence perdue · Rejoignez le poste')
    }
  }
  const outcome = progress(g, dt)
  if (outcome) {
    g.rescues += g.squad.filter((p) => !p.left && p.carriedBy != null).length
    g.outcome = outcome
  }
  g.player = lead
}
export function parisView(q) {
  if (!q) return null
  const { pending, hidden, riverHidden, waves, ...display } = q
  return display
}
export function restoreParis(g) {
  const q = g.paris
  if (!q) return
  g.baseSpace = parisSpace(q.below, q.river, q.closed)
  if (q.waves) q.waves = new Set(q.waves)
  if (q.recording) q.recording = [line, east, west].find((p) => p.code === q.recording.code)
  if (g.extraction) g.extraction.exit = q.river ? pier : slip
}
