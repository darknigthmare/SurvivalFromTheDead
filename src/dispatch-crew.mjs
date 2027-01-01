import { awake, boardPoint, selfCrew, living } from './dispatch-layout.mjs'
import { clamp, move, navigator, clear, distance } from './sim-space.mjs'

const paths = new WeakMap()
function path(g, key) {
  let table = paths.get(g)
  if (!table) paths.set(g, (table = new Map()))
  if (!table.has(key)) table.set(key, navigator(g))
  return table.get(key)
}
export const packet = (g, text) => g.events.push({ type: 'radio', text: 'SEC-13 · ' + text })
export const locker = { x: 107, z: 60 }
export function passengers(g) {
  const memory = g.witness
  return ['Inès', 'Malik'].map((name, i) => {
    const known = !!(memory?.rescued & (1 << i))
    const wary = !!(memory?.lost & (1 << i))
    const scar = !!(memory?.injured & (1 << i))
    return {
      id: -9701 - i,
      kind: 'passenger',
      name,
      x: 109.8 - i * 2.7,
      z: 66 - i * 2,
      y: 0,
      yaw: Math.PI,
      hp: i ? 86 : 46,
      hurt: !i,
      scars: +scar + Number(!i),
      known,
      wary,
      stress: wary ? 54 : known ? 17 : 32,
      trust: wary ? 8 : known ? 61 : 27,
      bond: null,
      morale: known ? 81 : wary ? 32 : 55,
      speed: 0,
      crouch: i ? 0 : 1,
      radius: 0.32,
      height: 1.75,
      agreed: false,
      boarded: false,
      lost: false,
      state: i ? 'cherche' : 'blessée',
      fright: 0,
    }
  })
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
function walk(g, p, dest, dt, pace, key) {
  if (!dest || dist(p, dest) < 0.48) {
    p.speed = 0
    return
  }
  const w = clear(p, dest, 0, 0, 0.33, g) ? dest : path(g, key)(p, dest, g.time)
  const yaw = Math.atan2(p.x - w.x, p.z - w.z)
  const d = Math.min(dist(w, p), dt * pace)
  const { x, z } = p
  move(p, -Math.sin(yaw) * d, -Math.cos(yaw) * d, false, g)
  p.yaw = yaw
  p.speed = Math.hypot(x - p.x, z - p.z) / dt
}
function pressureAt(g, s, p, dt) {
  const nearby = selfCrew(g).filter((a) => awake(a) && distance(p, a) < 7)
  let pressure = 0,
    hit = false
  for (const a of g.actors) {
    if (!a.hp || a.kind === 'rival' || a.sleep || a.rest) continue
    const d = dist(p, a)
    if (d > 12 || !clear(a, p, 1, 1, 0, g)) continue
    pressure += d < 4 ? 2 : 1
    if (d < 1.53 && a.cooldown <= 0 && !a.stagger && (!a.target || a.target === p)) {
      a.cooldown = 1.6
      a.attack = 0.27
      p.hp = Math.max(0, p.hp - 9)
      p.stress += 18
      p.scars++
      hit = true
    }
  }
  const escort = nearby.find((a) => (a.slot ?? 0) === p.bond)
  if (escort) p.lastSafe = s.clock
  const protectedByTeam = escort || nearby.length
  const noise = g.noise?.until > g.time && dist(g.noise, p) < 12
  p.stress = clamp(
    p.stress + dt * (Math.min(22, pressure * 4) + (noise ? 5 : 0) - (protectedByTeam ? 10 : 1.6)),
    0,
    100,
  )
  p.morale = clamp(p.morale + dt * (protectedByTeam ? 2.3 : pressure ? -4 : -0.2), 0, 100)
  if (p.agreed) p.trust = clamp(p.trust + dt * (escort ? 1.1 : protectedByTeam ? 0.5 : -0.2), 0, 100)
  p.hit = Math.max(0, hit ? 0.3 : (p.hit ?? 0) - dt)
  p.fright = clamp(p.fright + dt * (p.stress > 79 && !protectedByTeam ? 1 : -2), 0, 14)
  if (p.fright >= 12 || !p.hp) {
    p.lost = true
    p.state = p.hp ? 'parti' : 'tombé'
    packet(g, p.name + (p.hp ? ' a quitté la colonne' : ' ne répond plus'))
    for (const ally of s.people)
      if (ally !== p && living(ally)) {
        ally.stress = clamp(ally.stress + 28, 0, 100)
        ally.morale = Math.max(0, ally.morale - 25)
      }
  }
}
export function guide(g, s, dt) {
  for (const [i, p] of s.people.entries()) {
    if (!living(p)) continue
    pressureAt(g, s, p, dt)
    if (!living(p)) continue
    p.crouch = p.hurt ? 0.92 : p.stress > 68 ? 0.45 : 0
    p.speed = 0
    if (s.task?.index === i || p.hurt) continue
    if (p.stress > 76 && !p.agreed) {
      p.state = 'à couvert'
      walk(g, p, { x: 104, z: 71 }, dt, 3.8, 'escape')
      continue
    }
    if (!p.agreed) {
      if (i === 1 && s.water) {
        p.state = 'cherche de l’eau'
        walk(g, p, locker, dt, 1.9, 'locker')
        if (distance(p, locker) < 1) {
          s.water = 0
          p.drink = true
          p.morale = Math.min(100, p.morale + 8)
          packet(g, 'Malik a trouvé une gourde')
        }
      } else if (p.drink && s.people[0].hurt && living(s.people[0])) {
        p.state = 'aide Inès'
        walk(g, p, s.people[0], dt, 2.1, 'ally')
        if (distance(p, s.people[0]) < 1.15) {
          p.drink = false
          s.people[0].hp += 9
          s.people[0].stress = Math.max(0, s.people[0].stress - 16)
          p.trust = Math.min(100, p.trust + 9)
          packet(g, 'Malik a partagé son eau avec Inès')
        }
      } else p.state = 'attend'
      continue
    }
    const destination = boardPoint(i)
    const guard = selfCrew(g).find((a) => awake(a) && (a.slot ?? 0) === p.bond)
    const danger = p.stress >= 78
    const target = danger && guard ? guard : destination
    p.state = danger ? 'cherche un abri' : 'rejoint le camion'
    walk(g, p, target, dt, danger ? 3.7 : i ? 2.48 : 1.92, 'evac' + i)
    if (distance(p, destination) < 1.02 && clear(p, destination, 0, 0, 0, g)) {
      p.boarded = true
      p.speed = 0
      p.state = 'à bord'
      packet(g, p.name + ' à bord · ' + s.people.filter((a) => a.boarded).length + '/2')
    }
  }
}
