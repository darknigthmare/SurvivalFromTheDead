import { terraces, ropeEnd } from './terraces.mjs'
import { edge as lipWidth } from './glide.mjs'
import { bounds, obstacles } from './world-layout.mjs'
import { clamp, clear, walkingSpace } from './sim-space.mjs'

// A climb must end on a stable, walkable surface. Wreckage, foliage,
// destructible props and moving vehicles are never valid handholds.
const surfaces = obstacles.filter(
  (b) => ['cargo', 'crate', 'barrier', 'car'].includes(b.kind) && b.h >= 0.65 && b.h <= 2.65,
)
// Préserver les anciens indices de surfaces lors de la reprise du serveur.
const lowCount = surfaces.length
surfaces.push(...terraces.map(({ box }) => box))
export function onTerrace(p, id) {
  const b = terraces[id - 1]
  p.parkour = { ...roof(b.box), terrace: id }
  p.vy = p.speed = 0
  p.y = b.box.h
}
const ease = (t) => t * t * (3 - 2 * t)
const step = (u, a, b) => ease(clamp((u - a) / (b - a), 0, 1))
const at = (p, dx, dz, d) => ({ x: p.x + d * dx, z: p.z + d * dz })
const inside = (b, p, pad = 0) => Math.abs(p.x - b.x) <= b.w / 2 - pad && Math.abs(p.z - b.z) <= b.d / 2 - pad
const roof = (b) => ({ kind: 'roof', busy: false, top: b.h, surface: surfaces.indexOf(b) })
function free(g, p, r, h = 0) {
  return Math.max(Math.abs(p.x), Math.abs(p.z)) + r < bounds && clear(p, p, h, h, r, walkingSpace(g))
}

function start(g, input) {
  const p = g.player,
    r = p.radius ?? 0.34
  if (
    !input.jump ||
    p.y > 0.001 ||
    p.vy ||
    p.reload ||
    p.melee ||
    p.hp <= 0 ||
    p.stamina < 12 ||
    input.forward < 0
  )
    return
  const dx = -Math.sin(p.yaw),
    dz = -Math.cos(p.yaw)
  const map = walkingSpace(g)
  let hit,
    edge = Infinity
  for (let i = 0; i < lowCount; i++) {
    const b = surfaces[i]
    for (const axis of ['x', 'z']) {
      const x = axis === 'x',
        dir = x ? dx : dz
      // Only a frontal approach gives room for both hands and the knees.
      if (Math.abs(dir) < 0.58) continue
      const d = (b[axis] - (Math.sign(dir) * (x ? b.w : b.d)) / 2 - p[axis]) / dir
      if (d < r - 0.005 || d > r + 0.68 || d >= edge) continue
      const lip = at(p, dx, dz, d)
      if (Math.abs(x ? lip.z - b.z : lip.x - b.x) > (x ? b.d : b.w) / 2 - 0.27) continue
      const approach = at(p, dx, dz, Math.max(0, d - r / Math.abs(dir) - 0.006))
      if (!clear(p, approach, 0, 0, r - 0.004, map)) continue
      edge = d
      hit = { b, lip, approach }
    }
  }
  if (!hit) return
  const { b, lip, approach } = hit
  const climb = b.h > 1.6
  const cost = climb ? 24 : 12
  if (p.stamina < cost) return
  let end
  if (climb) {
    // Aim into the walkable portion of the roof, away from exposed edges.
    end = at(p, dx, dz, edge + 0.79)
    if (!inside(b, end, r)) return
  } else {
    // Do not skip a second obstacle in search of a free landing zone.
    let d = edge
    while (d - edge < 2.82 && inside(b, at(p, dx, dz, d), -r - 0.14)) d += 0.05
    if (d - edge >= 2.82) return
    end = at(p, dx, dz, d)
    if (!free(g, end, r + 0.04)) return
  }
  if (!clear(p, end, b.h, b.h, r, map)) return
  p.stamina -= cost
  p.parkour = {
    kind: climb ? 'climb' : 'vault',
    surface: surfaces.indexOf(b),
    busy: true,
    t: 0,
    top: b.h,
    begin: { x: p.x, z: p.z },
    approach,
    lip,
    end,
    yaw: p.yaw,
    duration:
      (climb ? 0.64 + 0.24 * b.h : 0.48 + 0.114 * b.h + 0.13 * Math.hypot(end.x - p.x, end.z - p.z)) *
      (1 + 0.19 * clamp(p.trauma?.arm || 0, 0, 1) + 0.14 * clamp(p.trauma?.fracture || 0, 0, 1)),
  }
  g.events?.push({ type: 'jump', slot: p.slot })
  return p.parkour
}

