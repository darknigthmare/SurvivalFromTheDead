import { projectile } from './combat-ballistics.mjs'
import { shoulder } from './lean.mjs'
import { eyeLine } from './stance.mjs'

// Temps de vol des balles. La balle avance à chaque pas de la simulation et
// touche ce qui se trouve sur sa route à cet instant. Il n'y a ni chute ni
// freinage : la portée et les dégâts de chaque arme restent ceux du catalogue.
// Vitesses en mètres par seconde, dans l'ordre de grandeur des vraies armes.
export const muzzle = {
  pistol: 360,
  pdw: 390,
  scatter: 400,
  assault: 800,
  burst: 820,
  support: 820,
  marksman: 830,
  precision: 880,
}
export const speedOf = (gun) => muzzle[gun.family] ?? 800

// Le mode classique garde l'impact immédiat. Les duels le gardent aussi : leur
// trêve et leurs camps se jugent au moment du tir.
export const ballistic = (g) =>
  g.phase === 'ground' && !g.assault && !g.duel && (g.mode === 'hardcore' || (g.mode === 'coop' && !!g.squad))

// Une cible qui court vers le tireur peut dépasser la balle entre deux pas.
// Chaque rayon repart donc un peu en arrière, sur un trajet déjà libre.
const OVERLAP = 0.15
const start = (round) => Math.max(0, round.done - OVERLAP)

// Tireur figé au point atteint par la balle, à hauteur de son axe.
function at(round) {
  const ghost = { crouch: 0, lean: 0, yaw: round.yaw, mods: null, vehicleId: round.vehicleId }
  const d = start(round)
  ghost.x = round.x - Math.sin(round.yaw) * d
  ghost.z = round.z - Math.cos(round.yaw) * d
  ghost.y = round.y + Math.tan(round.pitch) * d - eyeLine(ghost)
  return ghost
}
// Le rayon part de la balle, mais les dégâts sont crédités au vrai tireur.
const from = (round, trace) => {
  const ghost = at(round)
  return (g, ...rest) => {
    const shooter = g.player
    g.player = ghost
    try {
      return trace(g, ...rest)
    } finally {
      g.player = shooter
    }
  }
}

function advance(g, trace, round, dt) {
  const { yaw, pitch } = round
  const reach = Math.min(round.range - round.done, round.speed * Math.cos(pitch) * dt)
  const ray = from(round, trace)
  if (ray(g, yaw, pitch, { range: round.done - start(round) + reach + 0.02 })) {
    round.range -= start(round)
    return { contact: projectile(g, ray, round, yaw, pitch, round.aim) }
  }
  round.done += reach
  return round.done >= round.range - 1e-6 || round.y + Math.tan(pitch) * round.done < -1 ? {} : null
}

// Renvoie le contact prévu, pour la traînée. Seul le premier pas est joué ici :
// à bout portant, l'impact reste donc immédiat.
export function launchRound(g, trace, gun, yaw, pitch, aim, dt) {
  if (!ballistic(g)) return projectile(g, trace, gun, yaw, pitch, aim)
  const p = shoulder(g.player)
  const round = {
    slot: g.player.slot ?? 0,
    // Le mitrailleur tire par-dessus son propre toit, même s'il descend ensuite.
    vehicleId: g.player.vehicleId ?? null,
    x: p.x,
    y: p.y + eyeLine(p),
    z: p.z,
    yaw,
    pitch,
    aim: !!aim,
    done: 0,
    range: gun.range,
    speed: speedOf(gun),
    damage: gun.damage,
    pen: gun.pen,
  }
  const planned = trace(g, yaw, pitch, gun)
  const first = advance(g, trace, round, dt)
  if (first) return first.contact
  ;(g.rounds ??= []).push(round)
  return planned
}

// Appelé une fois par pas, avant les nouveaux tirs. `select` donne la main au
// tireur : il peut être tombé ou avoir changé d'arme depuis.
export function stepRounds(g, trace, dt, select) {
  if (!g.rounds?.length) return
  if (!ballistic(g)) {
    g.rounds.length = 0
    return
  }
  const { player, raid, weapon } = g
  const rounds = g.rounds
  g.rounds = rounds.filter((round) => {
    const shooter = g.squad ? g.squad[round.slot] : player
    if (!shooter || shooter.left) return false
    select?.(g, shooter)
    const begin = g.events.length
    const end = advance(g, trace, round, dt)
    if (g.squad)
      for (const e of g.events.slice(begin))
        if (['hit', 'kill', 'loot'].includes(e.type)) e.slot ??= round.slot
    return !end
  })
  Object.assign(g, { player, raid, weapon })
}
