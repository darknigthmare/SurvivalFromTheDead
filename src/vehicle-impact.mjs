import { shellBoxes } from './vehicle-shell.mjs'
import { clamp, clear, distance } from './sim-space.mjs'

// Les véhicules regardent -Z. Toutes les zones et traces de choc restent dans
// le repère du châssis, y compris quand il tourne entre deux instantanés.
export function point(v, side, along) {
  const c = Math.cos(v.yaw),
    s = Math.sin(v.yaw)
  return { x: v.x + side * c + along * s, z: v.z - side * s + along * c }
}
export function local(v, a) {
  const c = Math.cos(v.yaw),
    s = Math.sin(v.yaw),
    dx = a.x - v.x,
    dz = a.z - v.z
  return { x: dx * c - dz * s, z: dx * s + dz * c }
}
export function overlaps(v, a, r) {
  const { x, z } = local(v, a)
  return Math.abs(x) < v.radius + r && Math.abs(z) < v.length * 0.5 + r
}

// Test des axes séparateurs sur deux empreintes orientées. Il garde les
// coins du blindé solides, y compris quand un autre véhicule arrive de biais.
export function touches(a, b) {
  const c = Math.abs(Math.cos(a.yaw - b.yaw)),
    s = Math.abs(Math.sin(a.yaw - b.yaw))
  function spans(v, w) {
    const { x, z } = local(v, w)
    return (
      Math.abs(x) < v.radius + w.radius * c + w.length * 0.5 * s &&
      Math.abs(z) < v.length * 0.5 + w.length * 0.5 * c + w.radius * s
    )
  }
  return spans(a, b) && spans(b, a)
}

// Hauteurs du capot, de l'habitacle et de la malle, mesurées sur la flotte.
// Le toit du blindé porte un poste de tir plus étroit que sa caisse.
const volumes = {
  ambulance: [
    [0, 0.96, -2.35, 0.55, 0.24, 1.15],
    [0, 0.97, -1.35, 0.77, 0.24, 2.21],
    [0, 1.06, 1.06, 1.76, 0.24, 2.62],
  ],
  car: [
    [0, 0.87, -1.5, 0.9, 0.18, 1.04],
    [0, 0.91, 0.35, 1.47, 0.18, 1.59],
    [0, 0.88, 1.89, 0.36, 0.19, 1.25],
  ],
  truck: [
    [0, 1.13, -1.88, 0.8, 0.24, 1.28],
    [0, 1.12, 0.62, 2.1, 0.22, 2.13],
    [0, 0.77, 0.15, 0.78, 2.1, 2.77],
  ],
  bike: [
    [0, 0.19, 0.04, 0.68, 0.26, 0.88],
    [0, 0.32, -0.42, 0.22, 0.85, 1.24],
  ],
}
const dimensions = {
  ambulance: { side: 0.95, offset: 1.89, radius: 0.39, width: 0.14 },
  car: { side: 0.865, offset: 1.4, radius: 0.37, width: 0.16 },
  truck: { side: 1, offset: 1.72, radius: 0.43, width: 0.19 },
  bike: { side: 0, offset: 0.72, radius: 0.32, width: 0.12 },
}
for (const [kind, w] of Object.entries(dimensions)) {
  for (const end of [-1, 1])
    for (const side of w.side ? [-1, 1] : [0]) {
      volumes[kind].push([side * w.side, w.width, end * w.offset, w.radius, 0, w.radius * 2])
    }
}

function clip(origin, dx, dz, eye, dy, [x, w, z, d, floor, roof]) {
  let start = 0,
    stop = 1
  function slab(offset, delta, min, max) {
    if (Math.abs(delta) < 1e-10) return offset >= min && offset <= max
    const a = (min - offset) / delta,
      b = (max - offset) / delta
    start = Math.max(start, Math.min(a, b))
    stop = Math.min(stop, Math.max(a, b))
    return stop >= start
  }
  return slab(origin.x, dx, x - w, x + w) && slab(origin.z, dz, z - d, z + d) && slab(eye, dy, floor, roof)
    ? start
    : Infinity
}

