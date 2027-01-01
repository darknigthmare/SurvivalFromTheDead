import { enterBunker, crisis, token, vaultSpace } from './bunker.mjs'
import { shafts, spans, awnings } from './bunker-layout.mjs'
import { readyForTransit, checkCarriers } from './team-carry.mjs'
import { clear, distance } from './sim-space.mjs'
import { regroup, atCustoms } from './operations.mjs'
import { bunker } from './mission.mjs'
import { spawn } from './sim-actors.mjs'

const inside = (g, p, e) => distance(p, e) <= 3.05 && clear(p, e, 1.42, 1.12, 0, g)
const active = (g) => g.squad.filter((p) => !p.left)
export function descendTogether(g) {
  const crew = active(g)
  enterBunker(g)
  g.crossedAt = g.time
  // On conserve une épaule ou un brancard déployé. L'arrière se recale
  // sur son porteur, donc garder 2,3 m libres derrière le premier rang.
  for (const [i, p] of crew.entries()) {
    Object.assign(p, {
      x: (i - (crew.length - 1) / 2) * 1.12,
      z: 45.7,
      y: 0,
      vy: 0,
      pitch: 0,
      yaw: 0,
      speed: 0,
      sprint: 0,
      aim: 0,
      parkour: null,
      stairs: false,
      jumpHeight: 0,
      reviving: 0,
      prompt: null,
    })
    delete p.floor
  }
  checkCarriers(g)
  const sentries = [
    ['walker', -45, -34.9],
    ['runner', -13, 1.2],
    ['armored', 55, 6],
    ['walker', -6, -48],
    ['walker', 47, 17],
    ['runner', 28, -42],
  ]
  for (const [kind, x, z] of sentries.slice(0, 2 * (crew.length - 1))) {
    const pos = { x, z }
    if (clear(pos, pos, 0, 0, 0.5, g) && crew.every((p) => !clear(p, pos, 1.65, 1.8, 0, g)))
      spawn(g, kind, pos)
  }
}

function defend(g, dt) {
  const ride = g.extraction
  if (!ride) return
  const crew = active(g),
    e = ride.exit
  if (!crew.some((p) => inside(g, p, e) && p.hp && !p.disconnected)) {
    g.extraction = null
    g.events.push({ type: 'message', text: 'Appel annulé · Quitter la zone interrompt la défense' })
    return
  }
  ride.contested = g.actors.some((a) => a.hp && !a.sleep && inside(g, a, e))
  if (!regroup(ride, crew, (p) => readyForTransit(p) && inside(g, p, e)) || ride.contested) return
  ride.progress = Math.min(1, ride.progress + dt / 8)
  if (ride.progress < 1 - 1e-8) return
  ride.progress = 1
  if (e.kind === 'freight') token(g, 70)
  g.rescues += crew.filter((p) => p.carriedBy != null).length
  g.outcome = 'extracted'
}

export function teamBunkerStep(g, dt) {
  defend(g, dt)
  if (!g.outcome) crisis(g)
}

// La grille statique n’est ni transmise ni sauvegardée. Rétablir aussi
// les références des étais après JSON, y compris si le port est en veille.
export function restoreStructure(g) {
  const down = g.phase === 'bunker'
  if (down && !atCustoms(g)) throw Error('Destination du sas incorrecte')
  if (!!g.vault !== down) throw Error('État des douanes incohérent')
  if (down) {
    if (
      !g.mission.transmitted ||
      !['power', 'dossier', 'optional', 'closed'].every((k) => typeof g.vault[k] === 'boolean') ||
      (g.vault.dossier &&
        (!g.vault.power || !Number.isFinite(g.vault.until) || !Number.isFinite(g.vault.taken)))
    )
      throw Error('Données des douanes invalides')
    g.baseSpace = vaultSpace(g.vault)
    if (g.extraction) {
      const exit = shafts.find((e) => e.kind === g.extraction.exit?.kind)
      if (!exit || !g.vault.dossier || (g.vault.closed && exit.kind === 'freight'))
        throw Error('Issue des douanes invalide')
      g.extraction.exit = exit
    }
  } else if (g.extraction?.exit?.kind === 'bunker') g.extraction.exit = bunker
  if (!g.slabs && !down) return
  const source = g.metro?.surface ?? g.heights?.city ?? g
  const plan = down ? spans : awnings
  if (g.slabs?.length !== plan.length) throw Error('Travées incomplètes')
  for (const [i, s] of g.slabs.entries()) {
    if (s.key !== plan[i].key || s.support?.length !== 2 || !Number.isFinite(s.drop))
      throw Error('Travée incorrecte')
    s.support = s.support.map((post) => {
      const pillar = source.destructibles.find((p) => p.id === post.id && p.kind === 'pillar')
      if (!pillar) throw Error('Étai manquant')
      return pillar
    })
  }
}
