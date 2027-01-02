import { wounded } from './tension.mjs'
import { assembly, divideReward } from './operations.mjs'
import { cityUse } from './city-services.mjs'
import { bootUse } from './earth-parking.mjs'
import { localLife, updateStreets, deliver, relayUse } from './earth-locals.mjs'
import { clear, distance, navigator } from './sim-space.mjs'
import { spawn, safeSpawn } from './sim-actors.mjs'
import { placeCrate } from './sim-supplies.mjs'
import { loot } from './match.mjs'
import { initTrail, followTrail, trailTarget } from './earth-trail.mjs'
import { boardRide, placeRides, takeCar } from './earth-rides.mjs'
import { tier } from './earth-lofts.mjs'
import { useLot } from './earth-garage.mjs'
import { attachCycle, bikeUse, updateLocks } from './earth-cycle.mjs'
import { saveTrail } from './earth-save.mjs'
import { datum } from './earth-altitude.mjs'
import { earthSpace, site } from './earth-space.mjs'
export function earthPosts(map) {
  const monaco = map.city?.city === 'Monaco'
  const radius = monaco ? 400 : map.r
  const pos = (u, v) => map.street(u * radius, v * radius)
  return [
    { ...pos(-0.72, 0.29), code: 'A', name: 'Dispensaire', reward: 85 },
    { ...pos(0.74, -0.08), code: 'B', name: 'Sirène', reward: 145 },
    { ...pos(-0.12, -0.79), code: 'C', name: 'Archives', reward: 210 },
    { ...(monaco ? map.street(334,553) : pos(0.6, 0.81)), code: 'X', name: monaco ? 'Port Hercule' : 'Évacuation', kind: 'earth' },
  ]
}
export function flyEarth(g) {
  const id = site(g.sector)
  const map = (g.baseSpace = earthSpace(id))
  g.earth = { id, night: g.earthNight, posts: earthPosts(map), recovered: [], activated: false }
  g.vehicles = []
  g.destructibles = []
  useLot(g)
  Object.assign(g.player, map.street(0, 69))
}
const say = (g, text) => g.events.push({ type: 'radio', text })
function intercept(g, at, count) {
  const rally = g.extraction ? { ...at, until: g.time + 14, navigate: navigator(g) } : null
  for (let i = 0; i < count && g.actors.length < g.actorBudget; i++) {
    const angle = i * 2.4 + at.x,
      d = 22 + 6 * (i % 3)
    const p = g.baseSpace.street(at.x + Math.sin(angle) * d, at.z + Math.cos(angle) * d)
    if (!safeSpawn(g, p, 13) || g.actors.some((a) => distance(p, a) < 2)) continue
    const a = spawn(g, i % 4 === 0 ? 'runner' : i === 2 ? 'sleeper' : 'walker', p)
    if (a && rally) a.rally = rally
  }
}
export function landEarth(g) {
  g.phase = 'earth'
  g.navigate = navigator(g)
  // À la réception, préserver le regard si la rue est libre. Près d’un mur
  // proposer l’axe dégagé le plus proche du regard de la descente.
  const p = g.player
  if (g.earth.id === 'utrecht') {
    initTrail(g)
    attachCycle(g)
  }
  if (g.baseSpace.ground) {
    p.y = g.baseSpace.ground(p.x, p.z)
    g.earth.altitude = Math.round((p.y + datum) * 10) / 10
  }
  for (let j = 0; j <= 32; j++) {
    const yaw = p.yaw + (Math.ceil(j / 2) * (j % 2 ? 1 : -1) * Math.PI) / 16
    if (clear(p, { x: p.x - 12 * Math.sin(yaw), z: p.z - 12 * Math.cos(yaw) }, p.y + 1, p.y + 1, 0.32, g)) {
      p.yaw = yaw
      break
    }
  }
  g.transport = null
  const { posts } = g.earth
  for (const post of posts) intercept(g, post, 5)
  for (const [i, p] of posts.entries()) {
    placeCrate(g, ['medical', 'supply', 'treasure', 'ammo'][i], g.baseSpace.street(p.x + 9, p.z - 6))
    placeCrate(g, 'ammo', g.baseSpace.street(p.x * 0.62, p.z * 0.6))
  }
  for (const [x, z] of [
    [-21, 55],
    [19, 19],
    [38, 72],
    [-98, -100],
    [-74, -15],
  ]) {
    const p = g.baseSpace.street(x, z)
    if (safeSpawn(g, p, 14)) spawn(g, 'walker', p)
    placeCrate(g, 'supply', g.baseSpace.street(x + 6, z + 8))
  }
  for (const shop of g.baseSpace.shops ?? []) {
    if (shop.drawn && !shop.crate) continue
    placeCrate(g, shop.kind, shop.cache)
    if (shop.rear?.cache) placeCrate(g, 'supply', shop.rear.cache)
  }
  localLife(g, g.dispatches)
  placeRides(g)
  if (g.earth.trail) say(g, 'Utrecht · T0 lance la traversée. Activez deux postes sur trois pour ouvrir X.')
  else if (g.operation !== 'nyc')
    say(g, 'Relais Terre · Deux postes sur trois. A soigne, B coupe la sirène, C rapporte plus.')
}
export function targetEarth(g) {
  const q = g.earth
  const target = trailTarget(q)
  if (target && !g.extraction) return target
  if (q.recovered.length >= 2) return q.posts[3]
  return q.posts
    .slice(0, 3)
    .filter((p) => !q.recovered.includes(p.code))
    .sort((a, b) => distance(g.player, a) - distance(g.player, b))[0]
}
export function earthGoal(g) {
  const q = g.earth,
    goal = targetEarth(g)
  if (assembly(g.extraction)) return assembly(g.extraction)
  if (g.extraction) return 'Tenez la zone · ' + Math.ceil((1 - g.extraction.progress) * 8) + ' s'
  const heading = Math.round((Math.atan2(goal.x - g.player.x, g.player.z - goal.z) * 4) / Math.PI)
  const cardinal = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'][(heading + 8) % 8]
  if (q.trail && !q.trail.started && g.phaseTime < 9 && !q.recovered.length)
    return 'T0 · Traversée ouest 5,2 km   /   A B C · Mission courte'
  if (q.bridgeMessage)
    return q.bridgeMessage + (q.bike.mounted ? ' · ' + Math.round(q.bike.speed * 3.6) + ' km/h' : '')
  if (trailTarget(q)) {
    if (q.bike?.mounted)
      return (
        'Vélo · ' +
        Math.round(q.bike.speed * 3.6) +
        ' km/h · ' +
        goal.code +
        ' ' +
        cardinal +
        ' ' +
        Math.ceil(distance(g.player, goal)) +
        ' m · ' +
        q.trail.leg
      )
    return (
      goal.code +
      ' · ' +
      cardinal +
      ' · ' +
      Math.ceil(distance(g.player, goal)) +
      ' m · ' +
      q.trail.leg +
      ' · ' +
      Math.round(q.trail.distance) +
      ' m'
    )
  }
  return (
    q.recovered.length +
    '/3  ·  ' +
    cardinal +
    '  ·  ' +
    goal.code +
    ' ' +
    goal.name +
    '  ·  ' +
    Math.ceil(distance(g.player, goal)) +
    ' m'
  )
}
export function stepEarth(g, input, dt, pickup, distraction) {
  const q = g.earth,
    p = g.player
  g.prompt = null
  if (g.decoy && g.decoy.until <= g.time) g.decoy = null
  if (q.bike) updateLocks(g, dt)
  updateStreets(g, dt)
  if (input.decoy && !q.bike?.mounted) distraction(g)
  const reach = (v, d = 3) => distance(p, v) <= d && clear(p, v, 0, 0, 0, g)
  if (g.vehicle) {
    if (g.vehicle.v > -2 && Math.abs(g.vehicle.v) <= 2) g.prompt = { action: 'use', text: 'Descendre · ' + g.vehicle.name }
    if (q.trail) followTrail(g, input, intercept)
    return
  }
  if (g.extraction) {
    if (!reach(q.posts[3], 5)) {
      g.extraction = null
      say(g, 'Contact perdu · Revenez au feu blanc')
    } else if ((g.extraction.progress += dt / 8) >= 1 - 1e-8) return 'extracted'
    return
  }
  // À l'étage, rien de la rue n'est à portée de main.
  if (p.loft && tier(g.baseSpace, p) > 0) return
  if (q.trail && followTrail(g, input, intercept)) return
  if (q.bike?.mounted) return void bikeUse(g, input)
  const station = q.posts.find((v) => !q.recovered.includes(v.code) && reach(v, v.code === 'X' ? 5 : 3))
  if (station) {
    const { code, name, reward } = station
    const exit = code === 'X'
    if (exit && q.recovered.length < 2) {
      g.prompt = { action: 'use', text: 'Deux postes requis' }
      return
    }
    if (!input.use) {
      g.prompt = {
        action: 'use',
        text: exit ? 'Demander l’évacuation · 8 s' : name + ' · +' + reward + ' CR',
      }
      return
    }
    if (exit) {
      g.extraction = { exit: station, progress: 0 }
      if (!q.activated) {
        q.activated = true
        g.wave++
        const silent = q.recovered.includes('B')
        if (!silent) g.noise = { ...station, until: g.time + 12 }
        intercept(g, station, wounded(g, silent ? 3 : 10))
      }
      g.events.push({ type: 'call' })
    } else {
      q.recovered.push(code)
      if(g.operation === 'monaco' && g.squad){
        divideReward(g,reward)
        if(code==='A')for(const member of g.squad)if(!member.left)member.medkits++
      } else {
        p.loot += reward
        loot(g.match, 'local', reward)
        if (code === 'A') p.medkits += 2
      }
      if (code === 'B' && q.alarm?.until > g.time) {
        if (g.noise?.until === q.alarm.until) g.noise = null
        q.alarm = null
      }
      if (code === 'C') {
        g.noise = { ...station, until: g.time + 9 }
        intercept(g, station, wounded(g, 4))
        g.wave++
      }
      say(
        g,
        { A: g.squad ? 'Soins distribués' : 'Deux soins récupérés', B: 'Sirène coupée', C: 'Archives · Signal intercepté' }[code] +
          (q.recovered.length >= 2 ? ' · X disponible' : ' · Un poste restant'),
      )
      deliver(g, code)
    }
    return
  }
  const crate = g.crates.find((c) => reach(c, 2.4))
  // Le coffre derrière la caisse d'abord, la portière ensuite.
  if (!crate && !q.wiring && bootUse(g, input)) return
  if (!crate && !q.wiring && boardRide(g, input)) return
  if (!crate && bikeUse(g, input)) {
    if (q.bike.mounted) saveTrail(g)
    return
  }
  if (crate) {
    if (input.use) pickup(g, crate)
    else g.prompt = { action: 'use', text: 'Récupérer le lot' }
  } else if (!takeCar(g, input) && !relayUse(g,input))cityUse(g,input)
}
