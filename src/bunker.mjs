import { atCustoms, divideReward, assembly } from './operations.mjs'
import { movement, combat, distraction, pickup } from './simulation.mjs'
import {
  walls,
  furniture,
  stock,
  guards,
  gates,
  generator,
  archive,
  dossier,
  freight,
  drain,
  shafts,
} from './bunker-layout.mjs'
import { setStructures, structureStep, breakSpan } from './bunker-structure.mjs'
import { createSpace, distance, clear, navigator } from './sim-space.mjs'
import { loot, settle } from './match.mjs'
import { placeCrate, infect, treatPlayer, ration } from './sim-supplies.mjs'
import { spawn, updateActors } from './sim-actors.mjs'
import { advanceTrauma, antidote } from './medical.mjs'
import { canExtract } from './mission.mjs'

const floors = []
export function vaultSpace(vault) {
  const k = Number(!!vault.power)
  return (floors[k] ??= createSpace([...walls, ...furniture, ...(k ? [] : gates)], 0, 46))
}
function stage(g) {
  g.baseSpace = vaultSpace(g.vault)
  ++g.coverVersion
  g.navigate = navigator(g)
}
function message(g, text, type = 'message', pos = {}) {
  g.events.push({ type, text, x: pos.x, z: pos.z })
}
function noise(g, target, duration) {
  g.noise = { x: target.x, z: target.z, until: g.time + duration }
}

// Le sas se referme. Ne pas dupliquer le registre, les objets, les balles,
// le joueur ou sa chronologie quand le secteur de surface est déchargé.
export function enterBunker(g) {
  if (g.phase !== 'ground' || !atCustoms(g) || !g.mission.transmitted) return
  const p = g.player
  g.vault = {
    power: false,
    dossier: false,
    optional: false,
    closed: false,
    fallen: 0,
    streetDamage: g.slabs?.filter((s) => s.fallen).length ?? 0,
  }
  Object.assign(g, {
    phase: 'bunker',
    phaseTime: 0,
    actors: [],
    horde: 0,
    wave: 1,
    crates: [],
    destructibles: [],
    vehicles: [],
    vehicle: null,
    fires: [],
    rain: 0,
    flood: 0,
    front: null,
    noise: null,
    decoy: null,
    weather: { rain: 0, flash: 0 },
    extraction: null,
    prompt: null,
    transport: null,
    subway: null,
  })
  Object.assign(p, { x: 0, z: 46, y: 0, vy: 0, pitch: 0, yaw: 0, speed: 0, sprint: 0, aim: 0, parkour: null })
  setStructures(g)
  stage(g)
  for (const [kind, x, z] of guards) spawn(g, kind, { x, z })
  for (const [kind, x, z] of stock) placeCrate(g, kind, { x, z })
  message(g, 'Douanes · Réarmez le groupe G à l’ouest', 'door')
}
function finish(g, outcome) {
  if (g.outcome) return
  settle(g.match, 'local', outcome)
  if (outcome === 'dead') g.deathSite = 'bunker'
  g.outcome = outcome
  g.phase = 'end'
  g.phaseTime = 0
  g.prompt = null
  g.player.speed = 0
  g.events.push({ type: 'end' })
}
export function token(g, amount) {
  if (g.squad) return divideReward(g, amount)
  g.player.loot += amount
  loot(g.match, 'local', amount)
}
const near = (g, p, r = 2.4) => distance(g.player, p) <= r && clear(g.player, p, 1.42, 1.12, 0, g)
const limit = 38,
  extension = 24,
  hold = 8
