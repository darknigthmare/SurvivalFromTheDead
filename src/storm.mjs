import * as T from 'three'
import { districts, shore } from './world-layout.mjs'
import { workshops } from './outer-port.mjs'
import { randomSource } from './world-art.mjs'

// Wrap world-space trajectories around the camera. The streaks are depth
// tested against real geometry and converge on the wind direction in 3D.
const portRoofs = [...districts, ...workshops]
export function precipitation(city, economy, shelter = portRoofs) {
  const port = shelter === portRoofs
  const count = economy ? 840 : 3200
  const hash = randomSource(7489)
  const seeds = Float32Array.from({ length: count * 4 }, () => hash())
  const coords = new T.InstancedBufferAttribute(seeds, 4)
  const uniforms = { t: { value: 0 }, rain: { value: 0 }, gain: { value: 1 } }
  // Keep rain on the street even when the camera is inside a doorway.
  uniforms.roofs = { value: shelter.map((d) => new T.Vector4(d.x, d.z, d.w * 0.5, d.d * 0.5)) }
  function layer(splash) {
    const geo = new T.InstancedBufferGeometry()
    const plane = new T.PlaneGeometry(1, 1)
    geo.setIndex(plane.index)
    geo.setAttribute('position', plane.attributes.position)
    geo.setAttribute('seed', coords)
    geo.instanceCount = splash ? Math.floor(count * 0.33) : count
    const mat = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      defines: splash ? { SPLASH: 1 } : {},
      vertexShader: `
        attribute vec4 seed;
        uniform float t;
        uniform vec4 roofs[${shelter.length}];
        varying vec2 coord;
        varying float alpha;
        void main(){
          coord=position.xy;
          vec3 pos;
          #ifdef SPLASH
            vec2 center=mod(24.*seed.xz-cameraPosition.xz+12.,24.)-12.;
            float r=fract(seed.y+t*(1.46+seed.w));
            pos=vec3(center.x,.021-cameraPosition.y,center.y);
            ${port ? `if(center.y+cameraPosition.z<${shore.toFixed(1)}) pos.y-=2.;` : ''}
            pos.xz+=coord*(.03+r*.22);
            alpha=(1.-r)*.17;
          #else
            float speed=mix(13.,20.,seed.w);
            vec3 wind=vec3(3.35+.88*sin(t*.7),-speed,1.3);
            vec3 span=vec3(34.,14.,34.);
            pos=mod(seed.xyz*span+wind*t-cameraPosition+span*.5,span)-span*.5;
            float radius=length(pos);
            alpha=.56*smoothstep(.72,3.,radius)*(1.-smoothstep(12.,17.,radius))*seed.w;
            vec3 side=normalize(cross(pos,wind));
            pos+=coord.y*wind*.014+coord.x*side*(.003+radius*.0017);
          #endif
          vec3 point = pos+cameraPosition;
          if(point.y<${port ? '9.6' : '4.2'}) {
            for(int i=0;i<${shelter.length};i++){
              if(all(lessThan(abs(point.xz-roofs[i].xy),roofs[i].zw))) alpha=0.;
            }
          }
          gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*pos,1.);
        }`,
      fragmentShader: `
        uniform float rain,gain;
        varying vec2 coord;
        varying float alpha;
        void main(){
          #ifdef SPLASH
            float mask=1.-smoothstep(.0,.115,abs(length(coord)-.39));
          #else
            float mask=(1.-abs(coord.x)*2.)*(.54-coord.y);
          #endif
          gl_FragColor=vec4(vec3(.59,.72,.84)*gain,mask*alpha*rain);
          #include <colorspace_fragment>
        }`,
    })
    const mesh = new T.Mesh(geo, mat)
    mesh.visible = false
    mesh.frustumCulled = false
    mesh.renderOrder = 5
    city.add(mesh)
    return mesh
  }
  const lines = layer(false)
  const spray = economy ? null : layer(true)
  return (time, rain, night, flash) => {
    lines.visible = rain > 0.01
    if (spray) spray.visible = lines.visible
    uniforms.t.value = time
    uniforms.rain.value = rain
    uniforms.gain.value = (night ? 0.37 : 1) + flash
  }
}
