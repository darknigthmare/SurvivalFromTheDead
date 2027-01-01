import * as T from 'three'
import { weatherVolume } from './cloud-banks.mjs'

// Density (1/m), vertical scale, integration range, wetness and light palette.
export function riverRain(time) {
  return 0.39 + 0.27 * Math.sin(time * 0.046 + 0.6) + 0.08 * Math.sin(time * 0.17)
}
export function medium(g) {
  if (g.phase === 'plane') return g.intro > 2.42 ? null : [0.009, 3.8, 25, 0, 1]
  if (g.phase === 'tokyo') {
    if (g.tokyo?.journey && !g.tokyo?.ward) return null
    return [0.013, 9, 92, g.tokyo?.ward ? 0.84 : 0.93, 2]
  }
  if (g.phase === 'paris') return g.paris?.below ? null : [0.0047, 8, 145, riverRain(g.time), 3]
  if (g.phase === 'earth') {
    if (g.manhattan?.room && g.manhattan.room !== 'street') return null
    return [0.0021, 18, 125, 0, 0]
  }
  if (g.phase === 'alps') return [0.004, 35, 135, 0, 4]
  if (g.phase !== 'ground' || g.vault) return null
  const rain = Math.min(1, Math.max(0, g.weather?.rain ?? 0))
  return [0.0024 + rain * 0.0063, 7, 130, rain, g.mode === 'horde' ? 2 : 0]
}

// Integrate front to back up to opaque geometry. No temporal jitter at rest.
const march = `
#include <common>
#include <packing>
precision highp sampler3D;
uniform sampler3D eddies;
uniform sampler2D depthField, solarDepth;
uniform vec2 lens,field;
uniform mat3 toWorld;
uniform mat4 solarMatrix;
uniform vec3 origin,skyScatter,sunDir,sunTint;
uniform vec4 volume,beam,roof;
uniform vec2 gates;
uniform vec3 lampTint;
uniform bool solar,interior;
uniform int samplesAlongRay;
uniform float waterTime, wetness;
varying vec2 coord;

float lightAt(vec3 p){
  if(!solar)return .85;
  vec3 q=(solarMatrix*vec4(p,1.)).xyz;
  if(any(greaterThan(abs(q-.5),vec3(.499))))return .86;
  float s=unpackRGBAToDepth(texture2D(solarDepth,q.xy));
  return .11+.89*smoothstep(-.0008,.0008,s-q.z+.0006);
}
void main(){
  vec3 local=vec3((coord-.5)*field,-1.);
  vec3 dir=toWorld*normalize(local);
  float d=texture2D(depthField,coord).r;
  float z=lens.x*lens.y/(lens.y-d*(lens.y-lens.x));
  float reach=min(volume.z,z*length(local));
  float j=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float cosine=clamp(dot(dir,sunDir),-1.,1.);
  // Henyey-Greenstein scattering, biased toward the light.
  float phase=.7296/pow(1.2704-1.04*cosine,1.5);
  vec3 key=sunTint*min(4.5,.52+phase*.64);
  float cone=beam.w>0.?smoothstep(beam.w,1.,dot(normalize(local),beam.xyz)):0.;
  float trans=1.,prev=0.;
  vec3 scattered=vec3(0.);
  for(int i=1;i<=16;i++){
    if(i>samplesAlongRay)break;
    float s=float(i)/float(samplesAlongRay);
    float end=reach*s*(.42+.58*s);
    float t=mix(prev,end,.17+.66*j);
    vec3 p=origin+dir*t;
    vec3 q=p*vec3(.0029,.0085,.0029);
    q.xz+=waterTime*vec2(.0023,.0009);
    float n=texture(eddies,q).r*.74+texture(eddies,q*3.1).r*.26;
    float height=max(0.,p.y-volume.w-1.2);
    float density=volume.x*(.22+1.6*smoothstep(.22,.82,n))*exp(-height/volume.y);
    if(interior)density*=1.-smoothstep(7.,11.,abs(p.z));
    vec3 incident=skyScatter+key*lightAt(p);
    vec2 aisle=p.xz-roof.xy;
    if(all(lessThan(abs(aisle),roof.zw)) && p.y<6.){
      // Integrate light entering through both ends of the bay. Each animated
      // shutter clips its own light cone at the height of the metal curtain.
      vec2 dist=roof.w+vec2(aisle.y,-aisle.y);
      vec2 through=1.-smoothstep(gates*2.5,gates*2.5+.24,p.y+dist*.26);
      through*=1.-smoothstep(vec2(1.38),vec2(1.78),abs(aisle.x+vec2(-.18,.18)*dist));
      float shafts=dot(through*step(vec2(.02),gates),exp(-dist*.17));
      incident=skyScatter*.19+min(1.,shafts)*sunTint*2.85;
      density=.015*(.5+n);
    }
    float opacity=1.-exp(-density*(end-prev));
    if(interior){
      float beacon=exp(-length((p-vec3(-1.06,2.19,-1.88))*vec3(1.,.75,.65)));
      incident+=vec3(.81,.125,.04)*beacon;
    }
    incident+=lampTint*cone*cone*(4.4+3.*wetness)/(1.+t*t*.028);
    scattered+=incident*trans*opacity;
    trans*=1.-opacity;
    prev=end;
  }
  gl_FragColor=vec4(scattered,trans);
}`

