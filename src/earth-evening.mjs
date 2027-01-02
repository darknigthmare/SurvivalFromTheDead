import * as T from 'three'
import { serviceMask, serviceKey, supply } from './city-services.mjs'
import { lightField } from './earth-light-plan.mjs'
import { daylight } from './paris-river.mjs'

// A separate dome keeps daytime and the cabin sky intact when the district
// is reused by a second expedition. The world hides both domes in flight.
function districtSky(parent) {
  daylight(parent)
  const day = parent.children.at(-1)
  const night = new T.Mesh(
    new T.SphereGeometry(1, 32, 14),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: day.material.vertexShader,
      fragmentShader: `
      varying vec3 sky;
      float hash(vec2 p) {
        vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float n(vec2 p){
        vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 dir=normalize(sky);
        vec2 p=dir.xz/max(.06,dir.y+.08);
        vec2 q=vec2(p.x*1.76,p.y*3.1);
        float clouds=.47*n(q)+.29*n(q*2.35)+.14*n(q*6.2)+.1*n(q*15.3);
        float moon=max(0.,dot(dir, normalize(vec3(-180.,258.,263.))));
        vec3 light=mix(vec3(.006,.021,.058),vec3(.133,.163,.23),smoothstep(.26,.86,clouds));
        light+=vec3(.66,.79,1.)*(.06*pow(moon,16.)+.12*pow(moon,254.)+1.6*smoothstep(.99991,.99997,moon));
        vec3 horizon=mix(vec3(.035,.058,.094),vec3(.201,.113,.087),pow(max(0.,dir.x),3.));
        gl_FragColor=vec4(mix(horizon,light,smoothstep(-.06,.36,dir.y)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  night.userData.parisSky = true
  night.frustumCulled = false
  night.renderOrder = -111
  parent.add(night)
  return (dark) => {
    day.visible = !dark
    night.visible = dark
  }
}

// UVs repeat every four panes. A separate constant per real wall breaks
// that repetition without changing the project's original atlas or trim.
function windowLight(key) {
  const inset = (key === 'utrecht' ? 64 : key === 'monaco' ? 69 : 57) / 256
  const sill = (key === 'monaco' ? 86 : 115) / 256
  return `
    vec2 grid = vMapUv*4.;
    vec2 pane = fract(grid); pane.y=1.-pane.y;
    float id = fract(dot(floor(grid),vec2(.3527,.7231))+wallSeed);
    float x=abs(pane.x-.5);
    float bar=abs(pane.y-${sill});
    float shade = smoothstep(.015,.024,x) * (1.-smoothstep(${0.5 - inset - 0.014},${0.5 - inset},x))
      *smoothstep(.135,.15,pane.y)*(1.-smoothstep(.78,.801,pane.y))*smoothstep(.011,.019,bar);
    ${key === 'utrecht' ? 'shade *= smoothstep(.007,.012,abs(x-.125));' : ''}
    float farPane=smoothstep(.13,.41,max(fwidth(pane.x),fwidth(pane.y)));
    float curtains = smoothstep(fract(id*182.2)*.34,.37,pane.y)*.65 + .35;
    vec3 glow = id>.945 ? vec3(.32,.54,.67) : mix(vec3(1.,.423,.159),vec3(1.,.789,.512),fract(id*82.));
    float brightness = (.28+.58*fract(id*236.4))*(.99+.01*sin(streetTime+wallSeed*15.));
    outgoingLight += darkStreets * step(.759,id) * glow * brightness
       * mix(shade*curtains*(.32+.81*(1.-pane.y)),.133,farPane);
  `
}

// The left/right panes, door and headline have distinct positions in the
// eight-bay texture. The shuttered stores keep their steel shutters opaque.
const storeLight = `
  vec2 panel=fract(vMapUv*vec2(4.,2.)); panel.y=1.-panel.y;
  float x=abs(panel.x-.5);
  float walls=smoothstep(.02,.04,panel.x)*(1.-smoothstep(.96,.98,panel.x));
  float signBand=step(.024,panel.y)*step(panel.y,.21);
  float openPane=step(.25,panel.y)*step(panel.y,.75)*step(x,.44)*
      (step(x,.086)+step(.113,x)*float(floor(vMapUv.x*4.)!=2.));
  float level = (.052 + .61*diffuseColor.g) * (1.-smoothstep(.25,.75,panel.y));
  outgoingLight += darkStreets*walls*step(.61,wallSeed)*
    (vec3(.975,.648,.32)*level*openPane+signBand*diffuseColor.rgb*.76);
`

function receive(mesh, uniforms, kind, key) {
  const mat = mesh.material
  if (!(mat?.isMeshStandardMaterial || mat?.isMeshLambertMaterial)) return
  const facade = kind === 'facade' || kind === 'store'
  if (facade) {
    const p = mesh.geometry.attributes.position
    const seeds = new Float32Array(p.count)
    for (let i = 0; i < p.count; i += 4) {
      const k = Math.sin(p.getX(i) * 8.791 + p.getZ(i) * 21.17 + p.getY(i) * 5.281) * 3764.23
      seeds.fill(k - Math.floor(k), i, i + 4)
    }
    mesh.geometry.setAttribute('wallValue', new T.BufferAttribute(seeds, 1))
  }
  // Conserver le chanfrein déjà posé, une seule fois par matériau partagé.
  const prior = (mat.userData.beforeEvening ??= [mat.onBeforeCompile, mat.customProgramCacheKey])
  mat.customProgramCacheKey = () => 'terre18-' + kind + (facade ? key : '') + prior[1].call(mat)
  mat.onBeforeCompile = (shader, renderer) => {
    prior[0].call(mat, shader, renderer)
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      `
      uniform vec3 districtOffset;
      varying vec3 districtPos;
      ${facade ? 'attribute float wallValue; varying float wallSeed;' : ''}
    ` +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      districtPos=(modelMatrix*
        #ifdef USE_INSTANCING
        instanceMatrix*
        #endif
        vec4(transformed,1.)).xyz-districtOffset;
      ${facade ? 'wallSeed=wallValue;' : ''}
    `,
      )
    shader.fragmentShader =
      `
      varying vec3 districtPos;
      uniform sampler2D streetField;
      uniform vec4 streetGrid;
      uniform float darkStreets, streetTime;
      ${facade ? 'varying float wallSeed;' : ''}
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 at=(districtPos.xz-streetGrid.xy+.5)*streetGrid.zw;
      vec4 pool=texture2D(streetField,at);
      float elevation=districtPos.y-(pool.a*255.-128.);
      float weight=1.-smoothstep(3.,9.,abs(elevation));
      // Ground spill follows side walls, never projects the floor silhouette
      // onto the underside of an overhang or a shop ceiling.
      weight *= smoothstep(-.88,-.1,inverseTransformDirection(normal,viewMatrix).y);
      if(any(lessThan(at,vec2(0.)))||any(greaterThan(at,vec2(1.))))weight=0.;
      outgoingLight+=diffuseColor.rgb*pool.rgb*weight*darkStreets*1.55;
      ${kind === 'facade' ? windowLight(key) : kind === 'store' ? storeLight : ''}
      #include <opaque_fragment>
    `,
      )
  }
}

