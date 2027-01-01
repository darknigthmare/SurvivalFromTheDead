import { station as deckStation } from './cargo-layout.mjs'
import { stations } from './flight-layout.mjs'

// Les points et les temps du passage sont en coordonnées cabine. Ils survivent
// à la destruction des acteurs du vol et à une relève de l'hôte pendant le saut.
const sat = (x) => Math.min(1, Math.max(0, x))
export const smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x))
function route(f, p, side, station) {
  const way = [[p.x, p.z, 0]]
  function via(x, z) {
    const [a, b, d] = way.at(-1)
    const length = Math.hypot(a - x, b - z)
    if (length > 0.001) way.push([x, z, d + length])
  }
  if (f) {
    // Dans le couloir on longe l'axe des sièges. Dans l'embrasure, on
    // s'aligne sur le centre de la baie avant de franchir le montant.
    if (Math.abs(p.z - station) > 0.53) {
      via(0, p.z)
      via(0, station)
    } else via(p.x, station)
    via(3.43 * side, station)
  } else {
    if (p.z > 7.65) {
      // A seated team member may be called to jump from either console.
      // Cross between the chairs and the centre panel, then take the
      // nearest door. Never draw a straight spline through the radio.
      const lane = (p.x < 0 ? -1 : 1) * deckStation.lane
      if (p.z > 9.83) via(p.x, 9.83)
      via(lane, Math.min(p.z, 9.83))
      via(lane, 7.53)
    } else if (p.z > -4) via(Math.min(0.7, Math.max(-0.7, p.x)), p.z)
    via(Math.min(0.705, Math.max(-0.705, p.x)), -9.68)
  }
  return { way, yaw: p.yaw, pitch: p.pitch, y: p.y, aim: p.aim ?? 0, sprint: p.sprint ?? 0 }
}

export function recordExit(g) {
  if (!g.halo) return
  const f = g.flight,
    door = f?.exit === '2' && f.opened ? 0 : 1,
    side = f ? f.side * (door ? -1 : 1) : 0
  const paths = {}
  let length = 0
  for (const p of g.squad ?? [g.player]) {
    if (p.left) continue
    const path = route(f, p, side, stations[door])
    length = Math.max(length, path.way.at(-1)[2])
    paths[p.slot ?? 0] = path
  }
  return {
    side,
    paths,
    duration: Math.min(2.42, 0.26 + length / 7.6),
    cabin: f
      ? {
          aid: f.aid,
          side: f.side,
          hole: f.hole,
          opened: f.opened,
          blaze: f.blaze,
          extinguished: f.extinguished,
          crank: f.crank,
          pallets: f.pallets?.map(({ launched, at }) => ({ launched, at })),
          passengers: f.aid ? f.passengers.map(({ litter, rescued }) => ({ litter, rescued })) : [],
        }
      : undefined,
  }
}

export function releaseTime(g) {
  return g.phaseTime - (g.insert?.exit?.duration ?? 0)
}
export function aircraftMotion(g) {
  const a = g.insert
  const age = Math.max(0, releaseTime(g))
  return {
    x: a.x,
    y: a.y + 2.7 * smooth(age / 1.4),
    z: a.z + a.dir * 33 * age,
  }
}

// Avant le premier instant de chute, le personnage franchit la porte dans
// le repère du pont. La trajectoire rejoint la position simulée en vol
// une fois la coque dégagée, en conservant la vitesse verticale courante.
export function exitPose(g, p) {
  const a = g.insert
  const e = a?.exit
  const path = e?.paths[p.slot ?? 0]
  if (!path) return
  const age = releaseTime(g)
  if (age >= 1.16) return
  const { way } = path
  const u = sat(g.phaseTime / e.duration)
  const travel = way.at(-1)[2] * u
  let i = 1
  while (i + 1 < way.length && way[i][2] < travel) i++
  const [x0, z0, a0] = way[i - 1],
    [x1, z1, a1] = way[i]
  const k = (travel - a0) / (a1 - a0)
  const depart = smooth(age / 1.16)
  const reach = smooth((age + 0.22) / 0.55)
  const push = Math.max(0, age)
  const ahead = 5 * push
  const x = a.x + x0 + (x1 - x0) * k + e.side * ahead
  const z = a.z + z0 + (z1 - z0) * k - (e.side ? 0 : ahead)
  const y = a.y + path.y * (1 - smooth(u)) - 6.4 * push ** 2
  return {
    x: x + (p.x - x) * depart,
    y: y + (p.y - y) * depart,
    z: z + (p.z - z) * depart,
    yaw: (-e.side * Math.PI) / 2,
    step: Math.sin(travel * 4.12) * 0.037 * (1 - reach),
    lean: smooth(u) * (1 - reach),
    reach,
    depart,
    u,
    path,
    age,
  }
}
