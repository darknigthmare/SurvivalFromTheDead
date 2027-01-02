import * as T from 'three'
import { grimeMap } from './models-decay.mjs'
import { forgeVehicle } from './motor-bodies.mjs'
import { vehicleById } from './motor-catalog.mjs'
import { forgeProp, forgeShape, propById } from './prop-catalog.mjs'

// Habitacle calculé derrière chaque vitre de véhicule : le rayon du regard
// traverse la vitre, rencontre sièges, volant, planche de bord ou montants,
// sinon ressort par la vitre d'en face. Aucun triangle, aucun appel de rendu.
// c : dossier avant en z, ceinture de caisse, pavillon. q : demi-largeur
// (négative si cloison pleine derrière), fond, pas des rangées (signe : volant).
const CABIN = `
float hitBox(vec3 p,vec3 d,vec3 c,vec3 h,out vec3 n){
  vec3 m=1./d,k=abs(m)*h,q=m*(p-c),a=-q-k,b=k-q;
  float s=max(max(a.x,a.y),a.z),e=min(min(b.x,b.y),b.z);
  n=-sign(d)*step(a.yzx,a)*step(a.zxy,a);
  return s>e||e<0.?1e4:max(s,0.);
}
vec3 cabin(vec3 p,vec3 d,vec3 c,vec3 q,float seed){
  d+=vec3(1e-5);
  float hw=abs(q.x),pitch=abs(q.z),big=step(.95,hw);
  vec3 lo=vec3(-hw,c.y-.8,c.x-1.3),hi=vec3(hw,c.z-.05,q.y);
  p=clamp(p,lo,hi);
  vec3 w=(mix(lo,hi,step(0.,d))-p)/d,n;
  float t=min(w.x,min(w.y,w.z)),k;
  vec3 h=p+d*t,col;
  vec3 sky=mix(vec3(.10,.10,.095),vec3(.27,.31,.35),smoothstep(-.12,.3,d.y));
  bool above=h.y>c.y+.03&&h.y<c.z-.13;
  if(t==w.y)col=d.y>0.?vec3(.17,.165,.15):vec3(.012);
  else if(t==w.x){
    float post=min(abs(h.z-c.x+.08),abs(h.z-c.x-pitch+.05));
    col=above&&post>.06?sky:vec3(.03,.029,.027);
  }else col=d.z>0.&&q.x<0.?vec3(.05,.05,.048):above?sky:vec3(.022);
  k=hitBox(p,d,vec3(0.,c.y-.34,c.x-1.12),vec3(hw,.37,.34),n);
  if(k<t){t=k;col=vec3(.022+.03*max(n.y,0.)+.012*max(n.z,0.));}
  float across=big>0.?hw*.56:hw-.35,wide=big>0.&&q.x>0.?.42:.25;
  vec3 cloth=mix(vec3(.045,.045,.048),mix(vec3(.088,.078,.063),vec3(.055,.06,.07),step(.5,fract(seed*17.))),step(.45,seed));
  float first=(p.z-c.x)/pitch;
  float row=clamp(d.z>0.?ceil(first):floor(first),0.,40.);
  for(int i=0;i<4;i++){
    float z=c.x+row*pitch;
    if(z>q.y-.06||row<0.)break;
    for(float s=-1.;s<2.;s+=2.){
      k=hitBox(p,d,vec3(s*across,c.y-.24,z),vec3(wide,.33,.065),n);
      if(k<t){t=k;col=cloth*(.55+.5*max(n.y,0.)+.35*abs(n.z)+.35*smoothstep(-.4,.1,p.y+d.y*k-c.y));}
      k=hitBox(p,d,vec3(s*across,c.y+.19,z+.02),vec3(wide*.46,.07,.04),n);
      if(k<t){t=k;col=cloth*(.8+.5*max(n.y,0.)+.2*abs(n.z));}
    }
    row+=d.z>0.?1.:-1.;
  }
  // Volant : un anneau et deux branches dans un plan incliné.
  vec3 o=vec3(-sign(q.z)*across,c.y+.02,c.x-.62),a=vec3(0.,.42,.907);
  k=dot(o-p,a)/dot(d,a);
  vec3 g=p+d*k-o;
  float r=length(g);
  if(k>0.&&k<t&&(abs(r-.172)<.017||(r<.17&&(abs(g.y+.02)<.016||r<.05))))col=vec3(.012);
  return col;
}
`
// Un seul matériau pour tout ce qui sort de la forge. Couleur, rugosité,
// métal, peinture et lueur viennent des sommets ; saleté, rouille, coulures
// et poussière viennent du bruit, décalé pour chaque exemplaire.
export function forgeMaterial(economy = false, hurt = false) {
  const material = economy
    ? new T.MeshLambertMaterial({ vertexColors: true })
    : new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 })
  const grime = { value: grimeMap() }
  const wear = (material.userData.wear = { value: 1 })
  const sieve = { value: 0 }
  // La couverture lit l'alpha ; le fondu réécrit la couleur telle quelle et garde
  // l'alpha de l'image, sinon la page se verrait à travers le canevas.
  Object.assign(material, {
    alphaToCoverage: true,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.ZeroFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneFactor,
  })
  material.onBeforeRender = (renderer) => {
    const target = renderer.getRenderTarget()
    sieve.value = +!(target ? target.samples : renderer.getContextAttributes().antialias)
  }
  const scorch = { value: new T.Vector4(0, 0, 0, 2.2) },
    panes = { value: 0 },
    hit = { value: new T.Vector4(0, 0, 0, 0) },
    paint = { value: new T.Color(0xffffff) }
  if (hurt) {
    Object.assign(material.userData, { scorch, panes, hit, paint })
    material.side = T.DoubleSide
  }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { grime, wear, sieve })
    if (hurt) Object.assign(shader.uniforms, { scorch, panes, hit, paint })
    shader.vertexShader =
      (hurt ? 'uniform vec4 hit;\nuniform vec4 scorch;\nuniform vec3 paint;\n' : '') +
      'attribute vec4 finish;\nvarying vec3 vEye;\nvarying vec4 vFinish;\nvarying vec3 vSpot;\nvarying vec3 vUp;\nvarying float vSeed;\n' +
      shader.vertexShader
        .replace(
          '#include <color_vertex>',
          `#include <color_vertex>
          vColor.rgb=mix(color.rgb,vColor.rgb${hurt ? '*paint' : ''},finish.z);
          if(finish.x<.045)vColor.rgb=color.rgb;
          vFinish=finish;
          vUp=normal;
          vSpot=position;
          vSeed=0.;`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          #ifdef USE_BATCHING
            vSeed=fract(dot(batchingMatrix[3].xz,vec2(.137,.291)));
          #endif
          vEye=vec3(0.);
          if(finish.x<.045){
            mat4 pose=modelMatrix;
            #ifdef USE_BATCHING
              pose=modelMatrix*batchingMatrix;
            #endif
            vEye=(inverse(pose)*vec4(cameraPosition,1.)).xyz;
          }${
            hurt
              ? `
          float dent=1.-smoothstep(0.,.44,distance(position,hit.xyz));
          transformed-=normal*dent*hit.w*.08;
          transformed.y-=scorch.x*.05*smoothstep(1.,1.6,position.y)*(1.+sin(position.z*4.1)*.7);`
              : ''
          }`,
        )
    shader.fragmentShader =
      (hurt ? 'uniform vec4 hit;\nuniform vec4 scorch;\nuniform float panes;\n' : '') +
      'uniform sampler2D grime;\nuniform float wear;\nuniform float sieve;\nvarying vec3 vEye;\nvarying vec4 vFinish;\nvarying vec3 vSpot;\nvarying vec3 vUp;\nvarying float vSeed;\n' +
      (economy ? '' : CABIN) +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          // Une vitre d'habitacle range ses cotes dans la couleur et la finition.
          bool film=vFinish.y<-.5&&vFinish.x>.045;
          bool cab=vFinish.x<.045;
          vec4 fin=cab?vec4(.05,0.,0.,0.):max(vFinish,0.);
          vec3 inside=${economy ? 'vec3(.018,.022,.026)' : 'cab?cabin(vSpot,normalize(vSpot-vEye),vColor.rgb,vFinish.yzw,vSeed):vec3(0.)'};
          if(cab)diffuseColor.rgb=inside*vec3(.66,.74,.72);
          vec3 face=abs(normalize(vUp));
          vec2 flatSpot=face.y>.6?vSpot.xz:(face.x>face.z?vSpot.zy:vSpot.xy);
          vec3 broad=texture2D(grime,flatSpot*.17+vSeed).rgb;
          vec3 fineGrain=texture2D(grime,flatSpot*vec2(.9,.55)+vSeed*3.).rgb;
          float glassy=step(fin.x,.07);
          // Boue en bas de caisse, poussière sur les dessus, coulures sur les flancs.
          float mud=(1.-smoothstep(.05,.85,vSpot.y+broad.r*.7-.15))*(.15+.75*fineGrain.g)*(1.-.45*fin.y);
          float dust=smoothstep(.55,1.,vUp.y)*(.25+.55*broad.g)*(1.-glassy*.65);
          float runs=texture2D(grime,vec2(flatSpot.x*1.7+vSeed,flatSpot.y*.09)).g*(1.-face.y);
          float age=wear*(.45+.75*fract(vSeed*7.31));
          float rust=fin.z*smoothstep(.67,.8,broad.r*.55+fineGrain.b*.35+(.25-.25*smoothstep(.1,.8,vSpot.y)))*age;
          diffuseColor.rgb*=1.-.28*smoothstep(.45,.8,runs)*age*(1.-glassy*.5);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.052,.021)*(.6+fineGrain.r),clamp(rust,0.,.9));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.165,.13),dust*.5*age);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.066,.046),clamp(mud*age,0.,.85));
          float soiled=clamp(rust+mud*age+dust*.55*age,0.,1.);${
            hurt
              ? `
          // Mêmes vitres que le calcul des tirs : quatre côtés, pare-brise, lunette.
          float pane=abs(vUp.x)>.6?step(0.,vSpot.x)+2.*step(.47,vSpot.z):4.+step(0.,vSpot.z);
          if(glassy>.5&&vSpot.y>.9&&mod(floor(panes/exp2(pane)),2.)>.5){
            // Vitre brisée : on voit l'intérieur sans reflet, des éclats restent.
            if(fineGrain.b+broad.g*.5>.5){
              if(!cab)discard;
              diffuseColor.rgb=inside*1.15;
              glassy=0.;
              fin.x=.95;
            }else{diffuseColor.rgb=vec3(.17,.21,.21)+.1*fineGrain.r;fin.x=.5;glassy=0.;}
          }
          float heat=max(scorch.x,max(scorch.y*smoothstep(scorch.w*.3,scorch.w,-vSpot.z),scorch.z*smoothstep(scorch.w*.35,scorch.w,vSpot.z)));
          heat*=.72+.5*broad.r;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.021,.018,.016)+vec3(.06,.022,.008)*fineGrain.r,clamp(heat,0.,.96));
          float mark=distance(vSpot,hit.xyz)+fineGrain.g*.07;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.3)*smoothstep(.013,.065,mark),hit.w*(1.-smoothstep(.06,.23,mark)));
          soiled=clamp(soiled+heat,0.,1.);`
              : ''
          }`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*fin.w*1.6;',
        )
        // Vitre mince : l'alpha devient une couverture d'échantillons, donc une teinte
        // lisse sans tri ni second lot. Sans multi-échantillonnage, un bruit fin à la place.
        .replace(
          '#include <opaque_fragment>',
          `float veil=1.;
          if(film){
            float graze=1.-abs(dot(normalize(normal),normalize(vViewPosition)));
            veil=clamp(.25+.4*graze*graze*graze*graze+.12*max(outgoingLight.g-1.,0.),.25,.7);
            if(sieve>.5&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>veil)discard;
          }
          gl_FragColor=vec4(outgoingLight,veil);`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(fin.x,.94,soiled);')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=fin.y*(1.-soiled);')
        .replace(
          '#include <aomap_fragment>',
          '#include <aomap_fragment>\nreflectedLight.indirectSpecular*=1.+(glassy*3.4+fin.z*.8)*(1.-soiled);',
        )
  }
  material.customProgramCacheKey = () => 'forge' + economy + hurt
  return material
}

