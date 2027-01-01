import { clear, walkingSpace } from './sim-space.mjs'
import { consume } from './scavenger-raid.mjs'
import { dressWound, releaseAssist } from './treatment.mjs'
import { infect } from './sim-supplies.mjs'

const label = (p) => 'J' + (p.slot + 1)
const notify = (g, p, text, type = 'message') => g.events.push({ slot: p.slot, type, text })
const sideName = (s) => (s < 0 ? 'gauche' : 'droit')
const supplied = (p) => p.medkits > 0 || p.raid?.bag?.items.medkit > 0
const validSide = (t, side) =>
  t.arm > 0 && (!(t.leftArm || t.rightArm) || (side < 0 ? t.leftArm : t.rightArm) > 0)
const available = (g, p) =>
  p &&
  p.hp > 0 &&
  !p.down &&
  !p.left &&
  !p.airborne &&
  !p.carryPose &&
  p.vehicleId == null &&
  !p.ridingBike &&
  !p.parkour?.busy &&
  !p.treatment &&
  !p.reviving &&
  !p.melee &&
  !p.reload &&
  !p.burstLeft &&
  !(p.jumpHeight > 0) &&
  !g.paris?.recording &&
  g.tokyo?.work?.slot !== p.slot &&
  g.manhattan?.task?.slot !== p.slot
const busy = (cmd) =>
  cmd &&
  (cmd.use ||
    cmd.jump ||
    cmd.fire ||
    cmd.melee ||
    cmd.aim ||
    cmd.antidote ||
    cmd.tablet ||
    cmd.ration ||
    cmd.heal ||
    cmd.carry ||
    cmd.build ||
    cmd.decoy ||
    Math.abs(cmd.lean || 0) > 0.08 ||
    Math.hypot(cmd.forward, cmd.right) > 0.08)

// Le serveur choisit une cible uniquement à partir du regard, du camp et
// des obstacles du niveau courant. Aucun numéro de patient fourni par le client.
function range(g, p, q, yaw) {
  if (p === q || p.side !== q.side || (p.floor ?? 0) !== (q.floor ?? 0) || Math.abs(p.y - q.y) > 0.68)
    return Infinity
  const x = p.x - q.x,
    z = p.z - q.z,
    d2 = x * x + z * z
  if (d2 > 4 || x * Math.sin(yaw) + z * Math.cos(yaw) < Math.sqrt(d2) * 0.54) return Infinity
  const map = g.phase === 'heights' ? g : walkingSpace(g)
  return clear(p, q, 0.96, 0.96, 0.07, map) ? d2 : Infinity
}
function facing(g, p, victims, yaw) {
  let best,
    score = Infinity
  for (const q of victims) {
    if (
      q.disconnected ||
      (q.assist && (q.slot !== q.assist.patient || !g.squad[q.assist.medic]?.disconnected))
    )
      continue
    const gap = range(g, p, q, yaw)
    if (gap < score) {
      score = gap
      best = q
    }
  }
  return best
}
function link(g, p, q) {
  const prev = q.assist
  const t = q.trauma
  const side = prev?.side || t.bleedSide || t.armSide || q.impact?.side || 1
  if (prev) {
    const first = g.squad[prev.medic]
    if (first) first.assist = null
  }
  const a = {
    kind: 'arm',
    medic: p.slot,
    patient: q.slot,
    phase: g.phase,
    side,
    progress: prev?.progress ?? 0,
    duration: p.kit === 'medic' ? 1.8 : 2.4,
    alternate: !!(t.leftArm && t.rightArm),
    paused: false,
  }
  p.assistTarget = null
  p.assist = q.assist = a
  notify(g, p, (prev ? 'Relève · ' : 'Compression · ') + label(q) + ' · Bras ' + sideName(side))
  notify(g, q, label(p) + ' comprime votre bras ' + sideName(side))
}

