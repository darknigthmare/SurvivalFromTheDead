import * as T from 'three'

// Resolve the 3D image in linear light. The crosshair and text are drawn on a
// separate canvas, so contrast, bloom and resolution never blur the interface.
export class Photograph {
  constructor(renderer) {
    const type = renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType
    this.buffer = new T.WebGLRenderTarget(1, 1, {
      type,
      depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    })
    this.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.material = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        radiance: { value: this.buffer.texture },
        depthField: { value: this.buffer.depthTexture },
        texel: { value: new T.Vector2() },
        lens: { value: new T.Vector2() },
      },
      vertexShader: `
        varying vec2 coord;
        void main(){
          coord=uv;
          gl_Position=vec4(position.xy,0.,1.);
        }`,
      fragmentShader: `
        varying vec2 coord;
        uniform sampler2D radiance, depthField;
        uniform vec2 texel,lens;
        float distanceAt(vec2 uv) {
          float d=texture2D(depthField,uv).r;
          return lens.x*lens.y/(lens.y-d*(lens.y-lens.x));
        }
        // Paired samples reject planar slopes and large depth discontinuities.
        float occlusion(float z,vec2 offset) {
          float a=z-distanceAt(coord-offset);
          float b=z-distanceAt(coord+offset);
          float limit=min(1.,.04+z*.075);
          float pair=max(0.,(a+b)/limit-.023);
          return min(pair*1.65,1.)*(1.-smoothstep(.6,1.6,max(abs(a),abs(b))/limit));
        }
        vec3 highlight(vec2 offset) {
          vec3 color=texture2D(radiance,coord+offset).rgb;
          return max(color-.65,0.);
        }
        void main(){
          vec3 image=texture2D(radiance,coord).rgb;
          float z=distanceAt(coord);
          if(z<72.) {
            vec2 r=texel*clamp(94./z,3.,17.);
            float ao=occlusion(z,r*vec2(.83,.45))+occlusion(z,r*vec2(-.45,.83))
              +occlusion(z,r*vec2(.36,0.))+occlusion(z,r*vec2(0.,.36));
            image*=1.-.105*ao;
          }
          vec2 offset=texel*4.;
          vec3 bloom=highlight(offset)+highlight(-offset)+highlight(offset*vec2(1.,-1.))+highlight(offset*vec2(-1.,1.));
          image+=bloom*.011;
          vec2 radial=coord-.5;
          image*=1.075-.46*dot(radial,radial);
          float luma=dot(image,vec3(.2126,.7152,.0722));
          image=mix(vec3(luma),image,.846);
          // Keep the colour of the skylight in the penumbra, roll off
          // individual specular highlights without bleaching the midtones.
          image+=vec3(.002,.003,.0045)*(1.-smoothstep(.0,.24,luma));
          vec3 excess=max(image-.77,0.);
          image-=excess*excess/(excess+.55);
          // Film response with a gradual shoulder, preserving colour ratios.
          float peak=max(image.r,max(image.g,image.b));
          float x=max(0.,peak-.62);
          image*= (.62+.38*x/(x+.38))/max(peak,.62);
          image=pow(max(image,vec3(0.)),vec3(1.035,1.025,1.015));
          gl_FragColor=vec4(image,1.);
          #include <colorspace_fragment>
        }`,
    })
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.material)
    this.quad.frustumCulled = false
  }
  expose(renderer, scene, camera, width, height) {
    this.buffer.setSize(width, height)
    this.material.uniforms.texel.value.set(1 / width, 1 / height)
    this.material.uniforms.lens.value.set(camera.near, camera.far)
    renderer.setRenderTarget(this.buffer)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.clear()
    renderer.render(this.quad, this.camera)
  }
}
