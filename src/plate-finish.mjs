import { maxScars } from './combat-armor.mjs'

// Éclat de métal et creux mat dans les UV du panneau, avant skinning.
// Un seul matériau, aucune carte superposée susceptible de traverser le bras.
export function plateFinish(material) {
  const values = new Float32Array(maxScars * 3)
  const count = { value: 0 }
  const compile = material.onBeforeCompile
  material.customProgramCacheKey = () => 'massilia-plates-v1'
  material.onBeforeCompile = (shader) => {
    compile(shader)
    shader.uniforms.scars = { value: values }
    shader.uniforms.scarCount = count
    shader.fragmentShader =
      `uniform vec3 scars[${maxScars}]; uniform int scarCount;\n` +
      shader.fragmentShader.replace(
        'float metalnessFactor = metalness * texelRoughness.b;',
        `
        float metalnessFactor = metalness * texelRoughness.b;
        if(scarCount>0){
          float radius=.04;
          for(int i=0; i<${maxScars}; i++){
            if(i>=scarCount) break;
            vec3 m=scars[i];
            float dx;
            if(m.x>1.5){
              vec2 radial=vec2(tissue.x,-tissue.z-.052);
              if(length(radial)<.056) continue;
              float angle=atan(radial.x,radial.y)-m.y;
              dx=.24*sin(angle*.5);
            } else {
              if(m.x*tissue.z<.113 || abs(tissue.x)>.17) continue;
              dx=tissue.x-m.y;
            }
            radius=min(radius,length(vec2(dx,tissue.y-m.z)*vec2(.89,1.05)));
          }
          float chip=radius+.0019*sin(tissue.x*1032.+tissue.z*291.)*cos(tissue.y*617.);
          float rim=1.-smoothstep(.013,.021,chip);
          float bare=rim*smoothstep(.006,.010,chip);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008,.006,.005),rim);
          diffuseColor.rgb+=bare*vec3(.47,.415,.356);
          roughnessFactor=mix(roughnessFactor,.88-.57*bare,rim);
          metalnessFactor=mix(metalnessFactor,.87*bare,rim);
        }`,
      )
  }
  let previous
  return (list) => {
    if (list === previous) return
    previous = list
    count.value = Math.min(maxScars, list?.length ?? 0)
    for (let i = 0; i < count.value; i++) {
      values[3 * i] = list[i][0]
      values[3 * i + 1] = list[i][1] / 1000
      values[3 * i + 2] = list[i][2] / 1000
    }
  }
}
