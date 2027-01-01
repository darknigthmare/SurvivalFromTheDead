import * as T from 'three'

// One bounded batch for all shots. The two endpoints keep their own depth.
// Screen-space falloff preserves a visible moving point looking down the bore.
const capacity = 96
const vertexShader = `
  attribute vec2 offset;
  attribute vec4 stroke;
  attribute vec3 style;
  uniform vec2 pixel;
  varying vec4 shape;
  varying vec3 ink;
  void main(){
    gl_Position=projectionMatrix*vec4(position,1.);
    gl_Position.xy+=offset*pixel*gl_Position.w;
    shape=stroke*gl_Position.w;
    ink=style;
  }
`
const fragmentShader = `
  varying vec4 shape;
  varying vec3 ink;
  void main(){
    vec4 s=shape*gl_FragCoord.w;
    float x=s.x, y=s.y, len=s.z, r=s.w;
    float u=clamp(x/max(len,0.01),0.,1.);
    float d=length(vec2(x-clamp(x,0.,len),y))/r;
    float head=length(vec2(x-len,y))/r;
    float metal=exp(-1.3*head*head);
    float line=smoothstep(-0.2,0.74,u)*exp(-2.2*d*d);
    float glow=exp(-0.27*d*d)*(.12+.18*u);
    float alpha=ink.x*(metal+line*.88+ink.y*glow);
    if(alpha<.012)discard;
    vec3 hot=mix(vec3(1.,.34,.067),vec3(1.,.71,.26),u);
    vec3 tint=mix(hot,vec3(1.,.96,.79),metal);
    gl_FragColor=vec4(tint*(1.+ink.y*metal*1.35),min(1.,alpha));
    #include <colorspace_fragment>
  }
`
const indices = [0, 1, 2, 2, 1, 3]
function field(geo, name, count) {
  const f = new T.BufferAttribute(new Float32Array(count * capacity * 6), count)
  f.setUsage(T.DynamicDrawUsage)
  geo.setAttribute(name, f)
  return f
}

