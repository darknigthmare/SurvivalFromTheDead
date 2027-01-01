// Coordonnées de la caméra du monde. Le HUD et les bras sont composés
// ultérieurement et ne peuvent pas polluer ces lectures de profondeur.
export const optics = `
uniform vec2 field;
uniform vec3 origin;
uniform mat3 toWorld;
uniform vec4 beam;
uniform vec3 lampTint;
uniform float waterTime, wetness,rainRate;
uniform vec4 roof;
uniform bool port;

vec2 projectUV(vec3 p) {
  return vec2(.5)-p.xy/(field*p.z);
}

// Un rayon par point proche de la surface. Les objets absents du champ
// et les intersections incertaines laissent intact le reflet du panorama.
vec3 reflection(vec3 image, vec3 point) {
  vec3 world=origin+toWorld*point;
  bool sea=abs(world.y+2.)<.31;
  bool road=wetness>.07 && abs(world.y)<.039 && !all(lessThan(abs(world.xz-roof.xy),roof.zw));
  if(!sea&&!road) return image;
  vec3 up=vec3(toWorld[0].y,toWorld[1].y,toWorld[2].y);
  vec3 viewDir=normalize(point);
  float incidence=-dot(viewDir,up);
  if(incidence<.035 || incidence>.89) return image;
  vec3 direction=reflect(viewDir,up);
  if(direction.z>=-.05) return image;
  float amplitude=sea?.48:.35*wetness;
  vec2 puddle=world.xz*vec2(.71,.55);
  float breakup=sin(puddle.x+sin(puddle.y*1.76))*sin(puddle.y+.6*sin(puddle.x*.77));
  if(!sea)amplitude*=mix(.24,1.,smoothstep(-.4,.51,breakup+.65*wetness));
  vec2 slope=sin(world.zx*vec2(4.12,3.8)+world.xz*1.72+waterTime*1.42);
  slope+=sin(world.xz*vec2(12.,8.)-waterTime*.9)*.39;
  // Rings on the water film. Stable cells keep the ripples fixed to the road.
  if(rainRate>.1) {
    vec2 h=world.xz*3.1;
    vec2 disk=fract(h)-.5;
    float seed=fract(dot(floor(h),vec2(.721,.352)));
    float a=fract(seed+waterTime*1.76);
    float ring=length(disk)-a*.44;
    slope+=disk*rainRate*6.*(1.-a)*sin(ring*105.)*exp(-abs(ring)*21.);
  }
  direction.xy+=slope*vec2(.016,.038)*(sea?1.:.16);
  float last=.035;
  for(int i=1;i<=16;i++) {
    float stepLen=.06*float(i)*float(i)*(.95+.36*float(i));
    vec3 probe=point+direction*stepLen;
    vec2 uv=projectUV(probe);
    if(any(greaterThan(abs(uv-.5),vec2(.498)))) break;
    float gap=-probe.z-distanceAt(uv);
    if(gap>0.) {
      float hi=stepLen,lo=last;
      for(int j=0;j<4;j++){
        float mid=(lo+hi)*.5;
        vec3 sampleAt=point+direction*mid;
        if(-sampleAt.z-distanceAt(projectUV(sampleAt))>0.)hi=mid;
        else lo=mid;
      }
      probe=point+direction*hi;
      uv=projectUV(probe);
      float depth=distanceAt(uv);
      float lift=hi*dot(direction,up);
      if(abs(depth+probe.z)>.1+.014*depth || lift<(sea?.27:.055)) break;
      vec2 margin=.5-abs(uv-.5);
      float visibility=smoothstep(.002,.085,min(margin.x,margin.y));
      visibility*=1.-smoothstep(24.,94.,hi);
      vec3 radiance=texture2D(radianceBuffer,uv).rgb;
      return mix(image,min(radiance,vec3(2.)),visibility*amplitude*(1.-incidence));
    }
    last=stepLen;
  }
  return image;
}

// Diffusion simple dans le cône de la lampe, bornée au premier obstacle.
// Le trajet est intégré analytiquement pour une densité homogène.
vec3 particulate(vec3 image,vec3 ray,float z) {
  float cosine=dot(normalize(ray),beam.xyz);
  float cone=smoothstep(beam.w,1.,cosine);
  float density=.008+wetness*.017;
  float path=min(length(ray)*z,24.);
  return image+lampTint*(1.-exp(-density*path))*cone*cone;
}`
