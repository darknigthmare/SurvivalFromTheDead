import { relays } from './world-layout.mjs'
import { distance, clear } from './sim-space.mjs'

const orders = {
  held: {
    title: 'La relève',
    itinerary: [2, 0],
    text: 'Rouvrez le canal au Poste central. Défendez ensuite l’antenne du Fret ouest pendant huit secondes.',
  },
  fallen: {
    title: 'Les noms manquants',
    itinerary: [1, 2],
    text: 'Retrouvez le registre à la Traverse du Fort. Au Poste central, recopiez les noms sans faire de bruit pendant cinq secondes.',
  },
}
export function readBattle(raw) {
  if (!Object.hasOwn(orders, raw?.result ?? '') || typeof raw.result !== 'string') return null
  const alive = Number.isInteger(raw.alive) ? Math.max(0, Math.min(3, raw.alive)) : 0
  return { alive, result: raw.result, done: raw.done === true }
}
export function debrief(p, g) {
  if (g.squad || g.net) return
  if (g.mode === 'factions' && g.war && ['victory', 'dead'].includes(g.outcome)) {
    const alive = g.actors.filter((a) => a.side === 1 && a.kind === 'rival' && a.hp > 0).length
    p.battle = readBattle({ alive, result: g.outcome === 'victory' ? 'held' : 'fallen' })
  } else if (
    g.mode === 'classic' &&
    g.outcome === 'extracted' &&
    g.followup?.stage === 2 &&
    p.battle?.result === g.followup.result &&
    !p.battle.done
  ) {
    p.battle.done = true
    p.credits += 75
  }
}
export function battleJournal(raw) {
  const b = readBattle(raw)
  if (!b) return ''
  const order = orders[b.result]
  return `<article class="recording"><small>POSTE CENTRAL  /  ${b.result === 'held' ? 'TENU' : 'PERDU'}</small><h3>${order.title}</h3><p>Remnants encore en vie dans la patrouille · ${b.alive} sur 3</p><p>${b.done ? 'Rapport livré · 75 CR versés' : 'Survie classique · M, repère R7. ' + order.text + ' Évacuez avec le rapport pour gagner 75 CR.'}</p></article>`
}
const say = (g, text) => g.events.push({ type: 'radio', text })
export function callPatrol(g, battle) {
  const b = readBattle(battle)
  if (!b || b.done || g.mode !== 'classic' || g.net || g.squad) return
  g.followup = { result: b.result, stage: 0, progress: 0, running: false }
  say(g, 'Remnants · ' + orders[b.result].title + ' · R7 sur la carte')
}
export function patrolTarget(g) {
  const q = g?.followup
  if (q && q.stage < 2 && g.phase === 'ground' && !g.crossing)
    return relays[orders[q.result].itinerary[q.stage]]
}
function close(g, at) {
  return (
    at &&
    !g.vehicle &&
    !g.player.haul &&
    g.player.hp > 0 &&
    distance(g.player, at) < 3 &&
    clear(g.player, at, 1.35, 1, 0, g)
  )
}
const duration = (q) => (q.result === 'held' ? 8 : 5)
export function patrolAction(g, input) {
  const at = patrolTarget(g)
  if (!close(g, at)) return false
  const q = g.followup,
    defend = q.result === 'held'
  const task = !q.stage
    ? defend
      ? 'Rouvrir le canal'
      : 'Lire le registre'
    : defend
      ? 'Défendre l’antenne'
      : 'Copier en silence'
  g.prompt = {
    action: 'use',
    text: 'R7 · ' + task + (q.stage ? ' · ' + Math.ceil(duration(q) - q.progress) + ' s' : ''),
  }
  if (input.use && !q.running) {
    if (!q.stage) {
      q.stage = 1
      say(
        g,
        'R7 · ' +
          patrolTarget(g).site +
          ' · ' +
          (defend ? 'Tenez la position' : 'Pas de tir pendant la copie'),
      )
    } else {
      q.running = true
      if (defend) {
        g.noise = { x: at.x, z: at.z, until: g.time + duration(q), radius: 42 }
        g.events.push({ type: 'siren', x: at.x, z: at.z })
      }
    }
  }
  return true
}
export function patrolTick(g, dt) {
  const q = g.followup
  if (!q?.running) return
  const at = patrolTarget(g)
  if (!close(g, at) || g.extraction || g.mission.transmitting || g.time - (q.last ?? g.time) > dt + 0.01) {
    q.running = false
    q.progress = 0
    delete q.last
    say(g, 'R7 · Liaison perdue, recommencez au relais')
    return
  }
  q.last = g.time
  if (q.result === 'fallen' && g.noise?.until > g.time && distance(g.noise, at) < 10) {
    if (q.progress > 0) say(g, 'R7 · Bruit détecté, reprise après le silence')
    q.progress = 0
    return
  }
  q.progress += dt
  if (q.progress >= duration(q) - 1e-7) {
    q.stage = 2
    q.running = false
    say(g, 'R7 · Rapport prêt · Évacuez pour le remettre au refuge')
  }
}
