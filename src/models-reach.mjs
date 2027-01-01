import { doorContact } from './air-contact.mjs'
import clips from './art/gesture.json' with { type: 'json' }

// Absolute times for both views and all three seats of a stretcher. Bindings
// come from the same clock as the hand and magazine constraints.
export function gesture(name, phase, channel) {
  const samples = clips[name]
  const t = Math.max(0, Math.min(1, phase)) * (samples.length - 1)
  const i = Math.floor(t),
    a = samples[i][channel],
    b = samples[Math.min(i + 1, samples.length - 1)][channel]
  return (a + (b - a) * (t - i)) * 0.0001
}
export function transfer(time, channel) {
  const cycle = (time * 1.35) % 2
  return gesture('weight', 1 - Math.abs(1 - cycle), channel)
}
export function procedure(p, g) {
  if (p.assist) return { ...p.assist, giving: p.slot === p.assist.medic }
  if (p.treatment) return p.treatment
  const a = p.trauma?.procedure
  if (!a || a.phase !== g.phase) return
  const progress = (g.time - a.at) / a.duration
  if (progress >= 0 && progress < 1) return { ...a, progress }
}
export function handAction(g, s, controls, act) {
  const p = g.player
  if (
    !s.motion ||
    p.aim > 0.07 ||
    p.reload ||
    p.recoil > 0.3 ||
    p.melee ||
    p.carryPose ||
    p.parkour?.busy ||
    controls.hold.fire ||
    p.down ||
    g.vehicle
  )
    return {}
  if (p.fabricating) {
    const t = (g.time - p.fabricating.start) / (p.fabricating.end - p.fabricating.start)
    return {
      grabbing: Math.max(0, Math.min(1, t * 5, (1 - t) * 6)),
      phase: t,
      twist: 0.54 * Math.sin(t * 21),
      medical: p.fabricating.id < 2,
    }
  }
  const treatment = procedure(p, g)
  if (treatment) {
    const t = treatment.progress
    return {
      grabbing: Math.min(1, t * 8, (1 - t) * 9),
      phase: t,
      treatment,
      medical: true,
      twist: Math.sin(t * 5 * Math.PI) * (treatment.side || 1),
    }
  }
  const handle = doorContact(g.flight, g.flight?.crank)
  if (handle)
    return { grabbing: handle.weight, phase: g.flight.crank, twist: 0.55 * Math.sin(g.flight.crank * 4) }
  if (controls.inspect && s.diegetic) return { reader: 1 }
  const task = g.manhattan?.task,
    work = g.tokyo?.work
  if (work || (task && task.slot === p.slot)) {
    const t = work ? work.elapsed : task.progress * 2
    return { grabbing: Math.min(1, t * 5), phase: Math.min(1, t * 2), twist: Math.sin(t * 7) * 0.4 }
  }
  if (!act || act.phase !== g.phase) return {}
  const t = (g.time - act.start) / act.duration
  if (t <= 0 || t >= 1) return {}
  const blend = Math.min(1, t * 3.1, (1 - t) * 3.2)
  const grabbing = blend * blend * (3 - 2 * blend)
  return { grabbing, phase: t, medical: act.medical, twist: act.medical ? Math.sin(t * Math.PI) : 0 }
}
