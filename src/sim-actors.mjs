import { settle } from './match.mjs'
import { createWeapon, fire, reload, updateWeapon } from './combat.mjs'
import { supplyAmmo } from './scavenger-raid.mjs'
import { clear, distance, move, street } from './sim-space.mjs'
import { dropPack, equip, infect, rivalPack, scavenge, treatRival } from './sim-supplies.mjs'
import { busy, infected, pursue, waveKind } from './infected.mjs'

const traits = {
  ...infected,
  rival: { hp: 100, pace: 3.25, radius: 0.32, height: 1.8 },
}

// All gameplay variation comes from the same seed, including bot decisions.
export function random(g) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0
  return g.seed / 0x100000000
}

export function spawn(g, kind, loc, id = ++g.nextId) {
  if (g.actors.length >= 40) return
  const actor = {
    sleep: 0,
    scream: 0,
    climb: 0,
    dash: 0,
    plates: 0,
    ...traits[kind],
    id,
    kind,
    x: loc.x,
    z: loc.z,
    y: 0,
    yaw: 0,
    speed: 0,
    attack: 0,
    hit: 0,
    dead: 0,
    think: random(g) * 0.2,
    cooldown: 0.7 + random(g) * 0.8,
    pace: traits[kind].pace * (0.9 + random(g) * 0.2),
  }
  if (kind === 'rival') {
    actor.bag = rivalPack()
    actor.weapon = createWeapon({ capacity: 12, reserve: 36, interval: 0.8, damage: 23 })
    actor.loot = 80
    actor.armor = 0
    actor.nextHeal = 0
  }
  g.actors.push(actor)
  if (kind !== 'rival') ++g.horde
  return actor
}

export function spawnPack(g, count, origin, range) {
  for (let i = 0; i < count && g.actors.length < 40; ++i) {
    for (let attempt = 0; attempt < 8; ++attempt) {
      const angle = random(g) * Math.PI * 2
      const d = range * (1 + random(g) * 0.35)
      const place = street(origin.x + Math.cos(angle) * d, origin.z + Math.sin(angle) * d)
      if (distance(place, g.player) < 10 || g.actors.some((a) => distance(place, a) < 1.5)) continue
      const kind = waveKind(g, random(g), place)
      spawn(g, kind, place)
      break
    }
  }
}

function aimAt(source, target) {
  return Math.atan2(source.x - target.x, source.z - target.z)
}

function armed(a) {
  return a.kind === 'rival' && (a.weapon.ammo || a.weapon.reserve || a.bag.items.ammo)
}

export function wound(g, source, target, amount, headshot = false, impact) {
  const p = g.player
  if (target.hp <= 0) return
  const plated = !headshot && target.plates > 0
  if (plated) {
    const remaining = Math.round(target.plates * 100)
    const absorbed = Math.min(remaining, Math.round(amount * 0.86))
    target.plates = (remaining - absorbed) / 100
    amount -= absorbed
    if (source === p && !target.plates) g.events.push({ type: 'message', text: 'Blindage détruit' })
    else if (source === p && remaining === 100)
      g.events.push({ type: 'message', text: 'Infecté blindé · Visez la tête' })
  }
  if (target.armor) {
    const absorbed = Math.min(target.armor, Math.ceil(amount * 0.75))
    target.armor -= absorbed
    amount -= absorbed
    equip(target, target === p ? g.raid.bag : target.bag)
  }
  if (target === p) {
    if (source.kind !== 'rival') infect(g, { exposure: source.kind === 'brute' ? 10 : 4 })
    g.events.push({ type: 'damage', angle: aimAt(p, source) })
  } else {
    target.hit = 1
    if (source === p)
      g.events.push({
        type: 'hit',
        kind: target.kind,
        headshot,
        plated,
        x: impact?.x ?? target.x,
        y: impact?.y ?? target.y + target.height * 0.6,
        z: impact?.z ?? target.z,
      })
  }
  target.hp = Math.max(0, target.hp - amount)
  if (target.hp > 0 || target === p) return

  target.dead = 0.01
  target.speed = 0
  target.dash = target.scream = target.climb = 0
  if (target.vault) {
    // A fallen climber stays on the roof or drops back to the pavement.
    target.landing = clear(target, target, 0, 0) ? 0 : target.vault.top
    target.vault = null
  }
  const rival = target.kind === 'rival'
  if (rival) {
    --g.rivals
    settle(g.match, target.id, 'dead')
    dropPack(g, target)
  } else --g.horde
  if (source === p) {
    ++p.kills
    if (rival) ++p.rivalKills
    else ++p.infectedKills
    g.events.push({ type: 'kill', kind: target.kind, headshot })
  }
}

