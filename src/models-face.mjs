import { optics, reflections } from './models-optics.mjs'
import { limbBit } from './combat-limbs.mjs'
import { Color, ShaderChunk, Vector2, Vector4 } from 'three'
import { humanMap, wardrobe } from './models-human.mjs'
import { decayBody, decayHead, grimeMap } from './models-decay.mjs'
import { pulse, ramp } from './models-motion.mjs'

const sides = [-1, 1]

// Les cartes de relief et de rugosité suivent la trame propre à chaque
// matière (`fine`), pas les coordonnées de l'atlas des corps.
const chunk = (name, from, ...swaps) =>
  swaps.reduce((text, [a, b]) => text.replaceAll(a, b), ShaderChunk[name].replaceAll(from, 'fine'))
const detail = {
  '#include <roughnessmap_fragment>': chunk('roughnessmap_fragment', 'vRoughnessMapUv'),
  '#include <aomap_fragment>': chunk('aomap_fragment', 'vAoMapUv'),
  '#include <normal_fragment_begin>':
    chunk('normal_fragment_begin', 'vNormalMapUv'),
  '#include <normal_fragment_maps>': chunk('normal_fragment_maps', 'vNormalMapUv', [
    'mapN.xy *= normalScale;',
    'mapN.xy *= normalScale*weaveDepth;',
  ]),
}
export function dressMaterial(material, looks, plague) {
  const map = { value: null }
  const tones = Object.fromEntries(Object.entries(looks).map(([k, c]) => [k, { value: new Color(c) }]))
  const before = material.onBeforeCompile
  material.onBeforeCompile = (shader) => {
    before?.call(material, shader)
    map.value = humanMap()
    shader.uniforms.humanMap = map
    Object.assign(shader.uniforms, tones, { plague, grime: { value: grimeMap() } })
    const rest = shader.vertexShader.includes('restPosition')
    shader.vertexShader =
      (rest ? '' : 'varying vec3 restPosition;\n') +
      wardrobe.vertex +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n' + (rest ? '' : 'restPosition=position;\n') + wardrobe.assign,
      )
    shader.fragmentShader =
      (rest ? '' : 'varying vec3 restPosition;\n') +
      wardrobe.fragment +
      decayHead +
      shader.fragmentShader.replace('#include <map_fragment>', wardrobe.map + decayBody)
    for (const [name, text] of Object.entries(detail))
      shader.fragmentShader = shader.fragmentShader.replace(name, text)
    // Le sang frais luit, la peau sèche non. Le modèle lointain n'a pas de rugosité.
    if (material.isMeshStandardMaterial)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        'roughnessFactor=mix(roughnessFactor+drySkin*.3,.33,soaked);\n#include <emissivemap_fragment>',
      )
    // À contre-jour, la rue renvoie un peu de lumière vers la caméra. Ce
    // retour suit la lumière ambiante : il s'éteint avec elle, la nuit.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `outgoingLight+=reflectedLight.indirectDiffuse*(.25+.75*clamp(normal.z,0.,1.))*(body==3.||body==4.?1.5:1.05);
      #include <opaque_fragment>`,
    )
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
export function skinResponse(material, human, passenger, serial, kind, plague) {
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
        vec4 rag=texture2D(grime,tissue.xy*6.);
        r+=.62*(rag.r-.5)+.3*(rag.g-.5);
        if(r<.89)discard;
        float rim=1.-smoothstep(1.02,1.52,r);
        diffuseColor.rgb=mix(diffuseColor.rgb,clotted(1.-smoothstep(.9,1.15,r),rag.g),rim*.95);
        roughnessFactor=mix(roughnessFactor,.4,rim);
      }
      float faceZone=body==4.?exposedFace*smoothstep(1.48,1.54,tissue.y)*(1.-smoothstep(1.671,1.71,tissue.y))
        *(1.-smoothstep(-.116,-.057,tissue.z)):0.;
      float moist=1.-smoothstep(.004,.012,abs(tissue.y-1.638));
      moist*=1.-smoothstep(.007,.017,abs(abs(tissue.x)-.033));
      if(body==3.||body==4.)roughnessFactor=mix(.62+.3*thread,.44-.1*moist+.24*thread,faceZone);
      ${optics}
      if(contactMark.w>.001){
        vec3 delta=(tissue-contactMark.xyz)*vec3(1.,.8,.557);
        vec4 blot=texture2D(grime,tissue.xy*4.7+tissue.z*2.);
        float d=length(delta)+.07*(blot.r-.5)+.03*(blot.g-.5);
        float bruise=(1.-smoothstep(.035,.124,d))*contactMark.w;
        float fresh=(1.-smoothstep(.012,.049,d))*contactMark.w;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.601,.199,.19),bruise);
        diffuseColor.rgb=mix(diffuseColor.rgb,clotted(1.,blot.g),fresh*.92);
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
    decay.value = (!human && !passenger) || disease > 0 ? skinSeed : 0
    plague.value.set(skinSeed, human || passenger ? disease : 1, gore ? 1 : 0)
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
