import { optics, reflections } from './models-optics.mjs'
import { limbBit } from './combat-limbs.mjs'
import { Vector2, Vector3, Vector4 } from 'three'
import { skin } from './models-surface.mjs'
import { pulse, ramp } from './models-motion.mjs'

const sides = [-1, 1]
const sq = (x) => x * x

// Lip, eyelid and glabella controllers are registered on both LODs. Fine
// geometry is restricted to the near mesh. The distant mesh uses the painted eyes. Nearby,
// the iris shader and lid bones share the same closure coefficient.
export function features(g, skull) {
  for (const s of sides) {
    g.joint('brow' + s, skull, s * 0.031, 1.654, -0.144)
    g.joint('cheek' + s, skull, s * 0.029, 1.581, -0.14)
    g.joint('lid' + s, skull, s * 0.033, 1.649, -0.135)
    if (g.distant) continue
    g.tile = skin
    let previous
    const n = 12
    for (let i = 0; i <= n; i++) {
      const u = (i / n) * 2 - 1,
        arch = Math.max(0, 1 - u * u)
      const x = 0.033 + 0.015 * u
      const socket = -0.058 - 0.092 * Math.sqrt(1 - sq(x / 0.078))
      const front = socket + 0.006 - 0.0013 * arch
      const y = 1.638 + 0.0051 * arch + 0.0007 * u
      const point = (dy, dz, t) => {
        const p = [s * x, y + dy, front + dz]
        p.uv = [0.52 + 0.079 * u, 0.145 + 0.046 * t]
        p.shade = 0.47 + 0.37 * t
        p.normal = new Vector3(s * x * 7, t * 0.56 - 0.36, -1).normalize()
        return p
      }
      const row = [
        point(0, -0.00075, 0.08),
        point(0.0026, -0.003, 0.39),
        point(0.0051, -0.0052, 0.75),
        point(0.008, 0.002, 1),
      ]
      if (previous)
        for (let k = 0; k < 3; k++) {
          const quad = [previous[k], previous[k + 1], row[k + 1], row[k]]
          g.face(k === 0 ? 0x9a7466 : 0xcbac99, ...(s === 1 ? quad : quad.reverse()))
        }
      previous = row
    }
    g.bone = skull
    // Broken capillaries run from the outer corner towards the orbital rim.
    for (let k = 0; k < 2; k++) {
      const edge = 0.048 + 0.005 * k
      g.tube(
        0x9e7664,
        [s * edge, 1.636 - 0.003 * k, -0.127 + 0.004 * k],
        [s * (edge + 0.007), 1.632 - 0.006 * k, -0.121 + 0.007 * k],
        0.00086,
        4,
        0.0002,
      )
    }
    // Alar crease at the nostril. Embedded in the bridge relief.
    g.oval(0x856151, 0.0113 * s, 1.586, -0.161, 0.0079, 0.0042, 0.0038, 6)
  }
  g.bone = skull
}

// Fold the facial tissues into the extra bones without adding skinning
// influences. Mandible and cheekbone weights are mutually exclusive.
export function expressionWeights(bones) {
  const brow = [-1, 1].map((s) => bones.findIndex((b) => b.name === 'brow' + s))
  const cheek = [-1, 1].map((s) => bones.findIndex((b) => b.name === 'cheek' + s))
  return (i, x, y, z, blend) => {
    if (z > -0.093 || Math.abs(x) > 0.069) return
    const s = x > 0 ? 1 : 0
    if (y >= 1.64 && y <= 1.684) {
      const amount = Math.exp(-sq((Math.abs(x) - 0.03) / 0.029) - sq((y - 1.656) / 0.012))
      blend(i, brow[s], amount * 0.954)
    } else if (y >= 1.574 && y <= 1.626) {
      const amount = Math.exp(-sq((Math.abs(x) - 0.03) / 0.015) - sq((y - 1.583) / 0.019))
      blend(i, cheek[s], 0.88 * amount)
    }
  }
}

