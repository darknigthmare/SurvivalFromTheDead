// Plan commun à la carte, au relief de collision, aux hordes et au rendu.
// Les coupures sont orientées est-ouest à Kiri et nord-sud au triage.
export const extent = 560
const cache = {}
function make(route) {
  const port = route === 'S'
  const title = port ? 'SHIO · TRIAGE' : 'KIRI · CANAL'
  const posts = {}
  const post = (code, x, z, name, action) => {
    posts[code] = { code, x, z, name, action }
  }
  if (port) {
    post('Y', 490, 210, 'Quai fret')
    post('J', 280, 140, 'Douane', 'Ouvrir le casier de douane')
    post('N', 0, 350, 'Passerelle', 'Falsifier le bordereau · discret')
    post('C', 350, -210, 'Clinique', 'Récupérer deux soins')
    post('M', -210, 280, 'Arsenal', 'Récupérer 48 cartouches')
    post('T', -280, -210, 'Capitainerie', 'Signer le manifeste')
    post('Z', -490, -490, 'Quai pétrolier', 'Appeler la vedette')
  } else {
    post('Y', 0, 490, 'Refuge')
    post('H', -140, 280, 'Hôpital', 'Prendre la poche de sang')
    post('N', -350, 0, 'Écluse', 'Contourner le lecteur · discret')
    post('C', -420, 140, 'Clinique', 'Récupérer deux soins')
    post('M', 420, -140, 'Arsenal', 'Récupérer 48 cartouches')
    post('T', 210, -280, 'Laboratoire', 'Livrer le prélèvement')
    post('Z', -140, -490, 'Héliport', 'Appeler le médecin')
  }
  post('V', 0, 0, port ? 'Pont-bascule' : 'Pont central', 'Forcer le passage · sirène')
  const obstacles = [],
    gardens = [],
    roads = [],
    crossings = [-350, 0, 350]
  const block = (kind, x, z, w, d, h, tone = 0) => obstacles.push({ kind, x, z, w, d, h, tone })
  const across = (kind, x, z, w, d, h) => (port ? block(kind, z, x, d, w, h) : block(kind, x, z, w, d, h))
  for (const x of [-560, 560]) {
    block('wall', x, 0, 1, 1120, 3)
    block('wall', 0, x, 1120, 1, 3)
  }
  // Deux barrières jointives bordent le canal, sauf aux trois franchissements.
  for (const [a, b] of [
    [-560, -360],
    [-340, -10],
    [10, 340],
    [360, 560],
  ]) {
    across(port ? 'rail' : 'water', (a + b) / 2, 0, b - a, 34, 0.04)
    for (const z of [-17, 17]) across('fence', (a + b) / 2, z, b - a, 0.35, 1.3)
  }
  let seed = port ? 28403 : 830
  const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = -7; i <= 7; i++) {
    const line = i * 70
    if (line !== 0 || port) roads.push({ x: 0, z: line, w: 1120, d: 15 })
    if (line !== 0 || !port) roads.push({ x: line, z: 0, w: 15, d: 1120 })
  }
  for (let x = -525; x <= 525; x += 70)
    for (let z = -525; z <= 525; z += 70) {
      const u = port ? z : x,
        v = port ? x : z
      const side = Math.sign(v),
        quay = Math.abs(v) === 35
      const h = (port ? 7 : 13) + Math.floor(rng() * (port ? 4 : 11)) * (port ? 2 : 3)
      const tone = Math.floor(rng() * 6)
      if (quay) {
        across(port ? 'container' : 'shop', u, v + side * 9, 42, 19, port ? 5.4 : 12)
      } else if (!port && (rng() < 0.17 || (x === 35 && z === 455))) {
        gardens.push({ x, z, w: 52, d: 52 })
        block('pavilion', x, z, 13, 9, 6.8, tone)
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            block('tree', x + 21 * a, z + 19 * b, 0.5, 0.5, 6)
            block('tree', x + 14 * a, z + 12 * b, 0.5, 0.5, 6)
            block('stop', x + 8 * a, z + 18 * b, 4, 1, 1)
          }
      } else if (port && rng() < 0.54) {
        // Le joueur peut se glisser entre les rangées de conteneurs.
        for (const a of [-18, 0, 18])
          for (const b of [-14, 14])
            if (rng() < 0.83)
              block('container', x + a, z + b, 11, 22, rng() > 0.57 ? 5.4 : 2.7, Math.floor(rng() * 6))
      } else if (port) {
        block('hangar', x, z, 48, 46, h, tone)
      } else {
        block('shop', x - 12, z, 22, 44, h, tone)
        block('shop', x + 14, z - 12, 19, 20, Math.max(9, h - 9), (tone + 2) % 6)
        block('shop', x + 14, z + 12, 19, 17, h + 3, (tone + 3) % 6)
      }
      if (rng() < 0.66 && !quay) block('van', x + 30, z, 2.4, 6, 2.6, tone)
      if (rng() < 0.5) block('stop', x, z + side * 30, 5, 1.2, 1.12)
    }
  for (const x of [-420, -280, -140, 140, 280, 420])
    for (const z of [-350, -210, 70, 210, 420]) {
      const site = { x: x + (rng() > 0.5 ? 2.45 : -2.45), z: z + 23 }
      block('van', site.x, site.z, 2.4, 6, 2.6, Math.floor(rng() * 6))
    }
  if (port) {
    for (let i = obstacles.length - 1; i >= 0; i--) {
      const o = obstacles[i]
      if (o.kind !== 'wall' && o.x < -420 && o.z < -490) obstacles.splice(i, 1)
    }
    block('water', -490, -528, 140, 64, 0.04)
    block('fence', -490, -496, 140, 0.35, 1.3)
  }
  for (const p of Object.values(posts))
    if (!'YZ'.includes(p.code)) block('terminal', p.x, p.z - 1.6, 1.6, 0.6, 1.68)
  const water = obstacles.filter((o) => o.kind === 'water')
  return { route, port, title, posts, obstacles, gardens, roads, crossings, water }
}
export const wardLayout = (route) => (cache[route] ??= make(route))

export function wardWater(route, x, z) {
  if (route !== 'R' && route !== 'S') return false
  for (const area of wardLayout(route).water)
    if (Math.abs(x - area.x) <= area.w / 2 && Math.abs(z - area.z) <= area.d / 2) return true
  return false
}
