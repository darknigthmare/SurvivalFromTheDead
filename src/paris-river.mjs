import * as T from 'three'
import { paint } from './world-art.mjs'

const sill = 0x92877a,
  brass = 0xb9a26e,
  stone = 0xb4a28d,
  iron = 0x323d46
const tau = 2 * Math.PI

export function daylight(parent) {
  const dome = new T.Mesh(
    new T.SphereGeometry(1, 32, 14),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
    varying vec3 sky;
    void main(){
       sky=position;
       gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
    }
    `,
      fragmentShader: `
      varying vec3 sky;
      float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float n(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 dir=normalize(sky);
        vec2 p=dir.xz/max(.06,dir.y+.08);
        vec2 q=vec2(p.x*1.76,p.y*3.1);
        float cloud=.51*n(q)+.29*n(q*2.35)+.12*n(q*6.2)+.08*n(q*15.3);
        float sun=max(0.,dot(dir, normalize(vec3(-96.,85.,79.))));
        vec3 light=mix(vec3(.114,.23,.39),vec3(.91,.814,.679),smoothstep(.35,.68,cloud));
        light+=vec3(1.,.72,.47)*(.8*pow(sun,9.)+pow(sun,55.)+7.*pow(sun,1600.));
        gl_FragColor=vec4(mix(vec3(.72,.584,.44),light,smoothstep(-.05,.42,dir.y)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  dome.userData.parisSky = true
  dome.frustumCulled = false
  dome.renderOrder = -111
  parent.add(dome)
}

export function lattice(b) {
  // Silhouette diurne originale en treillis. Quatre piles cintrées, deux
  // plateformes et un mât radio, visibles depuis le boulevard et le fleuve.
  const { box, beam, pipe } = b
  const x = -68,
    z = -203
  const steel = 0x3c3934,
    brown = 0x58483b
  const levels = [
    [0, 21, 5],
    [6, 17, 4.4],
    [12, 14, 4],
    [19, 10.5, 3],
    [24, 9, 2.5],
    [30, 7.44, 2.4],
    [36, 6.12, 2.15],
    [41, 5, 1.58],
    [48, 4.17, 1.23],
    [56, 3.54, 0.99],
    [63, 3.12, 0.87],
    [71, 2.56, 0.84],
    [78, 2.14, 0.73],
    [85, 1.93, 0.62],
    [92, 1.82, 0.52],
  ]
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      box(x + 21 * s, 1.84, z + 21 * t, 8, 3.68, 8, stone, 0, 0, 0, 'rough')
      for (let i = 1; i < levels.length; i++) {
        const point = (k, a = 0, d = 0) => {
          const [h, r, w] = levels[k]
          return [x + s * (r + a * w * 0.5), h, z + t * (r + d * w * 0.5)]
        }
        const width = i < 7 ? 0.67 : 0.29
        for (const u of [-1, 1])
          for (const v of [-1, 1]) {
            beam(...point(i - 1, u, v), ...point(i, u, v), width, steel)
          }
        beam(...point(i - 1, -1, 1), ...point(i, 1, 1), width * 0.71, brown)
        beam(...point(i - 1, 1, 1), ...point(i, -1, 1), width * 0.71, brown)
        beam(...point(i - 1, 1, -1), ...point(i, 1, 1), width * 0.71, brown)
        beam(...point(i - 1, 1, 1), ...point(i, 1, -1), width * 0.71, brown)
        if (i > 7) {
          const [h, r] = levels[i],
            [H, R] = levels[i - 1]
          beam(x + s * R, H, z + t * R, x - s * r, h, z + t * r, 0.21, steel)
          beam(x + s * R, H, z + t * R, x + s * r, h, z - t * r, 0.21, steel)
        }
      }
    }
  for (const s of [-1, 1])
    for (let n = 0; n < 20; n++) {
      const arc = (i) => {
        const a = -1 + i * 0.1
        return [x + a * 16, 6 + 12.96 * Math.sqrt(1 - a * a), z + s * (16 - 6.46 * Math.sqrt(1 - a * a))]
      }
      beam(...arc(n), ...arc(n + 1), 0.87, brown)
      const [X, Y, Z] = arc(n)
      if (Y < 18) beam(X, Y, Z, X, 19, z + s * 9.85, 0.19, brown)
    }
  for (const [y, w, h] of [
    [19, 27, 2.46],
    [41, 14.4, 1.89],
    [93, 6.42, 3.38],
  ]) {
    box(x, y, z, w, h, w, steel)
    box(x, y + h * 0.45, z, w + 0.45, 0.41, w + 0.45, brown)
    box(x, y + h * 0.63, z, w * 0.94, 0.48, w * 0.94, 0x776659)
  }
  pipe(x, 96, z, 3.42, 4, steel)
  pipe(x, 101, z, 0.62, 9, steel)
  pipe(x, 107, z, 0.27, 4, 0x514b44)
}

function outskirts(b, random) {
  const { box } = b
  // Quartiers lointains séparés par des rues. Le plan du fleuve reste
  // libre entre les berges pour le survol et l’arrivée de la vedette.
  box(0, -1.7, 371, 1250, 2.7, 906, 0x6a6560, 0, 0, 0, 'rough')
  box(0, -1.9, -429, 1250, 2.7, 508, 0x827668, 0, 0, 0, 'rough')
  for (let row = -13; row <= 12; row++)
    for (let col = -14; col < 14; col++) {
      const x = col * 36 + 17,
        z = row * 33 + 16
      if (Math.abs(x) < 119 && z > -183 && z < 126) continue
      if (z < -62 && z > -200) continue
      if (Math.abs(x + 68) < 36 && z > -235 && z < -170) continue
      const h = 10 + Math.floor(random() * 4) * 3
      const w = 20 + random() * 11,
        d = 18 + random() * 10
      const tint = random() < 0.35 ? 0xae9f90 : 0xdbcabd
      box(x, h * 0.5 - 1, z, w, h, d, tint)
      if (Math.max(Math.abs(x), Math.abs(z)) < 325) {
        for (const sign of [-1, 1]) {
          b.wall(
            x,
            h * 0.5,
            z + sign * (d * 0.5 + 0.055),
            w,
            h,
            sign === 1 ? 0 : Math.PI,
            tint,
            'facade',
            2,
            h / 12,
          )
          b.wall(
            x + sign * (w * 0.5 + 0.055),
            h * 0.5,
            z,
            d,
            h,
            sign * Math.PI * 0.5,
            tint,
            'facade',
            2,
            h / 12,
          )
        }
      }
      box(x, h + 0.56, z, w - 0.65, 2.61, d - 0.65, random() < 0.5 ? 0x57616a : 0x716d69)
      box(x + 6, h + 2.35, z + 4, 2.36, 2.36, 1.25, stone)
    }
  for (const s of [-1, 1])
    for (let n = 0; n < 12; n++) {
      const x = -128 + 22 * n,
        z = s < 0 ? -183 : 112
      const h = 11 + 4 * (n % 2)
      if (s < 0 && Math.abs(x + 68) < 24) continue
      box(x, h * 0.5 - 0.4, z, 21.95, h, 14, stone)
      box(x, h + 0.54, z, 21.96, 2.08, 14.1, iron)
      b.wall(x, h * 0.5, z - 7.03 * s, 21.95, h, -s === 1 ? 0 : Math.PI, 0xe2d6c6, 'facade', 1.67, h / 12)
    }
}

function bridges(b) {
  const { box, beam, pipe } = b
  for (const sign of [-1, 1]) {
    const x = sign * 108
    box(x, 4.05, -127, 11, 1.17, 109, stone, 0, 0, 0, 'rough')
    for (let j = 0; j <= 4; j++) {
      const z = -79 - j * 24
      box(x, 0.71, z, 12.7, 6.81, 3.1, 0xaca394, 0, 0, 0, 'rough')
      for (const side of [-1, 1]) {
        const X = x + side * 5
        pipe(X, 7.16, z, 0.24, 5.21, iron)
        pipe(X, 9.97, z, 0.71, 1.12, 0xffddb4, 'lit')
        if (j >= 4) continue
        box(X, 5.35, z - 12, 0.31, 1.53, 24, stone)
        box(X, 6.24, z - 12, 0.48, 0.29, 24, iron)
        const arch = (i) => [
          X + 0.36 * side,
          -1.52 + Math.sin((i * Math.PI) / 14) * 5,
          z - 12 + Math.cos((i * Math.PI) / 14) * 11.65,
        ]
        for (let i = 0; i < 14; i++) {
          beam(...arch(i), ...arch(i + 1), 0.71, 0x85745f)
          const [a, y, d] = arch(i)
          beam(a, y, d, a, 3.92, d, 0.19, iron)
        }
      }
    }
  }
  box(0, -2, -80, 230, 4.11, 1, 0xa69581, 0, 0, 0, 'rough')
  for (const s of [-1, 1]) {
    box(s * 55, 0.45, -79.24, 102, 0.9, 0.72, stone, 0, 0, 0, 'rough')
    box(s * 55, 0.94, -79.24, 102, 0.13, 0.86, 0xd1c1af)
    for (let k = 0; k < 8; k++) box(s * (4 + k * 14), 0.57, -79.24, 1.13, 1.18, 1.08, sill)
  }
}

export function river(parent, z = -127) {
  const mat = new T.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 world;
      void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
    `,
    fragmentShader: `
      varying vec3 world;
      uniform float uTime;
      float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
      void main(){
        vec2 p=world.xz*vec2(.73,5.);
        float ripple=n(p+vec2(-uTime*.22,uTime*.53))*.74+n(p*3.+vec2(.1,-uTime*.8))*.26;
        vec3 normal=normalize(vec3(.09*(n(p*1.6)-.5),1.,(ripple-.5)*.49));
        vec3 eye=normalize(cameraPosition-world);
        vec3 reflected=reflect(-eye,normal);
        float sun=pow(max(0.,dot(reflected,normalize(vec3(.35,.41,-.89)))),122.);
        float bank=smoothstep(.03,.34,reflected.y);
        float fresnel=pow(1.-clamp(dot(eye,normal),0.,1.),2.);
        vec3 base=mix(vec3(.034,.079,.089),vec3(.081,.138,.144),ripple);
        base=mix(base,mix(vec3(.137,.152,.153),vec3(.5,.52,.53),bank),fresnel);
        base+=sun*vec3(1.,.836,.64)*2.;
        base=mix(base,vec3(.68,.58,.47),smoothstep(70.,347.,length(cameraPosition-world)));
        gl_FragColor=vec4(base,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const canal = new T.Mesh(new T.PlaneGeometry(1270, 100), mat)
  canal.rotation.x = -Math.PI * 0.5
  canal.position.set(0, -2, z)
  parent.add(canal)
  return (time) => {
    mat.uniforms.uTime.value = time
  }
}
export function quai(parent, b, random) {
  daylight(parent)
  outskirts(b, random)
  lattice(b)
  bridges(b)
  return river(parent)
}
