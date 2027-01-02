// Coordinates are in the anatomical bind pose, in metres. Only close
// mesh fragments of the eyeballs pay for the iris / tear-film work.
// shader input: gaze.xy in mm, gaze.z = eyelid closure, gaze.w = civilian.
export const optics = `
float corneaGlint=0.;
float lensZone=0.;
float hairSheen=0.;
#ifdef USE_MAP
bool skinIsland = body==3.||body==4.;
bool portrait = body==4.;
bool strands = body==5.;
float flightCrew=gaze.w;
if(skinIsland){
  // Sparse pores and uneven capillary colour, broken up in bind space.
  float pore=texture2D(roughnessMap,tileUv(tissue.xy*23.,vec2(2.,0.))).a-.5;
  float noise=texture2D(roughnessMap,tileUv(tissue.xy*9.,vec2(2.,0.))).g-.63;
  diffuseColor.rgb*=1.+pore*.24;
  diffuseColor.rgb*=vec3(1.+noise*.3,1.-noise*.18,1.-noise*.16);
  roughnessFactor=clamp(roughnessFactor+.4*pore,.282,.89);
}
if(strands){
  hairSheen=.5+.9*thread;
  roughnessFactor=.58;
}
if(body==8.&&decaySeed>0.)diffuseColor.rgb*=vec3(.72,.55,.38);
if(body==6.){
   // Le globe est une vraie sphère : iris, pupille, limbe et reflets sont
   // dessinés dessus, les paupières du maillage les recouvrent.
   vec2 local=vec2(abs(tissue.x)-.0329,tissue.y-1.6381)*1000.;
   vec2 radial=vec2(local.x*sign(tissue.x),local.y)-gaze.xy;
   float a=max(.3,fwidth(local.y)*.64);
   float r=length(radial);
   float iris=1.-smoothstep(5.9-a,5.9+a,r);
   float pupil=1.-smoothstep(2.07-a,2.07+a,r);
   float theta=atan(radial.y,radial.x);
   float spokes=.65*cos(theta*27.+r*.66)+.35*sin(theta*51.+sin(theta*27.));
   float ring=smoothstep(2.,2.8,r)*(1.-smoothstep(4.6,5.9,r));
   vec3 irisTone=mix(vec3(.17,.19,.15),vec3(.15,.09,.045),flightCrew);
   vec3 color=mix(irisTone*(.3+ring*(.95+.25*spokes)),vec3(.008,.006,.003),pupil);
   if(decaySeed>0.)color=mix(color,vec3(.235,.25,.215)*(.9+spokes*.16),(.74-.25*pupil)*(1.-flightCrew));
   vec3 sclera=mix(vec3(.27,.16,.12),vec3(.55,.5,.45),flightCrew);
   float vein=pow(abs(sin(theta*7.+sin(r*1.9+theta*3.)*.7)),14.)*smoothstep(5.,10.,r);
   sclera*=mix(vec3(1.),vec3(1.,.4,.34),vein*(1.-.7*flightCrew));
   // Ombre portée par la paupière supérieure.
   diffuseColor.rgb=mix(sclera,color,iris)*(.34+.66*smoothstep(6.5,1.,local.y));
   corneaGlint=.5*(1.-smoothstep(.12,1.02+a*.31,length(radial-vec2(-1.7,1.6))));
   roughnessFactor=.16;
}
if(body==13.){
  lensZone=1.;
  roughnessFactor=.09;
}
#endif
`

export const reflections = `
  float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  outgoingLight+=vec3(.81,.914,.98)*corneaGlint;
  outgoingLight+=hairSheen*vec3(.067,.041,.028)*rim*rim;
  outgoingLight+=lensZone*vec3(.101,.152,.184)*rim;
`