function walkRoof(g, a, input, dx, dz, dt) {
  const p = g.player,
    b = surfaces[a.surface],
    r = p.radius ?? 0.34
  const q = { x: p.x + dx, z: p.z + dz }
  const map = walkingSpace(g)
  p.speed = 0
  p.y = b.h
  p.vy = 0
  const sprint =
    input.sprint && !input.aim && !input.fire && input.forward > 0 && !p.exhausted && !p.trauma?.fracture
  if (clear(p, q, b.h, b.h, r, map)) {
    if (inside(b, q, a.terrace ? -lipWidth : 0)) {
      p.x = q.x
      p.z = q.z
      p.speed = Math.hypot(dx, dz) / dt
    } else if (a.terrace) {
      const deck = terraces[a.terrace - 1]
      const line = deck.lines.find(
        (l) => Math.hypot(p.x - l.x, p.z - l.z) < 1.39 && l.dx * dx + l.dz * dz > 0,
      )
      if (line) {
        const end = ropeEnd(line)
        if (free(g, end, r + 0.04)) {
          p.parkour = {
            ...a,
            kind: 'drop',
            busy: true,
            t: 0,
            line,
            duration: 0.42 + b.h / 5.3,
            begin: { x: p.x, z: p.z },
            end,
          }
          g.events?.push({ type: 'jump', slot: p.slot })
        } else {
          if (!(a.notice > g.time)) {
            a.notice = g.time + 2
            g.events?.push({ type: 'message', text: 'Rappel bloqué · Essayez l’autre ligne', slot: p.slot })
          }
        }
      } else {
        // Glisser le long de la rive plutôt que de s'accrocher en diagonale.
        if (inside(b, { x: q.x, z: p.z }, -lipWidth)) p.x = q.x
        if (inside(b, { x: p.x, z: q.z }, -lipWidth)) p.z = q.z
        p.speed = Math.hypot(dx, dz) / dt
      }
    } else {
      const alongX = Math.abs(q.x - b.x) > b.w / 2
      const end = { ...q }
      if (alongX) end.x = b.x + Math.sign(q.x - b.x) * (b.w / 2 + r + 0.18)
      else end.z = b.z + Math.sign(q.z - b.z) * (b.d / 2 + r + 0.18)
      if (free(g, end, r + 0.04) && clear(p, end, b.h, b.h, r, map)) {
        p.parkour = {
          ...a,
          kind: 'drop',
          busy: true,
          t: 0,
          duration: Math.sqrt((2 * b.h) / 14) + 0.15,
          begin: { x: p.x, z: p.z },
          end,
        }
      }
    }
  }
  p.sprint ??= 0
  p.aim ??= 0
  p.sprint += (Number(Boolean(sprint)) - (p.sprint || 0)) * Math.min(1, dt * 9)
  p.aim += (Number(Boolean(input.aim && !p.reload && !p.melee)) - (p.aim || 0)) * Math.min(1, dt * 15)
  const recovery = p.infection >= 75 ? 6 : p.infection >= 45 ? 9 : 12
  p.stamina = clamp(p.stamina + dt * (sprint && p.speed > 0 ? -16 : recovery), 0, 100)
  if (!p.stamina) p.exhausted = true
  if (p.stamina > 25) p.exhausted = false
}

function cross(g, a, dt) {
  const p = g.player,
    b = surfaces[a.surface],
    r = p.radius ?? 0.34
  const t = (a.t = Math.min(1, a.t + dt / a.duration))
  const { begin, end, top, approach } = a
  const drop = a.kind === 'drop',
    climb = a.kind === 'climb'
  p.aim = (p.aim || 0) * Math.max(0, 1 - dt * 18)
  p.sprint = (p.sprint || 0) * Math.max(0, 1 - dt * 14)
  const run = drop ? 0 : step(t, 0, 0.209)
  const stride = a.terrace
    ? step(a.t * a.duration, 0, 0.39)
    : drop
      ? step(t, 0, 0.34)
      : climb
        ? step(t, 0.61, 0.963)
        : step(t, 0.304, 0.734)
  const originX = begin.x + ((approach?.x ?? begin.x) - begin.x) * run
  const originZ = begin.z + ((approach?.z ?? begin.z) - begin.z) * run
  const x = originX + (end.x - originX) * stride,
    z = originZ + (end.z - originZ) * stride
  let y
  if (a.terrace) {
    y = top * (1 - step(t * a.duration, 0.41, a.duration))
  } else if (drop) {
    y = Math.max(0, top - 7 * Math.max(0, t * a.duration - 0.15) ** 2)
  } else if (climb) {
    const grab = top - 1.727
    y = grab * step(t, 0, 0.23) + (top - grab) * step(t, 0.21, 0.65) + 0.076 * Math.sin(stride * Math.PI)
  } else {
    y = top * step(t, 0, 0.304) * (1 - step(t, 0.734, 1)) + 0.088 * Math.sin(Math.PI * stride)
  }
  p.speed = Math.hypot(x - p.x, z - p.z) / dt
  p.vy = (y - p.y) / dt
  p.x = x
  p.y = y
  p.z = z
  if (t < 1) return
  // A barricade may have been built while the player was traversing.
  // Never finish inside it, even if the landing point was free on entry.
  const safe = free(g, end, r, climb ? top : 0)
  const final = safe ? end : begin
  p.x = final.x
  p.z = final.z
  const onTop = safe ? climb : drop
  p.y = onTop ? top : 0
  p.vy = p.speed = 0
  p.parkour = onTop ? { ...roof(b), ...(a.terrace ? { terrace: a.terrace } : {}) } : null
}

// Returns true only while this module owns displacement. Failed attempts
// leave stamina, camera and the normal ground jump untouched.
export function parkour(g, input, dt, dx = 0, dz = 0) {
  if (g.phase !== 'ground' || dt <= 0 || g.vehicle) return false
  const a = g.player.parkour ?? start(g, input)
  if (!a) return false
  if (a.kind === 'roof') walkRoof(g, a, input, dx, dz, dt)
  else cross(g, a, dt)
  return true
}