const one = [1, 1, 1]
export function traceVehicle(g, p, end, eye, to) {
  let nearest = Infinity,
    vehicle
  for (const v of g.vehicles ?? []) {
    if (!v.parked && p.vehicleId === v.id) continue
    const base = v.parked
      ? (q) =>
          v.y +
          0.048 +
          v.slope * ((q.x - v.x) * v.dx + (q.z - v.z) * v.dz) +
          v.bank * ((q.z - v.z) * v.dx - (q.x - v.x) * v.dz)
      : () => v.y ?? 0
    const origin = local(v, p),
      target = local(v, end)
    // Le parc civil a les cotes de son modèle : on ramène le tir au gabarit.
    const [fx, fy, fz] = v.fit ?? one
    origin.x /= fx
    target.x /= fx
    origin.z /= fz
    target.z /= fz
    const shell = v.fit && v.kind === 'truck' ? [...shellBoxes(v), ...volumes.truck.slice(3)] : volumes[v.kind]
    for (const box of shell) {
      const t = clip(
        origin,
        target.x - origin.x,
        target.z - origin.z,
        (eye - base(p)) / fy,
        (to - eye + base(p) - base(end)) / fy,
        box,
      )
      if (t >= nearest) continue
      nearest = t
      vehicle = v
    }
  }
  if (!vehicle) return
  const impact = {
    x: p.x + (end.x - p.x) * nearest,
    y: eye + (to - eye) * nearest,
    z: p.z + (end.z - p.z) * nearest,
  }
  // Les vitrages, caisses, murs et autres couverts conservent leur priorité.
  if (vehicle.parked) {
    // The Earth collision mask includes this vehicle in its walking grid.
    const d = distance(p, impact),
      t = Math.max(0, 1 - 1.08 / Math.max(0.001, d))
    const edge = { x: p.x + (impact.x - p.x) * t, z: p.z + (impact.z - p.z) * t }
    if (!clear(p, edge, eye, eye + (impact.y - eye) * t, 0, g)) return
    return { vehicle, impact }
  }
  if (clear(p, impact, eye, impact.y, 0, g)) return { vehicle, impact }
}

