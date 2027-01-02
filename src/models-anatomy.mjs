import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector3,
  CatmullRomCurve3,
  TubeGeometry,
  SphereGeometry,
  Color,
  Mesh,
  MeshStandardMaterial,
  DoubleSide,
} from 'three'

// One cached, indexed surface per opening. Local coordinates are relative
// to the chest bone. No CPU vertex skinning, textures or per-frame allocation.
const tissue = new MeshStandardMaterial({ vertexColors: true, roughness: 0.31, side: DoubleSide })
// A metric, bind-space texture follows the rib or intestinal loop as it
// moves. The glossy streaks are broken by darker clots and dry edges.
tissue.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec3 opening;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nopening=position;')
  shader.fragmentShader =
    `
 varying vec3 opening;
 float poreHash(vec3 v){
   v=fract(v*vec3(.1031,.103,.0973));
   v+=dot(v,v.yzx+33.33);
   return fract((v.x+v.y)*v.z);
 }
 float clot(vec3 p){
   vec3 cell=floor(p),a=fract(p);
   a=a*a*(3.-2.*a);
   vec4 layer=vec4(poreHash(cell),poreHash(cell+vec3(0,1,0)),poreHash(cell+vec3(0,0,1)),poreHash(cell+vec3(0,1,1)));
   cell.x+=1.;
   vec4 layer2=vec4(poreHash(cell),poreHash(cell+vec3(0,1,0)),poreHash(cell+vec3(0,0,1)),poreHash(cell+vec3(0,1,1)));
   vec4 x=mix(layer,layer2,a.x);
   vec2 y=mix(x.xz,x.yw,a.y);
   return mix(y.x,y.y,a.z);
 }
 ` +
    shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `
 #include <roughnessmap_fragment>
 vec3 q=opening*119.;
 float dried=clot(q*.42);
 float stain=clot(q+vec3(2.,dried*.84,6.));
 float grain=clot(q*4.8);
 float inner=1.-smoothstep(-.046,.007,opening.z);
 float dark=smoothstep(.35,.76,stain*.44+dried*.47+grain*.19);
 vec3 tint=mix(vec3(.94,.89,.83),vec3(.30,.055,.083),dark);
 diffuseColor.rgb*=tint*vec3(.72,.58,.56)*(.42+.75*inner)*(.72+grain*.51);
 roughnessFactor=clamp(.238+.18*stain+.23*grain+.087*dark,.19,.64);
 `,
    )
}
const surfaces = new Map()
function wound(bit) {
  if (surfaces.has(bit)) return surfaces.get(bit)
  const vertices = [],
    colors = [],
    indices = []
  function append(geometry, tone) {
    const offset = vertices.length / 3,
      p = geometry.attributes.position
    const c = new Color(tone)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i)
      const grain =
        0.8 +
        0.24 * Math.cos(141 * x + 102 * y) * Math.sin(76 * z - 115 * y) +
        0.13 * Math.sin(429 * x + 335 * y + 191 * z)
      const strand = 0.0017 * Math.cos(y * 178 + x * 104) * Math.sin(z * 177 - y * 120)
      vertices.push(x + strand, y - 0.53 * strand, z + strand)
      colors.push(c.r * grain, c.g * grain * grain, c.b * grain)
    }
    for (const i of geometry.index.array) indices.push(offset + i)
  }
  const tube = (path, r, color, closed = false) => {
    const curve = new CatmullRomCurve3(
      path.map((p) => new Vector3(...p)),
      closed,
    )
    append(new TubeGeometry(curve, path.length * (closed ? 1 : 3), r, 7, closed), color)
  }
  const ball = (x, y, z, rx, ry, rz, c) =>
    append(new SphereGeometry(1, 15, 11).scale(rx, ry, rz).translate(x, y, z), c)
  const gut = bit === 32
  const w = gut ? 0.132 : 0.102,
    h = gut ? 0.101 : 0.116
  // Tapered dark cavity, torn fascia and islands of subcutaneous fat.
  ball(0, 0, 0.043, w * 1.04, h * 1.04, 0.046, 0x360e11)
  const border = []
  for (let i = 0; i < 42; i++) {
    const t = (i * Math.PI) / 21,
      k = 0.91 + 0.047 * Math.sin(7 * t) + 0.031 * Math.sin(13 * t)
    const x = Math.cos(t) * k * w,
      y = Math.sin(t) * k * h,
      z = 0.01 * Math.cos(9 * t) + 0.2 * x * x
    border.push([x, y, z])
    if (i % 3 === 1) {
      // Lambeaux qui débordent sur l'étoffe, de longueur inégale.
      const far = 1.06 + 0.16 * Math.abs(Math.sin(5.1 * i))
      tube([[x * 0.82, y * 0.84, z - 0.006], [x, y, z - 0.012], [x * far, y * far - 0.01, z - 0.004]], 0.0036, 0x4f1715)
    }
    if (i % 5 === 1) ball(x, y, z, 0.01, 0.006, 0.008, i % 3 ? 0x9a5c42 : 0x6e2f2c)
  }
  tube(border, 0.0075, 0x4a1513, true)
  tube(
    border.map(([x, y, z]) => [0.88 * x, 0.88 * y, z - 0.004]),
    0.006,
    0x581621,
    true,
  )
  if (gut) {
    ball(-0.032, 0.043, 0, 0.068, 0.035, 0.02, 0x652627)
    // Adjacent loops at different depths avoid a repeating spiral.
    tube(
      [
        [-0.074, 0.042, 0],
        [-0.091, 0.002, -0.006],
        [-0.069, -0.051, -0.017],
        [-0.037, -0.044, -0.035],
        [-0.054, 0.015, -0.034],
        [-0.014, 0.054, -0.02],
        [0.052, 0.04, -0.006],
        [0.086, 0.008, -0.017],
        [0.067, -0.056, -0.02],
        [0.047, -0.044, -0.04],
        [0.056, 0.011, -0.042],
        [0.021, 0.009, -0.047],
        [0.017, -0.062, -0.06],
        [-0.014, -0.086, -0.073],
        [-0.012, -0.038, -0.049],
        [0.003, 0.009, -0.028],
      ],
      0.016,
      0xb35e56,
    )
    tube(
      [
        [-0.085, 0.024, -0.009],
        [-0.038, 0.017, -0.051],
        [0.033, 0.036, -0.042],
        [0.067, 0.01, -0.062],
        [0.04, -0.056, -0.064],
        [0.002, -0.052, -0.08],
        [-0.033, -0.025, -0.054],
        [-0.072, -0.037, -0.02],
      ],
      0.0095,
      0x954441,
    )
    tube(
      [
        [0.064, 0.017, -0.057],
        [0.052, -0.007, -0.06],
        [0.031, -0.018, -0.054],
        [0.023, -0.043, -0.075],
        [0.01, -0.074, -0.1],
        [-0.008, -0.088, -0.088],
      ],
      0.0021,
      0x661528,
    )
    tube(
      [
        [0.016, -0.057, -0.083],
        [-0.008, -0.053, -0.081],
        [-0.024, -0.042, -0.067],
        [-0.053, -0.028, -0.057],
      ],
      0.0018,
      0x51202b,
    )
    tube(
      [
        [-0.053, 0.035, -0.028],
        [-0.067, 0.014, -0.02],
        [-0.084, -0.006, -0.03],
        [-0.071, -0.056, -0.031],
        [-0.039, -0.049, -0.051],
      ],
      0.0033,
      0xd18d70,
    )
    tube(
      [
        [-0.05, 0.038, -0.041],
        [-0.015, 0.031, -0.052],
        [0.012, -0.02, -0.066],
        [0.014, -0.076, -0.073],
      ],
      0.0024,
      0x67202a,
    )
  } else {
    ball(-0.037, 0.005, 0.006, 0.048, 0.077, 0.034, 0x6e2933)
    ball(0.03, 0.017, 0.007, 0.048, 0.078, 0.036, 0x763637)
    ball(0.012, -0.018, -0.015, 0.037, 0.053, 0.026, 0x76232b)
    for (let i = 0; i < 5; i++) {
      const y = 0.061 - 0.031 * i
      for (const s of [-1, 1]) {
        const x = 0.091 * s * (1 - 0.024 * (i - 2) ** 2)
        const end = i === 2 && s < 0 ? 0.051 : 0.008 + 0.011 * Math.cos(7 * i + s)
        const tipY = y - 0.012 + 0.004 * s
        ball(end * s, tipY, -0.042, 0.007, 0.0065, 0.008, 0x9b6552)
        if ((i + s) % 2)
          tube(
            [
              [x * 0.71, y - 0.004, -0.027],
              [x * 0.5, y - 0.008, -0.046],
              [end * s, tipY, -0.049],
              [end * s - 0.003, tipY - 0.016, -0.045],
            ],
            0.0032,
            0x822726,
          )
        tube(
          [
            [x, y + 0.011, 0.017],
            [x * 0.86, y, -0.021],
            [x * 0.58, y - 0.007, -0.035],
            [end * s, y - 0.012 + 0.004 * s, -0.042],
          ],
          0.0078,
          0xc7aa88,
        )
        tube(
          [
            [x, y, 0.013],
            [x * 0.86, y - 0.009, -0.02],
            [x * 0.58, y - 0.016, -0.032],
          ],
          0.0033,
          0x912e2b,
        )
      }
    }
    tube(
      [
        [0.009, 0.095, -0.01],
        [0.003, 0.042, -0.045],
        [0.011, 0.016, -0.049],
        [-0.002, -0.018, -0.038],
      ],
      0.0125,
      0xc6a07c,
    )
  }
  const surface = new BufferGeometry()
  surface.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  surface.setAttribute('color', new Float32BufferAttribute(colors, 3))
  surface.setIndex(indices)
  surface.computeVertexNormals()
  surfaces.set(bit, surface)
  return surface
}
const zones = [32, 64]
const patterns = [0, 32, 0, 96, 0, 0, 64, 0]
export function anatomy(b, serial, weathered) {
  const shown = {}
  return (opened, nearby, gore, dead, time, speed) => {
    const mask = nearby && gore ? opened | (weathered ? patterns[serial & 7] : 0) : 0
    for (const bit of zones) {
      let piece = shown[bit]
      if (!(mask & bit)) {
        if (piece) piece.visible = false
        continue
      }
      if (!piece) {
        piece = shown[bit] = new Mesh(wound(bit), tissue)
        piece.name = bit === 32 ? 'viscera' : 'rib-cage'
        if (bit === 32) piece.position.set(-0.014, 0.065, -0.113)
        else piece.position.set(0.055, 0.291, -0.126)
        piece.receiveShadow = true
        b.chest.add(piece)
      }
      piece.visible = true
      const motion = dead ? 0 : Math.min(1, speed * 0.45)
      piece.rotation.z = motion * 0.042 * Math.sin(9 * time + serial)
      piece.scale.z =
        1 + (dead ? 0 : 0.05 * Math.sin(3.2 * time + serial) + motion * 0.08 * Math.sin(7 * time))
    }
    return mask
  }
}
