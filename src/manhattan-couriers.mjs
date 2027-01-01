import { clear, distance } from './sim-space.mjs'
import { divideReward } from './operations.mjs'
import { rosters, codes } from './earth-records.mjs'
import { rooms, doorRoom } from './manhattan-layout.mjs'

const names = ['Isaac', 'Nadia', 'Milo']
const kinds = ['medical', 'ammo', 'supply']
const radio = (g, text) => g.events.push({ type: 'radio', text })
const standing = (p) => p && !p.left && p.hp > 0 && !p.down && !p.disconnected
const towards = (a, b) => Math.atan2(a.x - b.x, a.z - b.z)
const faces = (a, goal, dt) => {
  const turn = towards(a, goal) - a.yaw
  a.yaw += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-11 * dt))
}
const who = (p) => 'J' + (p.slot + 1)

// Chaque trajet relie les deux vrais seuils d'une boutique traversante.
// Les deux extrémités de l'allée, séparées de 96 cm, sont dans la réserve.
export function startCouriers(g) {
  const q = g.earth,
    m = g.manhattan
  if (m.letters || m.room !== 'street') return
  m.letters = []
  q.locals = []
  for (const [i, code] of codes.entries()) {
    const shop = g.baseSpace.shops?.find((s) => s.rear && s.kind === kinds[i])
    if (!shop) continue
    const { rear, depth, local } = shop
    const mid = rear.turn ? rear.d : (depth + rear.d) * 0.5
    const ends = [local(0, -2.5), { ...rear.out }]
    const stops = rear.turn ? [local(0, mid), local(0.96, mid)] : [local(0, mid - 0.48), local(0, mid + 0.48)]
    if (!ends.every((end, j) => clear(end, stops[j], 0, 0, 0.33, g))) continue
    m.letters.push({
      code,
      taken: false,
      filed: false,
      slot: null,
      legs: 0,
      pause: 1.75 + i * 0.61,
      returning: false,
    })
    for (const [j, start] of ends.entries()) {
      const finish = stops[j]
      q.locals.push({
        ...start,
        y: 0,
        speed: 0,
        yaw: towards(start, finish),
        id: 942 + 2 * i + j,
        code,
        name: j ? names[i] : rosters.nyc[i],
        courier: true,
        satchel: j === 0,
        taken: false,
        filed: false,
        exchange: 0,
        kind: 'passenger',
        hp: 100,
        radius: 0.32,
        height: 1.75,
        start,
        finish,
      })
    }
  }
  if (m.letters.length)
    radio(g, 'Coursiers · Un pli par binôme. Repérez R sur la carte et remettez le pli au poste indiqué.')
}

// Seul le serveur modifie le registre. Aucun exemplaire dans les sacs des
// joueurs : le relais change le détenteur, jamais le nombre de plis.
function reassign(g, l) {
  if (!l.taken || l.filed || standing(g.squad[l.slot])) return
  const from = g.squad[l.slot]
  const next = g.squad
    .filter(standing)
    .sort((a, b) => (from ? distance(a, from) - distance(b, from) : a.slot - b.slot))[0]
  if (!next) return
  l.slot = next.slot
  radio(g, 'Relève · ' + who(next) + ' reprend le pli ' + l.code)
}

