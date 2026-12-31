import { spawnPack } from './sim-actors.mjs'
import { distance, clear } from './sim-space.mjs'
import { add } from './scavenger-inventory.mjs'

// La radio est boulonnée à la glissière au nord-est de la piste.
export const radio = { x: 7, z: -39 }
export const projects = {
  gate: ['Fortifications', 'Blindage de la radio et pièces pour les barricades'],
  lab: ['Infirmerie', 'Soins supplémentaires au départ'],
  mill: ['Atelier', 'Munitions et production de matériaux'],
}
export const duration = 22
export const newBase = () => ({
  version: 1,
  stock: 3,
  gate: 0,
  lab: 0,
  mill: 0,
  watches: 0,
  runs: 0,
  last: '',
})
export const price = (base, kind) => 3 + base[kind] * 2
const report = (g, text) => g.events.push({ type: 'radio', text })

// Une seule commande de production par sortie, départage dans l'ordre d'arrivée.
export function provision(g, saved, votes) {
  const base = { ...saved }
  const choices = votes.map((k) =>
    Object.hasOwn(projects, k) && base[k] < 3 && price(base, k) <= base.stock ? k : '',
  )
  const score = (kind) => choices.filter((k) => k === kind).length
  const winner = choices.sort((a, b) => score(b) - score(a))[0]
  if (winner) {
    base.stock -= price(base, winner)
    ++base[winner]
    report(g, projects[winner][0] + ' · Niveau ' + base[winner])
  }
  const life = 100 + base.gate * 35
  g.post = { radio, base, life, max: life, status: 'idle', timer: 0, wave: 0, hits: 0 }
  for (const p of g.squad) {
    p.medkits += base.lab
    p.reserve += base.mill * 24
    add(p.raid.bag, 'parts', 3 + base.gate)
  }
}
export function guardPost(g, dt) {
  const post = g.post
  if (!post || g.outcome || g.phase !== 'ground' || ['safe', 'lost'].includes(post.status)) return
  const near = g.squad.some(
    (p) => !p.disconnected && !p.left && p.hp && p.vehicleId == null && distance(p, radio) < 4.8,
  )
  if (post.status === 'idle') {
    if (!near) return
    post.status = 'alarm'
    report(g, 'Poste Nord · Défendez la radio pendant 22 s')
  }
  post.timer += dt
  // Les assaillants viennent des rues et doivent franchir les défenses.
  if (post.wave < 2 && post.timer >= 2 + post.wave * 10) {
    const first = g.actors.length
    spawnPack(g, 3 + g.squad.length + post.wave, radio, 15)
    for (const a of g.actors.slice(first)) a.raider = true
    ++post.wave
    g.events.push({ type: 'breach', ...radio, text: 'Poste Nord · Assaut ' + post.wave + ' / 2' })
  }
  if (!g.decoy) g.noise = { ...radio, until: g.time + 0.4 }
  for (const a of g.actors) {
    if (
      !a.hp ||
      a.sleep ||
      a.nextRadioHit > g.time ||
      distance(a, radio) > 2.35 ||
      !clear(a, radio, 1.3, 1.48, 0, g)
    )
      continue
    a.nextRadioHit = g.time + 1.25
    post.life = Math.max(0, post.life - 12)
    post.hits++
    g.events.push({ type: 'breach', ...radio })
    if (!post.life) {
      post.status = 'lost'
      report(g, 'Radio détruite · Les secours restent joignables')
      return
    }
  }
  if (post.timer >= duration - 1e-8) {
    if (!near) {
      post.timer = duration
      return
    }
    post.status = 'safe'
    for (const p of g.squad) if (p.hp && !p.left) p.reserve += 24
    report(g, 'Poste sécurisé · +5 matériaux et munitions livrées')
  }
}
export function production(g, id) {
  const base = { ...g.post.base }
  const win = g.outcome === 'extracted'
  if (g.post.status === 'safe') {
    base.watches++
    base.stock += 5
  }
  if (win) base.stock += 2
  // Une expédition est toujours possible après une perte.
  base.stock = Math.min(99, base.stock + 1 + base.mill)
  base.runs++
  base.last = id
  return base
}
export function postText(post) {
  const b = post.base
  return `Poste Nord · Fortifications ${b.gate} / Infirmerie ${b.lab} / Atelier ${b.mill} · ${b.stock} matériaux`
}