export const remaining = (g) => Math.max(0, Math.ceil((g.vault.until ?? 0) - g.time - 1e-8))
export function bunkerTarget(g) {
  if (g.extraction) return g.extraction.exit
  const v = g.vault
  if (!v.power) return generator
  if (!v.dossier) return dossier
  if (v.closed || v.until - g.time < hold || distance(g.player, drain) < distance(g.player, freight))
    return drain
  return freight
}
export function bunkerGoal(g) {
  const v = g.vault
  if (assembly(g.extraction))
    return assembly(g.extraction) + (g.extraction.exit.kind === 'freight' ? ' · ' + remaining(g) + ' s' : '')
  if (g.extraction)
    return (
      (g.extraction.contested ? 'Chassez les intrus · ' : 'Défendez ' + g.extraction.exit.code + ' · ') +
      Math.ceil(hold * (1 - g.extraction.progress)) +
      ' s'
    )
  if (!v.power) return 'G · Groupe de secours · ' + Math.ceil(distance(g.player, generator)) + ' m'
  if (!v.dossier) return 'L · Dossier NEX-13 · ' + Math.ceil(distance(g.player, dossier)) + ' m'
  if (v.closed || v.until - g.time < hold - 1e-7)
    return 'Y · Galerie de fuite · ' + Math.ceil(distance(g.player, drain)) + ' m'
  return 'X · Fermeture dans ' + remaining(g) + ' s  /  Y · Secours'
}

