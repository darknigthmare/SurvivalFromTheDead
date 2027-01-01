import { streetWater, localRoom, aperture } from './microclimate.mjs'
import { Airlight, medium, reconstruct } from './airlight.mjs'
import { optics } from './optical-path.mjs'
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
        radianceBuffer: { value: this.buffer.texture },
        field: { value: new T.Vector2() },
        origin: { value: new T.Vector3() },
        toWorld: { value: new T.Matrix3() },
        beam: { value: new T.Vector4(0, 0, 0, 0) },
        lampTint: { value: new T.Color() },
        port: { value: false },
        mist: { value: false },
        hazeSize: { value: new T.Vector2() },
        hazeMap: { value: null },
        waterTime: { value: 0 },
        wetness: { value: 0 },
        rainRate: { value: 0 },
        roof: { value: new T.Vector4() },
        gates: { value: new T.Vector2() },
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
        uniform sampler2D radianceBuffer, depthField;
        uniform vec2 texel,lens;
        float distanceAt(vec2 uv) {
          float d=texture2D(depthField,uv).r;
          return lens.x*lens.y/(lens.y-d*(lens.y-lens.x));
        }
        ${optics}
        ${reconstruct}
        // Paired samples reject planar slopes and large depth discontinuities.
        float occlusion(float z,vec2 offset) {
          float a=z-distanceAt(coord-offset);
          float b=z-distanceAt(coord+offset);
          float limit=min(1.,.04+z*.075);
          float pair=max(0.,(a+b)/limit-.023);
          return min(pair*1.65,1.)*(1.-smoothstep(.6,1.6,max(abs(a),abs(b))/limit));
        }
        vec3 highlight(vec2 offset) {
          vec3 color=texture2D(radianceBuffer,coord+offset).rgb;
          return max(color-.65,0.);
        }
        void main(){
          vec3 image=texture2D(radianceBuffer,coord).rgb;
          float z=distanceAt(coord);
          vec3 ray=vec3((coord-.5)*field,-1.);
          if(port && z<93.) image=reflection(image,ray*z);
          if(z<72.) {
            vec2 r=texel*clamp(94./z,3.,17.);
            float ao=occlusion(z,r*vec2(.83,.45))+occlusion(z,r*vec2(-.45,.83))
              +occlusion(z,r*vec2(.36,0.))+occlusion(z,r*vec2(0.,.36));
            image*=1.-.105*ao;
          }
          if(mist) image=airlight(image,z);
          else if(beam.w>0.) image=particulate(image,ray,z);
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
  expose(renderer, scene, camera, width, height, g, lamp, motion, reflections, volumetric = true) {
    const u = this.material.uniforms
    const air = medium(g)
    u.mist.value = !!(air && volumetric)
    u.port.value = !!(reflections && air && ['ground', 'paris', 'tokyo'].includes(g.phase))
    u.rainRate.value = air?.[3] ?? 0
    u.wetness.value = g.phase === 'ground' && air ? streetWater(g.weather) : u.rainRate.value
    const room = localRoom(g, g.player, 7)
    if (room) {
      u.roof.value.set(room.x, room.z, room.w * 0.5, room.d * 0.5)
      u.gates.value.set(aperture(g, room, -1), aperture(g, room, 1))
    } else u.roof.value.set(0, 0, 0, 0)
    u.waterTime.value = motion ? g.time : 0
    const projection = camera.projectionMatrix.elements
    u.field.value.set(2 / projection[0], 2 / projection[5])
    camera.updateMatrixWorld()
    u.origin.value.setFromMatrixPosition(camera.matrixWorld)
    u.toWorld.value.setFromMatrix4(camera.matrixWorld)
    if (lamp.intensity > 0) {
      this.direction ??= new T.Vector3()
      const v = this.direction
        .subVectors(lamp.target.position, lamp.position)
        .transformDirection(camera.matrixWorldInverse)
      u.beam.value.set(v.x, v.y, v.z, Math.cos(lamp.angle))
      u.lampTint.value.copy(lamp.color).multiplyScalar(Math.min(0.17, lamp.intensity * 0.0014))
    } else u.beam.value.w = 0
    this.buffer.setSize(width, height)
    this.material.uniforms.texel.value.set(1 / width, 1 / height)
    this.material.uniforms.lens.value.set(camera.near, camera.far)
    renderer.setRenderTarget(this.buffer)
    renderer.clear()
    renderer.render(scene, camera)
    if (!volumetric && this.air) {
      this.air.dispose()
      this.air = null
      u.hazeMap.value = null
    }
    if (u.mist.value) {
      this.air ??= new Airlight(u, this.buffer.texture.type, this.material.vertexShader, this.quad.geometry)
      const base = g.phase === 'alps' || g.phase === 'earth' ? (g.player?.y ?? 0) : 0
      this.air.render(renderer, scene, this.camera, air, width, height, base, reflections)
      u.hazeMap.value = this.air.target.texture
      u.hazeSize.value.set(this.air.target.width, this.air.target.height)
    }
    renderer.setRenderTarget(null)
    renderer.clear()
    renderer.render(this.quad, this.camera)
  }
}
