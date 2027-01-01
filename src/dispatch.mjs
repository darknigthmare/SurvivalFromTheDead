import {
  active13,
  alternate13,
  battery,
  blocked13,
  callBox,
  cabinet,
  finish13,
  living,
  selfCrew,
  awake,
  pump,
  routes13,
  site13,
} from './dispatch-layout.mjs'
import { guide, passengers, packet } from './dispatch-crew.mjs'
import { distance, clear, clamp } from './sim-space.mjs'
import { circuit } from './outer-port.mjs'
import { status } from './work-orders.mjs'
import { consume } from './scavenger-raid.mjs'
import { damageCover } from './sim-cover.mjs'
import { spawnPack } from './sim-actors.mjs'
import { divideReward } from './operations.mjs'
import { loot } from './match.mjs'
import { canExtract } from './mission.mjs'
const at = (g, p, q, r = 2.28) =>
  awake(p) &&
  !p.haul &&
  !p.carryPose &&
  !p.down &&
  p.vehicleId == null &&
  !p.parkour?.busy &&
  p.y < 0.56 &&
  distance(p, q) < r &&
  clear(p, q, 1.15, 1.2, 0, g)
const ring = (g, q, t = 5) => {
  g.noise = { x: q.x, z: q.z, until: g.time + t }
  g.events.push({ type: 'call', x: q.x, z: q.z })
}
const failed = (g, s, txt) => {
  s.stage = 'lost'
  s.end = g.phaseTime
  s.task = null
  if (g.extraction?.exit.kind === 'column') g.extraction = null
  packet(g, txt + ' · Repli sur H ou C')
}
// The storage awning overloads the service gate if its support is shot out.
// The panel, cap and chain remain ordinary destructible, replicated cover.
function wreck(g) {
  const options = [98, 102, 105, 109]
  for (const z of options) {
    if (
      [...selfCrew(g), ...g.actors, ...(g.vehicles ?? []), ...g.destructibles].some(
        (p) => !p.left && p.hp && Math.abs(p.x - 114) < 6 && Math.abs(p.z - z) < 4,
      )
    )
      continue
    for (const [section, kind, x, w, d, h, hp] of [
      ['post', 'barricade', 111.45, 0.62, 0.56, 1.84, 55],
      ['roof', 'stall', 113.7, 2.8, 1.55, 2.63, 72],
      ['glass', 'glass', 116.7, 2.9, 0.16, 2.35, 15],
    ]) {
      const cover = {
        id: g.destructibles.length + 1,
        kind,
        x,
        z,
        w,
        d,
        h,
        hp,
        maxHp: hp,
        brokenAt: null,
        section,
      }
      g.destructibles.push(cover)
    }
    g.coverVersion++
    return z
  }
}
function begin(g, trigger) {
  const prior = g.transport.dispatch
  if (prior || g.extraction) return
  const people = passengers(g)
  const s = (g.transport.dispatch = {
    stage: 'aid',
    trigger,
    clock: 0,
    people,
    water: 1,
    route: null,
    truck: 76.08,
    gate: wreck(g),
    task: null,
    powered: false,
    fuel: 65,
  })
  const known = people.find((p) => p.known),
    wary = people.find((p) => p.wary)
  packet(
    g,
    known
      ? known.name + ' · Je reconnais votre voix, on vous suit'
      : wary
        ? 'Vous nous avez laissés ici · Restez avec nous'
        : 'Rupture de ligne · Conductrice blessée · Venez à la radio 13',
  )
  ring(g, callBox, 4)
  if (!g.siege) spawnPack(g, 3, { x: 108, z: 70 }, 18)
  return s
}
const act = (g, input, text, fn) => {
  g.prompt = { action: 'use', text }
  if (input.use) fn?.()
  return true
}
function take(g, s, input, target, name, kind, delay, index) {
  const slot = g.player.slot ?? 0
  if (s.task)
    return act(
      g,
      input,
      'J' + (s.task.slot + 1) + ' · ' + s.task.name + ' · ' + Math.ceil(s.task.left) + ' s',
    )
  return act(g, input, name + ' · ' + delay + ' s', () => {
    s.task = { kind, name, index, slot, left: delay, x: target.x, z: target.z }
    g.events.push({ type: 'door', x: target.x, z: target.z })
  })
}

