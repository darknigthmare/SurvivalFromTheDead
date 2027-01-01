import { sign } from './paris-street.mjs'
import * as T from 'three'
import { datum } from './earth-altitude.mjs'
import { marine, quayDistance, quayEdges } from './earth-coast.mjs'
import { randomSource } from './world-art.mjs'

// Wind ripples in harbour metres. Distant crests fall back to a sky tint,
// reducing pixel shimmer at glancing angles during the approach.
function basin(parent) {
  const values = T.UniformsUtils.clone(T.UniformsLib.fog)
  values.clock = { value: 0 }
  values.light = { value: 1 }
  const surface = new T.Mesh(
    new T.PlaneGeometry(3900, 3900),
    new T.ShaderMaterial({
      uniforms: values,
      fog: true,
      vertexShader: `
      varying vec3 at;
      #include <fog_pars_vertex>
      void main(){
        at=(modelMatrix*vec4(position,1.)).xyz;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
      fragmentShader: `
      varying vec3 at;
      uniform float clock,light;
      #include <fog_pars_fragment>
      void main(){
        vec3 eye=cameraPosition-at, v=normalize(eye);
        float d=length(eye);
        vec2 p=at.xz;
        vec2 n=sin(p*vec2(.71,1.26)+p.yx*vec2(.57,.12)+clock*.9)*.04;
        n+=sin(p*3.1+p.yx*vec2(.53,2.1)-clock*1.52)*.026;
        n+=(1.-smoothstep(8.,64.,d))*sin(p*vec2(13.71,21.)+p.yx*4.3+clock*3.62)*.02;
        vec3 normal=normalize(vec3(n.x,1.,n.y));
        float f=pow(1.-clamp(dot(v,normal),0.,1.),4.);
        vec3 reflectDir=reflect(-v,normal);
        float sparkle=pow(max(dot(reflectDir,normalize(vec3(-.6,.33,1.))),0.),286.);
        float glow=pow(max(dot(reflectDir,normalize(vec3(.12,.08,-1.))),0.),110.);
        vec3 blue=mix(vec3(.008,.093,.132), vec3(.34,.48,.56),f);
        vec3 tint=blue*light+vec3(1.,.72,.44)*(sparkle*1.42*light+glow*.21);
        gl_FragColor=vec4(tint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    }),
  )
  surface.rotation.x = -Math.PI * 0.5
  surface.position.y = -datum
  parent.add(surface)
  return (g) => {
    values.clock.value = g.time ?? 0
    values.light.value = (g.earth?.night ?? g.earthNight) ? 0.16 : 1
  }
}

function sailboat(b, x, z, hue, scale) {
  const pale = 0xe6e1d1,
    navy = 0x203444
  const p = (u, v, h) => [x + scale * u, h * scale - datum, z + scale * v]
  const beam = (a, c, r, t) => b.beam(...p(...a), ...p(...c), r, t)
  const beamAt = [
    [-5, 0.85],
    [-3.2, 1.55],
    [1.8, 1.52],
    [5.4, 0.03],
  ]
  for (let i = 1; i < beamAt.length; i++) {
    const [u, a] = beamAt[i - 1],
      [v, c] = beamAt[i]
    for (const s of [-1, 1]) {
      const face = [p(s * a, u, 1), p(s * c, v, 1), p(s * c * 0.68, v, -0.3), p(s * a * 0.68, u, -0.3)]
      b.quad(s > 0 ? face : face.reverse(), hue)
      beam([s * a, u, 1], [s * c, v, 1], 0.1, pale)
    }
    b.quad([p(-a, u, 1), p(-c, v, 1), p(c, v, 1), p(a, u, 1)], 0xc19d6b)
  }
  b.quad([p(-0.85, -5, 1), p(0.85, -5, 1), p(0.58, -5, -0.3), p(-0.58, -5, -0.3)], hue)
  b.box(...p(0, -0.8, 1.25), 2.28 * scale, 0.52 * scale, 3.54 * scale, pale)
  b.box(...p(0, -0.8, 1.52), 2.15 * scale, 0.24 * scale, 3.13 * scale, navy)
  b.box(...p(0, -0.8, 1.72), 2.23 * scale, 0.18 * scale, 3.16 * scale, pale)
  beam([0, 0.6, 1], [0, 0.6, 12.4], 0.135, pale)
  beam([0, 0.6, 2.3], [0, -3.96, 2.38], 0.14, navy)
  for (const z of [-4.7, 5.25]) beam([0, 0.6, 12.25], [0, z, 1], 0.027, navy)
  for (const s of [-1, 1]) {
    beam([0, 0.6, 11.9], [s * 1.26, 0.62, 1], 0.025, navy)
    beam([0, 0.6, 7.8], [s * 0.86, 0.62, 7.8], 0.05, pale)
  }
  b.box(...p(0, 0.6, 12.4), 0.15, 0.18, 0.15, 0xffdb9c, 0, 0, 0, 'lit')
}

export function portHercule(parent, b) {
  const random = randomSource(719)
  const concrete = 0x938776,
    coping = 0xccbfac
  const y = 1.8 - datum
  for (const e of quayEdges) {
    if (Math.max(Math.abs(e.x), Math.abs(e.z)) > 960) continue
    const x = (e.x + e.u) * 0.5,
      z = (e.z + e.v) * 0.5,
      yaw = -Math.atan2(e.dz, e.dx)
    b.box(x, y - 1.79, z, e.length + 0.22, 3.55, 1.15, concrete, yaw, 0, 0, 'rough')
    b.box(x, y + 0.045, z, e.length + 0.035, 0.13, 1.21, coping, yaw)
    for (let d = 3; d < e.length - 1.25; d += 8) {
      const X = e.x + (e.dx * d) / e.length,
        Z = e.z + (e.dz * d) / e.length
      b.pipe(X, y + 0.22, Z, 0.22, 0.38, 0x35373a)
      b.pipe(X, y + 0.43, Z, 0.32, 0.073, 0xc79742)
      b.box(X, y - 0.89, Z, 0.41, 1.25, 1.74, 0x292c2d, yaw)
    }
  }
  // Pontons reliés aux quais. Les amarres rejoignent la poupe même quand
  // la coque change d'échelle. Le chenal au sud de X reste dégagé.
  for (const [hint, end, z] of [
    [-60, 164, 480],
    [-76, 175, 515],
    [-85, 81, 556],
    [309, 245, 460],
    [316, 256, 498],
    [321, 222, 532],
    [334, 478, 443],
    [341, 488, 479],
    [352, 424, 537],
  ]) {
    const dir = Math.sign(end - hint)
    let a = hint
    // Find the actual waterline under the gangway before attaching the float.
    for (let i = 0; i < 32 && !marine(a, z); i++) a += dir * 0.25
    for (let i = 0; i < 32 && marine(a, z); i++) a -= dir * 0.25
    const length = Math.abs(end - a),
      tone = 0x433d35
    b.box((a + end) / 2, -datum + 0.29, z, length, 0.72, 2.4, tone)
    b.box((a + end) / 2, -datum + 0.67, z, length, 0.17, 2.58, 0xb09269, 0, 0, 0, 'rough')
    b.box(a + dir * 3, y - 0.5, z, Math.hypot(6, 1), 0.17, 1.52, 0x92745e, 0, 0, -dir * Math.atan(1 / 6), 'rough')
    for (const s of [-1, 1]) {
      const rail = z + 0.73 * s
      for (const d of [0, 3, 6]) b.pipe(a + d * dir, y + 0.5 - d / 6, rail, 0.065, 1.02, 0x525554)
      b.beam(a, y + 1, rail, a + dir * 6, y, rail, 0.08, 0x525554)
    }
    for (let i = 10; i < length - 3; i += 8) {
      const x = a + dir * i
      b.pipe(x, -datum + 0.62, z - 1.08, 0.23, 1.85, tone)
      b.pipe(x, -datum + 1.58, z - 1.08, 0.24, 0.125, 0xebebdf)
      if (random() < 0.18) continue
      const scale = 0.8 + random() * 0.43,
        X = x + (random() - 0.5) * 0.8,
        Z = z + 7.13 * scale + 1.3
      if (!marine(X, Z) || quayDistance(X, Z) < 8.6) continue
      sailboat(b, X, Z, [0x193549, 0x948275, 0xe3e4de][Math.floor(random() * 3)], scale)
      for (const s of [-1, 1])
        b.beam(
          x + 2 * s,
          -datum + 0.77,
          z + 1,
          X + s * 0.78 * scale,
          -datum + scale,
          Z - 5 * scale,
          0.041,
          0xe1e1ce,
        )
    }
    b.pipe(end, -datum + 0.8, z, 0.29, 2.86, 0x423e38)
    b.pipe(end, -datum + 2.35, z, 0.29, 0.26, dir > 0 ? 0xff542f : 0x73ffc2, 'lit')
  }
  // Wayfinding aligned to the jetty and readable from either end.
  for (const [x, z] of [
    [313, 460],
    [331, 558],
  ]) {
    const az = Math.PI + 0.2
    for (const s of [-1, 1]) b.pipe(x + s * 1.41, y + 1.46, z - s * 0.286, 0.091, 3.54, 0x505555)
    b.box(x, y + 2.89, z, 3.99, 1.05, 0.14, 0x42413a, az)
    for (const s of [-1, 1])
      sign(
        parent,
        x + s * Math.sin(az) * 0.076,
        y + 2.89,
        z + s * Math.cos(az) * 0.076,
        s === 1 ? az : az + Math.PI,
        3.91,
        'PORT HERCULE',
        'X',
        '#203c4a',
        z === 460 ? 'ÉVACUATION  100 m' : 'POINT D’EMBARQUEMENT',
      )
  }
  return basin(parent)
}