function bulbs(group, sources, uniforms) {
  const positions = [],
    colors = [],
    color = new T.Color()
  for (const l of sources) {
    positions.push(l.x, l.y, l.z)
    color.set(l.color)
    colors.push(color.r, color.g, color.b)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('glow', new T.Float32BufferAttribute(colors, 3))
  const material = new T.ShaderMaterial({
    uniforms: { darkStreets: uniforms.darkStreets },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      attribute vec3 glow;
      varying vec3 tint;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        float d=max(.01,-view.z);
        tint=glow*(1.-smoothstep(64.,154.,d));
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(556./d,3.,128.);
      }
    `,
    fragmentShader: `
      uniform float darkStreets;
      varying vec3 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        float v=dot(p,p);
        float strength=(.165*exp(-4.2*v)+.25*exp(-24.*v)+.78*exp(-116.*v));
        gl_FragColor=vec4(tint,strength*darkStreets);
        #include <colorspace_fragment>
      }
    `,
  })
  const points = new T.Points(geo, material)
  points.name = 'Terre · diffusion locale'
  group.add(points)
  return (dark) => {
    const glow = geo.getAttribute('glow')
    sources.forEach((s, i) => {
      const a = s.kind === 'street' && dark.has(serviceKey(s)) ? 0 : 1
      glow.setXYZ(i, a * colors[i * 3], a * colors[i * 3 + 1], a * colors[i * 3 + 2])
    })
    glow.needsUpdate = true
  }
}

export function evening(parent, map, key, textures, sun, ambient, economy) {
  const sky = districtSky(parent)
  const width = map.stream ? 1024 : 2 * map.r + 1,
    height = 2 * map.r + 1
  const pixels = new Uint8Array(width * height * 4)
  const field = new T.DataTexture(pixels, width, height)
  field.magFilter = field.minFilter = T.LinearFilter
  field.needsUpdate = true
  field.name = 'Terre · éclairement local'
  const uniforms = {
    streetField: { value: field },
    streetGrid: { value: new T.Vector4(-map.r, -map.r, 1 / width, 1 / height) },
    districtOffset: { value: parent.position },
    darkStreets: { value: 0 },
    streetTime: { value: 0 },
  }
  const sections = new Map(),
    glows = new Map()
  let revision = -1
  const footprints = map.stream ? new WeakMap() : undefined
  const skyDay = sun.color.clone()
  const pool = Array.from({ length: economy ? 1 : 2 }, () => {
    const light = new T.PointLight(0xffdd9f, 0, 10, 1.8)
    light.name = 'Terre · source proche'
    parent.add(light)
    return light
  })
  let dirty = true,
    nearby = [],
    next = 0,
    lastX = Infinity,
    lastZ = Infinity,
    previous
  // Lampes des étages ouverts, hors du champ d'éclairement de la rue.
  const lamps = new Set()
  function light(group) {
    for (const obj of group.children) {
      if (!obj.isMesh || obj.material?.isShaderMaterial || !obj.geometry?.attributes.position) continue
      const tex = obj.material?.map
      const kind =
        key === 'berlin' || !tex
          ? 'surface'
          : tex === textures.facade
            ? 'facade'
            : tex === textures.store
              ? 'store'
              : 'surface'
      receive(obj, uniforms, kind, key)
    }
  }
  function section(group, sources) {
    sections.set(group, sources)
    dirty = true
    if (group !== parent)
      group.addEventListener('removed', () => {
        sections.delete(group)
        glows.delete(group)
        dirty = true
      })
    light(group)
    if (sources.length) glows.set(group, bulbs(group, sources, uniforms))
  }
  function update(g, signals = []) {
    const night = !!(g.earth?.night ?? g.earthNight)
    const p = g.player
    sky(night)
    if (previous !== night) {
      previous = night
      next = 0
      sun.color.set(night ? 0xa9c6ff : skyDay)
      sun.intensity = night ? 0.78 : 3.8
      ambient.color.set(night ? 0xb7d2ff : 0xdbecff)
      ambient.groundColor.set(night ? 0x8e8292 : 0xd3b9a2)
      ambient.intensity = night ? 0.79 : 2.14
      uniforms.darkStreets.value = Number(night)
    }
    uniforms.streetTime.value = g.time
    if (!night) {
      for (const light of pool) light.intensity = 0
      return
    }
    if (map.stream && g.phase === 'earth' && Math.abs(p.x - uniforms.streetGrid.value.x - width / 2) > 220)
      dirty = true
    const current = g.phase === 'earth' ? (supply(g)?.version ?? 0) : -2
    if (revision !== current) {
      dirty = true
      revision = current
    }
    if (dirty) {
      const left = map.stream ? Math.round((g.phase === 'earth' ? p.x : 0) - width / 2) : -map.r
      const dark = serviceMask(g)
      nearby = [...sections.values()].flat().filter((l) => l.kind !== 'street' || !dark.has(serviceKey(l)))
      for (const set of glows.values()) set(dark)
      uniforms.streetGrid.value.x = left
      lightField(map, nearby, left, width, pixels, footprints)
      field.needsUpdate = true
      dirty = false
      next = 0
    }
    if (g.phase !== 'earth') {
      for (const light of pool) light.intensity = 0
      next = 0
      return
    }
    // Real lights follow a fixed-size pool. Reject candidates behind a
    // building or above a separate floor before illuminating a moving actor.
    if (g.time >= next || g.time < next - 0.2 || Math.abs(lastX - p.x) > 2 || Math.abs(lastZ - p.z) > 2) {
      lastX = p.x
      lastZ = p.z
      next = g.time + 0.13
      const close = []
      const sight = p.loft ? g.baseSpace : map
      for (const list of [signals, nearby, lamps])
        for (const l of list) {
          const dx = l.x - p.x,
            dz = l.z - p.z
          if (Math.abs(dx) > 15 || Math.abs(dz) > 15) continue
          const reach = l.radius + 4
          const d2 = dx * dx + dz * dz
          if (d2 >= reach * reach) continue
          const dy = l.y - (p.y ?? 0) - 1.4
          if (Math.abs(dy) > 7.8 || !sight.visible(p, l, (p.y ?? 0) + 1.4, l.y)) continue
          const strength = (1 - d2 / (reach * reach)) ** 2 * l.power
          close.push({ l, strength, score: strength / (1 + dy * dy + d2) })
        }
      close.sort((a, b) => b.score - a.score)
      for (const [i, light] of pool.entries()) {
        const hit = close[i]
        if (!hit) {
          light.intensity = 0
          continue
        }
        const { l, strength } = hit
        light.position.set(l.x, l.y, l.z)
        light.distance = l.radius + 2
        light.color.setHex(l.color)
        light.intensity = strength * (l.kind === 'street' ? 28 : 12)
      }
    }
  }
  return { section, receive: light, lamps, update, dispose: () => field.dispose() }
}
