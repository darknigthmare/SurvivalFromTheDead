import { renderParking, parkingPaint } from './earth-motorpool.mjs'
import { prepareEvac } from './evac-art.mjs'
import { ambulanceShell, ambulanceEquipment } from './ambulance-art.mjs'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { shadow } from './models-geometry.mjs'
import { interior, luggage } from './vehicle-interior.mjs'
import { vehicleEffects } from './vehicle-effects.mjs'
import { vehiclePose } from './vehicle-smoothing.mjs'
import { clear, clamp, distance } from './sim-space.mjs'
import { forgeMaterial, maker, shape } from './forge-stock.mjs'

const source = new URL('./art/fleet.glb', import.meta.url).href
let cache, loading
export async function prepareFleet() {
  loading ??= new GLTFLoader().loadAsync(source)
  try {
    const [fleet] = await Promise.all([loading, prepareEvac()])
    cache = fleet.scene
  } catch (error) {
    loading = null
    throw error
  }
}
// Une seule matière par coque, avec peinture éraflée à l'endroit touché,
// noircissement du capot, coulure à l'arrière et feux stop.
function coachwork(body, economy, kind) {
  const panes = { value: 0 },
    van = kind === 'ambulance'
  const windowShader = `
  float px=panelPos.x, pz=panelPos.z;
  float pane=abs(px)>.66 && abs(pz-.55)<1.40 ?
    step(.0,px)+2.*step(.47,pz):4.+step(.0,pz);
  bool broken=mod(floor(shattered/exp2(pane)),2.)>.5;
  float shard=fract(sin(dot(floor(panelPos.xz*53.),vec2(23.01,7.83)))*591.42);
  bool belt=panelPos.y>${van ? '1.27' : '1.01'} && panelPos.y<${van ? '1.96' : '1.41'};
  if(broken && belt && ${van ? 'pz<-.72' : 'true'} && (abs(px)>.59 || abs(pz-.64)>1.02)) {
    if(panelPos.y>${van ? '1.3' : '1.04'}+shard*.078) discard;
    diffuseColor.rgb=vec3(.39,.61,.66);
  }
  `
  const scar = new T.Vector4(0, 0, 0, 0),
    parts = new T.Vector4(0, 0, 0, 0)
  body.side = T.FrontSide
  body.envMapIntensity = 1.6
  body.customProgramCacheKey = () => 'vehicle19' + kind + economy
  body.onBeforeCompile = (shader) => {
    shader.uniforms.shattered = panes
    shader.uniforms.panelDamage = { value: parts }
    shader.uniforms.panelHit = { value: scar }
    const declarations =
      'uniform float shattered; varying vec3 panelPos; uniform vec4 panelHit; uniform vec4 panelDamage;\n'
    shader.vertexShader =
      declarations +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
     panelPos=position;
     float dent=1.-smoothstep(.0,.44,distance(position,panelHit.xyz));
     transformed-=normal*dent*panelHit.w*.088;`,
      )
    shader.fragmentShader =
      declarations +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
     ${windowShader}
     vec3 cell=floor(panelPos*vec3(240.,160.,190.));
     float seed=fract(sin(dot(mod(cell,71.),vec3(4.241,13.07,5.51)))*2241.274);
     float dirt=1.-smoothstep(.05,.71,panelPos.y+seed*.26);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.076,.047),dirt*.62);
     diffuseColor.rgb*=.94+seed*.12;
     float burn=smoothstep(.72,1.81,-panelPos.z+seed*.25)*panelDamage.x;
     float oil=smoothstep(1.33,2.,panelPos.z)*panelDamage.y*(1.-smoothstep(.46,.93,panelPos.y));
     diffuseColor.rgb*=1.-.85*max(burn,oil);
     float mark=distance(panelPos,panelHit.xyz);
     float edge=1.-smoothstep(.06,.23,mark+seed*.077);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18+.21*seed)*smoothstep(.013,.065,mark),panelHit.w*edge);
     float tail=step(2.139,panelPos.z)*step(abs(abs(panelPos.x)-.738),.128)*step(abs(panelPos.y-.791),.106);
     float bikeLamp=panelDamage.w*step(.74,panelPos.z)*step(abs(panelPos.y-.94),.055);
     totalEmissiveRadiance+=vec3(2.2,.045,.009)*max(tail,bikeLamp)*panelDamage.z;`,
      )
  }
  return (v, scale) => {
    body.color.setScalar(0.54 + 0.006 * v.hp)
    panes.value = v.panes || 0
    if (v.parked) body.color.multiply(new T.Color(parkingPaint[v.paint]))
    if (v.contact && !v.contact.friendly) {
      const { x, y, z } = v.contact
      scar.set(x / scale.x, y / scale.y, z / scale.z, Math.min(1, 0.34 + (100 - v.hp) * 0.016))
    } else scar.w = 0
    parts.set(
      1 - v.engine / 100,
      1 - v.tank / 100,
      v.braking ? 1 : v.seats[0] != null ? 0.14 : 0,
      v.kind === 'bike' ? 1 : 0,
    )
  }
}

