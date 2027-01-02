import { weatherVolume } from './cloud-banks.mjs'
import { swellGrid, cloudLight, waterVertex, seaScattering } from './marine-layer.mjs'
import { shore } from './world-layout.mjs'
import * as T from 'three'
import { portSky } from './port-media.mjs'
import { paint } from './world-art.mjs'
import { exits, obstacles, wreck } from './world-layout.mjs'

// Bruit périodique pour les nuages, les vagues et les colonnes de fumée.
function clouds(random) {
  const map = paint(512, 512, (c, w, h) => {
    const octave = document.createElement('canvas')
    for (let n = 8; n <= 256; n *= 2) {
      octave.width = octave.height = n
      const layer = octave.getContext('2d')
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const v = Math.floor(random() * 256)
          layer.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'
          layer.fillRect(x, y, 1, 1)
        }
      c.globalAlpha = n === 8 ? 1 : 0.33
      c.drawImage(octave, 0, 0, w, h)
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}

export function atmosphere(parent, night, random, economy = false) {
  const noise = clouds(random)
  const uniforms = {
    cellNoise: { value: economy ? null : weatherVolume() },
    flightShift: { value: new T.Vector3() },
    vessel: { value: new T.Vector4() },
    surge: { value: 0 },
    quay: { value: shore },
    panorama: { value: portSky() },
    storm: { value: 0 },
    fly: { value: 0 },
    flash: { value: 0 },
    skyNoise: { value: noise },
    night: { value: night },
    t: { value: 0 },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(315, 32, 18),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vPos;
        void main(){
          vPos=position;
          vec4 pos=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
          gl_Position=pos.xyww;
        }`,
      fragmentShader: `
        uniform sampler2D panorama,skyNoise;
        uniform float storm,flash,t,fly;
        uniform bool night;
        varying vec3 vPos;
        ${economy ? '' : cloudLight}
        void main(){
          vec3 d=normalize(vPos);
          float angle=atan(d.x,-d.z)/6.2831853;
          float y=asin(clamp(d.y,-1.,1.))/3.14159265;
          vec2 uv=vec2(fract(.438+angle),.48+y);
          vec3 clouds=texture2D(panorama,uv).rgb;
          // Cross-fade at the meridian and zenith so the panorama has no visible edge.
          float other=uv.x<.5?.999-uv.x:1.001-uv.x;
          clouds=mix(clouds,texture2D(panorama,vec2(other,uv.y)).rgb,.5*(1.-smoothstep(0.,.03,min(uv.x,1.-uv.x))));
          clouds=mix(clouds,vec3(.125,.155,.205),smoothstep(.88,1.,d.y));
          vec3 sun=normalize(vec3(-32.,51.,-167.));
          float ds=length(d-sun);
          vec3 light=vec3(1.,.796,.56);
          vec3 balanced=mix(vec3(dot(clouds,vec3(.2126,.7152,.0722))),clouds,.52);
          vec3 color=balanced*vec3(.96,1.04,1.13)+light*(.18*exp(-ds*4.)+.54*exp(-ds*18.)+2.5*exp(-ds*76.));
          color=mix(color,mix(vec3(.045,.127,.164),vec3(.62,.54,.48),smoothstep(-.44,.05,d.y)),fly*(1.-smoothstep(-.015,.15,d.y)));
          if(night) {
            float l=dot(clouds,vec3(.25,.58,.17));
            color=vec3(.007,.013,.032)+vec3(.077,.149,.27)*l;
            color+=vec3(.54,.74,1.)*(.09*exp(-ds*8.)+1.6*(1.-smoothstep(.017,.02,ds)));
          }
          if(storm>.001) {
            vec2 layer=d.xz/max(.09,d.y+.18);
            float lightField=texture2D(skyNoise,layer*.125-vec2(t*.012,0.)).r;
            lightField+=.29*texture2D(skyNoise,layer*.36-vec2(t*.014,0.)).r;
            float value=dot(clouds,vec3(.2126,.7152,.0722));
            vec3 veil=mix(vec3(.29,.344,.39),vec3(.048,.066,.094),smoothstep(.0,.56,d.y));
            veil*=.62*lightField+.47+value*.64;
            veil*=night?.21:1.;
            veil+=vec3(.57,.72,.93)*flash*lightField;
            color=mix(color,veil,storm*.93);
          }
          ${economy ? '' : 'color=skyLayer(color,d,sun);'}
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    }),
  )
  sky.renderOrder = 10
  sky.frustumCulled = false
  const water = new T.Mesh(
    economy ? new T.PlaneGeometry(1800, 1800) : swellGrid(),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: economy
        ? `
      varying vec3 vPos;
      void main(){
        vPos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      }`
        : waterVertex,
      defines: economy ? {} : { WAVES: 1 },
      fragmentShader: `
      uniform sampler2D skyNoise;
      uniform sampler2D panorama;
      uniform float t,storm,flash,fly;
      uniform bool night;
      varying vec3 vPos;
      ${economy ? '' : seaScattering}
      void main() {
        vec2 positionOnSea=vPos.xz;
        #ifdef WAVES
          positionOnSea+=flightShift.xz;
        #endif
        vec2 uv=positionOnSea*vec2(.029,.086);
        vec3 dir=normalize(vPos-cameraPosition);
        vec2 ripple=vec2(
          texture2D(skyNoise,uv+vec2(.015,.018)*t).r,
          texture2D(skyNoise,uv.yx*1.76-vec2(.034,.009)*t).g
        )-.5;
        vec3 n=normalize(vec3(ripple.x*.27,1.,ripple.y*.66));
        #ifdef WAVES
          vec2 crossSea=texture2D(skyNoise,uv.yx*2.7+vec2(.024,-.031)*t).rg-.5;
          vec2 slope=wave.xy+ripple*vec2(.34,.51)+crossSea*vec2(.053,-.08);
          n=normalize(vec3(-slope.x,1.,-slope.y));
        #endif
        vec3 refl=reflect(dir,n);
        vec2 proj=vec2(.438+atan(refl.x,-refl.z)/6.2831853,.48+asin(abs(refl.y))*.31831);
        vec3 sky=texture2D(panorama,proj).rgb;
        float glare=pow(max(0.,dot(refl,normalize(vec3(-32.,51.,-167.)))),225.);
        vec3 color=mix(vec3(.016,.052,.059),sky,.24+.63*pow(1.-abs(dir.y),4.));
        color+=vec3(1.,.50,.19)*glare*3.;
        #ifdef WAVES
          color=waterColumn(dir,n,sky,glare,positionOnSea,ripple);
        #endif
        if(night)color=vec3(.08,.14,.29)*dot(color,vec3(.26,.65,.09));
        float radius=length(vPos-cameraPosition);
        vec2 uvHorizon=vec2(.438+atan(dir.x,-dir.z)/6.2831853,.48+asin(dir.y)*.31831);
        vec3 photo=texture2D(panorama,uvHorizon).rgb;
        if(night)photo=vec3(.007,.013,.032)+vec3(.077,.149,.27)*dot(photo,vec3(.25,.58,.17));
        else photo=photo*1.35+vec3(1.,.57,.246)*.30*exp(-4.*length(dir-normalize(vec3(-32.,51.,-167.))));
        color=mix(color,photo,smoothstep(180.,355.,length(vPos.xz-cameraPosition.xz)));
        vec3 outer=mix(vec3(.037,.096,.117),vec3(.49,.436,.369),smoothstep(-.64,.04,dir.y));
        vec3 ocean=mix(vec3(.014,.062,.083),sky,.07)+vec3(1.,.51,.21)*glare*1.35;
        ocean+=.06*texture2D(skyNoise,vPos.xz*.0033).r;
        color=mix(color,mix(ocean,outer,smoothstep(120.,392.,length(vPos.xz-cameraPosition.xz)))*(night?.091:1.),fly);
        color=mix(color,mix(vec3(.045,.127,.164),vec3(.62,.54,.48),smoothstep(-.44,.05,dir.y)),fly*smoothstep(319.,498.,radius)*(night?0.:1.));
        vec3 stormLight=vec3(.18,.24,.31)*(.4+dot(color,vec3(.2,.6,.2))*.85);
        color=mix(color,stormLight*(night?.25:1.)+vec3(.24,.31,.39)*flash,.92*storm);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  water.renderOrder = 9
  water.rotation.x = -Math.PI * 0.5
  // Brume entre l'appareil et les dernières rangées de bâtiments. Plus
  // on regarde à la verticale, plus les repères au sol restent dégagés.
  const mist = new T.Mesh(
    new T.PlaneGeometry(1340, 1340),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec3 world;
      void main(){world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.); }`,
      fragmentShader: `varying vec3 world;uniform float t,fly;
      uniform sampler2D skyNoise; uniform bool night;
      void main(){
        vec3 dir=normalize(world-cameraPosition);
        vec2 uv=world.xz*.0023+vec2(.002,-.009)*t;
        float n=texture2D(skyNoise,uv).r+.36*texture2D(skyNoise,uv*2.7).r;
        float horizon=1.-smoothstep(.0,.54,abs(dir.y));
        float wisp=smoothstep(.71,.951,n)*(.112+.41*horizon);
        vec3 tint=mix(vec3(.48,.50,.53),vec3(.99,.88,.71),n);
        if(night)tint*=vec3(.055,.078,.115);
        gl_FragColor=vec4(tint,fly*(wisp+.26*horizon));
        #include <colorspace_fragment>
      }`,
    }),
  )
  mist.rotation.x = -Math.PI * 0.5
  sky.name = economy ? 'Panorama' : 'Cumulus maritimes'
  water.name = economy ? 'Eau calme' : 'Houle côtière'
  parent.add(sky, water, mist)
  return (time, inCabin, rain, flash, path, viewHeight = 0, boat, motion = true, cellar = false) => {
    uniforms.flightShift.value.set(path?.x ?? 0, path?.y ?? 0, path?.z ?? 0)
    uniforms.surge.value = boat ? Math.min(1, Math.abs(boat.speed) / 8) : 0
    if (boat) uniforms.vessel.value.set(boat.x, boat.z, -Math.sin(boat.yaw), -Math.cos(boat.yaw))
    uniforms.fly.value = path ? 1 : Math.min(1, Math.max(0, (viewHeight - 9) / 58))
    mist.visible = !!(path || viewHeight > 51)
    mist.position.y = path ? -path.y * 0.6 : viewHeight * 0.39
    uniforms.t.value = motion ? time : 0
    uniforms.storm.value = rain
    uniforms.flash.value = flash
    // Les caves passent sous le niveau de la mer sans prendre l'eau.
    water.visible = !cellar && (!path || !['paris', 'alps'].includes(path.op))
    water.position.y = path ? -path.y - 2 : -2
  }
}

