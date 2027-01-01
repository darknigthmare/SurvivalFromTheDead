import { startFall, traceFallen, strikeRemains } from './combat-remains.mjs'
import { staff } from './base.mjs'
import { inviteCrew } from './refuge-return.mjs'
const people = [
  [
    'medic',
    5.34,
    -2.62,
    'Il reste de la place à l’infirmerie. Je peux préparer un soin plus fort pour la prochaine sortie.',
  ],
  ['mechanic', -5.8, 4.46, 'Les durites du blindé fuient. Si je prends la garde, il consommera moins.'],
  [
    'quartermaster',
    -4.1,
    -2.48,
    'J’ai déniché quatre pièces. Une barricade ou deux leurres, à toi de choisir.',
  ],
]
export const requests = {
  medic: [
    'Retrouver les dossiers du scanner à l’hôpital et revenir en vie.',
    (g) => g.visited?.includes('hospital'),
  ],
  mechanic: ['Parcourir 100 m au volant pendant une sortie et revenir en vie.', (g) => g.driven >= 100],
  quartermaster: [
    'Passer par le marché et le commissariat dans la même sortie, puis revenir en vie.',
    (g) => ['market', 'police'].every((id) => g.visited?.includes(id)),
  ],
}
export function earnHire(base, g) {
  const k = base.request
  if (
    !k ||
    !['victory', 'extracted'].includes(g.outcome) ||
    ['hardcore', 'coop'].includes(g.mode) ||
    !requests[k]?.[1](g) ||
    base.hires.includes(k) ||
    !base[staff[k][1]]
  )
    return
  base.hires.push(k)
  base.request = null
  base.duty = k
  return staff[k][0]
}
export function roster(g) {
  g.actors = people
    .map(([id, x, z, line], i) => ({
      id: i + 501,
      person: id,
      kind: 'player',
      hp: 100,
      x,
      z,
      y: 0,
      yaw: 0,
      speed: 0,
      line,
    }))
    .filter((a) => g.base?.hires.includes(a.person))
  inviteCrew(g)
}
export function talk(g, input) {
  for (const a of g.actors) {
    if (!a.person) continue
    const p = g.player,
      d = Math.hypot(p.x - a.x, p.z - a.z)
    a.yaw = Math.atan2(a.x - p.x, a.z - p.z)
    if (d < 1.84 && (p.x - a.x) * Math.sin(p.yaw) + (p.z - a.z) * Math.cos(p.yaw) > -0.1) {
      g.prompt = { action: 'use', text: 'Parler · ' + staff[a.person][0] }
      if (input.use) {
        g.speaker = a
        g.events.push({ type: 'station', page: 'dialogue' })
      }
    }
  }
}
export function startWatch(g) {
  if (g.phase !== 'refuge' || g.watch) return false
  g.watch = { elapsed: 0, spawned: 0, life: 100, kills: 0 }
  g.actors = []
  Object.assign(g.player, { x: 0, z: -1.55, y: 0, yaw: 0, pitch: -0.044, reload: 0, ammo: 30 })
  return true
}
export function watchShot(g) {
  const p = g.player
  let best,
    nearest = Infinity,
    head = false,
    corpse
  for (const a of g.actors) {
    if (!a.hp) {
      const contact = traceFallen(g, a, p, p.y+1.6, Math.sin(p.yaw), Math.cos(p.yaw), Math.tan(p.pitch), nearest)
      if (contact) {
        best = a
        nearest = contact.depth
        corpse = contact.impact
      }
      continue
    }
    const x = p.x - a.x,
      z = p.z - a.z,
      d = x * Math.sin(p.yaw) + z * Math.cos(p.yaw)
    const y = p.y + 1.6 + Math.tan(p.pitch) * d
    if (
      d <= 0 ||
      d >= nearest ||
      y < 0 ||
      y > 1.91 ||
      Math.abs(x * Math.cos(p.yaw) - z * Math.sin(p.yaw)) > (y > 1.52 ? 0.24 : 0.42)
    )
      continue
    nearest = d
    corpse = null
    best = a
    head = y > 1.52
  }
  if (!best) return
  if (corpse) {
    strikeRemains(g,p,best,39,corpse)
    return {hit:best,impact:corpse}
  }
  best.hp = Math.max(0, best.hp - (head ? 98 : 39))
  best.hit = 1
  g.hits++
  g.events.push({ type: 'hit', x: best.x, y: head ? 1.7 : 1.2, z: best.z, headshot: head })
  if (!best.hp) {
    startFall(g,best,p,head)
    g.watch.kills++
  }
  return { hit: best, impact: {
    x: p.x - nearest * Math.sin(p.yaw),
    y: p.y + 1.6 + Math.tan(p.pitch) * nearest,
    z: p.z - nearest * Math.cos(p.yaw),
  } }
}
export function defend(g, dt) {
  const w = g.watch
  if (!w || w.done) return
  w.elapsed += dt
  if (w.spawned < 15 && w.elapsed >= 1.5 + w.spawned * 1.38) {
    const n = w.spawned++,
      fast = n % 4 === 3
    g.actors.push({
      id: n + 800,
      kind: fast ? 'runner' : 'walker',
      x: [0, -2.2, 2.2, -1.2, 1.3][n % 5],
      z: -13.6,
      y: 0,
      yaw: Math.PI,
      hp: fast ? 67 : 92,
      hit: 0,
      speed: fast ? 2.36 : 1.38,
      attack: 0,
    })
  }
  for (const a of g.actors) {
    if (a.dead) {
      a.dead = Math.min(1, a.dead + dt * 72 / 84)
      a.sinceDeath += dt
      continue
    }
    a.hit = Math.max(0, a.hit - 5 * dt)
    if (a.z < -5.8) a.z += a.speed * dt
    else {
      a.speed = 0
      a.attack = Math.max(0, a.attack - dt)
      if (!a.attack) {
        a.attack = 1
        w.life = Math.max(0, w.life - 10)
        g.events.push({ type: 'damage', angle: 0 })
      }
    }
  }
  g.actors = g.actors.filter((a) => !(a.sinceDeath > 16))
  if (w.life === 0 || w.kills === 15) {
    w.done = true
    g.events.push({ type: 'station', page: 'watchResult' })
  }
}