// Arrivées par des couloirs hors vue. Si l'accès est déjà occupé ou
// visible, ne jamais créer la menace devant une arme en train de viser.
function surge(g, entries, limit = 4) {
  let deployed = 0
  const watchers = g.squad?.filter((p) => !p.left) ?? [g.player]
  for (const [kind, x, z] of entries) {
    const at = { x, z }
    if (
      watchers.some((p) => distance(p, at) < 10 || clear(p, at, p.y + 1.65, 1.8, 0, g)) ||
      !clear(at, at, 0, 0, 0.51, g)
    )
      continue
    if (g.actors.some((a) => distance(a, at) < 1.55)) continue
    const a = spawn(g, kind, at)
    if (a) {
      a.enlisted = true
      if (++deployed >= limit) return
    }
  }
}
function power(g) {
  g.vault.power = true
  if (g.squad) g.vault.engineer = g.player.slot
  g.vault.openAt = g.time
  stage(g)
  noise(g, generator, 6)
  // Les deux battants étaient fermés, les premiers occupants se trouvent
  // dans le laboratoire et ne pouvaient pas participer à l'assaut.
  spawn(g, 'sleeper', { x: 45, z: -39 })
  spawn(g, 'armored', { x: 52, z: -41 })
  ++g.wave
  message(g, 'Laboratoire ouvert · Le registre P retarde la fermeture', 'motor', generator)
}
function seize(g) {
  const v = g.vault
  v.dossier = true
  if (g.squad) v.carrier = g.player.slot
  v.taken = g.time
  v.until = g.time + limit + (v.optional ? extension : 0)
  v.nextAlarm = g.time + 8
  token(g, 155)
  ++g.wave
  noise(g, dossier, 8)
  message(g, 'Dossier saisi · X ferme dans ' + remaining(g) + ' s · Y reste ouvert', 'siren', dossier)
  surge(g, [
    ['runner', 40, -37],
    ['runner', 54, -35],
    ['runner', 33, -42],
    ['runner', 48, -12],
    ['walker', 45, 35],
    ['walker', 0, -32],
  ])
}
export function inspect(g, input, carrying = false) {
  const v = g.vault
  if (!carrying) g.prompt = null
  if (g.extraction && (!g.squad || carrying)) return
  const offer = (text, action) => {
    g.prompt = { action: 'use', text }
    if (input.use && action) {
      g.prompt = null
      action()
    }
  }
  const exit = shafts.find((e) => near(g, e, 3.05))
  if (carrying && !exit) return
  if (!v.power && near(g, generator)) return offer('Remettre le groupe en marche', () => power(g))
  if (!v.optional && near(g, archive))
    return offer(
      (g.squad ? 'Registre · 90 CR à partager' : 'Prendre le registre · +90 CR') +
        (!v.closed ? ' · +24 s pour X' : ''),
      () => {
        v.optional = true
        if (g.squad) v.archivist = g.player.slot
        if (v.dossier && !v.closed) v.until += extension
        token(g, 90)
        message(g, 'Registre · Un second vol était annoncé avant le premier départ', 'recorder')
      },
    )
  if (v.power && !v.dossier && near(g, dossier))
    return offer('Prendre le dossier · Alarme dans le secteur', () => seize(g))
  if (!v.power && gates.some((b) => distance(g.player, b) < 3)) return offer('Porte bloquée · Réarmez G')
  if (exit && !g.extraction) {
    if (!v.dossier) return offer('Dossier du laboratoire requis')
    if (!canExtract(g, exit)) return offer('Condamné · Suivez Y')
    if (exit === freight && v.until - g.time < hold - 1e-7) return offer('Délai trop court · Rejoignez Y')
    return offer(exit.name + ' · Défendre 8 s', () => {
      g.extraction = { exit, progress: 0 }
      noise(g, exit, 12)
      message(g, 'Gardez le périmètre libre', 'call', exit)
      if (!v.alarmed) {
        v.alarmed = true
        surge(
          g,
          exit === freight
            ? [
                ['runner', 40, 35],
                ['runner', 56, 35],
                ['walker', 53, 35],
                ['runner', 35, 42],
                ['runner', 48, 28],
                ['walker', 47, 26],
              ]
            : [
                ['runner', -46, -10],
                ['runner', -42, 5],
                ['walker', -50, 19],
                ['runner', -48, 12],
                ['runner', -48, -13],
                ['walker', -34, 1],
              ],
          3,
        )
      }
    })
  }
  let nearest
  for (const c of g.crates)
    if (near(g, c, 2.4) && (!nearest || distance(c, g.player) < distance(nearest, g.player))) nearest = c
  if (nearest)
    offer(
      {
        ammo: 'Prendre les munitions',
        supply: 'Prendre les provisions',
        medical: 'Ouvrir la trousse',
        treasure: 'Récupérer le butin',
      }[nearest.kind],
      () => pickup(g, nearest),
    )
}
export function crisis(g) {
  const v = g.vault
  if (!v.dossier) return
  // La travée nord cède après la traversée rapide. Un porteur du registre
  // connaît le circuit de délestage et évite la surcharge automatique.
  if (!v.optional && g.time >= v.taken + 8 && !v.overload) {
    v.overload = true
    breakSpan(g, 2)
  }
  if (!v.closed && g.time + 1e-7 >= v.until) {
    v.closed = true
    v.closedAt = g.time
    if (g.extraction?.exit.kind === 'freight') g.extraction = null
    message(g, 'Monte-charge condamné · Déversoir Y à l’ouest', 'siren', freight)
  } else if (!v.closed && g.time >= v.nextAlarm) {
    v.nextAlarm = g.time + (remaining(g) > 12 ? 8 : 3)
    message(g, 'Monte-charge · ' + remaining(g) + ' s', 'siren')
  }
}
function defend(g, dt) {
  const ride = g.extraction
  if (!ride) return
  if (!near(g, ride.exit, 3.05)) {
    g.extraction = null
    message(g, 'Appel annulé · Vous avez quitté le marquage')
    return
  }
  ride.contested = g.actors.some(
    (a) => a.hp && !a.sleep && distance(a, ride.exit) < 3.05 && clear(a, ride.exit, 1, 1, 0, g),
  )
  if (!ride.contested) ride.progress = Math.min(1, ride.progress + dt / hold)
  if (ride.progress >= 1 - 1e-8) {
    if (ride.exit === freight) token(g, 70)
    finish(g, 'extracted')
  }
}

export function stepBunker(g, input, dt) {
  const p = g.player
  g.time += dt
  g.phaseTime += dt
  advanceTrauma(g, p, dt)
  if (p.infection) infect(g, { seconds: dt })
  if (!p.hp) return finish(g, 'dead')
  if (input.antidote) antidote(g, p)
  if (input.heal) treatPlayer(g)
  if (input.ration) ration(g)
  movement(g, input, dt)
  if (g.decoy && g.time >= g.decoy.until) g.decoy = null
  if (input.decoy) distraction(g)
  if (input.build) message(g, 'Construction en surface uniquement')
  inspect(g, input)
  combat(g, input, dt)
  structureStep(g)
  if (!p.hp) return finish(g, 'dead')
  updateActors(g, dt)
  if (!p.hp) return finish(g, 'dead')
  defend(g, dt)
  if (!g.outcome) crisis(g)
}
