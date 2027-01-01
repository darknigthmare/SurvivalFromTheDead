import * as T from 'three'
import { flightPath, height, INTRO } from './halo.mjs'

export const layers = [
  { altitude: 1410, center: height(1410), half: 4.65 },
  { altitude: 500, center: height(500), half: 3.65 },
]
const PERIOD = 32
// Bruit périodique 32³ à interpolation trilinéaire native. Les deux bancs
// partagent la texture. Leur densité varie sur les trois axes dans le shader.
export function weatherVolume() {
  let s = 2654435769
  const data = new Uint8Array(PERIOD ** 3)
  for (let i = 0; i < data.length; i++) {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    data[i] = s >>> 24
  }
  const tex = new T.Data3DTexture(data, PERIOD, PERIOD, PERIOD)
  tex.format = T.RedFormat
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.wrapR = tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.needsUpdate = true
  return tex
}

const vertexShader = `
varying vec3 worldP;
void main(){
  vec4 p = modelMatrix * vec4(position,1.);
  worldP = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}`
const fragmentShader = `
precision highp sampler3D;
uniform sampler3D tex;
uniform mat4 projectionMatrix;
uniform vec3 offset;
uniform float windTime, rain, center, halfDepth, opacity;
uniform vec3 shadow, glint;
varying vec3 worldP;
void main(){
  vec3 ray = normalize(worldP - cameraPosition);
  float limit = length(worldP - cameraPosition);
  vec3 origin = cameraPosition + offset;
  float slope = abs(ray.y) > 0.0001 ? ray.y : 0.0001;
  float lo = (center - halfDepth - origin.y) / slope;
  float hi = (center + halfDepth - origin.y) / slope;
  float start = max(0.6, min(lo,hi));
  float finish = min(limit, max(hi,lo));
  if(finish < start) discard;
  float dt = min(90., finish - start) / float(STEPS);
  float sum = 0.;
  float light = 0.;
  float zFirst = -1.;
  float progress = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056,.00583715))));
  for(int i = 0; i < STEPS; i++){
    float t = start + (float(i)+.29 + .43 * progress) * dt;
    vec3 p = origin + ray * t;
    vec3 q = p - vec3(windTime * 1.12,0.,windTime * .47);
    float h = (p.y-center)/halfDepth;
    vec3 uvw = q * vec3(.00115,.004,.00115) + vec3(.31,.43,.69);
    float a = texture(tex,uvw).r;
    float b = texture(tex,uvw*3.23).r;
    float mass = a * .70 + b * .30;
    #if STEPS > 6
      mass += (texture(tex,uvw*9.17).r-.5)*.165;
      mass += (texture(tex,uvw*23.71).r-.5)*.072;
    #endif
    float field = mass - .51 + rain*.047 - h*h*.26;
    float density = smoothstep(0.,.20,field) * (1.-smoothstep(.76,1.,abs(h)));
    density *= 1. - smoothstep(145.,244.,length(p.xz));
    if(density < .002) continue;
    if(zFirst < 0.) zFirst=t;
    float cover = (1.-exp(-density*dt*.29)) * (1.-sum);
    float sun = clamp(.64 + h*.41 - field*.77 + .24*b,0.,1.);
    light += cover * sun;
    sum += cover;
    if(sum>.95) break;
  }
  if(sum < .003) discard;
  // La première portion opaque détermine l'occlusion par la voilure,
  // les vitres, le corps et les façades, y compris au coeur du banc.
  vec4 clip = projectionMatrix * viewMatrix * vec4(cameraPosition+ray*zFirst,1.);
  gl_FragDepth = clamp(.5+.5*clip.z/clip.w,0.,1.);
  vec3 tint = mix(shadow,glint,light/sum) * (1.-rain*.27);
  gl_FragColor = vec4(tint,opacity * sum);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export function clouds(scene, night, economy) {
  const group = new T.Group()
  group.name = 'Bancs de brume maritime'
  scene.add(group)
  const tex = weatherVolume()
  const offset = new T.Vector3()
  const geometry = new T.BoxGeometry(502, 2, 502)
  const fog = layers.map(({ center, half }, i) => {
    const uniforms = {
      offset: { value: offset },
      windTime: { value: 0 },
      center: { value: center },
      halfDepth: { value: half },
      tex: { value: tex },
      rain: { value: 0 },
      opacity: { value: 0.62 },
      shadow: { value: new T.Color(night ? 0x29354a : 0x7d8891) },
      glint: { value: new T.Color(night ? 0x90a7bf : 0xfff0d7) },
    }
    const mat = new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      side: T.BackSide,
      depthWrite: false,
      defines: { STEPS: economy ? 5 : 14 },
    })
    const mesh = new T.Mesh(geometry, mat)
    mesh.position.y = center
    mesh.scale.y = half
    mesh.renderOrder = -3 + i
    group.add(mesh)
    return mesh
  })
  function update(g, settings) {
    const aboard = g?.phase === 'plane'
    group.visible = !!g?.halo && (aboard || (g.phase === 'drop' && g.player.y > 23))
    if (!group.visible) return
    if (aboard) offset.copy(flightPath(g))
    else offset.set(0, 0, 0)
    group.position.copy(offset).negate()
    const time = settings?.motion ? g.time + INTRO - (g.intro ?? 0) : 0
    const rain = g.weather?.rain ?? 0
    const opacity = 0.69 * (aboard ? 1 : Math.min(1, (g.player.y - 23) / 30))
    for (const [i, mesh] of fog.entries()) {
      // Les épaisseurs se recouvrent en projection, jamais en altitude.
      mesh.renderOrder = !aboard && g.player.y < 95 ? -2 - i : -3 + i
      const u = mesh.material.uniforms
      u.windTime.value = time * (i ? 0.71 : 1)
      u.rain.value = rain
      u.opacity.value = opacity
    }
  }
  return { group, update }
}