export function expression(b, time, seed, strain, hurt, alarm, breath, sleep) {
  const cycle = (time + 0.173 * seed + 9.3) % (3.19 + 0.491 * Math.sin(seed))
  const blink = pulse(cycle, 0.014, 0.078, 0.195)
  const tension = Math.min(1, 0.11 + 0.81 * strain + 0.62 * hurt)
  for (const s of sides) {
    const asymmetric = 0.43 + 0.57 * Math.sin(time * 1.52 + seed + s)
    const close = Math.min(1, blink + sleep + 0.128 * tension + hurt * 0.713)
    const brow = b['brow' + s]
    brow.rotation.z = s * (0.25 * tension - 0.131 * alarm + 0.035 * asymmetric)
    brow.position.y = 0.116 - 0.0041 * tension + 0.0049 * alarm + 0.00091 * asymmetric
    brow.position.z = -0.093 - 0.0012 * tension
    const cheek = b['cheek' + s]
    cheek.position.y = 0.043 + 0.0047 * tension + 0.002 * alarm + 0.00073 * breath
    cheek.position.x = s * (0.029 + 0.0031 * tension + 0.0011 * alarm)
    const lid = b['lid' + s]
    lid.scale.y = 1 + 0.833 * close
    lid.position.y = 0.111 - 0.0024 * close
    lid.position.z = -0.084 - 0.0017 * close
  }
}

