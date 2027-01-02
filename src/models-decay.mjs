import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from 'three'

// Matière des infectés : teint marbré, sang séché, boue. Tout part d'une
// seule petite texture de bruit répétable, lue en coordonnées de repos : les
// taches suivent la peau et le tissu, et ne changent jamais d'une image à l'autre.
const size = 256
export function organicNoise(edge = size) {
  let seed = 90421
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  // Bruit de valeur répétable, `cells` mailles par côté.
  const layer = (cells) => {
    const grid = Float32Array.from({ length: cells * cells }, random)
    const ease = (t) => t * t * (3 - 2 * t)
    return (x, y) => {
      const u = (x / edge) * cells,
        v = (y / edge) * cells
      const i = Math.floor(u),
        j = Math.floor(v)
      const at = (a, b) => grid[((b + cells) % cells) * cells + ((a + cells) % cells)]
      const s = ease(u - i),
        t = ease(v - j)
      return (
        (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
      )
    }
  }
  const stack = (first, count, shape = (n) => n) => {
    const layers = Array.from({ length: count }, (_, i) => layer(first * 2 ** i))
    return (x, y) => {
      let sum = 0,
        total = 0
      layers.forEach((l, i) => {
        sum += shape(l(x, y)) * 0.55 ** i
        total += 0.55 ** i
      })
      return sum / total
    }
  }
  // Gouttes de tailles inégales, sans alignement.
  const drops = Array.from({ length: 150 }, () => [random() * edge, random() * edge, 1.4 + 9 * random() ** 4])
  const channels = [
    stack(4, 5),
    stack(16, 4),
    stack(5, 3, (n) => 1 - Math.abs(2 * n - 1)),
    (x, y) => {
      let best = 0
      for (const [a, b, r] of drops) {
        const dx = Math.abs(x - a),
          dy = Math.abs(y - b)
        const d = Math.hypot(Math.min(dx, edge - dx), Math.min(dy, edge - dy))
        best = Math.max(best, 1 - d / (2 * r))
      }
      return best
    },
  ]
  const out = new Uint8Array(edge * edge * 4)
  channels.forEach((read, c) => {
    const values = new Float32Array(edge * edge)
    let low = Infinity,
      high = -Infinity
    for (let y = 0; y < edge; y++)
      for (let x = 0; x < edge; x++) {
        const n = (values[y * edge + x] = read(x, y))
        low = Math.min(low, n)
        high = Math.max(high, n)
      }
    for (let i = 0; i < values.length; i++) out[4 * i + c] = (255 * (values[i] - low)) / (high - low)
  })
  return out
}

let texture
export function grimeMap() {
  if (texture) return texture
  texture = new DataTexture(organicNoise(), size, size, RGBAFormat)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

// plague : graine de l'individu, part de maladie, part de sang visible.
export const decayHead = `
uniform sampler2D grime;
uniform vec3 plague;
float soaked=0.;
float drySkin=0.;
vec3 clotted(float fresh,float n){ return mix(vec3(.030,.0085,.006),vec3(.098,.0085,.006),fresh)*(.62+.76*n); }
`
export const decayBody = `
if(plague.y>0.&&body>.5&&body!=6.&&body!=8.&&body!=13.){
  vec3 healthy=diffuseColor.rgb;
  float who=plague.x;
  vec3 q=vec3(restPosition.x*sign(sin(who*4.8)),restPosition.yz);
  vec2 flat_=vec2(q.x+q.z*.83,q.y+q.z*.31);
  vec2 drift=vec2(fract(who*.731),fract(who*.377));
  vec4 broad=texture2D(grime,flat_*1.7+drift);
  vec4 close=texture2D(grime,flat_*7.3+drift.yx);
  bool flesh=body==3.||body==4.;
  float front=1.-smoothstep(-.01,.06,q.z);
  if(flesh){
    // Teint propre à chacun : verdâtre, cireux ou violacé, jamais blanc.
    float kin=fract(who*3.71);
    vec3 pallor=kin<.34?vec3(.56,.63,.50):kin<.67?vec3(.68,.60,.47):vec3(.60,.56,.58);
    float luma=dot(diffuseColor.rgb,vec3(.3,.59,.11));
    diffuseColor.rgb=mix(vec3(luma),diffuseColor.rgb,.62)*pallor;
    // Lividités larges, puis capillaires et crasse dans les creux.
    float livor=smoothstep(.47,.72,broad.r+.16*(close.r-.5));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.50,.55),livor);
    float vein=smoothstep(.84,.96,broad.b)*smoothstep(.42,.62,broad.g);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.60,.62,.72),vein*.7);
    diffuseColor.rgb*=.74+.5*close.g;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.043,.031),.62*smoothstep(.55,.8,close.r*.55+broad.g*.5));
    drySkin=.35*livor+.25*close.g;
    // Mains et avant-bras sales, ongles noirs.
    float hands=1.-smoothstep(.78,1.02,q.y);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.036,.026),hands*step(.17,abs(q.x))*smoothstep(.3,.72,close.r*.5+broad.r*.5)*.85);
  }else if(body!=5.){
    // Étoffe portée depuis des jours : ternie, tachée, boueuse en bas.
    float luma=dot(diffuseColor.rgb,vec3(.3,.59,.11));
    diffuseColor.rgb=mix(vec3(luma),diffuseColor.rgb,.78)*vec3(.83,.80,.74);
    float worn=smoothstep(.5,.78,broad.r*.7+close.r*.35);
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.44,.38,.29),worn*.85);
    float knee=1.-smoothstep(.02,.13,length(vec2(abs(q.x)-.09,(q.y-.47)*.8)));
    float mud=(1.-smoothstep(.06,.52,q.y+(broad.r-.5)*.5))*(.4+.9*close.r)+knee*front*smoothstep(.3,.6,close.r)*.7;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.047,.032)*(.6+.8*close.g),clamp(mud,0.,.88));
  }
  if(body==4.){
    // Orbites creusées, joues rentrées, front plus sombre vers les cheveux.
    vec2 m=vec2(abs(q.x),q.y);
    float socket=length((m-vec2(.034,1.637))*vec2(31.,43.))+.5*(close.r-.5);
    diffuseColor.rgb*=mix(vec3(.24,.15,.17),vec3(1.),smoothstep(.35,1.35,socket));
    float hollow=length((m-vec2(.052,1.583))*vec2(36.,25.))+.5*(broad.g-.5);
    diffuseColor.rgb*=mix(vec3(.60,.52,.52),vec3(1.),smoothstep(.25,1.15,hollow));
  }
  if(plague.z>0.&&q.y>.3){
    float thirst=.45+.55*fract(who*5.17);
    float streak=texture2D(grime,vec2(flat_.x*4.6,flat_.y*.52)+drift).g;
    float blood=0.;
    if(body==4.){
      float mouth=length((q.xy-vec2(.003,1.557))*vec2(25.,38.))+1.5*(close.r-.5)+1.1*(broad.g-.5);
      blood=(1.-smoothstep(.62,1.02,mouth))*front;
      float run=smoothstep(.5,.62,texture2D(grime,vec2(q.x*5.5,q.y*.45)+drift).g)*(1.-smoothstep(.021,.05,abs(q.x-.004)));
      blood=max(blood,run*front*step(q.y,1.56)*(1.-smoothstep(.55,1.,(1.56-q.y)*9.)));
      // Une plaie ouverte sur la joue ou la tempe, pour un infecté sur trois.
      if(fract(who*2.39)>.64){
        vec2 spot=fract(who*9.1)>.5?vec2(.049,1.583):vec2(.047,1.672);
        float gash=length((q.xy-spot)*vec2(44.,27.))+1.9*(close.r-.5)+.9*(broad.g-.5);
        blood=max(blood,1.-smoothstep(.5,.86,gash));
      }
    }
    // Bavette irrégulière sous la gorge, puis coulures verticales.
    float fall=1.515-q.y;
    float bib=thirst*1.28-abs(q.x-.012)*6.4-max(0.,fall)*2.7+1.25*(broad.r-.5)+.75*(close.r-.5)+1.25*(streak-.5);
    if(body!=4.)blood=max(blood,smoothstep(.36,.56,bib)*front*step(-.05,fall));
    // Éclaboussures : des gouttes nettes, de plus en plus rares.
    vec4 spray=texture2D(grime,flat_*3.4+drift.yx*1.7+.09*(close.rg-.5)+.02*(texture2D(grime,flat_*23.).rg-.5));
    float reach=thirst*.95+1.5*(broad.g-.55)-length(vec2(q.x*1.7,(q.y-1.27)*1.15));
    blood=max(blood,smoothstep(.55,.68,spray.a)*smoothstep(.1,.5,reach)*(.3+.7*front)*(body==4.?.55:1.));
    // Manches et mains trempées chez ceux qui ont mangé.
    if(abs(q.x)>.17&&q.y<1.1&&q.y>.62&&fract(who*6.3)>.42)
      blood=max(blood,smoothstep(.47,.62,broad.g*.55+close.r*.5)*(1.-smoothstep(.86,1.08,q.y))*.9);
    blood*=plague.z;
    float fresh=smoothstep(.42,.66,broad.g)*smoothstep(.5,1.,blood);
    diffuseColor.rgb=mix(diffuseColor.rgb,clotted(fresh,close.g),blood*.93);
    soaked=blood*(.35+.65*fresh);
  }
  diffuseColor.rgb=mix(healthy,diffuseColor.rgb,plague.y);
  soaked*=plague.y;
}
`