// Project the actual animated muzzle, including the fitted suppressor,
// through the view model lens, then into the world camera.
export function barrelOrigin(gun, camera, viewCamera) {
  if (!Number.isFinite(gun?.userData.tip)) return
  const p = gun.localToWorld(new T.Vector3(0, gun.userData.bore ?? 0, gun.userData.tip))
  if (viewCamera) {
    const ratio = viewCamera.projectionMatrix.elements[5] / camera.projectionMatrix.elements[5]
    p.x *= ratio
    p.y *= ratio
    p.applyQuaternion(camera.quaternion).add(camera.position)
  }
  return p
}
export class Tracers {
  constructor(scene, clock = () => performance.now() / 1000) {
    this.clock = clock
    const geo = new T.BufferGeometry()
    this.position = field(geo, 'position', 3)
    this.offset = field(geo, 'offset', 2)
    this.stroke = field(geo, 'stroke', 4)
    this.style = field(geo, 'style', 3)
    this.pixel = new T.Vector2()
    const mat = new T.ShaderMaterial({
      uniforms: { pixel: { value: this.pixel } },
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
      side: T.DoubleSide,
    })
    mat.forceSinglePass = true
    const mesh = (this.mesh = new T.Mesh(geo, mat))
    mesh.name = 'projectiles'
    mesh.frustumCulled = false
    mesh.renderOrder = 4
    this.a = new T.Vector3()
    this.b = new T.Vector3()
    scene.add(mesh)
    this.reset()
  }
  reset() {
    this.mesh.visible = false
    this.mesh.geometry.setDrawRange(0, 0)
    this.flying = []
    this.queue = []
  }
  enqueue(event, phase, time) {
    if (
      !Array.isArray(event.path) ||
      event.path.length < 7 ||
      event.path.length > 43 ||
      !event.path.every(Number.isFinite)
    )
      return
    this.queue.push({ data: event.path, own: event.type === 'shot', phase, time })
    if (this.queue.length > 32) this.queue.shift()
  }
  release(g, gun, camera, fpsCamera, now) {
    let muzzle
    for (const { data, own, phase, time } of this.queue) {
      if (g.phase !== phase || g.time - time > 0.45) continue
      const eye = new T.Vector3().fromArray(data)
      if (own && !muzzle) muzzle = barrelOrigin(gun, camera, fpsCamera)
      const pellets = data.length > 7
      for (let j = 3; j + 3 < data.length; j += 4) {
        const to = new T.Vector3().fromArray(data, j)
        const dist = to.distanceTo(eye)
        if (dist < 0.055) continue
        const from = eye.clone()
        if (own && muzzle && muzzle.distanceTo(eye) < 2.1) {
          // Do not start behind the target on point-blank shots.
          from.lerp(muzzle, Math.min(1, (0.73 * dist) / Math.max(0.001, muzzle.distanceTo(eye))))
        } else {
          from.y -= Math.min(0.11, dist * 0.06)
          from.lerp(to, Math.min(0.32, 0.54 / dist))
        }
        // Expose the first metres longer than a true flight. Damage and
        // spread stay on the original authoritative simulation tick.
        const duration = 0.072 + Math.min(0.098, dist * 0.00135)
        this.flying.push({ phase, from, to, started: now, duration, own, pellets, kind: data[j + 3] })
      }
    }
    this.queue.length = 0
    if (this.flying.length > capacity) this.flying.splice(0, this.flying.length - capacity)
  }
  draw(g, camera, gun, fpsCamera, w, h, settings) {
    if (settings.tracers === false) {
      if (this.mesh.visible || this.queue.length || this.flying.length) this.reset()
      return
    }
    if (!this.flying.length && !this.queue.length) return
    camera.updateMatrixWorld()
    // Network frames can be farther apart than the entire flight.
    const now = g.net ? this.clock() : g.time
    this.release(g, gun, camera, fpsCamera, now)
    let count = 0,
      live = 0
    const f = camera.projectionMatrix.elements[5] * h * 0.5
    const a = this.a,
      b = this.b,
      near = -camera.near * 1.01
    this.pixel.set(2 / w, 2 / h)
    for (const t of this.flying) {
      const age = (now - t.started) / t.duration
      if (t.phase !== g.phase || age < 0 || age >= 1.2) continue
      this.flying[live++] = t
      const lead = Math.min(1, age + 0.105)
      // A quadratic start makes the exit visible even on an axial shot.
      const head = t.own ? lead * lead : lead
      const tail = Math.max(0, lead - 0.265)
      a.lerpVectors(t.from, t.to, t.own ? tail * tail : tail)
      b.lerpVectors(t.from, t.to, head)
      a.applyMatrix4(camera.matrixWorldInverse)
      b.applyMatrix4(camera.matrixWorldInverse)
      if (a.z >= near && b.z >= near) continue
      if (a.z >= near) a.lerp(b, (near - a.z) / (b.z - a.z))
      if (b.z >= near) b.lerp(a, (near - b.z) / (a.z - b.z))
      const dx = f * (a.x / a.z - b.x / b.z),
        dy = f * (a.y / a.z - b.y / b.z),
        len = Math.hypot(dx, dy)
      const ux = len > 0.001 ? dx / len : 1,
        uy = len > 0.001 ? dy / len : 0
      const scale = Math.min(2, Math.max(0.78, h / 720))
      const radius = scale * (t.pellets ? 1.32 : 2.06) * (settings.contrast ? 1.24 : 1)
      const pad = 4 * radius
      const fade = Math.min(1, (1.2 - age) * 3.2) * (t.pellets ? 0.77 : 1)
      for (const index of indices) {
        const front = index & 1,
          along = front ? pad : -pad,
          lateral = index > 1 ? pad : -pad
        const v = front ? b : a
        this.position.setXYZ(count, v.x, v.y, v.z)
        this.offset.setXY(count, ux * along - uy * lateral, uy * along + ux * lateral)
        this.stroke.setXYZW(count, (front ? len : 0) + along, lateral, len, radius)
        this.style.setXYZ(count, fade, settings.flashes === false ? 0 : 1, 0)
        count++
      }
    }
    this.flying.length = live
    this.mesh.geometry.setDrawRange(0, count)
    this.mesh.visible = !!count
    if (count)
      for (const attr of Object.values(this.mesh.geometry.attributes)) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, attr.itemSize * count)
        attr.needsUpdate = true
      }
  }
}
