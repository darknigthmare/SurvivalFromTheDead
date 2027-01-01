import * as T from 'three'
import { createActor } from './models-actors.mjs'

// Les mains sont résolues dans le repère du pont. La coque et le roulis
// hérités du parent s’appliquent après la pose au moteur et sur les bancs.
export function crewDeck(boat, marks, textures) {
  const seats = [],
    trail = []
  for (let i = 0; i < 13; i++) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: textures.flare,
        color: i ? 0xff3f14 : 0xffe491,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    marks.add(sprite)
    trail.push(sprite)
  }
  function signal(q) {
    const f = q?.flare
    for (const [index, sprite] of trail.entries()) {
      sprite.visible = !!(f && f.until > q.clock)
      if (!sprite.visible) continue
      const age = q.clock - f.start
      const t = Math.max(0, Math.min(1, (age - index * 0.019) / 1.15))
      const drift = Math.min(1, Math.max(0, (age - 1.15) / 0.3))
      const heat = (Math.sin(age * 3 - index * 0.31) + 0.75) * index * 0.11 * drift
      sprite.position.set(
        f.x0 * (1 - t) + f.x * t + heat,
        1 + Math.sin(t * Math.PI) * 21 + index * 0.24 * drift,
        f.z0 * (1 - t) + f.z * t,
      )
      sprite.material.opacity = (index ? 0.69 : 1) * (1 - index / 15) * Math.min(1, f.until - q.clock)
      sprite.scale.setScalar(index ? 3.5 - index * 0.18 + drift * 4 : 4.7 + Math.sin(age * 43) * 0.74)
    }
  }
  const stretchers = []
  return (q, time) => {
    signal(q)
    for (let berth = 0; berth < 2; ++berth) {
      let patient = stretchers[berth]
      const casualty = berth ? q?.secondPatient?.id : (q?.patient?.id ?? q?.wounded?.[0])
      if (casualty != null) {
        if (!patient || patient.userData.bracelet !== casualty) {
          if (patient) {
            patient.removeFromParent()
            patient.userData.dispose()
          }
          patient = stretchers[berth] = createActor(q.patient ? 'passenger' : 'player', casualty)
          patient.userData.bracelet = casualty
          boat.add(patient)
        }
        patient.visible = true
        patient.position.set(q.secondPatient ? (berth ? -0.44 : 0.44) : 0, 0.26, 3.05)
        patient.userData.animate({ time, speed: 0, carryPose: 'stretcher' })
      } else if (patient) patient.visible = false
    }
    for (let index = 1; index <= 3; index++) {
      const slot = q?.stations?.[index]
      let model = seats[index]
      if (slot == null) {
        if (model) model.visible = false
        continue
      }
      if (!model) {
        model = seats[index] = createActor('player', slot)
        boat.add(model)
      }
      model.visible = true
      const mechanic = index === 1
      const side = index === 2 ? 1 : -1
      const active = q.online[index]
      const wave = Math.sin(time * 1.76)
      const fix = mechanic && active && q.engine === 'repair'
      const pull = fix ? 0.5 - 0.5 * Math.cos(q.repair * Math.PI * 4) : 0
      const flare = q.flare?.slot === slot
      const launch = flare ? Math.max(0, 1 - (q.clock - q.flare.start) * 1.25) : 0
      if (mechanic) {
        model.position.set(0.68, 0.57, -3.87)
        model.rotation.set(-0.05 - pull * 0.07, -0.15 + (fix ? 0 : 0.24 * Math.sin(time * 0.67)), 0.05 * wave)
      } else {
        model.position.set(0.84 * side, 0.61, -2.16)
        model.rotation.set(-0.014, -side * 1.53 + 0.22 * Math.sin(time * 0.53 + slot), 0.032 * wave)
      }
      const hand = mechanic
        ? { x: 0.49, y: 1.04, z: -4.67 }
        : { x: 1.05 * side, y: 1.18, z: -2.16 - side * 0.26 }
      const right = mechanic
        ? { x: 0.94, y: 1.18 + 0.32 * pull, z: -4.45 + 0.23 * pull, arm: 1 }
        : { x: side * (1.22 + 0.24 * launch), y: 1.55 + 0.58 * launch, z: -2.16 + side * 0.19, arm: 1 }
      model.userData.animate({
        time,
        slot,
        speed: 0,
        crouch: mechanic ? (fix ? 0.94 : 0.67) : 0.8,
        pitch: !active ? -0.59 : mechanic ? -0.46 + 0.16 * pull : -0.05 + 0.47 * launch,
        lean: wave * 0.16 - q.turn * 0.21,
        grabbing: 1,
        handhold: hand,
        doorGrip: right,
      })
    }
  }
}