function handoff(pair, l) {
  ++l.legs
  const next = l.legs % 2
  for (const [j, a] of pair.entries()) a.satchel = !l.taken && next === j
}
function walk(g, pair, l, dt) {
  const [a, b] = pair
  if (l.pause > 0) {
    const exchange = l.returning && !l.taken
    const before = l.pause
    l.pause = Math.max(0, l.pause - dt)
    if (exchange && before > 0.7 && l.pause <= 0.7) handoff(pair, l)
    for (const actor of pair) {
      actor.speed = 0
      actor.exchange = exchange ? Math.sin((Math.PI * l.pause) / 1.4) : 0
      if (l.returning) faces(actor, actor === a ? b : a, dt)
      else {
        const near = g.squad.find((p) => standing(p) && distance(p, actor) < 2.7)
        faces(actor, near ?? actor.finish, dt)
      }
    }
    return
  }
  let waiting = true
  for (const actor of pair) {
    const to = l.returning ? actor.start : actor.finish
    const d = distance(actor, to)
    actor.exchange = 0
    if (d < 0.001) {
      actor.speed = 0
      continue
    }
    waiting = false
    faces(actor, to, dt)
    const error = towards(actor, to) - actor.yaw
    const pace = Math.min(1.42, actor.speed + dt * 3.8, Math.sqrt(6 * d), d / dt)
    actor.speed = Math.cos(error) < 0.7 ? 0 : pace
    const fraction = (actor.speed * dt) / d
    actor.x += (to.x - actor.x) * fraction
    actor.z += (to.z - actor.z) * fraction
  }
  if (waiting) {
    l.returning = !l.returning
    l.pause = l.returning ? 1.4 : 4.25
  }
}
function file(g, l) {
  if (!l?.taken || l.filed || !g.earth.recovered.includes(l.code)) return
  const carrier = g.squad[l.slot]
  const room = rooms[g.manhattan.room]
  if (
    !standing(carrier) ||
    room?.code !== l.code ||
    distance(carrier, room.point) > 2.22 ||
    !clear(carrier, room.point, 1, 1, 0, g)
  )
    return
  l.filed = true
  for (const a of g.earth.locals) if (a.code === l.code) a.filed = true
  divideReward(g, 35)
  radio(g, who(carrier) + ' · Pli ' + l.code + ' remis · 35 CR répartis')
}
export function stepCouriers(g, dt) {
  const m = g.manhattan
  for (const l of m.letters ?? []) {
    reassign(g, l)
    if (m.room === 'street')
      walk(
        g,
        g.earth.locals.filter((a) => a.code === l.code),
        l,
        dt,
      )
    else file(g, l)
  }
}
export function courierUse(g, input) {
  const m = g.manhattan,
    p = g.player
  if (m.room !== 'street' || !standing(p) || p.treatment || p.assist || p.haul) return false
  const a = g.earth.locals?.find(
    (a) =>
      a.satchel &&
      !a.taken &&
      distance(a, p) <= 2.48 &&
      Math.abs(a.y - p.y) < 1.25 &&
      clear(a, p, 1.3, 1.3, 0.04, g),
  )
  if (!a) return false
  const l = m.letters.find((l) => l.code === a.code)
  if (!l || l.taken) return false
  const destination = rooms[doorRoom(l.code)].name
  g.prompt = { action: 'use', text: a.name + ' · Pli ' + l.code + ' · ' + destination }
  if (input.use) {
    l.taken = true
    l.slot = p.slot
    for (const member of g.earth.locals)
      if (member.code === l.code) {
        member.satchel = false
        member.exchange = 0
        member.taken = true
      }
    radio(
      g,
      who(p) +
        ' · Pli ' +
        l.code +
        ' retiré auprès de ' +
        a.name +
        ' · Rendez-vous au poste ' +
        l.code +
        ' · ' +
        destination,
    )
  }
  return true
}

export function courierGoal(g) {
  const m = g.manhattan
  const here = rooms[m.room]?.code
  const parcel = m.letters?.find(
    (l) => l.taken && !l.filed && here === l.code && g.earth.recovered.includes(l.code),
  )
  if (parcel) return 'Pli ' + parcel.code + ' · J' + (parcel.slot + 1) + ' au poste de remise'
  return ''
}

export function validCouriers(g) {
  const letters = g.manhattan?.letters
  const locals = g.earth?.locals
  if (letters === undefined) return !g.manhattan || !locals?.length
  if (
    !Array.isArray(letters) ||
    !Array.isArray(locals) ||
    letters.length > 3 ||
    new Set(letters.map((l) => l?.code)).size !== letters.length ||
    locals.length !== letters.length * 2 ||
    new Set(locals.map((a) => a?.id)).size !== locals.length
  )
    return false
  for (const l of letters) {
    if (
      !codes.includes(l?.code) ||
      typeof l.taken !== 'boolean' ||
      typeof l.filed !== 'boolean' ||
      (l.taken ? !Number.isInteger(l.slot) || !g.squad[l.slot] : l.slot !== null) ||
      (l.filed && (!l.taken || !g.earth.recovered.includes(l.code))) ||
      !Number.isSafeInteger(l.legs) ||
      l.legs < 0 ||
      !Number.isFinite(l.pause)
    )
      return false
    const pair = locals.filter((a) => a?.code === l.code)
    if (
      pair.length !== 2 ||
      pair.filter((a) => a.satchel).length !== Number(!l.taken) ||
      pair.some(
        (a) =>
          a.filed !== l.filed ||
          a.taken !== l.taken ||
          ![a.x, a.z, a.start?.x, a.start?.z, a.finish?.x, a.finish?.z].every(Number.isFinite),
      )
    )
      return false
  }
  return true
}
