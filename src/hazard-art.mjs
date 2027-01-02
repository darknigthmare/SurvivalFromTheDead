import * as T from 'three'
import { basins } from './hazards.mjs'
import { skyBeacon } from './throwables.mjs'

// Les surfaces d'eau s'étendent sur les portions basses de la chaussée.
// Le dégradé aux bords évite d'intersecter les trottoirs avec un plan opaque.
export function createHazardArt(scene) {
  const time = { value: 0 },
    depth = { value: 0 },
    sun = { value: 1 }
  const water = new T.ShaderMaterial({
    uniforms: { clock: time, level: depth, sun },
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 v; varying vec3 worldPos;
 void main(){v=uv; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);worldPos=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec2 v; varying vec3 worldPos;
 uniform float clock,level,sun;
 void main(){
  vec2 p=worldPos.xz;
  float t=clock*2.;
  float n=sin(p.x*8.+sin(p.y*6.-t)+t)+.5*sin(18.*p.y+t*1.6)+.25*sin(27.*p.x+12.*p.y-t);
  vec3 dir=normalize(cameraPosition-worldPos);
  vec3 N=normalize(vec3(.045*cos(9.*p.x+t),1.,.04*n));
  float f=pow(1.-clamp(dot(N,dir),0.,1.),3.);
  vec3 sky=mix(vec3(.046,.072,.076),vec3(.44,.55,.57),f);
  float glare=pow(max(0.,dot(reflect(-dir,N),normalize(vec3(.42,.39,.2)))),45.);
  vec2 e=min(v,vec2(1.)-v);
  float a=smoothstep(.00,.09,min(e.x,e.y)+n*.009);
  gl_FragColor=vec4((sky+glare*.85+.015*n)*sun, a*min(1.,level*4.)*(.44+f*.42));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
  })
  const basemap = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), water, basins.length)
  const tmp = new T.Object3D()
  basins.forEach((b, i) => {
    tmp.position.set(b.x, 0, b.z)
    tmp.scale.set(b.w, 1, b.d)
    tmp.updateMatrix()
    basemap.setMatrixAt(i, tmp.matrix)
  })
  const flames = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { clock: time },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: `varying vec2 v;varying float seed;void main(){v=uv;vec4 w=instanceMatrix*vec4(position,1.);seed=instanceMatrix[3].x;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec2 v;varying float seed; uniform float clock;
 void main(){
 float y=v.y,t=clock*6.+seed;
 float x=v.x-.5+.13*y*sin(y*8.-t)+.07*sin(14.*y-t*2.)*y;
 float heat=1.-length(vec2(x*2.,y*.98))-.15*sin(x*29.+t-y*7.)*y-.11*cos(x*56.-t*1.4)*y;
 float alpha=smoothstep(.05,.46,heat)*(1.-smoothstep(.72,1.,y));
 gl_FragColor=vec4(mix(vec3(1.,.075,.009),vec3(1.,.78,.23),smoothstep(.38,.93,heat)),alpha*.73);
 }`,
    }),
    96,
  )
  flames.frustumCulled = false
  const light = new T.PointLight(0xff7629, 0, 9)
  scene.add(basemap, flames, light)
  return function draw(g, economy) {
    time.value = g.time
    sun.value = g.mode === 'horde' ? 0.19 : 1
    depth.value = g.flood || 0
    basemap.visible = g.phase === 'ground' && depth.value > 0.01
    basemap.position.y = 0.019 + 0.19 * depth.value
    flames.count = 0
    light.intensity = 0
    let near = 24
    if (g.fires?.length)
      for (const fire of g.fires) {
        // Hors du port, seuls brûlent les foyers jetés sur place.
        if (g.phase !== 'ground' && !fire.place) continue
        const d = Math.hypot(fire.x - g.player.x, fire.z - g.player.z)
        if (d > 85) continue
        for (let i = 0; i < 6; i++) {
          const a = i * 2.4,
            r = i * 0.13 * fire.radius
          tmp.position.set(fire.x + Math.sin(a) * r, 0, fire.z + Math.cos(a) * r)
          tmp.rotation.y = g.player.yaw + Math.sin(a) * 0.67
          tmp.scale.set(1.32 * fire.radius, fire.radius * (1.12 + 0.32 * Math.sin(g.time * 7 + i)), 1)
          tmp.position.y = (fire.y || 0) + tmp.scale.y / 2
          tmp.updateMatrix()
          flames.setMatrixAt(flames.count++, tmp.matrix)
        }
        if (!economy && d < near) {
          near = d
          light.position.set(fire.x, (fire.y || 0) + 1.25, fire.z)
          light.intensity = fire.radius * (10 + Math.sin(g.time * 22))
        }
      }
    // Une fusée prend la seule lampe d'appoint : au sol, puis dans le ciel.
    const flicker = 0.9 + 0.07 * Math.sin(g.time * 31) + 0.05 * Math.sin(g.time * 53.7)
    light.distance = 9
    light.color.setHex(0xff7629)
    if (g.decoy?.flare && near > 3) {
      light.color.setHex(0xff4a30)
      light.distance = 17
      light.position.set(g.decoy.x, (g.decoy.y || 0) + 0.5, g.decoy.z)
      light.intensity = 46 * flicker
    }
    const sky = skyBeacon(g)
    if (sky) {
      light.color.setHex(0xffb9a0)
      light.distance = 130
      light.position.set(sky.x, sky.y, sky.z)
      light.intensity = 21000 * sky.k * flicker
    }
    flames.visible = flames.count > 0
    if (flames.visible) flames.instanceMatrix.needsUpdate = true
    light.visible = light.intensity > 0
  }
}