// Batching des halos et particules animées. Le même quad est répété face caméra.
function billboards(parent, map, count, additive, clock = null) {
  const geo = new T.InstancedBufferGeometry()
  const ref = new T.PlaneGeometry(1, 1)
  geo.setIndex(ref.index)
  geo.setAttribute('position', ref.attributes.position)
  geo.setAttribute('uv', ref.attributes.uv)
  const coords = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  const tints = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  geo.setAttribute('coords', coords)
  geo.setAttribute('tints', tints)
  geo.instanceCount = count
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
    uniforms: { tex: { value: map }, additive: { value: additive }, clock },
    defines: clock ? { FIRE: 1 } : {},
    vertexShader: `
      attribute vec4 coords, tints;
      varying vec4 tint;
      varying vec2 vUV;
      void main(){
        vec4 mv=modelViewMatrix*vec4(coords.xyz,1.);
        mv.xy+=position.xy*coords.w;
        gl_Position=projectionMatrix*mv;
        tint=tints;
        tint.a*=smoothstep(.12,1.25,-mv.z)*(1.-smoothstep(66.,158.,-mv.z));
        vUV=uv;
      }`,
    fragmentShader: `
      uniform sampler2D tex;
      uniform bool additive;
      uniform float clock;
      varying vec4 tint;
      varying vec2 vUV;
      void main(){
        #ifdef FIRE
        vec2 p=vec2(vUV.x-.5,vUV.y);
        vec2 advect=vec2(0.,-clock*.43);
        float drift=texture2D(tex,p*.41+advect).r-.5;
        p.x+=p.y*(drift*.48-.085);
        float noise=texture2D(tex,p*vec2(.7,.44)+advect*.82).r;
        float fine=texture2D(tex,p*vec2(1.7,.67)+advect*1.28).r;
        float heat=noise*.8+fine*.48-abs(p.x)*1.6-p.y*.68;
        float a=smoothstep(.04,.31,heat)*smoothstep(0.,.16,p.y)*(1.-smoothstep(.76,1.,p.y));
        vec3 color=mix(vec3(1.,.04,.002),vec3(3.2,1.31,.11),smoothstep(.22,.57,heat));
        gl_FragColor=vec4(color,a*tint.a);
        #else
        float n=texture2D(tex,vUV).r;
        float a=additive?texture2D(tex,vUV).a:smoothstep(.03,.38,n-length(vUV-.5));
        gl_FragColor=vec4(tint.rgb,a*tint.a);
        #endif
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.frustumCulled = false
  mesh.renderOrder = additive ? 4 : 2
  parent.add(mesh)
  const color = new T.Color()
  return function set(i, x, y, z, size, tint, alpha) {
    color.set(tint)
    coords.setXYZW(i, x, y, z, size)
    tints.setXYZW(i, color.r, color.g, color.b, alpha)
    if (i === 0) coords.needsUpdate = tints.needsUpdate = true
  }
}

export function effects(plane, city, textures, random, night) {
  const fires = obstacles.filter((o) => o.kind === 'car' && o.style === 2)
  fires.push({ x: wreck.x - 0.6, z: wreck.z - 5.6 })
  const noise = clouds(random)
  const clock = { value: 0 }
  const flames = billboards(city, noise, fires.length, true, clock)
  const glow = billboards(plane, textures.flare, 14, true)
  const halos = billboards(city, textures.flare, 12 + 2 * fires.length + 2 * exits.length, true)
  const smoke = billboards(city, noise, 18 * fires.length + 12 * exits.length, false)
  const embers = billboards(city, textures.flare, 16 * fires.length, true)
  return (time, inCabin, yardActive = false) => {
    const t = time
    if (inCabin) {
      let i = 0
      for (const s of [-1, 1]) {
        for (let j = 0; j < 6; j++)
          glow(i++, s * 1.09, 2.22, -3.97 + j * 2.083, 0.94, j % 2 ? 0xff2a04 : 0xffd69f, 0.23)
        glow(i++, s * 1.211, 1.727, -4.155, 0.82, 0x68ffbe, 0.63)
      }
      return
    }
    let i = 0,
      j = 0,
      k = 0
    for (const { x, z, kind } of exits) {
      const power = kind === 'yard' && !yardActive ? 0 : 1
      for (const s of [-1, 1]) {
        halos(
          i++,
          x + 5 * s,
          1.25,
          z,
          3.8,
          kind === 'boat' ? 0x43bcff : 0x35ffce,
          power * (0.83 + Math.sin(t * 4) * 0.17),
        )
        for (let n = 0; n < 6; n++) {
          const a = ((n + t * 1.6) % 6) / 6
          smoke(
            j++,
            x + 5 * s + a * 0.66,
            1.35 + 5 * a,
            z + 0.35 * Math.sin(a * 7),
            0.7 + 2 * a,
            kind === 'boat' ? 0x62caff : 0x39e6ac,
            power * (1 - a) * 0.44,
          )
        }
      }
    }
    for (let z = -67; z <= 72; z += 24)
      for (const s of [-1, 1]) halos(i++, s * 6, 7.01, z, 4.2, 0xffbb60, night ? 0.85 : 0.19)
    clock.value = t
    for (const [index, { x, z }] of fires.entries()) {
      flames(index, x, 1.75, z, 2.38 + 0.17 * Math.sin(10 * t + x), 0xffffff, 0.9)
      halos(i++, x, 1.75, z, 7 + Math.sin(t * 12 + x), 0xff5211, 0.65)
      halos(i++, x, 1.46, z, 3.8, 0xffb629, 0.98)
      for (let n = 0; n < 18; n++) {
        const a = ((n + t * 2.5) % 18) / 18
        const rise = 24 * a
        smoke(
          j++,
          x + rise * 0.29 + Math.sin(a * 20 + t * 0.8) * 0.69,
          1.5 + rise,
          z + Math.sin(t * 0.6 + n) * 0.58,
          2.35 + rise * 0.58,
          a < 0.07 ? 0xff8627 : night ? 0x101622 : 0x333333,
          (1 - a) * 0.84,
        )
      }
      for (let n = 0; n < 16; n++) {
        const a = ((n + t * 6) % 16) / 16
        embers(
          k++,
          x + Math.sin(n * 1.9 + t * a) * 1.3 + a * 2,
          1.17 + a * 6,
          z + Math.sin(n * 6) * 1.6,
          0.18 + a * 0.1,
          0xff7025,
          1 - a,
        )
      }
    }
  }
}
