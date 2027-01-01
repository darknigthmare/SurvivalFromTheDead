import * as T from 'three'

// Houle plus dense sous les yeux du pilote. Le pourtour s'étire vers
// l'horizon sans envoyer une grille kilométrique à pleine résolution.
export function swellGrid() {
  const geo = new T.PlaneGeometry(2, 2, 184, 96)
  const p = geo.attributes.position
  const spread = (u, radius) => u * radius + Math.sign(u) * (900 - radius) * Math.pow(Math.abs(u), 15)
  for (let i = 0; i < p.count; i++) p.setXY(i, spread(p.getX(i), 190) + 35, spread(p.getY(i), 96) + 132)
  geo.computeBoundingBox()
  geo.boundingBox.expandByScalar(0.35)
  geo.computeBoundingSphere()
  geo.boundingSphere.radius += 0.35
  return geo
}

// Couche supérieure visible aussi depuis le quai. Les deux bancs de
// chute traversables sont calculés séparément dans cloud-banks.
export const cloudLight = `
precision highp sampler3D;
uniform sampler3D cellNoise;
uniform vec3 flightShift;
float cumulus(vec3 q) {
  vec3 p=q*vec3(.00049,.00086,.00049);
  float cover=texture(cellNoise,p).r*.69+texture(cellNoise,p*2.83).r*.24
    +texture(cellNoise,p*6.37).r*.07;
  float edge=(q.y-202.)/42.;
  return smoothstep(.518,.714,cover+.087*storm-edge*edge*.16);
}
vec3 skyLayer(vec3 sky,vec3 ray,vec3 sun) {
  if(ray.y<.021) return sky;
  vec3 eye=cameraPosition+flightShift-vec3(t*1.1,0.,t*.38);
  float stepSize=84./(ray.y*10.);
  // Milieu des tranches, sans bruit temporel lorsque la caméra est immobile.
  vec3 p=eye+ray*((160.-eye.y)/ray.y+.5*stepSize);
  float phase=pow(max(0.,dot(ray,sun)),8.);
  float trans=1.;
  vec3 scattered=vec3(0.);
  for(int i=0;i<10;i++){
    float mass=cumulus(p);
    if(mass>.005) {
      float shadow=cumulus(p+sun*28.)+.52*cumulus(p+sun*61.);
      float through=exp(-1.68*shadow);
      vec3 ambient=mix(vec3(.089,.12,.171),vec3(.405,.445,.495),smoothstep(160.,252.,p.y));
      vec3 color=ambient+vec3(.77,.63,.495)*(.48+phase*.91)*through;
      color*=night?vec3(.033,.077,.164):vec3(1.);
      color=color*(1.-storm*.5)+vec3(.36,.5,.75)*flash;
      float absorb=1.-exp(-mass*stepSize*.023);
      scattered+=trans*absorb*color;
      trans*=1.-absorb;
      if(trans<.018) break;
    }
    p+=ray*stepSize;
  }
  return mix(sky,scattered+sky*trans,smoothstep(.057,.45,ray.y)*(.58+.33*storm));
}`

export const waterVertex = `
uniform float t,storm,fly;
uniform vec3 flightShift;
varying vec3 vPos;
varying vec3 wave;
void main(){
  vPos=(modelMatrix*vec4(position,1.)).xyz;
  vec2 p=vPos.xz+flightShift.xz;
  float strength=(1.-smoothstep(110.,300.,length(vPos.xz-cameraPosition.xz)))*(1.+storm*.72);
  vec3 a=vec3(dot(p,vec2(.55,.29))-t*2.46,dot(p,vec2(-.8,.72))-t*3.25,dot(p,vec2(.13,-1.7))-t*4.08);
  vec3 amp=vec3(.088,.038,.019)*strength;
  vec3 dx=cos(a)*amp;
  wave=vec3(dot(dx,vec3(.55,-.8,.13)),dot(dx,vec3(.29,.72,-1.7)),dot(sin(a),amp));
  vPos.y+=wave.z;
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
}`

// L'épaisseur de la colonne est estimée depuis le mur du quai.
// Absorption de Beer-Lambert et diffusion vers l'oeil sur le trajet
// réfracté. Le fond est analytique, il n'y a pas de scène sous-marine.
export const seaScattering = `
uniform vec3 flightShift;
uniform vec4 vessel;
uniform float surge;
uniform float quay;
varying vec3 wave;
vec3 waterColumn(vec3 eyeRay,vec3 n,vec3 sky,float glare,vec2 p,vec2 ripple){
  vec3 refracted=refract(eyeRay,n,.7502);
  float shoreDistance=max(0.,quay-p.y);
  float depth=2.2+6.6*smoothstep(.1,22.,shoreDistance)+wave.z;
  float path=depth/max(.42,-refracted.y);
  vec3 sigma=vec3(.61,.26,.215)+storm*vec3(.09,.1,.18);
  vec3 transmission=exp(-sigma*path);
  vec2 seabed=p+refracted.xz*path;
  float sand=texture2D(skyNoise,seabed*.078).r;
  vec3 bottom=vec3(.16,.18,.115)*(.38+sand);
  vec3 water=bottom*transmission+vec3(.009,.058,.068)*(1.-transmission);
  float facing=clamp(dot(n,-eyeRay),0.,1.);
  float fresnel=.0204+.9796*pow(1.-facing,5.);
  vec3 lit=mix(water,sky,clamp(fresnel*.87+.065,0.,1.));
  lit+=vec3(1.,.634,.332)*glare*1.8;
  vec2 relative=p-vessel.xy;
  float along=-dot(relative,vessel.zw);
  float across=abs(dot(relative,vec2(-vessel.w,vessel.z)));
  float band=across-.86-.26*along+1.9*ripple.y;
  float wake=exp(-band*band*1.4)*smoothstep(0.,4.,along)*(1.-smoothstep(6.,33.,along))*surge;
  float edge=(1.-smoothstep(.2,1.3,abs(quay-p.y)+ripple.x))*smoothstep(-.02,.105,wave.z);
  float foam=clamp((wake+edge+storm*smoothstep(.134,.245,wave.z))*(.36+ripple.y*1.74),0.,.86);
  return mix(lit,vec3(.58,.68,.69),foam);
}`