function poseFor(g, v) {
  // Pour le tireur la visée reste strictement alignée sur l'origine de tir.
  return g.vehicle === v && g.player.role === 'gunner' ? v : vehiclePose(v)
}

export function instantiateVehicle(v, economy, source = cache) {
  const root = new T.Group()
  const shell = v.kind === 'ambulance' ? ambulanceShell() : source.getObjectByName(v.kind).clone()
  const body = (shell.material = shell.material.clone())
  const paint = coachwork(body, economy, v.kind)
  shell.traverse((part) => {
    part.castShadow = !economy
    part.receiveShadow = true
  })
  // Le pneu tourne à l'intérieur d'un pivot vertical. Une roue crevée
  // reste écrasée sur l'asphalte pendant la rotation.
  const axles = shell.children.slice().map((wheel) => {
    const front = wheel.name.includes('Front')
    const pivot = new T.Group()
    pivot.position.copy(wheel.position)
    const height = wheel.position.y
    const index = (front ? 0 : v.kind === 'bike' ? 1 : 2) + Number(wheel.position.x > 0)
    wheel.position.set(0, 0, 0)
    pivot.add(wheel)
    shell.add(pivot)
    return { pivot, wheel, index, height, front }
  })
  root.add(shell, shadow(v.radius * 3, v.length * 1.3))
  const clinic = v.clinic ? ambulanceEquipment(shell, v) : null
  const effects = vehicleEffects(root, v, economy)
  const boot = v.parked ? null : luggage(root, v)
  root.userData.dispose = () => {
    clinic?.dispose()
    effects.dispose()
    boot?.dispose()
    body.dispose()
  }
  root.userData.update = (g, settings, camera) => {
    const pose = poseFor(g, v)
    const bike = v.kind === 'bike'
    root.position.set(pose.x, 0, pose.z)
    root.rotation.set(0, pose.yaw, bike ? -v.turning * clamp(v.v / 36, -0.22, 0.22) : 0, 'YXZ')
    if (v.parked) {
      root.position.y = v.y + 0.048
      root.rotation.x = Math.atan(v.slope)
      root.rotation.z = Math.atan(v.bank)
    }
    for (const { pivot, wheel, index, height, front } of axles) {
      const pressure = 0.68 + 0.0032 * v.wheels[index]
      pivot.position.y = height * pressure
      pivot.scale.y = pressure
      pivot.rotation.y = front ? -v.turning * 0.39 : 0
      wheel.rotation.x = -pose.spin
    }
    const age = v.contact ? g.time - v.contact.at : 1
    const bounce =
      settings.motion !== false && age <= 0.38 ? Math.sin(31 * age) * Math.exp(-age * 10) * 0.047 : 0
    shell.rotation.x = bounce + (v.braking ? 0.018 * clamp(v.v / 6, -1, 1) : 0)
    shell.rotation.z = bike
      ? 0
      : (v.wheels[1] - v.wheels[0]) * 0.00048 + v.turning * clamp(v.v * 0.0016, -0.035, 0.035)
    paint(v, shell.scale)
    clinic?.update(g, settings)
    effects.update(g, settings, camera)
    boot?.update(g)
  }
  return root
}

