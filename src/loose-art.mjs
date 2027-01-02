import * as T from 'three'
import { tuned } from './armory.mjs'
import { looseView } from './loose.mjs'
import { forgeLoose } from './loose-stock.mjs'
import { forgeStock } from './forge-stock.mjs'
import { bladeGeometry } from './models-blades.mjs'
import { throwableGeometry } from './models-throwables.mjs'
import { layWeapon } from './models-weapons.mjs'

// Scènes et objets posés dans le monde. Tout ce qui sort de la forge tient dans
// un seul lot ; les armes à feu gardent leur vrai modèle, couché sur le flanc.
const up = new T.Vector3(1, 1, 1)
const spin = new T.Quaternion(),
  turn = new T.Quaternion(),
  Y = new T.Vector3(0, 1, 0),
  Z = new T.Vector3(0, 0, 1)
const ready = (geometry) => ({ run: () => true, geometry: () => geometry })
// Ce qui se tient debout dans la main se couche au sol, posé sur son épaisseur.
function lying(o, geometry) {
  geometry.boundingBox ?? geometry.computeBoundingBox()
  turn.setFromAxisAngle(Y, o.yaw).multiply(spin.setFromAxisAngle(Z, -Math.PI / 2))
  return new T.Matrix4().compose(new T.Vector3(o.x, o.y + geometry.boundingBox.max.x, o.z), turn, up)
}
const upright = (o) => new T.Matrix4().compose(new T.Vector3(o.x, o.y, o.z), turn.setFromAxisAngle(Y, o.yaw), up)

export function createLooseArt(scene, economy = false) {
  const stock = forgeStock({ economy, capacity: 96 })
  stock.root.name = 'Butin au sol'
  // Ces objets viennent d'être laissés là : peu de boue, pas de rouille.
  stock.material.userData.wear.value = 0.22
  const root = new T.Group()
  root.name = 'Armes au sol'
  scene.add(stock.root, root)
  const shown = new Map(),
    guns = new Map()
  const glints = new T.Points(
    new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(48 * 3), 3).setUsage(T.DynamicDrawUsage)),
    new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { clock: { value: 0 }, unit: { value: 1 } },
      vertexShader: `uniform float clock,unit;varying float k;void main(){vec4 c=modelViewMatrix*vec4(position,1.);
        float beat=fract(clock*.42+position.x*.37+position.z*.61);
        k=pow(max(0.,1.-abs(beat-.5)*5.),2.)*smoothstep(11.,7.,-c.z)*smoothstep(.6,1.6,-c.z);
        gl_PointSize=unit*.11/max(.5,-c.z);gl_Position=projectionMatrix*c;}`,
      fragmentShader: `varying float k;void main(){vec2 p=gl_PointCoord*2.-1.;
        float a=(exp(-9.*dot(p,p))+.6*exp(-60.*p.x*p.x-3.*p.y*p.y)+.6*exp(-60.*p.y*p.y-3.*p.x*p.x))*k*smoothstep(1.,.5,length(p));
        if(a<.01)discard;gl_FragColor=vec4(vec3(1.,.9,.68)*a,a);}`,
    }),
  )
  glints.name = 'Éclat des objets à prendre'
  glints.frustumCulled = false
  root.add(glints)

  function gunAt(o) {
    const id = o.id + (o.code ?? '')
    // Deux exemplaires identiques visibles à la fois : chacun son groupe.
    const key = id + ':' + o.key
    let gun = guns.get(key)
    if (!gun) {
      gun = layWeapon(tuned(o.id, o.code ? { [o.id]: o.code } : undefined), !economy)
      guns.set(key, gun)
      root.add(gun)
      if (guns.size > 14) {
        const [old, mesh] = [...guns].find(([, m]) => !m.visible) ?? []
        if (old) {
          mesh.removeFromParent()
          mesh.userData.dispose()
          guns.delete(old)
        }
      }
    }
    return gun
  }
  function place(o) {
    if (o.t === 'gun') {
      const gun = gunAt(o)
      gun.position.set(o.x, o.y, o.z)
      gun.rotation.set(0, o.yaw + Math.PI / 2, 0)
      gun.visible = true
      return { hide: () => (gun.visible = false) }
    }
    let item
    if (o.t === 'blade' || o.t === 'throw') {
      const geometry = o.t === 'blade' ? bladeGeometry(o.id) : throwableGeometry(o.id)
      item = stock.add({ key: o.t + ':' + o.id, make: () => ready(geometry), matrix: lying(o, geometry), near: 0, far: 32 })
    } else if (o.t === 'part')
      item = stock.add({ key: 'part:' + o.v, make: (fine) => forgeLoose('part', o.v[0], o.v[1], fine), matrix: upright(o), near: 7, far: 26 })
    else item = stock.add({ key: 'skin:' + o.id, make: (fine) => forgeLoose('ware', o.id, 0, fine), matrix: upright(o), near: 8, far: 32 })
    return { hide: () => stock.remove(item) }
  }
  const seen = new Set()
  return {
    root,
    stock,
    shown,
    update(g, eye, height = 720) {
      const view = looseView(g)
      seen.clear()
      for (const s of view.scenes) {
        const key = 's' + s.key + s.scene
        seen.add(key)
        if (shown.has(key)) continue
        const item = stock.add({ key: 'scene:' + s.scene, make: (fine) => forgeLoose('scene', s.scene, 0, fine), matrix: upright(s), near: 13, far: 60 })
        shown.set(key, { hide: () => stock.remove(item) })
      }
      const spots = glints.geometry.attributes.position
      let n = 0
      for (const o of view.items) {
        const key = o.key + ':' + o.t + (o.id ?? o.v) + Math.round(o.x * 10) + ',' + Math.round(o.z * 10)
        seen.add(key)
        if (!shown.has(key)) shown.set(key, place(o))
        if (n < 48) spots.setXYZ(n++, o.x, o.y + 0.09, o.z)
      }
      glints.visible = n > 0
      glints.geometry.setDrawRange(0, n)
      spots.needsUpdate = true
      glints.material.uniforms.clock.value = g.time
      glints.material.uniforms.unit.value = height
      for (const [key, item] of shown)
        if (!seen.has(key)) {
          item.hide()
          shown.delete(key)
        }
      stock.update(eye)
    },
    dispose() {
      for (const item of shown.values()) item.hide()
      shown.clear()
      for (const gun of guns.values()) gun.userData.dispose()
      guns.clear()
      glints.geometry.dispose()
      glints.material.dispose()
      stock.root.removeFromParent()
      root.removeFromParent()
      stock.dispose()
    },
  }
}
