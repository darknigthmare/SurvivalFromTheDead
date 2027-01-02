import { divideReward } from './operations.mjs'
import { wardLayout } from './tokyo-layout.mjs'
import { wardSpace } from './tokyo-space.mjs'
import { distance, navigator, clear, street } from './sim-space.mjs'
import { safeSpawn, spawn } from './sim-actors.mjs'
import { alarm } from './tension.mjs'
import { focusedCase } from './search.mjs'
import { placeCrate } from './sim-supplies.mjs'
import { loot } from './match.mjs'

const radio = (g, text) => g.events.push({ type: 'radio', text })
const first = (q) => (q.route === 'R' ? 'H' : 'J')
const mission = (q) => (!q.done[first(q)] ? [first(q)] : !q.pass ? ['V', 'N'] : !q.done.T ? ['T'] : ['Z'])
export function wardChoices(g) {
  const q = g.tokyo.ward
  const { posts } = wardLayout(q.route)
  return mission(q)
    .concat(['M', 'C'].filter((id) => !q.done[id]))
    .map((id) => posts[id])
}
export function wardTarget(g) {
  const q = g.tokyo.ward
  const { posts } = wardLayout(q.route)
  return mission(q)
    .map((code) => posts[code])
    .sort((a, b) => distance(g.player, a) - distance(g.player, b))[0]
}
export function wardGoal(g) {
  const q = g.tokyo.ward
  if (g.extraction) return 'Z · Tenez le cercle · ' + Math.ceil(8 * (1 - g.extraction.progress)) + ' s'
  const t = wardTarget(g)
  if (!q.pass && q.done[first(q)])
    return 'V · Sirène   /   N · Discret   ·   ' + t.code + ' à ' + Math.ceil(distance(g.player, t)) + ' m'
  return t.code + ' · ' + t.name + ' · ' + Math.ceil(distance(g.player, t)) + ' m'
}

function pack(g, point, amount, alert) {
  const rally = alert ? { x: point.x, z: point.z, until: g.time + 14, navigate: navigator(g) } : null
  const types = alert
    ? ['runner', 'walker', 'walker', 'runner', 'walker', 'screamer']
    : ['walker', 'sleeper', 'runner', 'walker']
  if (alert) amount = alarm(g, amount)
  for (let i = 0; i < amount; i++) {
    const a = i * Math.PI * 0.5 + Math.floor(i / 4) * 0.26
    const r = (alert ? 15 : 7) + i * 2
    const at = street(point.x + Math.round(r * Math.sin(a)), point.z + Math.round(r * Math.cos(a)), g)
    if (!safeSpawn(g, at, 10)) continue
    const actor = spawn(g, types[i % types.length], at)
    if (actor && alert) actor.rally = rally
  }
  if (alert) {
    g.noise = { x: point.x, z: point.z, until: g.time + 8 }
    g.events.push({ type: 'call' })
    g.wave++
  }
}
export function enterWard(g) {
  const t = g.tokyo,
    journey = t.journey
  if (t.ward || journey.stage !== 'arrival') return
  journey.stage = 'district'
  const route = journey.route
  const { posts, port } = wardLayout(route)
  const { x, z } = posts.Y
  const q = (t.ward = { route, done: {}, pass: null, visited: {}, enteredAt: g.time, alarm: false })
  Object.assign(g, {
    baseSpace: wardSpace(route),
    actors: [],
    crates: [],
    decoy: null,
    noise: null,
    extraction: null,
    prompt: null,
  })
  g.navigate = navigator(g)
  Object.assign(g.player, { x, z, y: 0, yaw: port ? Math.PI / 2 : 0, pitch: 0 })
  // Les caisses restantes de la voiture restent à quai. Tout ce qui a
  // réellement été pris voyage avec la même personne et le même sac.
  placeCrate(g, 'supply', port ? { x: x - 10, z: z + 3 } : { x: x + 3, z: z - 10 })
  placeCrate(g, port ? 'ammo' : 'medical', port ? { x: x - 47, z: z - 3 } : { x: x - 3, z: z - 47 })
  for (const post of Object.values(posts)) {
    if (post.code === 'Y') continue
    const kind = ['N', 'M'].includes(post.code) ? 'treasure' : post.code === 'C' ? 'medical' : 'ammo'
    placeCrate(g, kind, street(post.x + 5, post.z + 4, g))
  }
  for (const i of [-420, -210, 210, 420])
    for (const j of [-350, 140]) placeCrate(g, 'supply', street(i - 4, j + 2, g))
  if (port) pack(g, { x: x - 38, z }, 3, false)
  radio(
    g,
    port
      ? 'Shio · Trouvez le manifeste des disparus à la douane J. Infectés sur le parvis.'
      : 'Kiri · Prélèvement pour le laboratoire. Passez à l’hôpital H. Répit jusqu’au carrefour.',
  )
  // Keep the arrival group out of the street encounter pool on backtracking.
  q.visited.Y = true
}