// Joint bilateral upsampling, rejecting samples across depth discontinuities.
export const reconstruct = `
uniform sampler2D hazeMap;
uniform vec2 hazeSize;
uniform bool mist;
vec3 airlight(vec3 image,float depth){
  vec2 tex=coord*hazeSize-.5;
  vec2 frac=fract(tex);
  vec2 base=floor(tex);
  vec4 sum=vec4(0.);
  float weights=0.;
  for(int i=0;i<4;i++){
    vec2 shift=vec2(float(i%2),float(i/2));
    vec2 uv=(base+shift+.5)/hazeSize;
    vec2 f=mix(1.-frac,frac,shift);
    float dz=abs(distanceAt(uv)-depth)/(.12+.052*depth);
    float weight=f.x*f.y/(1.+dz*dz);
    sum+=texture2D(hazeMap,uv)*weight;
    weights+=weight;
  }
  float gap=max(.0,.015-weights);
  return (image*(sum.a+gap)+sum.rgb)/(weights+gap);
}
`

export class Airlight {
  constructor(shared, type, vertexShader, quad) {
    this.target = new T.WebGLRenderTarget(1, 1, {
      type,
      depthBuffer: false,
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
    })
    this.target.texture.name = 'Brume · radiance et transmission'
    this.uniforms = {
      depthField: shared.depthField,
      field: shared.field,
      origin: shared.origin,
      toWorld: shared.toWorld,
      lens: shared.lens,
      beam: shared.beam,
      lampTint: shared.lampTint,
      waterTime: shared.waterTime,
      wetness: shared.wetness,
      roof: shared.roof,
      gates: shared.gates,
      solarDepth: { value: null },
      solarMatrix: { value: new T.Matrix4() },
      solar: { value: false },
      samplesAlongRay: { value: 16 },
      skyScatter: { value: new T.Color() },
      sunTint: { value: new T.Color() },
      sunDir: { value: new T.Vector3() },
      volume: { value: new T.Vector4() },
      eddies: { value: weatherVolume() },
      interior: { value: false },
    }
    this.mesh = new T.Mesh(
      quad,
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader: march,
        depthTest: false,
        depthWrite: false,
        uniforms: this.uniforms,
      }),
    )
    this.mesh.frustumCulled = false
  }
  render(renderer, scene, camera, medium, width, height, base, full) {
    const u = this.uniforms
    const [density, scale, far, rain, zone] = medium
    u.samplesAlongRay.value = full ? 16 : 10
    u.interior.value = zone === 1
    u.volume.value.set(density, scale, far, base)
    u.skyScatter.value
      .set([0xc3d1db, 0xaabdc7, 0x354968, 0xc0c9d1, 0xc4d3e2][zone])
      .multiplyScalar(0.64 + 0.13 * rain)
    u.sunTint.value
      .set([0xffdbac, 0xffd099, 0x7d9de9, 0xffd5a5, 0xfff0da][zone])
      .multiplyScalar([0.39, 0.46, 0.08, 0.28, 0.48][zone] * (1 - 0.52 * rain))
    let sunlight
    for (const root of scene.children) {
      if (!root.visible || !root.isGroup) continue
      sunlight = root.children.find((x) => x.isDirectionalLight && x.visible && x.castShadow && x.shadow.map)
      if (sunlight) break
    }
    u.solar.value = !!sunlight
    u.solarDepth.value = sunlight?.shadow.map.texture ?? null
    if (sunlight) {
      u.solarMatrix.value.copy(sunlight.shadow.matrix)
      u.sunDir.value.subVectors(sunlight.position, sunlight.target.position).normalize()
    } else u.sunDir.value.set(0.3, 0.6, -1).normalize()
    const divisor = Math.max(full ? 2 : 3, width / (full ? 720 : 432))
    this.target.setSize(Math.ceil(width / divisor), Math.ceil(height / divisor))
    renderer.setRenderTarget(this.target)
    renderer.render(this.mesh, camera)
  }
  dispose() {
    this.target.dispose()
    this.uniforms.eddies.value.dispose()
    this.mesh.material.dispose()
  }
}
