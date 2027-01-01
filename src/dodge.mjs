import { strikes, prepare, committed } from './infected-attack.mjs'
import { infected } from './infected.mjs'
import { families, readDodges } from './dodge-record.mjs'
import { clamp, distance } from './sim-space.mjs'

export const isExercise = (type) => families.includes(type) || type === 'cycle' || type === 'free'
const cues = {
  walker: 'Attendez le bras levé. Décalez-vous franchement.',
  runner: 'L’attaque est très rapide. Reculez dès le cri.',
  brute: 'Les bras balaient large. Sortez de portée en reculant.',
  armored: 'Le blindage ralentit la frappe. Gardez un pas de recul.',
  sleeper: 'Le dormeur est réveillé. Surveillez ses épaules.',
  screamer: 'Ici, le hurleur frappe au contact. Écartez-vous.',
  climber: 'Décalez-vous dès que le grimpeur tend le buste.',
  nocturnal: 'L’angle de frappe est étroit. Faites un pas de côté.',
}
const resetPose = (p) =>
  Object.assign(p, { x: 0, z: 1.7, y: 0, vy: 0, speed: 0, sprint: 0, aim: 0, reload: 0, melee: 0, recoil: 0 })
function ready(g) {
  const d = g.drill
  const kind = (d.kind = families.includes(d.type) ? d.type : families[d.attempts % families.length])
  d.stage = 'ready'
  d.timer = 1.65
  d.hint = cues[kind]
  d.response = null
  d.hit = null
  d.gap = null
  const traits = infected[kind]
  const a = {
    ...traits,
    id: 701 + families.indexOf(kind),
    kind,
    x: 0,
    z: -3.24,
    y: 0,
    yaw: Math.PI,
    speed: 0,
    sleep: 0,
    attack: 0,
    dash: 0,
    climb: 0,
    hit: 0,
    dead: 0,
  }
  g.actors = [a]
  resetPose(g.player)
}
export function startDrill(g, type, records, onSave) {
  if (g.phase !== 'refuge' || g.prep || g.net || g.watch || !isExercise(type)) return false
  const saved = g.drill?.saved ?? { player: { ...g.player }, actors: g.actors }
  g.drill = {
    type,
    saved,
    records: records ?? readDodges(),
    onSave,
    local: readDodges(),
    streaks: {},
    attempts: 0,
    evaded: 0,
    limit: type === 'cycle' ? families.length : type === 'free' ? Infinity : 5,
  }
  Object.assign(g.player, { yaw: 0, pitch: -0.08 })
  g.prompt = null
  ready(g)
  return true
}
export function leaveDrill(g) {
  const d = g.drill
  if (!d) return
  Object.assign(g.player, d.saved.player)
  g.actors = d.saved.actors
  g.prompt = null
  delete g.drill
}
function finish(g) {
  if (g.drill.stage === 'done') return
  g.drill.stage = 'done'
  g.events.push({ type: 'station', page: 'drillResult' })
}
function score(g, a, hit) {
  const d = g.drill
  const kind = d.kind
  const gap = distance(g.player, a) - (a.radius + strikes[kind].reach)
  d.gap = Math.round(gap * 100)
  d.hit = hit
  d.attempts++
  if (!hit) d.evaded++
  d.method = hit ? 'Touché' : g.player.y > 0.8 ? 'Saut' : gap > 0 ? 'Hors de portée' : 'Hors de l’angle'
  d.streaks[kind] = hit ? 0 : (d.streaks[kind] ?? 0) + 1
  for (const row of [d.local[kind], d.records[kind]]) {
    row.attempts++
    if (!hit) row.evaded++
    row.best = Math.max(row.best, d.streaks[kind])
  }
  d.stage = 'recover'
  d.timer = 1.42 + strikes[kind].rest
  g.events.push({ type: hit ? 'melee' : 'build' })
  d.onSave?.()
}
function steer(g, a, dt) {
  const p = g.player,
    r = distance(p, a)
  const x = p.x - a.x,
    z = p.z - a.z
  a.yaw = Math.atan2(-x, -z)
  const limit = a.radius + strikes[a.kind].reach
  const travel = Math.min(a.pace * dt, Math.max(0, r - limit + 0.32))
  if (travel) {
    a.x += (travel * x) / r
    a.z += (travel * z) / r
  }
  a.speed = travel / dt
  if (r - travel <= limit - 0.31) {
    a.speed = 0
    prepare(g, a, p)
    g.drill.stage = 'strike'
    g.drill.strikeAt = g.time
    g.drill.origin = { x: p.x, z: p.z }
  }
}
// Le couloir central reste entre les établis. Le mouvement vient du refuge.
// Les timings et le cône d’impact sont ceux de la simulation de combat.
export function drillStep(g, input, dt) {
  const d = g.drill,
    a = g.actors[0],
    p = g.player
  if (d.stage === 'done') return
  if (input.use) return finish(g)
  g.prompt = { action: 'use', text: 'Terminer la séance' }
  d.timer -= dt
  a.attack = Math.max(0, a.attack - dt * 3)
  if (d.stage === 'ready') {
    resetPose(p)
    if (d.timer <= 0) d.stage = 'approach'
    return
  }
  if (d.stage === 'recover') {
    a.recover = Math.max(0, a.recover - dt / strikes[a.kind].rest)
    const t = clamp(1 - d.timer, 0, 1)
    const mix = t >= 1 ? 1 : Math.min(1, (dt * 3) / (1 - t))
    if (t > 0 && d.attempts < d.limit) {
      for (const [body, x, z] of [
        [p, 0, 1.7],
        [a, 0, -3.24],
      ]) {
        body.x += (x - body.x) * mix
        body.z += (z - body.z) * mix
      }
      p.speed = a.speed = 0
    }
    if (d.timer <= 0) {
      if (d.attempts >= d.limit) return finish(g)
      ready(g)
    }
    return
  }
  const sep = distance(p, a),
    min = a.radius + 0.32
  if (sep < min && sep > 0) {
    p.x = a.x + ((p.x - a.x) * min) / sep
    p.z = a.z + ((p.z - a.z) * min) / sep
  }
  p.x = clamp(p.x, -2.97, 2.97)
  p.z = clamp(p.z, -2.6, 4.52)
  if (d.stage === 'approach') return steer(g, a, dt)
  if (d.response == null && (p.y > 0 || distance(d.origin, p) > 0.02))
    d.response = Math.round((g.time - d.strikeAt) * 1000)
  let hit = false
  committed(g, a, dt, (_, attacker, target) => {
    // Aucune couverture dans le couloir. On vérifie portée et hauteur au
    // moment du contact, puis on compte la touche sans infliger de dégâts.
    hit = distance(attacker, target) <= attacker.radius + strikes[attacker.kind].reach && target.y <= 0.8
  })
  if (!a.windup) score(g, a, hit)
}
