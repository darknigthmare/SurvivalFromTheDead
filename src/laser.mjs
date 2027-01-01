import { shoulder } from './lean.mjs'
import { eyeLine } from './stance.mjs'
import { paperRay, target } from './range-trial.mjs'
import * as T from 'three'
import { traceShot } from './simulation.mjs'
import { clear } from './sim-space.mjs'
import { grade } from './alps-layout.mjs'
import { alpineSight } from './alps.mjs'
import { tactical } from './tactical.mjs'

const sectors = new Set(['ground', 'tokyo', 'earth', 'paris', 'alps', 'bunker', 'metro', 'heights'])
export function laserEnabled(g, spec, active) {
  const p = g.player
  return !!(
    active &&
    spec.laser &&
    !p.laserOff &&
    !p.haul &&
    !p.stoppage &&
    (sectors.has(g.phase) || (g.phase === 'refuge' && g.range && !g.watch)) &&
    !g.outcome &&
    g.mode !== 'hardcore' &&
    !g.turned &&
    !g.vehicle &&
    p.hp > 0 &&
    !p.down &&
    !p.carryPose &&
    !p.reload &&
    !p.melee &&
    !(p.sprint > 0.2)
  )
}

export function laserColour(spec, settings) {
  if (!settings.palette || settings.palette === 'default') return spec.laser
  const { danger, mint, ally } = tactical(settings.palette)
  return spec.device === 6 ? ally : spec.device === 2 ? mint : danger
}

function visible(g, a, b) {
  return g.phase === 'alps'
    ? b.y > grade(b.z) && alpineSight(g, a, b, a.y, b.y)
    : b.y > 0 && clear(a, b, a.y, b.y, 0, g)
}

// The game already exposes the collision test for each sector. Reuse it
// without raycasting meshes, including stairs, glass and dynamic openings.
// Only bisect blocked paths. 15 steps resolve a 95 m ray to 3 mm in XZ.
function clip(g, a, b) {
  if (g.phase === 'refuge') return false
  if (visible(g, a, b)) return false
  let lo = 0,
    hi = 1
  const v = new T.Vector3()
  for (let i = 0; i < 15; i++) {
    const t = (lo + hi) * 0.5
    v.lerpVectors(a, b, t)
    if (visible(g, a, v)) lo = t
    else hi = t
  }
  b.lerp(a, 1 - lo)
  return true
}

export function laserCast(g, spec) {
  const p = shoulder(g.player)
  const yaw = p.yaw + (p.survival?.yaw || 0)
  const pitch = p.pitch + (p.survival?.pitch || 0)
  const eye = new T.Vector3(p.x, p.y + eyeLine(p), p.z)
  if (g.phase === 'refuge') {
    // The stand only lights up a paper card through the open firing port.
    const pt = paperRay(g, yaw, pitch, spec.range)
    const impact = eye.clone()
    if (pt) {
      const card = target(pt.lane, g.time, true)
      impact.set(card.x + pt.x, card.y + pt.y, card.z)
    }
    return { eye, impact, solid: !!pt }
  }
  const contact = traceShot(g, yaw, pitch, spec)
  const impact = contact
    ? new T.Vector3().copy(contact.impact)
    : new T.Vector3(-Math.sin(yaw), Math.tan(pitch), -Math.cos(yaw)).multiplyScalar(spec.range).add(eye)
  // Shots report an actor's centre plane. Put the glow on the visible
  // side of that volume or the depth buffer would hide it inside the body.
  if (contact?.hit) {
    const skin = contact.hit.radius * (contact.headshot ? 0.8 : 1)
    impact.lerp(eye, Math.min(0.6, skin / Math.max(0.001, eye.distanceTo(impact))))
  }
  const clipped = clip(g, eye, impact)
  return { eye, impact, solid: clipped || !!contact }
}

// One depth-tested segment and a luminous point, batched independently
// of the weapon, so scenery always masks both. No GPU readback or light.
export function laserRig(scene) {
  const lineGeo = new T.BufferGeometry()
  const endpoints = new T.BufferAttribute(new Float32Array(6), 3).setUsage(T.DynamicDrawUsage)
  lineGeo.setAttribute('position', endpoints)
  const beam = new T.Line(
    lineGeo,
    new T.LineBasicMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    }),
  )
  const uniforms = { tint: { value: beam.material.color }, diameter: { value: 22 } }
  const spotGeo = new T.BufferGeometry()
  spotGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(3), 3))
  const spot = new T.Points(
    spotGeo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `
      uniform float diameter;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=diameter;
      }`,
      fragmentShader: `
      uniform vec3 tint;
      void main(){
        float r=2.*length(gl_PointCoord-.5);
        float centre=1.-smoothstep(.04,.16,r);
        float core=1.-smoothstep(.19,.28,r);
        float rim=1.-smoothstep(.29,.40,r);
        float halo=.43*(1.-smoothstep(.25,1.,r));
        vec3 rgb=mix(tint,vec3(.012),rim-core);
        gl_FragColor=vec4(mix(rgb,vec3(1.),centre*.9),max(rim,halo));
        #include <colorspace_fragment>
      }`,
    }),
  )
  beam.frustumCulled = spot.frustumCulled = false
  beam.renderOrder = 8
  spot.renderOrder = 9
  scene.add(beam, spot)
  function hide() {
    beam.visible = spot.visible = false
  }
  hide()
  const origin = new T.Vector3()
  return {
    beam,
    spot,
    hide,
    update(g, gun, camera, fpsCamera, scale, settings) {
      const spec = gun?.userData.spec
      if (!gun?.userData.laserSocket) {
        hide()
        return
      }
      const { eye, impact, solid } = laserCast(g, spec)
      gun.localToWorld(origin.fromArray(gun.userData.laserSocket))
      if (fpsCamera) {
        // The view model is drawn with a different FOV. Keep its emitter
        // fixed to the device on screen under zoom, sway and recoil.
        const ratio = fpsCamera.projectionMatrix.elements[5] / camera.projectionMatrix.elements[5]
        origin.x *= ratio
        origin.y *= ratio
        origin.applyQuaternion(camera.quaternion).add(camera.position)
      }
      const distance = impact.distanceTo(eye)
      // At arm's length the cosmetic FPS model can overlap a wall. Move
      // the emitter back on the same screen ray before tracing the rail.
      if (origin.distanceTo(eye) > distance * 0.86)
        origin.lerp(eye, 1 - (distance * 0.86) / origin.distanceTo(eye))
      clip(g, eye, origin)
      const obstructed = clip(g, origin, impact)
      // Keep the point in front of coplanar faces at long range.
      const offset = Math.min(0.045, 0.012 + distance * distance * 0.000003)
      spot.position
        .copy(impact)
        .lerp(origin, Math.min(0.2, offset / Math.max(0.001, impact.distanceTo(origin))))
      beam.material.color.set(laserColour(spec, settings))
      beam.material.opacity = (solid || obstructed ? 0.23 : 0.105) * (1 - 0.4 * g.player.aim)
      uniforms.diameter.value = Math.max(13, (settings.contrast ? 31 : 24) * scale)
      endpoints.setXYZ(0, origin.x, origin.y, origin.z)
      endpoints.setXYZ(1, spot.position.x, spot.position.y, spot.position.z)
      endpoints.needsUpdate = true
      beam.visible = distance > 0.08
      spot.visible = beam.visible && (solid || obstructed)
      return spot.visible ? impact : undefined
    },
  }
}
