import * as T from 'three'
import { paint } from './world-art.mjs'
import { exits } from './world-layout.mjs'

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

export function atmosphere(parent, night, random) {
  const noise = clouds(random)
  const uniforms = {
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
        uniform sampler2D skyNoise;
        uniform bool night;
        uniform float t;
        varying vec3 vPos;
        void main(){
          vec3 d=normalize(vPos);
          float h=max(0.,d.y);
          vec3 sun=normalize(vec3(.043,.124,-1.));
          float ds=length(d-sun);
          vec3 edge=night?vec3(.044,.075,.123):vec3(1.,.49,.23);
          vec3 top=night?vec3(.003,.007,.03):vec3(.027,.109,.195);
          vec3 sky=mix(edge,top,pow(smoothstep(0.,.85,h),.46));
          vec2 uv=d.xz/(h+.08)*.1;
          uv.x+=t*.002;
          float n=texture2D(skyNoise,uv).r*.82+texture2D(skyNoise,uv*4.).r*.18;
          float cover=smoothstep(.435,.67,n)*smoothstep(.0,.24,h);
          vec3 shade=night?vec3(.008,.015,.031):mix(vec3(1.,.66,.47),vec3(.132,.17,.23),smoothstep(.41,.69,n));
          sky=mix(sky,shade,cover);
          vec3 light=night?vec3(.56,.82,1.):vec3(1.,.44,.14);
          float glow=exp(-ds*5.5)*(night?.26:1.35);
          sky+=light*(glow+3.*exp(-ds*39.))*(1.-cover*.77);
          sky+=vec3(2.6)*(1.-smoothstep(.039,.042,ds))*(1.-cover*.6);
          // La ligne de crête des calanques se détache dans la brume.
          vec2 coast=d.xz*1.77;
          float ridge=texture2D(skyNoise,coast,4.).r*.32+texture2D(skyNoise,coast*2.,3.).r*.06-.123;
          float ridge2=texture2D(skyNoise,coast+.2,3.).r*.25-.106;
          sky=mix(sky,mix(edge,top,.39),1.-smoothstep(ridge-.003,ridge,d.y));
          sky=mix(sky,mix(edge,top,.6),1.-smoothstep(ridge2-.002,ridge2,d.y));
          sky=mix(sky,mix(edge,top,.49),1.-smoothstep(-.02,.04,d.y));
          gl_FragColor=vec4(sky,1.);
          #include <colorspace_fragment>
        }`,
    }),
  )
  sky.renderOrder = 10
  sky.frustumCulled = false
  const water = new T.Mesh(
    new T.PlaneGeometry(800, 800),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
      varying vec3 vPos;
      void main(){
        vPos=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      }`,
      fragmentShader: `
      uniform sampler2D skyNoise;
      uniform float t;
      uniform bool night;
      varying vec3 vPos;
      void main() {
        vec2 uv=vPos.xz*vec2(.01,.088);
        vec3 dir=normalize(vPos-cameraPosition);
        float n=texture2D(skyNoise,uv+vec2(.02,.012)*t).r;
        vec3 water=night?vec3(.01,.02,.04):vec3(.05,.16,.19);
        vec3 haze=night?vec3(.044,.075,.123):vec3(.55,.35,.23);
        vec3 color=mix(water*(.5+n),haze,pow(1.-abs(dir.y),5.));
        float glare=smoothstep(.985,1.,dot(normalize(dir.xz),normalize(vec2(.043,-1.))));
        color+=haze*glare*2.35*smoothstep(.42,.64,n);
        vec3 horizon=night?vec3(.024,.042,.078):vec3(.523,.303,.213);
        color=mix(color,horizon,smoothstep(164.,287.,length(vPos-cameraPosition)));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  water.renderOrder = 9
  water.rotation.x = -Math.PI * 0.5
  parent.add(sky, water)
  return (time, inCabin) => {
    uniforms.t.value = time
    water.position.y = inCabin ? -62 : -2
  }
}

// Batching des halos et particules animées. Le même quad est répété face caméra.
function billboards(parent, map, count, additive) {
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
    uniforms: { tex: { value: map }, additive: { value: additive } },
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
      varying vec4 tint;
      varying vec2 vUV;
      void main(){
        float n=texture2D(tex,vUV).r;
        float a=additive?texture2D(tex,vUV).a:smoothstep(.03,.38,n-length(vUV-.5));
        gl_FragColor=vec4(tint.rgb,a*tint.a);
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
  const fires = [
    [-7, -27],
    [36, -4],
    [-8, 36],
    [-61, 18],
    [-13, -89],
    [49, -73],
  ]
  const glow = billboards(plane, textures.flare, 14, true)
  const halos = billboards(city, textures.flare, 30, true)
  const smoke = billboards(city, clouds(random), 144, false)
  const embers = billboards(city, textures.flare, 96, true)
  return (time, inCabin) => {
    const t = time
    if (inCabin) {
      let i = 0
      for (const s of [-1, 1]) {
        for (let j = 0; j < 6; j++)
          glow(i++, s * 2.7, 2.65, -7.33 + j * 2.68, 2.9, 0xff1a04, 0.42 + Math.sin(t * 5 + j * 0.7) * 0.18)
        glow(i++, s * 2.5, 2.86, -7.64, 1.45, 0x68ffbe, 0.8)
      }
      return
    }
    let i = 0,
      j = 0,
      k = 0
    for (const { x, z } of exits) {
      for (const s of [-1, 1]) {
        halos(i++, x + 5 * s, 1.25, z, 3.8, 0x35ffce, 0.83 + Math.sin(t * 4) * 0.17)
        for (let n = 0; n < 6; n++) {
          const a = ((n + t * 1.6) % 6) / 6
          smoke(
            j++,
            x + 5 * s + a * 0.66,
            1.35 + 5 * a,
            z + 0.35 * Math.sin(a * 7),
            0.7 + 2 * a,
            0x39e6ac,
            (1 - a) * 0.44,
          )
        }
      }
    }
    for (let z = -67; z <= 72; z += 24)
      for (const s of [-1, 1]) halos(i++, s * 6, 7.01, z, 4.2, 0xffbb60, night ? 0.85 : 0.19)
    for (const [x, z] of fires) {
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
