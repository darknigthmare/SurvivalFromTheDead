import { assembly, divideReward } from './operations.mjs'
import { clamp, clear, createSpace, distance, move, navigator, street } from './sim-space.mjs'
import { safeSpawn, spawn } from './sim-actors.mjs'
import { placeCrate } from './sim-supplies.mjs'
import { loot } from './match.mjs'
import {
  clinic,
  fuse,
  register,
  cable,
  heli,
  stations,
  grade,
  contacts,
  provisions,
  fires,
  shelters,
  obstacles,
} from './alps-layout.mjs'

let terrain
const message = (g, text, type = 'radio') => g.events.push({ type, text })
const lifted = (p) => grade(p.z)
const standing = (a, b, g, r) => distance(a, b) <= r && clear(a, b, 0, 0, 0, g)
const exitRange = 4.8
const archiveRange = 2.45

// La carte est activée dès l’ouverture du parachute. La correction
// sous 17 m cherche une cellule de cette vallée et jamais une rue du port.
export function alpineSpace() {
  return (terrain ??= createSpace(obstacles, 0, 68))
}
export function flyAlps(g) {
  g.baseSpace = alpineSpace()
  g.destructibles = []
  g.vehicles = []
  g.alps = {
    heat: 100,
    storm: 0,
    noor: null,
    joined: false,
    powered: false,
    registry: false,
    copy: 0,
    recording: false,
    patientRoute: navigator(g),
    arrivals: new Set(),
    warning: false,
    sheltered: false,
  }
  g.player.z = 68
}

export function landAlps(g) {
  g.phase = 'alps'
  g.transport = null
  g.player.y = lifted(g.player)
  const a = g.alps
  a.noor = {
    kind: 'passenger',
    id: ++g.nextId,
    ...clinic,
    radius: 0.33,
    y: 8,
    hp: 100,
    yaw: Math.PI,
    speed: 0,
    hit: 0,
    dead: 0,
  }
  for (const [x, z, kind] of contacts) {
    if (!safeSpawn(g, { x, z }, 12)) continue
    const enemy = spawn(g, kind, { x, z })
    if (enemy) enemy.y = grade(z)
  }
  for (const [x, z, kind] of provisions) {
    placeCrate(g, kind, { x, z })
    g.crates.at(-1).y = grade(z)
  }
  message(g, 'Aiguille Blanche · Noor attend à l’infirmerie, au nord-ouest')
}

// Une visée entre les deux plateaux doit passer au-dessus de la cassure
// de pente. Le sol est linéaire de part et d’autre de cette arête.
export function alpineSight(g, p, q, eye, y) {
  if (p.z < -16 !== q.z < -16) {
    const fraction = (-16 - p.z) / (q.z - p.z)
    if (eye + fraction * (y - eye) <= 8) return false
  }
  return clear(p, q, eye, y, 0, g)
}

export function alpineRoof(p) {
  return shelters.some((s) => Math.abs(p.x - s.x) < 9 && Math.abs(p.z - s.z) < 8)
}
export function cold(g, dt, a = g.alps) {
  const p = g.player
  // Cycle de 52 s, 9 s de poudrerie forte après montée progressive.
  const time = g.phaseTime % 52
  g.alps.storm = a.storm = clamp(Math.min((time - 19) / 6, (40 - time) / 6), 0, 1)
  a.sheltered = alpineRoof(p)
  g.rain = a.sheltered ? 0 : a.storm
  a.warm = fires.some((f) => distance(f, p) < 4)
  const drift = a.warm ? 24 : a.sheltered ? 3 : -0.83 - 2.6 * a.storm
  a.heat = clamp(a.heat + drift * dt, 0, 100)
  if (a.heat < 25) {
    if (!a.warning)
      g.events.push({ type: 'radio', text: 'Gel · Cherchez un brasero + ou un abri', slot: p.slot })
    a.warning = true
    // Le gel réduit la récupération du souffle sans retirer de vie.
    p.stamina = Math.min(p.stamina, 40 + 2 * a.heat)
    if (p.survival) p.survival.fatigue = Math.max(p.survival.fatigue, 0.63 + (25 - a.heat) * 0.011)
  }
  if (a.heat > 38) a.warning = false
  if (time >= 16 && time < 19 && !g.alps.advised) {
    message(g, 'Rafale en approche · Suivez les balises orange')
    g.alps.advised = true
  }
  if (time < 15) g.alps.advised = false
}

