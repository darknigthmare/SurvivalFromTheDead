import { guardWounds, buckle, crawlSupport, singleBoot, newSupport, recoilPose } from './models-strain.mjs'
import { readVitals, portrait, proportions } from './models-vital.mjs'
import { plateFinish } from './plate-finish.mjs'
import { balanceCabin, wakeBrace } from './models-brace.mjs'
import { transferPose, standUp } from './models-transfer.mjs'
import { contactTarget, gripSurface, newContacts, solveContacts, stairLoad } from './models-contacts.mjs'
import { idlePose, assistPose, selfCarePose } from './models-rest.mjs'
import { attackPose, attackDrop } from './models-infected.mjs'
import { patientSupport, transport } from './models-carry.mjs'
import { fragments, compensate } from './models-fragments.mjs'
import { anatomy } from './models-anatomy.mjs'
import { dressMaterial, skinResponse } from './models-face.mjs'
import { createRagdoll } from './models-ragdoll.mjs'
import { walkCapture, jumpCapture } from './models-capture.mjs'
import { equipModel } from './models-weapons.mjs'
import {
  reachObject,
  feedCurve,
  foot,
  limitAnkle,
  pulse,
  ramp,
  mantle,
  ride,
  supportHand,
} from './models-motion.mjs'
import { finishes, fibreNormals } from './models-finish.mjs'
import * as THREE from 'three'
import { articulate, falloff, shadow } from './models-geometry.mjs'
import { rig } from './models-body.mjs'
import { bodyOf, looksOf } from './models-human.mjs'
import { identities } from './models-fieldkit.mjs'
import { surfaceMap } from './models-surface.mjs'

const flash = new THREE.SpriteMaterial({
  map: falloff(3.2),
  color: 0xffb13e,
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
})
const rigs = new Map()
const sides = [-1, 1]