export function dispatchAction(g, input) {
  if (!active13(g) || g.extraction || !g.player.hp) return false
  const p = g.player,
    s = site13(g)
  if (!s) {
    if (at(g, p, callBox))
      return act(g, input, '13 · Accepter le SOS · Détourner le convoi', () => begin(g, 'radio'))
    return false
  }
  if (s.powered && at(g, p, pump) && !g.vehicles?.some((v) => distance(v, pump) < 4.25))
    return act(g, input, 'Pompe P · Arrêtez votre véhicule ici puis utilisez la commande de carburant')
  if (s.stage === 'hold' && at(g, p, finish13(s), 4.18)) {
    if (!canExtract(g)) return act(g, input, 'Objectif de mission à terminer')
    if (s.left < 8) return act(g, input, 'Départ imminent · Revenez au convoi C')
    return act(g, input, 'SEC-13 · Embarquer · Défendez 8 s', () => {
      const exit = finish13(s)
      g.extraction = { exit, progress: 0, contested: false }
      ring(g, exit, 9)
      spawnPack(g, 2, exit, 16)
    })
  }
  if (s.stage !== 'aid') return false
  const i = s.people.findIndex((a) => living(a) && !a.agreed && at(g, p, a))
  if (i >= 0) {
    const a = s.people[i]
    if (a.hurt) return take(g, s, input, a, 'Inès · Poser le bandage du camion', 'aid', 3, i)
    if (a.stress > 65 || a.trust < 20)
      return take(
        g,
        s,
        input,
        a,
        a.name + ' · Rassurer' + (g.raid.bag.items.water ? ' avec 1 eau' : ''),
        'calm',
        g.raid.bag.items.water ? 1 : 3,
        i,
      )
    return take(g, s, input, a, a.name + ' · Escorte au camion', 'lead', a.known ? 0.6 : 1.6, i)
  }
  if (!s.route && at(g, p, battery)) {
    if (!circuit(g, 'E')) return act(g, input, 'D · Activez le coffret E de la forme de radoub')
    const stage = status(g, 'E')
    if (!['panel', 'ready'].includes(stage))
      return act(
        g,
        input,
        stage === 'vehicle'
          ? 'Pièce déjà utilisée · Ouvrez la brèche B'
          : 'D · Réparer E1 puis E2 ou ouvrir la brèche B',
      )
    return take(g, s, input, battery, 'D · Alimenter le détour nord, la pompe et M2', 'grid', 3)
  }
  if (!s.route && at(g, p, cabinet))
    return take(g, s, input, cabinet, 'B · Forcer le passage sud · Bruit', 'winch', 5)
  if (at(g, p, callBox))
    return act(g, input, '13 · ' + s.people.map((a) => a.name + ' · ' + a.state).join(' / '))
  return false
}
function power(g, s) {
  const job = g.mission.jobs?.E
  if (!job || !['panel', 'ready'].includes(job.stage) || !circuit(g, 'E'))
    return packet(g, 'Alimentation E indisponible')
  if (job.stage === 'ready') job.stage = 'panel'
  s.powered = true
  if (g.subway) g.subway.power = true
  s.route = 'N'
  packet(g, 'Déviation nord · Pompe P et quai M2 alimentés')
}
function fall(g, s) {
  const parts = g.destructibles.filter((c) => c.section && c.z === s.gate)
  for (const c of parts) if (c.hp) damageCover(g, c, c.hp + 100)
  if (s.route) return
  s.route = 'S'
  ring(g, cabinet, 9)
  spawnPack(g, 3, cabinet, 18)
  packet(g, 'Passage sud · Repli aux Arnavaux · Surveillez la crue')
}
function task(g, s, dt) {
  const t = s.task
  if (!t) return
  const p = g.squad ? g.squad[t.slot] : g.player
  const person = s.people[t.index]
  if (
    !at(g, p, t) ||
    p.assist ||
    p.treatment ||
    g.extraction ||
    (person && !living(person)) ||
    (!person && s.route)
  ) {
    packet(g, 'Intervention interrompue')
    s.task = null
    return
  }
  if ((t.left -= dt) > 1e-8) return
  s.task = null
  if (t.kind === 'winch') return fall(g, s)
  if (t.kind === 'grid') return power(g, s)
  person.bond = t.slot
  const water = t.kind === 'calm' && consume((p.raid ?? g.raid).bag, 'water', 1)
  person.hp = Math.min(100, person.hp + (person.hurt ? 34 : 0))
  person.hurt = false
  person.trust = clamp(person.trust + (water ? 54 : 31), 0, 100)
  person.stress = clamp(person.stress - (water ? 86 : 46), 0, 100)
  person.morale = clamp(person.morale + 15, 0, 100)
  if (t.kind === 'calm') return packet(g, person.name + ' · D’accord, accompagnez-moi')
  person.agreed = true
  packet(g, person.name + ' · Je rejoins le camion')
}
function launch(g, s) {
  if (!s.people.some((a) => a.boarded)) return failed(g, s, 'Aucun rescapé à bord')
  s.stage = 'run'
  s.origin = s.truck
  s.elapsed = 0
  s.duration = Math.max(7, Math.abs(s.truck - finish13(s).z) / 7.6)
  packet(g, 'Colonne en route · Rendez-vous ' + finish13(s).name)
}
function tickCall(g, s, dt) {
  if (!s.gate || s.collapsed) return
  const post = g.destructibles.find((c) => c.section === 'post' && c.z === s.gate)
  const roof = g.destructibles.find((c) => c.section === 'roof' && c.z === s.gate)
  if (!post || !roof) return
  if (post.hp && roof.hp) return
  if (!s.fall) s.fall = 0.68
  if ((s.fall -= dt) > 0) return
  s.collapsed = true
  fall(g, s)
}
export function lineStep(g, dt) {
  if (!active13(g)) return
  const s = site13(g)
  if (!s) {
    if (g.extraction || g.phaseTime < 12 || !selfCrew(g).some((p) => awake(p) && distance(p, callBox) < 65))
      return
    if (!g.transport.siren) {
      g.transport.siren = true
      packet(g, 'Appel de détresse · Radio 13 au sud du radoub')
    }
    if (g.phaseTime > 36 && (g.flood > 0.67 || g.fires?.some((f) => distance(f, callBox) < 22)))
      begin(g, g.flood > 0.67 ? 'eau' : 'feu')
    return
  }
  if (!blocked13(s)) return
  s.clock += dt
  tickCall(g, s, dt)
  if (s.stage === 'aid') {
    task(g, s, dt)
    guide(g, s, dt)
    if (s.people.every((a) => a.lost)) return failed(g, s, 'Détachement perdu')
    if (s.clock >= 185) return failed(g, s, 'Délai dépassé')
    if (s.route && s.people.every((a) => a.boarded || a.lost)) launch(g, s)
  } else if (s.stage === 'run') {
    const t = Math.min(1, (s.elapsed += dt) / s.duration)
    const z = finish13(s).z
    s.truck = s.origin + (z - s.origin) * t * t * (3 - 2 * t)
    if (t === 1) {
      s.stage = 'hold'
      s.left = 65
      packet(g, finish13(s).name + ' · Embarquement 65 s')
    }
  } else if (s.stage === 'hold' && (s.left -= dt) <= 0) failed(g, s, 'Dernier départ manqué')
}
export function settle13(g) {
  const s = site13(g)
  if (s?.stage !== 'hold' || s.payment) return
  const n = s.people.filter((a) => a.boarded).length
  const amount = 65 * n
  if (g.squad) divideReward(g, amount)
  else {
    g.player.loot += amount
    loot(g.match, 'local', amount)
  }
  s.payment = amount
  s.stage = 'saved'
  packet(g, n + ' à l’abri · +' + amount + ' CR')
}
export function restoreDispatch(g) {
  const s = site13(g)
  if (!s) return true
  if (
    !['run', 'hold', 'aid', 'lost', 'saved'].includes(s.stage) ||
    ![null, 'S', 'N'].includes(s.route) ||
    !Number.isFinite(s.clock) ||
    !Number.isFinite(s.truck) ||
    s.truck < -2 ||
    s.truck > 115
  )
    return false
  if (['run', 'hold', 'saved'].includes(s.stage) && !finish13(s)) return false
  if (
    !Array.isArray(s.people) ||
    s.people.length !== 2 ||
    !s.people.every(
      (p, i) => p.id === -9701 - i && [p.x, p.z, p.hp, p.trust, p.morale, p.stress].every(Number.isFinite),
    )
  )
    return false
  if (s.task && (!Number.isFinite(s.task.left) || !Number.isInteger(s.task.slot) || !g.squad[s.task.slot]))
    return false
  if (g.extraction?.exit.kind === 'column') {
    if (s.stage !== 'hold' || g.extraction.exit.code !== s.route) return false
    g.extraction.exit = finish13(s)
  }
  return true
}