function patrols(g, q, posts) {
  for (const site of Object.values(posts)) {
    if (q.visited[site.code] || distance(site, g.player) > 84) continue
    q.visited[site.code] = true
    pack(g, site, site.code === 'N' ? 1 : site.code === 'Z' ? 2 : 3, false)
  }
  // Each additional crossroads is activated only once. The middle of a
  // block remains safe to regroup before entering the next main street.
  const x = Math.round(g.player.x / 140) * 140,
    z = Math.round(g.player.z / 140) * 140
  const key = x + '/' + z
  if (!q.visited[key] && Math.abs(x) < 560 && Math.abs(z) < 560 && distance(g.player, { x, z }) < 58) {
    q.visited[key] = true
    if ((x + z) % 280 === 0 && Object.values(posts).every((post) => distance(post, { x, z }) > 97)) {
      pack(g, { x, z }, 2, false)
      placeCrate(g, 'supply', street(x - 3, z + 6, g))
    }
  }
}

function complete(g, q, point) {
  const { code } = point,
    p = g.player
  q.done[code] = true
  const pay = (amount) => {
    if (g.squad) return divideReward(g, amount)
    p.loot += amount
    loot(g.match, 'local', amount)
  }
  switch (code) {
    case 'C':
      p.medkits += 2
      radio(g, 'Clinique vidée · Deux soins récupérés')
      break
    case 'M':
      p.reserve += 48
      radio(g, 'Arsenal vidé · 48 cartouches récupérées')
      break
    case 'J':
    case 'H':
      if (code === 'J') p.reserve += 24
      else p.medkits++
      pay(90)
      radio(
        g,
        (code === 'J' ? 'Manifeste et 24 cartouches' : 'Prélèvement et un soin') +
          ' · V déclenche la sirène. Détour silencieux en N.',
      )
      break
    case 'V':
    case 'N':
      q.pass = code
      if (code === 'V') {
        pack(g, point, 6, true)
        radio(g, 'Sirène · Patrouille en route vers T. Préparez une diversion.')
      } else {
        pay(90)
        radio(g, 'Détour validé · Accès discret à T et prime de 90 CR')
      }
      break
    case 'T':
      pay(q.route === 'R' ? 140 : 205)
      if (q.pass === 'V') pack(g, point, 4, true)
      radio(
        g,
        (q.route === 'R' ? 'Échantillon sécurisé' : 'Manifeste transmis') +
          ' · Rejoignez Z et tenez le cercle huit secondes.',
      )
      break
  }
  g.events.push({ type: 'build' })
}
export function stepWard(g, input, dt, pickup) {
  const q = g.tokyo.ward,
    p = g.player
  const { posts } = wardLayout(q.route)
  patrols(g, q, posts)
  const z = posts.Z
  const inside = distance(p, z) <= 5.5
  if (g.extraction && g.squad && inside) return
  if (g.extraction && !g.squad) {
    if (!inside) {
      g.extraction = null
      radio(g, 'Hors zone · Relancez le décompte en Z')
    } else {
      g.extraction.progress = Math.min(1, g.extraction.progress + dt / 8)
      if (g.extraction.progress >= 1 - 1e-8) {
        g.extraction.progress = 1
        return 'extracted'
      }
      return
    }
  }
  const site = Object.values(posts).find(
    (o) => o.code !== 'Y' && (o === z ? inside : distance(o, p) < 2.65 && clear(p, o, 1, 1, 0.04, g)),
  )
  if (site) {
    const code = site.code
    if (q.done[code] || ('VN'.includes(code) && q.pass)) return
    if (!wardChoices(g).includes(site)) {
      g.prompt = { action: 'use', text: 'Accès bloqué · ' + wardGoal(g) }
      return
    }
    g.prompt = { action: 'use', text: code + ' · ' + site.action }
    if (input.use && !input.fire && !input.melee) {
      if (site !== z) return complete(g, q, site)
      g.extraction = { exit: { ...site, kind: q.route === 'R' ? 'helicopter' : 'boat' }, progress: 0 }
      if (!q.alarm) {
        q.alarm = true
        pack(g, z, q.route === 'R' ? 4 : 6, true)
      }
      radio(g, 'Tenez le cercle huit secondes · Tir et soins autorisés')
    }
    return
  }
  const item = focusedCase(g, p, 2.55)
  if (item) {
    g.prompt = { action: 'use', text: 'Fouiller la caisse' }
    if (input.use) pickup(g, item)
  }
}
