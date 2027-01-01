import { canSail } from './crossing.mjs'
import { crossingObjects, crossingPose, landingHull } from './crossing-art.mjs'
import { pierRadios, convoy } from './ferry-art.mjs'
import * as T from 'three'
import { batch } from './world-batch.mjs'
import { lofts, finishMetal } from './cabin-finish.mjs'

const ink = 0x171f20,
  rubber = 0x3c4748,
  alloy = 0xb3b4a7,
  olive = 0x656856,
  orange = 0xf05016
const tau = Math.PI * 2

// Descending gangway over the sea wall, with a fendered berth to starboard.
function pontoon(group, textures) {
  const b = batch(group, textures)
  const { box, beam, pipe } = b
  const x = 1.69
  for (let i = 0; i < 5; i++) {
    box(x, 0.025 + i * 0.049, -4.19 - i * 0.27, 2.24, 0.049, 0.27, rubber, 0, 0, 0, 'steel')
    box(x, 0.048 + i * 0.049, -4.07 - i * 0.27, 2.23, 0.023, 0.042, 0xebbf55)
  }
  box(x, 0.151, -5.52, 2.26, 0.19, 0.68, olive)
  for (let i = 0; i < 36; i++) {
    const t = i / 35
    box(x, 0.132 - 1.32 * t, -5.94 - 7.5 * t, 2.19, 0.166, 0.212, 0x948677, 0, -0.174, 0, 'rough')
  }
  box(x, -1.34, -14.53, 5.25, 0.42, 1.95, ink)
  for (let i = 0; i < 9; i++)
    box(x, -1.11, -13.68 - 0.214 * i, 5.24, 0.098, 0.207, 0x968471, 0, 0, 0, 'rough')
  b.wall(x, 0.115, -5.17, 2.23, 0.17, 0, 0xffffff, 'caution', 5)
  for (const s of [-1, 1]) {
    const a = x + s * 1.04
    beam(a, 0.07, -5.64, a, -1.32, -13.7, 0.157, ink, 0.25)
    for (let i = 0; i < 6; i++) pipe(a, 0.74 - i * 0.273, -5.76 - i * 1.58, 0.073, 1.27, alloy)
    for (const dy of [0, 0.5]) {
      beam(a, 1.35 - dy, -5.72, a, -dy, -13.7, 0.081, alloy, 0.081, '', true)
      beam(a, 1.35 - dy, -5.72, a, 1.16 - dy, -4.11, 0.081, alloy, 0.081, '', true)
    }
    pipe(a, 0.61, -4.12, 0.081, 1.18, alloy)
    pipe(a, 1.27, -5.76, 0.18, 0.26, ink)
    pipe(a, 1.47, -5.76, 0.14, 0.15, 0x68ffdc, 'lit')
    for (const z of [-14.14, -15.21]) {
      pipe(x + s * 2.35, -1.46, z, 0.21, 3.06, ink)
      pipe(x + s * 2.35, -0.1, z, 0.23, 0.22, 0xffbb33)
      pipe(x + s * 2.35, 0.04, z, 0.246, 0.054, alloy)
    }
    for (let j = 0; j < 3; j++) {
      const u = x + s * (0.41 + 0.84 * j)
      pipe(u, -1.53, -15.6, 0.38, 0.84, ink)
      pipe(u, -1.22, -15.6, 0.39, 0.082, orange)
    }
  }
  // Lifebuoy and grab line slung from the right-hand post.
  const buoy = lofts(group, null, 0x35312d)
  const ring = (u, v, r = 0.083) => {
    const a = u * tau,
      diameter = 0.366 + r * Math.cos(v * tau)
    return [x + 1.07 + diameter * Math.cos(a), 0.799 + diameter * Math.sin(a), -5.56 + r * Math.sin(v * tau)]
  }
  buoy.surface(36, 9, ring, orange)
  for (let i = 0; i < 4; i++)
    buoy.surface(3, 9, (u, v) => ring(0.25 * i + 0.052 * (u - 0.5), v, 0.088), 0xfff1d3)
  buoy.flush()
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8,
      b = a + tau / 8
    const handle = (t) => [x + 1.07 + 0.506 * Math.cos(t), 0.799 + 0.506 * Math.sin(t), -5.55]
    beam(...handle(a), ...handle(b), 0.025, alloy)
    beam(...handle(a), ...ring(a / tau, 0), 0.021, alloy)
  }
  b.flush()
}