export function escort(g, dt) {
  const { alps: a, player: p } = g
  const n = a.noor
  n.speed = 0
  n.hit = Math.max(0, n.hit - 4 * dt)
  if (!a.joined || !n.hp) return
  const d = distance(p, n)
  if (d > 1.55 || !clear(n, p, 0, 0, n.radius, g)) {
    const next = a.patientRoute(n, p, g.time)
    const length = distance(n, next)
    if (length > 0.01) {
      const step = Math.min(length, (d > 6 ? 5.8 : 4.7) * dt)
      n.yaw = Math.atan2(n.x - next.x, n.z - next.z)
      const x = n.x,
        z = n.z
      move(n, ((next.x - x) * step) / length, ((next.z - z) * step) / length, false, g)
      n.speed = Math.hypot(n.x - x, n.z - z) / dt
      n.y = lifted(n)
    }
  }
  if (g.time < a.nextWound) return
  const close = g.actors.find(
    (e) => e.hp && !e.sleep && !e.call && e.cooldown <= 0.4 && standing(n, e, g, 1.52),
  )
  if (!close) return
  a.nextWound = g.time + 1.6
  close.cooldown = 1.4
  close.attack = 1
  n.hp = Math.max(0, n.hp - (close.kind === 'brute' ? 34 : 14))
  n.hit = 1
  if (!n.hp) {
    n.dead = 0.94
    message(g, 'Noor est à terre · Approchez pour la relever')
  }
}

// Les renforts partent d’une cour ou d’un chemin de desserte. Aucune
// génération au centre de la zone à défendre, même après un second appel.
const waves = {
  register: [
    [54, -92, 'walker'],
    [60, -90, 'walker'],
    [85, -51, 'runner'],
  ],
  cable: [
    [-27, -64, 'walker'],
    [-23, -73, 'runner'],
    [14, -91, 'walker'],
  ],
  heli: [
    [56, 62, 'walker'],
    [66, 92, 'walker'],
    [87, 58, 'runner'],
    [93, 62, 'walker'],
    [91, 96, 'runner'],
  ],
}
function alarm(g, source, key) {
  g.noise = { ...source, until: g.time + 9 }
  const a = g.alps
  if (a.arrivals.has(key)) return
  a.arrivals.add(key)
  ++g.wave
  for (const [x, z, kind] of waves[key]) {
    const pos = street(x, z, g)
    if (!safeSpawn(g, pos, 11) || g.actors.some((e) => distance(e, pos) < 1.7)) continue
    const actor = spawn(g, kind, pos)
    if (actor) Object.assign(actor, { y: lifted(pos), enlisted: true })
  }
}

function cancel(g, text) {
  g.extraction = null
  message(g, text, 'message')
}
export function progress(g, dt) {
  const { player: p, alps: a } = g
  const n = a.noor
  if (a.recording) {
    if (
      !p.hp ||
      p.disconnected ||
      p.left ||
      !n.hp ||
      !standing(register, n, g, 5) ||
      !standing(register, p, g, archiveRange)
    ) {
      a.recording = false
      a.copy = 0
      message(g, 'Copie interrompue · Restez ensemble au terminal')
    } else {
      a.copy = Math.min(1, a.copy + dt / 4)
      if (a.copy >= 1 - 1e-8) {
        a.registry = true
        a.recording = false
        if (g.squad) divideReward(g, 160)
        else {
          p.loot += 160
          loot(g.match, 'local', 160)
        }
        message(g, 'Noor · Les bracelets sont datés de demain. La liste a été imprimée hier.')
      }
    }
  }
  if (!g.extraction) return
  const { exit } = g.extraction
  if (!n.hp || !standing(exit, n, g, exitRange) || !standing(exit, p, g, exitRange)) {
    cancel(g, 'Départ annulé · Regroupez-vous dans le cercle')
    return
  }
  g.extraction.progress += dt / 8
  if (g.extraction.progress >= 1 - 1e-8) return 'extracted'
}

