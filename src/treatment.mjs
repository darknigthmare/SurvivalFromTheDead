// Une commande déclenche un geste. Seule la simulation mesure sa durée.
// On ne retire aucun lot du sac avant la fermeture du pansement.
const arm = (side) => (side < 0 ? 'gauche' : 'droit')
const injured = (t, side) => (side < 0 ? t.leftArm : t.rightArm) > 0
const sides = (t) => t.leftArm > 0 || t.rightArm > 0
const notice = (g, p, text) => g.events.push({ type: 'message', slot: p.slot, text })

export function treatmentLabel(p) {
  if (p.assist) {
    const a = p.assist
    const partner = a.medic === p.slot ? a.patient : a.medic
    return (
      'J' +
      (partner + 1) +
      ' · Bras ' +
      arm(a.side) +
      ' · ' +
      (a.paused ? 'Attente' : Math.floor(a.progress * 100) + ' %')
    )
  }
  const a = p.treatment
  if (!a) return ''
  const label = a.kind === 'arm' ? 'Bras ' + arm(a.side) : a.kind === 'bleed' ? 'Compression' : 'Attelle'
  return label + ' · ' + Math.floor(a.progress * 100) + ' %'
}
export function treatmentAction(p, key) {
  if (p.assist) {
    const a = p.assist
    const side =
      a.medic === p.slot && a.alternate && !a.paused ? key('reload') + 'Bras ' + arm(-a.side) + ' · ' : ''
    return side + key('aid') + 'Arrêter'
  }
  if (!p.treatment && p.assistTarget != null && !p.prompt)
    return key('aid') + 'Soigner J' + (p.assistTarget + 1)
  const a = p.treatment
  if (!a) return ''
  const flip =
    a.kind === 'arm' && (!sides(p.trauma) || injured(p.trauma, -a.side))
      ? key('reload') + 'Bras ' + arm(-a.side) + ' · '
      : ''
  return flip + key('heal') + 'Arrêter'
}
export function releaseAssist(g, p) {
  const a = p?.assist
  if (!a) return
  for (const slot of [a.medic, a.patient]) {
    const member = g.squad?.[slot]
    if (member?.assist?.medic !== a.medic || member?.assist?.patient !== a.patient) continue
    member.assist = null
    if (!member.left) notice(g, member, 'Compression interrompue · Trousse conservée')
  }
}
export function stopTreatment(g, p) {
  if (p.assist) releaseAssist(g, p)
  if (!p.treatment) return
  p.treatment = null
  notice(g, p, 'Soin interrompu · Trousse conservée')
}

export function hurtArm(p, side) {
  const t = p.trauma
  t.armSide = side
  t[side < 0 ? 'leftArm' : 'rightArm'] = t.arm = 16
}
export function dressWound(p, side) {
  const t = p.trauma
  // La fracture et l'autre bras nécessitent leur propre geste.
  if (side) {
    t[side < 0 ? 'leftArm' : 'rightArm'] = 0
    t.arm = Math.max(t.leftArm || 0, t.rightArm || 0)
    t.armSide = t.arm ? -side : 0
  } else if (!t.bleed) t.fracture = 0
  if (!t.bleedSide || t.bleedSide === side) {
    t.bleed = 0
    t.bleedSide = 0
  }
  t.bruise = 0
}

export function treatmentStep(g, input, dt, hasSupply, apply) {
  const p = g.player,
    t = p.trauma
  let a = p.treatment
  if (!input.heal && !a) return
  if (!a && ((!t?.arm && !t?.fracture && !t?.bleed) || (g.vehicle?.hp && g.vehicle.clinic?.kits)))
    return apply()
  if (
    !p.hp ||
    p.carryPose ||
    p.reviving ||
    p.parkour?.busy ||
    p.jumpHeight > 0 ||
    p.reload ||
    p.melee ||
    p.burstLeft ||
    Math.abs(input.lean || 0) > 0.08 ||
    (g.tokyo?.work && (!g.squad || p.slot === g.tokyo.work.slot)) ||
    g.paris?.recording ||
    (g.manhattan?.task && p.slot === g.manhattan.task.slot) ||
    input.use ||
    input.jump ||
    input.carry ||
    input.antidote ||
    input.ration ||
    input.build ||
    input.decoy ||
    input.fire ||
    input.melee ||
    input.aim ||
    Math.hypot(input.forward || 0, input.right || 0) > 0.08 ||
    (a && (input.heal || a.phase !== g.phase || Math.hypot(p.x - a.x, p.z - a.z) > 0.2))
  ) {
    if (a) stopTreatment(g, p)
    else if (input.heal) notice(g, p, 'Arrêtez-vous à couvert pour vous soigner')
    return
  }
  // Le blessé reste exposé lors de la coupure. Aucune application sans joueur.
  if (p.disconnected) return
  if (!hasSupply) {
    p.treatment = null
    notice(g, p, 'Aucun soin disponible')
    return
  }
  if (!a) {
    const kind = t.arm ? 'arm' : t.bleed ? 'bleed' : 'fracture'
    const side = kind === 'arm' ? t.bleedSide || t.armSide || p.impact?.side || 1 : 0
    const seconds = kind === 'arm' ? 2.4 : kind === 'bleed' ? 1.8 : 3.2
    a = p.treatment = {
      kind,
      side,
      progress: 0,
      duration: seconds * (g.duty === 'medic' || p.kit === 'medic' ? 0.75 : 1),
      phase: g.phase,
      x: p.x,
      z: p.z,
    }
    notice(
      g,
      p,
      kind === 'arm'
        ? 'Comprimez le bras ' + arm(side)
        : kind === 'bleed'
          ? 'Compression en cours'
          : 'Pose de l’attelle',
    )
  }
  if (input.reload) {
    if (a.kind !== 'arm') return stopTreatment(g, p)
    input.reload = false
    if (sides(t) && !injured(t, -a.side)) notice(g, p, 'Seul le bras ' + arm(a.side) + ' est touché')
    else {
      a.side = -a.side
      a.progress = 0
      notice(g, p, 'Compression · Bras ' + arm(a.side))
    }
  }
  if (
    (a.kind === 'arm' && (!t.arm || (sides(t) && !injured(t, a.side)))) ||
    (a.kind === 'bleed' && !t.bleed) ||
    (a.kind === 'fracture' && !t.fracture)
  )
    return stopTreatment(g, p)
  a.progress = Math.min(1, a.progress + dt / a.duration)
  if (a.progress < 1 - 1e-8) return
  p.treatment = null
  apply(a.side)
}
