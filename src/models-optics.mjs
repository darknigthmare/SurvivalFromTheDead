// Coordinates are in the anatomical bind pose, in metres. Only close
// mesh fragments inside the eye sockets pay for the iris / tear-film work.
// shader input: gaze.xy in mm, gaze.z = eyelid closure, gaze.w = civilian.
export const optics = `
float corneaGlint=0.;
float lensZone=0.;
float hairSheen=0.;
#ifdef USE_MAP
bool skinIsland = (vMapUv.x>.6667&&vMapUv.y<.33333);
bool hairIsland = vMapUv.x>.334&&vMapUv.x<.377&&vMapUv.y>.667;
bool portrait = vMapUv.y>.667&&!hairIsland;
float flightCrew=gaze.w;
if(skinIsland || portrait){
  // Sparse pores and uneven capillary colour. The texture derivatives
  // select a blurred mip in the crowd so the dots never sparkle at range.
  vec2 area=vMapUv*3.;
  float pore=texture2D(roughnessMap,vec2(.699,.025)+fract(area*3.1)*.257).a-.5;
  float noise=texture2D(roughnessMap,vec2(.701,.029)+fract(area*1.73)*.255).g-.63;
  diffuseColor.rgb*=1.+pore*.39;
  diffuseColor.rgb*=vec3(1.+noise*.51,1.-noise*.27,1.-noise*.22);
  roughnessFactor=clamp(roughnessFactor+.52*pore,.282,.89);
  if(flightCrew>0.){
     // Warm exposed skin. Keep individual shading around chin and brows.
     vec3 tone=vec3(.513,.284,.19);
     float pigment=dot(diffuseColor.rgb,vec3(.222,.694,.084));
     vec3 flesh=mix(diffuseColor.rgb,tone*(.56+pigment*1.02),.41);
     float detailMask=1.-smoothstep(.01,.017,abs(tissue.y-1.555));
     detailMask*=1.-smoothstep(.019,.032,abs(tissue.x));
     diffuseColor.rgb=mix(diffuseColor.rgb,flesh,flightCrew*(1.-detailMask));
  }
}
// Bind-space patterns stay glued to the skin, even across UV islands.
// A separate seed per individual changes the side of the infected lesions.
if(decaySeed>0. && !hairIsland && tissue.y>.66){
  vec3 clean=diffuseColor.rgb;
  float dry=roughnessFactor;
  float side=sign(sin(decaySeed*4.8));
  vec3 q=vec3(tissue.x*side,tissue.y,tissue.z);
  float crease=sin(q.y*114.+sin(q.x*155.+decaySeed))+sin(dot(q,vec3(241.,-31.,58.)));
  float band=sin(dot(q,vec3(73.,56.,84.))+decaySeed+crease*.58);
  float grain=thread*1.6+band*.16+crease*.082;
  if(skinIsland||portrait){
    float vessel=sin(q.x*141.+q.y*42.+sin(q.y*125.+q.z*103.)*.46+decaySeed);
    float veins=(1.-smoothstep(.064,.19,abs(vessel)))*smoothstep(.07,.82,band);
    vec3 dull=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.21,.72,.07))),.43);
    diffuseColor.rgb=dull*vec3(1.13,1.17,1.09)*(1.+grain*.51)*mix(vec3(1.),vec3(.51,.28,.39),veins);
    if(portrait){
      float cavity=length((vec2(abs(q.x),q.y)-vec2(.033,1.636))*vec2(34.,50.));
      diffuseColor.rgb*=mix(vec3(.39,.27,.325),vec3(1.),smoothstep(.49,1.31,cavity+grain));
      float rip=length((q.xy-vec2(.043,1.577))*vec2(75.,31.))+.16*crease+grain;
      float tear=1.-smoothstep(.59,1.04,rip);
      float jaw=length((q.xy-vec2(.011,1.549))*vec2(23.,39.))+.5*grain;
      float enamel=step(1.554,q.y)*step(q.y,1.561)*step(.18,diffuseColor.g);
      float raw=max(tear,1.-smoothstep(.51,1.15,jaw))*(1.-enamel);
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
if(hairIsland){
   vec3 lock=tissue-vec3(0.,1.684,-.052);
   float angle=atan(lock.x,-lock.z);
   float growth=angle*122.+tissue.y*128.+sin(angle*13.+lock.y*102.)*1.55+
     sin(angle*6.3-lock.y*22.)*5.2;
   float fade=1.-smoothstep(.77,3.54,fwidth(growth));
   float strand=(.45*cos(growth*2.14)+.55*sin(growth))*fade;
   // The scalp is opaque. On the outer ribbons, cut a different length
   // along each fibre. Fade to a smooth silhouette at subpixel scale.
   float u=(vMapUv.x*3.-1.08435)/.03373;
   float t=((1.-vMapUv.y)*3.-.0278)/.28966;
   float fine=u*83.3+t*4.1+sin(t*5.2+u*8.)*.61;
   float strands=1.-smoothstep(.76,3.8,fwidth(fine));
   if(u>=0.&&u<1.002){
     float density=.14*sin(fine)+.054*cos(2.347*fine+growth*.051)+.075*sin(fine*.31);
     if(t>.916+strands*density-.085*pow(abs(u*2.-1.),3.))discard;
     strand+=strands*(sin(fine*1.77)*.42+sin(fine*.51)*.35);
   }
   float clump=sin(angle*11.-lock.y*31.+.85*cos(angle*8.+lock.y*54.));
   diffuseColor.rgb*=vec3(1.37,1.31,1.26)*(1.+strand*.43+clump*.19+thread*.54);
   roughnessFactor=clamp(.696+.093*strand-.071*clump,.51,.86);
   hairSheen=.4+.234*strand+.117*clump;
}
if(portrait&&faceZone>.01){
   float lip=length(vec2(tissue.x/.027,(tissue.y-1.555)/.013));
   roughnessFactor=mix(roughnessFactor,.381,1.-smoothstep(.74,1.1,lip));
   // Corneal limbus, tear duct, iris fibres, contracted pupil and two
   // tiny reflections are occluded by both the upper and lower eyelids.
   vec2 local=vec2(abs(tissue.x)-.0329,tissue.y-1.6381)*1000.;
   if(abs(local.x)<16.&&abs(local.y)<8.7){
      vec2 uv=vec2(local.x*sign(tissue.x),local.y-local.x*.066);
      float arch=max(0.,1.-pow(abs(local.x)*.068,1.84));
      float a=max(.46,fwidth(local.y)*.64);
      float lower=-4.55*arch;
      float upper=(4.16-gaze.z*9.41)*arch;
      float lash=1.-smoothstep(.28,.65+a,abs(uv.y-upper+.36*sin(uv.x*2.7)));
      float duct=1.-smoothstep(.11,.57+a,abs(uv.y-lower+.13));
      diffuseColor.rgb*=1.-arch*(.67*lash+.23*duct);
      float exposed=smoothstep(lower-a,lower+a,uv.y)*(1.-smoothstep(upper-a,upper+a,uv.y))*arch;
      vec2 radial=uv-gaze.xy;
      float r=length(radial);
      float iris=1.-smoothstep(6.15-a,6.15+a,r);
      float pupil=1.-smoothstep(2.07-a,2.07+a,r);
      float theta=atan(radial.y,radial.x);
      float spokes=.65*cos(theta*27.+r*.66)+.35*sin(theta*51.+sin(theta*27.));
      float ring=smoothstep(2.,2.8,r)*(1.-smoothstep(4.87,6.17,r));
      vec3 irisTone=mix(vec3(.124,.132,.107),vec3(.119,.071,.036),flightCrew);
      vec3 color=irisTone*(.227+ring*(.86+.23*spokes));
      color=mix(color,vec3(.008,.006,.003),pupil);
      color+=vec3(.019,.024,.029)*(1.-flightCrew);
      if(decaySeed>0.)color=mix(color,vec3(.415,.475,.443)*(.97+spokes*.13),(.71-.31*pupil)*(1.-flightCrew));
      vec3 sclera=mix(vec3(.188,.142,.123),vec3(.346,.298,.243),flightCrew);
      sclera=mix(sclera,diffuseColor.rgb,.37);
      float vein=.075*pow(abs(sin(uv.x*1.41+uv.y+sin(uv.x*1.18-uv.y*.42))),18.);
      sclera*=vec3(1.+vein,1.-vein,1.-.91*vein);
      color=mix(sclera,color,iris)*(.47+.53*smoothstep(0.,4.,upper-uv.y));
      float catchLight=1.-smoothstep(.12,1.02+a*.31,length(radial-vec2(-1.88,1.7)));
      float reflection=1.-smoothstep(.11,.77,length(radial-vec2(-.43,1.93)));
      corneaGlint=exposed*(.64*catchLight+.24*reflection);
      diffuseColor.rgb=mix(diffuseColor.rgb,color,clamp(exposed*1.09,0.,1.));
      roughnessFactor=mix(roughnessFactor,.216,exposed);
   }
}
if(exposedFace<.5 && tissue.z<-.176 && abs(tissue.x)<.09 && tissue.y>1.615 && tissue.y<1.656){
  vec2 lens=vec2(abs(tissue.x)-.044,tissue.y-1.633)/vec2(.049,.028);
  lensZone=1.-smoothstep(.75,.95,length(lens));
  roughnessFactor=mix(roughnessFactor,.16,lensZone);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.052,.061),lensZone);
}
#endif
`

export const reflections = `
  float rim=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
  outgoingLight+=vec3(.81,.914,.98)*corneaGlint;
  outgoingLight+=hairSheen*vec3(.067,.041,.028)*rim*rim;
  outgoingLight+=lensZone*vec3(.101,.152,.184)*rim;
`