function decide(g, a) {
  const p = g.player
  const rival = a.kind === 'rival'
  const inFlight = g.phase === 'plane'
  const d = distance(p, a)
  // Noise temporarily outweighs sight unless an infected is already in reach.
  if (!rival && g.decoy && g.time >= g.decoy.start + 0.6 && d > 2.25 && distance(a, g.decoy) < 32) {
    a.target = null
    a.waypoint = distance(a, g.decoy) > 1 ? g.decoy.navigate(a, g.decoy, g.time) : null
    a.think = 0.17
    return
  }
  const heard = g.noise && g.noise.until > g.time && distance(g.noise, a) < 52
  const alerted = rival || inFlight || heard || d < 20 + 6 * g.wave || g.phaseTime > 45 || g.extraction
  // Prefer reachable opponents. Melee enemies cannot attack through low walls.
  const ranged = armed(a)
  const sight = ranged ? 1.35 : (a.reachHeight ?? 0)
  let nearest = ranged ? 42 : 17
  a.target = null
  if (d < nearest && (inFlight || clear(a, p, sight, sight, ranged ? 0 : a.radius))) {
    nearest = d
    a.target = p
  }
  if (!inFlight) {
    for (const other of g.actors) {
      if (other === a || other.hp <= 0 || other.sleep === 1 || (!rival && other.kind !== 'rival')) continue
      const range = distance(a, other)
      if (range < nearest && clear(a, other, sight, ranged ? other.y + 1.35 : sight, ranged ? 0 : a.radius)) {
        nearest = range
        a.target = other
      }
    }
  }

  a.waypoint = null
  if (rival) {
    treatRival(g, a)
    if (nearest > 12) a.waypoint = scavenge(g, a)
  }
  if (a.target && !a.waypoint) {
    if (nearest > (ranged ? 14 : 1.1)) a.waypoint = a.target
    if (!rival) pursue(g, a, nearest)
  } else if (a.rally) {
    a.waypoint = a.rally.navigate(a, a.rally, g.time)
  } else if (alerted && !a.waypoint) {
    // All enemies share one route towards the current source of pressure.
    const focus = heard && d > 16 ? g.noise : p
    a.waypoint = g.navigate(a, focus, g.time)
  }
  a.think = 0.16 + random(g) * 0.14
}

function attack(g, a, target, cabin) {
  const range = distance(a, target)
  if (armed(a)) {
    if (range > 42 || !clear(a, target, 1.35, target.y + 1.35)) return
    const gun = a.weapon
    updateWeapon(gun, g.time)
    if (!gun.ammo) {
      supplyAmmo(a.bag, gun, gun.capacity)
      reload(gun, g.time)
      return
    }
    const damage = fire(gun, g.time)
    if (!damage) return
    a.cooldown = 0.9 + random(g) * 0.8
    g.events.push({ type: 'enemyShot', x: a.x, z: a.z })
    if (!g.noise || g.noise.until < g.time) g.noise = { x: a.x, z: a.z, until: g.time + 2.5 }
    const chance = target === g.player ? 0.46 : 0.78
    if (random(g) < chance - range * 0.005) {
      wound(g, a, target, target === g.player ? 9 : damage)
    }
  } else {
    if (range > a.radius + 1.34 || target.y > 0.8 || (!cabin && !clear(a, target, 0, 0))) return
    a.cooldown = cabin ? 2 : 1.28 + random(g) * 0.34
    const rival = a.kind === 'rival'
    g.events.push({ type: rival ? 'melee' : 'growl', x: a.x, z: a.z })
    wound(g, a, target, rival ? 12 : cabin ? 5 : a.damage)
  }
  a.attack = 1
}

function avoid(a, other, stiffness) {
  const dx = a.x - other.x,
    dz = a.z - other.z
  const min = a.radius + other.radius + 0.12
  const squared = dx * dx + dz * dz
  if (squared >= min * min) return
  const d = Math.sqrt(squared)
  const force = (min - d) * stiffness
  a.vx += d > 0 ? (force * dx) / d : force
  a.vz += d > 0 ? (force * dz) / d : 0
}

export function updateActors(g, dt) {
  const cabin = g.phase === 'plane'
  for (let i = g.actors.length - 1; i >= 0; --i) {
    const a = g.actors[i]
    a.hit = Math.max(0, a.hit - dt * 5)
    a.attack = Math.max(0, a.attack - dt * 3)
    if (a.dead) {
      a.dead = Math.min(1, a.dead + dt * 2.4)
      a.sinceDeath = (a.sinceDeath ?? 0) + dt
      if (a.y > 0) a.y = Math.max(a.landing ?? 0, a.y - 9.81 * a.sinceDeath * dt)
      if (a.sinceDeath > 2.6) g.actors.splice(i, 1)
      continue
    }
    a.think -= dt
    a.cooldown -= dt
    if (a.rally && a.rally.until <= g.time) a.rally = null
    if (busy(g, a, dt)) continue
    if (a.think <= 0 || a.target?.hp <= 0) decide(g, a)
    const facing = a.target ?? a.waypoint
    if (facing) a.yaw = aimAt(a, facing)
    if (a.call || a.vault) continue
    if (a.target && a.cooldown <= 0) attack(g, a, a.target, cabin)

    a.vx = 0
    a.vz = 0
    if (a.waypoint && distance(a, a.waypoint) > 0.15) {
      const pace = cabin ? 1 : a.pace * (a.rally ? 1.16 : 1) + a.dash * 4.5
      const direction = aimAt(a, a.waypoint)
      a.vx = -Math.sin(direction) * pace
      a.vz = -Math.cos(direction) * pace
    }
    avoid(a, g.player, 24)
    for (const other of g.actors) {
      if (other !== a && other.hp > 0 && other.y < 0.8) avoid(a, other, 10)
    }
    const beforeX = a.x,
      beforeZ = a.z
    move(a, a.vx * dt, a.vz * dt, cabin)
    a.speed = Math.hypot(a.x - beforeX, a.z - beforeZ) / dt
  }
}