// A deep V hull carrying segmented air chambers, twin outboards and a
// sheltered helm. Local +Z points towards the bow. Y=0 is the waterline.
function launch(group, textures) {
  const b = batch(group, textures)
  const { box, beam, pipe } = b
  const skin = lofts(group, null, 0x454947)
  const rod = (a, d, r, color) => beam(...a, ...d, r, color, r, '', true)
  function oval(x, y, z, w, h, d, color) {
    skin.surface(
      12,
      7,
      (u, v) => {
        const t = (v - 0.5) * Math.PI
        return [
          x + w * Math.cos(u * tau) * Math.cos(t),
          y + h * Math.sin(t),
          z + d * Math.sin(u * tau) * Math.cos(t),
        ]
      },
      color,
    )
  }
  function body(t) {
    const prow = Math.max(0, (t - 0.59) / 0.41)
    const w = 1.48 * Math.sqrt(Math.max(0, 1 - prow ** 2.67))
    return [w, 0.47 + 0.51 * prow ** 2, -4.39 + 9.45 * t]
  }
  for (const s of [-1, 1]) {
    function tube(t, a, extra = 0) {
      const [x, y, z] = body(t)
      const r = 0.413 + extra
      const angle = t === 1 ? Math.PI / 2 : Math.atan2(x - body(Math.min(1, t + 0.001))[0], 0.00945)
      return [
        s * (x + Math.cos(angle) * r * Math.cos(a)),
        y + r * Math.sin(a),
        z + Math.sin(angle) * r * Math.cos(a),
      ]
    }
    skin.surface(54, 18, (u, v) => tube(1 - (1 - u) ** 1.5, v * tau), rubber)
    skin.surface(18, 3, (u, v) => tube(0, u * tau, -0.413 * v), ink)
    skin.surface(54, 2, (u, v) => tube(1 - (1 - u) ** 1.5, (v - 0.5) * 0.29, 0.018), ink)
    skin.surface(54, 1, (u, v) => tube(1 - (1 - u) ** 1.5, 0.25 + 0.087 * v, 0.008), orange)
    skin.surface(
      40,
      5,
      (u, v) => {
        const [x, y, z] = body(u)
        return [s * x * (1 - v ** 2), y - v * (1.12 - 0.68 * u ** 4), z]
      },
      ink,
    )
    skin.surface(
      40,
      1,
      (u, v) => {
        const [x, y, z] = body(u)
        return [s * x * v, y + 0.083, z]
      },
      olive,
    )
    for (let j = 0; j < 8; j++) {
      const t = 0.015 + j * 0.12
      skin.surface(2, 18, (u, v) => tube(t + 0.008 * u, v * tau, 0.016), j === 1 || j === 6 ? orange : ink)
      if (j === 7) break
      const cleat = (t) => tube(t, 0.85, 0.042)
      const grip = cleat(t)
      oval(...grip, 0.073, 0.064, 0.148, ink)
      const midpoint = cleat(t + 0.06)
      midpoint[0] += 0.095 * s
      midpoint[1] -= 0.163
      rod(grip, midpoint, 0.039, 0xb4a584)
      rod(midpoint, cleat(t + 0.12), 0.039, 0xb4a584)
    }
    // Cowling, drive shaft, tilt bracket and trim stripes.
    const x = s * 0.72
    box(x, 0.32, -4.64, 0.51, 0.69, 1.01, ink)
    oval(x, 0.69, -5.03, 0.46, 0.66, 0.55, 0x263031)
    box(x, 0.71, -5.04, 0.83, 0.68, 0.97, ink)
    for (const y of [0.68, 0.76]) box(x, y, -5.04, 0.844, 0.041, 0.979, alloy)
    for (let i = 0; i < 6; i++) box(x, 0.821 + i * 0.043, -5.544, 0.53, 0.024, 0.044, ink)
    pipe(x, -0.004, -5.06, 0.39, 1.29, ink)
    // Raised foredeck guard and folded rescue litter.
    let prev
    for (let j = 0; j <= 12; j++) {
      const t = 0.672 + 0.328 * Math.sin((j * Math.PI) / 24)
      const p = body(t)
      p[0] *= 0.82 * s
      p[1] += 0.76
      if (prev) rod(prev, p, 0.057, alloy)
      if (j % 4 === 0) pipe(p[0], p[1] - 0.36, p[2], 0.053, 0.72, alloy)
      prev = p
    }
    box(0.87 * s, 0.79, -2.16, 0.41, 0.42, 2.16, olive)
    oval(0.87 * s, 1.04, -2.16, 0.224, 0.117, 1.14, ink)
    for (const z of [-1.4, -2.85]) box(0.87 * s, 1.04, z, 0.458, 0.27, 0.11, orange)
    for (const z of [-0.84, 1.63]) rod([s * 0.76, 0.54, z], [s * 0.89, 3.06, z - 0.19], 0.083, alloy)
    rod([s * 0.81, 1.39, -0.91], [s * 0.88, 2.89, 0.71], 0.066, alloy)
    box(s * 0.95, 3.13, 0.22, 0.11, 0.096, 2.73, orange)
    box(s * 0.97, 3.18, 1.32, 0.12, 0.128, 0.26, s > 0 ? 0xff3411 : 0x28ff97, 0, 0, 0, 'lit')
    box(s * 0.97, 2.95, 0.191, 0.054, 0.299, 1.934, ink)
    b.label(s * 1.005, 2.95, 0.191, 1.81, (s * Math.PI) / 2, 0)
    pipe(s * 0.71, 3.88, -0.75, 0.033, 1.53, ink)
    pipe(s * 0.71, 3.41, -0.75, 0.074, 0.46, alloy)
  }
  box(0, 0.29, -4.23, 2.94, 0.76, 0.14, ink)
  box(0, 1.04, 1.11, 1.36, 1.06, 1.22, olive)
  box(0, 1.57, 1.11, 1.49, 0.12, 1.32, ink)
  const glass = new T.Mesh(
    new T.BoxGeometry(1.48, 0.93, 0.046),
    new T.MeshPhongMaterial({
      transparent: true,
      opacity: 0.61,
      color: 0x52727d,
      specular: 0xf8ece3,
      shininess: 73,
    }),
  )
  glass.position.set(0, 2.09, 1.54)
  glass.rotation.x = -0.24
  group.add(glass)
  box(0, 2.55, 1.43, 1.6, 0.057, 0.065, alloy)
  box(0, 3.04, 0.22, 2.06, 0.123, 2.86, olive)
  pipe(0, 3.27, 0.13, 0.23, 0.43, ink)
  pipe(0, 3.54, 0.13, 0.77, 0.253, alloy)
  pipe(0, 3.68, 0.13, 0.66, 0.064, 0xe1dfd3)
  pipe(0, 3.87, 0.13, 0.17, 0.36, ink)
  pipe(0, 4.1, 0.13, 0.16, 0.183, 0xff9b0a, 'lit')
  b.label(0, 1.2, 1.733, 1.26, 0, 0)
  // Coxswain in immersion suit, PFD and visor, hands on the helm.
  oval(0, 1.61, -0.18, 0.284, 0.45, 0.211, orange)
  oval(0, 2.17, -0.08, 0.165, 0.229, 0.184, ink)
  oval(0, 2.29, -0.09, 0.194, 0.17, 0.215, olive)
  oval(0, 2.2, 0.056, 0.182, 0.094, 0.087, 0x344c55)
  for (const s of [-1, 1]) {
    rod([s * 0.161, 0.56, -0.1], [s * 0.115, 1.33, -0.25], 0.213, ink)
    rod([s * 0.24, 1.81, -0.14], [s * 0.34, 1.49, 0.08], 0.166, ink)
    rod([s * 0.34, 1.49, 0.08], [s * 0.23, 1.58, 0.467], 0.151, ink)
    box(s * 0.176, 1.79, -0.014, 0.078, 0.099, 0.063, alloy)
  }
  b.flush()
  finishMetal(group, textures)
  skin.flush()
}