// Le stock : toutes les formes dans un seul lot, donc un seul appel de rendu
// par lot quel que soit le nombre de modèles. Chaque forme est fabriquée à sa
// première apparition, d'abord simple, puis détaillée quand on l'approche.
const shapes = new Map()
// Formes commencées, reprises d'une image à l'autre.
const works = new Map()
export function shape(key, make, fine) {
  const id = key + (fine ? '+' : '-')
  if (!shapes.has(id)) {
    shapes.set(id, (works.get(id) ?? make(fine)).geometry())
    works.delete(id)
  }
  return shapes.get(id)
}
const fabrics = {
  shape: (id) => {
    const [name, ...size] = id.split(':')
    return (fine) => forgeShape(name, size.map(Number), fine)
  },
  vehicle: (id) => (fine) => forgeVehicle(vehicleById.get(id), fine),
  prop: (id) => (fine) => forgeProp(propById.get(id), fine),
}
const makers = new Map()
export function maker(kind, id) {
  const key = kind + ':' + id
  if (!makers.has(key)) makers.set(key, fabrics[kind](id))
  return { key, make: makers.get(key) }
}
const pivot = new T.Object3D()
// Pose d'un véhicule ou d'un objet du catalogue, pente et dévers compris.
export function placed({ x, y = 0, z, yaw = 0, slope = 0, bank = 0, scale = 1 }) {
  pivot.position.set(x, y, z)
  pivot.rotation.set(Math.atan(slope), yaw, Math.atan(bank), 'YXZ')
  if (Array.isArray(scale)) pivot.scale.fromArray(scale)
  else pivot.scale.setScalar(scale)
  pivot.updateMatrix()
  return pivot.matrix.clone()
}
export function stock(target, o) {
  if (o.shape) {
    const size = o.size.map((v) => Math.round(v * 100) / 100)
    return target.add({
      ...maker('shape', o.shape + ':' + size.join(':')),
      matrix: placed(o),
      color: o.tint ?? 0xffffff,
      near: o.near ?? (o.shape === 'cargo' ? 26 : 18),
      far: o.far ?? 230,
    })
  }
  const big = o.model ? vehicleById.get(o.model).L > 6 : propById.get(o.prop).size > 1.25
  return target.add({
    ...maker(o.model ? 'vehicle' : 'prop', o.model ?? o.prop),
    matrix: placed(o),
    color: o.tint ?? 0xffffff,
    near: o.near ?? (big ? 32 : o.model ? 24 : 13),
    far: o.far ?? (big ? 210 : o.model ? 160 : 62),
  })
}

