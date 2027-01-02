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
// Bind-space patterns stay glued to the skin, even across UV islands.
// A separate seed per individual changes the side of the infected lesions.
if(decaySeed>0. && !strands && body!=6. && tissue.y>.05){
  vec3 clean=diffuseColor.rgb;
  float dry=roughnessFactor;
  float side=sign(sin(decaySeed*4.8));
  vec3 q=vec3(tissue.x*side,tissue.y,tissue.z);
  float crease=sin(q.y*114.+sin(q.x*155.+decaySeed))+sin(dot(q,vec3(241.,-31.,58.)));
  float band=sin(dot(q,vec3(73.,56.,84.))+decaySeed+crease*.58);
  float grain=thread*1.6+band*.16+crease*.082;
  if(skinIsland){
    float vessel=sin(q.x*141.+q.y*42.+sin(q.y*125.+q.z*103.)*.46+decaySeed);
    float veins=(1.-smoothstep(.064,.19,abs(vessel)))*smoothstep(.07,.82,band);
    vec3 dull=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.21,.72,.07))),.5);
    diffuseColor.rgb=dull*vec3(.7,.77,.65)*(1.+grain*.51)*mix(vec3(1.),vec3(.74,.6,.68),veins);
    if(portrait){
      float cavity=length((vec2(abs(q.x),q.y)-vec2(.033,1.636))*vec2(34.,50.));
      diffuseColor.rgb*=mix(vec3(.39,.27,.325),vec3(1.),smoothstep(.49,1.31,cavity+grain));
      float rip=length((q.xy-vec2(.043,1.577))*vec2(75.,31.))+.16*crease+grain;
      float tear=1.-smoothstep(.59,1.04,rip);
      float jaw=length((q.xy-vec2(.011,1.549))*vec2(23.,39.))+.5*grain;
      
      float raw=max(tear,1.-smoothstep(.51,1.15,jaw));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.008,.006)*(.86+.34*crease),raw);
      roughnessFactor=mix(roughnessFactor,.24,raw);
    }
  }
  if(q.y<1.53 && q.z<.036){
    float stream=abs(q.x-.054+.008*crease+.014*sin(q.y*14.+decaySeed));
    float bib=1.-smoothstep(.07,.14,stream+(1.51-q.y)*.223+grain*.092);
    float slash=abs(q.y-1.21+q.x*.46+sin(decaySeed)*.12+.013*crease);
    float cloth=max(bib,smoothstep(.22,.48,grain)* (1.-smoothstep(.01,.14,slash)));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.109,.006,.003)*(.7+.4*band),cloth*.84);
    roughnessFactor=mix(roughnessFactor,.36,cloth);
  }
  diffuseColor.rgb=mix(diffuseColor.rgb,clean,flightCrew);
  roughnessFactor=mix(roughnessFactor,dry,flightCrew);
}
if(strands){
  hairSheen=.5+.9*thread;
  roughnessFactor=.58;
  if(decaySeed>0.)diffuseColor.rgb*=.62;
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
   if(decaySeed>0.)color=mix(color,vec3(.46,.5,.46)*(.97+spokes*.1),(.74-.25*pupil)*(1.-flightCrew));
   vec3 sclera=mix(vec3(.36,.25,.2),vec3(.55,.5,.45),flightCrew);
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