const labels = { engine: 'Moteur', tank: 'Réservoir', tires: 'Pneu', hp: 'Coque' }
export function impact(g, v, source, amount, cause = 'strike') {
  if (!v || !source || !Number.isFinite(amount) || amount <= 0) return
  // Le souffle atteint chacun des équipiers mais il n'y a qu'une coque.
  // Ignorer ses répétitions sans confondre deux fûts détonant en chaîne.
  const area =
    source.kind === 'fire' || source.kind === 'barrel' ? source.kind + '-' + source.x + '-' + source.z : null
  if (area && v.contact?.at === g.time && v.contact.area === area) return
  const coords = local(v, source)
  const shot = cause === 'shot'
  const x = clamp(coords.x, -v.radius, v.radius)
  const z = clamp(coords.z, -v.length * 0.5, v.length * 0.5)
  const y = shot ? (source.y ?? 0.76) : 0.82
  const w = dimensions[v.kind]
  const [fx, fy, fz] = v.fit ?? one
  const wheel =
    y <= 2 * w.radius &&
    Math.abs(Math.abs(x) / fx - w.side) < w.width + 0.09 &&
    Math.abs(Math.abs(z) / fz - w.offset) <= w.radius + 0.05
  const sideWindow = Math.abs(x) > 0.78 * v.radius
  const glass =
    shot &&
    v.kind !== 'bike' &&
    y / fy >= (v.kind === 'ambulance' ? 1.31 : 1.04) &&
    y / fy < (v.kind === 'ambulance' ? 1.97 : 1.49) &&
    (v.kind === 'ambulance' ? z < -0.71 : Math.abs(z / fz - 0.35) < 1.86)
  const part = glass
    ? 'glass'
    : wheel
      ? 'tires'
      : z < -v.length * 0.205
        ? 'engine'
        : z > v.length * 0.24
          ? 'tank'
          : 'hp'
  const index = (z > 0 ? 1 : 0) * (w.side ? 2 : 1) + Number(w.side > 0 && x > 0)
  const prev = wheel ? v.wheels[index] : v[part]
  const hitPoint = point(v, x, z)
  if (!v.contact || g.time - v.contact.at > 0.09) g.events.push({ type: 'crash', kind: part, ...hitPoint, y })
  const friendly = shot && g.squad && v.seats.some((s) => s != null)
  v.contact = { x, y, z, at: g.time, part, area, friendly: Boolean(friendly) }
  // En escouade les tirs alliés s'arrêtent sur la coque sans blesser l'équipage.
  if (!v.hp || friendly) return
  if (glass) {
    // The shot still transfers a fraction of its energy to the frame.
    v.hp = Math.max(0, v.hp - Math.max(1, Math.round(amount * 0.13)))
    if (!v.hp) v.engine = 0
    const pane = sideWindow ? (x > 0 ? 1 : 0) + (z > 0.47 ? 2 : 0) : z > 0 ? 5 : 4
    if (!((v.panes ?? 0) & (1 << pane))) {
      v.panes = (v.panes ?? 0) | (1 << pane)
      v.glassHit = { x, y, z, at: g.time }
      g.events.push({ type: 'break', kind: 'glass', ...hitPoint, y: y + (v.y ?? 0) })
    }
    return
  }
  const scale = shot ? (v.kind === 'truck' ? 0.49 : v.kind === 'bike' ? 1.1 : 0.88) : 1
  const force = Math.max(1, Math.round(amount * scale))
  const hull = shot ? Math.ceil(force * (part === 'hp' ? 0.6 : 0.24)) : force
  const oldHp = v.hp
  v.hp = Math.max(0, v.hp - hull)
  if (wheel) {
    if (shot && prev > 0) {
      v.puncture = (v.puncture ?? 0) | (1 << index)
      v.leak = { index, at: g.time, x, y, z }
    }
    v.wheels[index] = Math.max(0, prev - Math.round(force * (shot ? 0.65 : 2.35)))
    v.tires = Math.round(v.wheels.reduce((sum, hp) => sum + hp, 0) / v.wheels.length)
  } else if (part !== 'hp') {
    v[part] = Math.max(0, v[part] - Math.round(force * 1.35))
  }
  const now = wheel ? v.wheels[index] : v[part]
  if (!v.hp) v.engine = 0
  if (
    !v.burn &&
    !v.wreck &&
    v.fuel > 0 &&
    ((part === 'tank' && !v.tank) || (!v.hp && v.tank < 60) || (!v.engine && v.tank < 20))
  ) {
    v.burn = { start: g.time, until: g.time + 5.2, slot: g.player.slot ?? 0 }
    g.events.push({ type: 'message', text: 'Fuite en feu · Éloignez-vous ou réparez à l’arrêt' })
  }
  if (!v.hp || (!now && prev) || (now < 60 && prev >= 60) || (v.hp <= 25 && oldHp > 25)) {
    const text = !v.hp
      ? 'Coque détruite · Réparez à l’arrêt'
      : part === 'tank' && now < 60
        ? 'Réservoir percé · Fuite de carburant'
        : labels[part] + (now ? ' · ' + now + ' %' : ' hors service')
    if (!g.squad || shot) g.events.push({ type: 'message', text, slot: g.player.slot })
    else for (const slot of v.seats) if (slot != null) g.events.push({ type: 'message', slot, text })
  }
}

export function blast(g, center) {
  for (const v of g.vehicles ?? []) {
    if (!v.hp || v.seats.some((s) => s != null)) continue
    const d = distance(center, v)
    if (d < 8 && clear(center, v, 0.78, 0.85, 0, g))
      impact(g, v, center, Math.ceil((8 - d) * (v.kind === 'truck' ? 4 : 9)), 'blast')
  }
}
