import * as T from 'three'
import { Assembly, falloff } from './models-geometry.mjs'
import { createActor } from './models-actors.mjs'

const metal = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.51, roughness: 0.48 })
const shutters = new Map()
const iron = 0x323834,
  alloy = 0x7d817c,
  rubber = 0x202221

// Trappe de toit, collerette antidérapante, charnières et brides du poste
// de tir. Le canon et les bras suivent l'orientation réelle du second joueur.
function hatch(truck) {
  if (!shutters.has(truck)) {
    const a = new Assembly()
    const y = truck ? 2.54 : 1.55
    if (truck) {
      a.tube(iron, [0, 1.8, 0], [0, 2.52, 0], 0.563, 16, 0.47)
      for (const h of [1.95, 2.03, 2.44])
        a.tube(alloy, [0, h, 0], [0, h + 0.033, 0], h < 2.1 ? 0.56 : 0.51, 16)
    }
    a.tube(rubber, [0, y - 0.06, 0], [0, y + 0.024, 0], 0.476, 24)
    a.tube(alloy, [0, y + 0.024, 0], [0, y + 0.049, 0], 0.46, 24)
    a.tube(rubber, [0, y + 0.049, 0], [0, y + 0.051, 0], 0.373, 24)
    for (let i = 0; i < 16; ++i) {
      const x = 0.421 * Math.cos((i * Math.PI) / 8),
        z = 0.421 * Math.sin((i * Math.PI) / 8)
      a.tube(iron, [x, y + 0.045, z], [x, y + 0.066, z], 0.019, 6)
    }
    for (const s of [-1, 1]) {
      a.rail(iron, s * 0.22, y + 0.07, 0.398, 0.125, 0.11, 0.08)
      a.tube(alloy, [s * 0.18, y + 0.092, 0.377], [s * 0.29, y + 0.092, 0.377], 0.036)
    }
    shutters.set(truck, a.build())
  }
  return new T.Mesh(shutters.get(truck), metal)
}

const sparkGeometry = new T.BoxGeometry()
const hot = new T.MeshBasicMaterial({
  color: 0xffcb74,
  blending: T.AdditiveBlending,
  transparent: true,
  opacity: 0.8,
  depthWrite: false,
})
const puffGeometry = new T.PlaneGeometry()
const smoke = new T.MeshBasicMaterial({
  transparent: true,
  map: falloff(1.7),
  opacity: 0.34,
  depthWrite: false,
  side: T.DoubleSide,
})
const pose = new T.Object3D(),
  color = new T.Color(),
  direction = new T.Vector3(),
  cameraAxis = new T.Quaternion()

