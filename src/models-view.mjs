import { isHandgun } from './weapon-catalog.mjs'
import { feedPoint } from './models-rack.mjs'
import { gripLoad } from './grasp.mjs'
import { compression } from './models-dressing.mjs'
import { gesture } from './models-reach.mjs'
import { Vector3 } from 'three'
import { walkCapture } from './models-capture.mjs'
import { braced } from './armory.mjs'
import { feedCurve, pulse, ramp } from './models-motion.mjs'

const mix = (a, b, t) => a + (b - a) * t

// All waypoints are local to the weapon. Both the palm and its cuff have
// their own pivot, so a change of grip does not rotate the entire forearm.
export function animateView({
  gun,
  pump,
  smg,
  axis,
  dot,
  dial,
  flash,
  eject,
  support,
  hand,
  dressing,
  gripZ,
  attachmentZ,
  bipod,
  magazine,
  bolt,
  round,
  lid,
  belt,
  rightHand,
  drive,
}) {
  const payload = gripLoad(hand, gripZ)
  let dress
  const spec = gun.userData.spec
  const pistol = isHandgun(spec)
  const machine = spec.family === 'support'
  const lever = new Vector3()
  const fist = new Vector3()
  const palm = new Vector3(-0.046, -0.061, gripZ)
  const wrist = new Vector3(-0.096, -0.101, gripZ + 0.055)
  const lastGrip = new Vector3()
  let releaseAt,
    priorGrip = 0,
    priorTwist = 0,
    priorPhase = 0
  const contact = new Vector3(),
    target = new Vector3(),
    pivot = new Vector3()
  const feed = {}
  const gait = new Float32Array(10)
  const gripRoll = [0, 1.39, 0.84, 0.46, 0, 0.1, 0.07][spec.grip]
  const pad = [0, 0.034, 0.012, 0.012, 0, 0.006, 0.008][spec.grip]
  const shift = [0, 0, 0.031, 0.012, 0, 0, 0][spec.grip]
  const offset = spec.grip && !spec.bipod && !pistol ? attachmentZ + shift - gripZ : 0
  const anchor = palm.clone().add(new Vector3(0, -pad, offset))
  let legTravel = 0
  let previous,
    priorAmmo,
    priorRecoil = 0,
    lastShot = -Infinity
  let step = 0,
    running = 0,
    travel = 0,
    previousY = 0,
    landed = -Infinity
  let yawAtRest,
    pitchAtRest,
    leanX = 0,
    leanY = 0
  gun.userData.animate = ({
    time = 0,
    speed = 0,
    bracingSpeed = speed,
    recoil = 0,
    flashes = true,
    aim = 0,
    reload = 0,
    melee = 0,
    sprint = 0,
    aspect = 1.778,
    ammo,
    y = 0,
    vy = 0,
    yaw = 0,
    pitch = 0,
    parkour,
    trauma,
    survival,
    sightScale = 1,
    grabbing = 0,
    gripPoint,
    parcel,
    inspection,
    clearing = 0,
    stoppage = false,
    fabricating,
    phase = 0,
    medical = false,
    treatment,
    reader = 0,
    twist = 0,
  } = {}) => {
    const resumed = previous == null || time < previous || time - previous > 0.35
    const dt = resumed ? 0 : time - previous
    previous = time
    if (resumed || reload || melee) priorGrip = 0
    if (gripPoint && grabbing) {
      lastGrip.copy(gripPoint)
      releaseAt = time
      priorGrip = grabbing
      priorTwist = twist
      priorPhase = phase
    } else if (!grabbing && priorGrip) {
      grabbing = priorGrip * (1 - ramp(time - releaseAt, 0, 0.148))
      twist = priorTwist
      phase = priorPhase
      gripPoint = lastGrip
      if (!grabbing) priorGrip = 0
    }
    const damping = dt ? 1 - Math.exp(-dt * 13) : 1
    if (resumed) {
      priorRecoil = 0
      priorAmmo = ammo
      landed = lastShot = -Infinity
      leanX = leanY = 0
    }
    if (dt) {
      const dy = yaw - yawAtRest
      const rate = Math.atan2(Math.sin(dy), Math.cos(dy)) / dt
      leanX = mix(leanX, Math.max(-1, Math.min(1, rate * 0.23)), damping)
      leanY = mix(leanY, Math.max(-1, Math.min(1, ((pitch - pitchAtRest) / dt) * 0.37)), damping)
    }
    yawAtRest = yaw
    pitchAtRest = pitch
    if (recoil > priorRecoil + 0.08 || ammo < priorAmmo) lastShot = time
    if (previousY > 0.001 && y <= 0.001 && !resumed) landed = time
    previousY = y
    priorAmmo = ammo
    priorRecoil = recoil
    eject(time, recoil, ammo, resumed)
    dial.children[0].rotation.z = (-time * Math.PI) / 1800
    dial.children[1].rotation.z = (-time * Math.PI) / 30

    reload = Math.min(1, Math.max(0, reload))
    feedCurve(reload, feed, spec, ammo)
    if (bipod) {
      const deploy = braced(spec, { speed: bracingSpeed, aim, vy, reload }) ? 1 : 0
      legTravel = resumed ? deploy : mix(legTravel, deploy, 1 - Math.exp(-dt * 14))
      bipod.rotation.x = ramp(legTravel) * 1.193
    }
    const hold = feed.ready
    const rest = 1 - aim
    running = mix(running, Math.max(0, Math.min(1, sprint)), damping)
    travel = mix(travel, Math.min(1, speed * 0.221), damping)
    step = (step + dt * (6.4 + 3.89 * travel + 2.55 * running)) % (Math.PI * 8)
    walkCapture(step / (Math.PI * 2), gait)
    const sprinting = running * rest * (1 - hold)
    const motion = travel * rest * (1 - 0.79 * hold)
    const breath = Math.sin(time * 2.52) * 0.0025 * rest
    // The existing licensed four-stride capture contributes torso sway.
    // Fade it to zero in ADS so it cannot move the sight off the firing ray.
    const transfer = motion * (1 - hold)
    const swing = Math.sin(melee * Math.PI),
      thrust = Math.sin(melee * 2 * Math.PI)
    const since = time - lastShot
    const aftershock = pulse(since, 0.038, 0.108, 0.182)
    const cock = pump ? pulse(since, 0.082, 0.211, 0.427) : 0
    const kick = (recoil - 0.18 * aftershock) * (pump ? 1.57 : smg ? 0.67 : 1) * spec.kick
    const narrow = Math.min(1, aspect / 0.95)
    const raise = pulse(reload, 0.014, 0.181, 0.299)
    const tug = feed.pull * (1 - feed.away)
    const settle = pulse(reload, 0.825, 0.936, 1)
    const bounce = pulse(time - landed, 0, 0.053, 0.204) * rest
    const jump = Math.max(-1, Math.min(1, vy * 0.16)) * rest
    const parallax = rest * (1 - hold)
    const roll = hold * (pump ? -0.937 : smg ? -0.738 : -0.984)
    gun.position.set(
      rest * 0.151 * narrow +
        Math.sin(step) * motion * 0.011 -
        swing * 0.085 +
        parallax * leanX * 0.017 -
        0.028 * hold,
      -axis -
        0.092 * rest +
        breath +
        Math.sin(step * 2) * motion * 0.009 +
        kick * 0.008 +
        swing * 0.114 -
        sprinting * 0.032 +
        0.057 * hold +
        0.015 * raise -
        0.023 * bounce -
        0.016 * jump -
        0.009 * settle -
        parallax * leanY * 0.013,
      (pistol ? -0.502 : -0.354) -
        aim * 0.048 +
        kick * 0.037 -
        swing * 0.098 -
        0.094 * hold -
        (1 - narrow) * 0.076 -
        0.017 * raise +
        0.009 * feed.seat,
    )
    gun.rotation.set(
      0.049 * rest +
        kick * 0.086 +
        0.196 * hold +
        thrust * 0.47 -
        sprinting * 0.19 +
        0.044 * raise -
        0.038 * tug -
        0.045 * bounce -
        0.032 * settle,
      0.063 * rest +
        motion * Math.cos(step) * 0.042 +
        0.333 * hold +
        swing * 0.36 +
        sprinting * 0.42 -
        parallax * 0.032 * leanX +
        0.034 * feed.seat,
      -0.058 * rest +
        motion * Math.cos(step) * 0.028 +
        kick * 0.051 +
        roll +
        swing * 0.55 +
        sprinting * 0.24 +
        parallax * 0.037 * leanX -
        0.034 * raise +
        0.062 * feed.seat +
        0.034 * settle,
    )

    gun.rotation.x += transfer * gait[0] * 0.062
    gun.rotation.y += transfer * gait[1] * 0.121
    gun.rotation.z += transfer * gait[2] * 0.164
    // The operator releases the fore-end to brace against the obstacle.
    // Aim stays perfectly centred once a climb or a sprint has finished.
    const t = parkour?.busy ? parkour.t : 0
    const vault = parkour?.kind === 'vault'
    const lift = parkour?.kind === 'drop' ? 0 : ramp(t, 0, 0.148) * (1 - ramp(t, 0.684, 1))
    const brace = lift * rest
    const forward = pulse(t, 0, vault ? 0.183 : 0.289, vault ? 0.705 : 0.811) * brace
    const strain = ramp(trauma?.arm || (trauma?.digit ? 1 : 0)) * rest * (trauma?.relief ? 0.18 : 1)
    gun.position.y -= 0.151 * brace + 0.019 * strain
    gun.position.x += 0.041 * brace
    gun.rotation.x -= 0.356 * brace + 0.016 * strain
    gun.rotation.y += 0.179 * brace
    gun.rotation.z +=
      0.655 * brace + strain * (0.049 + 0.008 * Math.sin(40 * time) + 0.004 * Math.sin(59 * time))
    if (survival?.tremor) {
      // Project the same angular offset through the world and weapon lenses.
      // Pivot at the eye so every reflex sight follows the ray, including ADS.
      const horizontal = sightScale * survival.yaw * Math.cos(pitch)
      const vertical = sightScale * survival.pitch
      gun.position.x += gun.position.z * horizontal
      gun.position.y -= gun.position.z * vertical
      gun.rotation.x += vertical
      gun.rotation.y += horizontal
    }
    const glance = ramp(-pitch, 0.64, 1.42) * rest * (1 - hold) * (1 - grabbing)
    gun.position.x += 0.173 * glance
    gun.position.y -= 0.108 * glance
    gun.rotation.x -= 0.106 * glance
    gun.rotation.y -= 0.246 * glance
    gun.rotation.z -= 0.283 * glance
    const review = inspection
      ? ramp(time - inspection.at, 0, 0.4) * (1 - ramp(time - inspection.at, 1.23, 1.72)) * rest
      : 0
    const action = inspection?.selector ? review : 0
    const jam = pulse(clearing, 0, 0.51, 1)
    const breathRate = Math.max(0, (survival?.fatigue ?? 0) - 0.25)
    gun.position.y += rest * Math.sin(time * (3 + breathRate * 2)) * breathRate * 0.009
    gun.position.x -= review * 0.094
    gun.position.y += review * 0.041 + 0.037 * jam
    gun.position.z -= review * 0.123
    gun.rotation.y += review * (0.694 + 0.29 * Math.sin(time * 3)) + 0.274 * jam
    gun.rotation.z += review * (-0.639 + 0.17 * Math.cos(time * 4)) - 0.88 * jam
    gun.rotation.x += review * 0.255 + 0.108 * jam
    const lower = Math.max(grabbing, reader)
    if (treatment || dress) {
      if (!dress) dress = compression(gun, hand, support, dressing, gripZ)
      if (treatment) gun.position.y -= 0.47 * grabbing
    }
    gun.position.y -= lower * 0.16
    gun.position.x += lower * 0.11
    gun.rotation.z += lower * 0.28
    gun.rotation.x -= lower * 0.31
    const grip = feed.grasp
    if (pump) {
      // A shotgun is fed from below. Insertions repeat during the reload
      // window, then the pump and support hand return together.
      const { phase, push, reach } = feed
      const slide = spec.mode === 'pump' ? cock * 0.093 + feed.bolt * 0.074 : 0
      magazine.position.z = slide
      if (!feedPoint(spec, target, push, reload))
        target.set(-0.057, -0.183 + 0.099 * push, 0.023 - 0.04 * push)
      contact.copy(anchor).lerp(target, reach)
      contact.z += slide * (1 - reach)
      round.visible =
        reach > 0.87 && phase > 0.083 && phase < 0.674 && (spec.family !== 'crossbow' || reload > 0.5)
      round.position.copy(contact)
      round.position.x += 0.051
      round.position.y += 0.018
      round.rotation.x = 0.114 + push * 0.155
      hand.rotation.set(-reach * 0.374, reach * 0.154, reach * 0.603)
    } else {
      // The magazine and palm use exactly the same waypoints up to seating.
      magazine.rotation.set(
        (pistol ? -0.235 : -0.14) * feed.pull,
        (machine ? 0.45 : 0.08) * feed.away,
        (machine ? -0.4 : -0.168) * feed.away,
      )
      magazine.position.set(
        (machine ? -0.164 : -0.091) * feed.away,
        (machine ? -0.097 : -0.142) * feed.pull - 0.186 * feed.away + 0.008 * feed.seat,
        (pistol ? -0.081 : 0.045) * feed.away,
      )
      target
        .set(machine ? -0.092 : -0.043, pistol ? -0.128 : -0.119, pistol ? 0.106 : -0.012)
        .applyQuaternion(magazine.quaternion)
        .add(magazine.position)
      contact.copy(anchor).lerp(target, grip)
      contact.y -= 0.162 * grip * (1 - grip)
      contact.x -= 0.101 * grip * (1 - grip)
      contact.x -= 0.045 * feed.bolt
      contact.y += 0.104 * feed.bolt
      contact.z += 0.128 * feed.bolt
      hand.rotation.set((machine ? -0.78 : -1.22) * grip, 0.104 * grip, 0.17 * grip + 0.35 * feed.bolt)
      if (machine) {
        // Unlock the top cover, take the box down, set a fresh belt into
        // the feed tray and close the cover before the support hand returns.
        const open = ramp(reload, 0.086, 0.206) * (1 - ramp(reload, 0.77, 0.883))
        const palmLid = pulse(reload, 0.014, 0.134, 0.225) + pulse(reload, 0.702, 0.812, 0.947)
        lid.rotation.x = -1.31 * open
        belt.visible = feed.away < 0.89
        belt.position.set(-0.087 * feed.pull + 0.009 * recoil, -0.128 * feed.pull, 0.033 * feed.away)
        belt.rotation.z = 0.21 * feed.pull
        target.set(-0.051, 0, 0.159).applyQuaternion(lid.quaternion).add(lid.position)
        contact.lerp(target, palmLid)
        hand.rotation.x -= 0.55 * palmLid
      }
    }
    // An angled handle, short stop and vertical handle place the wrist at
    // different points. Release the fingers before detaching the palm.
    const holdPart = pump ? feed.reach : grip
    const detach = 4 * holdPart * (1 - holdPart)
    const release = pump ? pulse(feed.phase, 0.06, 0.7, 1) * feed.reach * 0.39 : feed.bolt * 0.46
    const loose = Math.max(detach, release, brace, machine ? pulse(reload, 0.64, 0.73, 0.84) : 0)
    hand.morphTargetInfluences[0] = Math.min(1, loose)
    hand.morphTargetInfluences[1] = 0
    hand.rotation.x += gripRoll * (1 - holdPart)
    contact.x -= 0.018 * detach
    if (brace > 0) {
      target.set(-0.123 * narrow, -0.028 * forward - 0.18 * (1 - forward), -0.322 - 0.059 * forward)
      target.sub(gun.position).applyQuaternion(support.quaternion.copy(gun.quaternion).invert())
      contact.lerp(target, brace)
      hand.rotation.set(-0.044 * brace, 0.694 * brace, -0.457 * brace)
    }
    // Add captured elbow and wrist motion only in free space. On the
    // magazine, breech and pump the fingers must stay at the hard points.
    if (detach && !pump) {
      const t = reload < 0.44 ? grip : 1 - grip
      contact.x += detach * gesture('mag', t, 0) * 0.042
      contact.y += detach * gesture('mag', t, 1) * 0.033
      contact.z += detach * gesture('mag', t, 2) * 0.034
      hand.rotation.z += detach * gesture('mag', t, 5) * 0.24
    }
    dressing.visible = !!(medical && grabbing > 0.34)
    if (grabbing) {
      const x = gesture('reach', phase, 0),
        y = gesture('reach', phase, 1),
        z = gesture('reach', phase, 2)
      target.set(
        medical ? -0.115 + 0.089 * twist : -0.052 + x * 0.32,
        medical ? -0.09 : -0.045 + y * 0.12,
        (medical ? -0.34 : -0.54) + z * 0.23,
      )
      if (gripPoint) target.copy(gripPoint)
      target.sub(gun.position).applyQuaternion(support.quaternion.copy(gun.quaternion).invert())
      contact.lerp(target, grabbing)
      hand.rotation.set(
        grabbing * (medical ? 0.2 : -0.18),
        grabbing * (0.63 + gesture('reach', phase, 5) * 0.7),
        grabbing * (-0.35 - twist * 0.75),
      )
      hand.morphTargetInfluences[0] =
        grabbing *
        (medical ? 0.32 : gripPoint ? 0.66 * (1 - grabbing) : 0.94 - 0.58 * pulse(phase, 0.37, 0.55, 0.88))
      if (gripPoint) hand.morphTargetInfluences[1] = ramp(grabbing, 0.29, 1)
    }
    if (clearing || action) {
      target.set(
        action ? -0.064 : -0.039,
        action ? -0.009 : 0.018,
        action ? gripZ - 0.036 : 0.087 + jam * 0.094,
      )
      contact.lerp(target, Math.max(action, jam))
      hand.rotation.x -= 0.562 * Math.max(action, jam)
      hand.morphTargetInfluences[1] = Math.max(action, jam)
    }
    payload(parcel, grabbing, feed)
    hand.position.copy(contact).sub(pivot.copy(palm).applyQuaternion(hand.quaternion))
    target.copy(wrist).applyQuaternion(hand.quaternion).add(hand.position)
    support.rotation.set(
      0.144 * hold + 0.037 * feed.seat + 0.746 * brace + 0.22 * gripRoll * (1 - holdPart),
      -0.135 * hold - 0.144 * brace,
      -roll - 0.139 * feed.pull - brace * 0.635,
    )
    support.position.copy(target).sub(pivot.copy(wrist).applyQuaternion(support.quaternion))
    const locking = spec.mode === 'bolt' ? Math.max(pulse(since, 0.108, 0.342, 0.65), feed.bolt) : 0
    bolt.rotation.z =
      spec.mode === 'bolt'
        ? 0.92 * Math.max(pulse(since, 0.058, 0.195, 0.698), pulse(reload, 0.66, 0.732, 0.895))
        : 0
    bolt.position.z = pump ? cock * 0.092 : Math.max(locking * 0.114, recoil * 0.049, feed.bolt * 0.084)
    if (pistol)
      bolt.position.z = Math.max(
        0.041 * Number(ammo === 0) * (1 - ramp(reload, 0.68, 0.754)),
        bolt.position.z * 0.54,
      )
    if (stoppage)
      bolt.position.z = Math.max(
        bolt.position.z,
        (pistol ? 0.025 : 0.051) * (1 - ramp(clearing, 0.56, 0.882)) + 0.071 * jam,
      )
    if (rightHand) {
      // Index outside the trigger guard when carrying, reloading or reaching.
      const squeeze = (1 - ramp(since, 0.044, 0.181)) * (1 - hold)
      const flex = Math.max(squeeze, aim * 0.76)
      rightHand.morphTargetInfluences[0] = flex * (1 - Math.max(grabbing, sprint, reader, melee))
    }
    if (rightHand && spec.mode === 'bolt') {
      // Follow the moving handle throughout the lift, draw and lock cycle.
      const cycle = Math.max(
        ramp(since, 0.038, 0.137) * (1 - ramp(since, 0.617, 0.786)) * (1 - hold),
        ramp(reload, 0.598, 0.683) * (1 - ramp(reload, 0.866, 0.994)),
      )
      rightHand.rotation.set(-0.29 * cycle, -0.137 * cycle, 0.34 * cycle)
      fist.set(0.032, -0.09, 0.113).applyQuaternion(rightHand.quaternion)
      lever.set(0.093, -0.035, 0.119).applyQuaternion(bolt.quaternion).add(bolt.position)
      rightHand.position.copy(lever).sub(fist).multiplyScalar(cycle)
    }
    drive?.({ since, reload, ammo, recoil, aim })
    dress?.(treatment, grabbing)
    dot.visible = aim > 0.6 && hold < 0.08
    flash.visible = flashes && recoil > 0.68
    flash.rotation.z = time * 218
    flash.scale.setScalar((pump ? 1.38 : smg ? 0.77 : 1) * recoil * spec.flash)
  }
  gun.userData.animate()
}
