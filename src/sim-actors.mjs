import { remainsExpired, rising } from './combat-remains.mjs'
import { wander } from './earth-roam.mjs'
import { chase, climb, loftable, useLevel } from './earth-lofts.mjs'
import { rivalShot } from './shot-path.mjs'
import { gripLoss, recoverFooting, crossPane } from './infected-injury.mjs'
import { cargoFloor } from './air-contact.mjs'
import { watchYards } from './outer-port-action.mjs'
import { notices, settle, sidestep, approachSpeed } from './infected-motion.mjs'
import { listen, investigate, facePassage, quietRetreat } from './infected-search.mjs'
import { cockpitPath } from './cockpit.mjs'
import { committed, prepare, strikes } from './infected-attack.mjs'
import { skirt, solidScenes } from './loose.mjs'
import { low } from './stance.mjs'
import { grade } from './alps-layout.mjs'
import { order } from './factions.mjs'
import { audible, visibility, followScent, concealment } from './survival.mjs'
import { bounds } from './world-layout.mjs'
import { aimAt, rivalDamage, worn, wound } from './sim-damage.mjs'
import { ballistic, launchRival } from './round-flight.mjs'
import { createWeapon, fire, reload, updateWeapon } from './combat.mjs'
import { supplyAmmo } from './scavenger-raid.mjs'
import { assignBreaches, orders, batter } from './sim-breach.mjs'
import { clear, distance, move, street, traceCover, walkingSpace, navigator } from './sim-space.mjs'
import { rivalPack, scavenge, treatRival } from './sim-supplies.mjs'
import { hidden, stunned, veil } from './senses.mjs'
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
  if (g.actors.length >= g.actorBudget) return
  const actor = {
    sleep: 0,
    latent: kind === 'rival' || kind === 'sleeper' ? 0 : 1,
    alert: 0,
    scream: 0,
    climb: 0,
    dash: 0,
    plates: 0,
    ...traits[kind],
    id,
    kind,
    x: loc.x,
    z: loc.z,
    y: g.earth ? (g.baseSpace.ground?.(loc.x, loc.z) ?? 0) : 0,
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

export function safeSpawn(g, place, range) {
  const close = (p) => p.hp && !p.left && distance(place, p) <= range
  return g.squad ? !g.squad.some(close) : !close(g.player)
}

export function spawnPack(g, count, origin, range) {
  for (let i = 0; i < count && g.actors.length < g.actorBudget; ++i) {
    for (let attempt = 0; attempt < 8; ++attempt) {
      const angle = random(g) * Math.PI * 2
      const d = range * (1 + random(g) * 0.35)
      const place = street(origin.x + Math.cos(angle) * d, origin.z + Math.sin(angle) * d, g)
      if (!safeSpawn(g, place, 10) || g.actors.some((a) => distance(place, a) < 1.5)) continue
      const kind = waveKind(g, random(g), place)
      spawn(g, kind, place)
      break
    }
  }
}

function armed(a) {
  return a.kind === 'rival' && (a.weapon.ammo || a.weapon.reserve || a.bag.items.ammo)
}

function priority(g, a, p) {
  if (!p.hp || p.left) return Infinity
  const d = distance(p, a)
  return d < 2.8 ? d : d * (1 + 2.7 * concealment(g, p))
}

function decide(g, a) {
  a.obstruction = null
  a.queue = false
  let p = g.player
  if (g.squad) {
    let best = priority(g, a, p)
    for (const other of g.squad) {
      const score = priority(g, a, other)
      if (score < best) {
        best = score
        p = other
      }
    }
  }
  const rival = a.kind === 'rival'
  const inFlight = g.phase === 'plane'
  const d = distance(p, a)
  if (!rival && (a.loft || p.loft) && chase(g, a, p, d)) return
  if (a.landed) {
    if (a.landed.until > g.time && !a.loft && !p.loft && d > 1.7 && distance(a, a.landed) > 0.2) {
      a.target = null
      a.waypoint = a.landed
      a.think = 0.15
      return
    }
    delete a.landed
  }
  if (!rival && a.inquiry && investigate(g, a, p, d)) return
  if (inFlight) {
    // The cabin has one continuous aisle. Reach the nearest cross-aisle
    // before turning into either door, without using the city pathfinder.
    const sight = !hidden(g, a, p) && clear(a, p, 0, 0, g.flight ? a.radius : Math.min(a.radius, p.radius) - 0.02, g)
    // A quiet occupant behind the bulkhead cannot steer an enemy remotely.
    // The enemy can inspect an old contact but must reacquire the person.
    if (!sight && d > 1.15 && quietRetreat(p)) {
      a.target = null
      a.waypoint = a.lastSeen?.until > g.time ? a.lastSeen : null
      a.think = 0.105
      return
    }
    if (sight) a.lastSeen = { x: p.x, z: p.z, until: g.time + 1.1 }
    a.target = sight ? p : null
    a.waypoint = sight
      ? d > 1.05
        ? p
        : null
      : (cockpitPath(g, a, p) ?? (Math.abs(a.x) > 0.3 ? { x: 0, z: a.z } : { x: 0, z: p.z }))
    a.think = 0.105
    return
  }
  // Noise temporarily outweighs sight unless an infected is already in reach.
  if (!rival && g.decoy && g.time >= g.decoy.start + 0.6 && d > 2.25 && distance(a, g.decoy) < 32) {
    a.target = null
    a.waypoint = distance(a, g.decoy) > 1 ? g.decoy.navigate(a, g.decoy, g.time) : null
    a.think = 0.17
    return
  }
  const heard =
    g.noise && g.noise.until > g.time && distance(g.noise, a) < audible(g, 52 * (g.noise.radius ?? 1))
  const visible = visibility(g, p, a)
  const camo = Math.max(concealment(g, p), veil(g, a, p))
  const directed = a.enlisted || a.sector || a.raider || g.extraction || g.phase === 'heights'
  const scanning =
    camo < 0.1 &&
    (rival ||
      directed ||
      (d < (20 + 6 * g.wave) * visible && notices(g, a, p, d) && clear(a, p, 1.3, 1.3, 0, g)))
  const alerted = scanning || a.enlisted || inFlight || heard || g.extraction
  // Prefer reachable opponents. Melee enemies cannot attack through low walls.
  const ranged = armed(a)
  const sightMap = ranged ? g : walkingSpace(g)
  const sight = ranged ? 1.35 : (a.reachHeight ?? 0)
  const storming = a.raider && g.phase === 'ground' && g.post?.status === 'alarm'
  let nearest = storming ? 2.45 : ranged ? 42 : 17
  a.target = null
  const acquisition = Math.max(2.8, nearest * visible)
  if (
    a.side !== 1 &&
    (!g.turned || rival) &&
    d < nearest &&
    d < acquisition &&
    (rival || heard || directed || notices(g, a, p, d)) &&
    (inFlight || clear(a, p, sight, ranged ? sight - 0.42 * low(p) : sight, ranged ? 0 : a.radius, sightMap))
  ) {
    nearest = d
    a.target = p
    if (!inFlight) a.lastSeen = { x: p.x, z: p.z, until: g.time + 2.3 }
  }
  if (!inFlight && (rival || g.rivals)) {
    for (const other of g.actors) {
      if (g.turned && rival && other.kind === 'rival') continue
      if (a.side && a.side === other.side) continue
      if (other === a || other.hp <= 0 || other.sleep === 1 || (!rival && other.kind !== 'rival')) continue
      const range = distance(a, other)
      if (
        range < nearest &&
        !(ranged && hidden(g, a, other)) &&
        clear(
          a,
          other,
          sight,
          ranged ? other.y + 1.35 - 0.42 * low(other) : sight,
          ranged ? 0 : a.radius,
          sightMap,
        )
      ) {
        nearest = range
        a.target = other
      }
    }
  }

  a.waypoint = null
  if (!a.target && !rival && orders(g, a)) return
  if (
    !a.target &&
    !inFlight &&
    d < 11 &&
    !rival &&
    (alerted || d < acquisition) &&
    (!quietRetreat(p) || heard || directed || a.lastSeen?.until > g.time)
  ) {
    const blocked = traceCover(g, a, p, 0.85, 0.85)
    if (
      blocked &&
      blocked.cover.kind !== 'barrel' &&
      blocked.cover.kind !== 'rubble' &&
      distance(a, blocked.impact) < 1.9
    ) {
      a.obstruction = blocked.cover
      a.waypoint = blocked.impact
    }
  }
  if (rival) {
    treatRival(g, a)
    if (nearest > 12) a.waypoint = scavenge(g, a)
  }
  if (a.target && !a.waypoint) {
    if (nearest > (ranged ? 14 : 1.1)) a.waypoint = a.target
    if (!rival) {
      pursue(g, a, nearest)
      sidestep(g, a, a.target, nearest)
    }
  } else if (!a.waypoint && storming) {
    // Champ distinct de celui qui suit les joueurs. Le mât se trouve sur la
    // glissière. Rejoindre le côté le plus proche puis frapper à portée.
    if (distance(a, g.post.radio) > 2.02) {
      const { x, z } = g.post.radio
      const north = a.z < z
      const key = north ? 'towardNorth' : 'towardSouth'
      g[key] ??= navigator(g)
      a.waypoint = g[key](a, { x, z: z + (north ? -1 : 1) }, g.time)
    }
  } else if (!a.waypoint && a.rally) {
    a.waypoint = a.rally.navigate(a, a.rally, g.time)
  } else if (!a.waypoint) {
    // Un survivant dissimulé ne donne plus sa position en continu.
    // Les infectés gardent le dernier contact puis suivent une piste datée.
    const memory = a.lastSeen?.until > g.time ? a.lastSeen : null
    const noise = heard && (d > 16 || camo > 0.1)
    const focus = noise || heard ? g.noise : alerted ? p : memory || followScent(g, a)
    if (focus && distance(a, focus) > 0.33) {
      a.waypoint = g.navigate(a, focus, g.time)
      if (focus.blood) a.tracking = g.time + 0.46
    }
  }
  // An enclosed goal can force the fallback route through a destructible.
  // Stop at its surface and break it before advancing to the next cell.
  if (!rival && !a.target && !a.obstruction && a.waypoint && !inFlight) {
    const blocked = traceCover(g, a, a.waypoint, 0.85, 0.85)
    if (blocked && blocked.cover.kind !== 'rubble' && distance(a, blocked.impact) < 1.9) {
      a.obstruction = blocked.cover
      a.waypoint = blocked.impact
    }
  }
  // Split the front on a visible approach, then collapse into a melee.
  if (a.flank && a.waypoint === p && d > 8) {
    const offset = (Math.min(7, (d - 8) * 0.72) * a.flank) / d
    const side = { x: p.x + (p.z - a.z) * offset, z: p.z - (p.x - a.x) * offset }
    if (clear(a, side, 0, 0, a.radius, walkingSpace(g))) a.waypoint = side
  }
  if (a.walk) wander(g, a)
  if (g.war) order(g, a)
  a.think = 0.16 + random(g) * 0.14
}

function attack(g, a, target, cabin, contact = false) {
  const range = distance(a, target)
  if (armed(a)) {
    if (range > 42 || !clear(a, target, 1.35, target.y + 1.35 - 0.42 * low(target), 0, g) || hidden(g, a, target)) return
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
    if (!g.noise || g.noise.until < g.time) g.noise = { x: a.x, z: a.z, until: g.time + 2.5 }
    const survivor = target === g.player || g.squad?.includes(target)
    const chance = survivor ? 0.46 : 0.78
    const hit = random(g) < chance - range * 0.005
    const impact = hit && target.plates
      ? { x: target.x, y: target.y + target.height * (random(g) < 0.64 ? 0.69 : 0.35), z: target.z }
      : undefined
    g.events.push(rivalShot(a, target, hit, impact))
    if (ballistic(g)) launchRival(g, a, target, hit, damage, impact)
    else if (hit) wound(g, a, target, rivalDamage(g, target, damage), false, impact)
  } else {
    if (
      range > a.radius + (strikes[a.kind]?.reach ?? 1.34) ||
      target.y > (g.alps ? grade(target.z) : (g.baseSpace?.ground?.(target.x, target.z) ?? 0)) + 0.8 ||
      !clear(a, target, 0, 0, 0, cabin ? g : walkingSpace(g))
    )
      return
    if (!contact && strikes[a.kind]) return prepare(g, a, target)
    if (!contact) a.cooldown = cabin ? 2 : 1.28 + random(g) * 0.34
    const rival = a.kind === 'rival'
    g.events.push({ type: rival ? 'melee' : 'growl', x: a.x, z: a.z })
    const blow = rival ? 12 : Math.round((cabin ? 5 : a.damage) * (1 - gripLoss(a)))
    wound(g, a, target, worn(g, target, blow))
  }
  a.attack = 1
}

function avoid(a, other, stiffness) {
  const dx = a.x - other.x,
    dz = a.z - other.z
  const min = a.radius + other.radius + 0.12
  if ((a.loft || other.loft) && Math.abs(a.y - other.y) > 1.5) return
  const squared = dx * dx + dz * dz
  if (squared >= min * min) return
  const d = Math.sqrt(squared)
  const force = (min - d) * stiffness
  a.vx += d > 0 ? (force * dx) / d : force
  a.vz += d > 0 ? (force * dz) / d : 0
}

// The largest pair needs 1.04 m of clearance. Two-metre cells leave room
// for a step between indexing and separation. Snapshot references survive
// removal of expired bodies during the reverse update loop.
const stride = Math.ceil(bounds) + 3
const cell = (x, z) => Math.floor((x + bounds) / 2) + 1 + (Math.floor((z + bounds) / 2) + 1) * stride
function neighbors(g) {
  let grid = g._neighbors
  if (!grid) {
    grid = { head: new Int16Array(stride * stride), next: new Int16Array(112), actors: [] }
    Object.defineProperty(g, '_neighbors', { value: grid })
  }
  grid.head.fill(-1)
  grid.actors.length = g.actors.length
  for (let i = g.actors.length - 1; i >= 0; i--) {
    const a = (grid.actors[i] = g.actors[i])
    if (!a.hp || a.y >= 0.8) continue
    const n = cell(a.x, a.z)
    grid.next[i] = grid.head[n]
    grid.head[n] = i
  }
  return grid
}
function separate(a, grid) {
  const n = cell(a.x, a.z)
  for (let row = n - stride; row <= n + stride; row += stride) {
    for (let i = row - 1; i <= row + 1; i++) {
      for (let j = grid.head[i]; j >= 0; j = grid.next[j]) {
        const other = grid.actors[j]
        if (other !== a && !other.rest && other.hp > 0) avoid(a, other, 18)
      }
    }
  }
}

export function updateActors(g, dt) {
  watchYards(g, spawn)
  const scenes = solidScenes(g, g.player, 14)
  const panes =
    g.phase === 'ground' &&
    g.destructibles?.filter(
      (c) => c.kind === 'glass' && !c.hp && c.brokenAt != null && g.time - c.brokenAt < 12,
    )
  assignBreaches(g)
  const grid = g.actors.length > 40 && !g.earth && !g.tokyo?.ward ? neighbors(g) : null
  const cabin = g.phase === 'plane'
  const storeys = loftable(g)
  for (let i = g.actors.length - 1; i >= 0; --i) {
    const a = g.actors[i]
    if (storeys) useLevel(g, a)
    a.hit = Math.max(0, a.hit - dt * 5)
    a.attack = Math.max(0, a.attack - dt * 3)
    if (a.dead) {
      if (remainsExpired(g, a, dt)) g.actors.splice(i, 1)
      continue
    }
    if (rising(a, dt)) continue
    // Keep distant actors and injuries at their world coordinates without
    // paging abandoned streets back into the player's collision cache.
    if (
      (g.earth?.id === 'utrecht' || g.tokyo?.ward) &&
      distance(a, g.player) > 120 &&
      !g.squad?.some((p) => p.hp && !p.left && distance(a, p) <= 120)
    )
      continue
    a.think -= dt
    a.cooldown -= dt
    if (a.tracking && g.time > a.tracking) delete a.tracking
    if (a.deflect && g.time - a.deflect.time > 0.45) delete a.deflect
    if (a.stumble && recoverFooting(g, a)) continue
    listen(g, a, dt)
    if (a.rally && a.rally.until <= g.time) a.rally = null
    if (a.rest) {
      a.speed = a.vx = a.vz = 0
      a.waypoint = a.target = null
      a.think = 0
      continue
    }
    if (busy(g, a, dt)) {
      if (!a.sleep) settle(g, a, dt, true, cabin)
      continue
    }
    const locked = stunned(a, dt) || committed(g, a, dt, attack)
    if (
      !locked &&
      (a.think <= 0 ||
        a.target?.hp <= 0 ||
        a.target?.left ||
        (a.obstruction && (!a.obstruction.hp || a.obstruction.open)))
    )
      decide(g, a)
    if (a.kind !== 'rival') settle(g, a, dt, locked, cabin)
    const facing = a.target ?? a.waypoint
    if (!locked && facing) a.yaw = facePassage(a, facing, dt)
    if (a.call || a.vault) continue
    if (!locked && a.obstruction) batter(g, a)
    else if (a.ram) delete a.ram
    if (!a.hp) continue
    if (!locked && a.target && a.cooldown <= 0) attack(g, a, a.target, cabin)

    a.vx = 0
    a.vz = 0
    if (!locked && !a.windup && a.waypoint && distance(a, a.waypoint) > 0.15) {
      const roaming = a.walk && (a.waypoint === a.walk.finish || a.waypoint === a.walk.start)
      const base = cabin ? 1 : a.pace * (roaming ? 0.41 : a.rally ? 1.16 : 1) + a.dash * 4.5
      const pace = a.kind === 'rival' ? base : base * approachSpeed(a, g.time)
      const direction = aimAt(a, a.waypoint)
      const aligned = (roaming || a.inquiry) && !a.target ? Math.max(0, Math.cos(direction - a.yaw)) : 1
      a.vx = -Math.sin(direction) * pace * aligned
      a.vz = -Math.cos(direction) * pace * aligned
    }
    if (g.squad) {
      for (const ally of g.squad) if (ally.hp && !ally.left) avoid(a, ally, 24)
    } else avoid(a, g.player, 24)
    if (grid) separate(a, grid)
    else
      for (const other of g.actors) {
        if (other !== a && !other.rest && other.hp > 0 && (g.alps || g.earth || other.y < 0.8))
          avoid(a, other, 18)
      }
    // Resolve knockback with regular swept collision, not by teleporting
    // the actor on the damage frame. The impulse decays in game time.
    if (a.pushX || a.pushZ) {
      const fade = Math.exp(-dt * 11)
      const damp = 1 - Math.min(0.91, Math.hypot(a.pushX, a.pushZ) * 0.42)
      a.vx = a.vx * damp + a.pushX
      a.vz = a.vz * damp + a.pushZ
      a.pushX *= fade
      a.pushZ *= fade
      if (Math.abs(a.pushX) + Math.abs(a.pushZ) < 0.008) a.pushX = a.pushZ = 0
    }
    const beforeX = a.x,
      beforeZ = a.z
    move(a, a.vx * dt, a.vz * dt, cabin, g)
    if (scenes.length && !a.rest) skirt(g, a, scenes, dt)
    if (cabin && !g.flight) a.y = cargoFloor(g, a.z)
    if (g.alps) a.y = grade(a.z)
    if (storeys) climb(g, a)
    if (g.earth && g.baseSpace.ground) a.y = g.baseSpace.ground(a.x, a.z)
    a.speed = Math.hypot(a.x - beforeX, a.z - beforeZ) / dt
    if (panes?.length) crossPane(g, a, panes, beforeX, beforeZ)
  }
  if (storeys) useLevel(g, g.player)
}

export { wound }