// Keep the wake level while the launch pitches and rolls. The two bow waves
// peel off along the hull, with a narrower turbulent trail from the screws.
function wake() {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock: { value: 0 }, speed: { value: 1 } },
    vertexShader: `
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float clock,speed;
      varying vec2 coord;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),
                   mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
      }
      void main(){
        float x=abs(coord.x-.5)*18.;
        float d=coord.y*28.;
        vec2 p=vec2(coord.x*55.,(d-clock*4.)*2.);
        float n=noise(p)*.6+noise(p*2.81)*.4;
        float crest=abs(x-.18-d*.295+n*.65);
        float bow=1.-smoothstep(.06,.68+.051*d,crest);
        float churn=(1.-smoothstep(.55,1.8+.08*d,x))*smoothstep(8.,11.,d);
        float fade=smoothstep(.22,1.74,d)*(1.-smoothstep(9.,27.,d));
        float foam=fade*max(bow,churn)*smoothstep(.17,.79,n)*speed;
        float contact=length(vec2(x*.36,(d-4.9)*.148))+.15*n;
        float shade=.74*(1.-smoothstep(.46,1.15,contact))*smoothstep(0.,1.15,d);
        vec3 color=mix(vec3(.002,.012,.02),vec3(.76,.94,.96),foam/(max(.001,foam+shade)));
        gl_FragColor=vec4(color,min(1.,foam+shade));
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(new T.PlaneGeometry(18, 28).rotateX(-Math.PI / 2).translate(0, 0.03, -9.6), mat)
  return mesh
}

// The Seine dock faces south, the port dock faces north.
export function rescueBoat(city, textures, exit, bank = 1) {
  const pier = new T.Group(),
    waterline = new T.Group(),
    boat = new T.Group()
  pier.position.set(exit.x, 0, exit.z)
  if (bank < 0) pier.rotation.y = Math.PI
  pontoon(pier, textures)
  launch(boat, textures)
  const trail = wake()
  waterline.add(trail, boat)
  city.add(pier, waterline)
  const beacon = new T.Sprite(
    new T.SpriteMaterial({
      map: textures.flare,
      color: 0xff9b15,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  beacon.position.set(0, 4.16, 0.13)
  beacon.scale.setScalar(3.2)
  boat.add(beacon)
  waterline.visible = false
  let posts, sail, crossing
  return (time, extraction, game) => {
    const landing = bank > 0 && landingHull(game)
    if (bank > 0 && (landing || game?.crossing || canSail(game))) crossing ??= crossingObjects(city, boat, textures)
    // V et l'évacuation B partagent l'emplacement de la passerelle.
    pier.visible = !crossing?.(game, time)
    if (bank > 0 && game?.crossing) return crossingPose(game.crossing, time, waterline, boat, trail, beacon)
    if (landing) return crossingPose(landing, time, waterline, boat, trail, beacon)
    if (bank > 0 && canSail(game) && game.player.z < -17 && Math.abs(game.player.x) < 70) {
      return crossingPose({ x: 0, z: -98, yaw: 0, speed: 0, turn: 0 }, time, waterline, boat, trail, beacon)
    }
    if (bank > 0 && game?.duel?.ferry) posts ??= pierRadios(city, textures)
    posts?.(game)
    const film = game?.ferryFilm
    if (bank > 0 && film) sail ??= convoy(city, waterline, boat, trail, exit, wake)
    if (sail) {
      sail(time, film)
      if (film) {
        beacon.material.opacity = 0.13 + 0.87 * Math.max(0, Math.cos(time * 9.2)) ** 16
        return
      }
    }
    waterline.visible = bank < 0 ? !!extraction : extraction?.exit?.kind === 'boat'
    if (!waterline.visible) return
    const a = (1 - T.MathUtils.clamp(extraction.progress ?? 0, 0, 1)) ** 1.65
    // Tangent of the curved approach, finishing parallel to the quay.
    waterline.position.set(exit.x - 0.48 * bank + 32 * a, -2, exit.z - bank * (18.2 + 54 * a * a))
    waterline.rotation.y = Math.atan2(-32, 108 * bank * a)
    const speed = Math.min(1, 2.5 * Math.sqrt(a))
    boat.position.y = 0.069 * Math.sin(2.83 * time) + 0.115 * speed
    boat.rotation.set(
      0.024 * Math.cos(time * 2.8) - 0.052 * speed,
      0,
      0.043 * Math.sin(time * 1.93) - 0.079 * speed,
    )
    trail.material.uniforms.clock.value = time
    trail.material.uniforms.speed.value = speed
    beacon.material.opacity = 0.13 + 0.87 * Math.max(0, Math.cos(time * 9.2)) ** 16
  }
}
