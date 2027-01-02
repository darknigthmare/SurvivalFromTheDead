import { projectile } from './combat-ballistics.mjs'
import { shoulder } from './lean.mjs'
import { distance } from './sim-space.mjs'
import { rivalDamage, wound } from './sim-damage.mjs'
import { eyeLine, low } from './stance.mjs'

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
  revolver: 340,
  lever: 560,
  twin: 390,
  // Un carreau vole lentement : il faut viser devant une cible qui court.
  crossbow: 92,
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

// Un rival porte une arme de poing de douze coups : sa balle en a la vitesse.
// Il vise où se trouve sa cible, sans avance. À 40 m, un pas de côté suffit.
const RIVAL_RANGE = 60
export function launchRival(g, a, target, hit, damage, impact) {
  const y = (a.y ?? 0) + 1.35
  const dx = target.x - a.x,
    dz = target.z - a.z
  const d = Math.max(0.2, Math.hypot(dx, dz))
  const prone = (target.rest === 'floor' && target.rise < 0.19) || target.crawl > 0.85
  // Un tir raté passe à côté de l'épaule, comme sa traînée.
  const side = hit ? 0 : ((a.id % 2 ? 1 : -1) * 0.86) / d
  const at = {
    x: target.x + dz * side,
    y: impact?.y ?? target.y + (prone ? 0.25 : hit ? 1.23 - 0.42 * low(target) : 1.43),
    z: target.z - dx * side,
  }
  const reach = Math.hypot(at.x - a.x, at.z - a.z)
  ;(g.rounds ??= []).push({
    actor: a.id,
    x: a.x,
    y,
    z: a.z,
    yaw: Math.atan2(a.x - at.x, a.z - at.z),
    pitch: Math.atan2(at.y - y, reach),
    done: 0,
    range: RIVAL_RANGE,
    speed: muzzle.pistol,
    damage,
  })
}

// La balle d'un rival rencontre les survivants comme les autres corps.
function stepRival(g, trace, round, dt) {
  const crew = (g.squad ?? [g.player]).filter((p) => p.hp > 0 && !p.left)
  const shapes = new Map(crew.map((p) => [{ ...p, height: p.height ?? 1.8 }, p]))
  const { yaw, pitch } = round
  const reach = Math.min(round.range - round.done, round.speed * Math.cos(pitch) * dt)
  const { actors } = g
  let contact
  g.actors = [...actors.filter((a) => a.id !== round.actor), ...shapes.keys()]
  try {
    contact = from(round, trace)(g, yaw, pitch, { range: round.done - start(round) + reach + 0.02 })
  } finally {
    g.actors = actors
  }
  if (!contact) {
    round.done += reach
    return round.done >= round.range - 1e-6 || round.y + Math.tan(pitch) * round.done < -1
  }
  // Le tireur a pu tomber depuis, son corps disparaître : la balle reste la sienne.
  const shooter = actors.find((a) => a.id === round.actor) ?? {
    id: round.actor,
    kind: 'rival',
    x: round.x,
    z: round.z,
    hp: 0,
  }
  const { vehicle, impact } = contact
  // La tôle protège ses occupants selon le véhicule, comme pour un tir immédiat.
  const aboard =
    vehicle &&
    crew
      .filter((p) => (g.squad ? p.vehicleId === vehicle.id : g.vehicle === vehicle))
      .sort((a, b) => distance(a, impact) - distance(b, impact))[0]
  const victim = aboard || shapes.get(contact.hit) || contact.hit
  const damage = victim ? rivalDamage(g, victim, round.damage) : round.damage
  if (aboard) wound(g, shooter, aboard, damage)
  else projectile(g, () => ({ ...contact, hit: victim, headshot: false }), { damage }, yaw, pitch, false, shooter)
  return true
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
    if (round.actor != null) return !stepRival(g, trace, round, dt)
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