export function forgeStock({ economy = false, shadows = true, capacity = 256, budget = 2 } = {}) {
  const material = forgeMaterial(economy)
  const root = new T.Group()
  root.name = 'Forge · véhicules et mobilier'
  const mesh = new T.BatchedMesh(capacity, 60000, 160000, material)
  mesh.castShadow = shadows && !economy
  mesh.receiveShadow = true
  mesh.sortObjects = false
  mesh.frustumCulled = false
  root.add(mesh)
  let roomV = 60000,
    roomI = 160000,
    usedV = 0,
    usedI = 0,
    slots = capacity
  const ids = new Map()
  const items = new Set()
  function geometry(key, make, fine) {
    const id = key + (fine ? '+' : '-')
    if (ids.has(id)) return ids.get(id)
    const g = shape(key, make, fine)
    const v = g.attributes.position.count,
      n = g.index.count
    if (usedV + v > roomV || usedI + n > roomI) {
      roomV = Math.max(roomV * 2, usedV + v)
      roomI = Math.max(roomI * 2, usedI + n)
      mesh.setGeometrySize(roomV, roomI)
    }
    usedV += v
    usedI += n
    const at = mesh.addGeometry(g)
    ids.set(id, at)
    return at
  }
  const tint = new T.Color()
  let placed = 0,
    fresh = true
  return {
    root,
    mesh,
    material,
    items,
    // Rien n'est fabriqué à l'ajout : une ville entière s'inscrit d'un coup.
    add({ key, make, matrix, color = 0xffffff, near = 22, far = 140 }) {
      const item = {
        id: -1,
        key,
        make,
        matrix,
        color,
        fine: false,
        x: matrix.elements[12],
        z: matrix.elements[14],
        near,
        far,
        shown: false,
        hidden: false,
      }
      items.add(item)
      return item
    },
    // Changement de position ou de teinte d'un exemplaire déjà posé.
    place(item, matrix) {
      item.matrix = matrix
      item.x = matrix.elements[12]
      item.z = matrix.elements[14]
      if (item.id >= 0) mesh.setMatrixAt(item.id, matrix)
    },
    remove(item) {
      if (item.id >= 0) {
        mesh.deleteInstance(item.id)
        placed--
      }
      items.delete(item)
    },
    // `budget` millisecondes de fabrication par image, la forme la plus proche
    // d'abord : pas d'à-coup en roulant. Le modèle simple reste affiché tant
    // que le détail n'est pas prêt.
    update(eye, all = false) {
      let spare = all ? Infinity : fresh ? 24 : 0
      fresh = false
      const reach = economy ? 0.55 : 1
      let want = null,
        rank = Infinity
      const ready = (item, fine, d) => {
        const id = item.key + (fine ? '+' : '-')
        if (ids.has(id) || shapes.has(id) || spare-- > 0) return true
        if (d < rank) {
          rank = d
          want = { item, fine, id }
        }
        return false
      }
      for (const item of items) {
        const d = Math.hypot(eye.x - item.x, eye.z - item.z)
        const shown = !item.hidden && d < item.far * reach * (item.shown ? 1.06 : 1)
        if (!shown) {
          if (item.shown) mesh.setVisibleAt(item.id, (item.shown = false))
          continue
        }
        if (item.id < 0) {
          if (!ready(item, false, d)) continue
          if (placed >= slots) mesh.setInstanceCount((slots *= 2))
          const g = geometry(item.key, item.make, false)
          item.id = mesh.addInstance(g)
          placed++
          mesh.setMatrixAt(item.id, item.matrix)
          mesh.setColorAt(item.id, tint.setHex(item.color))
          item.shown = true
        } else if (!item.shown) mesh.setVisibleAt(item.id, (item.shown = true))
        if (economy) continue
        const fine = d < item.near * (item.fine ? 1.15 : 1)
        if (fine === item.fine || (fine && !ready(item, true, d + 6))) continue
        mesh.setGeometryIdAt(item.id, geometry(item.key, item.make, fine))
        item.fine = fine
      }
      if (want) {
        if (!works.has(want.id)) works.set(want.id, want.item.make(want.fine))
        else if (works.get(want.id).run(performance.now() + budget)) {
          shapes.set(want.id, works.get(want.id).geometry())
          works.delete(want.id)
        }
      }
      mesh.visible = placed > 0
    },
    dispose() {
      mesh.dispose()
      material.dispose()
    },
  }
}