// Véhicule du catalogue une fois touché : même forme, mais bosselée, noircie,
// vitres brisées et affaissée sur ses pneus crevés.
export function forgedCasualty(v, economy) {
  const root = new T.Group()
  const material = forgeMaterial(economy, true)
  const { key, make } = maker('vehicle', v.model)
  const shell = new T.Mesh(shape(key, make, !economy), material)
  shell.receiveShadow = true
  root.add(shell, shadow(v.radius * 3, v.length * 1.3))
  const effects = vehicleEffects(root, v, economy)
  const { scorch, panes, hit, paint } = material.userData
  paint.value.setHex(v.tint)
  root.userData.dispose = () => {
    effects.dispose()
    material.dispose()
  }
  root.userData.update = (g, settings, camera) => {
    root.position.set(v.x, v.y + 0.02, v.z)
    root.rotation.set(Math.atan(v.slope), v.yaw, Math.atan(v.bank), 'YXZ')
    const flat = (i) => 1 - v.wheels[i] / 100
    const age = v.contact ? g.time - v.contact.at : 1
    const bounce =
      settings.motion !== false && age <= 0.38 ? Math.sin(31 * age) * Math.exp(-age * 10) * 0.03 : 0
    shell.position.y = (-0.1 * (flat(0) + flat(1) + flat(2) + flat(3))) / 4
    shell.rotation.x = bounce + ((flat(2) + flat(3) - flat(0) - flat(1)) * 0.1) / v.length
    shell.rotation.z = ((flat(0) + flat(2) - flat(1) - flat(3)) * 0.05) / v.radius
    scorch.value.set(v.wreck ? 1 : 0, 1 - v.engine / 100, 1 - v.tank / 100, v.length / 2)
    panes.value = v.panes || 0
    if (v.contact) hit.value.set(v.contact.x, v.contact.y, v.contact.z, Math.min(1, 0.34 + (100 - v.hp) * 0.016))
    effects.update(g, settings, camera)
  }
  return root
}

// Véhicule du catalogue que l'on conduit : la caisse, puis chaque roue sur son
// propre moyeu, découpée dans la même forme sans copier un sommet.
function rideModel(v, economy) {
  const root = new T.Group()
  const material = forgeMaterial(economy, true)
  // Faces arrière dans l'ombre portée : le pare-brise ne s'ombre pas lui-même.
  material.shadowSide = T.BackSide
  const { key, make } = maker('vehicle', v.model)
  const whole = shape(key, make, !economy)
  const { hubs } = whole.userData
  const faces = whole.index.array
  const piece = (ranges) => {
    const g = new T.BufferGeometry()
    for (const [name, a] of Object.entries(whole.attributes)) g.setAttribute(name, a)
    g.setIndex(ranges.flatMap(([a, b]) => Array.from(faces.subarray(a, b))))
    g.boundingSphere = (whole.boundingSphere ?? (whole.computeBoundingSphere(), whole.boundingSphere)).clone()
    return g
  }
  const shell = new T.Group()
  const cuts = hubs.slice().sort((a, b) => a.start - b.start)
  const rest = []
  let from = 0
  for (const h of cuts) {
    rest.push([from, h.start])
    from = h.end
  }
  rest.push([from, faces.length])
  const body = new T.Mesh(piece(rest), material)
  shell.add(body)
  const wheels = cuts.map((h) => {
    const pivot = new T.Group(), mesh = new T.Mesh(piece([[h.start, h.end]]), material)
    pivot.position.set(h.x, h.y, h.z)
    mesh.position.set(-h.x, -h.y, -h.z)
    const axle = new T.Group()
    axle.add(mesh)
    pivot.add(axle)
    root.add(pivot)
    return { pivot, axle, ...h, index: v.kind === 'bike' ? +(h.z > 0) : (h.z > 0 ? 2 : 0) + +(h.x > 0) }
  })
  root.add(shell, shadow(v.radius * 3, v.length * 1.3))
  root.traverse((m) => {
    if (m.isMesh && m.material === material) m.castShadow = m.receiveShadow = !economy
  })
  const effects = vehicleEffects(root, v, economy)
  const { scorch, panes, hit, paint } = material.userData
  paint.value.setHex(v.tint)
  root.userData.dispose = () => {
    effects.dispose()
    body.geometry.dispose()
    for (const w of wheels) w.axle.children[0].geometry.dispose()
    material.dispose()
  }
  root.userData.update = (g, settings, camera) => {
    const bike = v.kind === 'bike'
    root.position.set(v.x, v.y + 0.02, v.z)
    // À l'arrêt, la moto repose sur sa béquille.
    const lean = bike ? (v.seats[0] == null ? 0.1 : -v.turning * clamp(v.v / 36, -0.22, 0.22)) : 0
    root.rotation.set(Math.atan(v.slope), v.yaw, lean, 'YXZ')
    for (const w of wheels) {
      const flat = 1 - v.wheels[w.index] / 100
      w.pivot.position.y = w.y * (1 - 0.3 * flat)
      w.pivot.scale.y = 1 - 0.3 * flat
      w.pivot.rotation.y = w.z < 0 && !bike ? -v.turning * 0.39 : 0
      w.axle.rotation.x = -v.travel / w.r || 0
    }
    const age = v.contact ? g.time - v.contact.at : 1
    const bounce = settings.motion !== false && age <= 0.38 ? Math.sin(31 * age) * Math.exp(-age * 10) * 0.03 : 0
    shell.rotation.x = bounce + (v.braking && !bike ? 0.014 * clamp(v.v / 6, -1, 1) : 0)
    shell.rotation.z = bike ? 0 : v.turning * clamp(v.v * 0.0016, -0.03, 0.03)
    scorch.value.set(v.wreck ? 1 : 0, 1 - v.engine / 100, 1 - v.tank / 100, v.length / 2)
    panes.value = v.panes || 0
    if (v.contact) hit.value.set(v.contact.x, v.contact.y, v.contact.z, Math.min(1, 0.34 + (100 - v.hp) * 0.016))
    effects.update(g, settings, camera)
  }
  return root
}
function renderRides(client, g, active) {
  for (const v of g.vehicles ?? []) {
    if (!v.ride || (v !== g.vehicle && distance(g.player, v) > (client.economy ? 70 : 120))) continue
    active.add(v)
    let obj = client.models.get(v)
    if (!obj) {
      obj = rideModel(v, client.economy)
      client.scene.add(obj)
      client.models.set(v, obj)
    }
    obj.visible = !(g.vehicle === v && interior(g, client.settings))
    obj.userData.update(g, client.settings, client.camera)
  }
}