export function vehicleEffects(root, v, economy) {
  const sparks = new T.InstancedMesh(sparkGeometry, hot, economy ? 4 : 11)
  const plumes = new T.InstancedMesh(puffGeometry, smoke, economy ? 9 : 22)
  for (const mesh of [sparks, plumes]) {
    mesh.visible = false
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(mesh)
  }
  const truck = v.kind === 'truck'
  const lid = v.kind === 'bike' || v.kind === 'ambulance' ? null : hatch(truck)
  if (lid) root.add(lid)
  let rider
  function updateCrew(g, settings) {
    if (!lid) return
    const slot = v.seats[1]
    lid.visible = slot != null
    const needed = slot != null && slot !== g.player.slot
    if (needed && !rider) {
      rider = createActor('player', slot)
      rider.position.y = v.gunHeight - 1.6
      if (economy)
        rider.traverse((part) => {
          part.castShadow = false
          part.receiveShadow = false
        })
      root.add(rider)
    }
    if (!rider) return
    rider.visible = needed
    if (!needed) return
    rider.rotation.y = v.gunnerYaw - v.yaw
    const mate = g.mates?.find((m) => m.slot === slot)
    rider.userData.animate({
      time: g.time,
      y: 0,
      pitch: v.gunnerPitch,
      attack: mate?.attack || 0,
      flashes: settings.flashes,
      hp: mate?.hp ?? 100,
      reload: mate?.reload || 0,
      trauma: mate?.trauma,
    })
  }
  function scatter(age, settings) {
    sparks.visible = Boolean(settings.flashes !== false && v.contact && age >= 0 && age < 0.19)
    if (!sparks.visible) return
    const { x, y, z } = v.contact
    const l = 1 - age / 0.19
    for (let i = 0; i < sparks.count; i++) {
      const a = 2.4 * i + v.id
      direction.set(x * 1.6 + Math.cos(a) * 3, 1.4 + Math.sin(a * 7) * 2, z + Math.sin(a) * 3)
      pose.position.set(x, y - 4.9 * age * age, z).addScaledVector(direction, age)
      pose.scale.set(0.011 * l, 0.011 * l, 0.163 * l)
      pose.rotation.set(Math.sin(a), a, a * 0.73)
      pose.updateMatrix()
      sparks.setMatrixAt(i, pose.matrix)
    }
    sparks.instanceMatrix.needsUpdate = true
  }
  function puff(x, y, z, r, c) {
    if (plumes.count >= plumes.instanceMatrix.count) return
    pose.position.set(x, y, z)
    pose.scale.setScalar(r)
    pose.quaternion.copy(cameraAxis)
    pose.updateMatrix()
    plumes.setMatrixAt(plumes.count, pose.matrix)
    plumes.setColorAt(plumes.count++, color.set(c))
  }
  function vapor(time, camera) {
    const age = time - (v.leak?.at ?? -30)
    const vent = v.leak && age >= 0 && age < 2.1
    const severity = Math.max(v.burn ? 1 : 0, 1 - v.engine / 56)
    const splash = (v.water || 0) * Math.min(1, Math.abs(v.v) / 12)
    plumes.visible = Boolean(severity || splash || vent)
    if (!plumes.visible) return
    cameraAxis.copy(root.quaternion).invert().multiply(camera.quaternion)
    plumes.count = 0
    const count = economy ? 4 : 10
    for (let i = 0; i < count; i++) {
      const t = (time * 0.83 + i / count) % 1
      if (vent) {
        const jet = (time * 2.7 + i / count) % 1
        puff(
          v.leak.x * (1 + jet * 0.64),
          v.leak.y + 0.09 * jet,
          v.leak.z + 0.04 * Math.sin(i),
          (0.07 + jet * 0.19) * (1 - jet) * (1 - age / 2.1),
          0xe2e1cf,
        )
      }
      if (severity) {
        const z = v.burn ? v.length * 0.36 : v.kind === 'bike' ? 0 : -v.length * 0.36
        const x = Math.sin(17 * i + t * 3) * (0.16 + 0.27 * t)
        const h = truck ? 1.26 : 1
        puff(
          x,
          h + t * 1.7,
          z + t * (0.4 + v.v * 0.16),
          severity * (0.5 + 2.6 * t) * (1 - t * t),
          v.engine < 15 ? 0x292a29 : 0x9ca5a3,
        )
      }
      if (splash) {
        const u = (time * 2.9 + i / count) % 1,
          sign = i % 2 ? 1 : -1
        puff(
          sign * (v.radius + u * 0.53),
          0.09 + 0.59 * Math.sin(u * Math.PI),
          v.length * 0.3 + u * v.v * 0.21,
          splash * (1.15 - u) * 1.44,
          0xdbe0df,
        )
      }
    }
    plumes.instanceMatrix.needsUpdate = true
    plumes.instanceColor.needsUpdate = true
  }
  return {
    update(g, settings, camera) {
      updateCrew(g, settings)
      scatter(g.time - v.contact?.at, settings)
      vapor(g.time, camera)
    },
    dispose() {
      rider?.userData.dispose()
      sparks.dispose()
      plumes.dispose()
    },
  }
}