export function nearby(g, input, pickup) {
  const { player: p, alps: a } = g,
    n = a.noor
  if (g.extraction || a.recording) return
  const use = (text, action) => {
    if (input.use) action()
    else g.prompt = { action: 'use', text }
  }
  if (!n.hp && standing(p, n, g, 2.4))
    return use('Relever Noor', () => {
      if (g.squad) a.guide = p.slot
      n.hp = 65
      n.dead = 0
      a.nextWound = g.time + 3
      message(g, 'Noor · Je peux marcher.')
    })
  if (!a.joined && standing(p, n, g, 2.6))
    return use('Retrouver Noor', () => {
      a.joined = true
      if (g.squad) a.guide = p.slot
      a.nextWound = g.time + 3
      message(g, 'Noor · Les noms sont à l’observatoire. Couvrez-moi.')
    })
  if (!a.powered && standing(p, fuse, g, 2.4))
    return use('Atelier · Rétablir le câble', () => {
      a.powered = true
      message(g, 'Télécabine alimentée · Sortie T disponible après la copie')
    })
  if (!a.registry && standing(p, register, g, archiveRange)) {
    if (!a.joined || !n.hp || !standing(n, register, g, 5)) {
      g.prompt = { action: 'use', text: 'Registre verrouillé · Noor requise' }
      return
    }
    return use('Copier les noms avec Noor · 4 s', () => {
      a.recording = true
      if (g.squad) a.reader = p.slot
      alarm(g, register, 'register')
      message(g, 'Copie en cours · Couvrez les deux portes')
    })
  }
  const exit = stations.find((s) => standing(p, s, g, exitRange))
  if (exit) {
    const reason = !a.registry
      ? 'Registre manquant'
      : exit === cable && !a.powered
        ? 'Sans courant · Atelier F'
        : !n.hp || !standing(n, exit, g, exitRange)
          ? 'Attendez Noor'
          : null
    if (reason) g.prompt = { action: 'use', text: exit.name + ' · ' + reason }
    else
      use('Appeler les secours · ' + exit.name, () => {
        g.extraction = { exit, progress: 0 }
        alarm(g, exit, exit.id)
        g.events.push({ type: 'call' })
      })
    return
  }
  if (g.squad && a.joined && a.guide !== p.slot && standing(p, n, g, 2.4)) {
    return use('Prendre le relais auprès de Noor', () => {
      a.guide = p.slot
      message(g, 'Noor suit J' + (p.slot + 1))
    })
  }
  let best = 2.6,
    crate
  for (const c of g.crates)
    if (standing(p, c, g, best)) {
      crate = c
      best = distance(p, c)
    }
  if (crate)
    use(
      crate.flight
        ? 'Colis Aster 07'
        : 'Fouiller · ' +
            { ammo: 'Munitions', medical: 'Soins', treasure: 'Butin', supply: 'Provisions' }[crate.kind],
      () => pickup(g, crate),
    )
}

export function alpineStride(g, input, dt, a = g.alps) {
  const p = g.player
  // Le saut est mesuré depuis la surface locale, même sur une rampe.
  if (input.jump && !p.vy && p.stamina >= 10) {
    p.vy = 5.2
    p.stamina -= 10
    g.events.push({ type: 'jump' })
  }
  p.vy -= 14 * dt
  a.lift = Math.max(0, (a.lift || 0) + p.vy * dt)
  if (!a.lift) p.vy = 0
  p.y = lifted(p) + a.lift
}
export function stepAlps(g, input, dt, pickup, distraction) {
  g.prompt = null
  alpineStride(g, input, dt)
  if (g.decoy && g.time >= g.decoy.until) g.decoy = null
  if (input.decoy) distraction(g)
  cold(g, dt)
  escort(g, dt)
  nearby(g, input, pickup)
  return progress(g, dt)
}

export function alpineTarget(g) {
  const a = g.alps
  if (!a?.noor) return clinic
  if (!a.joined || !a.noor.hp || distance(a.noor, g.player) > 24) return a.noor
  if (!a.registry) return register
  return (
    g.extraction?.exit ?? (a.powered && distance(cable, g.player) < distance(heli, g.player) ? cable : heli)
  )
}
export function alpineGoal(g) {
  const a = g.alps
  if (assembly(g.extraction)) return assembly(g.extraction)
  if (g.extraction)
    return g.extraction.exit.name + ' · Tenez ' + Math.ceil((1 - g.extraction.progress) * 8) + ' s'
  if (a.recording) return 'Registre · Copie ' + Math.floor(a.copy * 100) + ' %'
  const t = alpineTarget(g)
  const goal = !a.joined
    ? 'N · Retrouvez Noor'
    : !a.noor.hp
      ? 'Relevez Noor'
      : t === a.noor
        ? 'Attendez Noor'
        : t === register
          ? 'R · Registre'
          : t === cable
            ? 'T · Télécabine'
            : 'H · Héliport'
  return (
    goal +
    ' · ' +
    Math.ceil(distance(t, g.player)) +
    ' m' +
    (a.guide != null && a.noor?.hp ? ' · Noor suit J' + (a.guide + 1) : '')
  )
}