export function renderFleet(client, g, active) {
  if (cache && g.phase === 'earth') {
    if (g.manhattan && g.manhattan.room !== 'street') return
    renderParking(client, g, active)
    renderRides(client, g, active)
    if (!g.earth?.damage) return
    for (const v of Object.values(g.earth.damage)) {
      if (distance(g.player, v) > (client.economy ? 83 : 135)) continue
      const anchor = g.baseSpace?.parking?.cars[v.id]
      if (!anchor) continue
      active.add(anchor)
      let obj = client.models.get(anchor)
      if (!obj) {
        const copy = { ...v }
        // Les vieilles sauvegardes ignorent le modèle : l'ancre le connaît.
        for (const k of ['model', 'tint', 'l', 'w', 'h', 'fit']) copy[k] = anchor[k]
        copy.length = anchor.l * 2
        copy.radius = anchor.w
        obj = forgedCasualty(copy, client.economy)
        obj.userData.parked = copy
        client.scene.add(obj)
        client.models.set(anchor, obj)
      } else Object.assign(obj.userData.parked, v)
      obj.userData.update(g, client.settings, client.camera)
    }
    return
  }
  if (!cache || (g.phase !== 'ground' && g.phase !== 'heights')) return
  for (const v of g.vehicles || []) {
    if (v !== g.vehicle && distance(g.player, v) > (client.economy ? 52 : 85)) continue
    active.add(v)
    let obj = client.models.get(v)
    if (!obj) {
      obj = instantiateVehicle(v, client.economy)
      client.scene.add(obj)
      client.models.set(v, obj)
    }
    obj.visible = !(g.vehicle === v && interior(g, client.settings))
    obj.userData.update(g, client.settings, client.camera)
  }
}

export function chaseCamera(g, camera) {
  const v = g.vehicle,
    p = g.player
  if (p.role === 'gunner') {
    camera.position.set(v.x, v.gunHeight, v.z)
    camera.rotation.set(p.pitch, p.yaw, 0, 'YXZ')
    return
  }
  const observer = p.role === 'passenger' || p.role === 'patient'
  const pose = poseFor(g, v)
  const yaw = observer ? p.yaw : pose.yaw
  const s = Math.sin(yaw),
    c = Math.cos(yaw)
  const base = v.y ?? 0
  const roof = base + (v.clinic ? 2.98 : v.kind === 'truck' ? 2.86 : v.ride && v.kind !== 'bike' ? 2.2 : 1.88)
  const dist = v.kind === 'bike' ? 4.2 : v.clinic ? 8.6 : v.kind === 'truck' ? 7.8 : 6.4
  const slope = observer ? clamp(0.24 - p.pitch * 0.8, 0.08, 1.15) : 0.36
  let d = dist
  while (d > 0.5 && !clear(pose, { x: pose.x + s * d, z: pose.z + c * d }, roof, roof + slope * d, 0.21, g))
    d -= 0.4
  camera.position.set(pose.x + s * d, roof + slope * d, pose.z + c * d)
  camera.lookAt(pose.x - s * 3.2, roof - 0.18, pose.z - c * 3.2)
}

export function parkedModel(name) {
  return cache?.getObjectByName(name)?.clone()
}
