import { hurtArm, stopTreatment } from './treatment.mjs'
import { advanceCondition, reveal } from './survival.mjs'
import { consume } from './scavenger-raid.mjs'
import { clamp } from './sim-space.mjs'

export function traumaState() {
  return { bleed: 0, fracture: 0, arm: 0, bruise: 0, doses: 0, immune: 0, tablets: 1, relief: 0, digit: 0 }
}
function report(g, p, text, type = 'message') {
  g.events.push({ type, text, slot: p.slot })
}
export function impactWound(g, source, target, amount, headshot, impact) {
  if (amount <= 0) return
  const dx = target.x - source.x,
    dz = target.z - source.z,
    length = Math.hypot(dx, dz) || 1
  const height = target.height || 1.8
  const side = dx * Math.cos(target.yaw) - dz * Math.sin(target.yaw) > 0 ? 1 : -1
  const y = impact ? clamp((impact.y - target.y) / height, 0, 1) : null
  const region =
    headshot || (y >= 0.82 && !(target.crawl > 0.85 || target.rest === 'floor'))
      ? 'head'
      : y != null && y < 0.43
        ? 'leg'
        : y != null &&
            Math.abs(
              (impact.x - target.x) * Math.cos(target.yaw) - (impact.z - target.z) * Math.sin(target.yaw),
            ) > 0.19
          ? 'arm'
          : source.kind === 'barrel' || source.kind === 'brute'
            ? 'leg'
            : source.kind === 'rival'
              ? 'arm'
              : 'torso'
  target.impact = { x: dx / length, y: 0.08, z: dz / length, side, region }
  if (target !== g.player) {
    if (amount >= 15 && region === 'leg' && !target.limp) {
      target.limp = true
      target.pace *= 0.66
    }
    return
  }
  stopTreatment(g, target)
  reveal(g, target, 1.65)
  if (g.phase === 'plane' || amount < 8 || source.kind === 'fire') return
  const t = (target.trauma ??= traumaState())
  if (region === 'leg' && amount >= 16) {
    if (!t.fracture) report(g, target, 'Fracture · Course impossible')
    t.fracture = 24
  } else if (region === 'arm') {
    const x = impact
      ? (impact.x - target.x) * Math.cos(target.yaw) - (impact.z - target.z) * Math.sin(target.yaw)
      : -side
    // Une atteinte distale ou un second choc sur le même bras peut
    // déboîter l’index. Ne pas écraser la blessure du côté opposé.
    const hand = x < 0 ? -1 : 1
    if ((!t.digit || t.digit === hand) && ((impact && y < 0.565) || (t.armSide === hand && t.bruise > 0))) {
      t.digit = hand
      report(g, target, 'Index ' + (hand < 0 ? 'gauche' : 'droit') + ' luxé · Soin à couvert')
    } else {
      hurtArm(target, hand)
      report(g, target, 'Bras ' + (x < 0 ? 'gauche' : 'droit') + ' touché · Rechargement ralenti')
    }
  }
  if (amount >= 18 || (amount >= 10 && region === 'torso' && t.bruise > 0)) {
    if (!t.bleed) report(g, target, 'Hémorragie · Utilisez un soin')
    t.bleedSide = region === 'arm' ? t.armSide : 0
    t.bleed = 12
  }
  t.bruise = 6
}
export function advanceTrauma(g, p, dt) {
  advanceCondition(g, p, dt)
  const t = (p.trauma ??= traumaState())
  if (t.bleed > 0) {
    const elapsed = Math.min(dt, t.bleed)
    const lost = Math.floor(12 - t.bleed + elapsed + 1e-8) - Math.floor(12 - t.bleed + 1e-8)
    p.hp = Math.max(0, p.hp - lost)
  }
  if (t.leftArm || t.rightArm) {
    t.leftArm = Math.max(0, (t.leftArm || 0) - dt)
    t.rightArm = Math.max(0, (t.rightArm || 0) - dt)
    if (!t.leftArm || !t.rightArm) t.armSide = t.leftArm ? -1 : t.rightArm ? 1 : 0
  }
  if (t.bleed <= dt) t.bleedSide = 0
  if (t.relief > 0) t.relief = Math.max(0, t.relief - dt)
  if (
    t.procedure &&
    (!p.hp || g.time - t.procedure.at >= t.procedure.duration || t.procedure.phase !== g.phase)
  )
    delete t.procedure
  if (!p.hp) p.treatment = null
  for (const key of ['bleed', 'fracture', 'arm', 'immune', 'bruise']) t[key] = Math.max(0, t[key] - dt)
}
export function bandage(p) {
  p.treatment = null
  if (p.trauma)
    Object.assign(p.trauma, {
      bleed: 0,
      arm: 0,
      bleedSide: 0,
      armSide: 0,
      digit: 0,
      leftArm: 0,
      rightArm: 0,
      fracture: 0,
      bruise: 0,
    })
}
export function antidote(g, p) {
  const t = (p.trauma ??= traumaState())
  if (!p.hp || p.infection >= 100) return false
  if (t.immune > 0) {
    report(g, p, 'Protection NEX-13 active')
    return false
  }
  if (t.doses) --t.doses
  else {
    const bag = p.raid?.bag ?? g.raid.bag
    if (!((p.medkits > 0 || bag.items.medkit > 0) && bag.items.parts >= 2)) {
      report(g, p, 'Antidote · 1 soin et 2 pièces ou une caisse médicale')
      return false
    }
    consume(bag, 'parts', 2)
    if (p.medkits > 0) --p.medkits
    else consume(bag, 'medkit')
  }
  p.infection = 0
  t.immune = 45
  t.treated = true
  t.procedure = { phase: g.phase, kind: 'injection', at: g.time, duration: 1.76, side: -1 }
  report(g, p, 'Antidote injecté · Immunité 45 s', 'heal')
  return true
}