export function createActor(kind, variant = 0, weapon, airborne = false) {
  // Bot ids can also arrive as strings such as "ia-2".
  const serial = Number.isFinite(variant) ? variant : parseInt(String(variant).split('-').at(-1), 10) || 0
  const civilian = kind === 'passenger'
  const passenger = civilian
  const equipped = weapon && (kind === 'player' || kind === 'rival')
  // Une géométrie par corps et par rôle, jamais par acteur. Les variantes
  // d'un même corps se distinguent par la teinte, l'usure et l'asymétrie.
  const person = bodyOf(kind, serial)
  const v = kind === 'rival' ? serial & 1 : serial
  const key = kind + '-' + person + (kind === 'rival' ? v : '') + (airborne ? '-jump' : '')
  const near = key + (equipped ? '-socket' : '')
  if (!rigs.has(near)) rigs.set(near, rig(kind, v, false, equipped || airborne, airborne))
  const farKey = 'far-' + key
  if (!rigs.has(farKey)) rigs.set(farKey, rig(kind, v, true, airborne, airborne))
  const atlas = surfaceMap()
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: atlas,
    normalMap: fibreNormals,
    normalScale: new THREE.Vector2(0.72, 0.72),
    aoMap: finishes,
    roughnessMap: finishes,
    metalnessMap: finishes,
    roughness: 1,
    metalness: 1,
    // Cols, manches et mèches montrent leur envers.
    side: THREE.DoubleSide,
    shadowSide: THREE.BackSide,
  })
  const distantMaterial = new THREE.MeshPhongMaterial({
    vertexColors: true,
    map: atlas,
    specular: 0x101212,
    shininess: 12,
    side: THREE.DoubleSide,
    shadowSide: THREE.BackSide,
  })
  // Même garde-robe et même maladie de près et de loin.
  const looks = looksOf(kind, serial, person),
    plague = { value: new THREE.Vector3() }
  dressMaterial(distantMaterial, looks, plague)
  const [mesh, b] = articulate(rigs.get(near), material)
  mesh.receiveShadow = true
  const actor = new THREE.Group()
  const human = kind === 'rival' || kind === 'player',
    fast = kind === 'runner' || kind === 'nocturnal' || kind === 'climber',
    brute = kind === 'brute'
  const updateSkin = skinResponse(material, human, passenger, serial, kind, plague)
  dressMaterial(material, looks, plague)
  const dents = brute || kind === 'armored' ? plateFinish(material) : null
  const size = brute ? 1.17 : fast ? 0.968 : 1
  const shade = shadow(1.37, 1.11)
  actor.scale.set(identities[kind]?.width ?? (brute ? 1.22 : fast ? 0.96 : 1), size, size)
  const vitals = human ? null : proportions(b, serial, brute || kind === 'armored')
  const strainPose = newSupport()
  // Distant models share the pose and skeleton texture with their
  // near counterpart. Only one version is submitted for each visible actor.
  const far = new THREE.SkinnedMesh(rigs.get(farKey), distantMaterial)
  far.bind(mesh.skeleton, mesh.bindMatrix)
  far.boundingSphere = mesh.boundingSphere
  far.castShadow = far.receiveShadow = true
  // De près, l'ombre vient du corps simple, qui suit le même squelette. Il
  // n'est jamais dessiné à l'écran : sa plage est vide hors de la passe d'ombre.
  const caster = new THREE.SkinnedMesh(far.geometry, distantMaterial)
  caster.name = 'ombre'
  caster.bind(mesh.skeleton, mesh.bindMatrix)
  caster.boundingSphere = mesh.boundingSphere
  caster.castShadow = true
  caster.onBeforeRender = (r, s, c, geometry) => geometry.setDrawRange(0, 0)
  caster.onAfterRender = (r, s, c, geometry) => geometry.setDrawRange(0, Infinity)
  mesh.userData.caster = caster
  mesh.add(caster)
  const lod = new THREE.LOD()
  lod.addLevel(mesh, 0)
  lod.addLevel(far, 16, 0.14)
  actor.add(lod, shade)
  const support = human || passenger ? patientSupport(actor) : null
  const transfer = civilian ? transferPose(b) : null
  const updatePieces = fragments(actor, mesh, far, b, lod)
  const expose = anatomy(b, serial, !human && !civilian && kind !== 'armored' && !brute)
  const humanRig = human
  let fromGround, rebind
  const spark = human ? new THREE.Sprite(flash) : null
  if (spark) {
    spark.position.set(0.132, 1.4, -0.906)
    spark.scale.setScalar(0.54)
    actor.add(spark)
  }
  const kit = equipped ? equipModel(b, weapon) : null
  actor.userData.freefall = (t, k, bank, brake, release = 1) => {
    shade.visible = false
    b.root.rotation.set(0, 0, 0)
    const run = 1 - release
    b.chest.rotation.set(-0.15 * (1 - k) - 0.18 * run, 0, 0)
    b.head.rotation.x = 0.52 * (1 - k) * release
    for (const s of [-1, 1]) {
      const wave = Math.sin(t * 5 + s) * 0.08
      const drive = run * Math.sin(t * 19) * s
      b['arm' + s].rotation.set(
        0.4 + 0.26 * k - 0.65 * drive,
        0,
        s * (1.3 + 0.82 * k + wave) * release - bank * 0.23,
      )
      b['elbow' + s].rotation.set(0.49 + 0.17 * brake, 0, s * (0.42 + 0.41 * k - 0.77 * brake))
      b['leg' + s].rotation.set(
        0.09 + 0.45 * k + wave + 0.75 * drive,
        0,
        s * (0.51 - 0.32 * k + wave) * release,
      )
      b['knee' + s].rotation.set(-0.64 + 0.16 * k + wave - drive * 0.48, 0, 0)
      b['ankle' + s].rotation.set(-0.52 + 0.23 * k - 0.075 * wave, -s * 0.08, 0)
    }
  }
  actor.userData.dispose = () => {
    kit?.dispose()
    mesh.skeleton.dispose()
    material.dispose()
    distantMaterial.dispose()
  }
  const seed = serial * 1.91
  const hurt = new THREE.Color(0xc45642)
  const armored = kind === 'armored'
  const shambler = kind === 'walker' || kind === 'sleeper'
  const stalker = kind === 'nocturnal'
  // Integrate distance for cadence instead of multiplying world time by the
  // current speed, which causes sudden phase jumps during pursuit or contact.
  const side = Math.sin(seed) > 0.03 ? 1 : -1
  const feed = {}
  const trace = new Float32Array(10)
  const gaitMix = 0.5 - 0.5 * Math.cos(seed * 1.33)
  const contacts = newContacts()
  let anchorsValid = false,
    previousYaw
  let lastX,
    lastZ,
    lastHp,
    peakHp = human ? 100 : 56,
    impactAt = -Infinity
  let lateral = 0,
    forward = 1,
    body = null,
    deathTime = 0
  let previous,
    travel = 0,
    shell = 1,
    strides = (serial * 0.381966) % 4
  actor.userData.animate = ({
    time = 0,
    speed = 0,
    attack = 0,
    flashes = true,
    riding = false,
    crank = null,
    carryPose,
    converted = false,
    seatOrigin,
    seated = 0,
    litter,
    flow,
    wait = 0,
    hit = 0,
    trauma,
    parkour,
    impact,
    lost = 0,
    fall,
    turned = false,
    revival,
    opened = 0,
    woundMask = opened,
    nearby = false,
    gore = true,
    crowded = false,
    distant = false,
    rest,
    rise = 0,
    latent = 0,
    alert = 0,
    listen = 0,
    fever = 0,
    suspicion = 0,
    tracking = 0,
    stumble,
    injuries,
    deflect,
    ram,
    crawl = 0,
    brace = 0,
    assist,
    slot,
    severAt,
    sever,
    world,
    footfall,
    hp,
    pitch = 0,
    reload = 0,
    grabbing = 0,
    handhold,
    doorGrip,
    phase = 0,
    medical = false,
    treatment,
    crouch = 0,
    lean = 0,
    windup = 0,
    recover = 0,
    stagger = 0,
    ammo,
    melee = 0,
    dead = 0,
    sleep = 0,
    scream = 0,
    climb = 0,
    dash = 0,
    plates = 1,
    scars,
    y = 0,
    vy,
    jumpHeight = y,
  } = {}) => {
    dents?.(scars)
    if (!gore) lost = 0
    const detail = expose(woundMask, nearby && !distant, gore, dead, time, speed)
    turned = turned && kind === 'rival'
    const human = humanRig && !turned
    if (turned) {
      b.receiver.visible = false
      b.receiver.scale.setScalar(0.0001)
      b.pack.scale.z = 0.54
    }
    const passenger = civilian && !converted
    const infected = converted || turned ? 'walker' : kind
    const baseFever = fever * 0.4
    const disease = turned ? 1 : converted ? (rest ? mix(baseFever, 1, ramp(rise, 0, 0.83)) : 1) : baseFever
    if (ram && !windup) windup = ramp((time - ram.start) / ram.duration)
    const carried = (human || passenger) && !dead && carryPose
    const liftOffset = carried ? 0.016 * Math.sin(time * 8.46) : 0
    support?.(carried, liftOffset)
    // On the reduced profile, reserve close geometry for the front
    // ranks. Hysteresis is applied by the LOD object in both directions.
    lod.levels[1].distance = crowded ? 8.5 : 16
    updatePieces(time, lost, sever, severAt, impact, world, dead)
    if (dead > 0) {
      fromGround = null
      updateSkin(impact, trauma, 1, 1, lost, time + seed, 0, disease, undefined, detail, gore)
      if (!body || dead < deathTime) {
        body = createRagdoll(mesh, b, actor, {
          world,
          impact,
          side,
          human: humanRig,
          lateral,
          forward,
          speed: travel,
          fall,
        })
      }
      deathTime = dead
      body.pose(dead)
      if (fall?.delay && dead === 1) {
        const beat = fall.delay - (time - fall.at)
        const twitch = beat < 1.6 ? Math.sin(beat * 27.4) * Math.max(0, Math.sin(beat * 10)) ** 3 : 0
        b.jaw.rotation.x = -0.14 * Math.abs(twitch)
        b.hand1.rotation.z = 0.251 + 0.25 * twitch
      }
      if (spark) spark.visible = false
      material.emissive.set(0)
      distantMaterial.emissive.set(0)
      shade.visible = y < 0.065
      shade.position.set(b.hips.position.x, 0.034, b.hips.position.z)
      shade.scale.set(1.37 + dead * 0.53, 1.11 + dead * 0.95, 1)
      return
    }
    if (turned && revival && rise < 0.5) {
      if (!fromGround) {
        // Recreate the settled pose on late join or after visibility culling.
        if (!body) body = createRagdoll(mesh, b, actor, { world, human: true, fall: revival })
        body.pose(1)
        fromGround = Object.values(b).map((j) => [j, j.position.clone(), j.quaternion.clone()])
      }
    } else fromGround = null
    body = null
    deathTime = 0
    shade.position.x = 0
    if (spark) spark.visible = !turned && !carried && !riding && flashes && attack > 0.76 && !dead
    kit?.animate(attack)
    const hurtSide = impact?.side === 1 ? 1 : impact?.side === -1 ? -1 : side
    const part = impact?.region
    const curled = kind === 'sleeper' ? ramp(sleep) : 0
    const calling = kind === 'screamer' ? ramp(scream) : 0
    const vault = kind === 'climber' ? ramp(climb) : 0
    const charge = stalker ? ramp(dash) : 0
    const elapsed = previous == null || time < previous ? 0 : Math.min(0.16, time - previous)
    const reset = previous == null || time < previous || time - previous > 0.28
    const response = reset || !elapsed ? 1 : 1 - Math.exp(-elapsed * 18)
    previous = time
    const dx = actor.position.x - lastX,
      dz = actor.position.z - lastZ
    const distance = Math.hypot(dx, dz)
    const da = actor.rotation.y - previousYaw
    previousYaw = actor.rotation.y
    const resetFeet = reset || !Number.isFinite(distance) || distance > 1.12 || !anchorsValid
    const turn = resetFeet ? 0 : Math.abs(Math.atan2(Math.sin(da), Math.cos(da)))
    const advance = resetFeet ? 0 : Math.max(distance, turn * 0.132)
    const raw = reset || !Number.isFinite(distance) || distance > 1.12 ? 0 : distance
    if (!resetFeet && elapsed && !human && !passenger) speed = Math.min(9, advance / elapsed)
    if (!reset && distance > 0.0001 && distance < 2.5) {
      // Express displacement in the current body frame; running backwards
      // or strafing no longer marches the feet forwards.
      const sy = Math.sin(actor.rotation.y),
        cy = Math.cos(actor.rotation.y)
      lateral = mix(lateral, (dx * cy - dz * sy) / distance, response)
      forward = mix(forward, (-dz * cy - dx * sy) / distance, response)
    } else if (reset) {
      lateral = 0
      forward = 1
    }
    lastX = actor.position.x
    lastZ = actor.position.z
    if (reset) impactAt = -Infinity
    if (Number.isFinite(hp)) {
      if (hp < lastHp && !dead) impactAt = time
      lastHp = hp
      peakHp = Math.max(peakHp, hp)
    }
    const pain = (Number.isFinite(hp) ? ramp(1 - hp / peakHp, 0.26, 0.92) : 0) * (1 - curled)
    const legSide = (injuries?.legL || 0) > (injuries?.legR || 0) ? -1 : injuries?.legR ? 1 : hurtSide
    const legInjury = Math.max(
      injuries?.legL || 0,
      injuries?.legR || 0,
      ramp(trauma?.fracture || 0),
      part === 'leg' && pain > 0 ? Math.max(0.35, pain) : 0,
    )
    const armInjury = Math.max(ramp(trauma?.arm || 0), part === 'arm' ? pain : 0)
    const bleeding = ramp(trauma?.bleed || 0)
    const kick = Math.max(hit, pulse(time - impactAt, -0.011, 0.036, 0.276))
    const reloading = feedCurve(Math.max(0, Math.min(1, reload)), feed, weapon, ammo).ready
    const shove = Math.sin(Math.PI * melee)
    speed = travel = mix(travel, Math.max(0, speed), response)
    const pace = Math.min(1, speed * 0.73) * (1 - curled)
    const run = ramp((speed - 1.6) / 2)
    const stairs = stairLoad(world, actor.position)
    const stance = 0.53 + 0.08 * stairs - 0.232 * run
    const bent = human && !carried && !riding && !dead && !parkour?.busy ? crouch : 0
    const sidestep = Math.min(1, Math.abs(lateral))
    const reach =
      pace *
      (0.22 - 0.054 * stairs + 0.086 * run + 0.031 * ramp(speed, 5.5, 7.4)) *
      (1 - 0.26 * sidestep) *
      (1 - 0.42 * bent)
    const grounded =
      !carried &&
      !riding &&
      !parkour?.busy &&
      !vault &&
      !curled &&
      !crawl &&
      !(lost & 12) &&
      !rest &&
      !seated &&
      !(human && jumpHeight > 0.015) &&
      !distant
    const progress = grounded ? advance / size : elapsed * speed
    strides =
      (strides + ((progress * stance) / Math.max(0.31 - 0.12 * bent, 2 * reach)) * (1 - vault * 0.45)) % 4
    anchorsValid = grounded
    const cycle = (strides + 4) % 1
    const walk = Math.cos(cycle * 2 * Math.PI) * pace
    const breath = Math.sin(time * (2.5 + 0.11 * (serial % 5)) + seed)
    const twitch = Math.sin(time * 8.15 + seed) * Math.max(0, Math.sin(time * 2.7 + seed)) ** 6
    const lift = pace * sqWalk(cycle)
    const limp = (pain * 0.54 + legInjury * 0.9) * pace * Math.max(0, legSide * walk)
    const airborne = human && !parkour && !carried && !riding ? ramp(jumpHeight, 0.015, 0.47) : 0
    const punch = Math.max(ramp(attack), ramp(windup, 0.62, 1))
    const strain = shambler ? 0.16 : stalker ? 0.35 : fast ? 0.255 : human ? 0.043 : brute ? 0.14 : 0.112
    const slouch = 0.412 * bent + mix(strain + pace * 0.055 + charge * 0.19 + vault * 0.44, 0.73, curled)
    // Sit back over the heels rather than forcing the shins through the boots.
    const sitBack = (0.27 + 0.058 * pace) * bent
    const pelvis =
      -0.368 * bent + mix(0.867 - pace * (0.052 + 0.047 * run) + lift * (0.035 + 0.034 * run), 0.344, curled)
    b.root.rotation.set(0, 0, 0)
    b.root.position.set(0, 0, 0)
    b.hips.position.set(-walk * 0.013, pelvis + breath * 0.003, curled * 0.173)
    b.hips.position.z += sitBack
    b.hips.position.y -= attackDrop(infected, windup, recover, stagger)
    if (human && lean) {
      b.hips.position.x += 0.107 * lean
      b.hips.position.y -= 0.036 * Math.abs(lean)
    }
    b.hips.position.y -= 0.044 * limp + 0.022 * kick + 0.02 * legInjury
    b.hips.rotation.set(
      0,
      walk * 0.072 * forward,
      -walk * 0.028 + legSide * (0.045 * limp + 0.036 * legInjury),
    )
    b.chest.rotation.set(
      -slouch +
        calling * 0.33 -
        punch * (human ? 0 : 0.218) +
        kick * (part === 'torso' ? 0.253 : 0.124) -
        bleeding * 0.081 +
        breath * 0.014 -
        pain * 0.074 +
        (human
          ? Math.min(0.62, Math.max(-0.55, pitch)) * 0.79 + 0.244 * reloading - 0.169 * shove + 0.042 * punch
          : 0),
      -walk * forward * (human ? 0.084 : 0.17) +
        hurtSide * kick * (part === 'arm' ? 0.194 : 0.086) +
        punch * (human ? 0.018 : 0.146) +
        (human ? reloading * 0.165 : 0),
      (human ? 0.016 : 0.044) * walk +
        Math.sin(seed) * 0.09 * curled +
        hurtSide * (pain * 0.056 + kick * 0.097 + armInjury * 0.081) +
        (human ? reloading * 0.297 : 0),
    )
    if (human && lean) b.chest.rotation.z -= 0.44 * lean
    if (kick && impact?.force && Number.isFinite(impact.x) && Number.isFinite(impact.z)) {
      // Project the server impact into the moving ribcage frame.
      const sy = Math.sin(actor.rotation.y),
        cy = Math.cos(actor.rotation.y)
      const recoil = kick * impact.force
      b.chest.rotation.x += recoil * 0.14 * (impact.z * cy + impact.x * sy)
      b.chest.rotation.z -= recoil * 0.24 * (impact.x * cy - impact.z * sy)
    }
    b.head.rotation.set(
      0.68 * slouch -
        kick * (part === 'head' ? 0.375 : 0.116) +
        (human ? pitch * 0.195 - reloading * 0.52 : 0) +
        breath * (human ? 0.017 : 0.043) +
        calling * 0.334 +
        punch * 0.112 -
        curled * 1.144 +
        vault * 0.13,
      human ? 0 : Math.sin(time * 1.3 + seed) * 0.117 + twitch * 0.076,
      human
        ? walk * 0.019
        : (shambler ? 0.172 : 0.057) * Math.sin(seed) +
            breath * 0.035 +
            hurtSide * kick * (part === 'head' ? 0.434 : 0.136),
    )
    if (human && lean) b.head.rotation.z += 0.32 * lean
    // Blend out into the attack and impact poses to keep hands on target.
    const sway =
      !human && !passenger
        ? pace *
          (shambler ? 0.81 : brute ? 0.48 : fast ? 0.32 : 0.35) *
          (1 - Math.max(punch, calling, curled, kick, vault, charge, windup, stagger))
        : 0
    const jump = airborne && Number.isFinite(vy) ? airborne : 0
    // Keep the original FAIR walk's alternating weight shift under the
    // procedural carry pose. The two wrist constraints are applied last.
    const bearing = ['front', 'rear', 'shoulder'].includes(carried) ? 0.48 * pace : 0
    if (sway || jump || bearing) {
      if (jump) jumpCapture(vy, trace)
      else walkCapture(strides, trace, sway ? gaitMix : 0)
      const weight = sway || bearing || 0.24 * jump
      b.chest.rotation.x += weight * trace[0]
      b.chest.rotation.y += weight * trace[1]
      b.chest.rotation.z += weight * trace[2]
      b.head.rotation.x += weight * trace[3]
    }
    b.jaw.rotation.x = human ? 0 : -0.009 - 0.018 * breath - 0.147 * punch - 0.348 * calling - 0.057 * charge
    if (!humanRig)
      readVitals(
        vitals,
        actor,
        world,
        seed,
        time,
        elapsed,
        reset,
        passenger,
        elapsed ? Math.min(1, raw / (1.6 * elapsed)) : 0,
        pain,
        kick,
        fever,
        listen,
        curled * (1 - suspicion * 0.79),
        alert,
        punch,
      )
    if (armored) {
      shell = mix(shell, plates, response)
      const broken = 1 - ramp(shell)
      b.plates.rotation.set(0.16 * broken + 0.026 * hit, broken * 0.41, broken * (-0.97 + 0.052 * walk))
    }
    for (const s of sides) {
      const stride = s * walk * forward
      const joint = s === -1 ? 4 : 7
      // An ankle is stationary against the floor through the loaded phase
      // of the stride and lifts on its return. Both knees bend towards -Z.
      const t = (cycle + (s === 1 ? 0.5 : 0)) % 1
      const swing = Math.max(0, (t - stance) / (1 - stance))
      const rising = Math.sin(swing * Math.PI) ** 2
      const leading =
        reach *
        (s === legSide ? 1 - 0.248 * legInjury : 1) *
        (t < stance
          ? (t * 2) / stance - 1
          : 1 - 2 * ramp(swing) + ((2 * (1 - stance)) / stance) * swing * (swing - 1) * (2 * swing - 1))
      const heelStrike = pace * pulse(t, 0, 0.048, 0.161)
      const toeOff = pace * pulse(t, stance * 0.697, stance + 0.067, stance + 0.238)
      const roll =
        0.132 * heelStrike - 0.346 * toeOff - (0.208 + 0.737 * run) * rising * pace - 0.254 * airborne
      const liftToContact = 0.078 * heelStrike * 0.13 + 0.194 * toeOff * 0.273
      const footZ =
        mix(leading * forward + 0.006 - sitBack + 0.015 * s * bent, -0.321 + s * 0.053, curled) -
        vault * (s === 1 ? 0.35 : 0.18) -
        s * 0.125 * airborne
      const footY =
        0.117 +
        pace * rising * (0.119 + run * 0.173) +
        vault * (s === 1 ? 0.339 : 0.154) +
        liftToContact +
        airborne * (s === 1 ? 0.183 : 0.073)
      // Account for hip roll and yaw before locking each foot to the ground.
      const dy = b.hips.position.y - 0.001 - footY + s * 0.091 * Math.sin(b.hips.rotation.z)
      const footX =
        s * (0.023 + 0.06 * bent + 0.085 * curled + 0.035 * vault + 0.17 * pace * sidestep) -
        leading * lateral -
        b.hips.position.x
      if (grounded) {
        const point = contacts[s === 1 ? 1 : 0]
        const planted = point.down && !point.pivot
        contactTarget(
          actor,
          point,
          world,
          s * 0.091 + footX + b.hips.position.x,
          footZ + b.hips.position.z,
          roll,
          -s * 0.057,
          swing,
          pace,
          resetFeet,
          elapsed,
        )
        point.strike = !resetFeet && !planted && point.down && !point.pivot
        point.lift = point.down
          ? 0.117
          : 0.117 + rising * pace * (0.126 + 0.173 * run) + liftToContact * ramp(swing, 0, 0.22)
      } else
        foot(
          b,
          s,
          footX,
          mix(dy, -trace[joint], jump),
          mix(footZ, trace[joint + 1], jump) + s * 0.091 * Math.sin(b.hips.rotation.y),
          mix(roll, trace[joint + 2] * 0.49, jump),
          -s * (0.057 + 0.117 * curled),
          s * (0.052 + 0.305 * curled),
        )
      const arm = b['arm' + s],
        forearm = b['elbow' + s],
        hand = b['hand' + s]
      if (human) {
        arm.rotation.set(punch * 0.062 + breath * 0.01 + shove * 0.086, 0, 0)
        forearm.rotation.set(-punch * 0.092, 0, 0)
        hand.rotation.set(punch * 0.026, 0, 0)
      } else {
        const base = armored
          ? 0.41
          : stalker
            ? 0.774
            : fast
              ? 0.48
              : brute
                ? 0.61
                : 0.757 + 0.211 * Math.sin(seed + s)
        const swingArm =
          (fast ? 0.839 : brute ? 0.221 : 0.34) * stride +
          s * 0.154 * kick -
          (s === side ? 0.251 : 0.052) * pain
        const reach = mix(base + breath * 0.091 + swingArm + punch * (s === 1 ? 1.09 : 0.72), 1.25, curled)
        const overhead = kind === 'screamer' ? 1.75 : s === 1 ? 2.45 : 1.75
        arm.rotation.x = mix(reach + charge * 0.19, overhead, Math.max(calling, vault))
        arm.rotation.z =
          s *
          (0.056 +
            breath * 0.051 +
            punch * 0.108 +
            kick * 0.215 +
            calling * 1.04 +
            vault * 0.13 +
            charge * 0.17)
        arm.rotation.y = s * (punch * 0.14 + curled * 0.32)
        forearm.rotation.x =
          0.139 +
          0.096 * s +
          (fast ? 0.57 : 0.081) +
          punch * 0.11 +
          vault * 0.32 +
          calling * 0.58 -
          curled * 0.145
        forearm.rotation.z = 0
        forearm.rotation.y = s * (0.099 + curled * 0.42)
        forearm.rotation.x += pain * (s === side ? 0.495 : 0.093) + kick * 0.193
        hand.rotation.y = 0
        hand.rotation.x =
          -0.233 + 0.078 * breath + 0.21 * punch - 0.334 * vault + 0.365 * calling - 0.31 * curled
        hand.rotation.z = s * (-0.047 + 0.132 * stride + curled * 0.122)
        if (sway) {
          // Account for limb angles in the bind pose and keep the elbows
          // clear of the vest. The injured arm keeps its local flinch.
          const weight = sway * (1 - 0.5 * pain)
          arm.rotation.x = mix(arm.rotation.x, trace[joint] + 0.083, weight)
          arm.rotation.z = mix(arm.rotation.z, trace[joint + 1] - 0.11 * s, weight)
          forearm.rotation.x = mix(forearm.rotation.x, trace[joint + 2] - 0.53, weight)
        }
      }
      if (s === hurtSide) {
        const flinch = armInjury * 0.35 + (part === 'arm' ? kick * 0.61 : 0)
        arm.rotation.x -= flinch * (human ? 0.24 : 0.77)
        arm.rotation.z += s * flinch * 0.41
        forearm.rotation.x += flinch * (human ? 0.23 : 0.87)
        hand.rotation.z -= s * flinch * 0.133
      }
    }
    if (!human && stumble) buckle(b, stumble, time)
    if (grounded) {
      if (world?.phase === 'plane') {
        const free = !human && !passenger && !hit && !windup && !attack && !recover && !lost && !stagger
        balanceCabin(actor, b, world, bent, time, free)
      }
      solveContacts(actor, b, contacts, stairs)
    }
    if (!human && !passenger) {
      const bias = (injuries?.armL || 0) - (injuries?.armR || 0)
      attackPose(
        b,
        infected,
        Math.abs(bias) > 0.15 ? Math.sign(bias) : side,
        windup,
        recover,
        stagger,
        punch,
        lost,
      )
    }
    if (lost && !human) compensate(b, lost, time, pace)
    if (!human && !passenger && (rest || latent || crawl))
      idlePose(b, time, seed, rest, rise, latent, alert, crawl, brace, lost, speed, windup, attack)
    if (rest) standUp(actor, b, world, rest, rise, seatOrigin, litter)
    if (passenger || (converted && rest && rise < 0.31)) {
      if (converted) {
        transfer?.remember()
        // The sick pose already offsets and tilts the pelvis. Rebuild the
        // seated reference without that offset (including on a late join).
        b.hips.position.set(0, pelvis, 0)
        b.hips.rotation.set(0, 0, 0)
        seated = 1
      }
      const tuck = ramp(seated)
      b.hips.position.y = mix(b.hips.position.y, 0.575, tuck)
      b.chest.rotation.set(-0.174 - 0.136 * tuck + 0.023 * breath, 0.08 * walk, 0.022 * breath)
      b.head.rotation.set(0.13 + 0.101 * breath, 0.774 * tuck * Math.sign(actor.position.x), 0.089 * breath)
      b.jaw.rotation.x = -0.032 - breath * 0.022
      const guard = ramp(wait, 0, 0.28)
      if (guard || flow === 'queue') {
        b.head.rotation.y += Math.sin(seed + time * 3) * (guard ? 0.22 : 0.45)
        b.chest.rotation.x -= guard * 0.2
        b.head.rotation.x += guard * 0.13
        b.jaw.rotation.x -= guard * 0.13
      }
      if (litter) {
        // Curl at the spine first, lower the feet beside the stretcher,
        // then stand. Stabilise the hips on the cushion during the turn.
        const sitUp = pulse(seated, 0.12, 0.58, 1)
        b.hips.position.y = mix(pelvis, 0.936, tuck) - sitUp * 0.023
        b.hips.rotation.x = 1.56 * ramp(seated, 0.047, 0.861)
        b.head.rotation.x -= 0.081 * tuck + 0.167 * sitUp
        b.head.rotation.y += 0.21 * tuck * Math.sin(seed + time * 0.92)
        b.chest.rotation.x += 0.254 * tuck - 0.296 * sitUp
      }
      for (const s of sides) {
        const arm = b['arm' + s]
        arm.rotation.set(0.173 + 0.74 * walk * s + 0.514 * tuck, 0, s * 0.147)
        b['elbow' + s].rotation.set(0.837 + 0.895 * tuck, -s * 0.12, -s * 0.274)
        b['hand' + s].rotation.set(0.047, s * 0.203, 0)
        if (guard) {
          arm.rotation.x += guard * (0.79 + 0.15 * s)
          b['elbow' + s].rotation.x += guard * 0.44
          b['hand' + s].rotation.x -= guard * 0.45
        }
        if (tuck && litter) {
          const flex = pulse(seated, 0.01, 0.448, 0.966)
          b['leg' + s].rotation.set(0.106 * tuck + 0.409 * flex, 0, s * 0.029 * tuck)
          b['knee' + s].rotation.set(-0.159 * tuck - 0.873 * flex, 0, 0)
          b['ankle' + s].rotation.set(-0.226 * tuck + 0.121 * flex, s * 0.224 * tuck, 0)
          arm.rotation.x = mix(arm.rotation.x, 0.179 + 0.071 * s, tuck)
          arm.rotation.z = mix(arm.rotation.z, s * 0.095, tuck)
          b['elbow' + s].rotation.set(mix(0.837, 0.652 + 0.085 * s, tuck), 0, -s * mix(0.274, 0.568, tuck))
        } else if (tuck)
          foot(b, s, s * 0.023, b.hips.position.y - 0.118, -0.403 * tuck, 0, -s * 0.033, s * 0.102)
      }
      if (converted) transfer?.blend(rise, actor.position.y)
    }
    if (listen && !human && !passenger) {
      b.head.rotation.y += listen * 0.77
      b.head.rotation.z += listen * 0.065
      b.chest.rotation.y += listen * 0.19
    }
    if (!human) {
      if (injuries && !rest && !crawl) guardWounds(b, injuries, punch)
      if (deflect) recoilPose(b, deflect, time)
      if (suspicion) {
        b.head.rotation.x += 0.37 * suspicion
        b.head.rotation.y += 0.46 * suspicion * Math.sin(seed + time * 3.1)
        b.chest.rotation.x += 0.104 * suspicion
      }
      if (tracking && tracking > time && !windup) {
        const smell = ramp(tracking - time, 0, 0.17)
        b.chest.rotation.x -= 0.257 * smell
        b.head.rotation.x -= 0.182 * smell
        b.head.rotation.y += 0.31 * smell * Math.sin(time * 5.87 + seed)
      }
      if (!humanRig) portrait(b, vitals, time, seed, punch, charge, pace, calling)
      if (!distant && !rest && !passenger) {
        if (crawl)
          crawlSupport(actor, b, world, strainPose, crawl, brace, lost, windup, attack, raw, reset, da)
        else if ((lost & 12) === 4 || (lost & 12) === 8)
          singleBoot(actor, b, world, strainPose, lost, pace, raw, reset, elapsed)
      }
    }
    updateSkin(
      impact,
      trauma,
      pain,
      kick,
      lost,
      time + seed,
      humanRig ? 0 : (b.lid1.scale.y - 1) / 0.833,
      disease,
      vitals,
      detail,
      gore,
    )
    if (rest) wakeBrace(actor, b, world, rest, rise, seatOrigin, litter, lost)
    if (!human && doorGrip && !crawl) gripSurface(actor, b, doorGrip, doorGrip.arm)
    if (human) {
      b.receiver.rotation.set(0, 0, 0)
      b.receiver.scale.setScalar(1)
      b.pack.scale.setScalar(1)
      b.pack.position.set(0, 0.331, 0.154)
      b.pack.rotation.set(0, 0, 0)
      if (carried) transport(b, carried, time, breath, liftOffset)
      else if (riding && !dead) ride(b, breath, speed, pitch, crank)
      else if (parkour?.busy) mantle(b, actor, parkour)
      else {
        supportHand(b, feed, weapon, grabbing, phase, medical)
        if (handhold && grabbing) reachObject(b, actor, handhold, grabbing)
        if (doorGrip) gripSurface(actor, b, doorGrip, doorGrip.arm)
      }
    }
    if (human && assist) assistPose(b, assist, slot, time)
    else if (human && treatment && !dead && !riding && !carried) selfCarePose(b, treatment)
    if (passenger && carried) transport(b, carried, time, breath, liftOffset)
    else if (passenger && handhold && grabbing) reachObject(b, actor, handhold, grabbing)
    if (turned) {
      // A rifleman's elbows and wrists start flexed around his weapon.
      // Map walker rotations into that bind pose without changing the model.
      rebind ??= sides.map((s) => {
        const to = (joint, x, y, z) =>
          new THREE.Quaternion().setFromUnitVectors(
            joint.position.clone().normalize(),
            new THREE.Vector3(x, y, z).normalize(),
          )
        const arm = b['arm' + s],
          elbow = b['elbow' + s],
          hand = b['hand' + s]
        const upper = to(elbow, 0.057 * s, -0.314, 0.026)
        const lower = to(hand, -0.002 * s, -0.267, -0.128)
        return { arm, elbow, upper, lower, inverse: upper.clone().invert() }
      })
      for (const { arm, elbow, upper, lower, inverse } of rebind) {
        arm.quaternion.multiply(upper)
        elbow.quaternion.premultiply(inverse).multiply(lower)
      }
      if (fromGround) {
        const remaining = 1 - ramp(rise, 0, 0.5)
        for (const [bone, p, q] of fromGround) {
          bone.position.lerp(p, remaining)
          bone.quaternion.slerp(q, remaining)
        }
      }
    }
    // Include all overrides (seats, cranks, climbing, prone and transition poses).
    for (const s of sides) limitAnkle(b['ankle' + s])
    if (footfall && grounded && !dead && hp !== 0 && !sleep && !latent)
      for (const point of contacts)
        if (point.strike) footfall(b['ankle' + point.s], point.s, human || passenger)
    if (spark?.visible) {
      if (kit) {
        spark.position
          .copy(kit.muzzle)
          .multiply(b.receiver.scale)
          .applyQuaternion(b.receiver.quaternion)
          .add(b.receiver.position)
      } else spark.position.set(0.132, 0.351, -0.892)
      spark.material = kit?.glow ?? flash
      for (const bone of [b.chest, b.hips, b.root]) {
        spark.position.applyQuaternion(bone.quaternion).add(bone.position)
      }
    }
    material.emissive.copy(hurt).multiplyScalar(kick * 0.092)
    distantMaterial.emissive.copy(material.emissive)
    shade.visible = !distant && !riding && carried !== 'shouldered' && (y < 0.065 || parkour?.kind === 'roof')
    shade.scale.set(1.37 + curled * 0.16, 1.11 + curled * 0.38, 1)
    shade.position.z = 0
  }
  actor.userData.animate()
  return actor
}

const mix = (a, b, t) => a + (b - a) * t
const sqWalk = (cycle) => Math.sin(2 * Math.PI * cycle) ** 2