// Localized discolouration and skin sheen. Bind-space coordinates follow
// deformation of the wounded region. No decals, screen-space masks or
// per-frame changes to the shared geometry are needed.
export function skinResponse(material, human, passenger = false, serial = 0, kind) {
  const gaze = new Vector4(0, 0, 0, passenger ? 1 : 0)
  const stain = new Vector4(0, 0, 0, 0)
  const complexion = human ? 0 : 1
  const skinSeed = 1 + ((serial * 13 + kind.length * 7) % 89) * 0.173
  const torn = { value: new Vector2() }
  const decay = { value: human || passenger ? 0 : skinSeed }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.decaySeed = decay
    shader.uniforms.torn = torn
    shader.uniforms.gaze = { value: gaze }
    shader.uniforms.contactMark = { value: stain }
    shader.uniforms.exposedFace = { value: complexion }
    shader.vertexShader =
      'varying vec3 restPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nrestPosition=position;',
      )
    shader.fragmentShader =
      'varying vec3 restPosition;\nuniform vec4 contactMark;\nuniform vec4 gaze;\nuniform float exposedFace;\nuniform float decaySeed;\nuniform vec2 torn;\n' +
      shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
      float thread=texelRoughness.a-.502;
      diffuseColor.rgb*=1.+thread*.56;
      vec3 tissue=restPosition;
      if(torn.x+torn.y>0. && tissue.z<-.031 && tissue.z>-.293 && tissue.y<1.46 && abs(tissue.x)<.204){
        float r=min(torn.x>.5?length((tissue.xy-vec2(-.014,1.074))/vec2(.132,.101)):3.,
                    torn.y>.5?length((tissue.xy-vec2(.055,1.30))/vec2(.102,.116)):3.);
        r+=.051*sin(275.*tissue.x)*sin(301.*tissue.y)+.034*cos(421.*tissue.y+114.*tissue.z);
        if(r<.89)discard;
        float rim=1.-smoothstep(.88,1.39,r);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.009,.006)*(1.+thread),rim);
        roughnessFactor=mix(roughnessFactor,.38,rim);
      }
      float faceZone=exposedFace*smoothstep(1.48,1.54,tissue.y)*(1.-smoothstep(1.671,1.71,tissue.y))
        *(1.-smoothstep(-.116,-.057,tissue.z));
      if(faceZone>.01){
        float radius=abs(tissue.x);
        float line=tissue.y-1.655-.0046*sin((radius-.014)*83.);
        float hair=1.-smoothstep(.0012,.0048,abs(line+.0007*sin(radius*1776.+tissue.y*1520.)));
        hair*=smoothstep(.009,.021,radius)*(1.-smoothstep(.04,.058,radius));
        diffuseColor.rgb*=1.-faceZone*.68*hair;
      }
      float moist=1.-smoothstep(.004,.012,abs(tissue.y-1.638));
      moist*=1.-smoothstep(.007,.017,abs(abs(tissue.x)-.033));
      roughnessFactor=mix(roughnessFactor,.481-.099*moist+.24*thread,faceZone);
      ${optics}
      if(contactMark.w>.001){
        vec3 delta=(tissue-contactMark.xyz)*vec3(1.,.8,.557);
        float fibrous=sin(tissue.y*163.+sin(tissue.x*219.))*sin(tissue.x*74.+tissue.z*115.);
        float d=length(delta)+.011*fibrous;
        float bruise=(1.-smoothstep(.035,.124,d))*contactMark.w;
        float fresh=(1.-smoothstep(.012,.049,d))*contactMark.w;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.601,.199,.19),bruise);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.009,.006),fresh*.88);
        roughnessFactor=mix(roughnessFactor,.372,fresh);
      }`,
        )
        // Roughness and metalness share a texture and UVs.
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * texelRoughness.b;')
        .replace(
          '#include <opaque_fragment>',
          `
        // Thin, backlit skin at the rims of the nose, ears and jaw.
        float pinna=smoothstep(.072,.095,abs(tissue.x))*smoothstep(1.528,1.561,tissue.y)*(1.-smoothstep(1.63,1.678,tissue.y));
        float skinEdge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
        outgoingLight+=faceZone*diffuseColor.rgb*vec3(.163,.088,.054)*skinEdge;
        outgoingLight+=pinna*skinEdge*diffuseColor.rgb*vec3(.31,.091,.055);
        outgoingLight+=faceZone*vec3(.011,.009,.009)*smoothstep(.13,.93,normal.z);
        ${reflections}
        #include <opaque_fragment>`,
        )
  }
  return (
    impact,
    trauma,
    pain,
    hit,
    lost = 0,
    time = 0,
    closure = 0,
    disease = 0,
    vital,
    exposed = 0,
    gore = true,
  ) => {
    torn.value.set(gore && exposed & 32 ? 1 : 0, gore && exposed & 64 ? 1 : 0)
    decay.value = gore && ((!human && !passenger) || disease > 0) ? skinSeed : 0
    if (passenger) {
      gaze.w = 1 - disease
    }
    gaze.z = Math.min(1, closure)
    gaze.x = 0.944 * Math.tanh(3.21 * Math.sin(time * 1.15)) + 0.263 * Math.sin(7.7 * time)
    gaze.y = 0.28 * Math.cos(time * 2.22) + 0.221 * Math.sin(time * 7.4)
    if (vital) {
      gaze.x = gaze.x * (1 - 0.63 * Math.abs(vital.focus)) + vital.look
      gaze.y += vital.tilt
    }
    if (!gore) {
      stain.w = 0
      return
    }
    const part = impact?.region,
      side = impact?.side === -1 ? -1 : 1
    const strength = Math.max(pain, hit, ramp(trauma?.bruise || 0), ramp(trauma?.bleed || 0))
    if (!part) stain.w = 0
    else if (lost & limbBit(part, side)) {
      if (part === 'head') stain.set(0, 1.52, -0.046, 1)
      else if (part === 'arm') stain.set(side * 0.257, 1.093, -0.035, 1)
      else stain.set(side * 0.091, 0.473, -0.033, 1)
    } else if (part === 'head') stain.set(side * 0.038, 1.627, -0.127, 0.72 * strength)
    else if (part === 'leg') stain.set(side * 0.115, 0.605, -0.076, strength)
    else if (part === 'arm') stain.set(side * 0.244, 1.214, -0.036, strength)
    else stain.set(side * 0.063, 1.257, -0.146, strength)
  }
}