export function startAssists(g, inputs) {
  // Une demande d’arrêt l’emporte sur toute autre interaction du même pas.
  // Le joueur qui reçoit le geste détient le compteur, y compris au relais.
  let interrupted
  for (const q of g.squad) {
    if (q.assistTarget != null) q.assistTarget = null
    const a = q.assist
    if (!a || a.patient !== q.slot) continue
    const p = g.squad[a.medic],
      cmd = inputs[a.medic],
      reply = inputs[a.patient]
    if (
      !available(g, p) ||
      !available(g, q) ||
      p.assist?.patient !== q.slot ||
      a.phase !== g.phase ||
      !validSide(q.trauma, a.side) ||
      !supplied(p) ||
      cmd.aid ||
      reply.aid ||
      busy(cmd) ||
      busy(reply) ||
      reply.reload ||
      !Number.isFinite(range(g, p, q, cmd.yaw ?? p.yaw))
    ) {
      if (reply?.aid) (interrupted ??= new Set()).add(q)
      releaseAssist(g, q)
      if (cmd) cmd.aid = false
      if (reply) reply.aid = false
      continue
    }
    p.assist = a
    const paused = p.disconnected || q.disconnected
    if (paused !== a.paused) {
      const text = paused
        ? 'Liaison perdue · Compression en attente'
        : 'Contact rétabli · Compression reprise'
      notify(g, p, text)
      notify(g, q, text)
      a.paused = paused
    }
    a.alternate = !!(q.trauma.leftArm && q.trauma.rightArm)
    if (cmd.reload) {
      cmd.reload = false
      if (!paused && a.alternate) {
        a.side = -a.side
        a.progress = 0
        notify(g, q, label(p) + ' passe au bras ' + sideName(a.side))
      }
    }
  }
  const victims = g.squad.filter((q) => q.trauma?.arm > 0 && available(g, q) && !interrupted?.has(q))
  for (const p of g.squad) {
    const cmd = inputs[p.slot]
    if (!cmd || p.assist || p.disconnected || !available(g, p)) continue
    const q = victims.length && facing(g, p, victims, cmd.yaw ?? p.yaw)
    if (q && supplied(p)) p.assistTarget = q.slot
    if (!cmd.aid) continue
    if (!q) {
      notify(g, p, 'Face au bras blessé d’un équipier · 2 m maximum')
      continue
    }
    if (!supplied(p)) {
      notify(g, p, 'Compression · Apportez une trousse')
      continue
    }
    if (busy(cmd) || cmd.reload || busy(inputs[q.slot]) || inputs[q.slot].reload) {
      notify(g, p, 'Compression · Restez tous deux immobiles')
      continue
    }
    link(g, p, q)
  }
}

export function advanceAssists(g, dt) {
  for (const q of g.squad) {
    const a = q.assist
    if (!a || a.patient !== q.slot) continue
    const p = g.squad[a.medic]
    if (
      !available(g, p) ||
      !available(g, q) ||
      p.assist?.patient !== q.slot ||
      !validSide(q.trauma, a.side) ||
      !Number.isFinite(range(g, p, q, p.yaw)) ||
      a.phase !== g.phase
    ) {
      releaseAssist(g, q)
      continue
    }
    if (a.paused || p.disconnected || q.disconnected) continue
    a.progress += dt / a.duration
    if (a.progress < 1 - 1e-8) continue
    // Une seule source de paiement et aucun débit tant que les deux
    // partenaires n'ont pas survécu au dernier pas du geste.
    if (p.medkits > 0) --p.medkits
    else if (!consume(p.raid.bag, 'medkit')) {
      releaseAssist(g, q)
      continue
    }
    p.assist = q.assist = null
    dressWound(q, a.side)
    q.hp = Math.min(100, q.hp + 55)
    infect({ ...g, player: q }, { treatment: p.kit === 'medic' ? 70 : 55 })
    notify(g, p, label(q) + ' · Bras ' + sideName(a.side) + ' soigné · Une trousse utilisée')
    notify(g, q, 'Soin reçu de ' + label(p) + ' · Bras ' + sideName(a.side), 'heal')
  }
}
