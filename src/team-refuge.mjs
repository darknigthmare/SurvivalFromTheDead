import { allotment, spare, weapons, tuned } from './armory.mjs'
import { visitStep } from './refuge.mjs'
import { tasks, visitors } from './hangar.mjs'
import { add } from './scavenger-inventory.mjs'
import { roster } from './watch.mjs'

export function gather(g) {
  const { actors, crates } = g
  g.prep = { actors, crates, ready: 0, spawn: g.squad.map((p) => ({ x: p.x, z: p.z, ammo: p.ammo })) }
  g.phase = 'refuge'
  const b = g.post.base
  g.base = {
    power: [b.lab, b.mill, b.gate].filter(Boolean).length,
    lab: !!b.lab,
    garage: !!b.mill,
    arsenal: !!b.gate,
    hires: [],
    duty: null,
  }
  roster(g)
  g.actors.push(...visitors())
  g.crates = []
  g.squad.forEach((p) =>
    Object.assign(p, {
      x: p.x * 1.4,
      z: 3.9,
      choice: p.gun,
      hits: 0,
      shots: 0,
      score: 0,
      ammo: 30,
      ready: false,
      kit: '',
    }),
  )
}
function equip(p) {
  const mag = tuned(p.choice, p.mods).mag
  const bonus = p.ammo + p.reserve - allotment(p.gun)
  p.reserve = allotment(p.choice) - mag + Math.max(0, bonus)
  p.ammo = mag
  p.gun = p.choice
  const bag = p.raid.bag
  if (p.kit === 'medic') ++p.medkits
  if (p.kit === 'antidote') ++p.trauma.doses
  if (p.kit === 'mechanic') add(bag, 'parts', 3)
  if (p.kit === 'quartermaster') p.reserve += spare(tuned(p.choice, p.mods))
  if (p.kit === 'gear') p.armor += 20
  if (p.kit === 'bed') {
    add(bag, 'food')
    add(bag, 'water')
  }
  if (p.kit === 'brief') {
    add(bag, 'parts', 2)
    add(bag, 'water')
  }
  if (p.score >= 15) p.reserve += 12
}
export function prepareStep(g, commands, dt) {
  const squad = g.squad.filter((p) => !p.left)
  for (const p of squad) {
    const input = commands[p.slot]
    if (Number.isFinite(input.yaw)) p.yaw = input.yaw
    if (Number.isFinite(input.pitch)) p.pitch = input.pitch
    const sim = {
      player: p,
      score: p.score,
      hits: p.hits,
      shots: p.shots,
      time: g.time - dt,
      phaseTime: g.phaseTime - dt,
      prep: g.prep,
      post: g.post,
      events: [],
    }
    visitStep(sim, input, dt)
    for (const e of sim.events) g.events.push({ ...e, slot: p.slot })
    Object.assign(p, { score: sim.score, hits: sim.hits, shots: sim.shots, prompt: sim.prompt })
  }
  g.prep.ready = squad.filter((p) => p.ready && !p.disconnected).length
  if (g.prep.ready !== squad.length) return
  for (const p of squad) {
    Object.assign(p, g.prep.spawn[p.slot], {
      speed: 0,
      vy: 0,
      y: 0,
      aim: 0,
      cooldown: 0,
      recoil: 0,
      reload: 0,
      yaw: 0,
      pitch: 0,
      sprint: 0,
      prompt: null,
    })
    equip(p)
  }
  Object.assign(g, {
    actors: g.prep.actors,
    crates: g.prep.crates,
    phase: 'plane',
    phaseTime: 0,
    prep: null,
    player: squad[0],
    raid: squad[0].raid,
    weapon: squad[0].gun,
  })
  g.events.push({ type: 'radio', text: 'Équipe prête · Départ immédiat' })
}
export function loungeState(g, p) {
  if (!g.prep) return { gathering: null }
  return {
    base: g.base,
    weapon: 'rifle',
    hits: p.hits,
    score: p.score,
    shots: p.shots,
    gathering: {
      count: g.squad.filter((q) => !q.left).length,
      ready: g.prep.ready,
      note: g.time < p.noticeUntil ? p.notice : null,
      lot: tasks[p.kit]?.[1] ?? 'Aucun lot',
      weapon: weapons[p.choice].name,
    },
  }
}
